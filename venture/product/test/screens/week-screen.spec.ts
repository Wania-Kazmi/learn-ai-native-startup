// The week's screen inside Claude and ChatGPT, on the server (docs/screens.md; step 22, instruction 3).
// My co-founder's draft of 30 December 2026, from my three choices that day. Made-up companies and people.
import { exports } from "cloudflare:workers";
import { runDurableObjectAlarm } from "cloudflare:test";
import { afterEach, describe, expect, it, vi } from "vitest";
import { asOwner, decisions, PRINCIPALS, seedCompany } from "../helpers/db";
import { ask, call, connect, type ListedTool, wordsOf } from "../helpers/connect";
import { by, memberSignedIn, type Person, send } from "../helpers/sign-in";
import { LINES, WEEK } from "../helpers/week";
import { importTheWeek, LONG, script, tokenOf } from "../helpers/worker";
import { caseRecords, weekWaitingForReview } from "../tenant/records";

interface Question {
	id: string;
	asks: string;
	payment?: { bankWords: string };
}
interface Screen {
	week: string;
	open: number;
	questions: Question[];
	payments: { bankWords: string; amount: string }[];
	draft: { question: string; words?: string; notSure?: true }[];
	canAnswer: boolean;
	canReview: boolean;
}

async function checkedWeek(company: string) {
	const worker = await importTheWeek(company);
	script([{ call: "check_week" }, { say: "Checked." }]);
	await worker.start("Check this week.", `op-check-${company}`);
	return worker;
}
const builderOf = (company: string) => memberSignedIn(company, PRINCIPALS.builder, "builder");
async function another(company: string, principal: string, role: "builder" | "viewer"): Promise<Person> {
	await asOwner((client) => client.query("insert into members (company, principal, role, active) values ($1, $2, $3, true)", [company, principal, role]));
	return memberSignedIn(company, principal, role);
}
async function screenOf(token: string): Promise<Screen> {
	const shown = await call(token, "list_open_questions", { week: WEEK });
	expect(shown.isError ?? false, wordsOf(shown)).toBe(false);
	return shown.structuredContent as unknown as Screen;
}
const first = (screen: Screen, at = 0): Question => {
	const question = screen.questions[at];
	if (question === undefined) throw new Error("The made-up week has no such question.");
	return question;
};
const answers = async (company: string) => (await caseRecords(company)).filter((record) => record.what === "answer");
afterEach(() => {
	vi.useRealTimers();
});
const sendId = () => crypto.randomUUID();

describe("the week's screen (docs/screens.md)", () => {
	it(
		"1. the screen's tool names its screen, and its text answer holds everything the screen shows",
		async () => {
			const a = await seedCompany();
			await checkedWeek(a);
			const token = await connect(await builderOf(a));
			const tools = (await ask<{ tools: ListedTool[] }>(token, "tools/list")).result?.tools ?? [];
			const uri = tools.find(({ name }) => name === "list_open_questions")?._meta?.ui?.resourceUri;
			expect(uri).toMatch(/^ui:\/\/ledger-desk\//);
			const shown = await call(token, "list_open_questions", { week: WEEK });
			const screen = shown.structuredContent as unknown as Screen;
			expect(screen.questions.length).toBeGreaterThan(0);
			expect(screen.payments.map(({ bankWords }) => bankWords)).toEqual(LINES.map(({ words }) => words));
			expect(screen).toMatchObject({ canAnswer: true, canReview: false, draft: [] });
			// Everything on the screen is in the words too, and the same work can be done without it.
			const words = wordsOf(shown);
			for (const { asks, id } of screen.questions) expect(words).toContain(JSON.stringify(asks).slice(1, -1)), expect(words).toContain(id);
			for (const { words: bank, amount } of LINES) expect(words).toContain(bank), expect(words).toContain(amount);
			const kept = await call(token, "record_answer", { week: WEEK, question: first(screen).id, words: "For house 2" });
			expect(kept.isError ?? false, wordsOf(kept)).toBe(false);
			expect((await screenOf(token)).questions.map(({ id }) => id)).not.toContain(first(screen).id);
		},
		LONG,
	);

	it("2. the screen is one self-contained page, with nobody's data in it and no address of its own", async () => {
		const a = await seedCompany();
		await checkedWeek(a);
		const token = await connect(await builderOf(a));
		const tools = (await ask<{ tools: ListedTool[] }>(token, "tools/list")).result?.tools ?? [];
		const uri = tools.find(({ name }) => name === "list_open_questions")?._meta?.ui?.resourceUri;
		interface Read {
			contents: { mimeType: string; text: string; _meta?: { ui?: { csp?: Record<string, string[]>; permissions?: unknown } } }[];
		}
		const page = (await ask<Read>(token, "resources/read", { uri })).result?.contents[0];
		expect(page?.mimeType).toBe("text/html;profile=mcp-app");
		expect(page?.text).toMatch(/^<!doctype html>/i);
		expect(page?.text).not.toMatch(/<(?:script|img|iframe)[^>]*\ssrc=|<link\b/i);
		for (const { words } of LINES) expect(page?.text).not.toContain(words);
		expect(page?.text).not.toContain(a);
		expect(Object.values(page?._meta?.ui?.csp ?? {}).flat()).toEqual([]);
		expect(page?._meta?.ui?.permissions).toBeUndefined();
	}, LONG);

	it(
		"3. hidden isn't protected: a viewer and our reviewer calling the screen's own tools are refused, and nothing is kept",
		async () => {
			const a = await seedCompany();
			await checkedWeek(a);
			const viewer = await connect(await another(a, "viewer:made-up", "viewer"));
			const reviewer = await connect(await memberSignedIn(a, PRINCIPALS.reviewer, "reviewer"));
			const seen = await screenOf(viewer);
			expect(seen).toMatchObject({ canAnswer: false, canReview: false, payments: [] });
			expect(seen.questions.some(({ payment }) => payment !== undefined)).toBe(false);
			// Nothing waits for our reviewer yet, so there is no review to open.
			expect(await screenOf(reviewer)).toMatchObject({ canAnswer: false, canReview: false });
			const question = first(seen).id;
			for (const token of [viewer, reviewer]) {
				expect((await call(token, "save_answer_draft", { week: WEEK, question, words: "House 2" })).isError).toBe(true);
				expect((await call(token, "send_answers", { week: WEEK, sendId: sendId(), answers: [{ question, words: "House 2" }] })).isError).toBe(true);
				expect((await screenOf(token)).draft).toEqual([]);
			}
			expect(await answers(a)).toEqual([]);
		},
		LONG,
	);

	it(
		"4. Send records each answer as the signed-in person, once however often the click arrives, and names no one else",
		async () => {
			const a = await seedCompany();
			await checkedWeek(a);
			const token = await connect(await builderOf(a));
			const screen = await screenOf(token);
			const given = { week: WEEK, sendId: sendId(), answers: [{ question: first(screen).id, words: "House 2" }, { question: first(screen, 1).id, notSure: true }] };
			for (const named of ["company", "user", "by"]) expect((await call(token, "send_answers", { ...given, [named]: "x" })).isError, named).toBe(true);
			const sent = await call(token, "send_answers", given);
			expect(sent.structuredContent, wordsOf(sent)).toMatchObject({ results: [{ status: "recorded" }, { status: "recorded" }], open: screen.open - 2 });
			expect((await call(token, "send_answers", given)).structuredContent).toMatchObject({ results: [{ status: "recorded" }, { status: "recorded" }] });
			const kept = await answers(a);
			expect(kept).toHaveLength(2);
			expect(kept.every((one) => one.by === PRINCIPALS.builder && one.origin === "reported")).toBe(true);
			// A screen left open doesn't put its old answer on top of one given elsewhere since.
			const later = first(screen, 3).id;
			await call(token, "record_answer", { week: WEEK, question: later, words: "House 3" });
			expect((await call(token, "send_answers", { week: WEEK, sendId: sendId(), answers: [{ question: later, words: "House 2" }] })).structuredContent).toMatchObject({ results: [{ status: "refused" }] });
			expect((await answers(a)).filter(({ body }) => body.question === later)).toHaveLength(1);
			// One that can't be kept is said to be so, and the others still are.
			const mixed = await call(token, "send_answers", { week: WEEK, sendId: sendId(), answers: [{ question: "no-such-question", words: "x" }, { question: first(screen, 2).id, words: "House 1" }] });
			expect(mixed.structuredContent).toMatchObject({ results: [{ question: "no-such-question", status: "refused" }, { status: "recorded" }] });
		},
		LONG,
	);

	it(
		"5. a person of company A can't load, draft on or answer company B's week",
		async () => {
			const a = await seedCompany();
			const b = await seedCompany();
			await checkedWeek(b);
			const tokenA = await connect(await builderOf(a));
			const question = first(await screenOf(await connect(await builderOf(b)))).id;
			const before = await caseRecords(b);
			const shown = await call(tokenA, "list_open_questions", { week: WEEK });
			expect(shown.isError).toBe(true);
			for (const { words } of LINES) expect(JSON.stringify(shown)).not.toContain(words);
			expect((await call(tokenA, "save_answer_draft", { week: WEEK, question, words: "x" })).isError).toBe(true);
			const sent = await call(tokenA, "send_answers", { week: WEEK, sendId: sendId(), answers: [{ question, words: "x" }] });
			expect(JSON.stringify(sent)).not.toContain('"recorded"');
			expect(await caseRecords(b)).toEqual(before);
		},
		LONG,
	);

	it(
		"6. a half-finished review waits in the person's own object, opens in another AI app, and nobody else reaches it",
		async () => {
			const a = await seedCompany();
			await checkedWeek(a);
			const person = await builderOf(a);
			const claude = await connect(person);
			const screen = await screenOf(claude);
			const [one, two] = [first(screen).id, first(screen, 1).id];
			expect((await call(claude, "save_answer_draft", { week: WEEK, question: one, words: "House 2, I th" })).isError ?? false).toBe(false);
			await call(claude, "save_answer_draft", { week: WEEK, question: one, words: "House 2, I think" });
			await call(claude, "save_answer_draft", { week: WEEK, question: two, notSure: true });
			expect(await answers(a)).toEqual([]);

			const chatgpt = await connect(person);
			expect((await screenOf(chatgpt)).draft).toEqual([
				{ question: one, words: "House 2, I think" },
				{ question: two, notSure: true },
			]);
			expect(wordsOf(await call(chatgpt, "list_open_questions", { week: WEEK }))).toMatch(/not sent/i);
			const colleague = await connect(await another(a, "builder:second", "builder"));
			expect((await screenOf(colleague)).draft).toEqual([]);
			// The object is named from the verified company and person.
			const { draftName } = await import("../../src/review-draft");
			expect(draftName(a, person.userId)).toBe(`org:${a}:user:${person.userId}`);

			// Emptied, it goes. Sent, it goes too.
			await call(chatgpt, "save_answer_draft", { week: WEEK, question: two });
			await call(chatgpt, "send_answers", { week: WEEK, sendId: sendId(), answers: [{ question: one, words: "House 2, I think" }] });
			expect((await screenOf(claude)).draft).toEqual([]);
			// Really gone, not only out of sight.
			const own = exports.ReviewDraft.getByName(draftName(a, person.userId));
			expect(await own.read(WEEK)).toEqual([]);
			// A draft whose question is answered in the chat goes at the next look.
			await call(claude, "save_answer_draft", { week: WEEK, question: two, words: "Old words" });
			await call(claude, "record_answer", { week: WEEK, question: two, words: "House 1" });
			await screenOf(claude);
			expect(await own.read(WEEK)).toEqual([]);
			// One left alone goes after 30 days, however often another is changed.
			const [three, four] = [first(screen, 2).id, first(screen, 3).id];
			await own.save(WEEK, { question: three, words: "Left alone" });
			vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 20 * 24 * 60 * 60 * 1000 });
			await own.save(WEEK, { question: four, words: "Newer" });
			vi.setSystemTime(Date.now() + 11 * 24 * 60 * 60 * 1000);
			expect(await runDurableObjectAlarm(own)).toBe(true);
			expect(await own.read(WEEK)).toEqual([{ question: four, words: "Newer" }]);
			vi.useRealTimers();
			// Only an open question of the week takes a draft.
			expect((await call(claude, "save_answer_draft", { week: WEEK, question: "no-such-question", words: "x" })).isError).toBe(true);
		},
		LONG,
	);

	it("7. what a screen receives never passes its budget, and it says what was left out", async () => {
		const { SCREEN_BUDGET_BYTES, withinBudget } = await import("../../src/screens/data");
		const bytes = (value: unknown) => new TextEncoder().encode(JSON.stringify(value)).length;
		const words = "سیمنٹ".repeat(60);
		const payment = { date: "2026-12-14", bankWords: words, direction: "out" as const, amount: "62500.00", currency: "PKR" };
		const questions = Array.from({ length: 30 }, (_, at) => ({ id: `q-${at}`, asks: words, reason: words, payment }));
		const payments = Array.from({ length: 100 }, (_, at) => ({ ...payment, id: `L${at}` }));
		const most = { week: WEEK, from: "2026-12-14", to: "2026-12-20", stands: "Being checked.", open: 45, questions, payments, paymentsLeftOut: 5, paymentsAre: "listed" as const, next: "", draft: questions.map(({ id }) => ({ question: id, words: "ض".repeat(500) })), canAnswer: true, canReview: false, page: "http://localhost/app" };
		expect(bytes(most)).toBeGreaterThan(SCREEN_BUDGET_BYTES);
		const kept = withinBudget(most);
		expect(bytes(kept)).toBeLessThanOrEqual(SCREEN_BUDGET_BYTES);
		expect(kept.open).toBe(45);
		expect(kept.payments.length + kept.paymentsLeftOut).toBe(105);
		expect(kept.draft.every(({ question }) => kept.questions.some(({ id }) => id === question))).toBe(true);
		const small = { ...most, questions: questions.slice(0, 2), payments: payments.slice(0, 2), draft: [] };
		expect(withinBudget(small)).toEqual(small);
	});

	it(
		"8. our reviewer's page gets the same week, only for the reviewer its link names, and reading decides nothing",
		async () => {
			const a = await seedCompany();
			const { worker, approval } = await weekWaitingForReview(a);
			const token = tokenOf(approval.link);
			const reviewer = await memberSignedIn(a, PRINCIPALS.reviewer, "reviewer");
			const shown = await by(reviewer, "/review/week", { body: { token } });
			expect(shown.status, await shown.clone().text()).toBe(200);
			const screen = (await shown.json()) as Screen;
			expect(screen).toMatchObject({ week: WEEK, canAnswer: false });
			expect(screen.payments.map(({ bankWords }) => bankWords)).toEqual(LINES.map(({ words }) => words));

			expect((await send("/review/week", { body: { token } })).status).toBe(401);
			const builder = await builderOf(a);
			expect((await by(builder, "/review/week", { body: { token } })).status).toBe(403);
			const b = await seedCompany();
			expect((await by(await memberSignedIn(b, PRINCIPALS.reviewer, "reviewer"), "/review/week", { body: { token } })).status).toBe(403);
			expect((await by(reviewer, "/review/week", { body: { token: `${token.slice(0, -4)}AAAA` } })).status).toBe(403);
			expect((await by(reviewer, "/review/week", { body: { token }, origin: "https://evil.example.test" })).status).toBe(403);
			expect((await worker.approvals()).map(({ status }) => status)).toEqual(["waiting"]);
			expect((await decisions(a)).filter(({ operation }) => operation === "send_back_week")).toEqual([]);
			// In the chat, the screen offers them the review page, and only them.
			expect((await screenOf(await connect(reviewer))).canReview).toBe(true);
			expect((await screenOf(await connect(builder))).canReview).toBe(false);
		},
		LONG,
	);
});
