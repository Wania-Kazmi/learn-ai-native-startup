// One made-up job through the cost run's door (src/jobs-door.ts), as the builder and our reviewer
// would do it: upload the week's bank export and receipt pictures, send the worker the builder's
// message, click each approval link the worker asks for, then look at how the run ended and what
// its model calls used. Web APIs only: jobs/spec/job.spec.ts runs it against a door of its own,
// jobs/spec/door.spec.ts against the Worker itself on the recorded models, and npm run worker:jobs
// against a local dev server on the live models (jobs/run.ts).
//
// A job gets a record only once its run has ended and what its model calls used has been read:
// unread, it would count as nothing spent. A door call that fails for a reason that may pass (the
// door can't be reached, or answers 500 or more) is sent again, three times at most. If it still
// fails, the runner has lost track of the job: runJob throws NotMeasured and the job gets no record.
// So does an upload the worker answers "failed" (it may pass) or "unknown" (a person settles it):
// only a refusal is final (src/tools/uploads.ts), and only then is the job recorded refused. The
// next npm run worker:jobs runs the job again, from where its run was: its uploads and its message
// have the same operation IDs, so nothing is sent twice.
//
// The runner stops a run that is still going at its time limit, or that has cost more than the job
// may, waits for it to end, and keeps what it used. The record keeps no link and no token: only each
// approval's status and each click's answer.
import type { ModelCall } from "../src/model-calls.ts";
import type { MadeUpJob } from "./made-up.ts";
import { cappedUsd, type JobRecord, type Outcome } from "./summary.ts";

// How the runner reaches the Worker: a POST with a JSON body, to a path of the Worker's.
export interface Door {
	post(path: string, body: unknown): Promise<{ status: number; text: string }>;
	sleep(ms: number): Promise<void>;
	now(): number;
}

export interface JobTimes {
	// How often the runner looks at the run, and for how long at most.
	pollMs: number;
	limitMs: number;
	// How often it reads what the run has cost so far.
	usageEveryMs: number;
	// The pauses before each new try of a door call that failed for a reason that may pass.
	retryMs: readonly number[];
	// How long a run the runner stopped may take to end.
	stopWaitMs: number;
}

export const JOB_TIMES: JobTimes = { pollMs: 2000, limitMs: 15 * 60_000, usageEveryMs: 10_000, retryMs: [1000, 3000, 9000], stopWaitMs: 2 * 60_000 };

// The runner lost track of a job: its run may still be going, or what it used couldn't be read.
export class NotMeasured extends Error {}

// The IDs of a job's builder actions: the same again gets the first answer, so a job run again after
// a stop never uploads or starts twice.
export const operationOf = (job: Pick<MadeUpJob, "week">, action: string) => `${action}-${job.week}`;

interface Approval {
	id: string;
	status: string;
	link: string;
}

interface State {
	running: boolean;
	approvals: Approval[];
}

// budgetUsd: what this job may cost, as the cap counts it (jobs/summary.ts).
export async function runJob(job: MadeUpJob, door: Door, budgetUsd: number, times: JobTimes = JOB_TIMES): Promise<JobRecord> {
	const started = door.now();
	const record: JobRecord = {
		index: job.index,
		week: job.week,
		torn: job.torn,
		decision: job.decision,
		startedAt: new Date(started).toISOString(),
		seconds: 0,
		outcome: "unknown",
		resumed: false,
		problem: null,
		text: null,
		approvals: [],
		clicks: [],
		calls: [],
	};
	const ask = <T>(path: string, body: unknown) => askJson<T>(door, path, body, times.retryMs);
	const week = { week: job.week };
	const run = operationOf(job, "run");

	// The record, with what the job's model calls used: read once its run has ended, or never started.
	const finish = async (outcome: Outcome, problem: string | null, text: string | null = null): Promise<JobRecord> => {
		const usage = need(await ask<{ calls: ModelCall[] }>("/jobs/usage", week), "What its model calls used couldn't be read");
		record.outcome = outcome;
		record.problem = problem;
		record.text = text;
		record.calls = usage.calls;
		record.seconds = Math.round((door.now() - started) / 1000);
		return record;
	};
	// A request the door turned down (an answer in the 400s) ran nothing, and the record says why. Any
	// other failure means the runner lost track of the job.
	const turnedDown = (failed: Failed, what: string): Promise<JobRecord> => {
		if (!failed.refused) throw new NotMeasured(`${what}: ${failed.problem}`);
		return finish("refused", `${what}: ${failed.problem}`);
	};
	// An upload the worker answered, but that didn't go in: refused, or lost track of.
	const notUploaded = (answer: { status: string; reason?: string }, what: string): Promise<JobRecord> => {
		const problem = `${what}: ${answer.reason ?? answer.status}`;
		if (answer.status !== "refused") throw new NotMeasured(`${problem} (the upload's status is ${answer.status})`);
		return finish("refused", problem);
	};
	const readState = async (what: string): Promise<State> => {
		const state = need(await ask<State>("/jobs/state", { ...week, operationId: run }), what);
		record.approvals = statusesOf(state.approvals);
		return state;
	};
	// Stops the run, waits for it to end, and keeps what it used. The runner stops after such a job
	// (stopAfter, in jobs/summary.ts).
	const giveUp = async (why: string): Promise<JobRecord> => {
		need(await ask<{ stopped: boolean }>("/jobs/stop", { ...week, operationId: run }), `The runner tried to stop the run (${why}), but couldn't`);
		const until = door.now() + times.stopWaitMs;
		while ((await readState(`The runner stopped the run (${why}), but then couldn't read its state`)).running) {
			if (door.now() >= until) throw new NotMeasured(`The runner stopped the run (${why}), but it was still going ${seconds(times.stopWaitMs)} later.`);
			await door.sleep(times.pollMs);
		}
		return finish("not_finished", `The runner stopped the run: ${why}. A model call still under way then isn't counted.`);
	};

	const imported = await ask<{ status: string; reason?: string }>("/jobs/week", {
		...week,
		csv: job.csv,
		fileName: job.fileName,
		operationId: operationOf(job, "import"),
	});
	if (!imported.ok) return turnedDown(imported, "The bank export wasn't imported");
	if (imported.value.status !== "imported") return notUploaded(imported.value, "The bank export wasn't imported");
	for (const [at, paper] of job.papers.entries()) {
		const added = await ask<{ status: string; reason?: string }>("/jobs/paper", {
			...week,
			fileBase64: base64Of(paper.bytes),
			fileName: paper.fileName,
			operationId: operationOf(job, `paper-${String(at + 1).padStart(2, "0")}`),
		});
		if (!added.ok) return turnedDown(added, `${paper.fileName} wasn't added`);
		if (added.value.status !== "added") return notUploaded(added.value, `${paper.fileName} wasn't added`);
	}
	const sent = await ask<{ accepted: boolean }>("/jobs/start", { ...week, text: job.message, operationId: run });
	if (!sent.ok) return turnedDown(sent, "The message wasn't sent");
	// Not accepted: the message was sent before, by an npm run worker:jobs that stopped, and its run
	// goes on from where it was.
	record.resumed = !sent.value.accepted;

	const clicked = new Set<string>();
	const deadline = started + times.limitMs;
	let usageDue = door.now() + times.usageEveryMs;
	for (;;) {
		const state = await readState("The run's state couldn't be read");
		if (!state.running) break;
		if (door.now() >= deadline) return giveUp(`it was still going after ${minutes(times.limitMs)}`);
		if (door.now() >= usageDue) {
			const soFar = cappedUsd(need(await ask<{ calls: ModelCall[] }>("/jobs/usage", week), "What the run had used so far couldn't be read").calls);
			if (soFar > budgetUsd) return giveUp(`it had cost US$${soFar.toFixed(4)} so far, more than the US$${budgetUsd.toFixed(4)} this job may cost`);
			usageDue = door.now() + times.usageEveryMs;
		}
		for (const approval of state.approvals) {
			if (approval.status !== "waiting" || clicked.has(approval.id)) continue;
			const click = await clickOnce(door, approval, job, times.retryMs);
			// The review page never answered: the approval is clicked at the next look.
			if (click === null) continue;
			clicked.add(approval.id);
			record.clicks.push({ decision: job.decision, status: click.status, answer: click.text.slice(0, 300) });
		}
		await door.sleep(times.pollMs);
	}

	const result = need(await ask<{ status: string; text?: string }>("/jobs/result", { ...week, operationId: run }), "How the run ended couldn't be read");
	const outcome = (["done", "stopped", "failed"] as const).find((known) => known === result.status) ?? "unknown";
	return finish(outcome, outcome === "done" ? null : `The run ended ${result.status}.`, result.text ?? null);
}

// Our made-up reviewer's click on an approval's link, through the review page, as a person's would.
// Sent again only when the page didn't answer: a link already used is refused (409), so no click
// counts twice. Null if the page never answered.
async function clickOnce(door: Door, approval: Approval, job: MadeUpJob, retryMs: readonly number[]): Promise<{ status: number; text: string } | null> {
	const token = new URL(approval.link, "http://localhost").searchParams.get("token") ?? "";
	const body = { token, decision: job.decision, ...(job.decision === "reject" && job.reason !== null ? { reason: job.reason } : {}) };
	for (const pause of [0, ...retryMs]) {
		if (pause > 0) await door.sleep(pause);
		try {
			const answer = await door.post("/review", body);
			if (answer.status < 500) return answer;
		} catch {
			// The page couldn't be reached: tried again.
		}
	}
	return null;
}

// Only each approval's status: never its link, which holds its token.
const statusesOf = (approvals: readonly Approval[]) => approvals.map((approval) => ({ status: approval.status }));

const minutes = (ms: number) => {
	const count = Math.round(ms / 60_000);
	return `${count} minute${count === 1 ? "" : "s"}`;
};
const seconds = (ms: number) => `${Math.round(ms / 1000)} seconds`;

// refused: the door answered, and said no (an answer in the 400s).
type Failed = { ok: false; refused: boolean; problem: string };
type Asked<T> = { ok: true; value: T } | Failed;

// A door call, sent again after each pause while it fails for a reason that may pass: the door can't
// be reached, or answers 500 or more.
async function askJson<T>(door: Door, path: string, body: unknown, retryMs: readonly number[]): Promise<Asked<T>> {
	let problem = "";
	for (const pause of [0, ...retryMs]) {
		if (pause > 0) await door.sleep(pause);
		let answer: { status: number; text: string };
		try {
			answer = await door.post(path, body);
		} catch (error) {
			problem = `${path}: ${error instanceof Error ? error.message : String(error)}`;
			continue;
		}
		problem = `${path} answered ${answer.status}: ${answer.text.slice(0, 300)}`;
		if (answer.status >= 500) continue;
		if (answer.status !== 200) return { ok: false, refused: true, problem };
		try {
			return { ok: true, value: JSON.parse(answer.text) as T };
		} catch {
			return { ok: false, refused: false, problem: `${path} answered with something that isn't JSON: ${answer.text.slice(0, 300)}` };
		}
	}
	return { ok: false, refused: false, problem };
}

// The answer, or NotMeasured: without it, the runner can't know what the job spent.
function need<T>(asked: Asked<T>, what: string): T {
	if (!asked.ok) throw new NotMeasured(`${what}: ${asked.problem}`);
	return asked.value;
}

function base64Of(bytes: Uint8Array): string {
	let binary = "";
	for (let at = 0; at < bytes.length; at += 0x8000) binary += String.fromCharCode(...bytes.subarray(at, at + 0x8000));
	return btoa(binary);
}
