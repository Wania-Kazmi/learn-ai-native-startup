// Long work's own small rules, one line each (docs/long-work.md; spec.md, section 16): how a job's end is told
// and to whom, what a seal and a notice hold, what an AI app said it can do, which addresses Ledger Desk posts to,
// and that nothing starts without a yes. My co-founder's tests of 2 January 2027. What happens through the
// connector is in test/long-work/.
import type { ServerContext } from "@modelcontextprotocol/server";
import { describe, expect, it } from "vitest";
import { isSecret, publicAddress } from "../src/long-work/events";
import { askAgainAfterMs, jobFrom } from "../src/long-work/job";
import type { Notice } from "../src/long-work/moments";
import { occurrenceOf, TOLD } from "../src/long-work/notices";
import { appName, appOf, EVENTS, TASKS } from "../src/long-work/protocol";
import { type Bound, handleOf, openYes, processBehind, sealYes, YES_MINUTES } from "../src/long-work/seal";
import { ANSWERS_WAIT_MS, ENDED, GONE, STATE_WORDS, whyOf } from "../src/process/ids";
import type { JobRecord } from "../src/process/records";
import { CONNECTOR_TOOLS, SCREEN_TOOLS } from "../src/tools";
import { isPersonTool, type PersonContext } from "../src/tools/for-people";
import { resultOf, startWeekCheck } from "../src/tools/long-work";
import { weekInWords } from "../src/week/dates";

const NOW = Date.parse("2027-01-02T10:00:00Z");
const MINUTE = 60 * 1000;
const WEEK = "2026-W52";

// A check done two minutes ago, whose questions wait.
const checked = (more: Partial<JobRecord> = {}): JobRecord => ({
	week: WEEK,
	state: "started",
	stateAt: NOW - 5 * MINUTE,
	startedAt: NOW - 6 * MINUTE,
	outcome: "done",
	outcomeAt: NOW - 2 * MINUTE,
	openQuestions: 6,
	answersAwaitedAt: NOW - 2 * MINUTE,
	answersIn: false,
	...more,
});
const { outcome: _outcome, outcomeAt: _outcomeAt, ...underWay } = checked({ answersAwaitedAt: null });
const told = (record: JobRecord, role: Parameters<typeof jobFrom>[2] = "builder") => jobFrom(record, "made-up-job", role, NOW);

describe("how a job is told", () => {
	it("works until the check is done, and then says what waits, for whom and until when", () => {
		expect(told(underWay)).toMatchObject({ status: "working", stands: expect.stringContaining(WEEK) });
		expect(told(underWay)).not.toHaveProperty("checked");
		expect(told(checked())).toMatchObject({ status: "completed", checked: true, openQuestions: 6, stands: "Checked. 6 questions wait for you.", answerBy: new Date(NOW - 2 * MINUTE + ANSWERS_WAIT_MS).toISOString() });
		expect(told(checked({ openQuestions: 1 })).stands).toBe("Checked. 1 question waits for you.");
		for (const role of ["viewer", "reviewer", "founder"] as const) expect(told(checked(), role).stands).toBe("Checked. 6 questions wait for the builder.");
		// The moment between the check's end and the wait for answers.
		expect(told(checked({ answersAwaitedAt: null }))).toMatchObject({ stands: "Checked. 6 questions wait for you." });
		expect(told(checked({ answersAwaitedAt: null }))).not.toHaveProperty("answerBy");
		expect(told(checked({ openQuestions: 0, answersAwaitedAt: null })).stands).toBe("Checked. No question waits for an answer.");
	});

	it("never says that questions still wait for an answer once the week has moved on", () => {
		for (const [what, later] of [
			["the two days are over", { answersAwaitedAt: NOW - ANSWERS_WAIT_MS - 1 }],
			["every answer came in", { answersIn: true }],
			["our reviewer has it", { review: "waiting" }],
			["it went back", { state: "sent-back" }],
			["nobody approved it", { state: "review-expired" }],
		] as [string, Partial<JobRecord>][]) {
			const job = told(checked(later));
			expect(job, what).toMatchObject({ status: "completed", checked: true, stands: "Checked." });
			expect(`${job.stands} ${job.next}`, what).not.toMatch(/questions? wait/);
			expect(job.next, what).toContain("get_week_status");
		}
	});

	it("tells a check that couldn't finish as what it is, in the words the week's status uses", () => {
		for (const state of ["failed", "stopped", "over-budget", "blocked"] as const) {
			const job = told({ ...underWay, state });
			expect(job, state).toMatchObject({ status: "completed", checked: false, stands: STATE_WORDS[state] });
			expect(resultOf(job), state).toMatchObject({ isError: true, data: { status: "not_checked" } });
		}
		expect(told(checked({ outcome: "failed" }))).toMatchObject({ checked: false, stands: expect.stringMatching(/person must look at it/) });
	});

	it("says why it ended, when it was somebody's place in the company, and names nobody", () => {
		for (const reason of Object.values(GONE)) {
			const why = whyOf(reason) ?? "";
			expect(why, reason).toMatch(/^The .+ no .+\.$/);
			expect(told({ ...underWay, state: "blocked", why }), reason).toMatchObject({ checked: false, stands: `${STATE_WORDS.blocked} ${why}` });
		}
		// Any other reason is Ledger Desk's to look at, and its own words could hold the export's totals.
		for (const other of ["a hard check failed", "toString", "", null, undefined]) expect(whyOf(other), String(other)).toBeUndefined();
	});

	it("hasn't begun until its Workflow is made, and takes a few minutes only for the first ten", () => {
		const starting = told({ ...underWay, state: "starting", startedAt: NOW, stateAt: NOW });
		expect(starting).toMatchObject({ status: "working", begun: false, stands: `The check of ${WEEK} is about to start.` });
		expect(`${starting.stands} ${starting.next}`).not.toMatch(/started|few minutes|checking/);
		const since = (minutes: number) => told({ ...underWay, startedAt: NOW - minutes * MINUTE, stateAt: NOW - minutes * MINUTE });
		expect(since(10)).toMatchObject({ status: "working", stands: `Ledger Desk is checking ${WEEK}.`, next: expect.stringContaining("a few minutes") });
		expect(since(10)).not.toHaveProperty("begun");
		expect(since(11)).toMatchObject({ status: "working", stands: `Ledger Desk is still checking ${WEEK}.` });
		// What holds it up is for Ledger Desk.
		expect(`${since(11).stands} ${since(11).next}`).not.toMatch(/few minutes|budget|fail/i);
	});

	it("never calls a week checked when the worker's run ended without making the check", () => {
		const unmade = (more: Partial<JobRecord> = {}) => checked({ made: false, ...more });
		// A receipt's question can wait all the same.
		expect(told(unmade({ openQuestions: 1 }))).toMatchObject({ status: "completed", checked: false, openQuestions: 1, stands: "Not checked yet. 1 question waits for you.", answerBy: expect.any(String) });
		expect(told(unmade({ openQuestions: 2 }), "viewer").stands).toBe("Not checked yet. 2 questions wait for the builder.");
		for (const role of ["builder", "viewer"] as const) expect(told(unmade({ openQuestions: 2 }), role).next, role).toMatch(/ Ledger Desk then checks the week\.$/);
		// With nobody to wait for, the week's process makes the check itself, now.
		expect(told(unmade({ openQuestions: 0, answersAwaitedAt: null }))).toMatchObject({ status: "working", stands: `Ledger Desk is checking ${WEEK}.` });
		expect(told(unmade({ answersIn: true }))).toMatchObject({ status: "completed", checked: false, stands: "Not checked yet." });
		expect(told(unmade({ state: "blocked" }))).toMatchObject({ checked: false, stands: STATE_WORDS.blocked });
		for (const more of [{}, { answersIn: true }, { state: "blocked" }] as Partial<JobRecord>[]) {
			expect(resultOf(told(unmade(more))), JSON.stringify(more)).toMatchObject({ isError: true, data: { status: "not_checked" } });
		}
		// Our reviewer is asked only after the hard checks, so by then it was checked.
		for (const review of ["waiting", "approved", "rejected"] as const) expect(told(unmade({ review })), review).toMatchObject({ checked: true, stands: "Checked." });
	});

	// Why a week stopped is the week's to say. A job whose own check was made says so, and sends the reader on.
	it("still says \"Checked.\" of a check that was made, when the week stopped later on somebody's leaving", () => {
		const why = whyOf(GONE.reviewer) ?? "";
		const later = told(checked({ state: "blocked", why, review: "expired" }));
		expect(later).toMatchObject({ status: "completed", checked: true, stands: "Checked.", next: expect.stringContaining("get_week_status") });
		expect(`${later.stands} ${later.next}`).not.toContain(why);
	});

	it("ends at one moment, whatever the week does after it", () => {
		const ends = new Set([checked(), checked({ stateAt: NOW, state: "sent-back" }), checked({ answersAwaitedAt: NOW })].map((record) => told(record).updatedAt));
		expect([...ends]).toEqual([new Date(NOW - 2 * MINUTE).toISOString()]);
	});

	// Claude asks to stay at 30 seconds or below, and a check may be tried again for an hour or more.
	it("is asked about less and less often, as each time wakes the database, and never so rarely that its end comes late", () => {
		const after = (minutes: number) => askAgainAfterMs(told({ ...underWay, startedAt: NOW - minutes * MINUTE, stateAt: NOW - minutes * MINUTE }), NOW);
		expect([0, 1, 3, 11, 89, 91, 600].map(after)).toEqual([10_000, 10_000, 30_000, 30_000, 30_000, 600_000, 600_000]);
		// Counted from when the check began: its start may have waited for hours.
		expect(askAgainAfterMs(told({ ...underWay, startedAt: NOW - 600 * MINUTE, stateAt: NOW }), NOW)).toBe(10_000);
	});

	it("names a week's days as a person says them", () => {
		expect([weekInWords("2026-W51"), weekInWords("2026-W53"), weekInWords("2026-W99")]).toEqual(["14 to 20 December", "28 December to 3 January", undefined]);
	});
});

describe("without a yes", () => {
	it("nothing starts, whoever calls the tool", async () => {
		let started = 0;
		const context = { week: WEEK, work: { companyName: "Made-up Homes", start: async () => ((started += 1), { status: "recorded" }) } } as unknown as PersonContext;
		expect(await startWeekCheck.ask({}, context)).toMatchObject({ isError: true });
		expect(started).toBe(0);
	});

	it("no tool that can't be undone goes without its question, and none that opens a screen has one", () => {
		for (const tool of [...CONNECTOR_TOOLS, ...SCREEN_TOOLS]) {
			const asks = isPersonTool(tool) && tool.confirm !== undefined;
			expect(asks, tool.name).toBe(tool.annotations.destructiveHint);
			// Claude's chat follows no job of a tool with a screen (docs/long-work.md).
			if (asks) expect(tool.ui, tool.name).toBeUndefined();
		}
	});
});

describe("a seal", () => {
	const secret = "a made-up approval secret, for these tests only";
	const bound: Bound = { company: "co-a", person: "user-1", tool: "start_week_check", input: { week: WEEK } };
	const given = sealYes(secret, "state", bound, NOW);
	const open = (now: number, other: Partial<Bound> = {}, seal = given) => openYes(secret, "state", { ...bound, ...other }, seal, now);
	const INVALID = { ok: false, reason: "invalid" };

	it("opens for what it was made for, for ten minutes", () => {
		const id = given.slice(0, 16);
		expect(open(NOW)).toEqual({ ok: true, id });
		expect(open(NOW + YES_MINUTES * MINUTE - 1)).toEqual({ ok: true, id });
		expect(open(NOW + YES_MINUTES * MINUTE)).toEqual({ ok: false, reason: "expired" });
	});

	it("opens for no other person, company, tool or input, one at a time", () => {
		for (const other of [{ person: "user-2" }, { company: "co-b" }, { tool: "another_tool" }, { input: { week: "2026-W51" } }, { input: { week: WEEK, more: 1 } }, { input: {} }]) {
			expect(open(NOW, other), JSON.stringify(other)).toEqual(INVALID);
		}
		// Nor as the other way of saying yes, nor under another secret.
		expect(openYes(secret, "code", bound, given, NOW)).toEqual(INVALID);
		expect(openYes(`${secret}!`, "state", bound, given, NOW)).toEqual(INVALID);
	});

	it("opens no more once any one of its characters was changed, or its time was made later", () => {
		for (let at = 0; at < given.length; at++) {
			const other = given[at] === "0" ? "1" : "0";
			expect(open(NOW, {}, `${given.slice(0, at)}${other}${given.slice(at + 1)}`), `character ${at}`).toEqual(INVALID);
		}
		const [id, until = "", mac] = given.split(".");
		const later = (Number.parseInt(until, 36) + 24 * 60 * 60).toString(36);
		for (const now of [NOW, NOW + YES_MINUTES * MINUTE]) expect(open(now, {}, `${id}.${later}.${mac}`)).toEqual(INVALID);
		for (const other of ["", `${given}0`, given.slice(1), ` ${given}`, "é".repeat(46)]) expect(open(NOW, {}, other), other).toEqual(INVALID);
	});

	it("names a job for its own company only, whatever else is given", () => {
		const process = `company_co-a_check_${WEEK}_r1`;
		const handle = handleOf(secret, "co-a", process);
		expect(processBehind(secret, "co-a", handle)).toBe(process);
		expect(processBehind(secret, "co-b", handle)).toBeUndefined();
		for (const other of ["", ".", process, handle.slice(0, -1), `${handle}0`, handle.replace("_r1", "_r2"), given]) expect(processBehind(secret, "co-a", other), other).toBeUndefined();
		// As long as a real one, in letters that take more room than they seem to.
		for (const other of [`x.${"é".repeat(22)}`, `${handle.slice(0, -22)}${"é".repeat(22)}`, `${process}.${"é".repeat(11)}`]) expect(processBehind(secret, "co-a", other), other).toBeUndefined();
	});
});

describe("a notice", () => {
	const saying = (notice: Notice) => (JSON.parse(occurrenceOf({ event: "evt_made-up", week: WEEK, notice })) as { data: { summary: string; next: string } }).data;
	const stopped = ENDED.filter((state) => state !== "sent-back");

	it("says how a check ended in the words the week's status uses, and that a person must look", () => {
		for (const state of stopped) {
			const { summary, next } = saying({ name: "week.stopped", at: NOW, state });
			expect(summary, state).toBe(`Week ${WEEK}: ${STATE_WORDS[state]}`);
			expect(next, state).toMatch(/^A person at Ledger Desk must look at this week\./);
		}
	});

	it("tells nobody that nothing went back when nobody knows", () => {
		const unknown = saying({ name: "week.stopped", at: NOW, state: "outcome-unknown" });
		expect(`${unknown.summary} ${unknown.next}`).not.toMatch(/nothing went back|without sending/i);
		expect(TOLD["week.stopped"].description).toMatch(/isn't known yet whether it went back/);
		// Nor that a week was checked when only its questions are known to wait: a run can end without the check.
		expect(TOLD["week.answers_needed"].description).not.toMatch(/checked/i);
	});

	// OpenAI's own rule for events, and a good one for any app: a model reads these words.
	it("says how things stand, and gives no orders", () => {
		const all = [
			saying({ name: "week.answers_needed", at: NOW, questions: 2, until: NOW }),
			saying({ name: "week.ready_for_review", at: NOW, until: NOW, person: "reviewer:r1" }),
			saying({ name: "week.sent_back", at: NOW }),
			...stopped.map((state) => saying({ name: "week.stopped", at: NOW, state })),
		];
		// Nor whose it is: the person in a notice only chooses who is told.
		expect(JSON.stringify(all)).not.toContain("reviewer:r1");
		for (const { summary, next } of all) expect(`${summary} ${next}`).not.toMatch(/(^|[.!?:] )(Answer|Approve|Ask|Call|Check|Download|Go|Look|Open|Press|Reject|Run|Send|Sign|Start|Tell|Use)\b/);
	});
});

describe("what an AI app says it can do", () => {
	const said = (capabilities: unknown, name?: unknown) =>
		({ mcpReq: { envelope: { "io.modelcontextprotocol/clientCapabilities": capabilities, "io.modelcontextprotocol/clientInfo": { name } } } }) as unknown as ServerContext;

	it("is taken at its word, and never for more", () => {
		const nothing = { tasks: false, form: false, link: false };
		for (const silent of [undefined, null, "yes", [], {}, { extensions: null }, { extensions: [TASKS] }, { extensions: { [EVENTS]: {} } }, { elicitation: true }]) {
			expect(appOf(said(silent)), JSON.stringify(silent)).toEqual(nothing);
		}
		expect(appOf({ mcpReq: {} } as unknown as ServerContext)).toEqual(nothing);
		expect(appOf(said({ extensions: { [TASKS]: {} } }))).toEqual({ ...nothing, tasks: true });
		// An app that only says it can ask means a form (MCP's own rule), and one that opens links says so.
		expect(appOf(said({ elicitation: {} }))).toEqual({ ...nothing, form: true });
		expect(appOf(said({ elicitation: { url: {} } }))).toEqual({ ...nothing, link: true });
		expect(appOf(said({ elicitation: { form: {}, url: {} } }))).toEqual({ ...nothing, form: true, link: true });
	});

	it("leaves only a few plain characters of its name in the log", () => {
		expect(appName(said({}, "claude-ai"))).toBe("claude-ai");
		expect(appName(said({}, 'x","company":"other'))).toBe("xcompanyother");
		expect(appName(said({}, "x".repeat(500)))).toHaveLength(40);
		for (const none of [undefined, 7, "", "\u0000"]) expect(appName(said({}, none))).toBe("unknown");
	});
});

describe("where Ledger Desk posts a notice", () => {
	const ours = "ledger-desk.example.com";

	it("only to a public name over https", () => {
		expect(publicAddress("https://hooks.example.com/a?b=c", ours)).toBe("https://hooks.example.com/a?b=c");
		expect(publicAddress("https://HOOKS.example.com:443", ours)).toBe("https://hooks.example.com/");
		for (const given of [
			"http://hooks.example.com/",
			"https://hooks.example.com:444/",
			"https://someone@hooks.example.com/",
			"https://hooks.example.com./",
			"https://hooks/",
			"https://127.1/",
			"https://0177.0.0.1/",
			"https://[fe80::1]/",
			"https://x.localhost/",
			"https://metadata.google.internal/",
			"https://nas.home.arpa/",
			`https://${ours}/mcp`,
			`https://${ours.toUpperCase()}/`,
			"javascript:alert(1)",
			"",
			// Short as it is given, and far longer as it would be sent.
			`https://hooks.example.com/${"é".repeat(700)}`,
		]) {
			expect(publicAddress(given, ours), given.slice(0, 60)).toBeUndefined();
		}
	});

	it("with a secret of 24 to 64 bytes, written as the standard has it", () => {
		const secret = (bytes: number) => `whsec_${btoa("x".repeat(bytes))}`;
		expect([24, 32, 64].map((bytes) => isSecret(secret(bytes)))).toEqual([true, true, true]);
		for (const given of [secret(23), secret(65), secret(32).slice(6), secret(32).replace("whsec_", "whsec-"), `${secret(32)}=`, `${secret(32)}\n`]) expect(isSecret(given), given).toBe(false);
	});
});
