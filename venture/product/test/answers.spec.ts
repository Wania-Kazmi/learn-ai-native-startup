// The builder's answers (spec.md, section 12.1) and the spreadsheet the week goes back with (12.3).
// My co-founder's draft, written on 24 December 2026 while I was away, before the answers' code:
// mine to read and keep. Made-up companies, the `fake` adapter and recorded model answers only.
import { introspectWorkflowInstance } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { afterEach, describe, expect, it } from "vitest";
import { ledgerRecords } from "../src/ledger/records";
import { processRecords } from "../src/process/records";
import { sha256Hex } from "../src/week/canonical";
import { readBackFailures, sheetObjectKey } from "../src/sheet/week-sheet";
import { readWorkbook } from "../src/sheet/xlsx";
import { asOwner, PRINCIPALS, seedCompany, setMemberActive, setRelease } from "./helpers/db";
import { loadFake } from "./helpers/fake";
import { coordinator, outboxRows, PROCESS_RELEASE, processIdOf, weekChecks, weekProcess } from "./helpers/process";
import { CONTROL, IMPORTED_LINES, LINES, MONEY_IN, MONEY_OUT, WEEK, WEEK_FILE, weekCsv } from "./helpers/week";
import { LONG, review, script, tokenOf, waitingApproval } from "./helpers/worker";

afterEach(async () => {
	(await loadFake().catch(() => undefined))?.reset();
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

const fieldQuestion = (line: string, field: "what_for" | "site" | "category") => ({
	id: `field:${line}:${field}`,
	about: { kind: "field" as const, line, field },
	reason: "No admitted rule finds it in the bank's words.",
});

async function openQuestionIds(company: string): Promise<string[]> {
	return asOwner(async (client) => {
		const result = await client.query("select id from questions where company = $1 and week = $2 and status = 'open' order by asked_at, id", [company, WEEK]);
		return result.rows.map((row) => row.id as string);
	});
}

async function answerRecords(company: string) {
	return (await processRecords(env, company).caseFile(WEEK)).filter((record) => record.what === "answer");
}

describe("the builder's answers (spec.md, section 12.1)", () => {
	it("an answer is kept as the builder reported it, once for each operation ID, and fills no field", async () => {
		const company = await readyCompany();
		await ledgerRecords(env, company).askQuestions(WEEK, [fieldQuestion("L02", "site"), fieldQuestion("L03", "what_for")]);
		const worker = weekProcess(company);
		for (let time = 0; time < 2; time++) {
			expect(await worker.answer(PRINCIPALS.builder, { question: "field:L02:site", words: "  The office phone  " }, "op-answer-1")).toEqual({
				status: "recorded",
				question: "field:L02:site",
				open: 1,
				wakes: false,
			});
		}
		expect(await worker.answer(PRINCIPALS.builder, { question: "field:L03:what_for", notSure: true }, "op-answer-2")).toMatchObject({ status: "recorded", open: 0, wakes: false });
		const kept = await answerRecords(company);
		expect(kept).toEqual([
			expect.objectContaining({ type: "claim", origin: "reported", by: PRINCIPALS.builder, body: { question: "field:L02:site", words: "The office phone" } }),
			expect.objectContaining({ type: "claim", origin: "reported", by: PRINCIPALS.builder, body: { question: "field:L03:what_for", notSure: true } }),
		]);
		// Nothing was filled because of it: both questions are still open, and no process was woken,
		// since none is under way.
		expect(await openQuestionIds(company)).toEqual(["field:L02:site", "field:L03:what_for"]);
		expect((await outboxRows(company)).filter((row) => row.kind === "answers-done")).toEqual([]);
	});

	it("only an active builder answers, and only an open question of this week that is the builder's", async () => {
		const company = await readyCompany();
		const records = ledgerRecords(env, company);
		await records.askQuestions(WEEK, [
			fieldQuestion("L02", "site"),
			fieldQuestion("L04", "category"),
			{ id: "week:not approved in 24 hours", about: { kind: "week", reason: "not approved in 24 hours" }, reason: "Not approved in 24 hours." },
		]);
		await records.answerWithRules(WEEK, [{ id: "field:L04:category", rule: { doc: "knowledge/rules/bank-words", version: "v", row: "BW7" } }]);
		const worker = weekProcess(company);
		const answer = (principal: string, input: { question: string; words?: string; notSure?: true }, operationId: string) =>
			worker.answer(principal, input, operationId);

		expect(await answer(PRINCIPALS.reviewer, { question: "field:L02:site", words: "Office" }, "op-1")).toMatchObject({ status: "refused", reason: expect.stringMatching(/builder/) });
		expect(await answer(PRINCIPALS.worker, { question: "field:L02:site", words: "Office" }, "op-2")).toMatchObject({ status: "refused" });
		expect(await answer("builder:not-a-member", { question: "field:L02:site", words: "Office" }, "op-3")).toMatchObject({ status: "refused" });
		expect(await answer(PRINCIPALS.builder, { question: "field:L09:site", words: "Office" }, "op-4")).toMatchObject({ status: "refused", reason: expect.stringMatching(/isn't one of this week's/) });
		expect(await answer(PRINCIPALS.builder, { question: "week:not approved in 24 hours", words: "Approve it" }, "op-5")).toMatchObject({ status: "refused" });
		expect(await answer(PRINCIPALS.builder, { question: "field:L04:category", words: "Labour" }, "op-6")).toMatchObject({ status: "refused", reason: expect.stringMatching(/already settled/) });
		// What the builder sends must be one answer: words or "I'm not sure", never both or neither.
		expect(await answer(PRINCIPALS.builder, { question: "field:L02:site", words: "Office", notSure: true }, "op-7")).toMatchObject({ status: "refused" });
		expect(await answer(PRINCIPALS.builder, { question: "field:L02:site" }, "op-8")).toMatchObject({ status: "refused" });
		expect(await answer(PRINCIPALS.builder, { question: "field:L02:site", words: "   " }, "op-9")).toMatchObject({ status: "refused" });
		expect(await answer(PRINCIPALS.builder, { question: "field:L02:site", words: "x".repeat(501) }, "op-10")).toMatchObject({ status: "refused" });
		// A builder who is no longer active can't answer either.
		await setMemberActive(company, PRINCIPALS.builder, false);
		expect(await answer(PRINCIPALS.builder, { question: "field:L02:site", words: "Office" }, "op-11")).toMatchObject({ status: "refused" });
		expect(await answerRecords(company)).toEqual([]);
	});

	it("one company's answer can't reach another company's question", async () => {
		const first = await readyCompany();
		const second = await readyCompany();
		await ledgerRecords(env, first).askQuestions(WEEK, [fieldQuestion("L02", "site")]);
		// The second company has no such question: its own week is the only one its object reaches.
		expect(await weekProcess(second).answer(PRINCIPALS.builder, { question: "field:L02:site", words: "Office" }, "op-cross")).toMatchObject({ status: "refused" });
		expect(await answerRecords(first)).toEqual([]);
		expect(await answerRecords(second)).toEqual([]);
	});

	it(
		"the last answer wakes the week's process through the outbox, and the week goes back with its spreadsheet",
		async () => {
			const company = await readyCompany();
			const worker = weekProcess(company);
			const id = processIdOf(company);
			const model = script([
				{ call: "check_week" },
				{ say: "Checked. Fifteen questions wait for the builder." },
				{ call: "check_week" },
				{ say: "Checked again. The questions still open go to our reviewer." },
			]);
			await using check = await introspectWorkflowInstance(weekChecks(), id);
			await worker.sentEverything(PRINCIPALS.builder, "op-sent");
			// Once the process waits for them: an answer before then wakes nothing (test/process-edges.spec.ts).
			expect(await check.waitForStepResult({ name: "start waiting for the builder's answers" })).toBe(15);
			const open = await openQuestionIds(company);
			expect(open).toHaveLength(15);

			for (const [index, question] of open.entries()) {
				const input = index === 0 ? { question, notSure: true as const } : { question, words: `Made-up answer ${index + 1}` };
				expect(await worker.answer(PRINCIPALS.builder, input, `op-answer-${index + 1}`)).toEqual({
					status: "recorded",
					question,
					open: open.length - index - 1,
					wakes: index === open.length - 1,
				});
			}
			// The answer that left none waiting put the wake-up in the outbox, in its own transaction, and
			// it was sent at once. The process woke from it, not from its two days: nothing here makes the
			// wait time out, so without the event our reviewer would never be asked.
			expect((await outboxRows(company)).filter((row) => row.kind === "answers-done")).toEqual([{ id: `answers-done:${id}`, kind: "answers-done", week: WEEK, sent: true }]);

			const approval = await waitingApproval(worker);
			expect((await review(tokenOf(approval.link), "approve")).status).toBe(200);
			await check.waitForStatus("complete");
			expect(await check.getOutput()).toMatchObject({ state: "sent-back" });
			expect(model.calls()).toBe(4);
			// No answer filled a field: every question is still open.
			expect(await openQuestionIds(company)).toEqual(open);

			// The spreadsheet, kept under the company, is the file the case file names.
			const object = await env.PAPERS.get(sheetObjectKey(company, WEEK, id));
			expect(object).not.toBeNull();
			const bytes = new Uint8Array(await object!.arrayBuffer());
			const named = (await processRecords(env, company).caseFile(WEEK)).find((record) => record.what === "sheet_written");
			expect(named?.evidence).toEqual([{ sheet: sheetObjectKey(company, WEEK, id), sha256: sha256Hex(bytes) }]);
			expect(readBackFailures(bytes, { week: WEEK, control: CONTROL, lines: IMPORTED_LINES, fields: [], questions: [], answers: [], papers: [], reviews: [], rules: { bankWords: [] }, sites: [] })).toEqual([]);

			const [checked, asked] = readWorkbook(bytes);
			const header = checked!.rows.findIndex((row) => row[0] === "No.");
			const payments = checked!.rows.slice(header + 1, header + 1 + LINES.length);
			expect(payments.map((row) => row[2])).toEqual(LINES.map((line) => line.words));
			expect(checked!.rows[header + 1 + LINES.length]!.slice(0, 5)).toEqual(["Total", null, null, MONEY_OUT, MONEY_IN]);
			const questionRows = asked!.rows.filter((row) => /^Q\d+$/.test(row[0] ?? ""));
			expect(questionRows).toHaveLength(15);
			expect(new Set(questionRows.map((row) => row[12]))).toEqual(new Set(["Answered, not applied yet"]));
			expect(questionRows.map((row) => row[10]).sort()).toEqual(["Not sure", ...open.slice(1).map((_, index) => `Made-up answer ${index + 2}`)].sort());
		},
		LONG,
	);
});

describe("our reviewer's reviews (spec.md, section 12.2)", () => {
	it(
		"our reviewer accepts a filled field or corrects one with its basis, each review supersedes the last, nothing is applied, and the file shows them",
		async () => {
			const company = await readyCompany();
			const worker = weekProcess(company);
			const id = processIdOf(company);
			script([
				{ call: "check_week" },
				{ say: "Checked. Fifteen questions wait for the builder." },
				{ call: "check_week" },
				{ say: "Checked again. The questions still open go to our reviewer." },
			]);
			await using check = await introspectWorkflowInstance(weekChecks(), id);
			await check.modify(async (m) => {
				await m.forceEventTimeout({ name: "wait for the builder's answers" });
			});
			expect(await worker.message(PRINCIPALS.builder, "The cement went to house 2.", "op-message")).toMatchObject({ status: "recorded" });
			await worker.sentEverything(PRINCIPALS.builder, "op-sent");
			const approval = await waitingApproval(worker);
			const open = await openQuestionIds(company);
			const reviewField = (principal: string, input: Parameters<typeof worker.review>[1], operationId: string) => worker.review(principal, input, operationId);

			// L01's three fields are filled from the bank's words: our reviewer accepts each of them.
			const first = await reviewField(PRINCIPALS.reviewer, { line: "L01", field: "what_for", action: "accept" }, "op-review-1");
			expect(first).toMatchObject({ status: "recorded", supersedes: null, applied: false });
			const again = await reviewField(PRINCIPALS.reviewer, { line: "L01", field: "what_for", action: "accept" }, "op-review-2");
			expect(again).toMatchObject({ status: "recorded", supersedes: (first as { record: string }).record });
			for (const [field, operationId] of [
				["site", "op-review-3"],
				["category", "op-review-4"],
			] as const) {
				expect(await reviewField(PRINCIPALS.reviewer, { line: "L01", field, action: "accept" }, operationId)).toMatchObject({ status: "recorded" });
			}
			// A waiting field is corrected with its basis: the line's own words, or a message about the week.
			expect(
				await reviewField(PRINCIPALS.reviewer, { line: "L02", field: "what_for", action: "correct", value: "Cement", basis: { kind: "bank_words", ref: "L02", quote: "CEMENT DEALER" } }, "op-review-5"),
			).toMatchObject({ status: "recorded" });
			expect(
				await reviewField(PRINCIPALS.reviewer, { line: "L02", field: "site", action: "correct", value: "House 2", basis: { kind: "message", ref: "message:op-message", quote: "house 2" } }, "op-review-6"),
			).toMatchObject({ status: "recorded" });

			// Refused: anyone but our reviewer; nothing to accept; a quote not in its basis; a line or a
			// paper that isn't the week's; a correction with no basis.
			for (const [principal, input] of [
				[PRINCIPALS.builder, { line: "L01", field: "site", action: "accept" }],
				[PRINCIPALS.worker, { line: "L01", field: "site", action: "accept" }],
				[PRINCIPALS.reviewer, { line: "L02", field: "site", action: "accept" }],
				[PRINCIPALS.reviewer, { line: "L02", field: "site", action: "correct", value: "House 2", basis: { kind: "bank_words", ref: "L02", quote: "HOUSE 2" } }],
				[PRINCIPALS.reviewer, { line: "L02", field: "site", action: "correct", value: "House 2", basis: { kind: "bank_words", ref: "L01", quote: "OFFICE" } }],
				[PRINCIPALS.reviewer, { line: "L02", field: "site", action: "correct", value: "House 2", basis: { kind: "message", ref: "message:op-message", quote: "house 9" } }],
				[PRINCIPALS.reviewer, { line: "L02", field: "site", action: "correct", value: "House 2", basis: { kind: "message", ref: "message:op-other", quote: "house 2" } }],
				[PRINCIPALS.reviewer, { line: "L02", field: "site", action: "correct", value: "House 2", basis: { kind: "paper", ref: "P99", quote: "house 2" } }],
				[PRINCIPALS.reviewer, { line: "L99", field: "site", action: "correct", value: "House 2", basis: { kind: "bank_words", ref: "L99", quote: "X" } }],
				[PRINCIPALS.reviewer, { line: "L02", field: "site", action: "correct", value: "House 2" }],
			] as const) {
				expect(await reviewField(principal, input, `op-refused-${JSON.stringify(input).length}-${principal}`), JSON.stringify([principal, input])).toMatchObject({ status: "refused" });
			}

			const reviews = (await processRecords(env, company).caseFile(WEEK)).filter((record) => record.what === "field_accepted" || record.what === "correction");
			// The case file copies none of the builder's records: an acceptance keeps the field's
			// fingerprint, never its value, and a quote from the bank's words or a message is kept as its
			// place in them.
			expect(reviews[0]!.body).toEqual({ line: "L01", field: "what_for", filled: expect.stringMatching(/^[0-9a-f]{64}$/) });
			expect(reviews[4]!.body).toEqual({ line: "L02", field: "what_for", value: "Cement", basis: { kind: "bank_words", ref: "L02", start: 0, length: 13 } });
			expect(reviews[5]!.body).toEqual({ line: "L02", field: "site", value: "House 2", basis: { kind: "message", ref: "message:op-message", start: 19, length: 7 } });
			for (const record of reviews) {
				for (const bankLine of LINES) expect(JSON.stringify(record.body)).not.toContain(bankLine.words);
				expect(JSON.stringify(record.body)).not.toMatch(/CEMENT|OFFICE|RENT/);
			}
			expect(reviews.map((record) => [record.what, record.type, record.origin, record.by])).toEqual([
				...Array.from({ length: 4 }, () => ["field_accepted", "claim", "confirmed", PRINCIPALS.reviewer]),
				["correction", "claim", "confirmed", PRINCIPALS.reviewer],
				["correction", "claim", "confirmed", PRINCIPALS.reviewer],
			]);
			// Nothing was applied: the same questions wait, and the approval still counts.
			expect(await openQuestionIds(company)).toEqual(open);
			expect((await review(tokenOf(approval.link), "approve")).status).toBe(200);
			await check.waitForStatus("complete");
			expect(await check.getOutput()).toMatchObject({ state: "sent-back" });

			const object = await env.PAPERS.get(sheetObjectKey(company, WEEK, id));
			const [checked, asked] = readWorkbook(new Uint8Array(await object!.arrayBuffer()));
			const header = checked!.rows.findIndex((row) => row[0] === "No.");
			expect(checked!.rows[header]![14]).toBe("Looked at");
			expect(checked!.rows.slice(header + 1, header + 1 + LINES.length).map((row) => row[14])).toEqual(["Yes", "No", "No", "No", "No", "No", "No"]);
			const at = asked!.rows.findIndex((row) => row[0] === "Our reviewer's corrections, not applied yet");
			expect(asked!.rows.slice(at + 2)).toEqual([
				["2", "What for", "Cement", "The bank's words of L02", "CEMENT DEALER"],
				["2", "Site", "House 2", "The message message:op-message", "house 2"],
			]);
		},
		LONG,
	);
});
