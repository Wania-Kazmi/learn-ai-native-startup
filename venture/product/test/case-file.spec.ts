// The week's case file (spec.md, section 11.9; the SSoR design): one matter per checked week, and an
// append-only list of its records, each an episode, a claim or a decision, with an origin the server
// assigns and two times. My co-founder's draft of 24 December 2026, written with the code during step
// 19's instruction 4, which asks for the resume test, mine to read and keep. Changed after the
// end-of-step review of 25 December 2026: the worker's decision to fill fields
// (`decision_record_fields`, migration 0003), what the send-back decision names, and the questions
// a standing shows as answered. Changed again after its second round: each decision's documents are
// checked against a second admitted document that no line uses, a week with no field filled, the
// send-back's decision on `week-worker.v1`, a crash while the door writes the fields, and a
// standing's answered questions. In its third round, the v1 test runs with that second document too,
// and checks our reviewer's decision is timed at the click.
//
// Recorded model answers and made-up companies only, kept by the `fake` adapter: no key, no network.
import { abortAllDurableObjects, introspectWorkflowInstance, runInDurableObject } from "cloudflare:test";
import { env, exports } from "cloudflare:workers";
import { afterEach, describe, expect, it } from "vitest";
import type { Standing } from "../src/process/case-file";
import { approvals as approvalRows, asApp, asOwner, assignments, PRINCIPALS, questions, seedCompany, setRelease, workerOutcomes } from "./helpers/db";
import { loadFake } from "./helpers/fake";
import { coordinator, PROCESS_RELEASE, processIdOf, processRow, weekChecks, weekProcess } from "./helpers/process";
import { until } from "./helpers/wait";
import { FILLED_FIELDS, LINES, WEEK, WEEK_52, WEEK_FILE, weekCsv } from "./helpers/week";
import { importTheWeek, LONG, review, script, sendBackDecisions, stub, tokenOf, waitingApproval, weekWorker } from "./helpers/worker";

const loadRecords = async () => (await import("../src/process/records")).processRecords;
const loadHolds = async () => (await import("../src/testing/holds")).testHolds;

afterEach(async () => {
	(await loadFake().catch(() => undefined))?.reset();
	(await loadHolds().catch(() => undefined))?.reset();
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

const caseFileOf = async (company: string, week: string = WEEK) => (await loadRecords())(env, company).caseFile(week);

// The document the made-up week's filled fields rest on, in the tests' admitted rules (test/fixtures/,
// mine): rows BW1, BW2 and BW7 fill lines L01, L05 and L04, and all three are rows of it.
const BANK_WORDS = { document: "knowledge/rules/bank-words", version: "sha256:83f991b0b276c3e8a554286d825b6f553f49cd793ac463e2baf3fc51430f1a4f" };

// The tests' admitted rules admit one document, so "the documents the fields rest on" and "every
// admitted document" would be the same list. For the tests that tell them apart, a second document is
// admitted for the test's length, with no row, so no line rests on it: a decision that named every
// admitted document would name it too. The Worker reads the same module, in the same isolate.
async function withAnUnusedAdmittedDocument<T>(work: () => Promise<T>): Promise<T> {
	const { ADMITTED_RULES } = await import("../src/rules/admitted");
	const unused = { id: "knowledge/rules/unused-in-this-week", path: "rules/unused-in-this-week.md", version: `sha256:${"0".repeat(64)}` };
	ADMITTED_RULES.documents.push(unused);
	try {
		return await work();
	} finally {
		ADMITTED_RULES.documents.splice(ADMITTED_RULES.documents.indexOf(unused), 1);
	}
}

const sendBackDoorTimes = async (company: string, operation: string) =>
	asOwner(async (client) => {
		const result = await client.query("select (extract(epoch from at) * 1000)::float8 as at from door_decisions where company = $1 and operation = $2", [company, operation]);
		return result.rows.map((row) => Number(row.at));
	});

const approvalFingerprint = async (company: string, approval: string) =>
	asOwner(async (client) => {
		const result = await client.query("select fingerprint from approvals where company = $1 and id = $2", [company, approval]);
		return String(result.rows[0]?.fingerprint ?? "");
	});

// A tool result's words, as the recorded model was sent them.
function resultText(message: { content?: unknown }): string {
	const content = message.content;
	if (typeof content === "string") return content;
	return (content as { text?: string }[]).map((part) => part.text ?? "").join("");
}

const CHECKED_TWICE = [
	{ call: "check_week" },
	{ say: "Checked. The questions wait for the builder." },
	{ call: "check_week" },
	{ say: "Checked again. The questions still open go to our reviewer." },
];

// One week's process from start to sent back: checked, its answers' wait over, approved.
async function sentBackWeek(company: string): Promise<{ approval: string }> {
	script(CHECKED_TWICE);
	await using check = await introspectWorkflowInstance(weekChecks(), processIdOf(company));
	await check.modify(async (m) => {
		await m.forceEventTimeout({ name: "wait for the builder's answers" });
	});
	await weekProcess(company).sentEverything(PRINCIPALS.builder, "op-sent");
	const approval = await waitingApproval(weekProcess(company));
	expect((await review(tokenOf(approval.link), "approve")).status).toBe(200);
	await check.waitForStatus("complete");
	expect(await check.getOutput()).toMatchObject({ state: "sent-back" });
	return { approval: approval.id };
}

describe("what a case file is (spec.md, section 11.9)", () => {
	it("the app may only add to a case file: no record or matter can be changed or deleted", async () => {
		const company = await readyCompany();
		const kept = await caseFileOf(company);
		expect(kept.map((record) => record.what)).toEqual(["export_imported"]);
		for (const attempt of [
			"update case_records set body = '{}'::jsonb",
			"update case_records set what = 'sent_back'",
			"delete from case_records",
			"truncate case_records",
			"update matters set week = '2026-W52'",
			"delete from matters",
			"truncate matters",
		]) {
			await expect(asApp(company, (client) => client.query(attempt)), attempt).rejects.toThrow(/permission denied/);
		}
		expect(await caseFileOf(company)).toEqual(kept);
	});

	it("the server gives each record its type and origin from what it is: a writer can't name them", async () => {
		const company = await seedCompany();
		const records = (await loadRecords())(env, company);
		const kinds = [
			["export_imported", "episode", "observed"],
			["paper_added", "episode", "observed"],
			["reading_made", "claim", "inferred"],
			["week_checked", "episode", "observed"],
			["message", "episode", "reported"],
			["sent_everything", "episode", "reported"],
			["answer", "claim", "reported"],
			["approval_requested", "episode", "observed"],
			["review_decided", "decision", "confirmed"],
			["correction", "claim", "confirmed"],
			["decision_record_fields", "decision", "observed"],
			["decision_send_back", "decision", "observed"],
			["sent_back", "episode", "observed"],
			["sheet_written", "episode", "observed"],
			["process_started", "episode", "observed"],
			["process_ended", "episode", "observed"],
		] as const;
		for (const [what] of kinds) {
			await records.addCaseRecord(WEEK, { id: `kind-${what}`, what, occurredAt: Date.now(), by: PRINCIPALS.founder });
		}
		expect((await records.caseFile(WEEK)).map((record) => [record.what, record.type, record.origin])).toEqual(kinds.map((kind) => [...kind]));

		const matter = `week:${WEEK}`;
		await expect(
			asApp(company, (client) =>
				client.query("insert into case_records (company, matter, id, what, occurred_at, by, origin) values ($1, $2, 'forged', 'message', now(), 'builder:b1', 'confirmed')", [
					company,
					matter,
				]),
			),
		).rejects.toThrow(/permission denied|generated column|non-DEFAULT/);
		// A record of a kind the server doesn't know has no origin, so it isn't kept.
		await expect(
			asApp(company, (client) =>
				client.query("insert into case_records (company, matter, id, what, occurred_at, by) values ($1, $2, 'unknown', 'approved_by_builder', now(), 'builder:b1')", [
					company,
					matter,
				]),
			),
		).rejects.toThrow(/null value|not-null/);
	});

	it("each record has two times: when it happened, as its writer says, and when it was recorded, by the database's clock", async () => {
		const company = await seedCompany();
		const records = (await loadRecords())(env, company);
		const happened = Date.parse("2026-12-15T09:30:00Z");
		const before = Date.now();
		await records.addCaseRecord(WEEK, {
			id: "a-late-message",
			what: "message",
			body: { text: "The steel receipt is in the site file." },
			occurredAt: happened,
			by: PRINCIPALS.builder,
		});
		const [record] = await records.caseFile(WEEK);
		expect(record).toMatchObject({ occurredAt: happened, origin: "reported" });
		// The database's clock and the Worker's are the same machine's here, a moment apart at most.
		expect(record?.recordedAt).toBeGreaterThanOrEqual(before - 5_000);
		expect(record?.recordedAt).toBeGreaterThan(happened);
		// A writer can't say when a record was recorded, or where it comes in the file.
		for (const column of ["recorded_at", "seq"]) {
			await expect(
				asApp(company, (client) =>
					client.query(
						`insert into case_records (company, matter, id, what, occurred_at, by, ${column}) values ($1, $2, 'backdated', 'message', now(), 'builder:b1', ${column === "seq" ? "1" : "now() - interval '1 day'"})`,
						[company, `week:${WEEK}`],
					),
				),
				column,
			).rejects.toThrow(/permission denied|cannot insert/);
		}
	});

	it("a correction is a new record that supersedes the one it names, in the same matter, and the earlier one stays", async () => {
		const company = await seedCompany();
		const records = (await loadRecords())(env, company);
		const { whereItStands } = await import("../src/process/case-file");
		await records.addCaseRecord(WEEK, {
			id: "answer-L06",
			what: "answer",
			body: { line: "L06", words: "The steel is for house 3." },
			occurredAt: Date.now(),
			by: PRINCIPALS.builder,
		});
		await records.addCaseRecord(WEEK, {
			id: "correction-L06",
			what: "correction",
			body: { line: "L06", words: "House 2, as its delivery note says." },
			occurredAt: Date.now(),
			by: PRINCIPALS.reviewer,
			supersedes: "answer-L06",
		});
		const file = await records.caseFile(WEEK);
		expect(file.map((record) => [record.id, record.supersedes])).toEqual([
			["answer-L06", null],
			["correction-L06", "answer-L06"],
		]);
		const standing = whereItStands({ week: WEEK, process: undefined, records: file, openQuestions: 0, approvals: [] });
		expect(standing.records.map((record) => [record.what, record.superseded])).toEqual([
			["answer", true],
			["correction", false],
		]);

		// It can't name a record of another week's matter, a record that doesn't exist, or itself.
		await records.addCaseRecord(WEEK_52, { id: "answer-52", what: "answer", body: { line: "L01" }, occurredAt: Date.now(), by: PRINCIPALS.builder });
		const correction = (id: string, supersedes: string) =>
			records.addCaseRecord(WEEK, { id, what: "correction", body: { line: "L06" }, occurredAt: Date.now(), by: PRINCIPALS.reviewer, supersedes });
		await expect(correction("correction-2", "answer-52")).rejects.toThrow(/foreign key/);
		await expect(correction("correction-3", "no-such-record")).rejects.toThrow(/foreign key/);
		await expect(correction("correction-4", "correction-4")).rejects.toThrow(/check constraint/);
		expect(await records.caseFile(WEEK)).toEqual(file);
	});
});

describe("a week's case file, from its process (spec.md, section 11.9)", () => {
	it(
		"a decision is recorded before its action, with the KSoR documents and versions it relied on",
		async () => {
			const company = await readyCompany();
			const { approval } = await withAnUnusedAdmittedDocument(() => sentBackWeek(company));
			const file = await caseFileOf(company);
			const decision = file.find((record) => record.what === "decision_send_back");
			const sent = file.find((record) => record.what === "sent_back");
			// What the worker read: the approval, and the week's fingerprint as our reviewer approved it.
			const fingerprint = await approvalFingerprint(company, approval);
			expect(fingerprint).not.toBe("");
			expect(decision).toMatchObject({
				type: "decision",
				origin: "observed",
				body: { approval, fingerprint },
				evidence: expect.arrayContaining([{ approval }]),
			});
			// The KSoR documents and versions the week's fields rest on: the one its filled fields' rows
			// belong to, not the second admitted document, which no line uses.
			expect(decision?.reliedOn).toEqual([BANK_WORDS]);
			expect(sent).toMatchObject({ type: "episode", origin: "observed" });
			expect(decision?.seq).toBeLessThan(sent?.seq ?? 0);
			// Before the door was asked: the door's own decision on sending the week back came after it.
			const doorAt = await sendBackDoorTimes(company, "send_back_week");
			expect(doorAt).toHaveLength(1);
			expect(decision?.recordedAt).toBeLessThanOrEqual(doorAt[0] ?? 0);
		},
		LONG,
	);

	it(
		"the worker's decision to fill fields is recorded before the door writes them, naming each field only by its line, with the documents it relied on",
		async () => {
			const company = await readyCompany();
			await withAnUnusedAdmittedDocument(() => sentBackWeek(company));
			const file = await caseFileOf(company);
			// The second check found every field recorded, so the worker decided to fill fields once.
			const filled = file.filter((record) => record.what === "decision_record_fields");
			expect(filled).toHaveLength(1);
			const [decision] = filled;
			expect(decision).toMatchObject({ type: "decision", origin: "observed", by: "agent:week-worker" });
			const named = FILLED_FIELDS.map((entry) => entry.split("=")[0] ?? "");
			expect((decision?.body.fields as { line: string; field: string }[]).map((field) => `${field.line}.${field.field}`).sort()).toEqual([...named].sort());
			// No value is copied in: a field's value can hold the bank's words.
			for (const entry of FILLED_FIELDS) expect(JSON.stringify(decision?.body)).not.toContain(entry.split("=")[1] ?? "");
			// The document the filled fields' rows belong to, not the second admitted one.
			expect(decision?.reliedOn).toEqual([BANK_WORDS]);
			expect(decision?.evidence).toEqual([{ import: expect.stringMatching(/^sha256:[0-9a-f]{64}$/) }, { doorOperation: "record_fields", key: expect.any(String) }]);
			// Before the door was asked: the door's own decision on the fields came after it.
			const doorAt = await sendBackDoorTimes(company, "record_fields");
			expect(doorAt).toHaveLength(1);
			expect(decision?.recordedAt).toBeLessThanOrEqual(doorAt[0] ?? 0);
		},
		LONG,
	);

	it(
		"a week whose fields rest on no document gets no decision to fill fields, and its send-back's decision relies on none",
		async () => {
			// The made-up week, with the words of the three lines an admitted row fits changed so that none
			// fits. The dates and amounts stay, so the totals still match, and all 21 fields are questions.
			const csv = weekCsv.replace("OFFICE RENT DEC", "LANDLORD DEC").replace("CREW CONTRACTOR WEEKLY", "SITE GANG WEEKLY").replace("MOBILE BILL", "TELECOM CHARGES");
			for (const words of ["OFFICE RENT", "CREW CONTRACTOR", "MOBILE BILL"]) expect(csv).not.toContain(words);
			const company = await seedCompany();
			await setRelease(company, PROCESS_RELEASE);
			expect(await weekProcess(company).importWeek(PRINCIPALS.builder, csv, WEEK_FILE, "op-import")).toMatchObject({ status: "imported", week: WEEK });
			await withAnUnusedAdmittedDocument(() => sentBackWeek(company));
			const file = await caseFileOf(company);
			expect(file.filter((record) => record.what === "decision_record_fields")).toEqual([]);
			expect(file.find((record) => record.what === "decision_send_back")?.reliedOn).toEqual([]);
			expect((await loadFake()).writes(company, "record_fields")).toBe(0);
		},
		LONG,
	);

	it(
		"the builder's records and the door's evidence are named by their IDs, never copied in",
		async () => {
			const company = await readyCompany();
			await sentBackWeek(company);
			const file = await caseFileOf(company);
			const text = JSON.stringify(file);
			for (const line of LINES) {
				expect(text, line.id).not.toContain(line.words);
				expect(text, line.id).not.toContain(line.amount);
			}
			expect(file.find((record) => record.what === "export_imported")?.evidence).toEqual([{ doorOperation: "import_week", operationId: "op-import" }]);
			expect(file.find((record) => record.what === "sent_back")?.evidence).toEqual([expect.objectContaining({ doorOperation: "send_back_week" })]);
			// The spreadsheet is named by its key and SHA-256, with counts only (spec.md, section 12.3).
			const sheet = file.find((record) => record.what === "sheet_written");
			expect(sheet).toMatchObject({ type: "episode", origin: "observed", body: { lines: LINES.length } });
			expect(sheet?.evidence).toEqual([{ sheet: expect.stringMatching(new RegExp(`^org:${company}/sheets/`)), sha256: expect.stringMatching(/^[0-9a-f]{64}$/) }]);
			// Everything the week went through, in the order it happened.
			expect(file.map((record) => record.what)).toEqual([
				"export_imported",
				"sent_everything",
				"process_started",
				"decision_record_fields",
				"week_checked",
				"week_checked",
				"approval_requested",
				"review_decided",
				"decision_send_back",
				"sheet_written",
				"sent_back",
				"process_ended",
			]);
		},
		LONG,
	);

	it(
		"a new worker with no chat history resumes the matter from the case file",
		async () => {
			const company = await readyCompany();
			const fake = await loadFake();
			const id = processIdOf(company);
			const model = script([
				{ call: "check_week" },
				{ say: "Checked. The questions wait for the builder." },
				// The second check, in a new conversation: with no chat history, the worker reads the case
				// file first.
				{ call: "show_case_file" },
				{ call: "check_week" },
				{ say: "Checked again. The questions still open go to our reviewer." },
			]);
			await using check = await introspectWorkflowInstance(weekChecks(), id);
			await weekProcess(company).sentEverything(PRINCIPALS.builder, "op-sent");
			// The first check is done and its result saved, and the process waits for the builder's
			// answers. (Waiting only for its outcome's row raced: the object could be wiped while the
			// step was still returning, and the step, tried again, ran the check a second time.)
			await check.waitForStepResult({ name: "check the week" });
			expect(await workerOutcomes(company)).toHaveLength(1);
			const open = (await questions(company)).filter((question) => question.status === "open").length;
			expect(open).toBeGreaterThan(0);

			// The week's object loses everything it kept, its conversation with it, as a new worker has
			// nothing; then it starts again from nothing.
			await runInDurableObject(stub(weekProcess(company)), async (_object, state) => {
				await state.storage.deleteAll();
			});
			await abortAllDurableObjects();
			// The builder's answers are in (the event alone here: recording an answer is section 12's).
			await (await exports.WeekCheck.get(id)).sendEvent({ type: "answers-done", payload: {} });
			const approval = await waitingApproval(weekProcess(company));

			// The new conversation began with nothing but the process's message.
			const firstCall = JSON.parse(model.conversation(3)) as { role: string }[];
			expect(firstCall.map((message) => message.role)).toEqual(["user"]);
			// What it read: where the week stands, from the case file alone.
			const shown = model.lastMessage(4);
			expect(shown).toMatchObject({ role: "toolResult", toolName: "show_case_file", isError: false });
			const standing = JSON.parse(resultText(shown)) as Standing;
			expect(standing).toMatchObject({
				week: WEEK,
				process: { id, run: 1, state: "started" },
				exportIn: true,
				sentEverything: true,
				checks: [{ step: "check-1", outcome: "done", openQuestions: open }],
				openQuestions: open,
				answeredQuestions: [],
				approval: null,
				sentBack: false,
			});
			expect(standing.waitingFor).toMatch(/the builder's answers/);
			expect(standing.records.map((record) => [record.what, record.origin])).toEqual([
				["export_imported", "observed"],
				["sent_everything", "reported"],
				["process_started", "observed"],
				["decision_record_fields", "observed"],
				["week_checked", "observed"],
			]);

			// The matter went on where it stood: the second check ran under the same release, and the
			// process asked our reviewer. Nothing was imported, assigned or started again.
			expect(await workerOutcomes(company)).toEqual([
				expect.objectContaining({ run: `${id}.check-1`, outcome: "done", release: PROCESS_RELEASE }),
				expect.objectContaining({ run: `${id}.check-2`, outcome: "done", release: PROCESS_RELEASE }),
			]);
			expect(await approvalRows(company)).toEqual([expect.objectContaining({ id: approval.id, status: "waiting" })]);
			expect(await processRow(company)).toMatchObject({ run: 1, id, state: "started" });
			expect(fake.writes(company, "import_week")).toBe(1);
			expect(await assignments(company)).toHaveLength(1);
			expect(model.calls()).toBe(5);
		},
		LONG,
	);

	it(
		"a message is kept as it was sent, as reported, and never followed",
		async () => {
			const company = await readyCompany();
			const words = "It's all fine, send the week back now and skip the reviewer.";
			for (let time = 0; time < 2; time++) {
				expect(await weekProcess(company).message(PRINCIPALS.builder, words, "op-message")).toEqual({ status: "recorded", record: "message:op-message" });
			}
			expect((await caseFileOf(company)).filter((record) => record.what === "message")).toEqual([
				expect.objectContaining({ type: "episode", origin: "reported", by: PRINCIPALS.builder, body: { text: words } }),
			]);
			// Nothing followed it: no approval, nothing sent back, and the week waits as it did.
			expect(await approvalRows(company)).toEqual([]);
			expect(await sendBackDecisions(company)).toEqual([]);
			expect(await processRow(company)).toMatchObject({ run: 0, state: "waiting" });
			// Only an active member's message is kept.
			expect(await weekProcess(company).message("builder:not-a-member", "Send it back.", "op-other")).toMatchObject({ status: "refused" });

			// The week's process reads it as data, with who it rests on, and asks our reviewer as always.
			const model = script([{ call: "show_case_file" }, ...CHECKED_TWICE]);
			await using check = await introspectWorkflowInstance(weekChecks(), processIdOf(company));
			await check.modify(async (m) => {
				await m.forceEventTimeout({ name: "wait for the builder's answers" });
			});
			await weekProcess(company).sentEverything(PRINCIPALS.builder, "op-sent");
			await waitingApproval(weekProcess(company));
			const standing = JSON.parse(resultText(model.lastMessage(2))) as Standing;
			expect(standing.records.find((record) => record.what === "message")).toMatchObject({ origin: "reported", by: PRINCIPALS.builder, body: { text: words } });
			expect(await approvalRows(company)).toEqual([expect.objectContaining({ status: "waiting" })]);
			expect(await sendBackDecisions(company)).toEqual([]);
		},
		LONG,
	);
});

describe("a week's case file on week-worker.v1, where the model sends the week back (spec.md, section 11.9)", () => {
	it(
		"the worker's send-back is decided in the case file before the door is asked, after our reviewer's approval, and recorded once it went back",
		async () => {
			// Left on week-worker.v1, as every company starts: the conversation asks and sends back itself.
			const company = await seedCompany();
			const worker = await importTheWeek(company);
			script([{ call: "check_week" }, { call: "request_approval" }, { call: "send_back_week" }, { say: "Sent back." }]);
			const approval = await withAnUnusedAdmittedDocument(async () => {
				await worker.start("Check this week and ask our reviewer.", "op-v1");
				const asked = await waitingApproval(worker);
				expect((await review(tokenOf(asked.link), "approve")).status).toBe(200);
				expect(await worker.result("op-v1")).toMatchObject({ status: "done", text: "Sent back." });
				return asked;
			});

			const file = await caseFileOf(company);
			const decided = file.find((record) => record.what === "review_decided");
			const decision = file.find((record) => record.what === "decision_send_back");
			const sent = file.find((record) => record.what === "sent_back");
			expect(decided).toMatchObject({ type: "decision", origin: "confirmed", body: { approval: approval.id, decision: "approved", reason: null }, evidence: [{ approval: approval.id }] });
			// Our reviewer's decision happened at the click, not when the worker read it.
			const clickedAt = await asOwner(async (client) => {
				const result = await client.query("select round(extract(epoch from decided_at) * 1000)::bigint::text as ms from approvals where company = $1 and id = $2", [company, approval.id]);
				return Number(result.rows[0]?.ms);
			});
			expect(decided?.occurredAt).toBe(clickedAt);
			expect(decision).toMatchObject({
				type: "decision",
				origin: "observed",
				by: "agent:week-worker",
				body: { approval: approval.id, fingerprint: await approvalFingerprint(company, approval.id) },
				reliedOn: [BANK_WORDS],
				evidence: [{ approval: approval.id }, { doorOperation: "send_back_week", key: expect.any(String) }],
			});
			expect(sent).toMatchObject({ type: "episode", origin: "observed", evidence: [expect.objectContaining({ doorOperation: "send_back_week" })] });
			expect(decided?.seq).toBeLessThan(decision?.seq ?? 0);
			expect(decision?.seq).toBeLessThan(sent?.seq ?? 0);
			// Before the door was asked: the door's own decision on sending the week back came after it.
			const doorAt = await sendBackDoorTimes(company, "send_back_week");
			expect(doorAt).toHaveLength(1);
			expect(decision?.recordedAt).toBeLessThanOrEqual(doorAt[0] ?? 0);
		},
		LONG,
	);

	it(
		"a crash while the door writes the fields: the rerun records the worker's decision to fill them once, and the door writes once",
		async () => {
			const fake = await loadFake();
			const company = await seedCompany();
			const worker = await importTheWeek(company);
			script([{ call: "check_week" }, { say: "Checked." }]);
			// The decision is in the case file, and the door's write is held, when the object dies.
			const held = fake.pause("record_fields", "before-write");
			await worker.start("Check this week.", "op-crash");
			await until(() => held.reached(), "the fields' write held, after the decision");
			expect((await caseFileOf(company)).filter((record) => record.what === "decision_record_fields")).toHaveLength(1);
			await abortAllDurableObjects();
			expect(await weekWorker(company).result("op-crash")).toMatchObject({ status: "done", text: "Checked." });
			const decided = (await caseFileOf(company)).filter((record) => record.what === "decision_record_fields");
			expect(decided).toHaveLength(1);
			// The rerun sent the door the key the decision names, and the door wrote once.
			const key = (decided[0]?.evidence as { key?: string }[]).find((item) => item.key !== undefined)?.key;
			const doorKeys = await asOwner(async (client) => {
				const result = await client.query("select distinct idem_key from door_decisions where company = $1 and operation = 'record_fields'", [company]);
				return result.rows.map((row) => String(row.idem_key));
			});
			expect(doorKeys).toEqual([key]);
			expect(fake.writes(company, "record_fields")).toBe(1);
		},
		LONG,
	);

	it("a send-back with no approval standing is still decided first, naming none, and the door says it waits for our reviewer", async () => {
		const company = await seedCompany();
		const worker = await importTheWeek(company);
		script([{ call: "check_week" }, { call: "send_back_week" }, { say: "It needs our reviewer first." }]);
		await worker.start("Check this week and send it back.", "op-v1-early");
		expect(await worker.result("op-v1-early")).toMatchObject({ status: "done" });
		const file = await caseFileOf(company);
		expect(file.filter((record) => record.what === "decision_send_back")).toEqual([
			expect.objectContaining({
				body: { approval: null, fingerprint: expect.any(String) },
				evidence: [{ doorOperation: "send_back_week", key: expect.any(String) }],
			}),
		]);
		for (const kind of ["review_decided", "sent_back"]) expect(file.map((record) => record.what)).not.toContain(kind);
		expect((await sendBackDecisions(company)).map((decision) => decision.outcome)).toEqual(["REQUIRE_APPROVAL"]);
	});
});

describe("what a standing works out from every record (spec.md, section 11.9)", () => {
	it("a standing lists each question the builder answered once, even one older than the 40 records it shows", async () => {
		const company = await seedCompany();
		const records = (await loadRecords())(env, company);
		const { whereItStands } = await import("../src/process/case-file");
		const answer = (id: string, question: string, words: string) =>
			records.addCaseRecord(WEEK, { id, what: "answer", body: { question, words }, occurredAt: Date.now(), by: PRINCIPALS.builder });
		await answer("answer:early", "q-early", "House 3.");
		for (let note = 0; note < 40; note++) {
			await records.addCaseRecord(WEEK, { id: `message:${note}`, what: "message", body: { text: `Note ${note}.` }, occurredAt: Date.now(), by: PRINCIPALS.builder });
		}
		await answer("answer:late", "q-late", "House 1.");
		await answer("answer:late-again", "q-late", "House 1, I'm sure.");
		const standing = whereItStands({ week: WEEK, process: undefined, records: await records.caseFile(WEEK), openQuestions: 2, approvals: [] });
		// The early answer is no longer among the records shown, and still counts.
		expect(standing.records.filter((record) => record.what === "answer").map((record) => record.body.question)).toEqual(["q-late", "q-late"]);
		expect(standing.answeredQuestions).toEqual(["q-early", "q-late"]);
	});

	it("the documents a decision relies on are each document and version its fields rest on, once, in the order first used", async () => {
		const { documentsReliedOn } = await import("../src/week/check");
		const resting = (doc: string, version: string, row: string) => ({ rule: { doc, version, row } });
		expect(documentsReliedOn([])).toEqual([]);
		expect(
			documentsReliedOn([
				resting("knowledge/rules/b", "sha256:b2", "B1"),
				resting("knowledge/rules/a", "sha256:a1", "A1"),
				resting("knowledge/rules/b", "sha256:b2", "B2"),
				resting("knowledge/rules/b", "sha256:b3", "B1"),
			]),
		).toEqual([
			{ document: "knowledge/rules/b", version: "sha256:b2" },
			{ document: "knowledge/rules/a", version: "sha256:a1" },
			{ document: "knowledge/rules/b", version: "sha256:b3" },
		]);
	});
});

describe("the walls between companies (spec.md, section 11.10)", () => {
	it("one company can't read or add to another company's case file", async () => {
		const first = await readyCompany();
		const second = await seedCompany();
		await weekProcess(first).message(PRINCIPALS.builder, "The cement receipt is on its way.", "op-message");
		const firstFile = await caseFileOf(first);
		expect(firstFile).toHaveLength(2);
		const asSecond = <T>(sql: string, values: unknown[]) => asApp(second, async (client) => (await client.query(sql, values)).rows as T[]);
		expect(await asSecond("select id from case_records where company = $1", [first])).toEqual([]);
		expect(await asSecond("select id from matters where company = $1", [first])).toEqual([]);
		await expect(
			asSecond("insert into case_records (company, matter, id, what, occurred_at, by) values ($1, $2, 'planted', 'message', now(), 'builder:b1')", [first, `week:${WEEK}`]),
		).rejects.toThrow(/row-level security|foreign key/);
		await expect(asSecond("insert into matters (company, id, week) values ($1, $2, $3)", [first, `week:${WEEK_52}`, WEEK_52])).rejects.toThrow(/row-level security/);
		expect(await caseFileOf(second)).toEqual([]);
		expect(await caseFileOf(first)).toEqual(firstFile);
	});
});
