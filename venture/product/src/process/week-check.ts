// The week's process (spec.md, section 11.1; book lessons 34.4 to 34.6): checking one week is one
// Cloudflare Workflow, WeekCheck. The week's worker starts it once, with the stable ID of
// src/process/ids.ts. My co-founder's draft of 24 December 2026.
//
// - Each step's result is saved by the Workflow, and small (IDs, counts and short words), so a
//   restart goes on from the last step that finished, and a step that finished never runs again.
// - The model's work runs in the week's Durable Object, one run per step ("check the week" and
//   "check the week again"). Everything else is trusted code here: it asks our reviewer, waits for
//   them, checks their approval and sends the week back through the door, as the worker
//   (agent:week-worker), whose role the door checks every time. The model is offered none of it.
// - The company, the week and the run come from the Workflow's parameters, which are checked
//   against its ID before anything is done: an ID that doesn't name them does nothing.
// - Before every step with consequences, the coordinator's stop switch is read; a model step also
//   takes the week's lock and reserves from the day's budget (src/process/coordinator.ts). Before
//   "ask our reviewer" and "send the week back" it is read in a step of its own, so a try of either
//   that already acted is never stopped half-way when it is tried again.
// - The case file's record of how the process ended keeps the state, the question it leaves and the
//   names of any failed checks, never the words told to the conversation: those can hold the
//   export's totals, a field's value or a quote (spec.md, section 11.9).
// - A step that fails on every try, as when the database can't be reached for an hour, ends the process
//   in a clear state, with a question for a person: the week never stays "being checked" for ever.
// - From step 23 (spec.md, section 16), the parameters also say who started the check. That person must still be
//   a builder who may send a week just before our reviewer is asked, when the approval is checked, and just
//   before the week goes back: if not, the process stops there and says so. And where the builder or our
//   reviewer has something to do, or the process ends, the people who asked to be told are told.
import { exports, WorkflowEntrypoint, type WorkflowEvent, type WorkflowStep, type WorkflowStepConfig } from "cloudflare:workers";
import { NonRetryableError } from "cloudflare:workflows";
import { createDoor } from "../dsor/door";
import { type ApprovalRecord, ledgerRecords } from "../ledger/records";
import { may } from "../roles";
import { holdAt } from "../testing/holds";
import { sheetObjectKey, XLSX_TYPE } from "../sheet/week-sheet";
import { type CheckedWeek, checkTheWeek, command, failedCheckNames, failedChecks, notCommitted } from "../tools/door-calls";
import { APPROVAL_TTL_MS } from "../tools/request-approval";
import type { ToolContext } from "../tools/types";
import { documentsReliedOn, type PlannedQuestion, type QuestionAbout, questionId } from "../week/check";
import { sha256Hex } from "../week/canonical";
import { weekFingerprint } from "../week/fingerprint";
import { WORKER_PRINCIPAL, weekObjectName } from "../week-worker";
import { NEAR_THE_DATABASE } from "../where";
import { COORDINATOR_NAME } from "./coordinator";
import { ANSWERS_WAIT, GONE, type ProcessState, paramsProblem, type WeekCheckParams } from "./ids";
import { processRecords } from "./records";

// How often a step that failed is tried again (spec.md, section 11.1): soon at first, then after longer
// and longer pauses, so a database that can't be reached for a while doesn't end a week for good. Each
// try may last 15 minutes.
const tried = (limit: number, delay: "10 seconds" | "30 seconds"): WorkflowStepConfig => ({ retries: { limit, delay, backoff: "exponential" }, timeout: "15 minutes" });
// A model step: up to 7 more tries, over about an hour. Each finds the same run, unless that run made no
// check: then it starts one more (runCheck, in src/week-worker.ts).
const MODEL_STEP = tried(7, "30 seconds");
// Any other step: up to 9 more tries, over about an hour and a half.
const STEP = tried(9, "10 seconds");
// The steps that end a process: up to 12 more tries, over about eleven hours, so the end is recorded
// even when it was an outage that ended it.
const ENDING_STEP = tried(12, "10 seconds");

// What a model step reserves from the day's budget before its run, in US dollars (spec.md, section
// 11.8: mine to confirm), and how long it may hold the week's lock.
const RESERVE_USD = 0.15;
const LOCK_TTL_MS = 15 * 60 * 1000;
// How often the process waits for the next day's budget before it ends as over-budget.
const BUDGET_WAITS = 3;
// How long a step waits for its notices to be put on the Queue.
const NOTICES_WAIT_MS = 20 * 1000;

export interface ProcessOutput {
	process: string;
	state: ProcessState;
	words: string;
}

type ModelStep =
	| { kind: "checked"; outcome: string; openQuestions: number; release: string }
	| { kind: "stopped" }
	// `waitMs`: how long it was until the next day's budget, when the step answered.
	| { kind: "over-budget"; reason: string; day: string; waitMs?: number };

// How a process ends. `words` are told to the conversation and left with the question; the case
// file keeps only the question's reason, the names of the failed checks and the door's decision.
type Ending = {
	kind: "end";
	state: ProcessState;
	words: string;
	question?: QuestionAbout;
	checks?: string[];
	door?: { decision: string; outcome: string; code?: string };
	// The step that failed on every try, when that is what ended the process.
	step?: string;
};

// How far a process got, for what may be said when a step fails on every try.
interface Reached {
	step: string;
	// The send-back was begun, so whether the week went back may not be known.
	sending: boolean;
	// Its end was begun: a failure there is never ended a second time.
	ending: boolean;
}

const weekQuestion = (reason: string): QuestionAbout => ({ kind: "week", reason });

// The question each ending leaves for a person, when it leaves one.
function plannedQuestion(about: QuestionAbout, words: string): PlannedQuestion {
	return { id: questionId(about), about, reason: words };
}

const NOT_APPROVED = weekQuestion("not approved in 24 hours");
const APPROVED_LATE = weekQuestion("approved, but not sent back in 24 hours");
const STOPPED = weekQuestion("stopped by the stop switch");
const REVIEWER_GONE = weekQuestion(GONE.reviewer);

const STOPPED_ENDING: Ending = {
	kind: "end",
	state: "stopped",
	words: "The stop switch was turned on, so the week's process stopped before its next step. Nothing went back. A person must look at the week.",
	question: STOPPED,
};

const CHANGED_ENDING: Ending = {
	kind: "end",
	state: "changed",
	words: "Our reviewer approved the week as it was, and it has changed since, so nothing went back. A person must look at the week.",
	question: weekQuestion("changed after our reviewer approved it"),
};

const APPROVED_LATE_ENDING: Ending = {
	kind: "end",
	state: "review-expired",
	words: "Our reviewer approved the week, but the process got to it only after the approval's 24 hours, so nothing went back. The week waits for a person, with an open question.",
	question: APPROVED_LATE,
};

// Whoever started the check may no longer send a week (step 23): it goes no further on their word.
const starterGone = (so: string): Ending => ({
	kind: "end",
	state: "blocked",
	words: `The person who started this week's check is no longer an active builder of the company, so ${so}. A person must look at the week.`,
	question: weekQuestion(GONE.starter),
});

// Nobody decided in the approval's 24 hours.
const UNANSWERED_ENDING: Ending = {
	kind: "end",
	state: "review-expired",
	words: "Our reviewer didn't answer within 24 hours, so the approval expired and nothing went back. The week waits for a person, with an open question.",
	// The question the expiry left, named in how the process ended (asking it again adds nothing).
	question: NOT_APPROVED,
};

// Nor could anyone: whoever was asked is our reviewer no longer, so their link stopped working (step 23).
const REVIEWER_GONE_ENDING: Ending = {
	kind: "end",
	state: "blocked",
	words: "The reviewer who was asked is no longer an active reviewer of the company, so nobody could approve the week and nothing went back. A person must look at the week.",
	question: REVIEWER_GONE,
};

// Or they approved it, and left before it went back.
const APPROVER_GONE_ENDING: Ending = {
	kind: "end",
	state: "blocked",
	words: "The reviewer who approved the week is no longer an active reviewer of the company, so nothing went back.",
	question: REVIEWER_GONE,
};

// A step that failed on every try. What went wrong stays in the Worker's log; the words say only what is
// sure. Once the send-back was begun, whether the week went back isn't: that is never told as a failure.
function keptFailing({ step, sending }: Reached): Ending {
	if (sending) {
		return {
			kind: "end",
			state: "outcome-unknown",
			words: "Something at Ledger Desk kept failing while the week was being sent back, so whether it went back can't be known yet. Nothing tries it again: a person looks it up and settles it.",
			question: weekQuestion("send-back outcome unknown"),
			step,
		};
	}
	return {
		kind: "end",
		state: "failed",
		words: "Something at Ledger Desk kept failing, so the week's process stopped there and nothing went back. A person must look at the week.",
		question: weekQuestion("a step kept failing"),
		step,
	};
}

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

// Cloudflare stops an instance that is paused, restarted or terminated by throwing out of whatever it is
// waiting for, in these words (the Workflows engine that wrangler runs). That is neither a step that
// failed nor a wait that ran out: it is passed on, and nothing is decided by it.
const stoppedByCloudflare = (error: unknown) => message(error).startsWith("Aborting engine:");

// What the case file keeps of an ending (spec.md, section 11.9): never its words.
function endingBody(ending: Ending): Record<string, unknown> {
	return {
		...(ending.question === undefined ? {} : { question: ending.question.kind === "week" ? ending.question.reason : ending.question.kind }),
		...(ending.checks === undefined ? {} : { checks: ending.checks }),
		...(ending.door === undefined ? {} : { door: ending.door }),
		...(ending.step === undefined ? {} : { step: ending.step }),
	};
}

// The week's fingerprint, as our reviewer's approval names it and the door checks it again.
function fingerprintOf(view: CheckedWeek["view"], questions: CheckedWeek["questions"]): string {
	return weekFingerprint({
		week: view.week,
		import: view.import,
		lines: view.lines,
		papers: view.papers,
		fields: view.fields,
		questions: questions.map((question) => question.about),
	});
}

// The start of the UTC day after the given one (YYYY-MM-DD), when the day's budget starts again.
export const nextUtcDay = (day: string) => {
	const [year, month, date] = day.split("-").map(Number) as [number, number, number];
	return Date.UTC(year, month - 1, date + 1);
};

// How long until the next day's budget: never less than nothing.
const untilNextDay = (day: string) => Math.max(0, nextUtcDay(day) - Date.now());

// The week a process checks, the process itself, and who started it, when a person did.
interface At {
	company: string;
	week: string;
	process: string;
	startedBy?: string;
}

// The approval a process asks our reviewer for: one for each process.
const approvalIdOf = (process: string) => `approval-${process}`;

interface CoordinatorStub {
	stopped(): Promise<{ stopped: boolean; reason?: string }>;
	reserve(holder: string, estimateUsd: number, now: number): Promise<{ ok: true; day: string } | { ok: false; reason: string; day: string }>;
	settle(holder: string, day: string, costUsd: number): Promise<void>;
	lock(company: string, week: string, holder: string, ttlMs: number, now: number): Promise<{ ok: true } | { ok: false; heldBy: string; until: number }>;
	unlock(company: string, week: string, holder: string): Promise<void>;
}

interface WeekWorkerStub {
	runCheck(process: string, step: "check-1" | "check-2"): Promise<{ status: string; text: string; release: string; openQuestions: number; costUsd: number }>;
	tell(process: string, state: ProcessState, words: string): Promise<void>;
	relay(): Promise<void>;
}

const coordinator = () => exports.Coordinator.getByName(COORDINATOR_NAME, NEAR_THE_DATABASE) as unknown as CoordinatorStub;
const weekWorker = (company: string, week: string) => exports.WeekWorker.getByName(weekObjectName(company, week), NEAR_THE_DATABASE) as unknown as WeekWorkerStub;

export class WeekCheck extends WorkflowEntrypoint<Env, WeekCheckParams> {
	async run(event: Readonly<WorkflowEvent<WeekCheckParams>>, step: WorkflowStep): Promise<ProcessOutput> {
		const problem = paramsProblem(event.payload, event.instanceId);
		if (problem !== undefined) {
			// The runtime reports only that a NonRetryableError ended the instance, so the reason is logged.
			console.error(`The Workflow ${event.instanceId} does nothing: ${problem}.`);
			throw new NonRetryableError(`This week's process does nothing: ${problem}.`);
		}
		const { company, week, startedBy } = event.payload;
		const at: At = { company, week, process: event.instanceId, ...(startedBy === undefined ? {} : { startedBy }) };
		const reached: Reached = { step: "check the week", sending: false, ending: false };
		try {
			return await this.#steps(step, at, reached);
		} catch (error) {
			if (reached.ending || stoppedByCloudflare(error)) throw error;
			console.error(`${at.process}: "${reached.step}" failed on every try, so the process ends: ${message(error)}`);
			return this.#end(step, at, reached, keptFailing(reached));
		}
	}

	// 8. Ends the process: a question for a person where the ending leaves one, the conversation told, and
	// the process record ended. Each its own step, so each happens once. A question that can't be left, or
	// a conversation that can't be told, never keeps the record from saying that the process ended.
	async #end(step: WorkflowStep, { company, week, process }: At, reached: Reached, ending: Ending): Promise<ProcessOutput> {
		reached.ending = true;
		const goOn = (error: unknown) => {
			if (stoppedByCloudflare(error)) throw error;
			console.error(`${process} ends as ${ending.state}, but part of its end failed on every try: ${message(error)}`);
		};
		const question = ending.question;
		if (question !== undefined) {
			const left = plannedQuestion(question, ending.words);
			await step
				.do("leave a question for a person", ENDING_STEP, async () => {
					const records = ledgerRecords(this.env, company);
					// A process that a failing step ends may have asked our reviewer just before: that approval
					// is closed with it, so its link never works for a process that is over.
					if (ending.step !== undefined) await records.expireWaiting(approvalIdOf(process), left);
					await records.askQuestions(week, [left]);
				})
				.catch(goOn);
		}
		await step
			.do("tell the conversation", STEP, async () => {
				await weekWorker(company, week).tell(process, ending.state, ending.words);
			})
			.catch(goOn);
		const state = await step.do("end the process", ENDING_STEP, async () => {
			const ended = (await processRecords(this.env, company).endProcess(week, process, ending.state, Date.now(), endingBody(ending))) ?? ending.state;
			await this.#sendNotices(company, week);
			return ended;
		});
		return { process, state, words: ending.words };
	}

	// What a step just wrote for the people who asked to be told goes out at once (step 23). It is only
	// news: one that can't be sent now goes with the next hourly check, and neither a failure nor a long
	// wait for the week's object ever fails the step.
	async #sendNotices(company: string, week: string): Promise<void> {
		let timer: ReturnType<typeof setTimeout> | undefined;
		const longEnough = new Promise<void>((resolve) => {
			timer = setTimeout(resolve, NOTICES_WAIT_MS);
		});
		const sent = weekWorker(company, week)
			.relay()
			.catch((error: unknown) => console.error(`The week ${week}'s notices couldn't be sent now: ${message(error)}`));
		await Promise.race([sent, longEnough]);
		clearTimeout(timer);
	}

	// Whether whoever started the check may still send a week, read from the company's members now. A week
	// that started by itself has no such person, nor does one that began before step 23.
	async #starterStillMay({ company, startedBy }: At): Promise<boolean> {
		return startedBy === undefined || may(await processRecords(this.env, company).activeRole(startedBy), "sent_everything");
	}

	// The process's steps, in order, to its ending.
	async #steps(step: WorkflowStep, at: At, reached: Reached): Promise<ProcessOutput> {
		const { company, week, process } = at;
		const end = (ending: Ending) => this.#end(step, at, reached, ending);
		const doing = (name: string) => {
			reached.step = name;
			return name;
		};

		// 1. Check the week: the worker reads the papers and checks it.
		const first = await this.#modelStep(step, doing("check the week"), { ...at, short: "check-1" });
		if (first.kind !== "checked") return end(first.kind === "stopped" ? STOPPED_ENDING : overBudget(first.reason, "the week's check"));
		if (first.outcome !== "done") return end(didNotFinish(first.outcome));
		let release = first.release;

		// 2. and 3. Wait for the builder's answers, then check the week again: only if questions wait.
		// The process first records that it waits, under the same lock as each answer, so an answer
		// given before then (to a paper's question, during the first check) can't wake it early; and
		// when no question of the builder's is left unanswered by then, it doesn't wait at all.
		if (first.openQuestions > 0) {
			const unanswered = await step.do(doing("start waiting for the builder's answers"), STEP, async () => {
				await holdAt("process:awaiting");
				const missing = await processRecords(this.env, company).awaitAnswers(week, process, Date.now());
				if (missing > 0) await this.#sendNotices(company, week);
				return missing;
			});
			if (unanswered > 0) {
				try {
					await step.waitForEvent(doing("wait for the builder's answers"), { type: "answers-done", timeout: ANSWERS_WAIT });
				} catch (error) {
					if (stoppedByCloudflare(error)) throw error;
					// Two days passed: the week goes on, with the questions still open.
				}
			}
			const again = await this.#modelStep(step, doing("check the week again"), { ...at, short: "check-2" });
			if (again.kind !== "checked") return end(again.kind === "stopped" ? STOPPED_ENDING : overBudget(again.reason, "the week's second check (the first one ran)"));
			if (again.outcome !== "done") return end(didNotFinish(again.outcome));
			release = again.release;
		}

		// 4. Check the stop switch, then ask our reviewer, after the hard checks.
		if (await this.#stopSwitch(step, doing("check the stop switch before asking our reviewer"))) return end(STOPPED_ENDING);
		const asked = await step.do(doing("ask our reviewer"), STEP, async () => {
			const answer = await this.#askReviewer(at, release);
			if (answer.kind === "asked") await this.#sendNotices(company, week);
			return answer;
		});
		if (asked.kind === "end") return end(asked);

		// 5. Wait for our reviewer, for the link's 24 hours. The click's event only wakes the process:
		// the approval's record says what was decided.
		let woken = false;
		try {
			await step.waitForEvent(doing("wait for our reviewer"), { type: "week-review", timeout: "24 hours" });
			woken = true;
		} catch (error) {
			if (stoppedByCloudflare(error)) throw error;
			// No click came in 24 hours.
		}

		// 6. Check the approval: the five checks of trusted code, then the week against the one approved
		// (spec.md, section 11.4).
		const checked = await step.do(doing("check the approval"), STEP, async () => this.#checkApproval(at, asked.approval, woken));
		if (checked.kind === "end") return end(checked);

		// 7. Decide to send the week back: the decision, recorded before its action, names what the
		// worker read (the approval, and the week's fingerprint as our reviewer approved it) and the KSoR
		// documents and versions the week's fields rest on (spec.md, section 11.9).
		const key = `send-back:${process}`;
		await step.do(doing("decide to send the week back"), STEP, async () => {
			await processRecords(this.env, company).addCaseRecord(week, {
				id: `decision-send-back:${process}`,
				what: "decision_send_back",
				body: { process, approval: asked.approval, fingerprint: checked.fingerprint },
				occurredAt: Date.now(),
				by: WORKER_PRINCIPAL,
				reliedOn: checked.reliedOn,
				evidence: [{ approval: asked.approval }, { doorOperation: "send_back_week", key }],
			});
		});

		// 7, continued. Write the week's spreadsheet, check the stop switch, then send the week back,
		// through the door: the week never goes back without its spreadsheet (spec.md, section 12.3),
		// and never while the stop switch is on.
		const sheet = await step.do(doing("write the spreadsheet"), STEP, async () => this.#writeSheet(company, week, process, release, asked.approval));
		if (sheet.kind === "end") return end(sheet);
		// With the switch, whether whoever started the check may still send a week: read here, and saved, so a try of
		// the next step that already sent the week back is never told as stopped.
		const held = await step.do(doing("check the stop switch before sending the week back"), STEP, async (): Promise<boolean | "starter-gone"> => {
			if ((await coordinator().stopped()).stopped) return true;
			return (await this.#starterStillMay(at)) ? false : "starter-gone";
		});
		if (held === "starter-gone") return end(starterGone("nothing went back, though our reviewer approved it"));
		if (held) return end(STOPPED_ENDING);
		reached.sending = true;
		const sent = await step.do(doing("send the week back"), STEP, async () => this.#sendBack(company, week, process, key, release, asked.approval));
		if (sent.kind === "end") return end(sent);
		return end({ kind: "end", state: "sent-back", words: `The week ${week} was approved by our reviewer and sent back to the builder.` });
	}

	// Whether the stop switch is on, read in a step of its own just before a step with consequences:
	// its answer is saved, so the step after it is never stopped by a later read when it is tried again.
	async #stopSwitch(step: WorkflowStep, name: string): Promise<boolean> {
		return step.do(name, STEP, async () => (await coordinator().stopped()).stopped);
	}

	// A model step: the stop switch, the week's lock, the day's budget, then one run of the worker in
	// the week's Durable Object. Waits for the next day's budget at most three times.
	//
	// How long that wait lasts is worked out in the step before it and saved with its answer. Worked out
	// here, or given as a time, it would be in the past once the wait is over, and Cloudflare refuses
	// that: any later restart replays this line, and would end the process.
	async #modelStep(step: WorkflowStep, name: string, at: At & { short: "check-1" | "check-2" }): Promise<ModelStep> {
		let result = await step.do(name, MODEL_STEP, async () => this.#runModel(at));
		for (let wait = 1; result.kind === "over-budget" && wait <= BUDGET_WAITS; wait++) {
			await step.sleep(`wait for the next day's budget (${wait}) to ${name}`, result.waitMs ?? untilNextDay(result.day));
			result = await step.do(`${name}, after waiting for the budget (${wait})`, MODEL_STEP, async () => this.#runModel(at));
		}
		return result;
	}

	async #runModel(at: At & { short: "check-1" | "check-2" }): Promise<ModelStep> {
		const holder = `${at.process}.${at.short}`;
		const now = Date.now();
		if ((await coordinator().stopped()).stopped) return { kind: "stopped" };
		const lock = () => coordinator().lock(at.company, at.week, holder, LOCK_TTL_MS, now);
		let locked = await lock();
		if (!locked.ok && locked.heldBy.startsWith(`${at.process}.`)) {
			// This process's own earlier check still has the lock, because freeing it failed. Its steps run
			// one after another, so that check is over.
			await coordinator().unlock(at.company, at.week, locked.heldBy);
			locked = await lock();
		}
		if (!locked.ok) throw new Error(`The week ${at.week} is held by ${locked.heldBy} until ${new Date(locked.until).toISOString()}.`);
		try {
			// A step tried again keeps the reservation of its first try. A try that failed leaves it
			// held for the day: what that try's run cost isn't known here.
			const reserved = await coordinator().reserve(holder, RESERVE_USD, now);
			if (!reserved.ok) return { kind: "over-budget", reason: reserved.reason, day: reserved.day, waitMs: untilNextDay(reserved.day) };
			const checked = await weekWorker(at.company, at.week).runCheck(at.process, at.short);
			await coordinator().settle(holder, reserved.day, checked.costUsd);
			return { kind: "checked", outcome: checked.status, openQuestions: checked.openQuestions, release: checked.release };
		} finally {
			await coordinator()
				.unlock(at.company, at.week, holder)
				.catch(() => undefined);
		}
	}

	// The context a tool's door calls take, for the worker in this company's week: trusted code's own,
	// never a model's. Nothing is kept across tries: every key here is made from the process's ID.
	#context(company: string, week: string, release: string): ToolContext {
		return {
			caller: { company, principal: WORKER_PRINCIPAL },
			week,
			release,
			door: createDoor(this.env),
			records: ledgerRecords(this.env, company),
			process: processRecords(this.env, company),
			readPaper: () => Promise.reject(new Error("The week's process reads no paper itself.")),
			keep: async (_name, make) => make(),
			remember: async (_name, make) => make(),
			now: () => Date.now(),
			hold: holdAt,
			answer: () => Promise.resolve(undefined),
		};
	}

	// The hard checks, then the approval our reviewer is asked for, recorded with this process's own
	// ID, so a step tried again records the same one.
	//
	// A try that recorded the approval already stands, and the checks don't run again: they passed
	// then, and "check the approval" compares the week with the approval anyway. So a try after one
	// that failed past the recording never ends the process while that approval still waits, its
	// link working.
	async #askReviewer(at: At, release: string): Promise<Ending | { kind: "asked"; approval: string; expiresAt: number }> {
		const { company, week, process } = at;
		const context = this.#context(company, week, release);
		const approval = approvalIdOf(process);
		let recorded = await context.records.approval(approval);
		if (recorded === undefined) {
			const checked = await checkTheWeek(context);
			if (!checked.ok) throw new Error(checked.answer.text);
			const { view, questions, checks } = checked.week;
			if (view.sentBack) {
				return { kind: "end", state: "blocked", words: `The week ${week} was already sent back before its process asked our reviewer. A person must look at the week.`, question: weekQuestion("sent back outside its process") };
			}
			if (!checks.passed) {
				return {
					kind: "end",
					state: "blocked",
					words: `A hard check failed, so our reviewer wasn't asked and nothing went back. ${failedChecks(checks.failed)}`,
					question: weekQuestion("a hard check failed"),
					checks: failedCheckNames(checks.failed),
				};
			}
			const reviewer = await context.records.activeReviewer();
			if (reviewer === undefined) {
				return { kind: "end", state: "blocked", words: "This company has no active reviewer, so no one could be asked and nothing went back.", question: weekQuestion(GONE.noReviewer) };
			}
			// Last, so it is as they stand when our reviewer is asked.
			if (!(await this.#starterStillMay(at))) return starterGone("our reviewer wasn't asked and nothing went back");
			await context.records.recordApproval({ id: approval, week, reviewer, fingerprint: fingerprintOf(view, questions), expiresAt: Date.now() + APPROVAL_TTL_MS, release, process });
			await holdAt("process:asked");
			recorded = await context.records.approval(approval);
			if (recorded === undefined) throw new Error(`The approval ${approval} wasn't recorded.`);
		}
		await context.process.addCaseRecord(week, {
			id: `approval-requested:${approval}`,
			what: "approval_requested",
			body: {
				approval,
				reviewer: recorded.reviewer,
				expiresAt: new Date(recorded.expiresAt).toISOString(),
				openQuestions: (await context.records.openQuestions(week)).length,
			},
			// When it was asked, by the Worker's clock: its 24 hours run from then.
			occurredAt: recorded.expiresAt - APPROVAL_TTL_MS,
			by: WORKER_PRINCIPAL,
			evidence: [{ approval }],
		});
		return { kind: "asked", approval, expiresAt: recorded.expiresAt };
	}

	// What our reviewer decided, and the five checks before anything goes back: who approved, that
	// they still may (and whoever started the check too, from step 23), that the approval names this
	// very week and process, that it is still valid, and that the worker isn't stopped. Then the week as
	// it is now, against the week approved.
	async #checkApproval(at: At, id: string, woken: boolean): Promise<Ending | { kind: "approved"; fingerprint: string; reliedOn: { document: string; version: string }[] }> {
		const { company, week, process } = at;
		const records = ledgerRecords(this.env, company);
		const processes = processRecords(this.env, company);
		let approval: ApprovalRecord | undefined = await records.approval(id);
		if (approval === undefined) return { kind: "end", state: "failed", words: "The approval's record can't be found, so nothing went back. A person must look at the week.", question: weekQuestion("approval missing") };
		// Whether whoever was asked is our reviewer still, read once for all that follows.
		const stillReviewer = (await processes.activeRole(approval.reviewer)) === "reviewer";
		if (approval.status === "waiting") {
			if (woken) {
				// A click wakes the process only after the review page recorded it.
				return { kind: "end", state: "failed", words: "Our reviewer's click arrived, but their decision isn't recorded, so nothing went back. A person must look at the week.", question: weekQuestion("click not recorded") };
			}
			const left = stillReviewer
				? plannedQuestion(NOT_APPROVED, "Our reviewer didn't answer within 24 hours, so the week wasn't sent back. A person must look at it.")
				: plannedQuestion(REVIEWER_GONE, REVIEWER_GONE_ENDING.words);
			approval = (await records.expireWaiting(id, left)) ?? approval;
		}
		if (approval.status === "approved" || approval.status === "rejected") {
			await processes.addCaseRecord(week, {
				id: `review-decided:${approval.id}`,
				what: "review_decided",
				body: { approval: approval.id, decision: approval.status, reason: approval.reason },
				// When our reviewer decided: the click's own time, which the review page recorded, not
				// when the process read it (the hourly check may deliver the click an hour later).
				occurredAt: approval.decidedAt ?? Date.now(),
				by: approval.decidedBy ?? approval.reviewer,
				evidence: [{ approval: approval.id }],
			});
		}
		switch (approval.status) {
			case "waiting":
			case "expired":
				return stillReviewer ? UNANSWERED_ENDING : REVIEWER_GONE_ENDING;
			case "rejected":
				return { kind: "end", state: "rejected", words: `Our reviewer rejected the week, so nothing went back and nothing was changed. Their reason: ${approval.reason ?? "(none given)"}` };
			case "approved":
				break;
		}
		// 1. Who approved: the reviewer the approval names, no one else.
		if (approval.decidedBy !== approval.reviewer) {
			return { kind: "end", state: "blocked", words: "The approval was decided by someone other than the reviewer it names, so it doesn't count and nothing went back.", question: weekQuestion("approved by someone else") };
		}
		// 2. That they may: still an active reviewer of the company. And whoever started the check may still
		// send a week.
		if (!stillReviewer) return APPROVER_GONE_ENDING;
		if (!(await this.#starterStillMay(at))) return starterGone("nothing went back, though our reviewer approved it");
		// 3. That it names this very week, for this very process.
		if (approval.week !== week || approval.process !== process) {
			return { kind: "end", state: "blocked", words: "The approval doesn't name this week's process, so nothing went back.", question: weekQuestion("approval for another process") };
		}
		// 4. That it is still valid, by the Worker's clock.
		if (Date.now() >= approval.expiresAt) return APPROVED_LATE_ENDING;
		// 5. That the worker isn't stopped.
		if ((await coordinator().stopped()).stopped) return STOPPED_ENDING;
		// The week now, against the week our reviewer approved.
		const checked = await checkTheWeek(this.#context(company, week, approval.release ?? ""));
		if (!checked.ok) throw new Error(checked.answer.text);
		const { view, questions, checks } = checked.week;
		if (fingerprintOf(view, questions) !== approval.fingerprint) return CHANGED_ENDING;
		if (!checks.passed) {
			return {
				kind: "end",
				state: "blocked",
				words: `A hard check now fails, so nothing went back. ${failedChecks(checks.failed)}`,
				question: weekQuestion("a hard check failed"),
				checks: failedCheckNames(checks.failed),
			};
		}
		return { kind: "approved", fingerprint: approval.fingerprint, reliedOn: documentsReliedOn(view.fields) };
	}

	// The checked week's spreadsheet (spec.md, sections 12.3 and 12.4), written once: a step tried
	// again after the case file names it finds it there, and writes nothing.
	// - The week is read and checked again first, as the door will check it: every hard check, then
	//   the spreadsheet's, on one view of the week. A week that changed since our reviewer approved it
	//   (a late paper, say) gets no spreadsheet, and the process ends `changed`.
	// - The file written is the one that was read back and checked, kept under its company in the
	//   papers bucket, and named in the case file by its key and SHA-256, with counts only.
	async #writeSheet(
		company: string,
		week: string,
		process: string,
		release: string,
		approvalId: string,
	): Promise<Ending | { kind: "written"; key: string; sha256: string }> {
		const context = this.#context(company, week, release);
		const id = `sheet-written:${process}`;
		const kept = (await context.process.caseFile(week)).find((record) => record.id === id);
		const named = kept?.evidence[0] as { sheet?: unknown; sha256?: unknown } | undefined;
		if (typeof named?.sheet === "string" && typeof named.sha256 === "string") return { kind: "written", key: named.sheet, sha256: named.sha256 };
		await holdAt("process:sheet");
		const key = sheetObjectKey(company, week, process);
		// An ending writes no spreadsheet, and removes the file a try before this one put but didn't
		// name in the case file: a week that changed or failed a check keeps none. Removing a file
		// that isn't there does nothing.
		const noSheet = async (ending: Ending): Promise<Ending> => {
			await this.env.PAPERS.delete(key);
			return ending;
		};
		const approval = await context.records.approval(approvalId);
		if (approval === undefined) {
			return noSheet({ kind: "end", state: "failed", words: "The approval's record can't be found, so nothing went back. A person must look at the week.", question: weekQuestion("approval missing") });
		}
		const checked = await checkTheWeek(context);
		if (!checked.ok) throw new Error(checked.answer.text);
		const { view, questions, checks, sheet } = checked.week;
		if (fingerprintOf(view, questions) !== approval.fingerprint) return noSheet(CHANGED_ENDING);
		if (sheet === undefined) {
			return noSheet({
				kind: "end",
				state: "blocked",
				words: `A hard check now fails, so nothing went back. ${failedChecks(checks.failed)}`,
				question: weekQuestion("a hard check failed"),
				checks: failedCheckNames(checks.failed),
			});
		}
		if (!checks.passed) {
			return noSheet({
				kind: "end",
				state: "blocked",
				words: `The week's spreadsheet failed its checks, so nothing went back. ${failedChecks(checks.failed)}`,
				question: weekQuestion("spreadsheet checks failed"),
				checks: failedCheckNames(checks.failed),
			});
		}
		const sha256 = sha256Hex(sheet.bytes);
		await this.env.PAPERS.put(key, sheet.bytes, { httpMetadata: { contentType: XLSX_TYPE }, sha256 });
		await holdAt("process:sheet-put");
		await context.process.addCaseRecord(week, {
			id,
			what: "sheet_written",
			body: { process, lines: sheet.built.sheet.lines.length, questions: sheet.built.sheet.questions.length },
			occurredAt: Date.now(),
			by: WORKER_PRINCIPAL,
			evidence: [{ sheet: key, sha256 }],
		});
		return { kind: "written", key, sha256 };
	}

	// The send-back, through the door, under a key made from the process's ID: a step tried again
	// sends it once, and the door answers what it recorded. The door checks the approval itself,
	// again. The stop switch was read in the step before this one, so a try that sent the week back
	// and failed after it is never reported as stopped. The door's refusals end the process as the
	// spec names them: the week changed since its approval, `changed`; the approval no longer counts
	// because its 24 hours passed, `review-expired`; anything else, `failed`.
	async #sendBack(company: string, week: string, process: string, key: string, release: string, approvalId: string): Promise<Ending | { kind: "sent" }> {
		await holdAt("process:send");
		const context = this.#context(company, week, release);
		const answer = await command(context, { operation: "send_back_week", key, input: { week } });
		if (answer.outcome === "COMMITTED") {
			await holdAt("process:sent");
			await context.process.addCaseRecord(week, {
				id: `sent-back:${process}`,
				what: "sent_back",
				body: { process },
				occurredAt: Date.now(),
				by: WORKER_PRINCIPAL,
				evidence: [{ doorOperation: "send_back_week", key, decision: answer.decision }],
			});
			return { kind: "sent" };
		}
		// Still running in another call, or the door can't record its evidence now: tried again.
		if (answer.outcome === "EXECUTING" || answer.outcome === "EVIDENCE_STORE_UNAVAILABLE") throw new Error(notCommitted(answer, "Sending the week back").text);
		if (answer.outcome === "OUTCOME_UNKNOWN") {
			return {
				kind: "end",
				state: "outcome-unknown",
				words: "Whether the week went back can't be known yet (OUTCOME_UNKNOWN). Nothing tries it again: a person looks it up and settles it.",
				question: weekQuestion("send-back outcome unknown"),
				door: { decision: answer.decision, outcome: answer.outcome },
			};
		}
		if (answer.outcome === "IDEMPOTENCY_CONFLICT") {
			return { kind: "end", state: "failed", words: `${notCommitted(answer, "Sending the week back").text} Nothing went back.`, question: weekQuestion("send-back refused") };
		}
		const door = { decision: answer.decision, outcome: answer.outcome, ...(answer.outcome === "DENIED" ? { code: answer.code } : {}) };
		if (answer.outcome === "DENIED" && answer.code === "APPROVAL_MISMATCH") return { ...CHANGED_ENDING, door };
		if (answer.outcome === "PENDING_APPROVAL") {
			const approval = await context.records.approval(approvalId);
			if (approval !== undefined && Date.now() >= approval.expiresAt) return { ...APPROVED_LATE_ENDING, door };
			// The door looked at our reviewer once more, and they had left since the approval was checked.
			if (approval !== undefined && (await context.process.activeRole(approval.reviewer)) !== "reviewer") return { ...APPROVER_GONE_ENDING, door };
		}
		return { kind: "end", state: "failed", words: `${notCommitted(answer, "Sending the week back").text} Nothing went back.`, question: weekQuestion("send-back refused"), door };
	}
}

// Which check ran out: the first, or the second, after the first one ran and recorded what it found.
function overBudget(reason: string, which: "the week's check" | "the week's second check (the first one ran)"): Ending {
	return {
		kind: "end",
		state: "over-budget",
		words: `The worker's model budget had no room for another run on four days running (the first try, and once more after each of three waits for the next day), so ${which} didn't run, and nothing went to our reviewer. ${reason} A person must look at the week.`,
		question: weekQuestion("model budget ran out"),
	};
}

function didNotFinish(outcome: string): Ending {
	return {
		kind: "end",
		state: "failed",
		words: `The worker's check of the week didn't finish (${outcome}), so nothing went to our reviewer. A person must look at the week.`,
		question: weekQuestion("the check didn't finish"),
	};
}
