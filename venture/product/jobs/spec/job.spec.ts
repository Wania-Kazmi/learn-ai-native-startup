// My co-founder's tests of the runner's job (jobs/job.ts), step 18, instruction 5, not part of my
// spec's tests in test/: what the runner does when the door can't answer for a moment, when it loses
// track of a run, and when it must stop one. The door here is the tests' own, on a clock of its own,
// so nothing waits; jobs/spec/door.spec.ts runs a job against the Worker itself.
import { beforeAll, describe, expect, it } from "vitest";
import type { ModelCall } from "../../src/model-calls";
import { MAIN_MODEL } from "../../src/models";
import { type Door, JOB_TIMES, NotMeasured, runJob } from "../job";
import { type MadeUpJob, madeUpJob } from "../made-up";
import { cappedUsd, MOST_PER_JOB_USD } from "../summary";

type Answer = { status: number; text: string } | Error;
// How the tests' door answers one path: the how-many-th time it is asked, and with what.
type Answers = Record<string, (asked: number, body: Record<string, unknown>) => Answer>;

interface TestDoor extends Door {
	// How many times a path was asked.
	asked(path: string): number;
}

const json = (value: unknown, status = 200) => ({ status, text: JSON.stringify(value) });

// A call the worker made, costing this much at pi-ai's catalog prices.
const used = (costUsd: number): ModelCall => ({
	kind: "worker",
	run: "run-2025-W01",
	model: MAIN_MODEL,
	responseModel: null,
	stopReason: "toolUse",
	errorMessage: null,
	input: 2000,
	output: 200,
	cacheRead: 0,
	cacheWrite: 0,
	reasoning: null,
	costUsd,
	costFromProvider: false,
	timestamp: 1,
	durationMs: 900,
	toolCalls: ["read_papers"],
	reading: null,
});

const CALLS = [used(0.002), used(0.003)];
const WAITING = { id: "approval-1", status: "waiting", link: "/review?token=a-made-up-token" };

// A run that goes on for a few looks, then ends done: each answer can be changed by a test.
function door(changes: Answers = {}): TestDoor {
	let clock = Date.parse("2026-12-24T09:00:00Z");
	const counts = new Map<string, number>();
	const answers: Answers = {
		"/jobs/week": () => json({ status: "imported" }),
		"/jobs/paper": () => json({ status: "added" }),
		"/jobs/start": () => json({ accepted: true }),
		"/jobs/state": (asked) => json({ running: asked < 3, approvals: [] }),
		"/jobs/usage": () => json({ calls: CALLS }),
		"/jobs/result": () => json({ status: "done", text: "Sent back." }),
		"/jobs/stop": () => json({ stopped: true }),
		"/review": () => ({ status: 200, text: "Approved. The worker has your answer and goes on with the week." }),
		...changes,
	};
	return {
		asked: (path) => counts.get(path) ?? 0,
		async post(path, body) {
			const asked = (counts.get(path) ?? 0) + 1;
			counts.set(path, asked);
			const answer = answers[path]?.(asked, body as Record<string, unknown>) ?? { status: 404, text: "Not found" };
			if (answer instanceof Error) throw answer;
			return answer;
		},
		async sleep(ms) {
			clock += ms;
		},
		now: () => clock,
	};
}

let job: MadeUpJob;

beforeAll(async () => {
	job = await madeUpJob(0);
});

describe("the runner's job, when the door can't answer for a moment", () => {
	it("asks again, and keeps the job's record as usual", async () => {
		const test = door({
			"/jobs/state": (asked) => (asked === 1 ? { status: 503, text: "Service Unavailable" } : asked === 2 ? new Error("fetch failed") : json({ running: asked < 4, approvals: [] })),
		});
		const record = await runJob(job, test, MOST_PER_JOB_USD);
		expect(record).toMatchObject({ outcome: "done", problem: null, text: "Sent back.", resumed: false, calls: CALLS });
		expect(test.asked("/jobs/state")).toBe(4);
	});

	it("clicks each approval once, again only when the review page didn't answer, and never twice", async () => {
		const test = door({
			// Waiting for two looks, then done.
			"/jobs/state": (asked) => json({ running: asked < 4, approvals: [{ ...WAITING, status: asked < 3 ? "waiting" : "approved" }] }),
			"/review": (asked) => (asked === 1 ? { status: 502, text: "Bad Gateway" } : { status: 200, text: "Approved. The worker has your answer and goes on with the week." }),
		});
		const record = await runJob(job, test, MOST_PER_JOB_USD);
		expect(record.clicks).toEqual([{ decision: "approve", status: 200, answer: "Approved. The worker has your answer and goes on with the week." }]);
		expect(test.asked("/review")).toBe(2);
		expect(record.approvals).toEqual([{ status: "approved" }]);
	});

	it("leaves an approval the review page never answered for the next look", async () => {
		const test = door({
			"/jobs/state": (asked) => json({ running: asked < 3, approvals: [{ ...WAITING, status: asked < 3 ? "waiting" : "approved" }] }),
			// The first look's four tries fail; the second look's first try works.
			"/review": (asked) => (asked <= 4 ? new Error("fetch failed") : { status: 200, text: "Approved." }),
		});
		const record = await runJob(job, test, MOST_PER_JOB_USD);
		expect(record.clicks).toEqual([{ decision: "approve", status: 200, answer: "Approved." }]);
		expect(test.asked("/review")).toBe(5);
	});

	it("counts a click the review page refused as a click, and doesn't send it again", async () => {
		const test = door({
			"/jobs/state": (asked) => json({ running: asked < 3, approvals: [WAITING] }),
			"/review": () => ({ status: 409, text: "This link has already been used." }),
		});
		const record = await runJob(job, test, MOST_PER_JOB_USD);
		expect(record.clicks).toEqual([{ decision: "approve", status: 409, answer: "This link has already been used." }]);
		expect(test.asked("/review")).toBe(1);
	});
});

describe("the runner's job, when it loses track", () => {
	it("keeps no record of a run whose state it can't read, so the next run measures it", async () => {
		const test = door({ "/jobs/state": () => ({ status: 503, text: "Service Unavailable" }) });
		const job0 = runJob(job, test, MOST_PER_JOB_USD);
		await expect(job0).rejects.toBeInstanceOf(NotMeasured);
		await expect(job0).rejects.toThrow(/^The run's state couldn't be read: \/jobs\/state answered 503/);
		// Asked once, then again after each of the three pauses.
		expect(test.asked("/jobs/state")).toBe(1 + JOB_TIMES.retryMs.length);
		expect(test.asked("/jobs/stop")).toBe(0);
	});

	it("never counts what it couldn't read as nothing spent", async () => {
		const test = door({ "/jobs/usage": () => new Error("fetch failed") });
		await expect(runJob(job, test, MOST_PER_JOB_USD)).rejects.toThrow(/^What its model calls used couldn't be read: \/jobs\/usage: fetch failed/);
	});

	it("keeps no record of a job whose upload it couldn't send, and keeps one the door turned down as refused", async () => {
		await expect(runJob(job, door({ "/jobs/week": () => new Error("fetch failed") }), MOST_PER_JOB_USD)).rejects.toBeInstanceOf(NotMeasured);
		const turnedDown = await runJob(job, door({ "/jobs/paper": (asked) => (asked === 3 ? { status: 400, text: "A file name is 1 to 100 letters." } : json({ status: "added" })) }), MOST_PER_JOB_USD);
		expect(turnedDown).toMatchObject({ outcome: "refused", problem: "receipt-03.png wasn't added: /jobs/paper answered 400: A file name is 1 to 100 letters.", calls: CALLS });
		const refused = await runJob(job, door({ "/jobs/week": () => json({ status: "refused", reason: "This export isn't this week's." }) }), MOST_PER_JOB_USD);
		expect(refused).toMatchObject({ outcome: "refused", problem: "The bank export wasn't imported: This export isn't this week's." });
	});

	it("keeps no record of a job whose upload the worker answered failed (it may pass) or unknown (a person settles it)", async () => {
		const failed = runJob(job, door({ "/jobs/week": () => json({ status: "failed", reason: "import_week couldn't finish now; it may be tried again later." }) }), MOST_PER_JOB_USD);
		await expect(failed).rejects.toBeInstanceOf(NotMeasured);
		await expect(failed).rejects.toThrow(/^The bank export wasn't imported: import_week couldn't finish now; .* \(the upload's status is failed\)$/);
		const unknown = door({
			"/jobs/paper": (asked) => (asked === 2 ? json({ status: "unknown", reason: "Whether adding the paper happened can't be known yet." }) : json({ status: "added" })),
		});
		await expect(runJob(job, unknown, MOST_PER_JOB_USD)).rejects.toThrow(/^receipt-02\.png wasn't added: .* \(the upload's status is unknown\)$/);
		// The message was never sent: the next npm run worker:jobs sends the uploads again first.
		expect(unknown.asked("/jobs/start")).toBe(0);
	});

	it("says so when the job's run was started by a run of the jobs that stopped", async () => {
		const record = await runJob(job, door({ "/jobs/start": () => json({ accepted: false }) }), MOST_PER_JOB_USD);
		expect(record).toMatchObject({ outcome: "done", resumed: true });
	});
});

describe("the runner's job, when it must stop the run", () => {
	// A run that goes on until the runner stops it, and costs this much.
	function goesOn(calls: ModelCall[], stopsWhenAsked = true): TestDoor {
		let stopped = false;
		return door({
			"/jobs/state": () => json({ running: !(stopsWhenAsked && stopped), approvals: [] }),
			"/jobs/usage": () => json({ calls }),
			"/jobs/stop": () => {
				stopped = true;
				return json({ stopped: true });
			},
		});
	}

	it("stops a run that has cost more than the job may, waits for it to end, and keeps what it used", async () => {
		const dear = [used(0.2), used(0.2)];
		const test = goesOn(dear);
		const record = await runJob(job, test, MOST_PER_JOB_USD);
		expect(cappedUsd(dear)).toBeCloseTo(0.42, 12);
		expect(record).toMatchObject({ outcome: "not_finished", calls: dear });
		expect(record.problem).toBe(
			"The runner stopped the run: it had cost US$0.4200 so far, more than the US$0.3000 this job may cost. A model call still under way then isn't counted.",
		);
		expect(test.asked("/jobs/stop")).toBe(1);
		expect(test.asked("/jobs/result")).toBe(0);
	});

	it("stops a run still going at the time limit", async () => {
		const test = goesOn(CALLS);
		const record = await runJob(job, test, MOST_PER_JOB_USD);
		expect(record).toMatchObject({ outcome: "not_finished", calls: CALLS });
		expect(record.problem).toBe("The runner stopped the run: it was still going after 15 minutes. A model call still under way then isn't counted.");
		// It looked at what the run had cost every ten seconds, and the cost stayed inside the job's.
		expect(test.asked("/jobs/usage")).toBeGreaterThan(80);
		expect(record.seconds).toBeGreaterThanOrEqual(15 * 60);
	});

	it("keeps no record if the run it stopped doesn't end", async () => {
		const test = goesOn(CALLS, false);
		await expect(runJob(job, test, MOST_PER_JOB_USD)).rejects.toThrow(
			"The runner stopped the run (it was still going after 15 minutes), but it was still going 120 seconds later.",
		);
	});

	it("keeps no record if it can't stop the run", async () => {
		const test = door({
			"/jobs/state": () => json({ running: true, approvals: [] }),
			"/jobs/usage": () => json({ calls: [used(0.4)] }),
			"/jobs/stop": () => ({ status: 500, text: "Internal Server Error" }),
		});
		await expect(runJob(job, test, MOST_PER_JOB_USD)).rejects.toThrow(/^The runner tried to stop the run \(it had cost US\$0\.4200 so far, .*\), but couldn't: \/jobs\/stop answered 500/);
	});
});
