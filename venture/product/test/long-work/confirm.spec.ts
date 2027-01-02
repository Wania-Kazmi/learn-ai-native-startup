// The person's yes before anything that can't be undone (docs/long-work.md, "How the yes is given"; spec.md, section
// 16): a question in an app that can ask, a question and a code in one that can't, and a seal that holds for one
// person, one company, one week and ten minutes. My co-founder's draft of 2 January 2027, written before the code
// (step 23, instruction 3), mine to read and keep. Made-up companies and people.
//
// The step's own example confirms an approval in the chat. By my choice of 1 January an approval stays on the
// review page, so here the confirmed tool is the one that starts a week's check.
import { introspectWorkflowInstance } from "cloudflare:test";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ask, call, connect, type ListedTool, wordsOf } from "../helpers/connect";
import { approvals, asOwner, PRINCIPALS, seedCompany, setMemberActive } from "../helpers/db";
import { loadFake } from "../helpers/fake";
import { callModern, type Can, codeIn, EVERYTHING, type ModernResult, NOTHING, questionOf, type Second, theyDid } from "../helpers/modern";
import { processIdOf, processRow, weekChecks, weekProcess } from "../helpers/process";
import { invited } from "../helpers/sign-in";
import { until } from "../helpers/wait";
import { WEEK, WEEK_52, WEEK_52_FILE, weekCsv52 } from "../helpers/week";
import { LONG, script, sendBackDecisions, tokenOf } from "../helpers/worker";
import { caseRecords, weekWaitingForReview } from "../tenant/records";
import { alsoBuilderOf, changeRole, connected, readyCompany } from "./ready";

const start = (token: string, second: Second = {}, can: Can = EVERYTHING, week = WEEK) => callModern(token, "start_week_check", { week }, can, second);
const withCode = (token: string, confirmation: string, week = WEEK) => callModern(token, "start_week_check", { week, confirmation }, NOTHING);
// How a yes is refused that Ledger Desk didn't ask this person for, for this.
const NOT_THEIRS = /isn't a yes Ledger Desk asked this user for/;

// A seal or a code with one character changed in each of its three parts, and one whose time was made an hour later.
// (My first draft changed only the character in the middle, which is a dot, so it never tried the parts themselves.)
function forged(seal: string): [string, string][] {
	const parts = seal.split(".");
	expect(parts.map(({ length }) => length > 0)).toEqual([true, true, true]);
	const swap = (part: string) => `${part.slice(0, -2)}${part.at(-2) === "0" ? "1" : "0"}${part.slice(-1)}`;
	const [id = "", until = "", signature = ""] = parts;
	return [
		["its own ID changed", [swap(id), until, signature].join(".")],
		["its time changed", [id, swap(until), signature].join(".")],
		["its time made an hour later", [id, (Number.parseInt(until, 36) + 60 * 60).toString(36), signature].join(".")],
		["its signature changed", [id, until, swap(signature)].join(".")],
		["its signature in other letters", [id, until, "é".repeat(signature.length)].join(".")],
	];
}

// Nothing was said to be sent, and nothing started.
async function expectNothingStarted(company: string, week = WEEK): Promise<void> {
	expect(await processRow(company, week)).toMatchObject({ run: 0, state: "waiting", sent_everything: false });
	expect((await caseRecords(company)).filter(({ what }) => what === "sent_everything")).toEqual([]);
}

beforeEach(() => {
	// Where a test does start a check, the model's answers are ready.
	script([{ call: "check_week" }, { say: "Checked. The questions wait for the builder." }]);
});
afterEach(async () => {
	vi.useRealTimers();
	(await loadFake()).reset();
});

describe("in an app that can ask", () => {
	it(
		"asks before it starts a check, naming the company, the week and what can't be undone, and does nothing until the person says yes",
		async () => {
			const company = await readyCompany();
			const { token } = await connected(company);
			const asked = await start(token);
			const { asks } = questionOf(asked);
			expect(asks).toMatchObject({ method: "elicitation/create", params: { mode: "form" } });
			for (const part of [`Made-up builder ${company}`, WEEK, "14 to 20 December", "can't be stopped or started again"]) expect(asks.params.message).toContain(part);
			// One box, and never ticked for them: pressing Submit alone starts nothing.
			const boxes = Object.values(asks.params.requestedSchema?.properties ?? {});
			expect(boxes).toEqual([expect.objectContaining({ type: "boolean", title: "Yes, start the check now" })]);
			expect(boxes[0]?.default ?? false).toBe(false);
			// Claude's page for connectors: no box is marked as required, "because Claude doesn't treat it the same way
			// everywhere". Our server decides what an empty one means (added 2 January 2027, after the first try online).
			expect(asks.params.requestedSchema).not.toHaveProperty("required");
			// The seal is for Ledger Desk alone: it shows neither the person nor the company.
			const seal = String(asked.requestState);
			for (const named of [company, PRINCIPALS.builder, WEEK]) expect(seal).not.toContain(named);
			await expectNothingStarted(company);

			// No, a closed question, a box left empty and an empty form: each starts nothing, and says so.
			for (const [what, second] of [
				["no", theyDid(asked, "decline")],
				["closed", theyDid(asked, "cancel")],
				["sent with the box empty", theyDid(asked, "accept", false)],
				["sent with no answer in it", { ...theyDid(asked), inputResponses: { [questionOf(asked).key]: { action: "accept" } } }],
			] as [string, Second][]) {
				const answer = await start(token, second);
				expect(answer.isError ?? false, `${what}: ${wordsOf(answer)}`).toBe(false);
				expect(answer.structuredContent, what).toMatchObject({ week: WEEK, status: "not_started" });
				expect(answer, what).not.toHaveProperty("taskId");
				await expectNothingStarted(company);
			}
			// An answer that got lost is asked for again, not taken for a yes.
			expect(questionOf(await start(token, { requestState: asked.requestState }))).toBeDefined();
			expect(questionOf(await start(token, { ...theyDid(asked), requestState: undefined }))).toBeDefined();
			await expectNothingStarted(company);

			await using _check = await introspectWorkflowInstance(weekChecks(), processIdOf(company));
			expect(await start(token, theyDid(asked))).toMatchObject({ resultType: "task" });
			expect(await processRow(company)).toMatchObject({ run: 1, sent_everything: true });
		},
		LONG,
	);

	it(
		"refuses a yes given by another person, for another company, for another week, too late, or with a changed seal",
		async () => {
			const company = await readyCompany();
			expect(await weekProcess(company, WEEK_52).importWeek(PRINCIPALS.builder, weekCsv52, WEEK_52_FILE, "op-import-52")).toMatchObject({ status: "imported" });
			const other = await readyCompany();
			const builder = await connected(company);
			const colleague = await connect(await invited(builder.person, "builder"));
			// The very same person, in their other company: only the company differs.
			const elsewhere = await alsoBuilderOf(other, builder);

			const asked = await start(builder.token);
			const yes = theyDid(asked);
			const seal = String(asked.requestState);
			for (const [what, token, second, week] of [
				["another person of the company", colleague, yes, WEEK],
				["another company of the same person", elsewhere.token, yes, WEEK],
				["another week", builder.token, yes, WEEK_52],
				...forged(seal).map(([what, requestState]) => [what, builder.token, { ...yes, requestState }, WEEK]),
				["a seal cut short", builder.token, { ...yes, requestState: seal.slice(0, -1) }, WEEK],
				["no seal at all", builder.token, { ...yes, requestState: "yes" }, WEEK],
			] as [string, string, Second, string][]) {
				const refused = await start(token, second, EVERYTHING, week);
				expect(refused, `${what}: ${JSON.stringify(refused)}`).toMatchObject({ isError: true });
				expect(refused, what).not.toHaveProperty("taskId");
				// Refused as a yes that isn't theirs, for this: never a sign-in that failed, or something that went wrong inside.
				expect(wordsOf(refused), what).toMatch(NOT_THEIRS);
			}
			await expectNothingStarted(company);
			await expectNothingStarted(company, WEEK_52);
			await expectNothingStarted(other);

			// Ten minutes later the same yes counts for nothing, and a later time written into it doesn't help.
			vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 10 * 60 * 1000 + 1000 });
			const late = await start(builder.token, yes);
			expect(late).toMatchObject({ isError: true });
			expect(wordsOf(late)).toMatch(/too long|10 minutes/);
			for (const [what, requestState] of forged(seal)) expect(wordsOf(await start(builder.token, { ...yes, requestState })), `late, ${what}`).toMatch(NOT_THEIRS);
			await expectNothingStarted(company);
			vi.useRealTimers();

			// The yes as it was given, from the one who gave it and in time, does start the check: so each refusal above
			// was for the one thing that differed.
			await using _check = await introspectWorkflowInstance(weekChecks(), processIdOf(company));
			expect(await start(builder.token, yes)).toMatchObject({ resultType: "task" });
		},
		LONG,
	);

	it(
		"doesn't ask again without end when an app's answer comes in a shape that can't be read: it says so, and starts nothing",
		async () => {
			const company = await readyCompany();
			const { token } = await connected(company);
			const asked = await start(token);
			const { key } = questionOf(asked);
			// The wrapped shape some apps send, which MCP's library drops before a tool sees it.
			const wrapped = { requestState: asked.requestState, inputResponses: { [key]: { method: "elicitation/create", result: { action: "accept", content: { yes: true } } } } } as unknown as Second;
			for (let n = 0; n < 2; n++) {
				const answer = await start(token, wrapped);
				expect(answer, JSON.stringify(answer)).toMatchObject({ isError: true });
				expect(answer).not.toHaveProperty("inputRequests");
				expect(wordsOf(answer)).toMatch(/couldn't read the answer this app sent/);
			}
			await expectNothingStarted(company);
			// The same answer in the shape MCP asks for is still their yes.
			await using _check = await introspectWorkflowInstance(weekChecks(), processIdOf(company));
			expect(await start(token, theyDid(asked))).toMatchObject({ resultType: "task" });
		},
		LONG,
	);

	it(
		"starts one check however often the same yes arrives",
		async () => {
			const company = await readyCompany();
			const { token } = await connected(company);
			await using _check = await introspectWorkflowInstance(weekChecks(), processIdOf(company));
			const yes = theyDid(await start(token));
			const answers = await Promise.all([start(token, yes), start(token, yes)]);
			answers.push(await start(token, yes));
			for (const answer of answers) expect(answer.isError ?? false, wordsOf(answer)).toBe(false);
			const jobs = new Set(answers.map((answer) => answer.structuredContent?.job).filter((job) => job !== undefined));
			expect(jobs.size).toBe(1);
			expect(await processRow(company)).toMatchObject({ run: 1, sent_everything: true });
			expect((await caseRecords(company)).filter(({ what }) => what === "sent_everything")).toHaveLength(1);
		},
		LONG,
	);

	it(
		"looks at the week again before it acts: a yes that comes after the check started elsewhere starts nothing more",
		async () => {
			const company = await readyCompany();
			const { token } = await connected(company);
			await using _check = await introspectWorkflowInstance(weekChecks(), processIdOf(company));
			const yes = theyDid(await start(token));
			expect(await weekProcess(company).sentEverything(PRINCIPALS.builder, "op-sent")).toMatchObject({ start: { status: "started" } });
			const answer = await start(token, yes);
			expect(wordsOf(answer)).toMatch(/already/);
			expect((await caseRecords(company)).filter(({ what }) => what === "sent_everything")).toHaveLength(1);
		},
		LONG,
	);
});

describe("in an app that can't ask", () => {
	it(
		"gives back the question and a code, starts nothing, and starts the check on the second call with the code",
		async () => {
			const company = await readyCompany();
			const { token } = await connected(company);
			for (const [name, first] of [
				["the newest protocol, with no way to ask", await start(token, {}, NOTHING)],
				["an older protocol", (await call(token, "start_week_check", { week: WEEK })) as ModernResult],
			] as const) {
				expect(first.resultType ?? "complete", name).toBe("complete");
				expect(first.structuredContent, name).toMatchObject({ week: WEEK, status: "needs_confirmation", question: expect.stringContaining(`Made-up builder ${company}`), confirmation: expect.any(String) });
				const words = wordsOf(first);
				expect(words, name).toMatch(/nothing has started/i);
				expect(words, name).toMatch(/ask the user/i);
				expect(words, name).toContain(codeIn(first));
				// A code is for a model to copy, so it is short.
				expect(codeIn(first).length, name).toBeLessThanOrEqual(64);
				for (const named of [company, PRINCIPALS.builder]) expect(codeIn(first), name).not.toContain(named);
			}
			await expectNothingStarted(company);

			await using _check = await introspectWorkflowInstance(weekChecks(), processIdOf(company));
			const code = codeIn(await start(token, {}, NOTHING));
			const started = await withCode(token, code);
			expect(started.structuredContent, wordsOf(started)).toMatchObject({ status: "started", job: expect.any(String) });
			// Sent again, it starts nothing twice.
			expect((await withCode(token, code)).isError ?? false).toBe(false);
			expect((await caseRecords(company)).filter(({ what }) => what === "sent_everything")).toHaveLength(1);
		},
		LONG,
	);

	it(
		"refuses a code of another person, another company or another week, a late one, a changed one and a made-up one",
		async () => {
			const company = await readyCompany();
			expect(await weekProcess(company, WEEK_52).importWeek(PRINCIPALS.builder, weekCsv52, WEEK_52_FILE, "op-import-52")).toMatchObject({ status: "imported" });
			const other = await readyCompany();
			const builder = await connected(company);
			const colleague = await connect(await invited(builder.person, "builder"));
			const elsewhere = await alsoBuilderOf(other, builder);
			const code = codeIn(await start(builder.token, {}, NOTHING));
			for (const [what, token, given, week] of [
				["another person of the company", colleague, code, WEEK],
				["another company of the same person", elsewhere.token, code, WEEK],
				["another week", builder.token, code, WEEK_52],
				...forged(code).map(([what, changed]) => [what, builder.token, changed, WEEK]),
				["a made-up code", builder.token, "yes", WEEK],
			] as [string, string, string, string][]) {
				const refused = await withCode(token, given, week);
				expect(refused, `${what}: ${JSON.stringify(refused)}`).toMatchObject({ isError: true });
				expect(wordsOf(refused), what).toMatch(NOT_THEIRS);
			}
			vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 10 * 60 * 1000 + 1000 });
			expect(wordsOf(await withCode(builder.token, code))).toMatch(/too long|10 minutes/);
			for (const [what, changed] of forged(code)) expect(wordsOf(await withCode(builder.token, changed)), `late, ${what}`).toMatch(NOT_THEIRS);
			vi.useRealTimers();
			await expectNothingStarted(company);
			await expectNothingStarted(company, WEEK_52);
			await expectNothingStarted(other);
			// As it was given, in time and from the one who got it, the code does start the check.
			await using _check = await introspectWorkflowInstance(weekChecks(), processIdOf(company));
			expect((await withCode(builder.token, code)).structuredContent).toMatchObject({ status: "started" });
		},
		LONG,
	);

	it(
		"never takes a code for the person's own yes, or the seal of a question for a code",
		async () => {
			const company = await readyCompany();
			const { token } = await connected(company);
			const asked = await start(token);
			const code = codeIn(await start(token, {}, NOTHING));
			expect(wordsOf(await withCode(token, String(asked.requestState)))).toMatch(NOT_THEIRS);
			expect(wordsOf(await start(token, { ...theyDid(asked), requestState: code }))).toMatch(NOT_THEIRS);
			// Where the app can ask, the person is asked, whatever code the model sends.
			const still = await callModern(token, "start_week_check", { week: WEEK, confirmation: code }, EVERYTHING);
			expect(questionOf(still)).toBeDefined();
			await expectNothingStarted(company);
		},
		LONG,
	);
});

describe("who is asked, and what is marked", () => {
	it("asks only a builder: a viewer, our reviewer and I are told who may, with no question and no code", async () => {
		const company = await readyCompany();
		for (const role of ["viewer", "reviewer", "founder"] as const) {
			const { token } = await connected(company, role);
			for (const can of [EVERYTHING, NOTHING]) {
				const refused = await start(token, {}, can);
				expect(refused, role).toMatchObject({ isError: true });
				expect(refused, role).not.toHaveProperty("inputRequests");
				expect(wordsOf(refused), role).toMatch(/Only a builder/);
			}
		}
		await expectNothingStarted(company);
	});

	it.each([
		["made a viewer", (company: string) => changeRole(company, PRINCIPALS.builder, "viewer"), /Only a builder in your company/],
		["removed", (company: string) => setMemberActive(company, PRINCIPALS.builder, false), /no longer an active member/],
	] as const)(
		"looks at the person again when their yes arrives: one %s since the question starts nothing",
		async (_what, change, words) => {
			const company = await readyCompany();
			const { token } = await connected(company);
			const yes = theyDid(await start(token));
			const code = codeIn(await start(token, {}, NOTHING));
			await change(company);
			for (const answer of [await start(token, yes), await withCode(token, code)]) {
				expect(answer).toMatchObject({ isError: true });
				expect(wordsOf(answer)).toMatch(words);
			}
			await expectNothingStarted(company);
		},
		LONG,
	);

	it("marks the one tool that can't be undone, so an app may ask by itself too, and says what its code is for", async () => {
		const { token } = await connected(await seedCompany());
		const tools = (await ask<{ tools: ListedTool[] }>(token, "tools/list")).result?.tools ?? [];
		expect(tools.filter(({ annotations }) => annotations?.destructiveHint).map(({ name }) => name)).toEqual(["start_week_check"]);
		const starts = tools.find(({ name }) => name === "start_week_check");
		expect(JSON.stringify(starts?.inputSchema.properties?.confirmation)).toMatch(/after the user/i);
		// A call from a chat for a tool with a screen never becomes a job in Claude, so this one has none.
		expect(starts?._meta?.ui).toBeUndefined();
	});
});

describe("our reviewer's page (my choice: an approval stays there)", () => {
	// Changed on 2 January 2027, after the first try online: my first draft had an app that can open pages ask "Open the
	// review page?" first. Claude says that it can, but showed no question in my chat and gave up after two minutes, and
	// then our reviewer would have got no link at all. The link decides nothing, so it needs no yes.
	it(
		"is linked in the answer at once, in every app, and approves nothing",
		async () => {
			const company = await seedCompany();
			const { approval } = await weekWaitingForReview(company);
			const { token } = await connected(company, "reviewer");
			for (const can of [EVERYTHING, { elicitation: { url: {} } }, { elicitation: { form: {} } }, NOTHING]) {
				const answer = await callModern(token, "get_review_link", { week: WEEK }, can);
				expect(answer, JSON.stringify(can)).not.toHaveProperty("inputRequests");
				expect(answer.isError ?? false, wordsOf(answer)).toBe(false);
				expect(tokenOf(String(answer.structuredContent?.link)), JSON.stringify(can)).toBe(tokenOf(approval.link));
				expect(wordsOf(answer)).toMatch(/approve or reject 2026-W51 there/);
				expect(wordsOf(answer)).toMatch(/Nothing is approved yet/);
			}
			expect(await approvals(company)).toEqual([expect.objectContaining({ status: "waiting", decided_by: null })]);
			expect(await sendBackDecisions(company)).toEqual([]);

			// Another reviewer of the same company wasn't asked about this week, and gets no link to it.
			await asOwner((client) => client.query("insert into members (company, principal, role, active) values ($1, 'reviewer:r2', 'reviewer', true)", [company]));
			const second = await callModern((await connected(company, "reviewer", "reviewer:r2")).token, "get_review_link", { week: WEEK });
			expect(second).toMatchObject({ isError: true });
			expect(JSON.stringify(second)).not.toContain(tokenOf(approval.link));
			expect(JSON.stringify(second)).not.toMatch(/\/review\?/);
		},
		LONG,
	);

	it("is offered to nobody else, and only while a week waits for them", async () => {
		const company = await readyCompany();
		for (const role of ["builder", "reviewer"] as const) {
			const { token } = await connected(company, role);
			const refused = await callModern(token, "get_review_link", { week: WEEK });
			expect(refused, role).toMatchObject({ isError: true });
			expect(refused, role).not.toHaveProperty("inputRequests");
		}
	});
});

describe("what a log keeps of a yes", () => {
	it(
		"is the tool and how it went, never the seal, the code or what the person was asked",
		async () => {
			const company = await readyCompany();
			const { person, token } = await connected(company);
			const lines: string[] = [];
			const spies = (["log", "error", "warn"] as const).map((level) => vi.spyOn(console, level).mockImplementation((...args) => void lines.push(args.map(String).join(" "))));
			await using _check = await introspectWorkflowInstance(weekChecks(), processIdOf(company));
			let asked: ModernResult | undefined;
			let code = "";
			try {
				asked = await start(token);
				code = codeIn(await start(token, {}, NOTHING));
				await start(token, theyDid(asked));
				await until(() => lines.filter((line) => line.includes('"connector_app"')).length >= 3, "the calls logged");
			} finally {
				for (const spy of spies) spy.mockRestore();
			}
			const all = lines.join("\n");
			for (const kept of [String(asked?.requestState), code, `Made-up builder ${company}`]) expect(all).not.toContain(kept);
			const logged = lines.flatMap((line) => (line.startsWith("{") ? [JSON.parse(line) as Record<string, unknown>] : []));
			const calls = logged.filter((line) => line.event === "connector_call" && line.tool === "start_week_check");
			expect(calls.map(({ outcome }) => outcome)).toEqual(["asked", "asked", "answered"]);
			for (const line of calls) expect(Object.keys(line).sort()).toEqual(["company", "correlation", "event", "ms", "outcome", "tool"]);
			// And what each call's app said it can do, so I know which way each app takes: its own name for itself, and
			// never who asked or for which company.
			const apps = logged.filter((line) => line.event === "connector_app");
			expect(apps).toEqual([
				{ event: "connector_app", tool: "start_week_check", app: "made-up-ai-app", tasks: true, form: true, link: true },
				{ event: "connector_app", tool: "start_week_check", app: "made-up-ai-app", tasks: false, form: false, link: false },
				{ event: "connector_app", tool: "start_week_check", app: "made-up-ai-app", tasks: true, form: true, link: true },
			]);
			for (const kept of [company, person.userId, person.email, PRINCIPALS.builder]) expect(JSON.stringify(apps)).not.toContain(kept);
		},
		LONG,
	);
});
