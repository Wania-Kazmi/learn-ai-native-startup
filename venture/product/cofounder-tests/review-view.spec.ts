// What our reviewer reads before deciding a week (docs/screens.md; spec.md, section 13.5): every question no
// rule has settled, with the builder's answer, what is filled in for each payment and what that rests on,
// the papers as they were read and the builder's messages. My co-founder's tests, from its review of 31
// December 2026: until then the page said "No questions are open" once the builder had answered them all,
// though an answer settles nothing. Made-up people and payments.
import { afterEach, describe, expect, it } from "vitest";
import type { ForReviewer, WeekData } from "../src/screens/data";
import { forReviewer } from "../src/screens/for-review";
import { call, connect } from "../test/helpers/connect";
import { PRINCIPALS, seedCompany } from "../test/helpers/db";
import { loadFake } from "../test/helpers/fake";
import { by, memberSignedIn } from "../test/helpers/sign-in";
import { paperBytes, readerAnswer, WEEK } from "../test/helpers/week";
import { LONG, readings, script, tokenOf, waitingApproval, weekWorker } from "../test/helpers/worker";

afterEach(async () => (await loadFake()).reset());

const CEMENT = "CEMENT DEALER INV 2231";
const CSV = `Date,Description,Debit,Credit\n2026-12-14,${CEMENT},62500.00,\n2026-12-14,${CEMENT},62500.00,\n2026-12-15,OFFICE RENT DEC,45000.00,\n`;

// A made-up week that waits for our reviewer: two payments alike, one receipt, and the builder's words.
async function weekToDecide() {
	const company = await seedCompany();
	const week = weekWorker(company) as ReturnType<typeof weekWorker> & { builderQuestions(): Promise<{ id: string }[]>; reviewerWeek(principal: string): Promise<unknown> };
	expect(await week.importWeek(PRINCIPALS.builder, CSV, "week.csv", "op-import")).toMatchObject({ status: "imported", lines: 3 });
	expect(await week.addPaper(PRINCIPALS.builder, paperBytes("jpeg", "reviewed"), "cement.jpg", "op-paper")).toMatchObject({ status: "added" });
	readings(readerAnswer({ total: { state: "unsure", text: "62,500" }, supplier: { state: "clear", text: "Made-up Cement" } }));
	script([{ call: "read_papers" }, { call: "check_week" }, { call: "request_approval" }, { say: "Waiting for our reviewer." }]);
	await week.start("Check this week and ask our reviewer.", `op-review-${company}`);
	const approval = await waitingApproval(week);
	const reviewer = await memberSignedIn(company, PRINCIPALS.reviewer, "reviewer");
	const builder = await memberSignedIn(company, PRINCIPALS.builder, "builder");
	const shown = async () => {
		const response = await by(reviewer, "/review/week", { body: { token: tokenOf(approval.link) } });
		expect(response.status, await response.clone().text()).toBe(200);
		return (await response.json()) as WeekData & { review: ForReviewer };
	};
	return { company, week, builder, reviewer, shown };
}

describe("our reviewer's page", () => {
	it(
		"lists every question the builder answered as still open, with the answer, and what they wrote",
		async () => {
			const { week, builder, reviewer, shown } = await weekToDecide();
			const open = (await week.builderQuestions()).map(({ id }) => id);
			const [first, ...rest] = open;
			const say = (body: Record<string, unknown>) => by(builder, `/api/v1/weeks/${WEEK}/chat`, { body: { messageId: `msg-${crypto.randomUUID()}`, ...body } });
			expect((await say({ text: "House 2, the boundary wall.", answer: { question: first } })).status).toBe(200);
			for (const question of rest) expect((await say({ answer: { question, notSure: true } })).status).toBe(200);
			expect((await say({ text: "The second cement payment was for house 5." })).status).toBe(200);
			expect(await week.builderQuestions()).toEqual([]);

			const screen = await shown();
			expect(screen).toMatchObject({ open: open.length, stands: "Checked. Waiting for our reviewer.", canAnswer: false });
			expect(screen.questions.map(({ id }) => id).sort()).toEqual([...open].sort());
			expect(screen.review.answers[first!]).toEqual({ words: "House 2, the boundary wall." });
			expect(rest.every((question) => screen.review.answers[question]?.notSure === true)).toBe(true);
			expect(screen.review.messages).toEqual(["The second cement payment was for house 5."]);

			// Only for the reviewer, and never in what an AI app gets.
			const theirs = (await call(await connect(reviewer), "list_open_questions", { week: WEEK })).structuredContent;
			expect(theirs).toMatchObject({ open: 0 });
			expect(theirs).not.toHaveProperty("review");
			for (const other of [PRINCIPALS.builder, PRINCIPALS.founder, "reviewer:of-another-company"]) expect(await week.reviewerWeek(other)).toBeUndefined();
		},
		LONG,
	);

	it(
		"says what is filled in for each payment and what that rests on, what isn't known, and which payments look the same",
		async () => {
			const { shown } = await weekToDecide();
			const { payments, review } = await shown();
			const [cement, again, rent] = payments.map(({ id }) => review.payments?.[id]);
			expect([cement?.twin, again?.twin, rent?.twin]).toEqual([true, true, false]);
			for (const one of [cement, again, rent]) expect([...(one?.filled.map(({ field }) => field) ?? []), ...(one?.missing ?? [])].sort()).toEqual(["Category", "Site", "What for"]);
			// The tests' own made-up rules know the office's rent.
			expect(rent?.filled.length).toBeGreaterThan(0);
			expect(rent?.filled[0]?.restsOn).toMatch(/^“OFFICE RENT.*” in the bank's words, by the rule .+, version .+$/);
			expect(review.papers).toEqual([expect.objectContaining({ fileName: "cement.jpg", unsure: ["Total"] })]);
			expect(review.papers?.[0]?.read).toContainEqual({ part: "Supplier", words: "Made-up Cement" });
			expect(review.papers?.[0]?.read).toContainEqual({ part: "Total", words: "62,500" });
		},
		LONG,
	);

	it(
		"still shows the questions and the answers when the builder's records can't be read, and never says that no paper was sent",
		async () => {
			const { company, shown } = await weekToDecide();
			(await loadFake()).cantRead(company, "the made-up records can't be reached");
			const screen = await shown();
			expect(screen.open).toBeGreaterThan(0);
			expect(screen.paymentsAre).toBe("unavailable");
			expect(screen.review).toEqual({ answers: {}, messages: [] });
		},
		LONG,
	);

	it("tells a paper nobody has read yet from one that holds nothing readable", () => {
		const blank = { state: "unreadable" as const, text: null };
		const reading = { kind: blank, supplier: blank, number: blank, date: blank, total: blank, tax: blank, currency: blank };
		const paper = (id: string, fileName: string) => ({ paper: id, fileName, mediaType: "image/jpeg" as const, sha256: "0".repeat(64), size: 1 });
		const view = { week: WEEK, import: { fingerprint: "", control: {} as never }, sentBack: false, lines: [], fields: [], papers: [paper("P01", "dark.jpg"), paper("P02", "new.jpg")] };
		expect(forReviewer(view, [{ paper: "P01", reading }], []).papers).toEqual([
			{ fileName: "dark.jpg", read: [], unsure: ["Kind", "Supplier", "Number", "Date", "Total", "Tax", "Currency"] },
			{ fileName: "new.jpg", read: [], unsure: [], notRead: true },
		]);
	});
});
