// What Ledger Desk's page gets back from its own server (spec.md, sections 2, 13.4 and 13.6): my
// co-founder's checks of 31 December 2026, from the review of steps 0 to 21, beside the tests in
// test/tenant/. Made-up companies, people and payments. The page's own side is in ./screens.
import { afterEach, describe, expect, it, vi } from "vitest";
import { asOwner, PRINCIPALS, seedCompany, setRelease } from "../test/helpers/db";
import { loadFake } from "../test/helpers/fake";
import { coordinator, PROCESS_RELEASE, processIdOf, weekProcess } from "../test/helpers/process";
import { by, memberSignedIn, type Person } from "../test/helpers/sign-in";
import { base64Of, paperBytes, WEEK, weekCsv } from "../test/helpers/week";
import { importTheWeek, LONG, review, script, tokenOf, waitingApproval } from "../test/helpers/worker";
import { caseRecords, weekWaitingForReview } from "../test/tenant/records";

afterEach(async () => {
	(await loadFake().catch(() => undefined))?.reset();
});

// The first week of 2027 begins on 4 January, so no date in it can show which number is the day.
const JANUARY = "2027-W01";
const LOW_DATES = "Date,Description,Debit,Credit\n04/01/2027,MADE-UP CEMENT STORE,85000.00,\n06/01/2027,MADE-UP CLIENT,,500000.00\n";

const post = async (person: Person, path: string, body: Record<string, unknown>) => {
	const response = await by(person, path, { body: { requestId: `req-${crypto.randomUUID()}`, ...body } });
	return { status: response.status, body: (await response.json()) as Record<string, unknown> };
};
const addExport = (person: Person, week: string, csv: string, more: Record<string, unknown> = {}) => post(person, `/api/v1/weeks/${week}/export`, { csv, fileName: "week.csv", ...more });
const chat = async (person: Person, body: Record<string, unknown>) => {
	const response = await by(person, `/api/v1/weeks/${WEEK}/chat`, { body: { messageId: `msg-${crypto.randomUUID()}`, ...body } });
	return (await response.json()) as { reply: string; asks?: string; answer?: { status: string }; message?: { status: string }; paper?: { status: string }; questions: { id: string }[] };
};
const photo = (name: string, more: { agreed?: true } = {}) => ({ photo: { fileName: `${name}.jpg`, base64: base64Of(paperBytes("jpeg", name)), ...more } });
// The door's own names for why it said no, such as "(CONFLICT)", are for Ledger Desk's log and its records.
const DOOR_CODE = /\([A-Z_]{4,}\)/;

// A company whose week has open questions, and its signed-in builder.
async function weekWithQuestions(): Promise<{ company: string; builder: Person; questions: string[] }> {
	const company = await seedCompany();
	await weekWaitingForReview(company);
	const builder = await memberSignedIn(company, PRINCIPALS.builder, "builder");
	const { questions } = (await (await by(builder, `/api/v1/weeks/${WEEK}`)).json()) as { questions: { id: string }[] };
	return { company, builder, questions: questions.map(({ id }) => id) };
}
const answersIn = async (company: string) => (await caseRecords(company)).filter((record) => record.what === "answer").map((record) => record.body);

describe("a bank export added on the page (spec.md, section 2)", () => {
	it(
		"whose dates can be read two ways is refused, saying that is all it needs, and comes in once the builder says which comes first",
		async () => {
			const company = await seedCompany();
			const builder = await memberSignedIn(company, PRINCIPALS.builder, "builder");
			const asked = await addExport(builder, JANUARY, LOW_DATES);
			expect(asked).toMatchObject({ status: 200, body: { status: "refused", asks: "date-order" } });
			// Any other order than the two isn't one, and the week alone never decides.
			expect((await addExport(builder, JANUARY, LOW_DATES, { dateOrder: "year-first" })).status).toBe(400);
			const wrong = await addExport(builder, JANUARY, LOW_DATES, { dateOrder: "month-first" });
			expect(wrong).toMatchObject({ status: 200, body: { status: "refused" } });
			expect(wrong.body).not.toHaveProperty("asks");
			expect((await loadFake()).writes(company, "import_week")).toBe(0);
			expect(await addExport(builder, JANUARY, LOW_DATES, { dateOrder: "day-first" })).toMatchObject({ status: 200, body: { status: "imported", lines: 2, moneyOut: "85000.00", moneyIn: "500000.00" } });
		},
		LONG,
	);

	it("with another fault beside its dates says what is wrong, and asks nothing", async () => {
		const company = await seedCompany();
		const builder = await memberSignedIn(company, PRINCIPALS.builder, "builder");
		const refused = await addExport(builder, JANUARY, LOW_DATES.replace("85000.00", "85,000"));
		expect(refused.body).toMatchObject({ status: "refused" });
		expect(refused.body).not.toHaveProperty("asks");
	});

	it("that lists one payment twice says which payment it is about", async () => {
		const company = await seedCompany();
		const builder = await memberSignedIn(company, PRINCIPALS.builder, "builder");
		const twice = "Date,Description,Debit,Credit\n2027-01-04,MADE-UP CEMENT STORE,85000.00,\n2027-01-04,MADE-UP CEMENT STORE,85000.00,\n2027-01-06,MADE-UP CLIENT,,500000.00\n";
		expect((await addExport(builder, JANUARY, twice)).body).toMatchObject({
			status: "imported",
			lines: 3,
			notices: [{ line: "L02", text: "Looks the same as line L01.", date: "2027-01-04", words: "MADE-UP CEMENT STORE", direction: "out", amount: "85000.00", currency: "PKR" }],
		});
	});
});

describe("a balance in a bank export (spec.md, section 2)", () => {
	it("is named in the answer, since it isn't one of the payments: a client may write those words too", async () => {
		const company = await seedCompany();
		const builder = await memberSignedIn(company, PRINCIPALS.builder, "builder");
		const { body } = await addExport(builder, JANUARY, "Date,Description,Debit,Credit\n2027-01-04,MADE-UP CEMENT STORE,300.00,\n2027-01-08,Closing balance,,500000.00\n");
		expect(body).toMatchObject({ status: "imported", lines: 1, moneyOut: "300.00", moneyIn: "0.00", closing: "500000.00" });
		expect(body).not.toHaveProperty("opening");
	});
});

describe("what a person is told when their export or receipt isn't taken (31 December 2026)", () => {
	it("a second export says that the first one is in, and whether it is the same one, never in the door's own words", async () => {
		const company = await seedCompany();
		const builder = await memberSignedIn(company, PRINCIPALS.builder, "builder");
		const first = "Date,Description,Debit,Credit\n2027-01-04,MADE-UP CEMENT STORE,85000.00,\n2027-01-06,MADE-UP CLIENT,,500000.00\n";
		expect((await addExport(builder, JANUARY, first)).body).toMatchObject({ status: "imported" });
		const same = await addExport(builder, JANUARY, first);
		expect(same).toMatchObject({ status: 200, body: { status: "refused", alreadyIn: true } });
		expect(same.body.reason).toMatch(/already in\. Nothing was added twice/);
		const other = await addExport(builder, JANUARY, first.replace("85000.00", "95000.00"));
		expect(other).toMatchObject({ status: 200, body: { status: "refused", alreadyIn: true } });
		expect(other.body.reason).toMatch(/already in, with other payments/);
		for (const { body } of [same, other]) expect(String(body.reason)).not.toMatch(DOOR_CODE);
		expect((await loadFake()).writes(company, "import_week")).toBe(1);
	});

	it(
		"a receipt sent after the week went back says so, in words for the builder",
		async () => {
			const company = await seedCompany();
			const worker = await importTheWeek(company);
			script([{ call: "check_week" }, { call: "request_approval" }, { call: "send_back_week" }, { say: "Sent back." }]);
			await worker.start("Check this week, ask our reviewer, and send it back.", `op-back-${company}`);
			expect((await review(tokenOf((await waitingApproval(worker)).link), "approve")).status).toBe(200);
			expect((await worker.result(`op-back-${company}`)).status).toBe("done");
			const builder = await memberSignedIn(company, PRINCIPALS.builder, "builder");
			const late = await chat(builder, photo("late"));
			expect(late.paper).toMatchObject({ status: "refused" });
			expect(late.reply).toMatch(/wasn't kept.*already went back/);
			expect(late.reply).not.toMatch(DOOR_CODE);
		},
		LONG,
	);

	// Changed on 31 December 2026: Ledger Desk asks before it takes such a receipt, not only the page, which may
	// not know yet that our reviewer has the week.
	it(
		"a new receipt sent while our reviewer has the week takes a yes first, and nothing of its message is kept without one; the same one again changes nothing",
		async () => {
			const company = await seedCompany();
			const { approval } = await weekWaitingForReview(company);
			const builder = await memberSignedIn(company, PRINCIPALS.builder, "builder");
			const message = { messageId: `msg-${crypto.randomUUID()}`, text: "Cement for house 2.", ...photo("cement") };
			const recordsOf = async (what: string) => (await caseRecords(company)).filter((record) => record.what === what).length;
			const before = [await recordsOf("message"), await recordsOf("paper_added")];
			const answered = await by(builder, `/api/v1/weeks/${WEEK}/chat`, { body: message });
			// Nothing is kept, so it is no success: a page opened before Ledger Desk asked this says "Not kept" then.
			expect(answered.status).toBe(409);
			const asked = (await answered.json()) as { error: string };
			expect(asked).toMatchObject({ asks: "late-receipt" });
			expect(asked.error).toMatch(/Our reviewer has this week now.*won't go back until a person has looked at it/);
			expect(asked).not.toHaveProperty("paper");
			expect(asked).not.toHaveProperty("message");
			expect([await recordsOf("message"), await recordsOf("paper_added")]).toEqual(before);
			// The same message, with their yes.
			const sent = await chat(builder, { ...message, ...photo("cement", { agreed: true }) });
			expect(sent).not.toHaveProperty("asks");
			expect(sent).toMatchObject({ paper: { status: "added" }, message: { status: "recorded" } });
			expect(sent.reply).toMatch(/kept.*won't go back until a person has looked at it/);
			// It is there by now, so there is nothing to ask.
			const again = await chat(builder, photo("cement"));
			expect(again).not.toHaveProperty("asks");
			expect(again.reply).toMatch(/already here, so nothing was added twice/);
			expect(again.reply).not.toMatch(/won't go back/);
			// It is so: the approval given now no longer sends the week back.
			expect((await review(tokenOf(approval.link), "approve")).status).toBe(200);
			expect((await loadFake()).writes(company, "send_back_week")).toBe(0);
		},
		LONG,
	);

	it(
		"the spreadsheet of a week whose send-back nobody can tell yet isn't said to be on its way",
		async () => {
			const { company, builder } = await weekWithQuestions();
			await asOwner((client) => client.query("update processes set id = $2, run = 1, state = 'outcome-unknown' where company = $1", [company, processIdOf(company)]));
			const asked = await by(builder, `/api/v1/weeks/${WEEK}/spreadsheet`);
			expect(asked.status).toBe(404);
			const { error } = (await asked.json()) as { error: string };
			expect(error).toMatch(/isn't known yet whether this week went back/);
			expect(error).not.toMatch(/hasn't gone back/);
		},
		LONG,
	);
});

describe("a link our reviewer has already used (spec.md, section 5)", () => {
	it(
		"says which decision was recorded, whatever the second one was",
		async () => {
			for (const [first, second, recorded] of [["approve", "reject", "approved"], ["reject", "approve", "rejected"]] as const) {
				const company = await seedCompany();
				const { approval } = await weekWaitingForReview(company);
				expect((await review(tokenOf(approval.link), first)).status).toBe(200);
				const again = await review(tokenOf(approval.link), second);
				expect(again.status).toBe(409);
				expect(await again.text()).toBe(`This link has already been used: the week was ${recorded}. Only the first decision counts.`);
			}
		},
		LONG,
	);
});

describe("a reason our reviewer gives", () => {
	it(
		"that no record can hold is named as what is wrong, and the approval still waits",
		async () => {
			const company = await seedCompany();
			const { worker, approval } = await weekWaitingForReview(company);
			const token = tokenOf(approval.link);
			for (const [reason, says] of [["Line 7 is wrong \uD83D", /^Your reason can't be kept\. It holds a character that isn't text/], ["x".repeat(2001), /^Your reason holds more than 2000 characters\./]] as const) {
				const refused = await review(token, "reject", reason);
				expect(refused.status).toBe(400);
				expect(await refused.text()).toMatch(says);
			}
			// Without a decision, that is what is said, whatever the reason.
			const none = await review(token, undefined as never, "Line 7 is wrong \uD83D");
			expect(await none.text()).toBe("The request needs the link's token and a decision, approve or reject.");
			expect((await worker.approvals()).map(({ status }) => status)).toEqual(["waiting"]);
			expect((await review(token, "reject", "Line 7 is wrong.")).status).toBe(200);
		},
		LONG,
	);
});

describe("an answer given on the page (spec.md, section 13.6)", () => {
	it(
		"never replaces a newer one, though the same answer sent again is still the one that was kept",
		async () => {
			const { company, builder, questions } = await weekWithQuestions();
			const question = questions[0]!;
			const messageId = `msg-${crypto.randomUUID()}`;
			const first = { messageId, text: "House 2, the boundary wall.", answer: { question } };
			expect((await chat(builder, first)).answer).toMatchObject({ status: "recorded" });
			// A page left open since before, whose "Not sure" is pressed now.
			const late = await chat(builder, { answer: { question, notSure: true } });
			expect(late.answer).toMatchObject({ status: "refused" });
			expect(late.reply).toContain("already has an answer: “House 2, the boundary wall.”");
			// On this page a message never replaces an answer, so nothing promises that it does.
			expect(late.reply).toContain("To change it, write a message: our reviewer can read it with the week.");
			expect(late.reply).not.toContain("in the chat");
			expect((await chat(builder, first)).answer).toMatchObject({ status: "recorded" });
			expect(await answersIn(company)).toEqual([{ question, words: "House 2, the boundary wall." }]);
		},
		LONG,
	);

	it(
		"to a question that has one, once our reviewer has decided, isn't told that they can read a message",
		async () => {
			const company = await seedCompany();
			const { approval } = await weekWaitingForReview(company);
			const builder = await memberSignedIn(company, PRINCIPALS.builder, "builder");
			const { questions } = (await (await by(builder, `/api/v1/weeks/${WEEK}`)).json()) as { questions: { id: string }[] };
			const question = questions[0]!.id;
			await chat(builder, { text: "House 2.", answer: { question } });
			expect((await review(tokenOf(approval.link), "reject")).status).toBe(200);
			const late = await chat(builder, { text: "House 3.", answer: { question } });
			expect(late.answer).toMatchObject({ status: "refused" });
			expect(late.reply).toContain("already has an answer: “House 2.”");
			expect(late.reply).not.toMatch(/our reviewer can read/);
			expect(late.reply).toContain("Ask Ledger Desk about it.");
		},
		LONG,
	);

	it(
		"at the same moment as another one: one is kept, and only one person is told theirs was",
		async () => {
			const { company, questions } = await weekWithQuestions();
			const question = questions[0]!;
			const week = weekProcess(company) as unknown as { answer(principal: string, input: { question: string; words: string }, operationId: string, unlessAnswered: boolean): Promise<{ status: string }> };
			const both = await Promise.all([
				week.answer(PRINCIPALS.builder, { question, words: "House 2." }, "screen:one", true),
				week.answer(PRINCIPALS.builder, { question, words: "House 5." }, "screen:two", true),
			]);
			expect(both.map(({ status }) => status).sort()).toEqual(["recorded", "refused"]);
			expect(await answersIn(company)).toHaveLength(1);
		},
		LONG,
	);

	it(
		"after the week's check ended is kept, saying that this check won't read it",
		async () => {
			const { company, builder, questions } = await weekWithQuestions();
			await asOwner((client) => client.query("update processes set id = $2, run = 1, state = 'review-expired' where company = $1", [company, processIdOf(company)]));
			const late = await chat(builder, { text: "House 2.", answer: { question: questions[0]! } });
			expect(late.answer).toMatchObject({ status: "recorded" });
			expect(late.reply).toMatch(/kept/);
			expect(late.reply).toMatch(/won't read it/);
		},
		LONG,
	);
});

// After a lost reply the page sends the same message again, with the same ID.
describe("a message sent again (spec.md, section 13.6)", () => {
	it(
		"is told what was so when it was first kept: one that came in before our reviewer was asked didn't change their week",
		async () => {
			const company = await seedCompany();
			const worker = await importTheWeek(company);
			const builder = await memberSignedIn(company, PRINCIPALS.builder, "builder");
			const receipt = { messageId: `msg-${crypto.randomUUID()}`, ...photo("cement") };
			const message = { messageId: `msg-${crypto.randomUUID()}`, text: "The steel was for both sites." };
			expect((await chat(builder, receipt)).paper).toMatchObject({ status: "added" });
			expect((await chat(builder, message)).message).toMatchObject({ status: "recorded" });
			script([{ call: "check_week" }, { call: "request_approval" }, { say: "Asked." }]);
			await worker.start("Check this week, and ask our reviewer.", `op-asked-${company}`);
			await waitingApproval(worker);
			const { questions } = (await (await by(builder, `/api/v1/weeks/${WEEK}`)).json()) as { questions: { id: string }[] };
			for (const sent of [receipt, message]) {
				const again = await chat(builder, sent);
				expect(again).not.toHaveProperty("asks");
				expect(again.reply).toMatch(/kept with the week's records/);
				expect(again.reply).not.toMatch(/changed the week|won't go back|checks are over|another check/);
			}
			// What comes in for the first time now is told what is so now, and so is the same message again.
			const late = { messageId: `msg-${crypto.randomUUID()}`, text: "House 2.", answer: { question: questions[0]!.id } };
			for (const _time of [1, 2]) expect((await chat(builder, late)).reply).toMatch(/checks are over, so they won't read it/);
		},
		LONG,
	);
});

describe("words no record can hold (31 December 2026)", () => {
	it(
		"are refused in an answer and in a message, never left as an answer nobody can tell the outcome of",
		async () => {
			const { company, builder, questions } = await weekWithQuestions();
			const before = (await caseRecords(company)).length;
			const answered = await chat(builder, { text: "House \u0000 2.", answer: { question: questions[0]! } });
			expect(answered.answer).toMatchObject({ status: "refused" });
			expect(answered.reply).toMatch(/character/);
			const told = await chat(builder, { text: "The steel was for \uD800 both sites." });
			expect(told.reply).toMatch(/wasn't kept.*character/);
			expect((await caseRecords(company)).length).toBe(before);
		},
		LONG,
	);
});

describe("a week our reviewer has (spec.md, section 13.6)", () => {
	it(
		"the builder's page is told how their review stands, and nothing else about it",
		async () => {
			const company = await seedCompany();
			const { worker, approval } = await weekWaitingForReview(company);
			const builder = await memberSignedIn(company, PRINCIPALS.builder, "builder");
			const theWeek = async () => ((await (await by(builder, `/api/v1/weeks/${WEEK}`)).json()) as { process: Record<string, unknown> }).process;
			expect(await theWeek()).toEqual({ state: expect.any(String), run: expect.anything(), exportIn: true, sentEverything: false, review: "waiting" });
			expect((await review(tokenOf(approval.link), "approve")).status).toBe(200);
			expect(await theWeek()).toMatchObject({ review: "approved" });
			expect(await worker.approvals()).toHaveLength(1);
		},
		LONG,
	);
});

describe("the checked week's spreadsheet (spec.md, section 13.4)", () => {
	it(
		"when it can't be found, isn't said to be on its way, and Ledger Desk's log says so",
		async () => {
			const { company, builder } = await weekWithQuestions();
			const none = await by(builder, `/api/v1/weeks/${WEEK}/spreadsheet`);
			expect(none.status).toBe(404);
			expect(await none.text()).toMatch(/hasn't gone back yet/);
			await asOwner((client) => client.query("update processes set id = $2, run = 1, state = 'sent-back' where company = $1", [company, processIdOf(company)]));
			const logged = vi.spyOn(console, "error").mockImplementation(() => undefined);
			try {
				const lost = await by(builder, `/api/v1/weeks/${WEEK}/spreadsheet`);
				expect(lost.status).toBe(404);
				const words = await lost.text();
				expect(words).not.toMatch(/hasn't gone back yet/);
				expect(words).toMatch(/can't be found/);
				expect(logged.mock.calls.flat().join(" ")).toContain(company);
			} finally {
				logged.mockRestore();
			}
		},
		LONG,
	);
});

describe("a removal a builder may not make (spec.md, sections 13.1 and 13.4)", () => {
	it("of our reviewer, or of someone invited as one, is refused in words for the builder, and changes nothing", async () => {
		const company = await seedCompany();
		const builder = await memberSignedIn(company, PRINCIPALS.builder, "builder");
		const reviewer = await memberSignedIn(company, PRINCIPALS.reviewer, "reviewer");
		const founder = await memberSignedIn(company, PRINCIPALS.founder, "founder");
		const invited = `reviewer-${crypto.randomUUID().slice(0, 8)}@example.test`;
		expect((await by(founder, "/api/v1/invitations", { body: { email: invited, role: "reviewer" } })).status).toBe(200);
		for (const email of [reviewer.email, invited]) {
			const refused = await by(builder, "/api/v1/members/remove", { body: { email } });
			expect(refused.status).toBe(403);
			expect(await refused.json()).toEqual({ error: "Only Ledger Desk can remove our reviewer. Ask us to." });
		}
		expect((await by(reviewer, `/api/v1/weeks/${WEEK}`)).status).toBe(200);
		// I still can, both ways.
		expect(await (await by(founder, "/api/v1/members/remove", { body: { email: invited } })).json()).toEqual({ withdrawn: invited });
		expect(await (await by(founder, "/api/v1/members/remove", { body: { email: reviewer.email } })).json()).toEqual({ removed: reviewer.email });
	});
});

describe("a week that can't start because the worker is stopped (spec.md, section 13.4)", () => {
	it("tells the builder only that it waits: never the switch, who turned it on or why", async () => {
		const company = await seedCompany();
		await setRelease(company, PROCESS_RELEASE);
		const builder = await memberSignedIn(company, PRINCIPALS.builder, "builder");
		expect(await addExport(builder, WEEK, weekCsv)).toMatchObject({ body: { status: "imported" } });
		await coordinator().stop(PRINCIPALS.founder, "a made-up reason nobody outside may read");
		try {
			const pressed = await post(builder, `/api/v1/weeks/${WEEK}/sent-everything`, {});
			expect(pressed).toEqual({ status: 200, body: { status: "recorded", start: { status: "waiting" } } });
			const read = await (await by(builder, `/api/v1/weeks/${WEEK}`)).text();
			expect(read).not.toMatch(/stop|made-up reason|founder|week-worker/i);
		} finally {
			await coordinator().resume(PRINCIPALS.founder);
		}
	});
});
