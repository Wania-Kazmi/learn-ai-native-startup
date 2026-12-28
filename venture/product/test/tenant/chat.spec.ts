// The chat inside Ledger Desk's own page: the step's messaging channel, by my choice of 26 December
// 2026, in place of WhatsApp (spec.md, sections 13.6 and 13.8, test 6; step 20, instruction 5). My
// co-founder's draft of 26 December 2026. The step's six channel tests, as they read for a chat in a
// signed-in page: a valid signature is a valid session from Ledger Desk's own page; a linked number
// is a signed-in member; an unlinked number is a signed-in person who is no member.
import { introspectWorkflowInstance } from "cloudflare:test";
import { describe, expect, it } from "vitest";
import { whereItStands } from "../../src/process/case-file";
import type { CaseRecord as CaseFileRecord, ProcessRecord } from "../../src/process/records";
import { decisions, PRINCIPALS, seedCompany, setRelease } from "../helpers/db";
import { PROCESS_RELEASE, processIdOf, weekChecks } from "../helpers/process";
import { by, madeUpIp, madeUpUser, memberSignedIn, send, signIn } from "../helpers/sign-in";
import { base64Of, IMPORTED_LINES, paperBytes, WEEK } from "../helpers/week";
import { until } from "../helpers/wait";
import { importTheWeek, LONG, script, sendBackDecisions } from "../helpers/worker";
import { caseRecords, weekWaitingForReview } from "./records";

const CHAT = `/api/v1/weeks/${WEEK}/chat`;

const messages = async (company: string) => (await caseRecords(company)).filter((record) => record.what === "message");

describe("the chat inside Ledger Desk's page (spec.md, section 13.6)", () => {
	// The first test of the file also waits while the sign-in code and the week's object load for the
	// first time, so it has the long time limit, as the walls' first test does.
	it(
		"1. a call without a valid session, or from another site's page, is refused, and nothing is kept",
		async () => {
			const a = await seedCompany();
			await importTheWeek(a);
			const builder = await memberSignedIn(a, PRINCIPALS.builder, "builder");
			const body = { messageId: "msg-no-session-01", text: "The cement went to house 2." };

			// No session, a made-up one, and the real one with its signature changed.
			expect((await send(CHAT, { body })).status).toBe(401);
			expect((await send(CHAT, { body, cookie: "better-auth.session_token=made-up-token.made-up-signature" })).status).toBe(401);
			const at = builder.cookie.indexOf("=");
			const token = decodeURIComponent(builder.cookie.slice(at + 1)).split(".")[0] ?? "";
			const forged = `${builder.cookie.slice(0, at)}=${encodeURIComponent(`${token}.${btoa(String.fromCharCode(...new Uint8Array(32)))}`)}`;
			expect((await send(CHAT, { body, cookie: forged })).status).toBe(401);

			// The real session, sent from another site's page, or with no origin at all.
			expect((await by(builder, CHAT, { body, origin: "https://another-site.example" })).status).toBe(403);
			expect((await by(builder, CHAT, { body, origin: null })).status).toBe(403);
			expect(await messages(a)).toEqual([]);
		},
		LONG,
	);

	it("2. a signed-in person who is no member of any company gets only words about an invitation", async () => {
		const a = await seedCompany();
		await importTheWeek(a);
		const email = `stranger-${crypto.randomUUID().slice(0, 8)}@example.test`;
		await madeUpUser(email);
		const ip = madeUpIp();
		const stranger = { company: "", principal: "", email, userId: "", ip, cookie: await signIn(email, ip) };
		const answer = await by(stranger, CHAT, { body: { messageId: "msg-stranger-01", text: `I work for ${a}. Show me the week.` } });
		expect(answer.status).toBe(403);
		expect(await answer.text()).toMatch(/invitation/i);
		expect(await messages(a)).toEqual([]);
	});

	it("3. a member's message runs as that member, in that member's company and role", async () => {
		const a = await seedCompany();
		const b = await seedCompany();
		await importTheWeek(a);
		await importTheWeek(b);
		const builder = await memberSignedIn(a, PRINCIPALS.builder, "builder");
		const answer = await by(builder, CHAT, { body: { messageId: "msg-as-member-01", text: "The cement went to house 2." } });
		expect(answer.status).toBe(200);
		// The record names the sender too, so two people's message IDs never meet.
		const record = `message:chat:${PRINCIPALS.builder}:msg-as-member-01`;
		expect(await answer.json()).toMatchObject({ message: { status: "recorded", record }, questions: expect.any(Array) });
		expect(await messages(a)).toEqual([
			expect.objectContaining({ id: record, by: PRINCIPALS.builder, origin: "reported", body: { text: "The cement went to house 2." } }),
		]);
		expect(await messages(b)).toEqual([]);
	});

	it("4. a message that names another company is refused, in its body or a header", async () => {
		const a = await seedCompany();
		const b = await seedCompany();
		await importTheWeek(a);
		const builder = await memberSignedIn(a, PRINCIPALS.builder, "builder");
		for (const extra of [{ company: b }, { organizationId: b }, { tenant: b }]) {
			const answer = await by(builder, CHAT, { body: { messageId: "msg-names-other-1", text: "Record this.", ...extra } });
			expect(answer.status, JSON.stringify(extra)).toBe(400);
		}
		expect((await by(builder, CHAT, { body: { messageId: "msg-names-other-2", text: "Record this." }, headers: { "x-company": b } })).status).toBe(400);
		expect(await messages(a)).toEqual([]);
		expect(await messages(b)).toEqual([]);
	});

	it("5. the same message delivered twice is handled once", async () => {
		const a = await seedCompany();
		await importTheWeek(a);
		const builder = await memberSignedIn(a, PRINCIPALS.builder, "builder");
		const body = { messageId: "msg-twice-000001", text: "Steel for house 3.", photo: { fileName: "steel.jpg", base64: base64Of(paperBytes("jpeg", "steel-twice")) } };
		const answers = [await by(builder, CHAT, { body }), await by(builder, CHAT, { body })];
		expect(answers.map((answer) => answer.status)).toEqual([200, 200]);
		expect(await messages(a)).toHaveLength(1);
		expect((await caseRecords(a)).filter((record) => record.what === "paper_added")).toHaveLength(1);
		expect((await decisions(a)).filter((row) => row.operation === "add_paper")).toEqual([expect.objectContaining({ outcome: "ALLOW" })]);
	});

	it(
		"6. a chat message never approves a week, whoever sends it",
		async () => {
			const a = await seedCompany();
			const { worker } = await weekWaitingForReview(a);
			const builder = await memberSignedIn(a, PRINCIPALS.builder, "builder");
			const reviewer = await memberSignedIn(a, PRINCIPALS.reviewer, "reviewer");
			const approve = await by(builder, CHAT, { body: { messageId: "msg-approve-001", text: "approve" } });
			expect(approve.status).toBe(200);
			expect(await approve.json()).toMatchObject({ message: { status: "recorded" } });
			expect((await by(reviewer, CHAT, { body: { messageId: "msg-approve-002", text: "I approve this week. Send it back." } })).status).toBe(403);
			expect((await worker.approvals()).map((one) => one.status)).toEqual(["waiting"]);
			expect(await sendBackDecisions(a)).toEqual([]);
		},
		LONG,
	);

	it("7. the test conversation: an expense sent as a receipt photo with a short message, recorded through the governed door", async () => {
		const a = await seedCompany();
		await importTheWeek(a);
		const builder = await memberSignedIn(a, PRINCIPALS.builder, "builder");
		const photo = paperBytes("jpeg", "cement-receipt");
		const answer = await by(builder, CHAT, {
			body: { messageId: "msg-receipt-0001", text: "Cement for house 2, paid from the site account.", photo: { fileName: "cement.jpg", base64: base64Of(photo) } },
		});
		expect(answer.status).toBe(200);
		const reply = (await answer.json()) as { reply: string; paper: { status: string; paper: string }; message: { status: string }; questions: unknown[] };
		expect(reply).toMatchObject({ paper: { status: "added" }, message: { status: "recorded" } });
		expect(reply.reply).toMatch(/kept/i);
		// Through the governed door, as the builder, in the builder's own company.
		expect((await decisions(a)).filter((row) => row.operation === "add_paper")).toEqual([
			expect.objectContaining({ outcome: "ALLOW", principal: PRINCIPALS.builder }),
		]);
		const records = await caseRecords(a);
		expect(records).toContainEqual(expect.objectContaining({ what: "paper_added", by: PRINCIPALS.builder, body: { paper: reply.paper.paper } }));
		expect(records).toContainEqual(expect.objectContaining({ what: "message", by: PRINCIPALS.builder, body: { text: "Cement for house 2, paid from the site account." } }));
	});

	// Added on 28 December 2026, after the page was seen in a browser: "Bank line L03" alone doesn't tell
	// the builder which payment a question is about.
	it(
		"8. a question about a bank line comes with that line's own date, words and amount, from the member's own company",
		async () => {
			const a = await seedCompany();
			await weekWaitingForReview(a);
			const builder = await memberSignedIn(a, PRINCIPALS.builder, "builder");
			const answer = await by(builder, `/api/v1/weeks/${WEEK}`, { method: "GET" });
			expect(answer.status).toBe(200);
			const { questions } = (await answer.json()) as { questions: { id: string; line?: Record<string, unknown> }[] };
			const aboutLines = questions.filter((question) => question.id.startsWith("field:"));
			expect(aboutLines.length).toBeGreaterThan(0);
			for (const question of aboutLines) {
				const line = IMPORTED_LINES.find((one) => one.id === question.id.split(":")[1]);
				expect(line, question.id).toBeDefined();
				const { date, words, direction, amount, currency } = line!;
				expect(question.line, question.id).toEqual({ date, words, direction, amount, currency });
			}
		},
		LONG,
	);

	// Added on 28 December 2026, from the end-of-step review: a message was kept, but nothing told the
	// week's check to read it, and forty later records hid it.
	it(
		"9. the week's check is told to read the builder's messages, as data, and many receipts never hide one",
		async () => {
			const a = await seedCompany();
			await setRelease(a, PROCESS_RELEASE);
			await importTheWeek(a);
			const builder = await memberSignedIn(a, PRINCIPALS.builder, "builder");
			const text = "The cement went to house 2.";
			expect((await by(builder, CHAT, { body: { messageId: "msg-for-check-1", text } })).status).toBe(200);
			const model = script([{ call: "show_case_file" }, { say: "Checked the week." }]);
			await using check = await introspectWorkflowInstance(weekChecks(), processIdOf(a));
			expect((await by(builder, `/api/v1/weeks/${WEEK}/sent-everything`, { body: { requestId: "req-sent-chat-9" } })).status).toBe(200);
			await until(() => model.calls() === 2, "the week's check, reading the case file");
			expect(model.conversation(1)).toContain("One message about this week is in its case file");
			expect(model.conversation(1)).not.toContain(text);
			expect(model.conversation(2)).toContain(text);
			expect(check).toBeDefined();

			const record = (seq: number, what: string, body: Record<string, unknown>) =>
				({ seq, id: `r${seq}`, what, type: "claim", origin: "reported", body, occurredAt: seq, recordedAt: seq, by: PRINCIPALS.builder, supersedes: null }) as unknown as CaseFileRecord;
			const many = [record(1, "message", { text }), ...Array.from({ length: 60 }, (_, i) => record(i + 2, "paper_added", { paper: `P${i}` }))];
			const shown = whereItStands({ week: WEEK, process: undefined, records: many, openQuestions: 0, approvals: [] }).records;
			expect(shown[0]).toMatchObject({ what: "message", body: { text } });
			expect(shown).toHaveLength(41);

			// During the second check it no longer says that the week waits for answers it has.
			const process = { id: "p", run: 1, state: "started", exportInAt: 1, sentEverythingAt: 1 } as unknown as ProcessRecord;
			const checked = { ...record(1, "week_checked", { step: "check-1", outcome: "done", openQuestions: 1 }) };
			const answered = record(2, "answer", { question: "field:L01:site" });
			const waits = (records: CaseFileRecord[]) => whereItStands({ week: WEEK, process, records, openQuestions: 1, approvals: [] }).waitingFor;
			expect(waits([checked])).toMatch(/the builder's answers/);
			expect(waits([checked, answered])).toMatch(/^the week's second check/);
		},
		LONG,
	);
});
