// The week's process (spec.md, section 11; book lessons 34.4 to 34.7): checking one week is one
// Cloudflare Workflow, WeekCheck, started by the week's worker with a stable ID built from the
// company and the week. My co-founder's draft of 24 December 2026, written before the code (step 19,
// instruction 3), mine to read and keep.
//
// The hand-off is tested first, as lesson 34.5 asks: a restart between "Workflow started" and
// "start recorded" never starts the process twice; the stop switch stops new work but lets a running
// step finish; a review that never comes ends the process with a clear state; and one company's
// review can't wake or change another company's process.
//
// The tests of the last describe block, "the week's process, step by step", were added during
// instruction 4, with the code, for the rest of the cases my spec's section 11.11 lists.
//
// Every test uses recorded model answers (src/recorded.ts) and made-up companies kept by the `fake`
// adapter, so it needs no key and no network. Two weeks never run their models at the same time in
// one test: the recorded answers are one list, given out in order.
import { abortAllDurableObjects, introspectWorkflow, introspectWorkflowInstance } from "cloudflare:test";
import { exports } from "cloudflare:workers";
import { afterEach, describe, expect, it, vi } from "vitest";
import { approvals as approvalRows, asOwner, assignments, expectTenantWalls, PRINCIPALS, questions, seedCompany, setRelease, workerOutcomes } from "./helpers/db";
import { loadFake } from "./helpers/fake";
import {
	coordinator,
	eventsSeen,
	outboxRows,
	PROCESS_RELEASE,
	processIdOf,
	processRow,
	untilProcess,
	weekChecks,
	weekProcess,
} from "./helpers/process";
import { until } from "./helpers/wait";
import { paperBytes, readerAnswer, WEEK, WEEK_FILE, weekCsv } from "./helpers/week";
import { LONG, readings, review, script, sendBackDecisions, tokenOf, waitingApproval } from "./helpers/worker";

const loadHolds = async () => (await import("../src/testing/holds")).testHolds;

afterEach(async () => {
	vi.useRealTimers();
	(await loadFake().catch(() => undefined))?.reset();
	(await loadHolds().catch(() => undefined))?.reset();
	// A test that flipped the stop switch leaves it off for the next one.
	await coordinator()
		.resume(PRINCIPALS.founder)
		.catch(() => undefined);
});

// A made-up company on the process's release, with its week's export in.
async function readyCompany(): Promise<string> {
	const company = await seedCompany();
	await setRelease(company, PROCESS_RELEASE);
	expect(await weekProcess(company).importWeek(PRINCIPALS.builder, weekCsv, WEEK_FILE, "op-import")).toMatchObject({ status: "imported", week: WEEK });
	return company;
}

// The worker's recorded answers for one week's process: the first check, and the second one after
// the builder's answers.
const CHECKED_TWICE = [
	{ call: "check_week" },
	{ say: "Checked. Fifteen questions wait for the builder." },
	{ call: "check_week" },
	{ say: "Checked again. The questions still open go to our reviewer." },
];

describe("the hand-off (spec.md, sections 11.2 and 11.11; book lesson 34.5)", () => {
	it(
		'a restart between "Workflow started" and "start recorded" never starts the process twice',
		async () => {
			const company = await readyCompany();
			const model = script([{ call: "check_week" }, { say: "Checked. Fifteen questions wait for the builder." }]);
			await using checks = await introspectWorkflow(weekChecks());
			await checks.modifyAll(async (m) => {
				await m.disableRetryDelays();
			});
			const holds = await loadHolds();
			// The worker's start, held after the Workflow is created and before its start is recorded;
			// and the Workflow's first step, held as it reaches the week's worker, so the check hasn't
			// begun when the object is killed.
			const created = holds.arm("process:created");
			const checking = holds.arm("process:check");
			const pressed = weekProcess(company).sentEverything(PRINCIPALS.builder, "op-sent");
			await until(() => created.reached(), "the Workflow created, and its start not yet recorded");
			await until(() => checking.reached(), "the Workflow's first step at the week's worker");
			expect(await processRow(company)).toMatchObject({ run: 1, id: processIdOf(company), state: "starting" });

			await abortAllDurableObjects();
			expect(await pressed.then(() => "answered", () => "cut off")).toBe("cut off");

			// The hourly check sends the start again. The record and the ID are the same, so the second
			// try finds the Workflow the first one made, and records its start.
			await weekProcess(company).hourly(Date.now());
			await until(async () => (await workerOutcomes(company)).length === 1, "the week's check done");
			await untilProcess(company, ["started"]);

			expect(await checks.get()).toHaveLength(1);
			expect(await processRow(company)).toMatchObject({ run: 1, id: processIdOf(company), state: "started" });
			// The check ran once: one conversation, one run, two model calls.
			expect(await assignments(company)).toHaveLength(1);
			expect(await workerOutcomes(company)).toEqual([expect.objectContaining({ run: `${processIdOf(company)}.check-1`, outcome: "done" })]);
			expect(model.calls()).toBe(2);
			// The start's outbox event was sent, and accepted once.
			expect(await outboxRows(company)).toContainEqual(
				expect.objectContaining({ id: `process:${processIdOf(company)}`, kind: "process-recorded", sent: true }),
			);
			expect((await eventsSeen(company)).filter((event) => event.event_id === `process:${processIdOf(company)}`)).toEqual([
				expect.objectContaining({ source: "outbox", state: "done" }),
			]);
		},
		LONG,
	);

	it(
		"the stop switch stops new work but lets a running step finish",
		async () => {
			const company = await readyCompany();
			let finish = false;
			const model = script([{ say: "Checked the week.", after: () => finish }]);
			await using check = await introspectWorkflowInstance(weekChecks(), processIdOf(company));
			expect(await weekProcess(company).sentEverything(PRINCIPALS.builder, "op-sent")).toMatchObject({
				status: "recorded",
				start: { status: "started", process: processIdOf(company) },
			});
			await until(() => model.calls() === 1, "the week's check running, in its model call");

			expect(await coordinator().stop(PRINCIPALS.founder, "a test of the stop switch")).toMatchObject({ stopped: true });
			// While the switch is on, no new week starts, though it is ready.
			const other = await readyCompany();
			expect(await weekProcess(other).sentEverything(PRINCIPALS.builder, "op-sent")).toMatchObject({
				status: "recorded",
				start: { status: "waiting", reason: expect.stringMatching(/stop switch/) },
			});

			// The running step finishes; then nothing more is done.
			finish = true;
			await check.waitForStatus("complete");
			expect(await check.getOutput()).toMatchObject({ state: "stopped" });
			expect(await workerOutcomes(company)).toEqual([
				expect.objectContaining({ run: `${processIdOf(company)}.check-1`, outcome: "done", text: "Checked the week." }),
			]);
			expect(model.calls()).toBe(1);
			expect(await processRow(company)).toMatchObject({ state: "stopped" });
			expect(await approvalRows(company)).toEqual([]);
			expect(await sendBackDecisions(company)).toEqual([]);
			expect(await questions(company)).toContainEqual(
				expect.objectContaining({ about: { kind: "week", reason: "stopped by the stop switch" }, status: "open" }),
			);
			expect(await processRow(other)).toMatchObject({ run: 0, id: null, state: "waiting" });
		},
		LONG,
	);

	it(
		"a review that never comes ends the process with a clear state",
		async () => {
			const company = await readyCompany();
			script(CHECKED_TWICE);
			await using check = await introspectWorkflowInstance(weekChecks(), processIdOf(company));
			await check.modify(async (m) => {
				await m.forceEventTimeout({ name: "wait for the builder's answers" });
				await m.forceEventTimeout({ name: "wait for our reviewer" });
			});
			await weekProcess(company).sentEverything(PRINCIPALS.builder, "op-sent");
			await check.waitForStatus("complete");

			expect(await check.getOutput()).toMatchObject({ state: "review-expired" });
			expect(await processRow(company)).toMatchObject({ run: 1, state: "review-expired" });
			expect(await approvalRows(company)).toEqual([expect.objectContaining({ reviewer: PRINCIPALS.reviewer, status: "expired" })]);
			expect(await sendBackDecisions(company)).toEqual([]);
			expect(await questions(company)).toContainEqual(
				expect.objectContaining({ about: { kind: "week", reason: "not approved in 24 hours" }, status: "open" }),
			);
			// The link no longer works, and the conversation knows how its process ended.
			const [link] = await weekProcess(company).approvals();
			expect((await review(tokenOf(link?.link ?? ""), "approve")).status).toBe(410);
			expect(await weekProcess(company).told()).toContainEqual(expect.objectContaining({ process: processIdOf(company), state: "review-expired" }));
			// It stays ended: the builder's button doesn't start a second run.
			expect(await weekProcess(company).sentEverything(PRINCIPALS.builder, "op-sent-again")).toMatchObject({
				status: "recorded",
				start: { status: "already", process: processIdOf(company), state: "review-expired" },
			});
			expect(await processRow(company)).toMatchObject({ run: 1, state: "review-expired" });
		},
		LONG,
	);
});

describe("the walls between companies (spec.md, section 11.10)", () => {
	it(
		"one company's review can't wake or change another company's process",
		async () => {
			const first = await readyCompany();
			const second = await readyCompany();
			// Each week is checked in its turn: the recorded answers are one list.
			script([...CHECKED_TWICE, ...CHECKED_TWICE]);
			await using one = await introspectWorkflowInstance(weekChecks(), processIdOf(first));
			await one.modify(async (m) => {
				await m.forceEventTimeout({ name: "wait for the builder's answers" });
			});
			await using two = await introspectWorkflowInstance(weekChecks(), processIdOf(second));
			await two.modify(async (m) => {
				await m.forceEventTimeout({ name: "wait for the builder's answers" });
			});
			await weekProcess(first).sentEverything(PRINCIPALS.builder, "op-sent");
			const firstApproval = await waitingApproval(weekProcess(first));
			await weekProcess(second).sentEverything(PRINCIPALS.builder, "op-sent");
			const secondApproval = await waitingApproval(weekProcess(second));

			expect((await review(tokenOf(firstApproval.link), "approve")).status).toBe(200);
			await one.waitForStatus("complete");
			expect(await one.getOutput()).toMatchObject({ state: "sent-back" });
			expect(await sendBackDecisions(first)).toEqual([expect.objectContaining({ outcome: "ALLOW" })]);

			// The other company's week waits as it did.
			expect(await processRow(second)).toMatchObject({ state: "started" });
			expect(await approvalRows(second)).toEqual([expect.objectContaining({ id: secondApproval.id, status: "waiting" })]);
			expect(await sendBackDecisions(second)).toEqual([]);
			expect((await (await exports.WeekCheck.get(processIdOf(second))).status()).status).not.toBe("complete");
		},
		LONG,
	);

	it("a Workflow whose parameters name another company does nothing", async () => {
		const first = await seedCompany();
		const second = await readyCompany();
		const id = processIdOf(first);
		await using forged = await introspectWorkflowInstance(weekChecks(), id);
		// Started by hand with the first company's ID, for the second company's week.
		await exports.WeekCheck.create({ id, params: { company: second, week: WEEK, run: 1 } });
		// It ends at once, and isn't tried again: the runtime reports a NonRetryableError (its own words,
		// not the process's, which go to the Worker's logs).
		await forged.waitForStatus("errored");
		expect((await forged.getError()).message).toMatch(/NonRetryableError/);
		expect(await processRow(second)).toMatchObject({ run: 0, state: "waiting" });
		expect(await assignments(second)).toEqual([]);
		expect(await approvalRows(second)).toEqual([]);
	});
});

describe("the week's process, step by step (spec.md, sections 11.1 to 11.7 and 11.11)", () => {
	// A week checked twice, its answers' wait over, then waiting for our reviewer.
	async function askedReviewer(company: string) {
		script(CHECKED_TWICE);
		const check = await introspectWorkflowInstance(weekChecks(), processIdOf(company));
		await check.modify(async (m) => {
			await m.forceEventTimeout({ name: "wait for the builder's answers" });
		});
		await weekProcess(company).sentEverything(PRINCIPALS.builder, "op-sent");
		return { check, approval: await waitingApproval(weekProcess(company)) };
	}

	it("the process's ID names its company, week and run, with no colons, and a Workflow runs only under its own", async () => {
		const { paramsProblem, processIdOf: idOf } = await import("../src/process/ids");
		expect(idOf("demo-builder", "2026-W51", 1)).toBe("company_demo-builder_check_2026-W51_r1");
		const longest = idOf("a".repeat(40), "2026-W53", 99);
		expect(longest.length).toBeLessThanOrEqual(100);
		expect(longest).toMatch(/^[a-zA-Z0-9_][a-zA-Z0-9-_]*$/);
		const params = { company: "demo-builder", week: "2026-W51", run: 1 };
		const id = idOf("demo-builder", "2026-W51", 1);
		expect(paramsProblem(params, id)).toBeUndefined();
		for (const given of [
			{ ...params, company: "demo-builder-2" },
			{ ...params, week: "2026-W52" },
			{ ...params, run: 2 },
			{ ...params, company: "demo:builder" },
			{ ...params, week: "2026-W54" },
			{ ...params, run: 0 },
			{ ...params, run: 1.5 },
			{ ...params, extra: "anything" },
			null,
		]) {
			expect(paramsProblem(given, id), JSON.stringify(given)).toBeDefined();
		}
	});

	it("a week starts only once its export is in, and by itself at its fallback time, in the builder's own time", async () => {
		const { fallbackAt } = await import("../src/process/ids");
		// 06:00 on Monday 21 December 2026, the day after the week ends, for builders five hours east of
		// UTC, at UTC and five hours west of it.
		expect(new Date(fallbackAt(WEEK, 300) ?? 0).toISOString()).toBe("2026-12-21T01:00:00.000Z");
		expect(new Date(fallbackAt(WEEK, 0) ?? 0).toISOString()).toBe("2026-12-21T06:00:00.000Z");
		expect(new Date(fallbackAt(WEEK, -300) ?? 0).toISOString()).toBe("2026-12-21T11:00:00.000Z");
		expect(fallbackAt(WEEK, null)).toBeUndefined();

		// No export: the builder's "I've sent everything" is recorded, and the week waits for it.
		const empty = await seedCompany();
		await setRelease(empty, PROCESS_RELEASE);
		expect(await weekProcess(empty).sentEverything(PRINCIPALS.builder, "op-sent")).toEqual({
			status: "recorded",
			start: { status: "waiting", reason: expect.stringMatching(/bank export isn't in yet/) },
		});
		// Only a builder of the company says so.
		expect(await weekProcess(empty).sentEverything(PRINCIPALS.reviewer, "op-sent-2")).toMatchObject({ status: "refused" });

		const company = await readyCompany();
		// No time of the builder's on record: no fallback, and the hourly check names the week.
		const none = await weekProcess(company).hourly(Date.now());
		expect(none.start).toMatchObject({ status: "waiting", reason: expect.stringMatching(/no fallback start/) });
		expect(none.report.join(" ")).toMatch(/no time of the builder's is on record/);
		await asOwner((client) => client.query("update company_settings set utc_offset_minutes = 300 where company = $1", [company]));
		const at = fallbackAt(WEEK, 300) ?? 0;
		expect((await weekProcess(company).hourly(at - 60_000)).start).toMatchObject({
			status: "waiting",
			reason: expect.stringMatching(/starts by itself at 2026-12-21T01:00:00.000Z/),
		});
		expect(await processRow(company)).toMatchObject({ run: 0, state: "waiting" });
		script([{ call: "check_week" }, { say: "Checked. The questions wait for the builder." }]);
		expect((await weekProcess(company).hourly(at + 60_000)).start).toEqual({ status: "started", process: processIdOf(company) });
		await until(async () => (await workerOutcomes(company)).length === 1, "the first check");
		expect(await processRow(company)).toMatchObject({ run: 1, state: "started", sent_everything: false });
	});

	it(
		"two starts at once make one process",
		async () => {
			const company = await readyCompany();
			const model = script([{ call: "check_week" }, { say: "Checked. The questions wait for the builder." }]);
			await using checks = await introspectWorkflow(weekChecks());
			const answers = await Promise.all([
				weekProcess(company).sentEverything(PRINCIPALS.builder, "op-sent-a"),
				weekProcess(company).sentEverything(PRINCIPALS.builder, "op-sent-b"),
				weekProcess(company).hourly(Date.now()),
			]);
			const starts = answers.map((answer) => ("start" in answer ? answer.start.status : undefined));
			expect(starts.filter((status) => status === "started").length).toBeLessThanOrEqual(1);
			await until(async () => (await workerOutcomes(company)).length === 1, "the first check");
			expect(await checks.get()).toHaveLength(1);
			expect(await processRow(company)).toMatchObject({ run: 1, id: processIdOf(company), state: "started" });
			expect(await assignments(company)).toHaveLength(1);
			expect(model.calls()).toBe(2);
		},
		LONG,
	);

	it(
		"a rejection is recorded, the conversation told, and nothing goes back",
		async () => {
			const company = await readyCompany();
			const { check, approval } = await askedReviewer(company);
			await using _check = check;
			const reason = "The cement line needs its receipt.";
			expect((await review(tokenOf(approval.link), "reject", reason)).status).toBe(200);
			await check.waitForStatus("complete");
			expect(await check.getOutput()).toMatchObject({ state: "rejected" });
			expect(await processRow(company)).toMatchObject({ run: 1, state: "rejected" });
			expect(await approvalRows(company)).toEqual([expect.objectContaining({ id: approval.id, status: "rejected", reason, decided_by: PRINCIPALS.reviewer })]);
			expect(await sendBackDecisions(company)).toEqual([]);
			expect(await weekProcess(company).told()).toEqual([expect.objectContaining({ process: processIdOf(company), state: "rejected" })]);
		},
		LONG,
	);

	it(
		"a week that changed after our reviewer was asked doesn't go back, even approved",
		async () => {
			const company = await readyCompany();
			const { check, approval } = await askedReviewer(company);
			await using _check = check;
			// A paper comes in after the approval was asked for: the week isn't the one our reviewer saw.
			expect(await weekProcess(company).addPaper(PRINCIPALS.builder, paperBytes("png", "late"), "late.png", "op-late")).toMatchObject({ status: "added" });
			expect((await review(tokenOf(approval.link), "approve")).status).toBe(200);
			await check.waitForStatus("complete");
			expect(await check.getOutput()).toMatchObject({ state: "changed" });
			expect(await processRow(company)).toMatchObject({ state: "changed" });
			expect(await sendBackDecisions(company)).toEqual([]);
			expect(await questions(company)).toContainEqual(expect.objectContaining({ about: expect.objectContaining({ kind: "week" }), status: "open" }));
		},
		LONG,
	);

	it("the hourly check reports what doesn't match, and fixes nothing", async () => {
		const stuck = await readyCompany();
		const lost = await readyCompany();
		// A start recorded 20 minutes ago whose Workflow was never made, and one recorded as started
		// whose Workflow is gone: written by hand, as no code path leaves them so.
		for (const [company, state] of [
			[stuck, "starting"],
			[lost, "started"],
		] as const) {
			await asOwner((client) =>
				client.query("update processes set run = 1, id = $2, state = $3, state_at = now() - interval '20 minutes' where company = $1", [company, processIdOf(company), state]),
			);
		}
		const stuckCheck = await weekProcess(stuck).hourly(Date.now());
		expect(stuckCheck.start).toMatchObject({ status: "already", process: processIdOf(stuck), state: "starting" });
		expect(stuckCheck.report.join(" ")).toMatch(/has been starting since/);
		const lostCheck = await weekProcess(lost).hourly(Date.now());
		expect(lostCheck.report.join(" ")).toMatch(/recorded as started, but its Workflow is missing/);
		// Nothing was made or changed.
		for (const company of [stuck, lost]) {
			await expect(exports.WeekCheck.get(processIdOf(company))).rejects.toThrow(/not_found/);
			expect(await assignments(company)).toEqual([]);
		}
		expect(await processRow(stuck)).toMatchObject({ run: 1, state: "starting" });
		expect(await processRow(lost)).toMatchObject({ run: 1, state: "started" });
	});

	it(
		"on native-neon, a full week through the process goes back once, and leaves a row in every table behind walls that hold",
		async () => {
			const company = await seedCompany({ adapter: "native-neon" });
			await setRelease(company, PROCESS_RELEASE);
			const worker = weekProcess(company);
			expect(await worker.importWeek(PRINCIPALS.builder, weekCsv, WEEK_FILE, "op-import")).toMatchObject({ status: "imported", week: WEEK });
			expect(await worker.addPaper(PRINCIPALS.builder, paperBytes("png", "cement"), "cement.png", "op-paper")).toMatchObject({ status: "added", paper: "P01" });
			readings(readerAnswer());
			const model = script([
				{ call: "read_papers" },
				{ call: "check_week" },
				{ say: "Read and checked. The questions wait for the builder." },
				{ call: "check_week" },
				{ say: "Checked again. The questions still open go to our reviewer." },
			]);
			await using check = await introspectWorkflowInstance(weekChecks(), processIdOf(company));
			await check.modify(async (m) => {
				await m.forceEventTimeout({ name: "wait for the builder's answers" });
			});
			await worker.sentEverything(PRINCIPALS.builder, "op-sent");
			const approval = await waitingApproval(worker);
			expect((await review(tokenOf(approval.link), "approve")).status).toBe(200);
			await check.waitForStatus("complete");
			expect(await check.getOutput()).toMatchObject({ state: "sent-back" });
			expect(await sendBackDecisions(company)).toEqual([expect.objectContaining({ outcome: "ALLOW", principal: PRINCIPALS.worker })]);
			expect(await processRow(company)).toMatchObject({ run: 1, state: "sent-back" });
			expect(await worker.told()).toEqual([expect.objectContaining({ process: processIdOf(company), state: "sent-back" })]);
			// Once: the hourly check afterwards finds it ended, and starts nothing.
			expect((await worker.hourly(Date.now())).start).toMatchObject({ status: "already", state: "sent-back" });
			expect(await sendBackDecisions(company)).toHaveLength(1);
			expect(model.calls()).toBe(5);
			await expectTenantWalls(company);
		},
		LONG,
	);
});
