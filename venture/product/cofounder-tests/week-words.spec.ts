// What the connector's tools say about a week (docs/mcp-tools.md; docs/screens.md): until when it waits,
// what an answer given now is still worth, and what they say when the builder's records can't be read. My
// co-founder's tests of 31 December 2026, from the last look at that day's own fixes: each failed before
// its fix. Made-up records stand in for the week's object, so each case is one line.
import { describe, expect, it } from "vitest";
import type { DraftAnswer, WeekData } from "../src/screens/data";
import type { ListedWeek } from "../src/process/records";
import { type AskedQuestion, type AskedWeek, type BankWeek, getReceiptUploadLink, getWeekStatus, listWeeks, type PersonContext, showWeekScreen } from "../src/tools/for-people";
import { saveAnswerDraft, sendAnswers } from "../src/tools/for-the-screen";

const NOW = Date.parse("2026-12-31T10:00:00Z");
const HOUR = 60 * 60 * 1000;
const WEEK = "2026-W51";
const line = { id: "L01", date: "2026-12-14", words: "CEMENT DEALER INV 2231", direction: "out", amount: "62500.00", currency: "PKR" } as const;
const books = (sentBack = false): BankWeek => ({ status: "read", readAt: NOW, sentBack, lines: [line], fields: [] });
const question = (id: string): AskedQuestion => ({ id, reason: "no approved rule covers this payment yet", asks: "Which site was it for?", line });
const ONE = [question("field:L01:site")];

type Process = NonNullable<Awaited<ReturnType<AskedWeek["processState"]>>>;
interface Made {
	process?: Partial<Process>;
	open?: AskedQuestion[];
	unsettled?: number;
	review?: "waiting" | "approved" | "rejected";
	bankWeek?: () => Promise<BankWeek>;
	role?: PersonContext["role"];
}
// By default: a week whose check is under way, with one question open, and nobody asked to review it.
function made({ process = {}, open = ONE, unsettled = open.length, review, bankWeek = async () => books(), role = "builder" }: Made = {}): PersonContext {
	const asked: AskedWeek = {
		processState: async () => ({ state: "started", stateAt: NOW - HOUR, exportInAt: 1, sentEverythingAt: 1, answersAwaitedAt: null, answersIn: false, ...process }),
		builderQuestions: async () => open,
		waitingQuestions: async () => open.map(({ id }) => id),
		unsettled: async () => unsettled,
		approvals: async () => (review === undefined ? [] : [{ reviewer: "reviewer:r1", status: review, expiresAt: NOW + HOUR, link: "/review?token=made-up" }]),
		bankWeek,
	};
	return {
		company: "made-up",
		principal: `${role}:made-up`,
		role,
		week: WEEK,
		asked,
		weeks: async () => [],
		receiptLink: async () => ({ link: "https://ledger-desk.example.test/app/receipt?token=made-up", expiresAt: NOW + HOUR }),
		address: (path) => `https://ledger-desk.example.test${path}`,
		now: () => NOW,
		drafts: { read: async () => [], save: async () => undefined, sent: async () => undefined },
		record: async () => ({ status: "recorded" }),
		firstKept: async () => NOW,
		work: { companyName: "Made-up Homes", start: async () => ({ status: "refused", reason: "no test here starts a check" }), ofTheWeek: async () => undefined, byHandle: async () => undefined },
	};
}
const shown = async (context: PersonContext) => {
	const answer = await showWeekScreen(context);
	expect(answer.isError, answer.text).toBeUndefined();
	return { text: answer.text, data: answer.data as unknown as WeekData };
};
const statusOf = async (context: PersonContext) => {
	const answer = await getWeekStatus.ask({}, context);
	expect(answer.isError, answer.text).toBeUndefined();
	return { text: answer.text, next: String(answer.data?.next), stands: String(answer.data?.stands) };
};
const cantBeRead = [
	["fails", async (): Promise<BankWeek> => Promise.reject(new Error("The builder's records can't be reached."))],
	["is answered with no evidence store", async (): Promise<BankWeek> => ({ status: "unavailable" })],
] as const;

describe("while the week waits for answers, and after", () => {
	const OVER = "The wait for answers is over: Ledger Desk checks the week with the answers it has, and our reviewer gets it next.";
	const MAY_NOT = " You can still answer: your words are kept with the week's records, but this check may not read them.";

	it("says until when, only while it waits", async () => {
		const { data, text } = await shown(made({ process: { answersAwaitedAt: NOW - HOUR } }));
		expect(data.answerBy).toBe(new Date(NOW + 47 * HOUR).toISOString());
		expect(data.next).toBe("After two days at most, the week's check goes on with the answers it has.");
		expect(text).toContain(`${data.next} The wait ends at ${data.answerBy}.`);
	});

	it.each([
		["the two days are over", { answersAwaitedAt: NOW - 49 * HOUR }],
		// The last answer ended the wait, and the check after it asked something new.
		["every answer had come in", { answersAwaitedAt: NOW - HOUR, answersIn: true }],
	])("promises no wait once %s, though our reviewer isn't asked yet", async (_when, process) => {
		const builder = await shown(made({ process }));
		expect(builder.data).not.toHaveProperty("answerBy");
		expect(builder.data.next).toBe(OVER + MAY_NOT);
		expect(builder.text).toContain(OVER + MAY_NOT);
		expect((await shown(made({ process, role: "viewer" }))).data.next).toBe(OVER);
		// With nothing left to answer, nobody is told how to.
		expect((await shown(made({ process, open: [], unsettled: 0 }))).data.next).toBe(OVER);
	});

	it("a week that never waited isn't said to have stopped waiting", async () => {
		expect((await shown(made())).data.next).toBe("More questions may come from the week's check.");
		expect((await shown(made({ process: { state: "waiting", answersAwaitedAt: null } }))).data.next).not.toContain("wait for answers is over");
	});
});

describe("how many questions have no answer, and how many aren't settled", () => {
	it("counts the answered ones while others still wait, on the screen and in the words", async () => {
		const { data, text } = await shown(made({ open: ONE, unsettled: 6 }));
		expect(data).toMatchObject({ open: 1, answered: 5 });
		expect(data.next).toMatch(/ 5 answered questions aren't settled yet: an answer fills nothing in by itself\.$/);
		expect(text).toMatch(/^1 question waits for an answer in 2026-W51\./);
		expect((await shown(made({ open: [question("a"), question("b")] }))).text).toMatch(/^2 questions wait for an answer in 2026-W51\./);
		expect((await shown(made())).data).not.toHaveProperty("answered");
	});

	it("a question with an answer is never called closed by the week's status", async () => {
		const { text } = await statusOf(made({ open: [], unsettled: 21 }));
		expect(text).toContain("0 questions without an answer.");
		expect(text).not.toContain("open question");
	});
});

// My co-founder's tests of 2 January 2027, with step 23: a check can start from the chat now, and a week that
// stopped because somebody left says so.
describe("a week whose check hasn't started", () => {
	const ready = { state: "waiting", sentEverythingAt: null } as const;

	it("tells a builder that they can start it in the chat or on the page, and anyone else that the builder does", async () => {
		const builder = await statusOf(made({ process: ready, open: [] }));
		expect(builder.next).toMatch(/^Send any receipts, then start the week's check: use start_week_check, or press "I've sent everything" on Ledger Desk's page: https:/);
		for (const role of ["viewer", "reviewer", "founder"] as const) {
			const { next } = await statusOf(made({ process: ready, open: [], role }));
			expect(next, role).toMatch(/^The builder sends any receipts, then starts the week's check: in their own AI app, or with "I've sent everything" on Ledger Desk's page: https:/);
			// A tool they may not use is never named to them.
			expect(next, role).not.toContain("start_week_check");
		}
		// The screen has no tool to start one, so it names none.
		const { data } = await shown(made({ process: ready, open: [] }));
		expect(data.next).toBe(`Questions come from the week's check. It starts once the builder says that everything is sent: in a chat, or with "I've sent everything" on Ledger Desk's page.`);
	});

	// Its start is recorded, and its Workflow isn't made yet: the job says "about to start" then, and so does the status.
	it("is never said to be under way while its start is only recorded", async () => {
		const recorded = { state: "starting" } as const;
		const status = await statusOf(made({ process: recorded, open: [] }));
		expect(status.stands).toBe("The check is about to start.");
		expect(status.text).toContain(`${WEEK}: The check is about to start.`);
		expect((await shown(made({ process: recorded, open: [] }))).data.stands).toBe("The check is about to start.");
		for (const said of [status.text, (await shown(made({ process: recorded, open: [] }))).text]) expect(said).not.toMatch(/Being checked|is checking/);
		// Once it is made, it is.
		expect((await statusOf(made({ open: [] }))).stands).toBe("Being checked. A reviewer approves it before anything goes back.");
	});
});

// Found online on 2 January 2027: asked "is the check done?", ChatGPT had the job and said yes, and Claude read the
// week's status, "Being checked", and said not yet. Both meant a week that waits for answers.
describe("a week that waits for the builder's answers", () => {
	const WAITS = "Ledger Desk has been through it once and waits for the builder's answers. Then it is checked again, and a reviewer approves it before anything goes back.";

	it("says so in the status, in the list and on the screen, and only while it waits", async () => {
		const waiting = { answersAwaitedAt: NOW - HOUR } as const;
		expect((await statusOf(made({ process: waiting }))).stands).toBe(WAITS);
		expect((await shown(made({ process: waiting }))).data.stands).toBe(WAITS);
		const listed = async (more: Partial<ListedWeek>) => {
			const week: ListedWeek = { week: WEEK, state: "started", exportIn: true, sentEverything: true, waits: true, openQuestions: 2, ...more };
			const { weeks } = (await listWeeks.ask({}, { ...made(), weeks: async () => [week] })).data as { weeks: { stands: string }[] };
			return weeks[0]?.stands;
		};
		expect(await listed({})).toBe(WAITS);

		const CHECKED_NOW = "Being checked. A reviewer approves it before anything goes back.";
		for (const over of [{ answersAwaitedAt: NOW - 49 * HOUR }, { ...waiting, answersIn: true }, { answersAwaitedAt: null }]) expect((await statusOf(made({ process: over }))).stands, JSON.stringify(over)).toBe(CHECKED_NOW);
		expect(await listed({ waits: false })).toBe(CHECKED_NOW);
		// With no question left, or once our reviewer has it, nobody waits for the builder.
		expect(await listed({ openQuestions: 0 })).toBe(CHECKED_NOW);
		expect((await statusOf(made({ process: waiting, review: "waiting" }))).stands).toMatch(/reviewer/);
		expect((await statusOf(made({ process: waiting, review: "waiting" }))).stands).not.toBe(WAITS);

		// A receipt's question can wait though the worker's run made no check: then none of them says that it did.
		const NOT_YET = "Not checked yet. Ledger Desk waits for the builder's answers, then checks it, and a reviewer approves it before anything goes back.";
		const unmade = { ...waiting, made: false } as const;
		expect((await statusOf(made({ process: unmade }))).stands).toBe(NOT_YET);
		expect((await shown(made({ process: unmade }))).data.stands).toBe(NOT_YET);
		expect(await listed({ made: false })).toBe(NOT_YET);
		expect(await listed({ made: false, waits: false })).toBe(CHECKED_NOW);
	});
});

describe("a week that stopped", () => {
	const WHY = "The builder who started this check is no longer a builder here.";
	const STOPPED = "Stopped on something a person must look at.";

	it("says why where there are words for it, in the status and on the screen, and only the state where there are none", async () => {
		const blocked = { state: "blocked", why: WHY } as const;
		expect((await statusOf(made({ process: blocked }))).stands).toBe(`${STOPPED} ${WHY}`);
		expect((await statusOf(made({ process: blocked }))).text).toContain(`${WEEK}: ${STOPPED} ${WHY}`);
		expect((await shown(made({ process: blocked }))).data.stands).toBe(`${STOPPED} ${WHY}`);
		expect((await statusOf(made({ process: { state: "blocked" } }))).stands).toBe(STOPPED);
		expect((await shown(made({ process: { state: "blocked" } }))).data.stands).toBe(STOPPED);
	});

	// One of the reasons is that the company has no reviewer, so nobody is sent to "Ledger Desk's reviewer".
	it("sends nobody to a reviewer who may not be there: they ask Ledger Desk, and whoever sees to it is told to look", async () => {
		const reasons = [WHY, "The reviewer who was asked is no longer a reviewer here.", "The company has no reviewer in Ledger Desk.", undefined];
		for (const why of reasons) {
			const process = { state: "blocked", ...(why === undefined ? {} : { why }) } as const;
			for (const role of ["builder", "viewer"] as const) {
				const { next, text } = await statusOf(made({ process, role }));
				expect(next, `${role}: ${why}`).toBe("Ask Ledger Desk about this week: a person there must look at it.");
				expect(text, `${role}: ${why}`).not.toMatch(/Ask Ledger Desk's reviewer/);
			}
			for (const role of ["reviewer", "founder"] as const) expect((await statusOf(made({ process, role }))).next, `${role}: ${why}`).toBe("Look at this week: its check ended without sending it back.");
		}
	});
});

describe("a week our reviewer has decided", () => {
	it("is never said to be still with them once they approved it", async () => {
		const APPROVED = "Our reviewer approved this week. If it hasn't gone back within a day, a person at Ledger Desk must look at it.";
		for (const state of ["waiting", "started"] as const) {
			const { data } = await shown(made({ process: { state }, review: "approved" }));
			expect(data.stands).toBe("Approved by our reviewer.");
			expect(data.next).toBe(`${APPROVED} You can still answer: your words are kept with the week's records, but this check won't read them.`);
			expect((await shown(made({ process: { state }, review: "approved", role: "viewer" }))).data.next).toBe(APPROVED);
		}
		expect((await shown(made({ review: "waiting" }))).data.next).toMatch(/^This week's check is done, and our reviewer has it\./);
	});

	// On step 18's release, only the bank week says whether an approved week went back.
	it.each(cantBeRead)("on step 18's release, still gives its questions when reading its bank lines %s, and claims nothing it can't know", async (_how, bankWeek) => {
		for (const role of ["builder", "viewer"] as const) {
			const { data } = await shown(made({ process: { state: "waiting" }, review: "approved", bankWeek, role }));
			expect(data.questions).toHaveLength(1);
			expect(data.next).not.toMatch(/reviewer has it|check is over/);
			const status = await statusOf(made({ process: { state: "waiting" }, review: "approved", bankWeek, role }));
			expect(status.next).toBe("Ledger Desk can't tell right now whether this week went back. Ask again in a moment.");
			expect(status.stands).toBe("Approved by our reviewer.");
		}
		const link = await getReceiptUploadLink.ask({}, made({ process: { state: "waiting" }, review: "approved", bankWeek }));
		expect(link.text).toBe("Ledger Desk can't tell right now whether 2026-W51 went back, so it can't take a receipt for it. Ask again in a moment.");
		expect(link.isError).toBe(true);
	});

	it("on step 18's release, says that it went back when its bank week does", async () => {
		const context = made({ process: { state: "waiting" }, review: "approved", bankWeek: async () => books(true) });
		expect((await shown(context)).data).toMatchObject({ stands: "Checked, approved and sent back.", next: expect.stringMatching(/^This week's check is over\./) });
	});
});

describe("answers sent from the screen", () => {
	const send = (context: PersonContext, answers: DraftAnswer[] = [{ question: "field:L01:site", words: "House 2" }]) => sendAnswers.ask({ sendId: "made-up-send-05", answers }, context);

	it("say in their data too when no check will read them, for the screen shows only the data", async () => {
		const recorded = { question: "field:L01:site", status: "recorded" };
		expect((await send(made({ review: "waiting" }))).data?.results).toEqual([{ ...recorded, late: true }]);
		expect((await send(made({ process: { state: "sent-back" } }))).data?.results).toEqual([{ ...recorded, late: true }]);
		expect((await send(made())).data?.results).toEqual([recorded]);
		// Nothing was recorded, so there is nothing no check will read.
		const closed = await send({ ...made({ review: "waiting" }), record: async () => ({ status: "refused", reason: "Closed." }) });
		expect(closed.data?.results).toEqual([{ ...recorded, status: "refused", reason: "Closed." }]);
	});

	// Our reviewer was asked at NOW - 23 hours: a link works for 24, and this one ends in an hour.
	it("sent again after a lost reply, are late only if they were first kept once the checks were over", async () => {
		const [site, date] = [{ question: "field:L01:site", words: "House 2" }, { question: "field:L01:category", words: "Cement" }];
		const firstKept = async ({ question }: DraftAnswer) => (question === site.question ? NOW - 24 * HOUR : NOW);
		const again = { ...made({ review: "waiting" }), firstKept };
		const { text, data } = await send(again, [site, date]);
		expect(data?.results).toEqual([{ question: site.question, status: "recorded" }, { question: date.question, status: "recorded", late: true }]);
		expect(text).toMatch(/1 of them came after this week's checks, so no check will read it\.$/);
		const { text: early, data: read } = await send(again, [site]);
		expect(read?.results).toEqual([{ question: site.question, status: "recorded" }]);
		expect(early).not.toMatch(/check/);
	});

	it("count the questions without an answer, never as open ones", async () => {
		const { text } = await send(made());
		expect(text).toBe("1 of 1 answers recorded. Questions still without an answer: 1.");
	});
});

// Each question to the week's object takes trips of its own to the database. Found online on 1 January 2027,
// where opening a week took 13 seconds.
describe("how the tools ask the week's object", () => {
	const weeks: [string, Made][] = [
		["whose check is under way", {}],
		["whose check hasn't begun", { process: { state: "waiting" } }],
		["approved on step 18's release, which has no process", { process: { state: "waiting" }, review: "approved" }],
	];
	it.each(weeks)("asks everything the screen shows side by side, and once, for a week %s", async (_which, week) => {
		const context = made(week);
		const six = ["processState", "builderQuestions", "unsettled", "approvals", "bankWeek", "drafts"];
		const asked: string[] = [];
		let everyoneAsked = () => {};
		const together = new Promise<void>((resolve) => {
			everyoneAsked = resolve;
		});
		// Each answers only once all six were asked, or never.
		const holdBack = (on: object, method: string, name: string) => {
			const methods = on as Record<string, (...given: unknown[]) => Promise<unknown>>;
			const answer = methods[method];
			methods[method] = async (...given) => {
				asked.push(name);
				if (asked.length === six.length) everyoneAsked();
				await Promise.race([together, new Promise((_, reject) => setTimeout(() => reject(new Error(`Only ${asked.join(", ")} asked so far.`)), 500))]);
				return answer?.(...given);
			};
		};
		for (const name of six.slice(0, 5)) holdBack(context.asked, name, name);
		holdBack(context.drafts, "read", "drafts");
		await shown(context);
		expect([...asked].sort()).toEqual([...six].sort());
	});

	it("keeps a draft, and counts what is left after Send, without reading the builder's records", async () => {
		const context = made();
		(context.asked as { builderQuestions: unknown }).builderQuestions = async () => Promise.reject(new Error("The builder's records were read."));
		expect(await saveAnswerDraft.ask({ question: "field:L01:site", words: "House 2" }, context)).toMatchObject({ data: { saved: true } });
		expect((await saveAnswerDraft.ask({ question: "field:L09:site", words: "House 2" }, context)).isError).toBe(true);
		const sent = await sendAnswers.ask({ sendId: "made-up-send-01", answers: [{ question: "field:L01:site", words: "House 2" }] }, context);
		expect(sent.data).toMatchObject({ results: [{ status: "recorded" }], open: 1 });
	});
});
