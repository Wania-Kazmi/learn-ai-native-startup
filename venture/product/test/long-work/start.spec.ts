// Long work in the chat (docs/long-work.md; spec.md, section 16): a builder starts a week's check from their own AI
// app and gets a job to follow at once. My co-founder's draft of 2 January 2027, written before the code (step 23,
// instruction 3), from my four choices of 1 January, mine to read and keep. Made-up companies and people, and
// recorded model answers.
import { introspectWorkflowInstance } from "cloudflare:test";
import { afterEach, describe, expect, it } from "vitest";
import { ask, call, post, wordsOf } from "../helpers/connect";
import { approvals, PRINCIPALS, questions, seedCompany, setRelease, workerOutcomes } from "../helpers/db";
import { loadFake } from "../helpers/fake";
import { callModern, codeIn, EVENTS, EVERYTHING, jobAsked, modern, type ModernResult, NOTHING, startWithYes, TASKS } from "../helpers/modern";
import { processIdOf, processRow, weekChecks, weekProcess } from "../helpers/process";
import { until } from "../helpers/wait";
import { paperBytes, readerAnswer, WEEK, WEEK_FILE, weekCsv } from "../helpers/week";
import { LONG, readings, script } from "../helpers/worker";
import { caseRecords, weekWaitingForReview } from "../tenant/records";
import { connected, QUESTIONS, readyCompany, startedWith } from "./ready";

const NO_TASKS = { elicitation: { form: {} } };
const OUTAGE = new Error("The database can't be reached (a test's error).");
const loadHolds = async () => (await import("../../src/testing/holds")).testHolds;

// The first check, held in its model's last answer until the test lets it finish.
function heldCheck() {
	let may = false;
	const model = script([{ call: "check_week" }, { say: "Checked. The questions wait for the builder.", after: () => may }]);
	return { model, finish: () => (may = true) };
}

const doneWith = async (token: string, job: string) => {
	let task = (await jobAsked(token, job)).result;
	await until(
		async () => {
			task = (await jobAsked(token, job)).result;
			return task?.status === "completed";
		},
		"the job done",
		20_000,
	);
	if (task === undefined) throw new Error("The job isn't known.");
	return task;
};
const saidEverything = async (company: string) => (await caseRecords(company)).filter(({ what }) => what === "sent_everything");

afterEach(async () => {
	(await loadHolds()).reset();
	(await loadFake()).reset();
});

describe("starting a week's check from the chat (docs/long-work.md, The long work)", () => {
	it(
		"gives a job at once, while the check goes on, and the process knows who started it and by which request",
		async () => {
			const company = await readyCompany();
			const { token } = await connected(company);
			const { model, finish } = heldCheck();
			await using check = await introspectWorkflowInstance(weekChecks(), processIdOf(company));

			const started = await startWithYes(token);
			expect(started, wordsOf(started)).toMatchObject({ resultType: "task", status: "working", ttlMs: null, structuredContent: { week: WEEK, status: "started" } });
			// The handle is the run's own ID, sealed: short enough for every app, and no spaces.
			const job = String(started.taskId);
			expect(job).toMatch(new RegExp(`^${processIdOf(company)}\\.[A-Za-z0-9_-]{22}$`));
			expect(job.length).toBeLessThanOrEqual(128);
			expect(started.structuredContent?.job).toBe(job);
			// It came back before the check was done.
			expect(await workerOutcomes(company)).toEqual([]);
			// The tenant envelope: the company and the week in the run's ID, the person, and the request.
			expect(await startedWith(company, processIdOf(company))).toEqual({
				process: processIdOf(company),
				run: 1,
				startedBy: PRINCIPALS.builder,
				request: expect.stringMatching(/^chat:/),
			});
			expect(await saidEverything(company)).toEqual([expect.objectContaining({ by: PRINCIPALS.builder })]);

			await until(() => model.calls() === 2, "the check under way");
			finish();
			await check.waitForStepResult({ name: "check the week" });
		},
		LONG,
	);

	it(
		"says the same through the job and through get_job_status: working, then done when the check is done",
		async () => {
			const company = await readyCompany();
			const builder = await connected(company);
			const viewer = await connected(company, "viewer");
			const { finish } = heldCheck();
			await using _check = await introspectWorkflowInstance(weekChecks(), processIdOf(company));
			const job = String((await startWithYes(builder.token)).taskId);

			const working = (await jobAsked(builder.token, job)).result;
			expect(working).toMatchObject({ resultType: "complete", taskId: job, status: "working", ttlMs: null, statusMessage: expect.any(String) });
			expect(working).not.toHaveProperty("result");
			expect(working?.pollIntervalMs).toBeGreaterThanOrEqual(10_000);
			expect(Date.parse(working?.createdAt ?? "")).toBeLessThanOrEqual(Date.parse(working?.lastUpdatedAt ?? ""));
			expect((await callModern(builder.token, "get_job_status", { job })).structuredContent).toMatchObject({ job, week: WEEK, status: "working", startedAt: working?.createdAt });

			finish();
			const done = await doneWith(builder.token, job);
			// My choice: done is when the check is done, and the answers and the review come after that.
			expect(done).toMatchObject({
				resultType: "complete",
				status: "completed",
				createdAt: working?.createdAt,
				result: { resultType: "complete", structuredContent: { week: WEEK, status: "checked", job, openQuestions: QUESTIONS } },
			});
			expect(done.result?.isError ?? false).toBe(false);
			expect(wordsOf(done.result ?? { content: [] })).toContain(`${QUESTIONS} questions wait for you`);
			const told = await callModern(builder.token, "get_job_status", { job });
			expect(told.structuredContent).toMatchObject({ job, week: WEEK, status: "completed", checked: true, openQuestions: QUESTIONS, startedAt: done.createdAt, updatedAt: done.lastUpdatedAt });
			expect(wordsOf(told)).toContain(`${QUESTIONS} questions wait for you`);

			// The number is counted when it is asked for, and nobody is told that another's questions are theirs.
			const [open] = ((await callModern(builder.token, "list_open_questions", { week: WEEK })).structuredContent?.questions ?? []) as { id: string }[];
			expect((await callModern(builder.token, "record_answer", { week: WEEK, question: open?.id ?? "", words: "Cement for house 2" })).isError ?? false).toBe(false);
			const seen = await callModern(viewer.token, "get_job_status", { job });
			expect(seen.structuredContent).toMatchObject({ status: "completed", openQuestions: QUESTIONS - 1 });
			expect(wordsOf(seen)).toMatch(/wait for the builder/);
			expect(wordsOf(seen)).not.toMatch(/wait for you/);
		},
		LONG,
	);

	it(
		"gives an app without Tasks the job's ID in an ordinary answer, and never a job it can't follow",
		async () => {
			for (const [name, start] of [
				["an app of the newest protocol", (token: string) => startWithYes(token, WEEK, NO_TASKS)],
				[
					"an app of an older one",
					async (token: string) => call(token, "start_week_check", { week: WEEK, confirmation: codeIn(await call(token, "start_week_check", { week: WEEK })) }),
				],
			] as const) {
				const company = await readyCompany();
				const { token } = await connected(company);
				script([{ call: "check_week" }, { say: "Checked." }]);
				await using _check = await introspectWorkflowInstance(weekChecks(), processIdOf(company));
				const started = (await start(token)) as ModernResult;
				expect(started.resultType ?? "complete", name).toBe("complete");
				expect(started, name).not.toHaveProperty("taskId");
				expect(started.structuredContent, name).toMatchObject({ week: WEEK, status: "started", job: expect.stringContaining(processIdOf(company)) });
				const job = String(started.structuredContent?.job);
				expect(wordsOf(started), name).toContain("get_job_status");
				await until(async () => (await call(token, "get_job_status", { job })).structuredContent?.status === "completed", "the job done", 20_000);
				expect((await call(token, "get_job_status", { job })).structuredContent, name).toMatchObject({ checked: true, openQuestions: QUESTIONS });
			}
		},
		LONG,
	);

	it(
		"never says that a check has started before it has: where it can't be made yet, the chat says it is about to",
		async () => {
			const company = await readyCompany();
			const { token } = await connected(company);
			const { finish } = heldCheck();
			await using check = await introspectWorkflowInstance(weekChecks(), processIdOf(company));
			// The start is recorded, and making its Workflow fails. (Corrected on 2 January 2027: my first draft failed
			// the start after the Workflow was made, where the check was in fact already running.)
			const made = (await loadHolds()).arm("process:create");
			const answering = startWithYes(token);
			await until(() => made.reached(), "the start recorded", 20_000);
			made.fail();

			const answer = await answering;
			const job = String(answer.taskId);
			expect(answer, wordsOf(answer)).toMatchObject({ resultType: "task", status: "working", structuredContent: { week: WEEK, status: "waiting", job } });
			const told = await callModern(token, "get_job_status", { job });
			expect(told.structuredContent).toMatchObject({ job, status: "working", stands: `The check of ${WEEK} is about to start.` });
			// Asked to start it again, it says the same, and asks nobody anything.
			const again = await callModern(token, "start_week_check", { week: WEEK });
			expect(again).toMatchObject({ resultType: "task", taskId: job, structuredContent: { status: "waiting" } });
			for (const said of [answer, told, again]) {
				expect(wordsOf(said)).toContain("about to start");
				expect(wordsOf(said)).not.toMatch(/\bstarted\b|few minutes/);
			}
			expect(await saidEverything(company)).toHaveLength(1);
			// Where the week stands says the same, in the status and in the list: get_job_status sends a model there.
			const status = await callModern(token, "get_week_status", { week: WEEK });
			expect(status.structuredContent).toMatchObject({ state: "starting", stands: "The check is about to start." });
			expect(wordsOf(status)).not.toMatch(/Being checked/);
			const { weeks } = (await callModern(token, "list_weeks")).structuredContent as { weeks: { stands: string }[] };
			expect(weeks.map(({ stands }) => stands)).toEqual(["The check is about to start."]);

			// The next hourly check finds it, and from then on it has.
			await weekProcess(company).hourly(Date.now());
			expect((await callModern(token, "get_job_status", { job })).structuredContent).toMatchObject({ status: "working", stands: `Ledger Desk is checking ${WEEK}.` });
			finish();
			await check.waitForStepResult({ name: "check the week" });
			expect((await doneWith(token, job)).result?.structuredContent).toMatchObject({ status: "checked", openQuestions: QUESTIONS });
		},
		LONG,
	);

	it(
		"says that the check is under way once its Workflow runs, though its start couldn't be recorded just then",
		async () => {
			const company = await readyCompany();
			const { token } = await connected(company);
			const { model, finish } = heldCheck();
			await using check = await introspectWorkflowInstance(weekChecks(), processIdOf(company));
			// The Workflow is made, and the write that should say so fails, as a cut connection would make it.
			const recording = (await loadHolds()).arm("process:created");
			const answering = startWithYes(token);
			await until(() => recording.reached(), "the Workflow made", 20_000);
			recording.fail();
			const job = String((await answering).structuredContent?.job);
			await until(() => model.calls() === 2, "the check under way", 20_000);

			const told = await callModern(token, "get_job_status", { job });
			expect(told.structuredContent).toMatchObject({ status: "working", stands: `Ledger Desk is checking ${WEEK}.` });
			const status = await callModern(token, "get_week_status", { week: WEEK });
			expect(status.structuredContent).toMatchObject({ state: "started" });
			for (const said of [told, status, await callModern(token, "start_week_check", { week: WEEK })]) expect(wordsOf(said)).not.toContain("about to start");
			finish();
			await check.waitForStepResult({ name: "check the week" });
		},
		LONG,
	);

	it.each([
		["says that it checked, and never did", [{ say: "Checked the week." }], undefined],
		["is refused by the check, because a bank fact changed", [{ call: "check_week" }, { say: "Checked the week." }], "86000.00"],
	] as const)(
		"never says that a week was checked when the worker %s",
		async (_what, steps, changedAmount) => {
			const company = await readyCompany();
			const { token } = await connected(company);
			if (changedAmount !== undefined) (await loadFake()).tamper(company, WEEK, "L04", { amount: changedAmount });
			script([...steps]);
			await using check = await introspectWorkflowInstance(weekChecks(), processIdOf(company));
			const job = String((await startWithYes(token)).structuredContent?.job);
			const done = await doneWith(token, job);
			expect(done.result).toMatchObject({ isError: true });
			const words = wordsOf(done.result ?? { content: [] });
			expect(words).toMatch(/person must look at/);
			expect(words).not.toMatch(/\bChecked\b|No question waits/);
			await check.waitForStatus("complete");
			expect(await processRow(company)).toMatchObject({ state: "blocked" });
			expect(await approvals(company)).toEqual([]);
			expect((await callModern(token, "start_week_check", { week: WEEK })).structuredContent ?? {}).not.toMatchObject({ status: "checked" });
		},
		LONG,
	);

	it(
		"says that a week isn't checked yet when only a receipt's question came of it, and who must answer",
		async () => {
			const company = await readyCompany();
			const { token } = await connected(company);
			const viewer = await connected(company, "viewer");
			expect(await weekProcess(company).addPaper(PRINCIPALS.builder, paperBytes("png", "blurred"), "blurred.png", "op-paper")).toMatchObject({ status: "added" });
			readings(readerAnswer({ total: { state: "unreadable", text: null } }));
			// The worker reads the receipt, and ends without checking the week.
			script([{ call: "read_papers" }, { say: "I read the receipt." }]);
			await using _check = await introspectWorkflowInstance(weekChecks(), processIdOf(company));
			const job = String((await startWithYes(token)).structuredContent?.job);
			await doneWith(token, job);
			expect(await questions(company)).toHaveLength(1);
			const told = await callModern(token, "get_job_status", { job });
			expect(told.structuredContent).toMatchObject({ status: "completed", checked: false, openQuestions: 1, stands: "Not checked yet. 1 question waits for you." });
			expect(wordsOf(await callModern(viewer.token, "get_job_status", { job }))).toContain("Not checked yet. 1 question waits for the builder.");
			// Nor do the week's status, the list or its questions say that it was checked, once the week waits for the answer.
			await until(async () => (await call(token, "list_open_questions", { week: WEEK })).structuredContent?.answerBy !== undefined, "the week waiting for the answer", 20_000);
			const NOT_YET = "Not checked yet. Ledger Desk waits for the builder's answers, then checks it, and a reviewer approves it before anything goes back.";
			for (const tool of ["get_week_status", "list_open_questions"]) expect((await call(token, tool, { week: WEEK })).structuredContent?.stands, tool).toBe(NOT_YET);
			expect((await call(token, "list_weeks")).structuredContent).toMatchObject({ weeks: [{ week: WEEK, stands: NOT_YET, openQuestions: 1 }] });
		},
		LONG,
	);

	it(
		"ends the job when the check can't be finished, and says so, never as if it were done",
		async () => {
			const company = await readyCompany();
			const { token } = await connected(company);
			await using check = await introspectWorkflowInstance(weekChecks(), processIdOf(company));
			await check.modify(async (m) => {
				await m.disableRetryDelays();
				await m.mockStepError({ name: "check the week" }, OUTAGE);
			});
			// Here the check ends within moments, so the start may bring its end instead of a job to follow. Its ID
			// is in the answer either way.
			const job = String((await startWithYes(token)).structuredContent?.job);
			const done = await doneWith(token, job);
			expect(done.result).toMatchObject({ isError: true });
			const words = wordsOf(done.result ?? { content: [] });
			expect(words).toMatch(/person must look at it/);
			expect(words).not.toMatch(/questions? wait/);
			// What went wrong inside is for the Worker's own log.
			expect(JSON.stringify(done)).not.toContain("a test's error");
			const told = await callModern(token, "get_job_status", { job });
			expect(told.structuredContent).toMatchObject({ status: "completed", checked: false });
			expect(wordsOf(told)).toMatch(/person must look at it/);
			// Asked to start it again, the chat says how it ended, and starts nothing.
			const again = await callModern(token, "start_week_check", { week: WEEK });
			expect(again).toMatchObject({ isError: true });
			expect(wordsOf(again)).toMatch(/person must look at it/);
			expect(again).not.toHaveProperty("inputRequests");
			expect(await saidEverything(company)).toHaveLength(1);
		},
		LONG,
	);

	it(
		"never starts a week twice: the same job comes back without a question, and its result once it is done",
		async () => {
			const company = await readyCompany();
			const { token } = await connected(company);
			const { finish } = heldCheck();
			await using _check = await introspectWorkflowInstance(weekChecks(), processIdOf(company));
			// Started on Ledger Desk's own page, by the same button as ever.
			expect(await weekProcess(company).sentEverything(PRINCIPALS.builder, "op-sent")).toMatchObject({ start: { status: "started" } });

			const same = await callModern(token, "start_week_check", { week: WEEK });
			expect(same).toMatchObject({ resultType: "task", status: "working", taskId: expect.stringContaining(processIdOf(company)) });
			expect(wordsOf(same)).toMatch(/already/);
			finish();
			await doneWith(token, String(same.taskId));
			const after = await callModern(token, "start_week_check", { week: WEEK });
			expect(after).not.toHaveProperty("inputRequests");
			expect(after.resultType ?? "complete").toBe("complete");
			expect(after.structuredContent).toMatchObject({ week: WEEK, status: "checked", openQuestions: QUESTIONS, job: same.taskId });
			expect(await saidEverything(company)).toHaveLength(1);
			expect(await processRow(company)).toMatchObject({ run: 1 });
		},
		LONG,
	);

	it(
		"starts a week whose export is in though its own record couldn't say so: the builder's records are asked",
		async () => {
			const company = await seedCompany();
			await setRelease(company, "week-worker.v2");
			const { token } = await connected(company);
			// The export is kept, and writing down that it is in fails just after, as a cut connection would make it.
			const recording = (await loadHolds()).arm("process:export-in");
			const imported = weekProcess(company).importWeek(PRINCIPALS.builder, weekCsv, WEEK_FILE, "op-import");
			await until(() => recording.reached(), "the export kept", 20_000);
			recording.fail();
			expect(await imported).toMatchObject({ status: "imported", week: WEEK });
			expect((await processRow(company))?.export_in ?? false).toBe(false);

			script([{ call: "check_week" }, { say: "Checked. The questions wait for the builder." }]);
			await using check = await introspectWorkflowInstance(weekChecks(), processIdOf(company));
			const started = await startWithYes(token);
			expect(started, wordsOf(started)).toMatchObject({ resultType: "task", structuredContent: { week: WEEK, status: "started" } });
			expect(await processRow(company)).toMatchObject({ run: 1, export_in: true, sent_everything: true });
			await check.waitForStepResult({ name: "check the week" });
		},
		LONG,
	);

	it("asks nothing and starts nothing for a week with no bank export, or one that never came in", async () => {
		const company = await seedCompany();
		await setRelease(company, "week-worker.v2");
		const { token } = await connected(company);
		for (const can of [EVERYTHING, NOTHING]) {
			const refused = await callModern(token, "start_week_check", { week: WEEK }, can);
			expect(refused).toMatchObject({ isError: true });
			expect(refused).not.toHaveProperty("inputRequests");
			expect(wordsOf(refused)).toMatch(/bank export/);
		}
		expect(await saidEverything(company)).toEqual([]);

		// Nor for one the builder said was all sent before its export came in.
		expect(await weekProcess(company).sentEverything(PRINCIPALS.builder, "op-early")).toMatchObject({ start: { status: "waiting" } });
		for (const can of [EVERYTHING, NOTHING]) {
			const refused = await callModern(token, "start_week_check", { week: WEEK }, can);
			expect(refused).toMatchObject({ isError: true });
			expect(refused).not.toHaveProperty("inputRequests");
			expect(wordsOf(refused)).toMatch(/bank export/);
		}
		expect(await saidEverything(company)).toHaveLength(1);
		expect(await processRow(company)).toMatchObject({ run: 0, state: "waiting" });
	});

	it(
		"says that a week of the older release was checked, once it was, and asks nothing",
		async () => {
			const company = await seedCompany();
			await weekWaitingForReview(company);
			const { token } = await connected(company);
			for (const can of [EVERYTHING, NOTHING]) {
				const answer = await callModern(token, "start_week_check", { week: WEEK }, can);
				expect(answer).not.toHaveProperty("inputRequests");
				expect(answer.structuredContent).toMatchObject({ week: WEEK, status: "checked", next: expect.stringContaining("get_week_status") });
				expect(answer.structuredContent).not.toHaveProperty("confirmation");
			}
			expect(await saidEverything(company)).toEqual([]);
			expect(await processRow(company)).toMatchObject({ run: 0 });
		},
		LONG,
	);

	it("records that everything is sent where a week doesn't start at once, without the reasons that are mine", async () => {
		const company = await readyCompany();
		// Every company begins on the older release, whose weeks have no process (spec.md, section 11.4).
		await setRelease(company, "week-worker.v1");
		const { token } = await connected(company);
		const answer = await startWithYes(token);
		expect(answer.structuredContent).toMatchObject({ week: WEEK, status: "waiting" });
		expect(answer.structuredContent).not.toHaveProperty("job");
		expect(JSON.stringify(answer)).not.toMatch(/release|week-worker|stop switch|budget/i);
		expect(await saidEverything(company)).toHaveLength(1);
		// Asked again, there is nothing to say yes to.
		const again = await callModern(token, "start_week_check", { week: WEEK });
		expect(again.structuredContent).toMatchObject({ status: "waiting" });
		expect(await saidEverything(company)).toHaveLength(1);
	});

	it(
		"lets the chat stop following a job, and the check goes on",
		async () => {
			const company = await readyCompany();
			const { token } = await connected(company);
			const { finish } = heldCheck();
			await using _check = await introspectWorkflowInstance(weekChecks(), processIdOf(company));
			const job = String((await startWithYes(token)).taskId);
			expect((await modern(token, "tasks/cancel", { taskId: job })).result).toEqual(expect.objectContaining({ resultType: "complete" }));
			// Nothing is ever asked through a job, so an answer to one is only acknowledged.
			expect((await modern(token, "tasks/update", { taskId: job, inputResponses: {} })).result).toEqual(expect.objectContaining({ resultType: "complete" }));
			expect((await jobAsked(token, job)).result).toMatchObject({ status: "working" });
			finish();
			expect((await doneWith(token, job)).result?.structuredContent).toMatchObject({ status: "checked" });
		},
		LONG,
	);
});

describe("what the connector says it can do", () => {
	it("names Tasks and Events to an app of the newest protocol, and events to one that asks the older way", async () => {
		const { token } = await connected(await seedCompany());
		const found = (await modern<{ capabilities: { extensions?: Record<string, object>; events?: object; tools?: object; resources?: object; prompts?: object } }>(token, "server/discover")).result?.capabilities;
		expect(found?.extensions).toMatchObject({ [TASKS]: {}, [EVENTS]: {} });
		expect(found?.events).toEqual({});
		// Nothing here changes by itself, so no app is told to listen for it. A chat left open asked again every five
		// minutes, and each time woke the free database (seen online, 2 January 2027).
		for (const kind of ["tools", "resources", "prompts"] as const) expect(found?.[kind], kind).toEqual({ listChanged: false });
		const older = (await ask<{ capabilities: { events?: object } }>(token, "initialize", { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "made-up", version: "1" } })).result?.capabilities;
		expect(older?.events).toEqual({});
	});

	it("refuses a job's methods to an app that didn't say it knows jobs, and has none for an older app", async () => {
		const { token } = await connected(await seedCompany());
		for (const method of ["tasks/get", "tasks/update", "tasks/cancel"]) {
			const refused = await modern(token, method, { taskId: "made-up", inputResponses: {} }, NO_TASKS);
			expect(refused.error, method).toMatchObject({ code: -32021, data: { requiredCapabilities: { extensions: { [TASKS]: {} } } } });
			const older = await (await post(token, method, { taskId: "made-up", inputResponses: {} })).text();
			expect(older, method).toContain("-32601");
		}
	});
});
