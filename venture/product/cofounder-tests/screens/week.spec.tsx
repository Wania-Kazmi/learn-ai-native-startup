// The week's screen (docs/screens.md), in a simulated browser: my co-founder's tests of 31 December 2026,
// from the review of steps 0 to 21, beside the ones in test/screens/. What our reviewer sees besides, what
// Send says when an answer isn't kept or isn't known, and the screen inside an AI app. All of it is made up.
import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type ScreenActions, WeekScreen } from "../../screens/week/WeekScreen";
import type { ForReviewer, WeekData } from "../../src/screens/data";
import { nothingCameIn, WENT_WRONG } from "../../src/screens/words";

const cement = { date: "2026-12-14", bankWords: "CEMENT DEALER INV 2231", direction: "out", amount: "62500.00", currency: "PKR" } as const;
const week = (more: Partial<WeekData> = {}): WeekData => ({
	week: "2026-W51",
	from: "2026-12-14",
	to: "2026-12-20",
	stands: "Being checked.",
	open: 2,
	questions: [
		{ id: "field:L01:site", asks: "Which site was it for?", reason: "No receipt names a site.", payment: cement },
		{ id: "field:L02:site", asks: "Which site was it for?", reason: "No receipt names a site.", payment: cement },
	],
	payments: [
		{ id: "L01", ...cement },
		{ id: "L02", ...cement },
	],
	paymentsLeftOut: 0,
	paymentsAre: "listed",
	next: "More questions may come from the week's check.",
	draft: [],
	canAnswer: true,
	canReview: false,
	page: "https://ledger-desk.example.test/app#week=2026-W51",
	...more,
});
const acts = (send: ScreenActions["send"] = async () => ({ ok: false, words: "" })): ScreenActions => ({ save: async () => ({ ok: true }), send });
const text = () => document.body.textContent ?? "";

afterEach(cleanup);

describe("payments and receipts that look the same", () => {
	it("stay two, and each says which one it is", () => {
		const receipts = [
			{ id: "paper:P01:total", asks: "What does this part say?", reason: "The total can't be read.", receiptFile: "photo.jpg" },
			{ id: "paper:P02:total", asks: "What does this part say?", reason: "The total can't be read.", receiptFile: "photo.jpg" },
		];
		render(<WeekScreen data={week({ open: 4, questions: [...week().questions, ...receipts] })} actions={acts()} />);
		expect(screen.getAllByRole("group", { name: /of 2 that look the same/ })).toHaveLength(4);
		for (const name of [/CEMENT DEALER.*1 of 2/, /CEMENT DEALER.*2 of 2/, /photo\.jpg.*1 of 2/, /photo\.jpg.*2 of 2/]) {
			expect(within(screen.getByRole("group", { name })).getAllByRole("textbox")).toHaveLength(1);
		}
	});

	it("the one left still says which it is, once the other one is answered", () => {
		// The server marks them from the whole week, so the mark doesn't go with the other one's questions.
		const left = [
			{ ...week().questions[1]!, alike: "2 of 2 that look the same" },
			{ id: "paper:P03:total", asks: "What does this part say?", reason: "The total can't be read.", receiptFile: "photo.jpg", alike: "3 of 3 that look the same" },
		];
		render(<WeekScreen data={week({ questions: left })} actions={acts()} />);
		expect(screen.getByRole("group", { name: /CEMENT DEALER.*2 of 2 that look the same/ })).toBeTruthy();
		expect(screen.getByRole("group", { name: /photo\.jpg.*3 of 3 that look the same/ })).toBeTruthy();
	});

	it("a viewer's questions about one payment stand together, and never say the week itself is asked about", () => {
		const hidden = ["what_for", "site", "category"].map((field) => ({ id: `field:L01:${field}`, asks: `Asked about ${field}?`, reason: "No rule." }));
		render(<WeekScreen data={week({ open: 3, questions: hidden, payments: [], paymentsAre: "not-for-this-role", canAnswer: false })} actions={acts()} />);
		expect(screen.getAllByRole("group")).toHaveLength(1);
		expect(screen.getByRole("group", { name: "A payment" })).toBeTruthy();
	});
});

describe("what Send says", () => {
	it("keeps the reason of a refused answer, and the person's words, after the week is read again without that question", async () => {
		const user = userEvent.setup();
		const actions = acts(async (_id, answers) => ({ ok: true, open: 1, results: answers.map(({ question }) => ({ question, status: "refused", reason: "This question already has an answer: “House 5.”" })) }));
		const { rerender } = render(<WeekScreen data={week()} actions={actions} />);
		await user.type(screen.getAllByRole("textbox")[0]!, "House 2.");
		await user.click(screen.getByRole("button", { name: "Send 1 answer" }));
		await waitFor(() => expect(screen.getByRole("status").textContent).toContain("1 answer not kept"));
		rerender(<WeekScreen data={week({ open: 1, questions: week().questions.slice(1) })} actions={actions} />);
		expect(text()).toContain("Which site was it for? You wrote: “House 2.”. This question already has an answer: “House 5.”");
		// The next Send begins anew.
		await user.click(screen.getByRole("checkbox"));
		actions.send = async (_id, answers) => ({ ok: true, open: 0, results: answers.map(({ question }) => ({ question, status: "recorded" })) });
		await user.click(screen.getByRole("button", { name: "Send 1 answer" }));
		await waitFor(() => expect(text()).not.toContain("House 5."));
	});

	it("never says an answer wasn't kept when nobody knows yet", async () => {
		const user = userEvent.setup();
		render(<WeekScreen data={week()} actions={acts(async (_id, answers) => ({ ok: true, open: 2, results: answers.map(({ question }) => ({ question, status: "unknown", reason: "Ledger Desk can't tell yet whether this was kept. Send it again." })) }))} />);
		await user.type(screen.getAllByRole("textbox")[0]!, "House 2.");
		await user.click(screen.getByRole("button", { name: "Send 1 answer" }));
		await waitFor(() => expect(screen.getByRole("status").textContent).toBe("1 answer not confirmed yet: send it again."));
		expect(text()).toContain("can't tell yet whether this was kept");
		expect(text()).not.toMatch(/not kept|no answer was kept/i);
	});

	it("says when no check will read what was sent", async () => {
		const user = userEvent.setup();
		const actions = acts(async (_id, answers) => ({ ok: true, open: 2 - answers.length, results: answers.map(({ question }) => ({ question, status: "recorded", late: true })) }));
		render(<WeekScreen data={week()} actions={actions} />);
		await user.click(screen.getAllByRole("checkbox")[0]!);
		await user.click(screen.getByRole("button", { name: "Send 1 answer" }));
		await waitFor(() => expect(screen.getByRole("status").textContent).toBe("1 answer sent. It is kept with the week's records, but this week's checks are over, so no check will read it."));
		cleanup();
		render(<WeekScreen data={week()} actions={actions} />);
		for (const tick of screen.getAllByRole("checkbox")) await user.click(tick);
		await user.click(screen.getByRole("button", { name: "Send 2 answers" }));
		await waitFor(() => expect(screen.getByRole("status").textContent).toBe("2 answers sent. They are kept with the week's records, but this week's checks are over, so no check will read them."));
		cleanup();
		// One of them had arrived before, with a reply that was lost.
		render(<WeekScreen data={week()} actions={acts(async (_id, answers) => ({ ok: true, open: 0, results: answers.map(({ question }, at) => ({ question, status: "recorded", late: at === 1 })) }))} />);
		for (const tick of screen.getAllByRole("checkbox")) await user.click(tick);
		await user.click(screen.getByRole("button", { name: "Send 2 answers" }));
		await waitFor(() => expect(screen.getByRole("status").textContent).toBe("2 answers sent. 1 of them came after this week's checks, so no check will read it."));
	});

	it("is said right under the count too, where the person is, while questions remain", async () => {
		const user = userEvent.setup();
		const third = { id: "field:L03:site", asks: "Which site was it for?", reason: "No receipt names a site.", payment: { ...cement, bankWords: "SAND SUPPLIER" } };
		const actions = acts(async (_id, answers) => ({
			ok: true,
			open: 2,
			results: answers.map(({ question }) => (question === "field:L02:site" ? { question, status: "refused", reason: "This question already has an answer: “House 5.”" } : { question, status: "recorded" })),
		}));
		const { container, rerender } = render(<WeekScreen data={week({ open: 3, questions: [...week().questions, third] })} actions={actions} />);
		await user.click(screen.getAllByRole("checkbox")[0]!);
		await user.type(screen.getAllByRole("textbox")[1]!, "House 2");
		await user.click(screen.getByRole("button", { name: "Send 2 answers" }));
		const said = "1 answer sent. 1 answer not kept: the reason is given with each question.";
		await waitFor(() => expect(screen.getByRole("status").textContent).toBe(said));
		// Announced once, by the status line, and shown a second time above the questions.
		const head = () => container.querySelector("header")!;
		expect([...head().querySelectorAll("[aria-hidden=true]")].map((one) => one.textContent)).toEqual([said]);
		expect(document.activeElement).toBe(screen.getAllByRole("textbox")[0]);

		// The week read again takes away the box the keyboard stands in: it goes on from the count, and the
		// reason is the next thing there.
		const focused = vi.spyOn(document, "hasFocus").mockReturnValue(true);
		rerender(<WeekScreen data={week({ open: 1, questions: [third] })} actions={actions} />);
		expect(document.activeElement?.textContent).toBe("1 question needs your answer");
		expect(head().textContent).toContain("Which site was it for? You wrote: “House 2”. This question already has an answer: “House 5.”");
		// Only once after a Send: later the focus is left where the person put it.
		(document.activeElement as HTMLElement).blur();
		rerender(<WeekScreen data={week({ open: 1, questions: [third] })} actions={actions} />);
		expect(document.activeElement).toBe(document.body);
		focused.mockRestore();
	});

	it("never takes the focus from the chat around it", async () => {
		const user = userEvent.setup();
		const actions = acts(async () => Promise.reject(new Error("Lost.")));
		const { rerender } = render(<WeekScreen data={week({ open: 1, questions: week().questions.slice(1) })} actions={actions} />);
		await user.type(screen.getByRole("textbox"), "House 2");
		await user.click(screen.getByRole("button", { name: "Send 1 answer" }));
		await waitFor(() => expect(screen.getByRole("status").textContent).toContain("Press Send again"));
		// The person writes in the chat meanwhile, so this document has no focus.
		const focused = vi.spyOn(document, "hasFocus").mockReturnValue(false);
		rerender(<WeekScreen data={week({ open: 0, questions: [] })} actions={actions} />);
		expect(document.activeElement).toBe(document.body);
		focused.mockRestore();
	});

	it("nor when the reply comes while the person writes there, though an answer wasn't kept", async () => {
		const user = userEvent.setup();
		let reply = () => {};
		const actions = acts((_id, answers) => new Promise((done) => (reply = () => done({ ok: true, open: 2, results: answers.map(({ question }) => ({ question, status: "refused", reason: "This question already has an answer: “House 5.”" })) }))));
		render(<WeekScreen data={week()} actions={actions} />);
		await user.type(screen.getAllByRole("textbox")[0]!, "House 2");
		await user.click(screen.getByRole("button", { name: "Send 1 answer" }));
		(document.activeElement as HTMLElement).blur();
		const focused = vi.spyOn(document, "hasFocus").mockReturnValue(false);
		await act(async () => reply());
		expect(screen.getByRole("status").textContent).toContain("1 answer not kept");
		expect(document.activeElement).toBe(document.body);
		focused.mockRestore();
	});
});

// From the second look at that review's own fixes (31 December 2026).
describe("what an answer given now is worth", () => {
	const late = "This week's check is over. You can still answer: your words are kept with the week's records, but this check won't read them.";

	it("is said while questions are open too, and not twice on our reviewer's page", () => {
		render(<WeekScreen data={week({ next: late })} actions={acts()} />);
		expect(text()).toContain("2 questions need your answer");
		expect(text()).toContain(late);
		cleanup();
		render(<WeekScreen heading="h2" data={week({ next: late, canAnswer: false })} actions={acts()} review={{ answers: {}, messages: [] }} />);
		expect(text()).not.toContain(late);
	});

	it("until when the week waits is said in the person's own time", () => {
		// Far ahead, so this stays a wait that still runs. (It was 1 January 2027, and failed the day after.)
		const answerBy = "2099-01-01T19:35:00.000Z";
		render(<WeekScreen data={week({ next: "Ledger Desk waits for your answers, for two days at most.", answerBy })} actions={acts()} />);
		const at = new Date(answerBy);
		expect(text()).toContain("The wait ends on ");
		expect(text()).toContain(at.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }));
		expect(text()).toContain(at.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }));
	});

	it("a wait that ended while the screen stayed open is called so", () => {
		const answerBy = "2020-01-01T19:35:00.000Z";
		render(<WeekScreen data={week({ next: "Ledger Desk waits for your answers, for two days at most.", answerBy })} actions={acts()} />);
		expect(text()).toContain("That wait ended on ");
		expect(text()).not.toContain("The wait ends on");
	});

	it("someone who can't answer reads how many have no answer, which isn't how many are open", () => {
		render(<WeekScreen data={week({ canAnswer: false, answered: 5 })} actions={acts()} />);
		expect(text()).toContain("2 questions have no answer yet");
		expect(text()).not.toContain("still open");
		cleanup();
		render(<WeekScreen data={week({ open: 1, questions: week().questions.slice(1), canAnswer: false })} actions={acts()} />);
		expect(text()).toContain("1 question has no answer yet");
	});

	it("answered isn't settled: with every question answered, it never says that none is open", () => {
		render(<WeekScreen data={week({ open: 0, questions: [], answered: 21, next: "Nothing more to answer. 21 answered questions aren't settled yet: an answer fills nothing in by itself." })} actions={acts()} />);
		expect(text()).toContain("No question waits for an answer.");
		expect(text()).toContain("21 answered questions aren't settled yet");
		expect(text()).not.toContain("No questions are open");
	});

	it("after a Send, what was said of the questions before isn't said beside none", async () => {
		const user = userEvent.setup();
		const actions = acts(async (_id, answers) => ({ ok: true, open: 0, results: answers.map(({ question }) => ({ question, status: "recorded" })) }));
		const stands = "Ledger Desk has been through it once and waits for the builder's answers. Then it is checked again, and a reviewer approves it before anything goes back.";
		const next = "After two days at most, the week's check goes on with the answers it has.";
		render(<WeekScreen data={week({ open: 1, questions: week().questions.slice(1), stands, next })} actions={actions} />);
		expect(text()).toContain(stands);
		expect(text()).toContain(next);
		await user.click(screen.getByRole("checkbox"));
		await user.click(screen.getByRole("button", { name: "Send 1 answer" }));
		await waitFor(() => expect(text()).toContain("No questions are open."));
		expect(text()).not.toContain("waits for the builder's answers");
		expect(text()).not.toContain("After two days");
	});
});

describe("an answer that isn't sent, or isn't confirmed", () => {
	const settled = "1 answer wasn't confirmed at first: its question has an answer now.";

	it("a lost reply is never called unreached, and once the question is gone nothing asks to send it again", async () => {
		const user = userEvent.setup();
		const actions = acts(async () => Promise.reject(new Error("Lost.")));
		const send = vi.spyOn(actions, "send");
		const { rerender } = render(<WeekScreen data={week()} actions={actions} />);
		await user.type(screen.getAllByRole("textbox")[0]!, "House 2");
		await user.click(screen.getByRole("button", { name: "Send 1 answer" }));
		await waitFor(() => expect(screen.getByRole("status").textContent).toBe("Ledger Desk didn't answer, so we can't tell yet whether your answers arrived. Press Send again: nothing is recorded twice."));
		expect((screen.getAllByRole("textbox")[0] as HTMLTextAreaElement).value).toBe("House 2");
		await user.click(screen.getByRole("button", { name: "Send 1 answer" }));
		await waitFor(() => expect(send).toHaveBeenCalledTimes(2));
		expect(send.mock.calls[1]?.[0]).toBe(send.mock.calls[0]?.[0]);
		// The week read again no longer lists it: it did arrive.
		rerender(<WeekScreen data={week({ open: 1, questions: week().questions.slice(1) })} actions={actions} />);
		await waitFor(() => expect(screen.getByRole("status").textContent).toBe(settled));
	});

	it("one not confirmed is no longer asked for once its question has an answer", async () => {
		const user = userEvent.setup();
		const actions = acts(async (_id, answers) => ({ ok: true, open: 2, results: answers.map(({ question }) => ({ question, status: "unknown", reason: "Send it again." })) }));
		const { rerender } = render(<WeekScreen data={week()} actions={actions} />);
		await user.type(screen.getAllByRole("textbox")[0]!, "House 2");
		await user.click(screen.getByRole("button", { name: "Send 1 answer" }));
		await waitFor(() => expect(screen.getByRole("status").textContent).toContain("not confirmed yet"));
		rerender(<WeekScreen data={week()} actions={actions} />);
		expect(screen.getByRole("status").textContent).toContain("not confirmed yet");
		rerender(<WeekScreen data={week({ open: 1, questions: week().questions.slice(1) })} actions={actions} />);
		await waitFor(() => expect(screen.getByRole("status").textContent).toBe(settled));
		// With more questions than it lists, it can't tell an answered one from one a check settled, but it says that
		// this one has left the list, and why that happens.
		cleanup();
		const again = render(<WeekScreen data={week()} actions={actions} />);
		await user.type(screen.getAllByRole("textbox")[0]!, "House 2");
		await user.click(screen.getByRole("button", { name: "Send 1 answer" }));
		await waitFor(() => expect(screen.getByRole("status").textContent).toContain("not confirmed yet"));
		again.rerender(<WeekScreen data={week({ open: 9, questions: week().questions.slice(1) })} actions={actions} />);
		await waitFor(() => expect(screen.getByRole("status").textContent).toBe("1 answer wasn't confirmed at first, and its question isn't listed any more, as happens once a question has an answer."));
	});

	it("one that was sent and isn't confirmed is never called not sent, until its words change", async () => {
		const user = userEvent.setup();
		const SENT = "Sent, but not confirmed yet: send it again.";
		// Begun earlier, and sent as it stood. The reply is lost.
		const draft = [{ question: "field:L01:site", words: "House 2" }, { question: "field:L02:site", notSure: true as const }];
		render(<WeekScreen data={week({ draft })} actions={acts(async () => Promise.reject(new Error("Lost.")))} />);
		await user.click(screen.getByRole("button", { name: "Send 2 answers" }));
		await waitFor(() => expect(screen.getByRole("status").textContent).toContain("we can't tell yet"));
		const [one, two] = screen.getAllByRole("group");
		for (const group of [one!, two!]) {
			expect(group.textContent).toContain(SENT);
			expect(group.textContent).not.toContain("Not sent yet");
		}
		expect(text()).not.toContain("begun earlier");
		// Other words are another answer, and that one isn't sent.
		await user.type(within(one!).getByRole("textbox"), " or 3");
		expect(one!.textContent).toContain("Not sent yet.");
		expect(one!.textContent).not.toContain(SENT);
		expect(one!.textContent).toContain("“House 2” was sent and isn't confirmed yet. If it arrived, it is the answer that is kept.");
		expect(two!.textContent).toContain(SENT);
		await user.type(within(one!).getByRole("textbox"), "{Backspace}{Backspace}{Backspace}{Backspace}{Backspace}");
		expect(one!.textContent).toContain(SENT);
		// Emptied, nothing waits to be sent, but what was sent isn't taken back.
		await user.clear(within(one!).getByRole("textbox"));
		expect(one!.textContent).toContain("“House 2” was sent and isn't confirmed yet.");
		await user.click(within(two!).getByRole("checkbox"));
		expect(two!.textContent).toContain("“I'm not sure” was sent and isn't confirmed yet.");
	});

	it("a draft that was refused says why, never to send it, and stays once its question is gone", async () => {
		const user = userEvent.setup();
		const why = "This question isn't open any more, so nothing was kept.";
		const actions = acts();
		actions.save = async ({ question }) => (question === "field:L01:site" ? { ok: false, refused: true, words: why } : { ok: true });
		const { rerender } = render(<WeekScreen data={week()} actions={actions} />);
		const one = screen.getAllByRole("group")[0]!;
		await user.type(within(one).getByRole("textbox"), "House 2");
		await user.tab();
		await waitFor(() => expect(one.textContent).toContain(`Not sent yet. ${why}`));
		expect(one.textContent).not.toContain("send it before you close this");
		expect(text()).not.toContain("You wrote:");
		rerender(<WeekScreen data={week({ open: 1, questions: week().questions.slice(1) })} actions={actions} />);
		expect(text()).toContain(`Which site was it for? You wrote: “House 2”. ${why}`);
		// With nothing left in the box, there is nothing to say of it.
		cleanup();
		const again = render(<WeekScreen data={week()} actions={actions} />);
		const box = screen.getAllByRole("textbox")[0]!;
		await user.type(box, "x");
		await user.clear(box);
		await user.tab();
		await waitFor(() => expect(screen.getByRole("status").textContent).toBe(why));
		again.rerender(<WeekScreen data={week({ open: 1, questions: week().questions.slice(1) })} actions={actions} />);
		expect(text()).not.toContain("You wrote:");
	});

	it("words not sent from here stay in sight once their question is gone, and nothing says so of an answer that was sent", async () => {
		const user = userEvent.setup();
		const actions = acts(async (_id, answers) => ({ ok: true, open: 1, results: answers.map(({ question }) => ({ question, status: "recorded" })) }));
		// One is typed here and kept as a draft. Then both questions are answered elsewhere.
		const { rerender } = render(<WeekScreen data={week()} actions={actions} />);
		await user.type(screen.getAllByRole("textbox")[0]!, "House 2");
		await user.tab();
		await waitFor(() => expect(screen.getByRole("status").textContent).toBe("Draft saved. Not sent yet."));
		rerender(<WeekScreen data={week({ open: 0, questions: [] })} actions={actions} />);
		expect(text()).toContain("Which site was it for? You wrote: “House 2”. This question isn't open any more, so nothing was sent from here.");
		// The box says the rest once the question is back.
		rerender(<WeekScreen data={week()} actions={actions} />);
		expect(text()).not.toContain("You wrote:");
		expect((screen.getAllByRole("textbox")[0] as HTMLTextAreaElement).value).toBe("House 2");
		// Left out of a long list, a question may still be open.
		rerender(<WeekScreen data={week({ open: 9, questions: week().questions.slice(1) })} actions={actions} />);
		expect(text()).toContain("You wrote: “House 2”. This question isn't listed any more, so nothing was sent from here.");
		// One that was sent, and kept or not confirmed yet, is never called not sent.
		for (const send of [actions.send, async () => Promise.reject(new Error("Lost."))]) {
			cleanup();
			const again = render(<WeekScreen data={week()} actions={acts(send)} />);
			await user.type(screen.getAllByRole("textbox")[0]!, "House 2");
			await user.click(screen.getByRole("button", { name: "Send 1 answer" }));
			await waitFor(() => expect(screen.getByRole("status").textContent).toMatch(/1 answer sent|can't tell yet/));
			again.rerender(<WeekScreen data={week({ open: 1, questions: week().questions.slice(1) })} actions={acts(send)} />);
			expect(text()).toContain("1 question needs your answer");
			expect(text()).not.toContain("You wrote:");
		}
		// Nor a draft that an old chat still holds: it may have been sent long ago.
		cleanup();
		const old = render(<WeekScreen data={week({ draft: [{ question: "field:L01:site", words: "House 2" }] })} actions={actions} />);
		old.rerender(<WeekScreen data={week({ open: 1, questions: week().questions.slice(1) })} actions={actions} />);
		expect(text()).not.toContain("You wrote:");
	});

	it("is marked under its own box, and a draft that couldn't be kept stays marked when another one is", async () => {
		const user = userEvent.setup();
		const actions = acts();
		actions.save = async ({ question }) => (question === "field:L01:site" ? { ok: false, words: "Not kept." } : { ok: true });
		render(<WeekScreen data={week()} actions={actions} />);
		const [one, two] = screen.getAllByRole("group");
		expect(text()).not.toContain("Not sent yet");
		await user.type(within(one!).getByRole("textbox"), "House 2");
		expect(one!.textContent).toContain("Not sent yet.");
		await user.click(within(two!).getByRole("checkbox"));
		await waitFor(() => expect(screen.getByRole("status").textContent).toBe("Draft saved. Not sent yet."));
		expect(one!.textContent).toContain("Not sent yet, and the draft couldn't be kept: send it before you close this.");
		expect(two!.textContent).toContain("Not sent yet.");
		expect(two!.textContent).not.toContain("couldn't be kept");
	});

	it("begun earlier is called so, before it is sent", async () => {
		const user = userEvent.setup();
		const draft = [{ question: "field:L01:site", words: "House 2" }, { question: "field:L02:site", notSure: true as const }];
		render(<WeekScreen data={week({ draft })} actions={acts()} />);
		expect(text()).toContain("2 answers were begun earlier and aren't sent yet: read them before you send.");
		await user.type(screen.getAllByRole("textbox")[0]!, " or 3");
		expect(text()).toContain("1 answer was begun earlier and isn't sent yet: read it before you send.");
		cleanup();
		render(<WeekScreen data={week({ draft, canAnswer: false })} actions={acts()} />);
		expect(text()).not.toContain("begun earlier");
	});

	it("as long as an answer can be, it says that the rest is left out", async () => {
		const user = userEvent.setup();
		render(<WeekScreen data={week()} actions={acts()} />);
		const box = screen.getAllByRole("textbox")[0] as HTMLTextAreaElement;
		await user.click(box);
		await user.paste("x".repeat(499));
		expect(text()).not.toContain("500 characters");
		await user.paste("y".repeat(200));
		expect(box.value).toHaveLength(500);
		expect(text()).toContain("An answer holds 500 characters at most: anything after that is left out.");
	});
});

describe("on our reviewer's page", () => {
	const nasty = '<img src=x onerror="window.hacked=true">';
	const review = (more: Partial<ForReviewer> = {}): ForReviewer => ({
		answers: { "field:L01:site": { words: `House 2 ${nasty}` } },
		payments: {
			L01: { filled: [{ field: "What for", value: "Cement", restsOn: "“CEMENT” in the bank's words, by the rule purchases, version 1" }], missing: ["Site", "Category"], twin: true },
			L02: { filled: ["What for", "Site", "Category"].map((field) => ({ field, value: "Known", restsOn: "a made-up rule" })), missing: [], twin: true },
		},
		papers: [{ fileName: "cement.jpg", read: [{ part: "Supplier", words: "Made-up Cement" }], unsure: ["Total"] }],
		messages: [`The boundary wall. ${nasty}`],
		...more,
	});
	const shown = (more: Partial<ForReviewer> = {}, data: Partial<WeekData> = {}) => render(<WeekScreen heading="h2" data={week({ canAnswer: false, ...data })} actions={acts()} review={review(more)} />);

	it("an answered question is still open, with the builder's answer beside it", () => {
		const { container } = shown();
		expect(text()).toContain("2 questions still open");
		expect(text()).toContain("The builder answered 1 of them. An answer fills nothing in by itself, so its question stays open.");
		expect(screen.getByRole("group", { name: /1 of 2/ }).textContent).toContain(`The builder answered: “House 2 ${nasty}”`);
		expect(screen.getByRole("group", { name: /2 of 2/ }).textContent).not.toContain("The builder answered");
		expect(container.querySelector("img")).toBeNull();
		cleanup();
		shown({ answers: { "field:L01:site": { notSure: true }, "field:L02:site": { words: "House 3" } } });
		expect(text()).toContain("The builder answered all of them.");
		expect(text()).toContain("The builder said they're not sure.");
		cleanup();
		shown({ answers: {} });
		expect(text()).toContain("The builder answered none of them.");
	});

	it("shows what is known of each payment, what it rests on, what isn't, and two that look the same", () => {
		const { container } = shown();
		const payments = [...container.querySelectorAll("details")].find((one) => one.querySelector("summary")?.textContent?.includes("payments"));
		expect(payments?.querySelector("summary")?.textContent).toBe("The week's 2 payments: 1 checked, 1 waiting");
		expect(payments?.textContent).toContain("What for: Cement. From “CEMENT” in the bank's words, by the rule purchases, version 1.");
		expect(payments?.textContent).toContain("Not known yet: Site, Category.");
		expect(payments?.textContent).toContain("Another payment this week looks exactly the same.");
	});

	it("shows the papers as they were read and the builder's messages, and says when none was sent or they can't be shown", () => {
		const { container } = shown();
		expect(text()).toContain("1 paper from the builder, not matched to payments yet");
		expect(text()).toContain("Supplier: Made-up Cement");
		expect(text()).toContain("Not clear on the paper: Total.");
		expect(text()).toContain("1 message from the builder");
		expect(text()).toContain(`The boundary wall. ${nasty}`);
		expect(container.querySelector("img")).toBeNull();
		cleanup();
		shown({ papers: [], messages: [] });
		expect(text()).toContain("The builder sent no receipts or bills.");
		expect(text()).not.toMatch(/message/);
		cleanup();
		render(<WeekScreen data={week({ canAnswer: false, paymentsAre: "unavailable", payments: [] })} actions={acts()} review={{ answers: {}, messages: [] }} />);
		expect(text()).toContain("The builder's papers can't be shown right now.");
		expect(text()).not.toContain("sent no receipts");
	});
});

describe("the screen inside an AI app", () => {
	const app = {
		getHostCapabilities: () => ({ serverTools: {}, openLinks: {}, updateModelContext: {} }),
		getHostContext: () => ({}),
		callServerTool: vi.fn(),
		openLink: vi.fn(async () => ({ isError: true })),
		updateModelContext: vi.fn(async (_note: { content: { text: string }[] }) => ({})),
		addEventListener: vi.fn(),
	};
	beforeEach(async () => {
		vi.resetModules();
		app.callServerTool.mockReset();
		app.updateModelContext.mockClear();
		vi.doMock("@modelcontextprotocol/ext-apps/react", async () => {
			const { useEffect } = await import("react");
			return {
				useHostStyles: () => undefined,
				useApp: ({ onAppCreated }: { onAppCreated: (created: unknown) => void }) => {
					useEffect(() => onAppCreated(app), []);
					return { app, error: null };
				},
			};
		});
		document.body.innerHTML = '<div id="root"></div>';
	});
	afterEach(() => {
		vi.doUnmock("@modelcontextprotocol/ext-apps/react");
		document.body.innerHTML = "";
	});
	// Opens the screen, as the AI app does with the tool's answer.
	async function open(data: WeekData) {
		await act(async () => void (await import("../../screens/week/app")));
		const arrived = app.addEventListener.mock.calls.findLast(([name]) => name === "toolresult")?.[1] as (result: unknown) => void;
		await act(async () => arrived({ content: [], structuredContent: data }));
	}

	it("says when the week couldn't be read again, and reads it when asked to", async () => {
		app.callServerTool.mockRejectedValueOnce(new Error("Lost."));
		await open(week());
		await waitFor(() => expect(text()).toContain("this may be out of date"));
		expect(text()).toContain("2 questions need your answer");
		app.callServerTool.mockResolvedValueOnce({ content: [], structuredContent: week({ open: 1, questions: week().questions.slice(1) }) });
		await userEvent.click(screen.getByRole("button", { name: "Show it again" }));
		await waitFor(() => expect(text()).toContain("1 question needs your answer"));
		expect(text()).not.toContain("out of date");
	});

	it("reads the week again after a lost reply, so an answer that arrived leaves the list", async () => {
		const user = userEvent.setup();
		app.callServerTool.mockResolvedValue({ content: [], structuredContent: week() });
		await open(week());
		await user.type(screen.getAllByRole("textbox")[0]!, "House 2");
		app.callServerTool.mockImplementation(async ({ name }: { name: string }) => {
			if (name === "send_answers") throw new Error("Lost.");
			return { content: [], structuredContent: name === "list_open_questions" ? week({ open: 1, questions: week().questions.slice(1) }) : {} };
		});
		await user.click(screen.getByRole("button", { name: "Send 1 answer" }));
		await waitFor(() => expect(text()).toContain("1 question needs your answer"));
		expect(screen.getByRole("status").textContent).toBe("1 answer wasn't confirmed at first: its question has an answer now.");
	});

	// Every company has the same question IDs, and may have the same week.
	const ofCompany = (company: string, more: Partial<WeekData> = {}) => week({ page: `https://ledger-desk.example.test/app#week=2026-W51&company=${company}`, ...more });
	const called = (name: string) => app.callServerTool.mock.calls.filter(([tool]) => (tool as { name: string }).name === name).length;
	const MOVED = "Your app is connected to another company now, so nothing can be sent from this screen. To finish this week, open it on Ledger Desk's page, or connect your app for this week's company again.";

	it("sends nothing to another company's week, once the app is connected to that company", async () => {
		const user = userEvent.setup();
		app.callServerTool.mockImplementation(async ({ name }: { name: string }) => ({ content: [], structuredContent: name === "list_open_questions" ? ofCompany("a", { canReview: true }) : { link: "https://ledger-desk.example.test/review" } }));
		await open(ofCompany("a", { canReview: true }));
		await user.type(screen.getAllByRole("textbox")[0]!, "House 2");
		app.callServerTool.mockImplementation(async ({ name }: { name: string }) => ({ content: [], structuredContent: name === "list_open_questions" ? ofCompany("b", { stands: "Company B's week.", canReview: true }) : {} }));
		await user.click(screen.getByRole("button", { name: "Send 1 answer" }));
		await waitFor(() => expect(text()).toContain(`Nothing was sent this time. ${MOVED}`));
		const asked = called("list_open_questions");
		await user.click(screen.getByRole("button", { name: "Open the review page" }));
		await waitFor(() => expect(called("list_open_questions")).toBe(asked + 1));
		// Said beside Send, and under the buttons, where it stays.
		expect(text().split(MOVED)).toHaveLength(3);
		expect([called("send_answers"), called("get_review_link")]).toEqual([0, 0]);
		// What was typed stays, and the other company's week never takes this one's place.
		expect((screen.getAllByRole("textbox")[0] as HTMLTextAreaElement).value).toBe("House 2");
		expect(text()).not.toContain("Company B's week.");
		// Nor does a draft typed from now on, until the app is connected to this company again.
		const drafts = called("save_answer_draft");
		await user.type(screen.getAllByRole("textbox")[0]!, " or 3");
		await user.tab();
		await waitFor(() => expect(screen.getAllByRole("group")[0]!.textContent).toContain(`Not sent yet. ${MOVED}`));
		expect(called("save_answer_draft")).toBe(drafts);
		app.callServerTool.mockImplementation(async ({ name }: { name: string }) => ({ content: [], structuredContent: name === "list_open_questions" ? ofCompany("a", { canReview: true }) : {} }));
		await user.type(screen.getAllByRole("textbox")[0]!, " or 4");
		await user.tab();
		await waitFor(() => expect(called("save_answer_draft")).toBe(drafts + 1));
		await waitFor(() => expect(screen.getAllByRole("group")[0]!.textContent).not.toContain(MOVED));
	});

	it("sends nothing either when the week can't be asked for first, and says so", async () => {
		const user = userEvent.setup();
		app.callServerTool.mockResolvedValue({ content: [], structuredContent: ofCompany("a") });
		await open(ofCompany("a"));
		await user.type(screen.getAllByRole("textbox")[0]!, "House 2");
		app.callServerTool.mockRejectedValue(new Error("Lost."));
		await user.click(screen.getByRole("button", { name: "Send 1 answer" }));
		await waitFor(() => expect(text()).toContain("Nothing was sent this time. Ledger Desk didn't answer: try again in a moment."));
		app.callServerTool.mockResolvedValue({ content: [{ type: "text", text: "There is nothing for 2026-W51 yet." }], isError: true });
		await user.click(screen.getByRole("button", { name: "Send 1 answer" }));
		await waitFor(() => expect(text()).toContain("Nothing was sent this time. There is nothing for 2026-W51 yet."));
		expect(called("send_answers")).toBe(0);
	});

	it("read again for another company, the screen keeps its own week, says so, and keeps no draft there", async () => {
		const user = userEvent.setup();
		app.callServerTool.mockResolvedValue({ content: [], structuredContent: ofCompany("b", { stands: "Company B's week." }) });
		await open(ofCompany("a", { stands: "Company A's week." }));
		await waitFor(() => expect(text()).toContain(MOVED));
		expect(text()).toContain("Company A's week.");
		expect(text()).not.toContain("Company B's week.");
		await user.type(screen.getAllByRole("textbox")[0]!, "House 2");
		await user.tab();
		await waitFor(() => expect(screen.getAllByRole("group")[0]!.textContent).toContain(`Not sent yet. ${MOVED}`));
		expect(called("save_answer_draft")).toBe(0);
	});

	it("a company where nothing has come in for this week is another company too, for it holds a week's questions here", async () => {
		const user = userEvent.setup();
		app.callServerTool.mockResolvedValue({ content: [], structuredContent: ofCompany("a", { canReview: true }) });
		await open(ofCompany("a", { canReview: true }));
		const no = (words: string) => ({ content: [{ type: "text", text: words }], isError: true });
		app.callServerTool.mockImplementation(async ({ name }: { name: string }) => no(name === "list_open_questions" ? nothingCameIn("2026-W51") : "This question isn't open any more, so nothing was kept."));
		// The screen hasn't noticed yet, so the draft is refused there first.
		await user.type(screen.getAllByRole("textbox")[0]!, "House 2");
		await user.tab();
		await waitFor(() => expect(screen.getAllByRole("group")[0]!.textContent).toContain(`Not sent yet. ${MOVED}`));
		await user.click(screen.getByRole("button", { name: "Send 1 answer" }));
		await waitFor(() => expect(text()).toContain(`Nothing was sent this time. ${MOVED}`));
		await user.click(screen.getByRole("button", { name: "Open the review page" }));
		expect(text()).not.toMatch(/Nothing has come in|isn't open any more|out of date/);
		expect([called("send_answers"), called("get_review_link")]).toEqual([0, 0]);
		expect(text()).toContain("2 questions need your answer");
	});

	it("a failure at Ledger Desk is never taken for a refusal: the draft wasn't kept, and what was sent isn't known", async () => {
		const user = userEvent.setup();
		app.callServerTool.mockResolvedValue({ content: [], structuredContent: ofCompany("a") });
		await open(ofCompany("a"));
		app.callServerTool.mockImplementation(async ({ name }: { name: string }) =>
			name === "list_open_questions" ? { content: [], structuredContent: ofCompany("a") } : { content: [{ type: "text", text: `${WENT_WRONG} Try again, or give Ledger Desk this number: 7` }], isError: true },
		);
		const box = screen.getAllByRole("group")[0]!;
		await user.type(within(box).getByRole("textbox"), "House 2");
		await user.tab();
		await waitFor(() => expect(box.textContent).toContain("Not sent yet, and the draft couldn't be kept: send it before you close this."));
		await user.click(screen.getByRole("button", { name: "Send 1 answer" }));
		await waitFor(() => expect(box.textContent).toContain("Sent, but not confirmed yet: send it again."));
		expect(text()).toContain("we can't tell yet whether your answers arrived");
	});

	it("an old chat, whose answer names no company, still gets its week read again, with what was typed kept", async () => {
		const user = userEvent.setup();
		let answer: (value: unknown) => void = () => undefined;
		app.callServerTool.mockImplementation(({ name }: { name: string }) => (name === "list_open_questions" ? new Promise((done) => (answer = done)) : Promise.resolve({ content: [], structuredContent: {} })));
		await open(week());
		await user.type(screen.getAllByRole("textbox")[0]!, "House 2");
		await act(async () => answer({ content: [], structuredContent: ofCompany("a", { stands: "Read again." }) }));
		expect(text()).toContain("Read again.");
		expect(text()).not.toContain(MOVED);
		expect((screen.getAllByRole("textbox")[0] as HTMLTextAreaElement).value).toBe("House 2");
	});

	it("tells the chat how many answers were sent so far, for it keeps only the last note", async () => {
		const user = userEvent.setup();
		let open_ = 2;
		let late = false;
		const now = () => ofCompany("a", { open: open_, questions: week().questions.slice(2 - open_) });
		app.callServerTool.mockImplementation(async ({ name, arguments: given }: { name: string; arguments: { answers?: { question: string }[] } }) => {
			if (name === "list_open_questions") return { content: [], structuredContent: now() };
			if (name !== "send_answers") return { content: [], structuredContent: {} };
			open_ -= 1;
			return { content: [], structuredContent: { results: given.answers!.map(({ question }) => ({ question, status: "recorded", ...(late ? { late } : {}) })), open: open_ } };
		});
		await open(now());
		const note = () => app.updateModelContext.mock.lastCall?.[0].content[0]?.text;
		await user.click(screen.getAllByRole("checkbox")[0]!);
		await user.click(screen.getByRole("button", { name: "Send 1 answer" }));
		await waitFor(() => expect(note()).toBe("On Ledger Desk's screen the user has sent 1 answer for 2026-W51 so far. It is recorded: don't record it again. Its question: field:L01:site. If the user asks to change it, use record_answer with that ID. Still without an answer: 1."));
		await waitFor(() => expect(text()).toContain("1 question needs your answer"));
		late = true;
		await user.click(screen.getByRole("checkbox"));
		await user.click(screen.getByRole("button", { name: "Send 1 answer" }));
		await waitFor(() => expect(note()).toBe("On Ledger Desk's screen the user has sent 2 answers for 2026-W51 so far. They are recorded: don't record them again. Their questions: field:L01:site, field:L02:site. If the user asks to change one, use record_answer with its ID. 1 of them came after this week's checks, so no check will read it. Still without an answer: 0."));
	});

	it("reads the week again when a draft is refused, so a question answered elsewhere leaves the list", async () => {
		const user = userEvent.setup();
		app.callServerTool.mockResolvedValue({ content: [], structuredContent: ofCompany("a") });
		await open(ofCompany("a"));
		app.callServerTool.mockImplementation(async ({ name }: { name: string }) =>
			name === "save_answer_draft"
				? { content: [{ type: "text", text: "This question isn't open any more, so nothing was kept." }], isError: true }
				: { content: [], structuredContent: ofCompany("a", { open: 1, questions: week().questions.slice(1) }) },
		);
		await user.type(screen.getAllByRole("textbox")[0]!, "House 2");
		await user.tab();
		await waitFor(() => expect(text()).toContain("1 question needs your answer"));
		expect(text()).toContain("You wrote: “House 2”. This question isn't open any more, so nothing was kept.");
	});

	it("shows where a link goes when the app won't open it", async () => {
		app.callServerTool.mockResolvedValue({ content: [], structuredContent: week() });
		await open(week());
		await userEvent.click(screen.getByRole("button", { name: "Open this week on Ledger Desk's page" }));
		const link = await screen.findByRole("link");
		expect(link.textContent).toBe(week().page);
		expect(link.getAttribute("href")).toBe(week().page);
	});
});
