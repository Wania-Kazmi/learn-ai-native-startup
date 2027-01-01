// My co-founder's tests for the fixes of step 18's end-of-step review (24 December 2026). They sit
// outside my test/ and change none of my tests: mine to read, and to move into test/ if I keep
// them. This file: the worker for one checked week, with recorded model answers only
// (src/recorded.ts), on the `fake` adapter. Made-up data only.
import { abortAllDurableObjects, runInDurableObject } from "cloudflare:test";
import { exports } from "cloudflare:workers";
import { afterEach, describe, expect, it } from "vitest";
import { whereItStands } from "../src/process/case-file";
import type { CaseRecord, ProcessRecord } from "../src/process/records";
import { recordedReader } from "../src/recorded";
import { weekObjectName } from "../src/week-worker";
import { asOwner, PRINCIPALS, questions, seedCompany, workerOutcomes, workerSteps } from "../test/helpers/db";
import { loadFake } from "../test/helpers/fake";
import { until } from "../test/helpers/wait";
import { paperBytes, readerAnswer, WEEK, WEEK_FILE, weekCsv } from "../test/helpers/week";
import { importTheWeek, LONG, readings, review, script, sendBackDecisions, tokenOf, waitingApproval, weekWorker } from "../test/helpers/worker";

const loadHolds = async () => (await import("../src/testing/holds")).testHolds;

afterEach(async () => {
	(await loadFake().catch(() => undefined))?.reset();
	(await loadHolds().catch(() => undefined))?.reset();
});

// The papers whose readings Ledger Desk keeps for a company.
const keptReadings = (company: string) =>
	asOwner(async (client) => (await client.query("select paper from readings where company = $1 order by paper", [company])).rows.map((row) => row.paper as string));

describe("the last tool rounds (spec.md, section 7)", () => {
	// The approvals the company was asked for, whatever became of them.
	const approvalsOf = (company: string) =>
		asOwner(async (client) => (await client.query("select status from approvals where company = $1", [company])).rows.map((row) => row.status as string));

	it(
		"doesn't put the week to our reviewer in round 11, since it couldn't go back in this run: the run stops and no one is asked",
		async () => {
			const fake = await loadFake();
			const company = await seedCompany();
			const worker = await importTheWeek(company);
			// Nine rounds of looking, then checking the week (round 10), asking our reviewer (11) and
			// sending it back (12).
			const model = script([
				...Array.from({ length: 9 }, () => ({ call: "show_week" })),
				{ call: "check_week" },
				{ call: "request_approval" },
				{ call: "send_back_week" },
				{ say: "Sent back." },
			]);
			await worker.start("Check this week and ask our reviewer.", "op-late-approval");
			const result = await worker.result("op-late-approval");
			expect(result).toMatchObject({ status: "stopped" });
			expect(result.text).toMatch(/12/);
			expect(model.calls()).toBe(12);
			// What the model read after asking in round 11: why our reviewer wasn't asked.
			const answer = model.lastMessage(12);
			expect(answer).toMatchObject({ role: "toolResult", toolName: "request_approval", isError: true });
			expect(JSON.stringify(answer.content)).toMatch(/they aren't asked now/);
			expect(await approvalsOf(company)).toEqual([]);
			expect(fake.writes(company, "send_back_week")).toBe(0);
			expect(await sendBackDecisions(company)).toEqual([]);
			const steps = await workerSteps(company);
			expect(steps.filter((step) => step.tool === "request_approval")).toEqual([expect.objectContaining({ status: "error" })]);
			expect(steps.filter((step) => step.tool === "send_back_week")).toEqual([expect.objectContaining({ status: "error" })]);
			expect(await workerOutcomes(company)).toEqual([expect.objectContaining({ run: "op-late-approval", outcome: "stopped" })]);
		},
		LONG,
	);

	it(
		"can't send the week back in round 12, the last one, even approved in round 10: the run stops and nothing goes back",
		async () => {
			const fake = await loadFake();
			const company = await seedCompany();
			const worker = await importTheWeek(company);
			// Checking the week (round 9), asking our reviewer (10), one more look (11), and sending it
			// back (12).
			const model = script([
				...Array.from({ length: 8 }, () => ({ call: "show_week" })),
				{ call: "check_week" },
				{ call: "request_approval" },
				{ call: "show_week" },
				{ call: "send_back_week" },
				{ say: "Sent back." },
			]);
			await worker.start("Check this week and ask our reviewer.", "op-last-round");
			const approval = await waitingApproval(worker);
			expect((await review(tokenOf(approval.link), "approve")).status).toBe(200);
			const result = await worker.result("op-last-round");
			expect(result).toMatchObject({ status: "stopped" });
			expect(result.text).toMatch(/12/);
			expect(model.calls()).toBe(12);
			// The call was stopped before it reached the door: no decision, and no write.
			expect(fake.writes(company, "send_back_week")).toBe(0);
			expect(await sendBackDecisions(company)).toEqual([]);
			expect((await workerSteps(company)).filter((step) => step.tool === "send_back_week")).toEqual([expect.objectContaining({ status: "error" })]);
			expect(await workerOutcomes(company)).toEqual([expect.objectContaining({ run: "op-last-round", outcome: "stopped" })]);
		},
		LONG,
	);

	it(
		"still asks our reviewer in round 10 and sends the week back in round 11",
		async () => {
			const fake = await loadFake();
			const company = await seedCompany();
			const worker = await importTheWeek(company);
			const model = script([
				...Array.from({ length: 8 }, () => ({ call: "show_week" })),
				{ call: "check_week" },
				{ call: "request_approval" },
				{ call: "send_back_week" },
				{ say: "Sent back." },
			]);
			await worker.start("Check this week and ask our reviewer.", "op-round-11");
			const approval = await waitingApproval(worker);
			expect((await review(tokenOf(approval.link), "approve")).status).toBe(200);
			expect(await worker.result("op-round-11")).toMatchObject({ status: "done", text: "Sent back." });
			expect(model.calls()).toBe(12);
			expect(fake.writes(company, "send_back_week")).toBe(1);
		},
		LONG,
	);

	it(
		"says so when the week went back in round 11 and the run then reached its limit: stopped, and nothing more goes back",
		async () => {
			const fake = await loadFake();
			const company = await seedCompany();
			const worker = await importTheWeek(company);
			// The week goes back in round 11, and the model looks once more in round 12.
			const model = script([
				...Array.from({ length: 8 }, () => ({ call: "show_week" })),
				{ call: "check_week" },
				{ call: "request_approval" },
				{ call: "send_back_week" },
				{ call: "show_week" },
				{ say: "Sent back." },
			]);
			await worker.start("Check this week and ask our reviewer.", "op-sent-then-limit");
			const approval = await waitingApproval(worker);
			expect((await review(tokenOf(approval.link), "approve")).status).toBe(200);
			const result = await worker.result("op-sent-then-limit");
			expect(result).toMatchObject({ status: "stopped" });
			expect(result.text).toMatch(/Stopped after 12 tool rounds/);
			expect(result.text).toMatch(/The week 2026-W51 has already gone back to the builder, and nothing more goes back\./);
			expect(result.text).not.toMatch(/A person should look/);
			expect(model.calls()).toBe(12);
			expect(fake.writes(company, "send_back_week")).toBe(1);
			expect(await workerOutcomes(company)).toEqual([
				expect.objectContaining({ run: "op-sent-then-limit", outcome: "stopped", text: expect.stringMatching(/has already gone back/) }),
			]);
		},
		LONG,
	);
});

describe("what the case file says a week waits for (spec.md, section 11.9)", () => {
	// Added on 31 December 2026, from the review of steps 0 to 21.
	it("goes by which questions are open, not by how many: an answer to one that is settled counts for no other", () => {
		const record = (seq: number, what: string, body: Record<string, unknown>) =>
			({ seq, id: `r${seq}`, what, type: "claim", origin: "reported", body, occurredAt: seq, recordedAt: seq, by: PRINCIPALS.builder, supersedes: null }) as unknown as CaseRecord;
		const process = { id: "p", run: 1, state: "started", exportInAt: 1, sentEverythingAt: 1 } as unknown as ProcessRecord;
		const records = [record(1, "week_checked", { step: "check-1", outcome: "done", openQuestions: 2 }), record(2, "answer", { question: "field:L01:for" })];
		const waits = (open: string[]) => whereItStands({ week: WEEK, process, records, openQuestions: open.length, open, approvals: [] }).waitingFor;
		expect(waits(["field:L02:site"])).toMatch(/^the builder's answers/);
		expect(waits(["field:L01:for"])).toMatch(/^the week's second check/);
	});
});

// Each read takes trips of its own to the database. Found online on 1 January 2027, where opening a week took
// 13 seconds. The tools' side of it is in cofounder-tests/week-words.spec.ts.
describe("what the week's object reads to say which questions wait", () => {
	const withQuestions = async (company: string) => {
		const worker = await importTheWeek(company);
		script([{ call: "check_week" }, { say: "Checked." }]);
		await worker.start("Check this week.", `op-check-${company}`);
		expect(await worker.result(`op-check-${company}`)).toMatchObject({ status: "done" });
		return exports.WeekWorker.getByName(weekObjectName(company, WEEK));
	};

	it(
		"never the builder's own records, when only the questions' IDs are asked for",
		async () => {
			const fake = await loadFake();
			const company = await seedCompany();
			const week = await withQuestions(company);
			fake.cantRead(company, "made-up", 1);
			const waiting = await week.waitingQuestions();
			expect(waiting.length).toBeGreaterThan(0);
			// The one read that fails is still to come: these questions come without their payments.
			expect((await week.builderQuestions()).filter(({ line }) => line !== undefined)).toEqual([]);
			const questions = await week.builderQuestions();
			expect(questions.map(({ id }) => id)).toEqual(waiting);
			expect(questions.every(({ line }) => line !== undefined)).toBe(true);
		},
		LONG,
	);

	it(
		"the case file and the questions side by side",
		async () => {
			const company = await seedCompany();
			const week = await withQuestions(company);
			const asked: string[] = [];
			await runInDurableObject(week, async (object) => {
				let bothAsked = () => {};
				const together = new Promise<void>((resolve) => {
					bothAsked = resolve;
				});
				// Each answers only once both were asked, or never.
				const holdBack = (on: object, method: string) => {
					const methods = on as Record<string, (...given: unknown[]) => Promise<unknown>>;
					const answer = methods[method];
					methods[method] = async (...given) => {
						asked.push(method);
						if (asked.length === 2) bothAsked();
						await Promise.race([together, new Promise((_, reject) => setTimeout(() => reject(new Error(`Only ${asked.join(", ")} asked so far.`)), 500))]);
						return answer?.(...given);
					};
				};
				holdBack(object.process, "caseFile");
				holdBack(object.records, "weekQuestions");
				expect((await object.waitingQuestions()).length).toBeGreaterThan(0);
			});
			expect([...asked].sort()).toEqual(["caseFile", "weekQuestions"]);
		},
		LONG,
	);
});

describe("an outside service's own words never reach the model or an upload's answer", () => {
	// Words such as a database error might hold, naming a table: made up.
	const OUTSIDE = "connection to the made-up database failed at public.builder_bank_lines";

	it(
		"tells the model only that a tool couldn't finish now",
		async () => {
			const fake = await loadFake();
			const company = await seedCompany();
			const worker = await importTheWeek(company);
			fake.cantRead(company, OUTSIDE);
			const model = script([{ call: "show_week" }, { say: "The week can't be read now." }]);
			await worker.start("Look at the week.", "op-outside-words");
			expect(await worker.result("op-outside-words")).toMatchObject({ status: "done" });
			const answer = model.lastMessage(2);
			expect(answer).toMatchObject({ role: "toolResult", toolName: "show_week", isError: true });
			expect(JSON.stringify(answer.content)).toMatch(/show_week couldn't finish now/);
			expect(model.conversation(2)).not.toContain("builder_bank_lines");
		},
		LONG,
	);

	it("answers an upload the same way", async () => {
		const fake = await loadFake();
		const company = await seedCompany();
		fake.cantRead(company, OUTSIDE);
		const answer = await weekWorker(company).importWeek(PRINCIPALS.builder, weekCsv, WEEK_FILE, "op-upload-outside-words");
		expect(answer).toMatchObject({ status: "failed", reason: expect.stringMatching(/import_week couldn't finish now/) });
		expect(JSON.stringify(answer)).not.toContain("builder_bank_lines");
	});

	it(
		"still tells the model the door's own answer, in words",
		async () => {
			const company = await seedCompany();
			// No week imported: the door answers that there is none.
			const model = script([{ call: "request_approval" }, { say: "There is no week yet." }]);
			await weekWorker(company).start("Ask our reviewer.", "op-door-words");
			expect(await weekWorker(company).result("op-door-words")).toMatchObject({ status: "done" });
			const answer = model.lastMessage(2);
			expect(answer).toMatchObject({ role: "toolResult", toolName: "request_approval", isError: true });
			expect(JSON.stringify(answer.content)).toMatch(/request_approval failed: .*There is no week 2026-W51/);
		},
		LONG,
	);
});

describe("crashes (spec.md, section 8.1)", () => {
	it(
		"a crash right after the week goes back never sends it twice",
		async () => {
			const fake = await loadFake();
			const company = await seedCompany();
			const worker = await importTheWeek(company);
			const model = script([{ call: "check_week" }, { call: "request_approval" }, { call: "send_back_week" }, { say: "Sent back." }]);
			const held = fake.pause("send_back_week", "after-write");
			await worker.start("Check this week and ask our reviewer.", "op-sent-crash");
			const approval = await waitingApproval(worker);
			expect((await review(tokenOf(approval.link), "approve")).status).toBe(200);
			await until(() => held.reached(), "the week sent back, and the call held");
			await abortAllDurableObjects();
			expect(await weekWorker(company).result("op-sent-crash")).toMatchObject({ status: "done", text: "Sent back." });
			expect(fake.writes(company, "send_back_week")).toBe(1);
			// The rerun found the write by its key: it never sent it to the adapter again.
			expect(fake.keysSeen(company, "send_back_week")).toHaveLength(1);
			expect(await sendBackDecisions(company)).toHaveLength(1);
			expect(model.calls()).toBe(4);
		},
		LONG,
	);

	it(
		"a crash right after a paper is read, before its reading is recorded, never reads it again and records it once",
		async () => {
			const holds = await loadHolds();
			const company = await seedCompany();
			const worker = await importTheWeek(company);
			expect(await worker.addPaper(PRINCIPALS.builder, paperBytes("png", "cement"), "cement.png", "op-paper")).toMatchObject({ status: "added", paper: "P01" });
			// The receipt's total can't be read: one question.
			readings(readerAnswer({ total: { state: "unreadable", text: null } }));
			const readerCallsBefore = recordedReader.state.callCount;
			script([{ call: "read_papers" }, { say: "Read." }]);
			const held = holds.arm("reading:kept");
			await worker.start("Read the papers.", "op-read-crash");
			await until(() => held.reached(), "the paper read, and the tool held before it records the reading");
			expect(recordedReader.state.callCount - readerCallsBefore).toBe(1);
			expect(await keptReadings(company)).toEqual([]);
			await abortAllDurableObjects();
			expect(await weekWorker(company).result("op-read-crash")).toMatchObject({ status: "done", text: "Read." });
			// The rerun took the reading it had kept: the reader wasn't asked again.
			expect(recordedReader.state.callCount - readerCallsBefore).toBe(1);
			expect(await keptReadings(company)).toEqual(["P01"]);
			expect((await questions(company)).filter((question) => question.about.kind === "paper")).toEqual([
				{ week: WEEK, status: "open", about: { kind: "paper", paper: "P01", part: "total" } },
			]);
		},
		LONG,
	);
});
