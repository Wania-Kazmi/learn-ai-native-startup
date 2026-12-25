// My co-founder's tests of step 19's run of one week's process (instruction 5), through the routes
// it added to the cost run's door (src/jobs-door.ts), not part of my spec's tests in test/. The run
// itself (jobs/week-run.ts) goes through these routes on a local dev server and Neon's dev branch.
//
// Here the whole process runs through them against the Worker itself, on the recorded models and
// the tests' throwaway Postgres: free, and nothing reaches Neon or Cloudflare.
import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import worker from "../../src/index";
import { JOBS_BUILDER, PROCESS_COMPANY, PROCESS_WEEK } from "../../src/jobs-door";
import { sheetObjectKey } from "../../src/sheet/week-sheet";
import { readWorkbook } from "../../src/sheet/xlsx";
import { seedNamedCompany, setRelease } from "../../test/helpers/db";
import { PROCESS_RELEASE } from "../../test/helpers/process";
import { until } from "../../test/helpers/wait";
import { WEEK_FILE, weekCsv } from "../../test/helpers/week";
import { LONG, review, tokenOf } from "../../test/helpers/worker";

// The Worker's settings with the door open, as the run's dev server starts it.
const open: Env = { ...env, JOBS_DOOR: "open" };

const IncomingRequest = Request<unknown, IncomingRequestCfProperties>;

const post = (path: string, body: unknown, settings: Env = open, headers: Record<string, string> = {}) =>
	worker.fetch(
		new IncomingRequest(`http://127.0.0.1:8790${path}`, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body) }),
		settings,
	);

async function json<T>(path: string, body: unknown): Promise<T> {
	const response = await post(path, body);
	expect(response.status, `${path}: ${response.status}`).toBe(200);
	return (await response.json()) as T;
}

interface RunState {
	process: { id: string | null; state: string; run: number; answersAwaitedAt: number | null } | null;
	workflow: { status: string; output?: unknown } | null;
	approvals: { id: string; status: string; link: string }[];
	told: { process: string; state: string; words: string }[];
	questions: number;
}

const state = () => json<RunState>("/jobs/process/state", { week: PROCESS_WEEK });

describe("step 19's run of one week's process, through the cost run's door", () => {
	it(
		"runs one week from its export to sent back, with the builder's answers and our reviewer's approval in between",
		async () => {
			// The made-up company, as scripts/seed-demo-builder.sql seeds it on the dev branch: the same
			// made-up builder and reviewer, on the release the week's process runs.
			await seedNamedCompany(PROCESS_COMPANY, {
				adapter: "native-neon",
				members: [
					{ principal: JOBS_BUILDER, role: "builder" },
					{ principal: "reviewer:demo", role: "reviewer" },
				],
			});
			await setRelease(PROCESS_COMPANY, PROCESS_RELEASE);

			expect(await json("/jobs/process/recorded", { week: PROCESS_WEEK })).toEqual({ queued: 4 });
			expect(await json("/jobs/process/week", { week: PROCESS_WEEK, csv: weekCsv, fileName: WEEK_FILE, operationId: "run-week" })).toMatchObject({
				status: "imported",
				week: PROCESS_WEEK,
			});
			const sent = await json<{ status: string; start: { status: string; process?: string } }>("/jobs/process/sent-everything", {
				week: PROCESS_WEEK,
				operationId: "run-sent",
			});
			expect(sent).toMatchObject({ status: "recorded", start: { status: "started" } });
			const id = sent.start.process!;

			// The first check asks the builder its questions; once the process waits for their answers,
			// the run answers each one.
			await until(async () => (await state()).process?.answersAwaitedAt != null, "the process waiting for the builder's answers", LONG);
			const { questions } = await json<{ questions: { id: string; reason: string }[] }>("/jobs/process/questions", { week: PROCESS_WEEK });
			// The tests' made-up admitted rules fill some fields; on the dev branch, where none is admitted
			// yet, every field is a question.
			expect(questions.length).toBeGreaterThan(0);
			for (const [at, question] of questions.entries()) {
				const answered = await json<{ status: string; wakes?: boolean }>("/jobs/process/answer", {
					week: PROCESS_WEEK,
					question: question.id,
					...(at % 5 === 4 ? { notSure: true } : { words: `Made-up answer ${at + 1} for the run.` }),
					operationId: `run-answer-${at + 1}`,
				});
				expect(answered).toMatchObject({ status: "recorded", wakes: at === questions.length - 1 });
			}

			// The second check, then our reviewer's approval, through the review page.
			let waiting: RunState["approvals"][number] | undefined;
			await until(
				async () => {
					waiting = (await state()).approvals.find((approval) => approval.status === "waiting");
					return waiting !== undefined;
				},
				"our reviewer's approval",
				LONG,
			);
			expect((await review(tokenOf(waiting!.link), "approve", "Made-up approval for step 19's run.")).status).toBe(200);
			await until(async () => (await state()).workflow?.status === "complete", "the process to finish", LONG);

			const done = await state();
			expect(done.process).toMatchObject({ id, state: "sent-back", run: 1 });
			expect(done.workflow).toMatchObject({ status: "complete", output: { state: "sent-back" } });
			expect(done.told).toContainEqual(expect.objectContaining({ process: id, state: "sent-back" }));
			expect(done.questions).toBe(0);

			// The week went back with its spreadsheet, which reads back as written.
			const object = await env.PAPERS.get(sheetObjectKey(PROCESS_COMPANY, PROCESS_WEEK, id));
			expect(object).not.toBeNull();
			const [checked, asked] = readWorkbook(new Uint8Array(await object!.arrayBuffer()));
			expect([checked!.name, asked!.name]).toEqual(["Checked payments", "Questions to answer"]);
			expect(asked!.rows.filter((row) => /^Q\d+$/.test(row[0] ?? ""))).toHaveLength(questions.length);
		},
		LONG * 3,
	);

	it("takes no other week, no web page's request, and no recorded answers on the live models", async () => {
		expect((await post("/jobs/process/state", { week: "2026-W52" })).status).toBe(400);
		expect((await post("/jobs/process/state", { week: PROCESS_WEEK }, open, { origin: "http://127.0.0.1:8790" })).status).toBe(403);
		expect((await post("/jobs/process/state", { week: PROCESS_WEEK }, env)).status).toBe(404);
		expect((await post("/jobs/process/recorded", { week: PROCESS_WEEK }, { ...open, MODEL_MODE: "live" })).status).toBe(409);
		expect((await post("/jobs/process/answer", { week: PROCESS_WEEK, question: "field:L01:site", operationId: "run-bad", extra: 1 })).status).toBe(400);
	});
});
