// Ledger Desk's pages, tested in a simulated browser: my co-founder's tests of 31 December 2026, from
// the review of steps 0 to 21. They run the pages' own scripts (see open-page.ts) against made-up
// answers from Ledger Desk. My own tests of the pages' routes are in test/tenant/pages.spec.ts.
import { cleanup, screen, waitFor } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { type Answers, json, openPage, takeUnanswered, words } from "./open-page";

afterEach(() => {
	vi.unstubAllGlobals();
	document.body.innerHTML = "";
	// A page never asks Ledger Desk for something its test didn't expect.
	expect(takeUnanswered()).toEqual([]);
});

const button = (name: string | RegExp) => screen.findByRole("button", { name });
const press = async (name: string | RegExp) => userEvent.click(await button(name));

describe("our reviewer's page", () => {
	const claims = { company: "demo-builder", week: "2026-W51", approval: "appr-1", reviewer: "reviewer:r1", expires: Date.now() + 60 * 60 * 1000 };
	const linkOf = (given: object) => `/review?token=${btoa(JSON.stringify(given)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")}.made-up-signature`;
	// The whole week, with its payments and papers, as Ledger Desk answers it when it can read them all.
	const whole = { week: "2026-W51", paymentsAre: "listed", review: { answers: {}, messages: [], payments: {}, papers: [] } };
	const signedIn: Answers = {
		"GET /api/auth/organization/list": () => json([{ id: "demo-builder", name: "Demo builder" }]),
		"POST /review/week": () => json(whole),
	};
	const USED = "This link has already been used: the week was approved. Only the first decision counts.";
	const decide = async (choice: RegExp, reason = "") => {
		await userEvent.click(await screen.findByRole("radio", { name: choice }));
		if (reason !== "") await userEvent.type(screen.getByLabelText("Your reason"), reason);
		await press("Send my decision");
	};

	it("says a recorded approval is approved, in Ledger Desk's own words", async () => {
		const page = openPage("review", linkOf(claims), { ...signedIn, "POST /review": () => words("Approved. The worker has your answer and goes on with the week.") });
		await decide(/Approve the week/);
		expect(await screen.findByRole("heading", { name: "Approved" })).toBeTruthy();
		expect(page.main.textContent).toContain("Approved. The worker has your answer and goes on with the week.");
		expect(page.main.textContent).not.toMatch(/try again|didn't arrive/i);
	});

	it("says a recorded rejection is rejected", async () => {
		openPage("review", linkOf(claims), { ...signedIn, "POST /review": () => words("Rejected. Nothing goes back.") });
		await decide(/Reject the week/, "Line 7 is the wrong house");
		expect(await screen.findByRole("heading", { name: "Rejected" })).toBeTruthy();
	});

	it.each([
		["the answer is lost", () => null],
		["Ledger Desk fails after the click", () => new Response("<html>error 1101</html>", { status: 500, headers: { "content-type": "text/html" } })],
	])("never says a decision wasn't sent when nobody knows: %s", async (_what, lost) => {
		const page = openPage("review", linkOf(claims), { ...signedIn, "POST /review": lost });
		await decide(/Approve the week/, "Looks right");
		await screen.findByText(/didn't confirm your decision: it may already be recorded\. Send it again: it counts once\./);
		expect(page.main.textContent).not.toMatch(/not sent|wasn't recorded/i);
		// The decision and the reason are still there to send again.
		expect((screen.getByRole("radio", { name: /Approve the week/ }) as HTMLInputElement).checked).toBe(true);
		expect((screen.getByLabelText("Your reason") as HTMLTextAreaElement).value).toBe("Looks right");
	});

	// Its words changed on 31 December 2026: "it was recorded the first time" was untrue for someone who had
	// changed their choice in between, so Ledger Desk's answer now names the decision that was recorded.
	it.each([
		["the same choice again", /Approve the week/],
		["the other choice", /Reject the week/],
	])("after a lost answer, %s says which decision was recorded, and shows how the week stands", async (_what, second) => {
		const page = openPage("review", linkOf(claims), { ...signedIn, "POST /review": (_sent, times) => (times === 1 ? null : words(USED, 409)) });
		await decide(/Approve the week/);
		await screen.findByText(/didn't confirm your decision/);
		await decide(second);
		expect(await screen.findByRole("heading", { name: "Already decided" })).toBeTruthy();
		expect(page.main.textContent).toContain(USED);
		expect(page.main.textContent).not.toMatch(/you've just sent|recorded the first time/);
		// The week is read once more, below: our reviewer sees what was decided.
		await waitFor(() => expect(page.shownWeeks).toHaveLength(2));
	});

	it.each([
		["payments", { ...whole, paymentsAre: "unavailable" }],
		["papers", { ...whole, review: { answers: {}, messages: [] } }],
	])("a week whose %s couldn't be read comes with the warning and a way to read it again", async (_what, part) => {
		const page = openPage("review", linkOf(claims), { ...signedIn, "POST /review/week": (_sent, times) => json(times === 1 ? part : whole) });
		await userEvent.type(await screen.findByLabelText("Your reason"), "The totals agree");
		await screen.findByText(/Don't approve a week you haven't seen\./);
		// What could be read is shown all the same.
		expect(page.shownWeeks).toEqual([part]);
		await press("Try again");
		await waitFor(() => expect(page.shownWeeks).toEqual([part, whole]));
		expect(page.main.textContent).not.toContain("Don't approve a week you haven't seen");
		// A screen is drawn once in one place: the second one gets a place of its own.
		expect(page.shownIn[1]).not.toBe(page.shownIn[0]);
		expect((screen.getByLabelText("Your reason") as HTMLTextAreaElement).value).toBe("The totals agree");
	});

	it("an old link doesn't claim the week never went back", async () => {
		const page = openPage("review", linkOf({ ...claims, expires: Date.now() - 1000 }), signedIn);
		expect(await screen.findByRole("heading", { name: "This link has expired" })).toBeTruthy();
		expect(page.main.textContent).toContain("If you used it in time, your decision counts.");
		expect(page.main.textContent).not.toContain("so the week didn't go back on it");
	});

	it("reads the week again without losing the reason already typed", async () => {
		const page = openPage("review", linkOf(claims), { ...signedIn, "POST /review/week": (_sent, times) => (times === 1 ? null : json(whole)) });
		await userEvent.type(await screen.findByLabelText("Your reason"), "The totals agree");
		await press("Try again");
		await waitFor(() => expect(page.shownWeeks).toHaveLength(1));
		expect((screen.getByLabelText("Your reason") as HTMLTextAreaElement).value).toBe("The totals agree");
	});

	it("signed out in the middle: the typed reason comes back after signing in, the decision doesn't", async () => {
		openPage("review", linkOf(claims), {
			...signedIn,
			"POST /review": () => words("Sign in first, as the reviewer this link names.", 401),
			"POST /api/auth/email-otp/send-verification-otp": () => json({ success: true }),
			"POST /api/auth/sign-in/email-otp": () => json({ ok: true }),
		});
		await decide(/Reject the week/, "Line 7 is the wrong house");
		await userEvent.type(await screen.findByLabelText("Your email address"), "reviewer@example.test");
		await press("Send me a code");
		await userEvent.type(await screen.findByLabelText("The 6-digit code"), "123456");
		await press("Sign in");
		expect(((await screen.findByLabelText("Your reason")) as HTMLTextAreaElement).value).toBe("Line 7 is the wrong house");
		expect((screen.getByRole("radio", { name: /Reject the week/ }) as HTMLInputElement).checked).toBe(false);
	});

	it("a reason typed by one person never becomes the next person's", async () => {
		openPage("review", linkOf(claims), {
			...signedIn,
			"POST /review": () => words("Only the reviewer this link names, signed in, can decide this week.", 403),
			"POST /api/auth/sign-out": () => json({ success: true }),
		});
		await decide(/Approve the week/, "Not my week");
		await press("Sign in as someone else");
		await waitFor(() => expect((screen.getByLabelText("Your reason") as HTMLTextAreaElement).value).toBe(""));
	});

	it("reloaded, it says to open the link once more", async () => {
		const page = openPage("review", "/review", {});
		await screen.findByRole("heading", { name: "Open this page from your link" });
		expect(page.main.textContent).toContain("If you reloaded this page, open the link once more.");
	});
});

describe("the builder's page", () => {
	const WEEK = "2026-W51";
	const me = { email: "builder@example.test", company: "demo-builder", role: "builder", page: "made-up-page-word" };
	const companies = [
		{ id: "demo-builder", name: "Demo builder" },
		{ id: "demo-second", name: "Demo second" },
	];
	const question = (line: string, words: string) => ({
		id: `field:${line}:site`,
		reason: "No admitted rule says which site a payment belongs to.",
		asks: "Which site was it for?",
		line: { date: "2026-12-17", words, direction: "out", amount: "85000.00", currency: "PKR" },
	});
	const cement = question("L01", "MADE-UP CEMENT STORE");
	const sand = question("L02", "MADE-UP SAND SUPPLY");
	const checking = { state: "started", run: 1, exportIn: true, sentEverything: true };
	const collecting = { state: "waiting", run: null, exportIn: true, sentEverything: false };
	const weekOf = (process: object | null, questions: object[] = [], week = WEEK) => json({ week, process, questions });

	function open(process: object | null, questions: object[] = [], more: Answers = {}, at = `/app#week=${WEEK}`) {
		return openPage("app", at, {
			"GET /api/v1/me": () => json(me),
			"GET /api/auth/organization/list": () => json(companies),
			[`GET /api/v1/weeks/${WEEK}`]: () => weekOf(process, questions),
			...more,
		});
	}
	const theWeek = (week = WEEK) => screen.findByRole("heading", { name: `Week ${week}` });
	const box = () => screen.getByLabelText("Your message") as HTMLTextAreaElement;
	const answerAbout = async (words: string) => {
		const blank = (await screen.findByText(new RegExp(words))).closest("li") as HTMLElement;
		await userEvent.click([...blank.querySelectorAll("button")].find((one) => one.textContent === "Answer") as HTMLElement);
	};
	const csv = "Date,Description,Debit,Credit\n04/01/2027,MADE-UP CEMENT STORE,100.00,\n";
	const pick = async (label: string, file: File) => userEvent.upload(await screen.findByLabelText(label), file, { applyAccept: false });
	const EXPORT = "Add the bank export (CSV)";

	describe("a link from Claude or ChatGPT names its company", () => {
		it("opens at once when that company is already open", async () => {
			const page = open(checking, [], {}, `/app#week=${WEEK}&company=demo-builder`);
			await theWeek();
			expect(page.main.textContent).not.toContain("This link is for");
		});

		it("made for another of their companies, it asks first, and opens the week only there", async () => {
			let active = "demo-builder";
			const page = open(checking, [], {
				"GET /api/v1/me": () => json({ ...me, company: active }),
				"POST /api/auth/organization/set-active": (sent) => {
					active = (sent.body as { organizationId: string }).organizationId;
					return json({ id: active });
				},
			}, `/app#week=${WEEK}&company=demo-second`);
			await screen.findByRole("heading", { name: "This link is for another of your companies" });
			// Nothing of the company that happens to be open was read or shown meanwhile.
			expect(page.asked(`GET /api/v1/weeks/${WEEK}`)).toHaveLength(0);
			await press("Open Demo second");
			await theWeek();
			expect(active).toBe("demo-second");
			expect(page.asked(`GET /api/v1/weeks/${WEEK}`)).toHaveLength(1);
		});

		it("made for a company they don't belong to, it says so and offers their own", async () => {
			const page = open(checking, [], {}, `/app#week=${WEEK}&company=someone-else`);
			await screen.findByRole("heading", { name: "This link is for another company" });
			expect(page.main.textContent).toContain("You aren't a member of the company it was made for");
			expect(screen.queryByRole("button", { name: /someone-else/ })).toBeNull();
			await press("Stay in Demo builder");
			await theWeek();
		});
	});

	describe("a week stays with its company (31 December 2026)", () => {
		const GET_WEEK = `GET /api/v1/weeks/${WEEK}`;
		const picking = (first: string) => {
			let active = first;
			const answers: Answers = {
				"GET /api/v1/me": () => (active === "" ? json({ error: "Pick a company first." }, 409) : json({ ...me, company: active })),
				"GET /api/auth/organization/list-user-invitations": () => json([]),
				"POST /api/auth/organization/set-active": (sent) => {
					active = (sent.body as { organizationId: string }).organizationId;
					return json({ id: active });
				},
			};
			return answers;
		};

		it("the page's own address names it, so the page opened again after another one was picked elsewhere asks first", async () => {
			open(checking);
			await theWeek();
			const left = `/app${location.hash}`;
			expect(left).toBe(`/app#week=${WEEK}&company=demo-builder`);
			const again = open(checking, [], { "GET /api/v1/me": () => json({ ...me, company: "demo-second" }) }, left);
			await screen.findByRole("heading", { name: "This link is for another of your companies" });
			expect(again.asked(GET_WEEK)).toHaveLength(0);
		});

		it("another one picked on the page itself opens the same week at once", async () => {
			const page = open(checking, [], picking("demo-builder"));
			await theWeek();
			await press("Companies and invitations");
			await press("Demo second");
			await waitFor(() => expect(page.asked(GET_WEEK)).toHaveLength(2));
			await theWeek();
			expect(page.main.textContent).not.toContain("This link is for");
			expect(location.hash).toBe(`#week=${WEEK}&company=demo-second`);
		});

		it("but a link's own company still counts when they pick another one to start with", async () => {
			const page = open(checking, [], picking(""), `/app#week=${WEEK}&company=demo-second`);
			await press("Demo builder");
			await screen.findByRole("heading", { name: "This link is for another of your companies" });
			expect(page.asked(GET_WEEK)).toHaveLength(0);
		});

		it("an invitation accepted from its email opens the week, and nothing says that none is waiting", async () => {
			let member = false;
			const invitation = { id: "inv-1", status: "pending", organizationId: "demo-builder", organizationName: "Demo builder", role: "builder", expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString() };
			const page = open(checking, [], {
				"GET /api/v1/me": () => (member ? json(me) : json({ error: "Ask for an invitation." }, 403)),
				"GET /api/auth/organization/list": () => json(member ? [companies[0]] : []),
				"GET /api/auth/organization/list-user-invitations": () => json(member ? [] : [invitation]),
				"POST /api/auth/organization/accept-invitation": () => {
					member = true;
					return json({ invitation });
				},
			}, `/app?invitation=inv-1#week=${WEEK}`);
			await press("Accept");
			await theWeek();
			expect(page.main.textContent).not.toContain("No invitation is waiting");
			expect(location.search).toBe("");
		});
	});

	describe("no question means different things before, during and after the check", () => {
		it("before the check: the questions are still to come", async () => {
			const page = open(collecting);
			await theWeek();
			expect(page.main.textContent).toContain("No questions yet. They come once this week's check starts.");
			expect(page.main.textContent).not.toMatch(/No questions for you|Nothing is open for you/);
		});

		it("during the check: one may still come, and Look again reads the week again", async () => {
			const page = open(checking, [], { [`GET /api/v1/weeks/${WEEK}`]: (_sent, times) => weekOf(checking, times === 1 ? [] : [cement]) });
			await theWeek();
			expect(page.main.textContent).toContain("so one may still come");
			await press("Look again");
			expect(await screen.findByText(/MADE-UP CEMENT STORE/)).toBeTruthy();
			expect(screen.getByRole("button", { name: "Not sure" })).toBeTruthy();
		});

		it("Look again that fails says so, and leaves everything as it was", async () => {
			const page = open(checking, [cement], { [`GET /api/v1/weeks/${WEEK}`]: (_sent, times) => (times === 1 ? weekOf(checking, [cement]) : null) });
			await theWeek();
			await userEvent.type(box(), "half an ans");
			await press("Look again");
			await screen.findByText(/The week couldn't be read again/);
			expect(page.main.textContent).toContain("MADE-UP CEMENT STORE");
			expect(box().value).toBe("half an ans");
		});

		it("Look again says that nothing is new only when nothing is", async () => {
			const readings = [weekOf(checking, [cement]), weekOf(checking, [cement]), weekOf(checking, [sand]), weekOf({ ...checking, state: "sent-back" }, [sand])];
			const page = open(checking, [cement], { [`GET /api/v1/weeks/${WEEK}`]: (_sent, times) => readings[times - 1] ?? null });
			await theWeek();
			await press("Look again");
			await screen.findByText("Nothing new yet.");
			// As many questions as before, but another one: it is said in the conversation too.
			await press("Look again");
			await screen.findByText(/MADE-UP SAND SUPPLY/);
			expect(page.main.textContent).not.toContain("Nothing new yet.");
			expect(page.main.textContent?.match(/One question for you this week/g)).toHaveLength(2);
			await press("Look again");
			await button("Download the checked week");
			expect(page.main.textContent).not.toContain("Nothing new yet.");
		});

		it("an older reading that arrives late never brings back a question just answered", async () => {
			let arrive = () => {};
			const page = open(checking, [cement, sand], {
				[`GET /api/v1/weeks/${WEEK}`]: (_sent, times) =>
					times === 1 ? weekOf(checking, [cement, sand]) : times === 2 ? new Promise((resolve) => (arrive = () => resolve(weekOf(checking, [cement, sand])))) : weekOf(checking, [sand]),
				[`POST /api/v1/weeks/${WEEK}/chat`]: () => json({ reply: "Your answer is kept.", questions: [sand], answer: { status: "recorded" } }),
			});
			await theWeek();
			await press("Look again");
			await userEvent.click((await screen.findAllByRole("button", { name: "Not sure" }))[0] as HTMLElement);
			await screen.findByText(/Your answer is kept\./);
			arrive();
			await new Promise((resolve) => setTimeout(resolve, 20));
			expect(screen.queryByText(/MADE-UP CEMENT STORE/)).toBeNull();
			// Said once, when the page opened, and not again.
			expect(page.main.textContent?.match(/2 questions for you this week/g)).toHaveLength(1);
		});

		it("an older reading that fails says nothing once a newer one was shown", async () => {
			const waiting: ((answer: Response | null) => void)[] = [];
			const page = open(checking, [cement], { [`GET /api/v1/weeks/${WEEK}`]: (_sent, times) => (times === 1 ? weekOf(checking, [cement]) : new Promise((resolve) => waiting.push(resolve))) });
			await theWeek();
			await press("Look again");
			await press("Look again");
			await waitFor(() => expect(waiting).toHaveLength(2));
			waiting[1]!(weekOf(checking, [cement, sand]));
			await screen.findByText(/MADE-UP SAND SUPPLY/);
			waiting[0]!(null);
			await new Promise((resolve) => setTimeout(resolve, 20));
			expect(page.main.textContent).not.toContain("couldn't be read again");
			// The newest one's failure is still said.
			await press("Look again");
			await waitFor(() => expect(waiting).toHaveLength(3));
			waiting[2]!(null);
			await screen.findByText(/The week couldn't be read again/);
		});

		it.each([403, 409])("refused with %i when it looks again, it starts over instead of asking the same", async (status) => {
			const page = open(checking, [], { [`GET /api/v1/weeks/${WEEK}`]: (_sent, times) => (times === 1 ? weekOf(checking) : json({ error: "You're no longer an active member of this company." }, status)) });
			await theWeek();
			await press("Look again");
			await screen.findByText(/The week couldn't be read again/);
			await press("Start again");
			await waitFor(() => expect(page.asked("GET /api/v1/me")).toHaveLength(2));
		});

		it("while the week waits for the builder's answers, it says until when, and no longer once they are in", async () => {
			const answerBy = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
			const page = open({ ...checking, answerBy }, [cement], { [`POST /api/v1/weeks/${WEEK}/chat`]: () => json({ reply: "Your answer is kept.", questions: [], answer: { status: "recorded" } }) });
			await theWeek();
			expect(page.main.textContent).toContain(`Ledger Desk waits for your answers until ${new Date(answerBy).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}.`);
			await press("Not sure");
			await screen.findByText(/Your answer is kept\./);
			expect(page.main.textContent).not.toContain("waits for your answers");
		});

		it("nor once a later check asks something new, which the next message brings: the week waits only once", async () => {
			const answerBy = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
			const page = open({ ...checking, answerBy }, [cement], { [`POST /api/v1/weeks/${WEEK}/chat`]: (_sent, times) => json({ reply: times === 1 ? "Your answer is kept." : "Your message is kept.", questions: times === 1 ? [] : [sand] }) });
			await theWeek();
			await press("Not sure");
			await screen.findByText(/Your answer is kept\./);
			await userEvent.type(box(), "The steel was for both sites.");
			await press("Send");
			await screen.findByText(/MADE-UP SAND SUPPLY/);
			expect(page.main.textContent).not.toContain("waits for your answers");
			expect(page.main.textContent).toContain("Ledger Desk is checking this week.");
			// The same when the new question comes while the last one is still open.
			const both = open({ ...checking, answerBy }, [cement], { [`POST /api/v1/weeks/${WEEK}/chat`]: () => json({ reply: "Your message is kept.", questions: [cement, sand] }) });
			await theWeek();
			await userEvent.type(box(), "The steel was for both sites.");
			await press("Send");
			await screen.findByText(/MADE-UP SAND SUPPLY/);
			expect(both.main.textContent).not.toContain("waits for your answers");
		});

		it("but a message that changes no question leaves that time as it was", async () => {
			const answerBy = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
			const page = open({ ...checking, answerBy }, [cement, sand], { [`POST /api/v1/weeks/${WEEK}/chat`]: () => json({ reply: "Your answer is kept.", questions: [sand] }) });
			await theWeek();
			await userEvent.click((await screen.findAllByRole("button", { name: "Not sure" }))[0] as HTMLElement);
			await screen.findByText(/Your answer is kept\./);
			expect(page.main.textContent).toContain("Ledger Desk waits for your answers until");
		});

		it("nor once that time is over, on a page left open since", async () => {
			const page = open({ ...checking, answerBy: new Date(Date.now() - 1000).toISOString() }, [cement]);
			await theWeek();
			expect(page.main.textContent).not.toContain("waits for your answers");
			expect(page.main.textContent).toContain("Ledger Desk is checking this week.");
		});

		it.each([
			["rejected", "Our reviewer didn't approve this week, so nothing went back."],
			["expired", "The week wasn't approved and sent back within 24 hours, so nothing went back."],
		])("once their review is %s, nothing says that the week is still being checked", async (review, said) => {
			const page = open({ ...checking, review });
			await theWeek();
			expect(page.main.textContent).toContain(said);
			expect(page.main.textContent).toContain("No question waits for an answer. This week's check is over.");
			expect(page.main.textContent).not.toMatch(/still being checked|is checking this week|may still come/);
		});

		it("while our reviewer has the week: it is checked, and no more questions will come", async () => {
			const page = open({ ...checking, review: "waiting" });
			await theWeek();
			expect(page.main.textContent).toContain("Checked. Our reviewer is looking at this week now.");
			expect(page.main.textContent).toContain("No question waits for an answer. This week's check is done, so no more will come.");
			expect(page.main.textContent).not.toMatch(/still being checked|is checking this week|may still come/);
			cleanup();
			const asked = open({ ...checking, review: "approved" }, [cement]);
			await theWeek();
			expect(asked.main.textContent).toContain("Our reviewer approved this week. It hasn't gone back to you yet.");
			expect(asked.main.textContent).toContain("This week's check is done, and one question stayed open.");
		});

		it("after the check: an answer is only kept, and the page says so", async () => {
			const page = open({ state: "sent-back", run: 1, exportIn: true, sentEverything: true }, [cement, sand]);
			await theWeek();
			expect(page.main.textContent).toContain("This week's check is over, and 2 questions stayed open.");
			expect(page.main.textContent).toContain("this check won't read them");
			expect(page.main.textContent).not.toContain("a guess would make a wrong line in your checked week");
		});
	});

	describe("words typed for one question never become the answer to another", () => {
		it("they wait with their own question, and come back when it is picked again", async () => {
			open(checking, [cement, sand]);
			await answerAbout("MADE-UP CEMENT STORE");
			await userEvent.type(box(), "House 2");
			await answerAbout("MADE-UP SAND SUPPLY");
			expect(box().value).toBe("");
			await answerAbout("MADE-UP CEMENT STORE");
			expect(box().value).toBe("House 2");
		});

		it("not even after Cancel", async () => {
			open(checking, [cement, sand]);
			await answerAbout("MADE-UP CEMENT STORE");
			await userEvent.type(box(), "House 2");
			await press("Cancel");
			expect(box().value).toBe("House 2");
			await answerAbout("MADE-UP SAND SUPPLY");
			expect(box().value).toBe("");
		});

		it("not even when an answer that wasn't kept was put back", async () => {
			open(checking, [cement, sand], { [`POST /api/v1/weeks/${WEEK}/chat`]: () => json({ error: "Your role may not do that." }, 403) });
			await answerAbout("MADE-UP CEMENT STORE");
			await userEvent.type(box(), "House 2");
			await press("Send");
			await waitFor(() => expect(box().value).toBe("House 2"));
			await answerAbout("MADE-UP SAND SUPPLY");
			expect(box().value).toBe("");
		});

		it("nor are they lost when their own question has gone meanwhile", async () => {
			const taken = "Your answer wasn't kept: This question already has an answer: “House 5”.";
			open(checking, [cement, sand], { [`POST /api/v1/weeks/${WEEK}/chat`]: () => json({ reply: taken, questions: [sand], answer: { status: "refused" } }) });
			await answerAbout("MADE-UP CEMENT STORE");
			await userEvent.type(box(), "House 2");
			await press("Send");
			await waitFor(() => expect(box().value).toBe("House 2"));
			await waitFor(() => expect(screen.queryByText(/MADE-UP CEMENT STORE/)).toBeNull());
			await answerAbout("MADE-UP SAND SUPPLY");
			// They stay in the box, and no words name a button that isn't there.
			expect(box().value).toBe("House 2");
			expect(await screen.findByText(/that question isn't open any more/)).toBeTruthy();
			expect(screen.queryByText(/press its “Answer”/)).toBeNull();
			await userEvent.clear(box());
			await answerAbout("MADE-UP SAND SUPPLY");
			expect(screen.getByText(/Answering: Bank line L02/)).toBeTruthy();
		});

		it("and those that waited with a question someone else has answered are shown, not dropped", async () => {
			const page = open(checking, [cement, sand], { [`GET /api/v1/weeks/${WEEK}`]: (_sent, times) => weekOf(checking, times === 1 ? [cement, sand] : [sand]) });
			await answerAbout("MADE-UP CEMENT STORE");
			await userEvent.type(box(), "House 2");
			await answerAbout("MADE-UP SAND SUPPLY");
			expect(page.main.textContent).not.toContain("House 2");
			await press("Look again");
			await waitFor(() => expect(screen.queryByText(/MADE-UP CEMENT STORE/)).toBeNull());
			expect(page.main.textContent).toContain("What you typed about bank line L01 wasn't sent: “House 2”.");
		});

		it("words typed before any question was picked become the answer they were typed for", async () => {
			const page = open(checking, [cement], { [`POST /api/v1/weeks/${WEEK}/chat`]: () => json({ reply: "Your answer is kept.", questions: [], answer: { status: "recorded" } }) });
			await theWeek();
			await userEvent.type(box(), "House 2");
			await answerAbout("MADE-UP CEMENT STORE");
			await press("Send");
			await screen.findByText(/Your answer is kept\./);
			expect(page.asked(`POST /api/v1/weeks/${WEEK}/chat`)[0]?.body).toMatchObject({ text: "House 2", answer: { question: cement.id } });
		});
	});

	describe("the bank export", () => {
		it("a file still being read when another week is opened is sent into neither", async () => {
			const page = open(null, [], { "GET /api/v1/weeks/2026-W50": () => weekOf(null, [], "2026-W50") });
			await theWeek();
			let arrive = (_bytes: ArrayBuffer) => {};
			const slow = Object.assign(new File([csv], "slow.csv", { type: "text/csv" }), { arrayBuffer: () => new Promise<ArrayBuffer>((resolve) => (arrive = resolve)) });
			await pick(EXPORT, slow);
			const week = screen.getByLabelText("Open another week");
			await userEvent.clear(week);
			await userEvent.type(week, "2026-W50");
			await press("Open");
			await theWeek("2026-W50");
			arrive(new TextEncoder().encode(csv).buffer);
			await new Promise((resolve) => setTimeout(resolve, 20));
			expect(page.sent.filter(({ method }) => method === "POST")).toEqual([]);
		});

		it("a file that can't be read says so", async () => {
			const page = open(null);
			await theWeek();
			await pick(EXPORT, Object.assign(new File([csv], "gone.csv"), { arrayBuffer: () => Promise.reject(new Error("NotReadableError")) }));
			await screen.findByText("That file couldn't be read. Try another.");
			expect(page.sent.filter(({ method }) => method === "POST")).toEqual([]);
		});

		it("a file saved with older letters is refused before a payee's name is changed", async () => {
			const page = open(null);
			await theWeek();
			// "CAFÉ" as older programs save it: one byte that is no letter in UTF-8.
			const bytes = new Uint8Array([...new TextEncoder().encode("Date,Description,Debit,Credit\n2026-12-17,CAF"), 0xc9, ...new TextEncoder().encode(",100.00,\n")]);
			await pick(EXPORT, new File([bytes], "old.csv"));
			await screen.findByText(/CSV UTF-8/);
			expect(page.sent.filter(({ method }) => method === "POST")).toEqual([]);
		});

		it("asks which comes first, the day or the month, and sends the same file again with the answer", async () => {
			const page = open(null, [], {
				[`POST /api/v1/weeks/${WEEK}/export`]: (sent, times) =>
					times === 1 ? json({ status: "refused", asks: "date-order", reason: "The bank export was refused, and nothing was recorded. Row 2: ..." }) : json({ status: "imported", lines: 1, notices: [], order: (sent.body as { dateOrder?: string }).dateOrder }),
			});
			await theWeek();
			await pick(EXPORT, new File([csv], "export.csv"));
			await screen.findByText(/doesn't show whether the day or the month comes first/);
			await press("The day comes first");
			await screen.findByText(/The bank export is in: 1 bank line\./);
			const [first, second] = page.asked(`POST /api/v1/weeks/${WEEK}/export`).map(({ body }) => body as Record<string, unknown>);
			expect(first).toEqual({ requestId: expect.any(String), csv, fileName: "export.csv" });
			expect(second).toEqual({ requestId: expect.any(String), csv, fileName: "export.csv", dateOrder: "day-first" });
			// A new request: the first one was answered, and its answer would only come back again.
			expect(second?.requestId).not.toBe(first?.requestId);
		});

		it("names payments that look the same, so a payment the bank listed twice is seen", async () => {
			const twin = { line: "L05", text: "Looks the same as line L04.", date: "2026-12-17", words: "MADE-UP CEMENT STORE", direction: "out", amount: "85000.00", currency: "PKR" };
			open(null, [], { [`POST /api/v1/weeks/${WEEK}/export`]: () => json({ status: "imported", lines: 7, notices: [twin] }) });
			await theWeek();
			await pick(EXPORT, new File([csv], "export.csv"));
			await screen.findByText(/The bank export is in: 7 bank lines\./);
			expect(await screen.findByText(/2026-12-17, MADE-UP CEMENT STORE, PKR 85,000\.00 out/)).toBeTruthy();
			expect(screen.getByText(/looks the same as line L04/i)).toBeTruthy();
		});

		it.each([
			["both balances", { opening: "1000000.00", closing: "1155960.00" }, "The bank export is in: 7 bank lines. It also gives an opening balance of PKR 1,000,000.00 and a closing balance of PKR 1,155,960.00, which aren't counted as payments."],
			["one balance", { closing: "500000.00" }, "The bank export is in: 7 bank lines. It also gives a closing balance of PKR 500,000.00, which isn't counted as a payment."],
			["no balance", {}, "The bank export is in: 7 bank lines."],
		])("with %s: the page says what it didn't count as a payment, so a payment with those words isn't missed", async (_name, balances, words) => {
			open(null, [], { [`POST /api/v1/weeks/${WEEK}/export`]: () => json({ status: "imported", lines: 7, currency: "PKR", ...balances, notices: [] }) });
			await theWeek();
			await pick(EXPORT, new File([csv], "export.csv"));
			expect(await screen.findByText(words)).toBeTruthy();
		});

		it("added again when it is already in: the page says so, and shows it as in", async () => {
			const reason = "This week's bank export is already in. Nothing was added twice.";
			const page = open(null, [], {
				[`GET /api/v1/weeks/${WEEK}`]: (_sent, times) => weekOf(times === 1 ? null : collecting),
				[`POST /api/v1/weeks/${WEEK}/export`]: () => json({ status: "refused", alreadyIn: true, reason }),
			});
			await theWeek();
			await pick(EXPORT, new File([csv], "export.csv"));
			await screen.findByText(new RegExp(reason));
			expect(screen.queryByLabelText(EXPORT)).toBeNull();
			expect(page.main.textContent).not.toContain("Not in yet");
		});

		it("picked while a message is still on its way: it is kept ready, and needs no picking again", async () => {
			let arrive = () => {};
			const page = open(null, [], {
				[`GET /api/v1/weeks/${WEEK}`]: (_sent, times) => weekOf(times === 1 ? null : collecting),
				[`POST /api/v1/weeks/${WEEK}/chat`]: () => new Promise((resolve) => (arrive = () => resolve(json({ reply: "Your message is kept.", questions: [], message: { status: "recorded" } })))),
				[`POST /api/v1/weeks/${WEEK}/export`]: () => json({ status: "imported", lines: 1, notices: [] }),
			});
			await theWeek();
			await userEvent.type(box(), "The steel was for both sites.");
			await press("Send");
			await pick(EXPORT, new File([csv], "export.csv"));
			await screen.findByText(/what you sent is still on its way/);
			expect(page.asked(`POST /api/v1/weeks/${WEEK}/export`)).toHaveLength(0);
			arrive();
			await screen.findByText(/Your message is kept\./);
			await press("Try again");
			await screen.findByText(/The bank export is in: 1 bank line\./);
		});

		it("a file picked while the week is read again keeps its question: the panel around it is drawn anew", async () => {
			let arrive = () => {};
			let answer = () => {};
			const page = open({ state: "waiting", run: null, exportIn: false, sentEverything: false }, [], {
				[`GET /api/v1/weeks/${WEEK}`]: (_sent, times) => {
					const now = weekOf({ state: "waiting", run: null, exportIn: false, sentEverything: times > 1 });
					return times === 1 ? now : new Promise((resolve) => (arrive = () => resolve(now)));
				},
				[`POST /api/v1/weeks/${WEEK}/sent-everything`]: () => json({ status: "recorded", start: { status: "waiting" } }),
				[`POST /api/v1/weeks/${WEEK}/export`]: () => new Promise((resolve) => (answer = () => resolve(json({ status: "refused", asks: "date-order", reason: "Row 2: ..." })))),
			});
			await theWeek();
			await press("I've sent everything");
			await press("Yes, start the check");
			await waitFor(() => expect(page.asked(`GET /api/v1/weeks/${WEEK}`)).toHaveLength(2));
			await pick(EXPORT, new File([csv], "export.csv"));
			await waitFor(() => expect(page.asked(`POST /api/v1/weeks/${WEEK}/export`)).toHaveLength(1));
			arrive();
			await screen.findByText(/Thanks: that's recorded\./);
			answer();
			await screen.findByText(/Which is it, in dates such as 04\/01\?/);
			expect(screen.getByRole("button", { name: "The day comes first" })).toBeTruthy();
			// Where the keyboard was, it stays, though the panel is drawn anew.
			screen.getByRole("button", { name: "The day comes first" }).focus();
			expect(screen.getAllByLabelText(EXPORT)).toHaveLength(1);
		});

		it("what was confirmed is shown even when the week can't be read and a newer answer came in between", async () => {
			let fail = () => {};
			const twin = { line: "L05", text: "Looks the same as line L04.", date: "2026-12-17", words: "MADE-UP CEMENT STORE", direction: "out", amount: "85000.00", currency: "PKR" };
			const page = open(null, [], {
				[`GET /api/v1/weeks/${WEEK}`]: (_sent, times) => (times === 1 ? weekOf(null) : new Promise((resolve) => (fail = () => resolve(null)))),
				[`POST /api/v1/weeks/${WEEK}/export`]: () => json({ status: "imported", lines: 7, notices: [twin] }),
				[`POST /api/v1/weeks/${WEEK}/chat`]: () => json({ reply: "Your message is kept.", questions: [], message: { status: "recorded" } }),
			});
			await theWeek();
			await pick(EXPORT, new File([csv], "export.csv"));
			await waitFor(() => expect(page.asked(`GET /api/v1/weeks/${WEEK}`)).toHaveLength(2));
			await userEvent.type(box(), "The steel was for both sites.");
			await press("Send");
			await screen.findByText(/Your message is kept\./);
			fail();
			await screen.findByText(/The bank export is in: 7 bank lines\./);
			expect(screen.getByText(/looks the same as line L04/i)).toBeTruthy();
			await screen.findByText(/The week couldn't be read again/);
			expect(screen.queryByLabelText(EXPORT)).toBeNull();
		});

		it("once it is in, the page says so even if the week can't be read again", async () => {
			const page = open(null, [], {
				[`GET /api/v1/weeks/${WEEK}`]: (_sent, times) => (times === 1 ? weekOf(null) : null),
				[`POST /api/v1/weeks/${WEEK}/export`]: () => json({ status: "imported", lines: 7, notices: [] }),
			});
			await theWeek();
			await pick(EXPORT, new File([csv], "export.csv"));
			await screen.findByText(/The bank export is in: 7 bank lines\./);
			await screen.findByText(/The week couldn't be read again/);
			expect(page.main.textContent).not.toContain("Nothing has come in for this week yet.");
			expect(screen.queryByLabelText(EXPORT)).toBeNull();
		});
	});

	describe("a receipt sent while our reviewer has the week changes what they approve", () => {
		const CHAT = `POST /api/v1/weeks/${WEEK}/chat`;
		const photo = () => new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], "late.jpg", { type: "image/jpeg" });
		const kept: Answers = { [CHAT]: () => json({ reply: "Your receipt is kept.", questions: [], paper: { status: "added", paper: "P02" } }) };
		const attach = async () => {
			await pick("Attach a receipt photo", photo());
			await screen.findByText("late.jpg");
		};

		it.each(["waiting", "approved"])("so the page says it beside the button, and asks once before it goes (%s)", async (review) => {
			const page = open({ ...checking, review }, [], kept);
			await theWeek();
			expect(page.main.textContent).toContain("A new receipt changes the week, so it won't go back until a person has looked at it.");
			await attach();
			await press("Send");
			await press("Not now");
			expect(page.asked(CHAT)).toHaveLength(0);
			expect(screen.getByText("late.jpg")).toBeTruthy();
			await press("Send");
			await press("Yes, send it");
			await waitFor(() => expect(page.asked(CHAT)).toHaveLength(1));
			expect(page.asked(CHAT)[0]?.body).toMatchObject({ photo: { fileName: "late.jpg", agreed: true } });
		});

		// The page may not know yet that our reviewer has the week: Ledger Desk asks then.
		const ASKS = "Our reviewer has this week now. If you send this receipt, the week won't go back until a person has looked at it.";
		const asksFirst: Answers = {
			[CHAT]: (sent) =>
				(sent.body as { photo: { agreed?: true } }).photo.agreed === true
					? json({ reply: "Your receipt is kept with the week's records.", questions: [cement], paper: { status: "added", paper: "P02" }, message: { status: "recorded" } })
					: json({ asks: "late-receipt", error: ASKS }, 409),
			[`GET /api/v1/weeks/${WEEK}`]: (_sent, times) => weekOf(times === 1 ? checking : { ...checking, review: "waiting" }, [cement]),
		};
		const sendBoth = async () => {
			await theWeek();
			await userEvent.type(box(), "Cement for house 2.");
			await attach();
			await press("Send");
			await screen.findByText(new RegExp(ASKS.slice(0, 40)));
		};

		it("and a page that doesn't know it yet asks all the same, before anything is kept", async () => {
			const page = open(checking, [cement], asksFirst);
			await sendBoth();
			// Not sent, and never called kept. The page has read the week again, so it knows now.
			expect(page.main.textContent).toContain("Not sent yet.");
			expect(page.main.textContent).not.toContain("Your receipt is kept");
			await screen.findByText(/Checked\. Our reviewer is looking at this week now\./);
			await press("Yes, send it");
			await screen.findByText(/Your receipt is kept with the week's records\./);
			const [first, second] = page.asked(CHAT).map(({ body }) => body as { messageId: string; text: string; photo: Record<string, unknown> });
			expect(first?.photo).not.toHaveProperty("agreed");
			// The same message, so it is kept once however often it is sent.
			expect(second).toEqual({ ...first, photo: { ...first?.photo, agreed: true } });
			expect(page.asked(CHAT)).toHaveLength(2);
			expect(screen.queryByRole("button", { name: "Yes, send it" })).toBeNull();
		});

		it("and Not now gives back what was written, with nothing sent", async () => {
			const page = open(checking, [cement], asksFirst);
			await sendBoth();
			await press("Not now");
			expect(box().value).toBe("Cement for house 2.");
			expect(screen.getAllByText("late.jpg").length).toBeGreaterThan(0);
			expect(page.main.textContent).toContain("Not sent.");
			expect(page.asked(CHAT)).toHaveLength(1);
			// The page knows by now, so it asks by itself, and says yes with the photo.
			await press("Send");
			await press("Yes, send it");
			await waitFor(() => expect(page.asked(CHAT)).toHaveLength(2));
			expect(page.asked(CHAT)[1]?.body).toMatchObject({ text: "Cement for house 2.", photo: { fileName: "late.jpg", agreed: true } });
		});

		it("words alone go at once, and so does a receipt before our reviewer is asked", async () => {
			const page = open({ ...checking, review: "waiting" }, [], kept);
			await theWeek();
			await userEvent.type(box(), "The steel was for both sites.");
			await press("Send");
			await waitFor(() => expect(page.asked(CHAT)).toHaveLength(1));
			const before = open(checking, [], kept);
			await theWeek();
			expect(before.main.textContent).not.toContain("A new receipt changes the week");
			await attach();
			await press("Send");
			await waitFor(() => expect(before.asked(CHAT)).toHaveLength(1));
		});
	});

	// Made stricter on 2 January 2027 (step 23): the week is read again with its start recorded, as the server gives
	// it, or can't be read again, and both times the page says "about to start", and never that the check is under way.
	it.each([
		["and the week is read again", true],
		["even when the week can't be read again", false],
	] as const)("says when a check usually starts within the hour, and doesn't offer to start it again, %s", async (_what, reads) => {
		const ready = { state: "waiting", run: null, exportIn: true, sentEverything: false };
		const page = open(ready, [], {
			[`GET /api/v1/weeks/${WEEK}`]: (_sent, times) => (times === 1 ? weekOf(ready) : reads ? weekOf({ state: "starting", run: 1, exportIn: true, sentEverything: true }) : null),
			[`POST /api/v1/weeks/${WEEK}/sent-everything`]: () => json({ status: "recorded", start: { status: "starting" } }),
		});
		await theWeek();
		await press("I've sent everything");
		await press("Yes, start the check");
		expect(await screen.findByText(/The week's check usually starts within the hour\./)).toBeTruthy();
		await waitFor(() => expect(page.main.textContent).toContain("The week's check is about to start."));
		expect(page.main.textContent).not.toMatch(/is checking this week/);
		expect(screen.queryByRole("button", { name: "I've sent everything" })).toBeNull();
	});

	it("doesn't offer to start a check that already started without the builder's word", async () => {
		open({ state: "started", run: 1, exportIn: true, sentEverything: false });
		await theWeek();
		expect(screen.queryByRole("button", { name: "I've sent everything" })).toBeNull();
	});

	// Step 23 (2 January 2027): a check that stopped because somebody left says so, in words that name nobody.
	it("says why a week's check stopped, where the week gives a reason, and only that it stopped where it gives none", async () => {
		const STOPPED = "The check stopped on something a person must look at.";
		const WHY = "The builder who started this check is no longer a builder here.";
		const first = open({ state: "blocked", run: 1, exportIn: true, sentEverything: true, why: WHY });
		await theWeek();
		expect(first.main.textContent).toContain(`${STOPPED} ${WHY}`);
		cleanup();
		const second = open({ state: "blocked", run: 1, exportIn: true, sentEverything: true });
		await theWeek();
		expect(second.main.textContent).toContain(STOPPED);
		expect(second.main.textContent).not.toContain("no longer");
	});

	it("says that a check is about to start while its start is only recorded, and offers no button to start it again", async () => {
		// Started at its fallback time, so nobody said that everything is sent: only the state hides the button.
		const page = open({ state: "starting", run: 1, exportIn: true, sentEverything: false });
		await theWeek();
		expect(page.main.textContent).toContain("The week's check is about to start.");
		expect(page.main.textContent).toContain("No questions yet. They come once this week's check starts.");
		expect(page.main.textContent).not.toMatch(/still being checked|is checking this week|may still come/);
		expect(screen.queryByRole("button", { name: "I've sent everything" })).toBeNull();
	});

	it("an invitation opened while signed in with another address says why nothing is waiting", async () => {
		const page = open(checking, [], { "GET /api/auth/organization/list-user-invitations": () => json([]) }, `/app?invitation=inv-1#week=${WEEK}`);
		await theWeek();
		expect(page.main.textContent).toContain("No invitation is waiting for builder@example.test.");
	});

	it("Open says how to write a week it can't read", async () => {
		open(checking);
		await theWeek();
		const week = screen.getByLabelText("Open another week");
		await userEvent.clear(week);
		await userEvent.type(week, "51");
		await press("Open");
		expect(await screen.findByText("Write the week like 2026-W51.")).toBeTruthy();
	});

	it("removed from the company meanwhile, Try again starts over instead of asking for the same week", async () => {
		const page = open(checking, [], { [`GET /api/v1/weeks/${WEEK}`]: () => json({ error: "You're no longer an active member of this company." }, 403) });
		await screen.findByRole("heading", { name: "Something went wrong" });
		await press("Try again");
		await waitFor(() => expect(page.asked("GET /api/v1/me")).toHaveLength(2));
	});

	it("an address half typed in People stays when the week is read again", async () => {
		open(checking);
		await theWeek();
		await userEvent.type(screen.getByLabelText("Invite someone by email"), "colleague@exam");
		await press("Look again");
		await waitFor(() => expect((screen.getByLabelText("Invite someone by email") as HTMLInputElement).value).toBe("colleague@exam"));
	});

	describe("signing in", () => {
		const signedOut: Answers = { "GET /api/v1/me": () => json({ error: "Sign in first." }, 401) };
		const askForCode = async () => {
			await userEvent.type(await screen.findByLabelText("Your email address"), "builder@example.test");
			await press("Send me a code");
		};

		it("a failure at Ledger Desk isn't blamed on the address", async () => {
			const page = open(null, [], { ...signedOut, "POST /api/auth/email-otp/send-verification-otp": () => new Response("", { status: 500 }) });
			await askForCode();
			await screen.findByText("Ledger Desk couldn't send a code now. Try again in a moment.");
			expect(page.main.textContent).not.toContain("Check it and try again");
		});

		it("nor on the code", async () => {
			const page = open(null, [], {
				...signedOut,
				"POST /api/auth/email-otp/send-verification-otp": () => json({ success: true }),
				"POST /api/auth/sign-in/email-otp": () => new Response("", { status: 500 }),
			});
			await askForCode();
			await userEvent.type(await screen.findByLabelText("The 6-digit code"), "123456");
			await press("Sign in");
			await screen.findByText("Ledger Desk couldn't sign you in now. Try again in a moment.");
			expect(page.main.textContent).not.toContain("That code didn't work");
		});
	});
});

describe("the page that connects an AI app", () => {
	const request = "/app/connect?client_id=https%3A%2F%2Fclaude.ai%2Fclient.json&sig=made-up";
	const signedIn: Answers = {
		"GET /api/v1/me": () => json({ email: "builder@example.test", company: "demo-builder", role: "builder", page: "made-up-page-word" }),
		"GET /api/auth/organization/list": () => json([{ id: "demo-builder", name: "Demo builder" }]),
	};
	const APP = "GET /api/auth/oauth2/public-client?client_id=https%3A%2F%2Fclaude.ai%2Fclient.json";

	it("a lost connection isn't an app Ledger Desk doesn't know", async () => {
		const page = openPage("connect", request, { ...signedIn, [APP]: (_sent, times) => (times === 1 ? null : json({ client_name: "Claude" })) });
		await screen.findByRole("heading", { name: "Something went wrong" });
		expect(page.main.textContent).not.toContain("doesn't know this app");
		await press("Try again");
		expect(await screen.findByRole("heading", { name: "Connect Claude?" })).toBeTruthy();
	});

	it("says what the app can do and can't, and how long it stays connected, before the person allows it", async () => {
		const page = openPage("connect", request, { ...signedIn, [APP]: () => json({ client_name: "Claude" }) });
		await screen.findByRole("heading", { name: "Connect Claude?" });
		for (const words of ["Start a week's check, after you say yes.", "Approve a week, delete anything, or see another company.", "Until you disconnect it in that app, or the app hasn't used it for 30 days. Telling you about your weeks counts as use. Signing out here doesn't end it."]) expect(page.main.textContent).toContain(words);
		expect(screen.getByRole("button", { name: "Allow" })).toBeTruthy();
		expect(screen.getByRole("button", { name: "Don't allow" })).toBeTruthy();
	});

	it("an app Ledger Desk really doesn't know is still refused", async () => {
		const page = openPage("connect", request, { ...signedIn, [APP]: () => json({ error: "invalid_client" }, 404) });
		await screen.findByRole("heading", { name: "Start from Claude or ChatGPT" });
		expect(page.main.textContent).toContain("doesn't know this app");
	});
});
