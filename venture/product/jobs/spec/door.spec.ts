// My co-founder's tests of the cost run's door (src/jobs-door.ts) and of the runner's job
// (jobs/job.ts), step 18, instruction 5, not part of my spec's tests in test/. The door is shut
// unless the runner's dev server opens it, answers only requests made on this computer, never a web
// page's, and works only for the made-up builder, in the made-up jobs' weeks.
//
// The whole job runs here as npm run worker:jobs runs it, against the Worker itself, on the recorded
// models of src/recorded.ts and the tests' throwaway Postgres: free, and nothing reaches Neon or
// Cloudflare.
import { env, exports } from "cloudflare:workers";
import { fauxAssistantMessage } from "@earendil-works/pi-ai/providers/faux";
import { beforeAll, describe, expect, it } from "vitest";
import worker from "../../src/index";
import { JOBS_BUILDER, JOBS_COMPANY } from "../../src/jobs-door";
import { recordedReader } from "../../src/recorded";
import { weekObjectName } from "../../src/week-worker";
import { testMailbox } from "../../src/email";
import { approvals as approvalRows, seedNamedCompany } from "../../test/helpers/db";
import { linkMadeUpPerson } from "../../test/helpers/sign-in";
import { readerAnswer } from "../../test/helpers/week";
import { LONG, readings, script } from "../../test/helpers/worker";
import { type Door, type JobTimes, operationOf, runJob } from "../job";
import { madeUpJob, type MadeUpJob } from "../made-up";
import { MADE_UP_REVIEWER, madeUpReviewer, type Send } from "../reviewer";
import { MOST_PER_JOB_USD } from "../summary";

// The Worker's settings with the door open, as the runner's dev server starts it.
const open: Env = { ...env, JOBS_DOOR: "open" };

const IncomingRequest = Request<unknown, IncomingRequestCfProperties>;

async function call(url: string, init?: RequestInit<IncomingRequestCfProperties>, settings: Env = open): Promise<Response> {
	return worker.fetch(new IncomingRequest(url, init), settings);
}

const post = (path: string, body: unknown, settings: Env = open, headers: Record<string, string> = {}) =>
	call(`http://127.0.0.1:8789${path}`, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body) }, settings);

// From step 20 (spec.md, section 13.5): our made-up reviewer signs in with the code in the tests'
// mailbox, then clicks, as the runner's own way in does with its dev server's log (jobs/reviewer.ts).
const sendWith: Send = async (path, body, headers) => {
	const response = await post(path, body, open, headers);
	return { status: response.status, text: await response.text(), cookies: response.headers.getSetCookie() };
};
const reviewer = madeUpReviewer({
	send: sendWith,
	codeFor: (email) => testMailbox.lastCode(email),
	email: MADE_UP_REVIEWER.email,
	origin: new URL(env.AUTH_BASE_URL).origin,
	sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
});

// The runner's way in, here through the Worker's own fetch handler.
const door: Door = {
	async post(path, body) {
		if (path === "/review") return reviewer.click(body);
		const response = await post(path, body);
		return { status: response.status, text: await response.text() };
	},
	sleep: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
	now: () => Date.now(),
};

// The runner's times, made short for the recorded models, which answer at once.
const TIMES: JobTimes = { pollMs: 20, limitMs: 60_000, usageEveryMs: 50, retryMs: [20, 20], stopWaitMs: 10_000 };

const weekWorker = (week: string) =>
	exports.WeekWorker.getByName(weekObjectName(JOBS_COMPANY, week)) as unknown as { running(operationId: string): Promise<boolean>; usage(): Promise<unknown[]> };

// What the recorded reader reads from each of a job's pictures: what it shows, except that the fifth
// reply isn't a reading at all.
function readTheJob(job: MadeUpJob): void {
	readings(
		...job.papers.map((paper, at) =>
			at === 4
				? "I can't tell what this is."
				: readerAnswer({
						supplier: { state: "clear", text: paper.supplier },
						number: { state: "clear", text: paper.number },
						date: paper.torn ? { state: "absent", text: null } : { state: "clear", text: paper.date },
						total: paper.torn ? { state: "absent", text: null } : { state: "clear", text: paper.total },
					}),
		),
	);
}

beforeAll(async () => {
	// The made-up builder as the dev branch has it (scripts/seed-demo-builder.sql): its own four
	// members, and the tests' usual ones made inactive.
	await seedNamedCompany(JOBS_COMPANY, {
		adapter: "native-neon",
		members: [
			{ principal: JOBS_BUILDER, role: "builder" },
			{ principal: "reviewer:demo", role: "reviewer" },
			{ principal: "founder:demo", role: "founder" },
			{ principal: "builder:b1", role: "builder", active: false },
			{ principal: "reviewer:r1", role: "reviewer", active: false },
			{ principal: "founder:f1", role: "founder", active: false },
		],
	});
	// From step 20: our made-up reviewer's made-up address, which their row in members names, as the
	// demo seed makes it, so the runner can sign them in.
	await linkMadeUpPerson(JOBS_COMPANY, MADE_UP_REVIEWER.principal, MADE_UP_REVIEWER.email);
});

describe("the cost run's door", () => {
	it("is shut unless the runner's dev server opens it", async () => {
		expect(env.JOBS_DOOR).toBe("closed");
		expect((await call("http://127.0.0.1:8789/jobs/health", undefined, env)).status).toBe(404);
		expect((await post("/jobs/start", { week: "2025-W50", text: "Check the week.", operationId: "run-shut" }, env)).status).toBe(404);
		expect(await weekWorker("2025-W50").running("run-shut")).toBe(false);
		expect(await weekWorker("2025-W50").usage()).toEqual([]);
	});

	it.each(["https://ledger-desk.example/jobs/health", "http://192.168.1.20:8789/jobs/health"])("answers no other computer, even open: %s", async (url) => {
		expect((await call(url)).status).toBe(404);
	});

	it.each(["http://127.0.0.1:8789", "http://localhost:8789", "http://[::1]:8789"])("says the models' mode and the company, at %s/jobs/health", async (origin) => {
		const response = await call(`${origin}/jobs/health`);
		expect(response.status).toBe(200);
		expect(await response.json()).toEqual({ modelMode: "recorded", company: JOBS_COMPANY });
	});

	it("takes no request from a web page", async () => {
		const response = await post("/jobs/start", { week: "2025-W49", text: "Check the week.", operationId: "run-page" }, open, { origin: "https://a-page.example" });
		expect(response.status).toBe(403);
		expect(await weekWorker("2025-W49").running("run-page")).toBe(false);
	});

	it("takes only a JSON POST", async () => {
		expect((await call("http://127.0.0.1:8789/jobs/start")).status).toBe(405);
		const text = await call("http://127.0.0.1:8789/jobs/start", { method: "POST", headers: { "content-type": "text/plain" }, body: "{}" });
		expect(text.status).toBe(415);
		const broken = await call("http://127.0.0.1:8789/jobs/start", { method: "POST", headers: { "content-type": "application/json" }, body: "{" });
		expect(broken.status).toBe(400);
		// A path that isn't the door's is the Worker's usual "Not found".
		expect((await post("/jobs/approve", { week: "2025-W01" })).status).toBe(404);
	});

	it("works only in the made-up jobs' weeks, and takes no company, builder or anything else it doesn't name", async () => {
		const week = await post("/jobs/start", { week: "2026-W51", text: "Check the week.", operationId: "run-real-week" });
		expect(week.status).toBe(400);
		expect(await week.text()).toContain("2025-W01 to 2025-W50");
		for (const extra of [{ company: "a-real-builder" }, { principal: "builder:b1" }, { approve: true }]) {
			const response = await post("/jobs/start", { week: "2025-W48", text: "Check the week.", operationId: "run-extra", ...extra });
			expect(response.status, JSON.stringify(extra)).toBe(400);
		}
		expect(await weekWorker("2025-W48").running("run-extra")).toBe(false);
		const name = await post("/jobs/paper", { week: "2025-W48", fileBase64: "iVBORw0KGgo=", fileName: "../receipt.png", operationId: "paper-1" });
		expect(name.status).toBe(400);
		const notBase64 = await post("/jobs/paper", { week: "2025-W48", fileBase64: "not base64!", fileName: "receipt.png", operationId: "paper-1" });
		expect(notBase64.status).toBe(400);
	});
});

describe("one made-up job, run as npm run worker:jobs runs it", () => {
	it(
		"uploads the week as the made-up builder, clicks the approval, and keeps every model call, with no link and no token",
		async () => {
			const job = await madeUpJob(0);
			readTheJob(job);
			const model = script([{ call: "read_papers" }, { call: "check_week" }, { call: "request_approval" }, { call: "send_back_week" }, { say: "Sent back." }]);
			const record = await runJob(job, door, MOST_PER_JOB_USD, TIMES);
			expect(record).toMatchObject({ index: 0, week: "2025-W01", torn: false, decision: "approve", outcome: "done", resumed: false, problem: null, text: "Sent back." });
			expect(record.approvals).toEqual([{ status: "approved" }]);
			expect(record.clicks).toEqual([{ decision: "approve", status: 200, answer: expect.stringMatching(/^Approved/) }]);
			expect(model.calls()).toBe(5);
			// Our made-up reviewer decided, through the review page, as a person's click would.
			expect(await approvalRows(JOBS_COMPANY)).toContainEqual(expect.objectContaining({ week: "2025-W01", status: "approved", decided_by: "reviewer:demo" }));

			// Every call: fifteen of the reader's, one a reply that wasn't a reading, and the worker's five
			// turns, each with its run and the tools it asked for.
			const reader = record.calls.filter((made) => made.kind === "reader");
			const turns = record.calls.filter((made) => made.kind === "worker");
			expect(reader).toHaveLength(15);
			expect(reader.filter((made) => made.reading === false)).toHaveLength(1);
			expect(reader.every((made) => made.model === "recorded-reader" && made.stopReason === "stop" && made.input > 0)).toBe(true);
			expect(turns.map((turn) => turn.toolCalls)).toEqual([["read_papers"], ["check_week"], ["request_approval"], ["send_back_week"], []]);
			expect(turns.every((turn) => turn.run === operationOf(job, "run") && turn.model === "recorded")).toBe(true);
			expect([...record.calls].sort((a, b) => a.timestamp - b.timestamp)).toEqual(record.calls);

			// The record keeps no link and no token.
			const kept = JSON.stringify(record);
			expect(kept).not.toMatch(/token|\/review\?/);

			// Run again, it uploads nothing twice and starts nothing new: its run is already done.
			const again = await runJob(job, door, MOST_PER_JOB_USD, TIMES);
			expect(again).toMatchObject({ outcome: "done", text: "Sent back.", resumed: true, clicks: [] });
			expect(again.calls).toEqual(record.calls);
			expect(model.calls()).toBe(5);
		},
		LONG,
	);

	it(
		"rejects a week our made-up reviewer rejects, with the made-up reason, and the week goes nowhere",
		async () => {
			const job = await madeUpJob(7);
			expect(job.decision).toBe("reject");
			readTheJob(job);
			const model = script([{ call: "read_papers" }, { call: "check_week" }, { call: "request_approval" }, { say: "Our reviewer rejected the week." }]);
			const record = await runJob(job, door, MOST_PER_JOB_USD, TIMES);
			expect(record).toMatchObject({ week: "2025-W08", decision: "reject", outcome: "done", text: "Our reviewer rejected the week." });
			expect(record.approvals).toEqual([{ status: "rejected" }]);
			expect(record.clicks).toEqual([{ decision: "reject", status: 200, answer: expect.stringMatching(/^Rejected/) }]);
			expect(model.calls()).toBe(4);
			expect(await approvalRows(JOBS_COMPANY)).toContainEqual(
				expect.objectContaining({ week: "2025-W08", status: "rejected", decided_by: "reviewer:demo", reason: job.reason }),
			);
		},
		LONG,
	);

	it(
		"keeps a reader call that failed, since it is paid for all the same",
		async () => {
			const job = await madeUpJob(9);
			recordedReader.setResponses(
				job.papers.map((paper, at) =>
					at === 2
						? fauxAssistantMessage("", { stopReason: "error", errorMessage: "The reader is overloaded." })
						: fauxAssistantMessage(JSON.stringify(readerAnswer({ supplier: { state: "clear", text: paper.supplier }, date: { state: "clear", text: paper.date }, total: { state: "clear", text: paper.total } }))),
				),
			);
			script([{ call: "read_papers" }, { say: "One paper couldn't be read now." }]);
			const record = await runJob(job, door, MOST_PER_JOB_USD, TIMES);
			expect(record).toMatchObject({ week: "2025-W10", outcome: "done", text: "One paper couldn't be read now.", approvals: [], clicks: [] });
			const reader = record.calls.filter((made) => made.kind === "reader");
			expect(reader).toHaveLength(15);
			expect(reader.filter((made) => made.stopReason === "error")).toEqual([
				expect.objectContaining({ errorMessage: "The reader is overloaded.", reading: false }),
			]);
		},
		LONG,
	);

	it(
		"says so when an upload is refused, and runs nothing",
		async () => {
			const job = await madeUpJob(11);
			// The bank export of another week isn't this week's: refused.
			const record = await runJob({ ...job, csv: (await madeUpJob(12)).csv }, door, MOST_PER_JOB_USD, TIMES);
			expect(record).toMatchObject({ week: "2025-W12", outcome: "refused", calls: [] });
			expect(record.problem).toMatch(/^The bank export wasn't imported/);
			expect(await weekWorker(job.week).running(operationOf(job, "run"))).toBe(false);
		},
		LONG,
	);

	it(
		"stops a run still going at the runner's time limit, keeps what it used, and calls no model when run again",
		async () => {
			const job = await madeUpJob(13);
			readTheJob(job);
			const model = script([{ call: "read_papers" }, { call: "check_week" }, { call: "request_approval" }, { call: "send_back_week" }, { say: "Sent back." }]);
			// The runner's clock jumps past its time limit once the worker waits for our reviewer: the run
			// is stopped there, and never clicked.
			let late = false;
			const lateDoor: Door = {
				async post(path, body) {
					const answer = await door.post(path, body);
					if (path === "/jobs/state" && answer.status === 200) {
						const state = JSON.parse(answer.text) as { approvals: { status: string }[] };
						if (state.approvals.some((approval) => approval.status === "waiting")) late = true;
					}
					return answer;
				},
				sleep: door.sleep,
				now: () => Date.now() + (late ? 60 * 60_000 : 0),
			};
			const record = await runJob(job, lateDoor, MOST_PER_JOB_USD, TIMES);
			expect(record).toMatchObject({ week: "2025-W14", outcome: "not_finished", resumed: false, clicks: [], approvals: [{ status: "waiting" }] });
			expect(record.problem).toBe("The runner stopped the run: it was still going after 1 minute. A model call still under way then isn't counted.");
			expect(await weekWorker(job.week).running(operationOf(job, "run"))).toBe(false);
			expect(record.calls.filter((made) => made.kind === "reader")).toHaveLength(15);
			expect(record.calls.filter((made) => made.kind === "worker").map((turn) => turn.toolCalls)).toEqual([["read_papers"], ["check_week"], ["request_approval"]]);
			expect(model.calls()).toBe(3);

			// Run again, it finds the run ended, stopped, and calls the models no more.
			const again = await runJob(job, door, MOST_PER_JOB_USD, TIMES);
			expect(again).toMatchObject({ outcome: "failed", resumed: true, clicks: [] });
			expect(again.text).toMatch(/aborted/);
			expect(again.calls).toEqual(record.calls);
			expect(model.calls()).toBe(3);
		},
		LONG,
	);
});
