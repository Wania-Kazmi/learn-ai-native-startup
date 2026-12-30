// The week's screen itself, in a simulated browser (docs/screens.md; step 22, instruction 3). My
// co-founder's draft of 30 December 2026. All of it is made up.
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { type ScreenActions, WeekScreen } from "../../screens/week/WeekScreen";
import type { WeekData } from "../../src/screens/data";

const cement = { date: "2026-12-14", bankWords: "CEMENT DEALER INV 2231", direction: "out", amount: "62500.00", currency: "PKR" } as const;
const steel = { date: "2026-12-18", bankWords: "STEEL SUPPLIER", direction: "out", amount: "128000.00", currency: "PKR" } as const;
const week = (more: Partial<WeekData> = {}): WeekData => ({
	week: "2026-W51",
	from: "2026-12-14",
	to: "2026-12-20",
	stands: "Being checked.",
	open: 3,
	questions: [
		{ id: "q1", asks: "Which house was this for?", reason: "No receipt names a house.", payment: cement },
		{ id: "q2", asks: "What was it for?", reason: "The bank's words don't say.", payment: cement },
		{ id: "q3", asks: "Which house was this for?", reason: "No receipt names a house.", payment: steel },
	],
	payments: [
		{ id: "L02", ...cement },
		{ id: "L06", ...steel },
	],
	paymentsLeftOut: 0,
	paymentsAre: "listed",
	next: "More questions may come from the week's check.",
	draft: [],
	canAnswer: true,
	canReview: false,
	page: "https://ledger-desk.example.test/app",
	...more,
});
const acts = (more: Partial<ScreenActions> = {}): ScreenActions => ({
	save: vi.fn(async () => ({ ok: true as const })),
	send: vi.fn(async (_id: string, given: { question: string }[]) => ({ ok: true as const, results: given.map(({ question }) => ({ question, status: "recorded" as const })), open: 3 - given.length })),
	openPage: vi.fn(async () => undefined),
	openReview: vi.fn(async () => undefined),
	...more,
});

afterEach(cleanup);

describe("the week's screen", () => {
	it("shows the questions first, each payment once, and folds the week's payments", () => {
		const { container } = render(<WeekScreen data={week()} actions={acts()} />);
		expect(screen.getByRole("heading", { level: 1 }).textContent).toContain("2026-W51");
		expect(screen.getAllByRole("group", { name: /CEMENT DEALER/ })).toHaveLength(1);
		expect(within(screen.getByRole("group", { name: /CEMENT DEALER/ })).getAllByRole("textbox")).toHaveLength(2);
		const folded = container.querySelector("details");
		expect(folded?.open).toBe(false);
		expect(folded?.textContent).toContain("128,000.00");
	});

	it("shows a record that holds page code as plain words", () => {
		const nasty = '<img src=x onerror="window.hacked=true"><script>window.hacked=true</script>';
		const { container } = render(<WeekScreen data={week({ questions: [{ id: "q1", asks: nasty, reason: nasty, receiptFile: nasty, payment: { ...cement, bankWords: nasty } }], draft: [{ question: "q1", words: nasty }] })} actions={acts()} />);
		expect(container.querySelector("img, script")).toBeNull();
		expect(container.textContent).toContain(nasty);
		expect((globalThis as { hacked?: boolean }).hacked).toBeUndefined();
	});

	it("works by keyboard alone: type, tick, send, with a name on every control", async () => {
		const user = userEvent.setup();
		const actions = acts();
		render(<WeekScreen data={week()} actions={actions} />);
		const boxes = screen.getAllByRole("textbox");
		expect(screen.getAllByRole("textbox", { name: /\S/ })).toHaveLength(3);
		expect(screen.getAllByRole("checkbox", { name: "I'm not sure" })).toHaveLength(3);
		for (const button of screen.getAllByRole("button")) expect(button.textContent).not.toBe("");
		await user.tab();
		expect(document.activeElement).toBe(boxes[0]);
		await user.keyboard("House 2");
		await user.tab();
		await user.tab();
		await user.tab();
		await user.keyboard(" ");
		const button = screen.getByRole("button", { name: "Send 2 answers" });
		button.focus();
		await user.keyboard("{Enter}");
		await waitFor(() => expect(actions.send).toHaveBeenCalledTimes(1));
		expect(vi.mocked(actions.send).mock.calls[0]?.[1]).toEqual([
			{ question: "q1", words: "House 2" },
			{ question: "q2", notSure: true },
		]);
		await waitFor(() => expect(screen.getByRole("status").textContent).toMatch(/2 answers sent/i));
		expect(screen.getAllByRole("textbox")).toHaveLength(1);
	});

	it("resumes a draft, saves what is typed, and says when it isn't saved", async () => {
		const user = userEvent.setup();
		const save = vi.fn(async () => ({ ok: false as const, words: "Not saved." }));
		render(<WeekScreen data={week({ draft: [{ question: "q1", words: "House 2" }] })} actions={acts({ save })} />);
		const box = screen.getAllByRole("textbox")[0] as HTMLTextAreaElement;
		expect(box.value).toBe("House 2");
		await user.type(box, " or 3");
		fireEvent.blur(box);
		await waitFor(() => expect(save).toHaveBeenLastCalledWith({ question: "q1", words: "House 2 or 3" }));
		await waitFor(() => expect(screen.getByRole("status").textContent).toContain("Not saved."));
		expect(box.value).toBe("House 2 or 3");
	});

	it("keeps the words when sending fails, sends the same try under the same ID, and shows which answer wasn't kept", async () => {
		const user = userEvent.setup();
		const send = vi.fn<ScreenActions["send"]>();
		send.mockResolvedValueOnce({ ok: false, words: "Try again." });
		send.mockResolvedValueOnce({ ok: true, results: [{ question: "q1", status: "refused", reason: "This question is closed." }], open: 3 });
		render(<WeekScreen data={week()} actions={acts({ send })} />);
		const box = screen.getAllByRole("textbox")[0] as HTMLTextAreaElement;
		await user.type(box, "House 2");
		await user.click(screen.getByRole("button", { name: "Send 1 answer" }));
		await waitFor(() => expect(screen.getByRole("status").textContent).toContain("Try again."));
		expect(box.value).toBe("House 2");
		await user.click(screen.getByRole("button", { name: "Send 1 answer" }));
		await waitFor(() => expect(document.body.textContent).toContain("This question is closed."));
		expect(send.mock.calls[1]?.[0]).toBe(send.mock.calls[0]?.[0]);
		expect(box.value).toBe("House 2");
	});

	it("trying again never records an answer twice: the ID stays until every outcome is known", async () => {
		const user = userEvent.setup();
		const send = vi.fn<ScreenActions["send"]>();
		send.mockResolvedValueOnce({ ok: true, results: [{ question: "q1", status: "recorded" }, { question: "q2", status: "unknown", reason: "Send it again." }], open: 2 });
		send.mockResolvedValueOnce({ ok: true, results: [{ question: "q2", status: "recorded" }, { question: "q3", status: "recorded" }], open: 0 });
		const { rerender } = render(<WeekScreen data={week({ draft: [{ question: "q1", words: "a" }, { question: "q2", words: "b" }] })} actions={acts({ send })} />);
		await user.click(screen.getByRole("button", { name: "Send 2 answers" }));
		await waitFor(() => expect(document.body.textContent).toContain("Send it again."));
		// The keyboard goes on from the answer that wasn't kept.
		expect(document.activeElement).toBe(screen.getAllByRole("textbox")[0]);
		await user.type(screen.getAllByRole("textbox")[1] as HTMLElement, "c");
		await user.click(screen.getByRole("button", { name: "Send 2 answers" }));
		await waitFor(() => expect(send).toHaveBeenCalledTimes(2));
		expect(send.mock.calls[1]?.[0]).toBe(send.mock.calls[0]?.[0]);
		await waitFor(() => expect(document.body.textContent).toContain("No questions are open."));
		// The next questions show when the week is read again, and a new press has a new ID.
		rerender(<WeekScreen data={week({ open: 1, questions: [{ id: "q4", asks: "And this one?", reason: "New." }] })} actions={acts({ send })} />);
		send.mockResolvedValueOnce({ ok: false, words: "x" });
		await user.type(screen.getByRole("textbox"), "d");
		await user.click(screen.getByRole("button", { name: "Send 1 answer" }));
		await waitFor(() => expect(send).toHaveBeenCalledTimes(3));
		expect(send.mock.calls[2]?.[0]).not.toBe(send.mock.calls[0]?.[0]);
	});

	it("puts typed words back when \"I'm not sure\" is unticked", async () => {
		const user = userEvent.setup();
		const actions = acts();
		render(<WeekScreen data={week()} actions={actions} />);
		const box = screen.getAllByRole("textbox")[0] as HTMLTextAreaElement;
		const tick = screen.getAllByRole("checkbox")[0] as HTMLElement;
		await user.type(box, "House 2");
		await user.click(tick);
		await user.click(tick);
		expect(box.value).toBe("House 2");
		await waitFor(() => expect(actions.save).toHaveBeenLastCalledWith({ question: "q1", words: "House 2" }));
	});

	it("gives a viewer nothing to answer with, and our reviewer a button that only opens the page", async () => {
		const user = userEvent.setup();
		const { unmount } = render(<WeekScreen data={week({ canAnswer: false, payments: [] })} actions={acts()} />);
		expect(screen.queryAllByRole("textbox")).toEqual([]);
		expect(screen.queryByRole("button", { name: /send|review|approve/i })).toBeNull();
		unmount();
		const actions = acts();
		render(<WeekScreen data={week({ canAnswer: false, canReview: true })} actions={actions} />);
		expect(screen.queryByRole("button", { name: /^approve/i })).toBeNull();
		await user.click(screen.getByRole("button", { name: /open the review page/i }));
		expect(actions.openReview).toHaveBeenCalledTimes(1);
	});

	it("says so when nothing is open, when payments can't be read, and when some are left out", () => {
		const { unmount } = render(<WeekScreen data={week({ open: 0, questions: [], paymentsAre: "not-in", payments: [] })} actions={acts()} />);
		expect(document.body.textContent).toMatch(/no questions/i);
		expect(document.body.textContent).toMatch(/once its bank export is in/i);
		expect(document.body.textContent).toMatch(/more questions may come/i);
		unmount();
		render(<WeekScreen data={week({ open: 45, paymentsLeftOut: 5 })} actions={acts()} />);
		expect(document.body.textContent).toMatch(/45 questions/);
		expect(document.body.textContent).toMatch(/5 more/);
	});
});
