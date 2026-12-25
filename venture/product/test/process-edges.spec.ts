// The edges of the week's process that two code reviews found on 25 December 2026, after the build
// (step 19), each a rule of my spec the code broke then, and the cases the end-of-step review found
// with no test of their own (the last groups, from its three rounds). My co-founder's draft, written
// with the fixes while I was away, mine to read and keep. The tests that hold the process at a point
// ("process:awaiting", "process:asked", "process:sheet", "process:sheet-put", "process:send",
// "process:sent", "process:export-in") need those points, and the ones that fail a try there need
// `fail()`, which came with the fixes. A step tried again waits its retry delay (10 seconds), so those tests are slower.
//
// Recorded model answers and made-up companies only, kept by the `fake` adapter: no key, no network.
// Two weeks never run their models at the same time in one test: the recorded answers are one list.
import { introspectWorkflowInstance } from "cloudflare:test";
import { env, exports } from "cloudflare:workers";
import { afterEach, describe, expect, it } from "vitest";
import { ledgerRecords } from "../src/ledger/records";
import { processRecords } from "../src/process/records";
import { sheetObjectKey } from "../src/sheet/week-sheet";
import { asOwner, approvals as approvalRows, PRINCIPALS, seedCompany, setRelease, workerOutcomes } from "./helpers/db";
import { loadFake } from "./helpers/fake";
import {
	coordinator,
	deliver,
	eventsSeen,
	FEED,
	feedKey,
	feedRequest,
	keptQueue,
	outboxRows,
	postEvent,
	PROCESS_RELEASE,
	processIdOf,
	processRow,
	seedFeed,
	signatureOf,
	weekChecks,
	weekProcess,
} from "./helpers/process";
import { until } from "./helpers/wait";
import { MONEY_IN, MONEY_OUT, paperBytes, WEEK, WEEK_52, WEEK_52_FILE, WEEK_FILE, weekCsv, weekCsv52 } from "./helpers/week";
import { DAY, LONG, review, script, sendBackDecisions, tokenOf, waitingApproval } from "./helpers/worker";

const loadHolds = async () => (await import("../src/testing/holds")).testHolds;

afterEach(async () => {
	(await loadFake().catch(() => undefined))?.reset();
	(await loadHolds().catch(() => undefined))?.reset();
	await coordinator()
		.resume(PRINCIPALS.founder)
		.catch(() => undefined);
});

async function readyCompany(): Promise<string> {
	const company = await seedCompany();
	await setRelease(company, PROCESS_RELEASE);
	expect(await weekProcess(company).importWeek(PRINCIPALS.builder, weekCsv, WEEK_FILE, "op-import")).toMatchObject({ status: "imported", week: WEEK });
	return company;
}

const caseFileOf = (company: string, week: string = WEEK) => processRecords(env, company).caseFile(week);

const sheetOf = (company: string) => env.PAPERS.head(sheetObjectKey(company, WEEK, processIdOf(company)));

async function questionsAbout(company: string, reason: string): Promise<number> {
	return asOwner(async (client) => {
		const result = await client.query("select count(*)::int as n from questions where company = $1 and week = $2 and about ->> 'reason' = $3", [company, WEEK, reason]);
		return Number(result.rows[0]?.n ?? 0);
	});
}

const CHECKED_TWICE = [
	{ call: "check_week" },
	{ say: "Checked. The questions wait for the builder." },
	{ call: "check_week" },
	{ say: "Checked again. The questions still open go to our reviewer." },
];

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

async function builderQuestionIds(company: string): Promise<string[]> {
	return asOwner(async (client) => {
		const result = await client.query(
			"select id from questions where company = $1 and week = $2 and status = 'open' and about ->> 'kind' <> 'week' order by asked_at, id",
			[company, WEEK],
		);
		return result.rows.map((row) => row.id as string);
	});
}

describe("the case file keeps each week's records, and nothing of the builder's (spec.md, section 11.9)", () => {
	it("each week's case file has its own record IDs: the same ID in another week is kept there too", async () => {
		const company = await readyCompany();
		const records = processRecords(env, company);
		for (const week of [WEEK, WEEK_52]) {
			// Paper IDs start again at P01 every week, so a reading's ID is the same in both.
			await records.addCaseRecord(week, { id: "reading-made:P01", what: "reading_made", body: { paper: "P01" }, occurredAt: Date.now(), by: PRINCIPALS.worker });
			expect(await weekProcess(company, week).message(PRINCIPALS.builder, "A made-up message about the week.", "op-message")).toEqual({
				status: "recorded",
				record: "message:op-message",
			});
		}
		for (const week of [WEEK, WEEK_52]) {
			const file = await caseFileOf(company, week);
			expect(file.filter((record) => record.id === "reading-made:P01")).toHaveLength(1);
			expect(file.filter((record) => record.id === "message:op-message")).toHaveLength(1);
		}
	});

	it("a matter's only unique key is its own ID, so two first records of a week at once never collide on another", async () => {
		const unique = await asOwner(async (client) => {
			const result = await client.query("select indexname from pg_indexes where tablename = 'matters' and indexdef like 'CREATE UNIQUE INDEX%' order by indexname");
			return result.rows.map((row) => row.indexname as string);
		});
		expect(unique).toEqual(["matters_pkey"]);
	});

	it("an export the import already recorded is never recorded again as found", async () => {
		const company = await readyCompany();
		// As if the start's look found no record, and the import's own record committed just after it.
		await processRecords(env, company).exportIn(WEEK, {
			at: Date.now(),
			body: { lines: 7, currency: "PKR" },
			foundByDoor: { importFingerprint: `sha256:${"0".repeat(64)}` },
		});
		const exports = (await caseFileOf(company)).filter((record) => record.what === "export_imported");
		expect(exports).toHaveLength(1);
		expect(exports[0]?.id).not.toBe("export-found:door");
	});

	it("a review sent again answers what was recorded the first time, even after a later review of the field", async () => {
		const company = await readyCompany();
		const records = processRecords(env, company);
		const accept = (key: string) =>
			records.recordReview(WEEK, { line: "L01", field: "what_for", at: Date.now(), by: PRINCIPALS.reviewer, key, action: "accept", filled: "a".repeat(64) });
		const first = await accept("key-a");
		expect(first).toEqual({ status: "recorded", record: "review:key-a", supersedes: null });
		expect(await accept("key-b")).toEqual({ status: "recorded", record: "review:key-b", supersedes: "review:key-a" });
		// The page sends the first review again, after its answer was lost.
		expect(await accept("key-a")).toEqual(first);
	});

	it("a paper's record names the paper by its ID, never by the builder's file name", async () => {
		const company = await readyCompany();
		const fileName = "cement 1128000 site 3.png";
		expect(await weekProcess(company).addPaper(PRINCIPALS.builder, paperBytes("png", "cement"), fileName, "op-paper")).toMatchObject({ status: "added", paper: "P01" });
		const file = await caseFileOf(company);
		expect(file.find((record) => record.what === "paper_added")).toMatchObject({ body: { paper: "P01" }, evidence: [{ doorOperation: "add_paper", operationId: "op-paper" }] });
		expect(JSON.stringify(file)).not.toContain("1128000");
	});

	it(
		"an export found through the door, with no record of its import, is recorded as found, by Ledger Desk, in each week",
		async () => {
			const company = await readyCompany();
			expect(await weekProcess(company, WEEK_52).importWeek(PRINCIPALS.builder, weekCsv52, WEEK_52_FILE, "op-import-52")).toMatchObject({ status: "imported" });
			// As if recording each import had failed after the door committed it.
			await asOwner(async (client) => {
				await client.query("delete from case_records where company = $1 and what = 'export_imported'", [company]);
				await client.query("update processes set export_in_at = null where company = $1", [company]);
			});
			for (const week of [WEEK, WEEK_52]) {
				// The builder hasn't said they've sent everything and has no fallback, so nothing starts.
				expect((await weekProcess(company, week).hourly(Date.now())).start).toMatchObject({ status: "waiting" });
				const found = (await caseFileOf(company, week)).filter((record) => record.what === "export_imported");
				expect(found).toEqual([
					expect.objectContaining({
						id: "export-found:door",
						by: "ledger-desk",
						body: { lines: 7, currency: "PKR", found: "through the door, after the import" },
						evidence: [{ doorOperation: "show_week", week, importFingerprint: expect.stringMatching(/^sha256:[0-9a-f]{64}$/) }],
					}),
				]);
				expect(JSON.stringify(found)).not.toContain(MONEY_OUT);
			}
		},
		LONG,
	);

	it(
		"how a process ended is kept without the words told to the conversation, which can hold the export's totals",
		async () => {
			const company = await readyCompany();
			// A bank line's amount changed after the import (spec.md, section 8.1, case 15).
			(await loadFake()).tamper(company, WEEK, "L04", { amount: "86000.00" });
			script([{ say: "Checked the week." }]);
			await using check = await introspectWorkflowInstance(weekChecks(), processIdOf(company));
			await weekProcess(company).sentEverything(PRINCIPALS.builder, "op-sent");
			await check.waitForStatus("complete");
			expect(await check.getOutput()).toMatchObject({ state: "blocked", words: expect.stringContaining("K3") });
			const file = await caseFileOf(company);
			expect(file.find((record) => record.what === "process_ended")?.body).toEqual({
				process: processIdOf(company),
				state: "blocked",
				question: "a hard check failed",
				checks: expect.arrayContaining(["K3"]),
			});
			const text = JSON.stringify(file);
			for (const figure of [MONEY_OUT, MONEY_IN, "86000.00", "345040.00"]) expect(text, figure).not.toContain(figure);
		},
		LONG,
	);

	it(
		"a review that never comes ends with the question it leaves named, and asked once",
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
			expect((await caseFileOf(company)).find((record) => record.what === "process_ended")?.body).toEqual({
				process: processIdOf(company),
				state: "review-expired",
				question: "not approved in 24 hours",
			});
			expect(await questionsAbout(company, "not approved in 24 hours")).toBe(1);
		},
		LONG,
	);

	it(
		"our reviewer's decision is recorded at the click's own time, not when the process read it",
		async () => {
			const company = await readyCompany();
			const { check, approval } = await askedReviewer(company);
			await using _check = check;
			expect((await review(tokenOf(approval.link), "reject", "A made-up rejection.")).status).toBe(200);
			await check.waitForStatus("complete");
			const decidedAt = await asOwner(async (client) => {
				const result = await client.query("select round(extract(epoch from decided_at) * 1000)::bigint::text as ms from approvals where company = $1 and id = $2", [company, approval.id]);
				return Number(result.rows[0]?.ms);
			});
			expect((await caseFileOf(company)).find((record) => record.what === "review_decided")?.occurredAt).toBe(decidedAt);
		},
		LONG,
	);
});

describe("after our reviewer approves, nothing goes back for a week that changed, and the stop switch never misreports (spec.md, sections 11.4, 11.8 and 12.3)", () => {
	it(
		"a paper added after the approval was checked gets the week no spreadsheet, and the process ends changed",
		async () => {
			const company = await readyCompany();
			const atSheet = (await loadHolds()).arm("process:sheet");
			const { check, approval } = await askedReviewer(company);
			await using _check = check;
			expect((await review(tokenOf(approval.link), "approve")).status).toBe(200);
			await until(() => atSheet.reached(), "the spreadsheet's step");
			expect(await weekProcess(company).addPaper(PRINCIPALS.builder, paperBytes("png", "late"), "late.png", "op-late")).toMatchObject({ status: "added" });
			atSheet.release();
			await check.waitForStatus("complete");

			expect(await check.getOutput()).toMatchObject({ state: "changed" });
			const file = await caseFileOf(company);
			expect(file.map((record) => record.what)).not.toContain("sheet_written");
			expect(await env.PAPERS.get(sheetObjectKey(company, WEEK, processIdOf(company)))).toBeNull();
			expect(await sendBackDecisions(company)).toEqual([]);
			expect(file.find((record) => record.what === "process_ended")?.body).toEqual({
				process: processIdOf(company),
				state: "changed",
				question: "changed after our reviewer approved it",
			});
		},
		LONG,
	);

	it(
		"a week that changes between its spreadsheet and the send-back is refused by the door, and the process ends changed, not failed",
		async () => {
			const company = await readyCompany();
			const atSend = (await loadHolds()).arm("process:send");
			const { check, approval } = await askedReviewer(company);
			await using _check = check;
			expect((await review(tokenOf(approval.link), "approve")).status).toBe(200);
			await until(() => atSend.reached(), "the send-back's step");
			expect(await weekProcess(company).addPaper(PRINCIPALS.builder, paperBytes("png", "later"), "later.png", "op-later")).toMatchObject({ status: "added" });
			atSend.release();
			await check.waitForStatus("complete");

			expect(await check.getOutput()).toMatchObject({ state: "changed" });
			// The door's own record of its decision: refused, as the week no longer matches the approval.
			expect(await sendBackDecisions(company)).toEqual([expect.objectContaining({ outcome: "DENY", code: "APPROVAL_MISMATCH" })]);
			const file = await caseFileOf(company);
			expect(file.map((record) => record.what)).not.toContain("sent_back");
			expect(file.find((record) => record.what === "process_ended")?.body).toEqual({
				process: processIdOf(company),
				state: "changed",
				question: "changed after our reviewer approved it",
				door: { decision: expect.any(String), outcome: "DENIED", code: "APPROVAL_MISMATCH" },
			});
		},
		LONG,
	);

	it(
		"the stop switch is read in a step of its own before the send-back, so a send-back tried again after the week went back is never reported as stopped",
		async () => {
			const company = await readyCompany();
			const sent = (await loadHolds()).arm("process:sent");
			const { check, approval } = await askedReviewer(company);
			await using _check = check;
			expect((await review(tokenOf(approval.link), "approve")).status).toBe(200);
			await until(() => sent.reached(), "the door's answer: the week went back");
			// The switch is turned on, then the try fails before it records the send-back, as a crash
			// would. The step is tried again with the switch on, reads no switch, and finishes.
			expect(await coordinator().stop(PRINCIPALS.founder, "a test: the switch turned on after the week went back")).toMatchObject({ stopped: true });
			sent.fail();
			await check.waitForStatus("complete");

			expect(await check.getOutput()).toMatchObject({ state: "sent-back" });
			expect(await check.waitForStepResult({ name: "check the stop switch before sending the week back" })).toBe(false);
			const file = await caseFileOf(company);
			expect(file.filter((record) => record.what === "sent_back")).toHaveLength(1);
			expect(file.find((record) => record.what === "process_ended")?.body).toMatchObject({ state: "sent-back" });
			// The second try got the door's recorded answer: one decision, the week sent back once.
			expect(await sendBackDecisions(company)).toEqual([expect.objectContaining({ outcome: "ALLOW" })]);
			expect(await questionsAbout(company, "stopped by the stop switch")).toBe(0);
		},
		LONG * 2,
	);

	it(
		"a spreadsheet step tried again after the week changed leaves no file from the try before",
		async () => {
			const company = await readyCompany();
			const put = (await loadHolds()).arm("process:sheet-put");
			const { check, approval } = await askedReviewer(company);
			await using _check = check;
			expect((await review(tokenOf(approval.link), "approve")).status).toBe(200);
			await until(() => put.reached(), "the spreadsheet's file put, and not yet named in the case file");
			expect(await sheetOf(company)).not.toBeNull();
			expect(await weekProcess(company).addPaper(PRINCIPALS.builder, paperBytes("png", "late"), "late.png", "op-late")).toMatchObject({ status: "added" });
			// The try fails before it names its file, as a crash would; the one after it finds the week changed.
			put.fail();
			await check.waitForStatus("complete");

			expect(await check.getOutput()).toMatchObject({ state: "changed" });
			expect(await sheetOf(company)).toBeNull();
			expect((await caseFileOf(company)).map((record) => record.what)).not.toContain("sheet_written");
			expect(await sendBackDecisions(company)).toEqual([]);
		},
		LONG * 2,
	);

	it(
		"an ask tried again after its approval was recorded keeps that approval, even when a check fails by then",
		async () => {
			const company = await readyCompany();
			const asked = (await loadHolds()).arm("process:asked");
			script(CHECKED_TWICE);
			await using check = await introspectWorkflowInstance(weekChecks(), processIdOf(company));
			await check.modify(async (m) => {
				await m.forceEventTimeout({ name: "wait for the builder's answers" });
			});
			await weekProcess(company).sentEverything(PRINCIPALS.builder, "op-sent");
			await until(() => asked.reached(), "the approval recorded", LONG);
			// A bank line's amount changes (K3 fails now), then the try fails, as a crash would. The try
			// after it keeps the approval it finds, so our reviewer's link still means something.
			(await loadFake()).tamper(company, WEEK, "L04", { amount: "86000.00" });
			asked.fail();
			expect(await check.waitForStepResult({ name: "ask our reviewer" })).toMatchObject({ kind: "asked", approval: `approval-${processIdOf(company)}` });
			const approval = await waitingApproval(weekProcess(company));
			expect((await review(tokenOf(approval.link), "reject", "A made-up rejection.")).status).toBe(200);
			await check.waitForStatus("complete");

			expect(await check.getOutput()).toMatchObject({ state: "rejected" });
			const requested = (await caseFileOf(company)).filter((record) => record.what === "approval_requested");
			expect(requested).toHaveLength(1);
			// Asked when the approval was recorded: its 24 hours run from then.
			expect(requested[0]?.occurredAt).toBe(approval.expiresAt - DAY);
		},
		LONG * 2,
	);
});

describe("the builder's answers wake the process only once it waits for them (spec.md, sections 11.3 and 12.1)", () => {
	it(
		"answers given before the process waits wake nothing, and a process whose questions are all answered by then doesn't wait",
		async () => {
			const company = await readyCompany();
			const awaiting = (await loadHolds()).arm("process:awaiting");
			script(CHECKED_TWICE);
			await using check = await introspectWorkflowInstance(weekChecks(), processIdOf(company));
			await weekProcess(company).sentEverything(PRINCIPALS.builder, "op-sent");
			await until(() => awaiting.reached(), "the process about to wait for the builder's answers", LONG);
			const open = await builderQuestionIds(company);
			expect(open.length).toBeGreaterThan(0);
			for (const [index, question] of open.entries()) {
				expect(await weekProcess(company).answer(PRINCIPALS.builder, { question, words: `Made-up answer ${index + 1}` }, `op-answer-${index + 1}`)).toMatchObject({
					status: "recorded",
					open: open.length - index - 1,
					wakes: false,
				});
			}
			expect((await outboxRows(company)).filter((row) => row.kind === "answers-done")).toEqual([]);
			awaiting.release();

			// No question is left unanswered, so it doesn't wait two days: it checks again and asks our
			// reviewer, with no wait's timeout forced.
			const approval = await waitingApproval(weekProcess(company));
			expect(await check.waitForStepResult({ name: "start waiting for the builder's answers" })).toBe(0);
			expect((await outboxRows(company)).filter((row) => row.kind === "answers-done")).toEqual([]);
			expect((await review(tokenOf(approval.link), "reject", "A made-up rejection.")).status).toBe(200);
			await check.waitForStatus("complete");
			expect(await check.getOutput()).toMatchObject({ state: "rejected" });
		},
		LONG * 2,
	);
});

describe("the review page says only what is so (spec.md, sections 5 and 11.6)", () => {
	it("a process's approval whose worker can't be told now is still recorded, and the page says the hourly check tells the process", async () => {
		const company = await readyCompany();
		// An approval a week's process asked for, whose Workflow can't be reached: none was ever made.
		const id = `approval-${processIdOf(company)}`;
		await ledgerRecords(env, company).recordApproval({
			id,
			week: WEEK,
			reviewer: PRINCIPALS.reviewer,
			fingerprint: "0".repeat(64),
			expiresAt: Date.now() + DAY,
			release: PROCESS_RELEASE,
			process: processIdOf(company),
		});
		const [link] = await weekProcess(company).approvals();
		const answer = await review(tokenOf(link?.link ?? ""), "approve");
		expect(answer.status).toBe(200);
		expect(await answer.text()).toMatch(/hourly check tells it/);
		// The click's event waits in the outbox, unsent, for the hourly check.
		expect(await outboxRows(company)).toContainEqual(expect.objectContaining({ id: `review:${id}`, kind: "week-review", sent: false }));
	});
});

describe("the stop switch and the day's budget reach every step with consequences (spec.md, sections 11.2, 11.4 and 11.8)", () => {
	it(
		"an approval claimed after the stop switch is turned on sends nothing back, and the process ends stopped",
		async () => {
			const company = await readyCompany();
			const { check, approval } = await askedReviewer(company);
			await using _check = check;
			// The switch is turned on while the approval waits; then our reviewer approves.
			expect(await coordinator().stop(PRINCIPALS.founder, "a test: the switch turned on while our reviewer looks")).toMatchObject({ stopped: true });
			expect((await review(tokenOf(approval.link), "approve")).status).toBe(200);
			await check.waitForStatus("complete");

			expect(await check.getOutput()).toMatchObject({ state: "stopped" });
			// The fifth check of the approval caught it: nothing after it ran.
			expect(await check.waitForStepResult({ name: "check the approval" })).toMatchObject({ kind: "end", state: "stopped" });
			const kinds = (await caseFileOf(company)).map((record) => record.what);
			for (const kind of ["decision_send_back", "sheet_written", "sent_back"]) expect(kinds).not.toContain(kind);
			expect(await sheetOf(company)).toBeNull();
			expect(await sendBackDecisions(company)).toEqual([]);
			expect(await questionsAbout(company, "stopped by the stop switch")).toBe(1);
		},
		LONG,
	);

	it(
		"a model step that can't reserve from the day's budget waits for the next day three times, then the process ends over-budget, with no model run",
		async () => {
			const company = await readyCompany();
			const fills: { holder: string; day: string }[] = [];
			try {
				// Other runs hold the day's budget: one more reservation of US$0.15 doesn't fit.
				for (let at = 0; at < 20; at++) {
					const holder = `a-test-fill-${crypto.randomUUID()}`;
					const reserved = await coordinator().reserve(holder, 0.15, Date.now());
					if (!reserved.ok) break;
					fills.push({ holder, day: reserved.day });
				}
				const model = script([]);
				await using check = await introspectWorkflowInstance(weekChecks(), processIdOf(company));
				// Each wait for the next UTC day ends at once.
				await check.modify(async (m) => {
					await m.disableSleeps();
				});
				await weekProcess(company).sentEverything(PRINCIPALS.builder, "op-sent");
				await check.waitForStatus("complete");

				const output = (await check.getOutput()) as { state: string; words: string };
				expect(output.state).toBe("over-budget");
				expect(output.words).toContain("so the week's check didn't run, and nothing went to our reviewer");
				expect(await check.waitForStepResult({ name: "check the week" })).toMatchObject({ kind: "over-budget" });
				for (const wait of [1, 2, 3]) {
					expect(await check.waitForStepResult({ name: `check the week, after waiting for the budget (${wait})` })).toMatchObject({ kind: "over-budget" });
				}
				// No fourth wait: the instance has ended, so a fourth step would already have its result.
				const fourth = await Promise.race([
					check.waitForStepResult({ name: "check the week, after waiting for the budget (4)" }).then(
						() => "a fourth wait",
						() => "a fourth wait",
					),
					new Promise((resolve) => setTimeout(() => resolve("none"), 1_000)),
				]);
				expect(fourth).toBe("none");
				expect(model.calls()).toBe(0);
				expect(await workerOutcomes(company)).toEqual([]);
				expect(await approvalRows(company)).toEqual([]);
				expect(await questionsAbout(company, "model budget ran out")).toBe(1);
				expect((await caseFileOf(company)).find((record) => record.what === "process_ended")?.body).toEqual({
					process: processIdOf(company),
					state: "over-budget",
					question: "model budget ran out",
				});
			} finally {
				for (const fill of fills) await coordinator().settle(fill.holder, fill.day, 0);
			}
		},
		LONG,
	);

	it(
		"when only the second check can't reserve, the process ends over-budget saying the first one ran, and nothing goes to our reviewer",
		async () => {
			const company = await readyCompany();
			const fills: { holder: string; day: string }[] = [];
			const atAwaiting = (await loadHolds()).arm("process:awaiting");
			try {
				script(CHECKED_TWICE);
				await using check = await introspectWorkflowInstance(weekChecks(), processIdOf(company));
				await check.modify(async (m) => {
					await m.disableSleeps();
					await m.forceEventTimeout({ name: "wait for the builder's answers" });
				});
				await weekProcess(company).sentEverything(PRINCIPALS.builder, "op-sent");
				// The first check ran. While the process starts to wait for the builder's answers, other
				// runs take the rest of the day's budget.
				await until(async () => atAwaiting.reached(), "the process starting to wait for the builder's answers");
				for (let at = 0; at < 20; at++) {
					const holder = `a-test-fill-${crypto.randomUUID()}`;
					const reserved = await coordinator().reserve(holder, 0.15, Date.now());
					if (!reserved.ok) break;
					fills.push({ holder, day: reserved.day });
				}
				atAwaiting.release();
				await check.waitForStatus("complete");

				const output = (await check.getOutput()) as { state: string; words: string };
				expect(output.state).toBe("over-budget");
				expect(output.words).toContain("the week's second check (the first one ran) didn't run, and nothing went to our reviewer");
				expect(await check.waitForStepResult({ name: "check the week" })).toMatchObject({ kind: "checked" });
				expect(await check.waitForStepResult({ name: "check the week again, after waiting for the budget (3)" })).toMatchObject({ kind: "over-budget" });
				expect(await workerOutcomes(company)).toHaveLength(1);
				expect(await approvalRows(company)).toEqual([]);
				expect(await questionsAbout(company, "model budget ran out")).toBe(1);
			} finally {
				atAwaiting.release();
				for (const fill of fills) await coordinator().settle(fill.holder, fill.day, 0);
			}
		},
		LONG,
	);

	it("a wait for the next day's budget ends at the start of the next UTC day, across a month's and a year's end", async () => {
		const { nextUtcDay } = await import("../src/process/week-check");
		expect(nextUtcDay("2026-12-21")).toBe(Date.UTC(2026, 11, 22));
		expect(nextUtcDay("2026-02-28")).toBe(Date.UTC(2026, 2, 1));
		expect(nextUtcDay("2028-02-28")).toBe(Date.UTC(2028, 1, 29));
		expect(nextUtcDay("2026-12-31")).toBe(Date.UTC(2027, 0, 1));
	});

	it("a week whose release offers the model request_approval or send_back_week never starts a process", async () => {
		// Left on week-worker.v1, step 18's release, as every company starts.
		const company = await seedCompany();
		expect(await weekProcess(company).importWeek(PRINCIPALS.builder, weekCsv, WEEK_FILE, "op-import")).toMatchObject({ status: "imported", week: WEEK });
		expect(await weekProcess(company).sentEverything(PRINCIPALS.builder, "op-sent")).toEqual({
			status: "recorded",
			start: { status: "waiting", reason: expect.stringMatching(/offers the model .*send_back_week/) },
		});
		expect((await weekProcess(company).hourly(Date.now())).start).toMatchObject({ status: "waiting", reason: expect.stringMatching(/offers the model/) });
		expect(await processRow(company)).toMatchObject({ run: 0, id: null, state: "waiting" });
		expect(await workerOutcomes(company)).toEqual([]);
	});
});

describe("the hourly check and the outbox act only on what matches (spec.md, sections 11.6 and 11.7)", () => {
	// A week whose process waits for the builder's answers, after its first check. Its second check is
	// scripted too, so a process woken by mistake would run it at once. (Locally, a Workflow that waits
	// for an event reports "running": only Cloudflare reports "waiting".)
	async function waitingForAnswers(company: string) {
		script(CHECKED_TWICE);
		const check = await introspectWorkflowInstance(weekChecks(), processIdOf(company));
		await weekProcess(company).sentEverything(PRINCIPALS.builder, "op-sent");
		await check.waitForStepResult({ name: "start waiting for the builder's answers" });
		const instance = await exports.WeekCheck.get(processIdOf(company));
		return { check, instance };
	}

	const aWhile = () => new Promise((resolve) => setTimeout(resolve, 2_000));

	it(
		"an outbox event that names another company's process wakes nothing: it is refused, stays unsent, and the hourly check reports it",
		async () => {
			const waiting = await readyCompany();
			const { check, instance } = await waitingForAnswers(waiting);
			await using _check = check;

			// Another company's outbox names that process, as a row written by hand, or a bug, would.
			const other = await seedCompany();
			await asOwner((client) =>
				client.query("insert into outbox (company, id, kind, week, payload) values ($1, 'answers-done:forged', 'answers-done', $2, $3::jsonb)", [
					other,
					WEEK,
					JSON.stringify({ process: processIdOf(waiting) }),
				]),
			);
			const { report } = await weekProcess(other).hourly(Date.now());
			expect(report.join(" ")).toMatch(/answers-done:forged doesn't name this week's process/);
			expect(await outboxRows(other)).toEqual([expect.objectContaining({ id: "answers-done:forged", sent: false })]);
			// The waiting process wasn't woken: its second check never ran.
			await aWhile();
			expect((await instance.status()).status).toBe("running");
			expect(await workerOutcomes(waiting)).toHaveLength(1);
		},
		LONG,
	);

	it(
		"a refused row holds back nothing after it: our reviewer's click, recorded later, still wakes the process, and the week goes back",
		async () => {
			const company = await readyCompany();
			const { check, approval } = await askedReviewer(company);
			await using _check = check;
			// A row in this week's own outbox that names a process that isn't this week's, older than the click.
			await asOwner((client) =>
				client.query("insert into outbox (company, id, kind, week, payload) values ($1, 'answers-done:forged', 'answers-done', $2, $3::jsonb)", [
					company,
					WEEK,
					JSON.stringify({ process: `company_someone-else_check_${WEEK}_r1` }),
				]),
			);
			expect((await review(tokenOf(approval.link), "approve")).status).toBe(200);
			await check.waitForStatus("complete");
			expect(await check.getOutput()).toMatchObject({ state: "sent-back" });
			// The refused row stays unsent, and the hourly check reports it.
			expect(await outboxRows(company)).toContainEqual(expect.objectContaining({ id: "answers-done:forged", sent: false }));
			expect(await outboxRows(company)).toContainEqual(expect.objectContaining({ id: `review:${approval.id}`, sent: true }));
			expect((await weekProcess(company).hourly(Date.now())).report.join(" ")).toMatch(/answers-done:forged doesn't name this week's process/);
		},
		LONG,
	);

	it(
		"a process record whose ID was changed by hand to another company's process wakes nothing: the row is refused",
		async () => {
			const waiting = await readyCompany();
			const { check, instance } = await waitingForAnswers(waiting);
			await using _check = check;

			// Another company's week, whose record names the waiting company's process, as only a write by
			// hand, as the owner, could make it.
			const other = await seedCompany();
			await asOwner(async (client) => {
				await client.query("insert into processes (company, week, run, id, state) values ($1, $2, 1, $3, 'started')", [other, WEEK, processIdOf(waiting)]);
				await client.query("insert into outbox (company, id, kind, week, payload) values ($1, 'answers-done:changed-id', 'answers-done', $2, $3::jsonb)", [
					other,
					WEEK,
					JSON.stringify({ process: processIdOf(waiting) }),
				]);
			});
			const { report } = await weekProcess(other).hourly(Date.now());
			expect(report.join(" ")).toMatch(/answers-done:changed-id doesn't name this week's process/);
			expect(await outboxRows(other)).toEqual([expect.objectContaining({ id: "answers-done:changed-id", sent: false })]);
			await aWhile();
			expect((await instance.status()).status).toBe("running");
			expect(await workerOutcomes(waiting)).toHaveLength(1);
		},
		LONG,
	);

	it(
		"a process-recorded row that names another run of the week makes no second process: it is refused, and the week's own process waits on",
		async () => {
			const company = await readyCompany();
			const { check, instance } = await waitingForAnswers(company);
			await using _check = check;
			// A row in the week's own outbox for run 2, which no code writes: only a person may start a
			// second run, and nothing can yet.
			const second = processIdOf(company, WEEK, 2);
			await asOwner((client) =>
				client.query("insert into outbox (company, id, kind, week, payload) values ($1, $2, 'process-recorded', $3, $4::jsonb)", [
					company,
					`process:${second}`,
					WEEK,
					JSON.stringify({ process: second, run: 2 }),
				]),
			);
			const { report } = await weekProcess(company).hourly(Date.now());
			expect(report.join(" ")).toMatch(new RegExp(`process:${second} doesn't name this week's process`));
			expect(await outboxRows(company)).toContainEqual(expect.objectContaining({ id: `process:${second}`, sent: false }));
			await expect(exports.WeekCheck.get(second)).rejects.toThrow();
			expect(await processRow(company)).toMatchObject({ run: 1, id: processIdOf(company) });
			expect((await instance.status()).status).toBe("running");
		},
		LONG,
	);

	it(
		"the hourly check reports a process that ended while its Workflow still waits, and one recorded as started whose Workflow was terminated, and changes neither",
		async () => {
			const company = await readyCompany();
			const id = processIdOf(company);
			const { check, instance } = await waitingForAnswers(company);
			await using _check = check;

			// The record says the process ended, while its Workflow still waits.
			await asOwner((client) => client.query("update processes set state = 'sent-back' where company = $1 and week = $2", [company, WEEK]));
			expect((await weekProcess(company).hourly(Date.now())).report.join(" ")).toContain(`${id} ended as sent-back, but its Workflow is still running`);
			await aWhile();
			expect((await instance.status()).status).toBe("running");
			expect(await workerOutcomes(company)).toHaveLength(1);
			expect(await processRow(company)).toMatchObject({ state: "sent-back" });
			// Its Workflow hasn't ended, so the week is still visited.
			expect(await coordinator().tracked()).toContainEqual({ company, week: WEEK });

			// The record says started, while its Workflow was terminated.
			await asOwner((client) => client.query("update processes set state = 'started' where company = $1 and week = $2", [company, WEEK]));
			await instance.terminate();
			await until(async () => (await instance.status()).status === "terminated", "the Workflow terminated");
			expect((await weekProcess(company).hourly(Date.now())).report.join(" ")).toContain(`${id} is recorded as started, but its Workflow is terminated`);
			expect(await processRow(company)).toMatchObject({ state: "started" });
		},
		LONG,
	);

	it(
		"the hourly check lets a week go once its process and its Workflow have both ended",
		async () => {
			const company = await readyCompany();
			const { check, approval } = await askedReviewer(company);
			await using _check = check;
			expect((await review(tokenOf(approval.link), "approve")).status).toBe(200);
			await check.waitForStatus("complete");
			expect(await coordinator().tracked()).toContainEqual({ company, week: WEEK });
			expect((await weekProcess(company).hourly(Date.now())).report).toEqual([]);
			expect(await coordinator().tracked()).not.toContainEqual({ company, week: WEEK });
		},
		LONG,
	);

	it(
		"a week whose export couldn't be recorded is still tracked, and the hourly check starts it at its fallback time from the door's records",
		async () => {
			const { fallbackAt } = await import("../src/process/ids");
			const company = await seedCompany();
			await setRelease(company, PROCESS_RELEASE);
			await asOwner((client) => client.query("update company_settings set utc_offset_minutes = 0 where company = $1", [company]));
			const held = (await loadHolds()).arm("process:export-in");
			const imported = weekProcess(company).importWeek(PRINCIPALS.builder, weekCsv, WEEK_FILE, "op-import");
			await until(async () => held.reached(), "the export's record held");
			held.fail();
			expect(await imported).toMatchObject({ status: "imported", week: WEEK });
			// The week's record never heard that its export is in, but the week is tracked all the same.
			expect((await processRow(company))?.export_in ?? false).toBe(false);
			expect(await coordinator().tracked()).toContainEqual({ company, week: WEEK });
			script([{ call: "check_week" }, { say: "Checked. The questions wait for the builder." }]);
			const at = fallbackAt(WEEK, 0) ?? 0;
			expect((await weekProcess(company).hourly(at + 60_000)).start).toEqual({ status: "started", process: processIdOf(company) });
			await until(async () => (await workerOutcomes(company)).length === 1, "the first check");
			expect(await processRow(company)).toMatchObject({ run: 1, export_in: true });
		},
		LONG,
	);
});

describe("the bank feed takes each event once, and no more than it reads (spec.md, section 11.5)", () => {
	async function feedCompany(): Promise<string> {
		const company = await seedCompany();
		await seedFeed(company);
		return company;
	}

	it("an event already dealt with is dropped before the import is asked again", async () => {
		const company = await feedCompany();
		const body = JSON.stringify({ eventId: `evt-${crypto.randomUUID()}`, type: "export.ready", week: WEEK, fileName: WEEK_FILE, csv: weekCsv });
		const kept = keptQueue();
		expect((await postEvent(feedRequest(company, FEED, body, await signatureOf(body, await feedKey(company))), kept.env)).status).toBe(202);
		const [message] = kept.sent;
		await deliver([message]);

		// The second delivery would be caught just after the import, if it got that far.
		const atImport = (await loadHolds()).arm("event:imported");
		let watching = true;
		const importedAgain = (async () => {
			while (watching) {
				if (atImport.reached()) return true;
				await new Promise((resolve) => setTimeout(resolve, 10));
			}
			return false;
		})();
		const delivered = deliver([message], 2).then(() => "delivered" as const);
		const first = await Promise.race([delivered, importedAgain.then((again) => (again ? ("imported again" as const) : ("delivered" as const)))]);
		watching = false;
		atImport.release();
		await delivered;
		expect(first).toBe("delivered");
		expect(await importedAgain).toBe(false);
		expect((await loadFake()).writes(company, "import_week")).toBe(1);
	});

	it("a body sent without its length is read only up to 64 KB, then refused, and nothing is queued", async () => {
		const company = await feedCompany();
		// A body that never ends, sent in pieces, with no length.
		let pulled = 0;
		const piece = new Uint8Array(4096).fill(0x20);
		const endless = new ReadableStream<Uint8Array>({
			pull(controller) {
				pulled += piece.byteLength;
				controller.enqueue(piece);
			},
		});
		const request = new Request(`http://localhost/events/bank-feed/${company}/${FEED}`, { method: "POST", body: endless });
		expect(request.headers.get("content-length")).toBeNull();
		const kept = keptQueue();
		const response = await postEvent(request, kept.env);
		expect(response.status).toBe(413);
		expect(pulled).toBeLessThanOrEqual(64 * 1024 + 4 * piece.byteLength);
		expect(kept.sent).toEqual([]);
		expect(await eventsSeen(company)).toEqual([]);
	});

	// A body that sends a few bytes, then nothing more, and never ends.
	const trickle = () =>
		new ReadableStream<Uint8Array>({
			start(controller) {
				controller.enqueue(new TextEncoder().encode('{"eventId":'));
			},
		});

	it("the body's reader gives up on a body that stops arriving, at its deadline, and reads a whole one within it", async () => {
		const { readAtMost } = await import("../src/process/feed");
		const post = (body: BodyInit) => new Request("http://localhost/events/bank-feed/x/y", { method: "POST", body });
		const started = Date.now();
		expect(await readAtMost(post(trickle()), 64 * 1024, 200)).toEqual({ ok: false, why: "too-slow" });
		expect(Date.now() - started).toBeLessThan(5_000);
		const whole = await readAtMost(post("a whole body"), 64 * 1024, 200);
		expect(whole.ok && new TextDecoder().decode(whole.body)).toBe("a whole body");
		expect(await readAtMost(post("x".repeat(65)), 64, 200)).toEqual({ ok: false, why: "too-large" });
	});

	it(
		"a body that stops arriving is refused after 10 seconds, and nothing is queued",
		async () => {
			const company = await feedCompany();
			const request = new Request(`http://localhost/events/bank-feed/${company}/${FEED}`, { method: "POST", body: trickle() });
			const kept = keptQueue();
			const response = await postEvent(request, kept.env);
			expect(response.status).toBe(408);
			expect(kept.sent).toEqual([]);
			expect(await eventsSeen(company)).toEqual([]);
		},
		LONG,
	);
});
