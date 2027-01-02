// What a week's process does when a step of it fails on every try (spec.md, section 11.1), as when the
// database can't be reached for a long while: it ends in a clear state, with a question for a person, and
// never stays "being checked" for ever. And what a step tried again finds: its own lock, its own budget,
// and a wait that is long over. My co-founder's tests, from its review of 31 December 2026.
import { abortAllDurableObjects, introspectWorkflowInstance } from "cloudflare:test";
import { fauxAssistantMessage, fauxToolCall } from "@earendil-works/pi-ai/providers/faux";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Coordinator } from "../src/process/coordinator";
import { recordedPi, recordedReader } from "../src/recorded";
import { testHolds } from "../src/testing/holds";
import { approvals, asOwner, PRINCIPALS, questions, seedCompany, seedNamedCompany, setRelease, workerOutcomes } from "../test/helpers/db";
import { loadFake } from "../test/helpers/fake";
import { coordinator, PROCESS_RELEASE, processIdOf, processRow, weekChecks, weekProcess } from "../test/helpers/process";
import { by, memberSignedIn } from "../test/helpers/sign-in";
import { until } from "../test/helpers/wait";
import { paperBytes, readerAnswer, WEEK, WEEK_FILE, weekCsv } from "../test/helpers/week";
import { LONG, readings, review, script, sendBackDecisions, tokenOf, waitingApproval } from "../test/helpers/worker";

const OUTAGE = new Error("The database can't be reached (a test's error).");
const CHECKED_TWICE = [
	{ call: "check_week" },
	{ say: "Checked. The questions wait for the builder." },
	{ call: "check_week" },
	{ say: "Checked again. The questions still open go to our reviewer." },
];

afterEach(async () => {
	recordedPi.setResponses([]);
	recordedReader.setResponses([]);
	testHolds.reset();
	(await loadFake()).reset();
});

type Modifier = Parameters<Parameters<Awaited<ReturnType<typeof introspectWorkflowInstance>>["modify"]>[0]>[0];

// A made-up company whose week is ready, with its process changed as the test says before it starts.
async function started(change: (m: Modifier) => Promise<void>, company?: string) {
	if (company === undefined) {
		company = await seedCompany();
		await setRelease(company, PROCESS_RELEASE);
	}
	const week = weekProcess(company);
	expect(await week.importWeek(PRINCIPALS.builder, weekCsv, WEEK_FILE, "op-import")).toMatchObject({ status: "imported" });
	const check = await introspectWorkflowInstance(weekChecks(), processIdOf(company));
	await check.modify(async (m) => {
		await m.disableRetryDelays();
		await change(m);
	});
	expect(await week.sentEverything(PRINCIPALS.builder, "op-sent")).toMatchObject({ status: "recorded", start: { status: "started" } });
	return { company, week, check };
}

const reasonsOf = async (company: string) => (await questions(company)).filter((asked) => asked.about.kind === "week").map((asked) => (asked.about as { reason: string }).reason);

const endedBody = async (company: string) =>
	asOwner(async (client) => (await client.query("select body from case_records where company = $1 and what = 'process_ended'", [company])).rows.map((row) => row.body as Record<string, unknown>));

describe("a step that fails on every try", () => {
	it(
		"ends the process as failed when it is the week's check, with a question for a person, and the conversation told",
		async () => {
			const { company, week, check } = await started((m) => m.mockStepError({ name: "check the week" }, OUTAGE));
			await using _check = check;
			await check.waitForStatus("complete");
			const output = (await check.getOutput()) as { state: string; words: string };
			expect(output).toMatchObject({ state: "failed", words: expect.stringContaining("nothing went back") });
			// What went wrong is for the Worker's log only.
			expect(JSON.stringify(output)).not.toContain("a test's error");
			expect(await processRow(company)).toMatchObject({ state: "failed" });
			expect(await reasonsOf(company)).toEqual(["a step kept failing"]);
			expect(await endedBody(company)).toEqual([{ process: processIdOf(company), state: "failed", question: "a step kept failing", step: "check the week" }]);
			expect(await week.told()).toEqual([expect.objectContaining({ state: "failed" })]);
			expect(await workerOutcomes(company)).toEqual([]);
			expect(await approvals(company)).toEqual([]);
		},
		LONG,
	);

	it(
		"closes the approval that still waited, so its link never works for a process that is over",
		async () => {
			script(CHECKED_TWICE);
			const { company, week, check } = await started(async (m) => {
				await m.forceEventTimeout({ name: "wait for the builder's answers" });
				await m.forceEventTimeout({ name: "wait for our reviewer" });
				await m.mockStepError({ name: "check the approval" }, OUTAGE);
			});
			await using _check = check;
			await check.waitForStatus("complete");
			expect(await check.getOutput()).toMatchObject({ state: "failed" });
			expect(await processRow(company)).toMatchObject({ state: "failed" });
			expect(await approvals(company)).toEqual([expect.objectContaining({ status: "expired" })]);
			const [link] = await week.approvals();
			expect((await review(tokenOf(link?.link ?? ""), "approve")).status).toBe(410);
			expect(await sendBackDecisions(company)).toEqual([]);
			expect(await reasonsOf(company)).toEqual(["a step kept failing"]);
		},
		LONG,
	);

	it(
		"never says that nothing went back once the send-back was begun",
		async () => {
			script(CHECKED_TWICE);
			const { company, week, check } = await started(async (m) => {
				await m.forceEventTimeout({ name: "wait for the builder's answers" });
				await m.mockStepError({ name: "send the week back" }, OUTAGE);
			});
			await using _check = check;
			const approval = await waitingApproval(week);
			expect((await review(tokenOf(approval.link), "approve")).status).toBe(200);
			await check.waitForStatus("complete");
			const output = (await check.getOutput()) as { state: string; words: string };
			expect(output).toMatchObject({ state: "outcome-unknown", words: expect.stringContaining("can't be known yet") });
			expect(output.words).not.toMatch(/nothing went back/i);
			expect(await processRow(company)).toMatchObject({ state: "outcome-unknown" });
			expect(await reasonsOf(company)).toEqual(["send-back outcome unknown"]);
		},
		LONG,
	);

	it(
		"records how a week ended even when the conversation can't be told",
		async () => {
			script(CHECKED_TWICE);
			const { company, week, check } = await started(async (m) => {
				await m.forceEventTimeout({ name: "wait for the builder's answers" });
				await m.mockStepError({ name: "tell the conversation" }, OUTAGE);
			});
			await using _check = check;
			const approval = await waitingApproval(week);
			expect((await review(tokenOf(approval.link), "approve")).status).toBe(200);
			await check.waitForStatus("complete");
			expect(await check.getOutput()).toMatchObject({ state: "sent-back" });
			expect(await processRow(company)).toMatchObject({ state: "sent-back" });
			expect(await sendBackDecisions(company)).toEqual([expect.objectContaining({ outcome: "ALLOW" })]);
			expect(await reasonsOf(company)).toEqual([]);
		},
		LONG,
	);

	it(
		"isn't ended twice when the end itself can't be recorded: the hourly check names the week",
		async () => {
			const { company, week, check } = await started(async (m) => {
				await m.mockStepError({ name: "check the week" }, OUTAGE);
				await m.mockStepError({ name: "end the process" }, OUTAGE);
			});
			await using _check = check;
			await check.waitForStatus("errored");
			expect(await processRow(company)).toMatchObject({ state: "started" });
			expect(await week.told()).toHaveLength(1);
			expect((await week.hourly(Date.now())).report.join(" ")).toMatch(/recorded as started, but its Workflow is errored/);
		},
		LONG,
	);
});

describe("a step tried again, or replayed after a restart", () => {
	it(
		"goes on when its wait for the next day's budget is already over",
		async () => {
			script([{ call: "check_week" }, { say: "Checked." }]);
			// The first check found the budget full on a day long past, as a restart after the wait finds it.
			const { company, check } = await started((m) => m.mockStepResult({ name: "check the week" }, { kind: "over-budget", reason: "The budget is full.", day: "2026-12-01" }));
			await using _check = check;
			expect(await check.waitForStepResult({ name: "check the week, after waiting for the budget (1)" })).toMatchObject({ kind: "checked", outcome: "done" });
			expect(await processRow(company)).toMatchObject({ state: "started" });
		},
		LONG,
	);

	it(
		"takes over the week's lock that its own first check couldn't free",
		async () => {
			script(CHECKED_TWICE);
			const { company, check } = await started(async () => undefined);
			await using _check = check;
			await check.waitForStepResult({ name: "start waiting for the builder's answers" });
			// As if freeing the lock had failed after the first check.
			expect(await coordinator().lock(company, WEEK, `${processIdOf(company)}.check-1`, 15 * 60 * 1000, Date.now())).toEqual({ ok: true });
			await check.modify((m) => m.mockEvent({ type: "answers-done", payload: {} }));
			expect(await check.waitForStepResult({ name: "check the week again" })).toMatchObject({ kind: "checked", outcome: "done" });
		},
		LONG,
	);

	it("counts one run's cost once, when the step's answer was lost after it was settled", async () => {
		const holder = `a-test-run-${crypto.randomUUID()}`;
		const now = Date.UTC(2031, 5, 1, 12);
		expect(await coordinator().reserve(holder, 0.15, now)).toEqual({ ok: true, day: "2031-06-01" });
		await coordinator().settle(holder, "2031-06-01", 0.02);
		// The step is tried again, the same day and after midnight.
		for (const at of [now + 60_000, now + 24 * 60 * 60 * 1000]) {
			const again = await coordinator().reserve(holder, 0.15, at);
			expect(again.ok).toBe(true);
			await coordinator().settle(holder, again.day, 0.02);
		}
		expect(await coordinator().spent("2031-06-01")).toMatchObject({ reservedUsd: 0, spentUsd: 0.02 });
		expect(await coordinator().spent("2031-06-02")).toMatchObject({ reservedUsd: 0, spentUsd: 0 });
	});
});

describe("a check whose tools couldn't finish (spec.md, section 11.1)", () => {
	const DOWN = "the made-up records can't be reached";
	const noChange = async () => undefined;
	const openIn = async (company: string) => (await questions(company)).filter((asked) => asked.status === "open").length;
	// The runs of a company's first check, by the end of their names, and how each ended.
	const runsOf = async (company: string) => (await workerOutcomes(company)).map(({ run, outcome }) => [run.replace(processIdOf(company), ""), outcome]);
	// The model's service refuses a call, in words Pi doesn't try again by itself, so the run ends at once.
	const refused = () => fauxAssistantMessage("", { stopReason: "error", errorMessage: "The made-up model service refused this call." });
	const checks = () => fauxAssistantMessage([fauxToolCall("check_week", {})], { stopReason: "toolUse" });

	it(
		"isn't lost to one short error: the tool is tried again, in the same run",
		async () => {
			const company = await seedCompany();
			await setRelease(company, PROCESS_RELEASE);
			const fake = await loadFake();
			const model = script([{ call: "check_week" }, { say: "Checked." }]);
			const { check } = await started(async () => fake.cantRead(company, DOWN, 1), company);
			await using _check = check;
			expect(await check.waitForStepResult({ name: "check the week" })).toMatchObject({ kind: "checked", outcome: "done", openQuestions: await openIn(company) });
			expect(await openIn(company)).toBeGreaterThan(0);
			expect(model.calls()).toBe(2);
			expect(await workerOutcomes(company)).toEqual([expect.objectContaining({ run: `${processIdOf(company)}.check-1`, outcome: "done" })]);
		},
		LONG,
	);

	it(
		"is made again, in a run of its own, once the records can be reached: the week goes on, and never ends blocked",
		async () => {
			const company = await seedCompany();
			await setRelease(company, PROCESS_RELEASE);
			const fake = await loadFake();
			const reachable = () => {
				fake.canRead(company);
				return true;
			};
			script([{ call: "check_week" }, { say: "The week can't be checked now.", after: reachable }, { call: "check_week" }, { say: "Checked." }]);
			const { check } = await started(async () => fake.cantRead(company, DOWN), company);
			await using _check = check;
			expect(await check.waitForStepResult({ name: "check the week" })).toMatchObject({ kind: "checked", outcome: "done", openQuestions: await openIn(company) });
			expect(await openIn(company)).toBeGreaterThan(0);
			expect((await workerOutcomes(company)).map((row) => row.run)).toEqual([`${processIdOf(company)}.check-1`, `${processIdOf(company)}.check-1.2`]);
			expect(await processRow(company)).toMatchObject({ state: "started" });
		},
		LONG,
	);

	it(
		"ends the process as failed after three runs, never as checked",
		async () => {
			const company = await seedCompany();
			await setRelease(company, PROCESS_RELEASE);
			const fake = await loadFake();
			const model = script(Array.from({ length: 5 }, () => [{ call: "check_week" }, { say: "The week can't be checked now." }]).flat());
			const { check } = await started(async () => fake.cantRead(company, DOWN), company);
			await using _check = check;
			await check.waitForStatus("complete");
			expect(await check.getOutput()).toMatchObject({ state: "failed", words: expect.stringContaining("nothing went to our reviewer") });
			expect(model.calls()).toBe(6);
			expect(await reasonsOf(company)).toEqual(["the check didn't finish"]);
			expect(await approvals(company)).toEqual([]);
		},
		LONG,
	);

	it(
		"is made again for as long as its step is tried, when the model's service gives no answer at all",
		async () => {
			const company = await seedCompany();
			await setRelease(company, PROCESS_RELEASE);
			recordedPi.setResponses([refused(), refused(), refused(), refused(), checks(), fauxAssistantMessage("Checked.")]);
			const { check } = await started(noChange, company);
			await using _check = check;
			expect(await check.waitForStepResult({ name: "check the week" })).toMatchObject({ kind: "checked", outcome: "done" });
			expect(await openIn(company)).toBeGreaterThan(0);
			expect(await runsOf(company)).toEqual([[".check-1", "failed"], [".check-1.2", "failed"], [".check-1.3", "failed"], [".check-1.4", "failed"], [".check-1.5", "done"]]);
			expect(await processRow(company)).toMatchObject({ state: "started" });
		},
		LONG,
	);

	it(
		"but at most three times when the model's service breaks off in the middle, since each of those costs money",
		async () => {
			const company = await seedCompany();
			await setRelease(company, PROCESS_RELEASE);
			recordedPi.setResponses(Array.from({ length: 5 }, () => [checks(), refused()]).flat());
			const { check } = await started(noChange, company);
			await using _check = check;
			await check.waitForStatus("complete");
			expect(await check.getOutput()).toMatchObject({ state: "failed", words: expect.stringContaining("nothing went to our reviewer") });
			expect(await runsOf(company)).toEqual([[".check-1", "failed"], [".check-1.2", "failed"], [".check-1.3", "failed"]]);
		},
		LONG,
	);

	it(
		"is made again after a run that used up its rounds while the records couldn't be reached",
		async () => {
			const company = await seedCompany();
			await setRelease(company, PROCESS_RELEASE);
			const fake = await loadFake();
			script([...Array.from({ length: 11 }, () => ({ call: "show_case_file" })), { call: "check_week" }, { call: "check_week" }, { say: "Checked." }]);
			// The one check_week of the first run asks three times, and gets no answer.
			const { check } = await started(async () => fake.cantRead(company, DOWN, 3), company);
			await using _check = check;
			expect(await check.waitForStepResult({ name: "check the week" })).toMatchObject({ kind: "checked", outcome: "done" });
			expect(await openIn(company)).toBeGreaterThan(0);
			expect(await runsOf(company)).toEqual([[".check-1", "stopped"], [".check-1.2", "done"]]);
		},
		LONG,
	);

	it.each(["before-write", "after-write"] as const)(
		"is made again when nobody can tell whether its fields were recorded (%s): the new run reads what is there first",
		async (phase) => {
			const company = await seedCompany();
			await setRelease(company, PROCESS_RELEASE);
			const fake = await loadFake();
			fake.failNext("record_fields", phase);
			fake.cantLookUp("record_fields");
			const model = script([{ call: "check_week" }, { say: "It can't be told." }, { call: "check_week" }, { say: "Checked." }]);
			const { check } = await started(noChange, company);
			await using _check = check;
			expect(await check.waitForStepResult({ name: "check the week" })).toMatchObject({ kind: "checked", outcome: "done" });
			expect(await openIn(company)).toBeGreaterThan(0);
			expect(await runsOf(company)).toEqual([[".check-1", "done"], [".check-1.2", "done"]]);
			expect(fake.writes(company, "record_fields")).toBe(1);
			// The tool's words don't forbid the new check the process asks for.
			const told = JSON.stringify(model.lastMessage(2));
			expect(told).toContain("The check itself may be made again");
			expect(told).not.toMatch(/Don't try it again/);
		},
		LONG,
	);

	it(
		"reads a paper again that couldn't be read the first time",
		async () => {
			const company = await seedCompany();
			await setRelease(company, PROCESS_RELEASE);
			await weekProcess(company).importWeek(PRINCIPALS.builder, weekCsv, WEEK_FILE, "op-import");
			expect(await weekProcess(company).addPaper(PRINCIPALS.builder, paperBytes("jpeg", "read-again"), "receipt.jpg", "op-paper")).toMatchObject({ status: "added" });
			const readable = () => {
				readings(readerAnswer());
				return true;
			};
			const run = (after?: () => boolean) => [{ call: "read_papers" }, { call: "check_week" }, { say: "Checked.", ...(after === undefined ? {} : { after }) }];
			// No reader answers in the first run.
			script([...run(readable), ...run()]);
			const { check } = await started(noChange, company);
			await using _check = check;
			expect(await check.waitForStepResult({ name: "check the week" })).toMatchObject({ kind: "checked", outcome: "done" });
			const read = await asOwner(async (client) => (await client.query("select paper from readings where company = $1", [company])).rows);
			expect(read).toHaveLength(1);
			expect(await workerOutcomes(company)).toHaveLength(2);
		},
		LONG,
	);
});

describe("the weeks the hourly check visits (spec.md, section 11.7)", () => {
	const tracked = async (company: string) => (await coordinator().tracked()).filter((week) => week.company === company).map((week) => week.week);

	it("aren't every week anyone says is complete: only one whose bank export is in", async () => {
		const company = await seedCompany();
		await setRelease(company, PROCESS_RELEASE);
		for (const week of ["2025-W01", "2031-W40"]) {
			expect(await weekProcess(company, week).sentEverything(PRINCIPALS.builder, "op-sent")).toMatchObject({ status: "recorded", start: { status: "waiting" } });
		}
		expect(await tracked(company)).toEqual([]);
		await weekProcess(company).importWeek(PRINCIPALS.builder, weekCsv, WEEK_FILE, "op-import");
		expect(await tracked(company)).toEqual([WEEK]);
	});

	it(
		"let go of a week with no export, and of one that went back without a process, but never because the records can't be reached",
		async () => {
			const company = await seedCompany();
			const fake = await loadFake();
			const track = coordinator() as unknown as { track(company: string, week: string): Promise<void> };
			// Tracked before 31 December 2026, by "I've sent everything" alone.
			await weekProcess(company, "2025-W01").sentEverything(PRINCIPALS.builder, "op-sent");
			await track.track(company, "2025-W01");
			await weekProcess(company, "2025-W01").hourly(Date.now());
			expect(await tracked(company)).toEqual([]);

			// Step 18's release asks our reviewer and sends the week back in its own conversation.
			script([{ call: "check_week" }, { call: "request_approval" }, { call: "send_back_week" }, { say: "Sent back." }]);
			const week = weekProcess(company);
			await week.importWeek(PRINCIPALS.builder, weekCsv, WEEK_FILE, "op-import");
			await week.hourly(Date.now());
			expect(await tracked(company)).toEqual([WEEK]);
			await week.start("Check the week and ask our reviewer.", "op-check");
			const approval = await waitingApproval(week);
			expect((await review(tokenOf(approval.link), "approve")).status).toBe(200);
			expect(await week.result("op-check")).toMatchObject({ status: "done" });
			fake.cantRead(company, "the made-up records can't be reached");
			await week.hourly(Date.now());
			expect(await tracked(company)).toEqual([WEEK]);
			fake.canRead(company);
			await week.hourly(Date.now());
			expect(await tracked(company)).toEqual([]);
		},
		LONG,
	);

	it("include one whose import nobody knows the outcome of yet", async () => {
		const company = await seedCompany();
		const fake = await loadFake();
		fake.failNext("import_week", "after-write");
		fake.cantLookUp("import_week");
		expect(await weekProcess(company).importWeek(PRINCIPALS.builder, weekCsv, WEEK_FILE, "op-import")).toMatchObject({ status: "unknown" });
		expect(await tracked(company)).toEqual([WEEK]);
	});

	it(
		"include one whose import was cut off just after the door kept it, so it still starts",
		async () => {
			const company = await seedCompany();
			await setRelease(company, PROCESS_RELEASE);
			// The builder said that everything was sent before they added the export.
			await weekProcess(company).sentEverything(PRINCIPALS.builder, "op-sent");
			const held = (await loadFake()).pause("import_week", "after-write");
			const cut = weekProcess(company).importWeek(PRINCIPALS.builder, weekCsv, WEEK_FILE, "op-import").catch(() => "cut off");
			await until(() => held.reached(), "the export kept by the door, and its call held");
			await abortAllDurableObjects();
			await cut;
			expect(await tracked(company)).toEqual([WEEK]);
			script([{ call: "check_week" }, { say: "Checked." }]);
			expect((await weekProcess(company).hourly(Date.now())).start).toMatchObject({ status: "started" });
			await until(async () => (await workerOutcomes(company)).length === 1, "the week's first check");
		},
		LONG,
	);

	it("no export is taken while its week can't be put on that list: the same request can be sent again", async () => {
		const company = await seedCompany();
		const fake = await loadFake();
		const unreachable = vi.spyOn(Coordinator.prototype, "track").mockImplementation(() => {
			throw new Error("the made-up coordinator can't be reached");
		});
		const logged = vi.spyOn(console, "error").mockImplementation(() => undefined);
		try {
			expect(await weekProcess(company).importWeek(PRINCIPALS.builder, weekCsv, WEEK_FILE, "op-import")).toMatchObject({ status: "failed" });
			expect(fake.writes(company, "import_week")).toBe(0);
		} finally {
			unreachable.mockRestore();
			logged.mockRestore();
		}
		expect(await weekProcess(company).importWeek(PRINCIPALS.builder, weekCsv, WEEK_FILE, "op-import")).toMatchObject({ status: "imported" });
		expect(await tracked(company)).toEqual([WEEK]);
	});

	it("let go of one whose import never happened, and name it for a person when nobody could tell then", async () => {
		const [untold, refused] = [await seedCompany(), await seedCompany()];
		const fake = await loadFake();
		fake.failNext("import_week", "before-write");
		fake.cantLookUp("import_week");
		expect(await weekProcess(untold).importWeek(PRINCIPALS.builder, weekCsv, WEEK_FILE, "op-import")).toMatchObject({ status: "unknown" });
		const { report } = await weekProcess(untold).hourly(Date.now());
		expect(report).toEqual([expect.stringContaining(`${untold} ${WEEK}: no bank export is in, though one was sent`)]);
		expect(await tracked(untold)).toEqual([]);

		// A file that was refused was answered for: there is nothing to tell a person.
		expect(await weekProcess(refused).importWeek(PRINCIPALS.builder, "not a bank export", WEEK_FILE, "op-import")).toMatchObject({ status: "refused" });
		expect((await weekProcess(refused).hourly(Date.now())).report).toEqual([]);
		expect(await tracked(refused)).toEqual([]);
	});
});

it(
	"the page says a check usually starts within the hour when its Workflow couldn't be made at once",
	async () => {
		const company = await seedCompany();
		await setRelease(company, PROCESS_RELEASE);
		const week = weekProcess(company);
		await week.importWeek(PRINCIPALS.builder, weekCsv, WEEK_FILE, "op-import");
		const builder = await memberSignedIn(company, PRINCIPALS.builder, "builder");
		script([{ say: "Checked." }]);
		// Changed on 2 January 2027 (step 23): the start now fails before its Workflow is made, as this test's name
		// says. It used to fail just after, where the check was in fact already running.
		const created = testHolds.arm("process:create");
		const pressed = by(builder, `/api/v1/weeks/${WEEK}/sent-everything`, { body: { requestId: `req-${crypto.randomUUID()}` } });
		await until(() => created.reached(), "the start recorded, before its Workflow is made");
		created.fail();
		expect(await (await pressed).json()).toEqual({ status: "recorded", start: { status: "starting" } });
	},
	LONG,
);

describe("a company whose ID can't stand in a Workflow's ID", () => {
	it("never gets a process that would stay \"being checked\" for ever: its week waits, and the log says why", async () => {
		const company = `co_${crypto.randomUUID().slice(0, 8)}`;
		await seedNamedCompany(company);
		await setRelease(company, PROCESS_RELEASE);
		const week = weekProcess(company);
		expect(await week.importWeek(PRINCIPALS.builder, weekCsv, WEEK_FILE, "op-import")).toMatchObject({ status: "imported" });
		const logged = vi.spyOn(console, "error").mockImplementation(() => undefined);
		try {
			expect(await week.sentEverything(PRINCIPALS.builder, "op-sent")).toMatchObject({ status: "recorded", start: { status: "waiting" } });
			expect(logged.mock.calls.flat().join(" ")).toContain(`The week ${WEEK} of ${company} can't start`);
		} finally {
			logged.mockRestore();
		}
		expect(await processRow(company)).toMatchObject({ state: "waiting", run: 0 });
	});
});
