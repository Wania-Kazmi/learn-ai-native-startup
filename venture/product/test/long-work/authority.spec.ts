// Authority while a week's check runs (docs/long-work.md, "If someone leaves while the work runs"; spec.md, section 16):
// the process knows who started it, and looks at their place in the company again before each step that counts. My
// co-founder's draft of 2 January 2027, written before the code (step 23, instruction 3), mine to read and keep.
// Made-up companies and people, and recorded model answers.
import { introspectWorkflowInstance } from "cloudflare:test";
import { afterEach, describe, expect, it } from "vitest";
import { STATE_WORDS } from "../../src/process/ids";
import { wordsOf } from "../helpers/connect";
import { approvals, asOwner, PRINCIPALS, questions, seedCompany, setMemberActive, setRelease } from "../helpers/db";
import { loadFake } from "../helpers/fake";
import { callModern, startWithYes } from "../helpers/modern";
import { connect } from "../helpers/connect";
import { noticeRows } from "../helpers/notices";
import { PROCESS_RELEASE, processIdOf, processRow, weekChecks, weekProcess } from "../helpers/process";
import { by, memberSignedIn } from "../helpers/sign-in";
import { until } from "../helpers/wait";
import { paperBytes, readerAnswer, WEEK, WEEK_FILE, weekCsv } from "../helpers/week";
import { LONG, readings, review, script, sendBackDecisions, tokenOf, waitingApproval } from "../helpers/worker";
import { caseRecords } from "../tenant/records";
import { changeRole, CHECKED_TWICE, connected, invitedAgain, readyCompany, startedWith } from "./ready";

const loadHolds = async () => (await import("../../src/testing/holds")).testHolds;
const reasonsOf = async (company: string) => (await questions(company)).flatMap(({ about }) => (about.kind === "week" ? [about.reason] : []));

// The week's Workflow, with its wait for the builder's answers cut short.
async function checkOf(company: string) {
	const check = await introspectWorkflowInstance(weekChecks(), processIdOf(company));
	await check.modify(async (m) => {
		await m.forceEventTimeout({ name: "wait for the builder's answers" });
	});
	return check;
}

const REMOVED = ["removed", (company: string, principal: string) => setMemberActive(company, principal, false)] as const;
const DEMOTED = ["made a viewer", (company: string, principal: string) => changeRole(company, principal, "viewer")] as const;

afterEach(async () => {
	(await loadHolds()).reset();
	(await loadFake()).reset();
});

describe("the builder who started the check", () => {
	it.each([REMOVED, DEMOTED])(
		"%s while it runs: our reviewer isn't asked, nothing goes back, and the week says why",
		async (_what, change) => {
			const company = await readyCompany();
			const { token } = await connected(company);
			let finish = false;
			const model = script([...CHECKED_TWICE.slice(0, 3), { say: "Checked again.", after: () => finish }]);
			await using check = await checkOf(company);
			await startWithYes(token);
			await until(() => model.calls() === 4, "the second check under way", 20_000);
			await change(company, PRINCIPALS.builder);
			finish = true;
			await check.waitForStatus("complete");

			expect(await check.getOutput()).toMatchObject({ state: "blocked", words: expect.stringMatching(/started this week's check.*no longer/) });
			expect(await processRow(company)).toMatchObject({ state: "blocked" });
			expect(await approvals(company)).toEqual([]);
			expect(await sendBackDecisions(company)).toEqual([]);
			// A person must look at it, and the question names nobody.
			const reasons = await reasonsOf(company);
			expect(reasons).toEqual(["who started it may no longer send a week"]);
		},
		LONG,
	);

	it.each([REMOVED, DEMOTED])(
		"%s after our reviewer approved: the week still doesn't go back",
		async (_what, change) => {
			const company = await readyCompany();
			const { token } = await connected(company);
			script(CHECKED_TWICE);
			const asked = (await loadHolds()).arm("process:asked");
			await using check = await checkOf(company);
			await startWithYes(token);
			await until(() => asked.reached(), "our reviewer asked", 20_000);
			const approval = await waitingApproval(weekProcess(company));
			expect((await review(tokenOf(approval.link), "approve")).status).toBe(200);
			await change(company, PRINCIPALS.builder);
			asked.release();
			await check.waitForStatus("complete");

			expect(await check.getOutput()).toMatchObject({ state: "blocked", words: expect.stringMatching(/started this week's check.*no longer/) });
			expect(await sendBackDecisions(company)).toEqual([]);
			expect(await reasonsOf(company)).toEqual(["who started it may no longer send a week"]);
			// It stopped where the approval is checked: nothing was decided or written on the word of someone who left.
			// (The look just before the week goes back would stop it too, but only after both.)
			expect((await caseRecords(company)).filter(({ what }) => what === "decision_send_back" || what === "sheet_written")).toEqual([]);
			// Our reviewer's own decision stays on record as they made it.
			expect(await approvals(company)).toEqual([expect.objectContaining({ status: "approved", decided_by: PRINCIPALS.reviewer })]);
		},
		LONG,
	);

	it.each([REMOVED, DEMOTED])(
		"%s once the spreadsheet is written: the week still doesn't go back",
		async (_what, change) => {
			const company = await readyCompany();
			const { token } = await connected(company);
			script(CHECKED_TWICE);
			// After the approval was checked, and before the last step that counts.
			const written = (await loadHolds()).arm("process:sheet-put");
			await using check = await checkOf(company);
			await startWithYes(token);
			const approval = await waitingApproval(weekProcess(company));
			expect((await review(tokenOf(approval.link), "approve")).status).toBe(200);
			await until(() => written.reached(), "the spreadsheet written", 20_000);
			await change(company, PRINCIPALS.builder);
			written.release();
			await check.waitForStatus("complete");

			expect(await check.getOutput()).toMatchObject({ state: "blocked", words: expect.stringMatching(/started this week's check.*no longer/) });
			expect(await sendBackDecisions(company)).toEqual([]);
			expect(await reasonsOf(company)).toEqual(["who started it may no longer send a week"]);
			// Here the decision and the spreadsheet were already there: it is the last look that stopped it.
			expect((await caseRecords(company)).filter(({ what }) => what === "decision_send_back" || what === "sheet_written").map(({ what }) => what)).toEqual(["decision_send_back", "sheet_written"]);
		},
		LONG,
	);

	it(
		"still a builder: the week goes back as ever",
		async () => {
			const company = await readyCompany();
			const { token } = await connected(company);
			script(CHECKED_TWICE);
			await using check = await checkOf(company);
			await startWithYes(token);
			const approval = await waitingApproval(weekProcess(company));
			expect((await review(tokenOf(approval.link), "approve")).status).toBe(200);
			await check.waitForStatus("complete");
			expect(await check.getOutput()).toMatchObject({ state: "sent-back" });
		},
		LONG,
	);

	it(
		"nobody: a week that started by itself at its fallback time has no such person to look at",
		async () => {
			const { fallbackAt } = await import("../../src/process/ids");
			const company = await readyCompany();
			await asOwner((client) => client.query("update company_settings set utc_offset_minutes = 0 where company = $1", [company]));
			script(CHECKED_TWICE);
			await using _check = await checkOf(company);
			expect((await weekProcess(company).hourly((fallbackAt(WEEK, 0) ?? 0) + 60_000)).start).toMatchObject({ status: "started" });
			expect(await startedWith(company, processIdOf(company))).toEqual({ process: processIdOf(company), run: 1 });
			await setMemberActive(company, PRINCIPALS.builder, false);
			expect(await waitingApproval(weekProcess(company))).toMatchObject({ reviewer: PRINCIPALS.reviewer });
		},
		LONG,
	);
});

describe("who said that everything is sent", () => {
	const SECOND = "builder:b2";
	// A company with a second builder. The first says that everything is sent before the week's bank export is in, so
	// nothing starts yet, and may say it no longer. Then the second adds the export.
	async function saidByOneWhoLeft(change: (company: string, principal: string) => Promise<void>): Promise<string> {
		const company = await seedCompany({ members: [{ principal: SECOND, role: "builder" }] });
		await setRelease(company, PROCESS_RELEASE);
		const week = weekProcess(company);
		expect(await week.sentEverything(PRINCIPALS.builder, "op-early")).toMatchObject({ status: "recorded", start: { status: "waiting" } });
		await change(company, PRINCIPALS.builder);
		expect(await week.importWeek(SECOND, weekCsv, WEEK_FILE, "op-import")).toMatchObject({ status: "imported" });
		return company;
	}

	it.each([REMOVED, DEMOTED])(
		"%s before the check starts: it doesn't start on their word, and a colleague's yes starts it as theirs",
		async (_what, change) => {
			const company = await saidByOneWhoLeft(change);
			const { person, token } = await connected(company, "builder", SECOND);
			expect((await weekProcess(company).hourly(Date.now())).start).toMatchObject({ status: "waiting" });
			expect(await processRow(company)).toMatchObject({ run: 0, state: "waiting" });
			// Wherever it is read, nobody has said it: the page shows its button again, and the chat asks.
			const status = await callModern(token, "get_week_status", { week: WEEK });
			expect(status.structuredContent).toMatchObject({ sentEverything: false, next: expect.stringContaining("start_week_check") });
			const { weeks } = (await callModern(token, "list_weeks")).structuredContent as { weeks: { stands: string }[] };
			expect(weeks).toEqual([expect.objectContaining({ stands: "The bank export is in. Waiting for the builder to say everything is sent." })]);
			expect(await (await by(person, `/api/v1/weeks/${WEEK}`)).json()).toMatchObject({ process: { sentEverything: false } });

			script(CHECKED_TWICE);
			await using check = await checkOf(company);
			expect((await startWithYes(token)).structuredContent).toMatchObject({ status: "started" });
			expect(await startedWith(company, processIdOf(company))).toMatchObject({ startedBy: SECOND });
			const approval = await waitingApproval(weekProcess(company));
			expect((await review(tokenOf(approval.link), "approve")).status).toBe(200);
			await check.waitForStatus("complete");
			expect(await check.getOutput()).toMatchObject({ state: "sent-back" });
		},
		LONG,
	);

	it.each([REMOVED, DEMOTED])(
		"%s after a colleague had said it too: the check starts on the colleague's word, though theirs was the later one",
		async (_what, change) => {
			const company = await seedCompany({ members: [{ principal: SECOND, role: "builder" }] });
			await setRelease(company, PROCESS_RELEASE);
			const week = weekProcess(company);
			expect(await week.sentEverything(SECOND, "op-second")).toMatchObject({ status: "recorded", start: { status: "waiting" } });
			expect(await week.sentEverything(PRINCIPALS.builder, "op-first")).toMatchObject({ status: "recorded", start: { status: "waiting" } });
			await change(company, PRINCIPALS.builder);
			script(CHECKED_TWICE);
			await using _check = await checkOf(company);
			expect(await week.importWeek(SECOND, weekCsv, WEEK_FILE, "op-import")).toMatchObject({ status: "imported" });
			await week.hourly(Date.now());
			// Not the newest word, but the newest of someone who may still say it.
			expect(await startedWith(company, processIdOf(company))).toEqual({ process: processIdOf(company), run: 1, startedBy: SECOND, request: "op-second" });
		},
		LONG,
	);

	it(
		"both still builders: the check starts on the last word",
		async () => {
			const company = await seedCompany({ members: [{ principal: SECOND, role: "builder" }] });
			await setRelease(company, PROCESS_RELEASE);
			const week = weekProcess(company);
			expect(await week.sentEverything(SECOND, "op-second")).toMatchObject({ status: "recorded", start: { status: "waiting" } });
			expect(await week.sentEverything(PRINCIPALS.builder, "op-first")).toMatchObject({ status: "recorded", start: { status: "waiting" } });
			script(CHECKED_TWICE);
			await using _check = await checkOf(company);
			expect(await week.importWeek(SECOND, weekCsv, WEEK_FILE, "op-import")).toMatchObject({ status: "imported" });
			await week.hourly(Date.now());
			expect(await startedWith(company, processIdOf(company))).toEqual({ process: processIdOf(company), run: 1, startedBy: PRINCIPALS.builder, request: "op-first" });
		},
		LONG,
	);

	it(
		"removed and invited again after a colleague had said it too: the check starts on the colleague's word",
		async () => {
			const company = await seedCompany({ members: [{ principal: SECOND, role: "builder" }] });
			await setRelease(company, PROCESS_RELEASE);
			const founder = await memberSignedIn(company, PRINCIPALS.founder, "founder");
			const builder = await connected(company);
			const week = weekProcess(company);
			expect(await week.sentEverything(SECOND, "op-second")).toMatchObject({ status: "recorded", start: { status: "waiting" } });
			expect(await week.sentEverything(PRINCIPALS.builder, "op-first")).toMatchObject({ status: "recorded", start: { status: "waiting" } });
			expect((await by(founder, "/api/v1/members/remove", { body: { email: builder.person.email } })).status).toBe(200);
			await invitedAgain(founder, builder.person, "builder");
			script(CHECKED_TWICE);
			await using _check = await checkOf(company);
			expect(await week.importWeek(SECOND, weekCsv, WEEK_FILE, "op-import")).toMatchObject({ status: "imported" });
			await week.hourly(Date.now());
			// A builder again, but their word is from before they left: the colleague's is the one that counts.
			expect(await startedWith(company, processIdOf(company))).toEqual({ process: processIdOf(company), run: 1, startedBy: SECOND, request: "op-second" });
		},
		LONG,
	);

	it(
		"removed and invited again before the check starts: their old word doesn't count, and they say it anew",
		async () => {
			const company = await seedCompany();
			await setRelease(company, PROCESS_RELEASE);
			const founder = await memberSignedIn(company, PRINCIPALS.founder, "founder");
			const builder = await connected(company);
			const week = weekProcess(company);
			expect(await week.sentEverything(PRINCIPALS.builder, "op-early")).toMatchObject({ status: "recorded", start: { status: "waiting" } });
			expect((await by(founder, "/api/v1/members/remove", { body: { email: builder.person.email } })).status).toBe(200);
			const again = await invitedAgain(founder, builder.person, "builder");
			expect(await week.importWeek(PRINCIPALS.builder, weekCsv, WEEK_FILE, "op-import")).toMatchObject({ status: "imported" });
			// A builder again, but nobody has said it since they came back.
			expect((await week.hourly(Date.now())).start).toMatchObject({ status: "waiting" });
			expect(await processRow(company)).toMatchObject({ run: 0, state: "waiting" });
			const token = await connect(again);
			expect((await callModern(token, "get_week_status", { week: WEEK })).structuredContent).toMatchObject({ sentEverything: false });

			script(CHECKED_TWICE);
			await using _check = await checkOf(company);
			expect((await startWithYes(token)).structuredContent).toMatchObject({ status: "started" });
			expect(await startedWith(company, processIdOf(company))).toMatchObject({ startedBy: PRINCIPALS.builder, request: expect.stringMatching(/^chat:/) });
		},
		LONG,
	);

	it(
		"gone by the week's fallback time: it starts by itself all the same, and names nobody",
		async () => {
			const { fallbackAt } = await import("../../src/process/ids");
			const company = await saidByOneWhoLeft(REMOVED[1]);
			await asOwner((client) => client.query("update company_settings set utc_offset_minutes = 0 where company = $1", [company]));
			script(CHECKED_TWICE);
			await using _check = await checkOf(company);
			expect((await weekProcess(company).hourly((fallbackAt(WEEK, 0) ?? 0) + 60_000)).start).toMatchObject({ status: "started" });
			expect(await startedWith(company, processIdOf(company))).toEqual({ process: processIdOf(company), run: 1 });
			expect(await waitingApproval(weekProcess(company))).toMatchObject({ reviewer: PRINCIPALS.reviewer });
		},
		LONG,
	);
});

describe("our reviewer", () => {
	it.each([REMOVED, DEMOTED])(
		"%s after they approved: the week doesn't go back, and says why",
		async (_what, change) => {
			const company = await readyCompany();
			script(CHECKED_TWICE);
			const asked = (await loadHolds()).arm("process:asked");
			await using check = await checkOf(company);
			await weekProcess(company).sentEverything(PRINCIPALS.builder, "op-sent");
			await until(() => asked.reached(), "our reviewer asked", 20_000);
			const approval = await waitingApproval(weekProcess(company));
			expect((await review(tokenOf(approval.link), "approve")).status).toBe(200);
			await change(company, PRINCIPALS.reviewer);
			asked.release();
			await check.waitForStatus("complete");
			expect(await check.getOutput()).toMatchObject({ state: "blocked", words: expect.stringMatching(/no longer an active reviewer/) });
			expect(await sendBackDecisions(company)).toEqual([]);
		},
		LONG,
	);

	it.each([REMOVED, DEMOTED])(
		"%s just before the week goes back: the door refuses it, and the week says why",
		async (_what, change) => {
			const company = await readyCompany();
			script(CHECKED_TWICE);
			const sending = (await loadHolds()).arm("process:send");
			await using check = await checkOf(company);
			await weekProcess(company).sentEverything(PRINCIPALS.builder, "op-sent");
			const approval = await waitingApproval(weekProcess(company));
			expect((await review(tokenOf(approval.link), "approve")).status).toBe(200);
			await until(() => sending.reached(), "the week about to go back", 20_000);
			await change(company, PRINCIPALS.reviewer);
			sending.release();
			await check.waitForStatus("complete");
			expect(await check.getOutput()).toMatchObject({ state: "blocked", words: expect.stringMatching(/no longer an active reviewer/) });
			expect(await reasonsOf(company)).toEqual(["reviewer no longer active"]);
			// The door was asked once, and answered that the approval no longer counts.
			expect((await sendBackDecisions(company)).map(({ outcome }) => outcome)).toEqual(["REQUIRE_APPROVAL"]);
		},
		LONG,
	);

	it(
		"removed before they decided: once the 24 hours are over the week says that, and not that they didn't answer",
		async () => {
			const company = await readyCompany();
			script(CHECKED_TWICE);
			const asked = (await loadHolds()).arm("process:asked");
			await using check = await checkOf(company);
			await check.modify(async (m) => {
				await m.forceEventTimeout({ name: "wait for our reviewer" });
			});
			await weekProcess(company).sentEverything(PRINCIPALS.builder, "op-sent");
			await until(() => asked.reached(), "our reviewer asked", 20_000);
			await setMemberActive(company, PRINCIPALS.reviewer, false);
			asked.release();
			await check.waitForStatus("complete");
			expect(await check.getOutput()).toMatchObject({ state: "blocked", words: expect.stringMatching(/no longer an active reviewer/) });
			expect(await approvals(company)).toEqual([expect.objectContaining({ status: "expired", decided_by: null })]);
			expect(await sendBackDecisions(company)).toEqual([]);
		},
		LONG,
	);
});

describe("why a week stopped", () => {
	// Everywhere the company's people read where the week stands. Read by a viewer, who has no part in any of it.
	async function toldOf(company: string, { person, token }: Awaited<ReturnType<typeof connected>>, job?: string) {
		const { weeks } = (await callModern(token, "list_weeks")).structuredContent as { weeks: { stands: string }[] };
		const { process } = (await (await by(person, `/api/v1/weeks/${WEEK}`)).json()) as { process: { state: string; why?: string } };
		const status = await callModern(token, "get_week_status", { week: WEEK });
		return {
			status: status.structuredContent?.stands,
			inWords: wordsOf(status),
			screen: (await callModern(token, "list_open_questions", { week: WEEK })).structuredContent?.stands,
			list: weeks[0]?.stands,
			page: process.why,
			...(job === undefined ? {} : { job: (await callModern(token, "get_job_status", { job })).structuredContent?.stands }),
			notices: (await noticeRows(company)).filter(({ payload }) => payload.name === "week.stopped").map(({ payload }) => payload),
		};
	}

	it(
		"is said in the same words in the chat, in the job and on the page, when the builder who started it left",
		async () => {
			const company = await readyCompany();
			const builder = await connected(company);
			const viewer = await connected(company, "viewer");
			// A worker that reads the one receipt and ends without checking the week. The second time it checks it.
			expect(await weekProcess(company).addPaper(PRINCIPALS.builder, paperBytes("png", "blurred"), "blurred.png", "op-paper")).toMatchObject({ status: "added" });
			readings(readerAnswer({ total: { state: "unreadable", text: null } }));
			script([{ call: "read_papers" }, { say: "I read the receipt." }, { call: "check_week" }, { say: "Checked." }]);
			const waits = (await loadHolds()).arm("process:awaiting");
			await using check = await checkOf(company);
			const job = String((await startWithYes(builder.token)).structuredContent?.job);
			await until(() => waits.reached(), "the first check over", 20_000);
			await setMemberActive(company, PRINCIPALS.builder, false);
			waits.release();
			await check.waitForStatus("complete");

			const why = "The builder who started this check is no longer a builder here.";
			const stands = `${STATE_WORDS.blocked} ${why}`;
			expect(await toldOf(company, viewer, job)).toEqual({
				status: stands,
				inWords: expect.stringContaining(stands),
				screen: stands,
				list: stands,
				page: why,
				job: stands,
				// A notice says that it stopped, and no more than that.
				notices: [{ name: "week.stopped", at: expect.any(Number), state: "blocked" }],
			});
		},
		LONG,
	);

	it(
		"is said when the company has no reviewer to ask, and left to Ledger Desk when it is anything else",
		async () => {
			for (const [what, before, why] of [
				["no reviewer", (company: string) => setMemberActive(company, PRINCIPALS.reviewer, false), "The company has no reviewer in Ledger Desk."],
				["a changed bank fact", async (company: string) => (await loadFake()).tamper(company, WEEK, "L04", { amount: "86000.00" }), undefined],
			] as const) {
				const company = await readyCompany();
				const viewer = await connected(company, "viewer");
				script(CHECKED_TWICE);
				await before(company);
				await using check = await checkOf(company);
				await weekProcess(company).sentEverything(PRINCIPALS.builder, "op-sent");
				await check.waitForStatus("complete");
				expect(await check.getOutput(), what).toMatchObject({ state: "blocked" });
				const told = await toldOf(company, viewer);
				const stands = why === undefined ? STATE_WORDS.blocked : `${STATE_WORDS.blocked} ${why}`;
				expect(told, what).toMatchObject({ status: stands, screen: stands, list: stands });
				expect(told.page, what).toBe(why);
				// The ending's own words can hold the export's totals, and the changed amount: they stay inside.
				expect(JSON.stringify(told), what).not.toMatch(/K2|hard check|86,?000/);
			}
		},
		LONG,
	);
});

describe("what a week's Workflow may be given", () => {
	it("is the company, the week and the run its ID names, and who started it by which request, and nothing else", async () => {
		const { paramsProblem } = await import("../../src/process/ids");
		const params = { company: "demo-builder", week: WEEK, run: 1 };
		const id = `company_demo-builder_check_${WEEK}_r1`;
		// A week that began before step 23 names neither, and still runs.
		for (const given of [params, { ...params, startedBy: "builder:b1", request: "chat:builder:b1:made-up" }, { ...params, startedBy: "user:abc123" }]) {
			expect(paramsProblem(given, id), JSON.stringify(given)).toBeUndefined();
		}
		for (const given of [
			{ ...params, startedBy: "" },
			{ ...params, startedBy: 7 },
			{ ...params, startedBy: "x".repeat(500) },
			{ ...params, request: {} },
			{ ...params, startedBy: "builder:b1", role: "founder" },
			{ ...params, company: "demo-builder-2", startedBy: "builder:b1" },
		]) {
			expect(paramsProblem(given, id), JSON.stringify(given)).toBeDefined();
		}
	});
});
