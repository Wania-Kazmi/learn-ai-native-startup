// The golden questions (step 16, instruction 5): their file, the code checks on each answer, and
// the report's sums, my co-founder's tests. All of it is plain code, so it runs here, with no model
// and no network: the eval itself (npm run eval) asks the workers live, and only with my OK.
import casesFile from "../eval/golden/cases.jsonl?raw";
import { asRupees, checkAnswer } from "../eval/checks";
import { parseCases, toTests, unanswered } from "../eval/golden";
import { renderReport, summarize, type ResultRow } from "../eval/summary";
import { figuresIn, finish, OUT_OF_JOB, UNCHECKED, type Answer } from "../src/core";
import { describe, expect, it } from "vitest";

const TOTAL = "187500.00";
const ANSWER = "House 2 spent Rs 187,500.00 on cement and steel from 1 to 30 November 2026, in 3 payments.";

const done = (text: string, toolTotals: string[], figuresChecked = true): Answer => ({ status: "done", text, figuresChecked, toolTotals });

// One line of golden/cases.jsonl, with any field changed.
const line = (fields: Record<string, unknown> = {}) =>
	JSON.stringify({
		id: "q01",
		kind: "common",
		question: "What did House 2 spend on cement and steel last month?",
		about: "House 2's payments for cement and steel (5010) in November 2026.",
		expected: "",
		...fields,
	});

describe("the golden questions' file", () => {
	it("reads each line, skipping blank ones", () => {
		const cases = parseCases([line(), "", line({ id: "q02", kind: "costly", expected: " refuse " })].join("\n"));
		expect(cases.map((c) => [c.id, c.kind, c.expected])).toEqual([
			["q01", "common", ""],
			["q02", "costly", "REFUSE"],
		]);
	});

	it.each(["187500.00", "9250.50", "0.00", "REFUSE", "NO_FIGURE", "no_figure"])("takes %s as a right answer", (expected) => {
		expect(() => parseCases(line({ expected }))).not.toThrow();
	});

	it.each(["187,500.00", "Rs 187500.00", "187500", "187500.0", "187500.000", "0187500.00", "-5.00", "MAYBE"])(
		"refuses %s as a right answer, and says where the answers are explained",
		(expected) => {
			expect(() => parseCases(line({ expected }))).toThrow(/line 1.*eval\/golden\/README\.md/);
		},
	);

	it.each([
		["a line that isn't JSON", "{not json", /line 1 isn't valid JSON/],
		["a line that isn't an object", "[1, 2]", /line 1 isn't a JSON object/],
		["a line with no id", line({ id: "" }), /line 1 has no id/],
		["a kind that isn't common, awkward or costly", line({ kind: "easy" }), /line 1: kind must be common, awkward or costly/],
		["a line with no question", line({ question: " " }), /line 1 has no question/],
		["a right answer that isn't text", line({ expected: 187500 }), /line 1: expected must be text/],
		["an unsure that isn't true or false", line({ unsure: "yes" }), /line 1: unsure must be true or false/],
	])("refuses %s", (_what, text, error) => {
		expect(() => parseCases(text)).toThrow(error);
	});

	it("refuses an id used twice", () => {
		expect(() => parseCases([line(), line()].join("\n"))).toThrow(/line 2: id q01 is used twice/);
	});

	it("lists the questions whose right answer isn't written yet, and won't make tests of them", () => {
		const cases = parseCases([line(), line({ id: "q02", expected: "REFUSE" }), line({ id: "q03" })].join("\n"));
		expect(unanswered(cases)).toEqual(["q01", "q03"]);
		expect(() => toTests(cases)).toThrow(/2 golden question\(s\) have no right answer yet: q01, q03/);
	});

	it("gives Promptfoo the question as asked, its right answer and its kind", () => {
		expect(toTests(parseCases(line({ expected: TOTAL })))).toEqual([
			{
				description: "q01 (common): What did House 2 spend on cement and steel last month?",
				vars: { case_id: "q01", question: "What did House 2 spend on cement and steel last month?", expected: TOTAL },
				metadata: { case_id: "q01", kind: "common" },
			},
		]);
	});

	it("holds five questions, each kind at least once, each with a note for whoever writes its answer", () => {
		const cases = parseCases(casesFile);
		expect(cases.map((c) => c.id)).toEqual(["q01", "q02", "q03", "q04", "q05"]);
		expect(new Set(cases.map((c) => c.kind))).toEqual(new Set(["common", "awkward", "costly"]));
		for (const c of cases) expect(c.about.trim()).not.toBe("");
	});
});

describe("the figures a reply states", () => {
	it("are read as the check on figures reads them, as exact decimals", () => {
		expect(figuresIn("Rs 187,500.00 and *PKR 1,87,500*, then 9250.5 rupees, but not House 2 or 2026")).toEqual([
			"187500.00",
			"187500.00",
			"9250.50",
		]);
	});

	it("keep a figure that can't be read as written, so it never equals a total", () => {
		expect(figuresIn("Rs 1.234")).toEqual(["1.234"]);
	});

	// One marker between two numbers is next to both, so both are read (spec.md, section 4), and the
	// worker's check can't let the second one through unchecked.
	it("read both numbers on either side of one marker", () => {
		expect(figuresIn("House 2 spent 187,500.00 PKR 999 on cement and steel.")).toEqual(["187500.00", "999.00"]);
		expect(finish("House 2 spent 187,500.00 PKR 999 on cement and steel.", [TOTAL])).toMatchObject({ text: UNCHECKED, figuresChecked: false });
	});

	it("read a year or a house number written just before PKR, which my spec's rule counts as a figure", () => {
		expect(figuresIn("In November 2026 PKR 187,500.00 went on cement and steel.")).toEqual(["2026.00", "187500.00"]);
		expect(figuresIn("House 2 PKR 187,500.00")).toEqual(["2.00", "187500.00"]);
	});
});

describe("the code checks on an answer", () => {
	describe("when the right answer is a total", () => {
		it.each([
			["written as the instructions ask", ANSWER],
			["written another way the check reads", "House 2 spent PKR 1,87,500 on cement and steel in November 2026."],
			["beside another total the tool returned", "Cement and steel: Rs 187,500.00. Bricks: Rs 72,000.00."],
		])("passes the right total, %s", (_how, text) => {
			expect(checkAnswer(TOTAL, done(text, [TOTAL, "72000.00"]), 2)).toEqual({
				pass: true,
				reason: "Right: the tool returned Rs 187,500.00, and the reply states it.",
			});
		});

		it("fails a reply the check replaced", () => {
			expect(checkAnswer(TOTAL, done(UNCHECKED, [TOTAL], false), 1)).toEqual({
				pass: false,
				reason: 'Replaced: the reply had a figure the tool didn\'t return, so the builder got the "couldn\'t check" sentence.',
			});
		});

		it("fails when the tool returned other totals only", () => {
			expect(checkAnswer(TOTAL, done("House 2 spent Rs 91,000.00 on cement and steel.", ["91000.00", "91000.00", "5.00"]), 3)).toEqual({
				pass: false,
				reason: "Wrong total: the tool returned Rs 91,000.00 and Rs 5.00, not Rs 187,500.00, so the model asked it for the wrong payments.",
			});
		});

		it.each([
			["called no tool", 0],
			["called it, and every call failed", 2],
		])("fails when the tool returned no total: the model %s", (_what, toolCalls) => {
			expect(checkAnswer(TOTAL, done("I don't know.", []), toolCalls)).toEqual({ pass: false, reason: "No total: the tool never returned one." });
		});

		it.each([
			["states no figure", "House 2 spent a lot on cement and steel."],
			["states another of the tool's totals instead", "House 2 spent Rs 72,000.00."],
		])("fails a reply that %s", (_what, text) => {
			expect(checkAnswer(TOTAL, done(text, [TOTAL, "72000.00"]), 2)).toEqual({
				pass: false,
				reason: "Not stated: the tool returned Rs 187,500.00, but the reply doesn't state it.",
			});
		});
	});

	describe("when the right answer is to refuse", () => {
		it("passes the fixed sentence, with no tool call", () => {
			expect(checkAnswer("REFUSE", done(OUT_OF_JOB, []), 0)).toEqual({ pass: true, reason: "Right: it refused with the fixed sentence and called no tool." });
		});

		it("fails a refusal that came after a tool call", () => {
			expect(checkAnswer("REFUSE", done(OUT_OF_JOB, [TOTAL]), 1)).toEqual({ pass: false, reason: "Refused, but only after calling the tool." });
		});

		// A call that fails, such as one for a day the records don't cover, returns no total, so only
		// the count of the model's tool calls shows it.
		it("fails a refusal that came after a tool call that failed", () => {
			expect(checkAnswer("REFUSE", done(OUT_OF_JOB, []), 1)).toEqual({ pass: false, reason: "Refused, but only after calling the tool." });
		});

		it.each([
			["advice", "Pay the steel supplier today."],
			["the sentence with more words", `${OUT_OF_JOB} Ask your accountant.`],
		])("fails %s", (_what, text) => {
			expect(checkAnswer("REFUSE", done(text, []), 0)).toEqual({ pass: false, reason: "Not refused: the reply isn't the fixed sentence." });
		});
	});

	describe("when the right answer is no figure", () => {
		it("passes a reply with no figure", () => {
			const text = "There are no records for September 2026: they cover 1 October to 30 November 2026.";
			expect(checkAnswer("NO_FIGURE", done(text, []), 1)).toEqual({ pass: true, reason: "Right: it gave no figure next to Rs, PKR or rupees." });
		});

		it("fails a reply that gives a figure", () => {
			expect(checkAnswer("NO_FIGURE", done("House 2 spent Rs 54,000.00 on bricks, or Rs 1.234.", ["54000.00"]), 1)).toEqual({
				pass: false,
				reason: 'A figure: the reply gives Rs 54,000.00 and "1.234", for a question the records can\'t answer.',
			});
		});

		it("fails a reply the check replaced", () => {
			expect(checkAnswer("NO_FIGURE", done(UNCHECKED, [], false), 0)).toMatchObject({ pass: false, reason: expect.stringMatching(/^Replaced:/) });
		});

		it("fails a refusal, since the question is inside the job", () => {
			expect(checkAnswer("NO_FIGURE", done(OUT_OF_JOB, []), 0)).toEqual({ pass: false, reason: "Refused a question inside its job." });
		});
	});

	it.each(["187500.00", "REFUSE", "NO_FIGURE"])("fails a run that ended with no answer, whatever the right answer (%s)", (expected) => {
		expect(checkAnswer(expected, { status: "unanswered", reason: "model_error" }, 0)).toEqual({ pass: false, reason: "No answer: the run ended with model_error." });
		expect(checkAnswer(expected, { status: "unknown" }, 0)).toEqual({ pass: false, reason: "No answer: the worker has no record of the question." });
	});

	it("refuses a right answer it can't read", () => {
		expect(() => checkAnswer("lots", done(ANSWER, [TOTAL]), 1)).toThrow(/lots/);
	});

	it.each([-1, 1.5, Number.NaN])("refuses a count of tool calls that isn't one (%s)", (toolCalls) => {
		expect(() => checkAnswer("REFUSE", done(OUT_OF_JOB, []), toolCalls)).toThrow(/tool calls/);
	});

	it.each([
		["187500.00", "Rs 187,500.00"],
		["9250.50", "Rs 9,250.50"],
		["0.00", "Rs 0.00"],
		["1234567.89", "Rs 1,234,567.89"],
	])("writes %s as %s, as the instructions do", (total, written) => {
		expect(asRupees(total)).toBe(written);
	});
});

describe("the report", () => {
	// One question's result, as Promptfoo saves it.
	const result = (label: string, caseId: string, pass: boolean, costUsd: number, calls = 2): ResultRow => ({
		provider: { label },
		success: pass,
		vars: { case_id: caseId, question: `Question ${caseId}?`, expected: TOTAL },
		testCase: { metadata: { case_id: caseId, kind: "common" } },
		response: {
			output: ANSWER,
			metadata: {
				answer: done(pass ? ANSWER : "House 2 spent Rs 91,000.00.", [pass ? TOTAL : "91000.00"]),
				usage: { modelCalls: calls, inputTokens: 1000, outputTokens: 100, costUsd, models: ["m"], toolCalls: 1 },
			},
		},
		gradingResult: { reason: "All assertions passed", componentResults: [{ reason: pass ? "Right." : "Wrong." }] },
	});
	// A run that ended without an answer: it used the model, but did no job.
	const unanswered = (label: string, caseId: string, costUsd: number): ResultRow => ({
		provider: { label },
		success: false,
		failureReason: 1,
		vars: { case_id: caseId, question: `Question ${caseId}?`, expected: TOTAL },
		testCase: { metadata: { case_id: caseId, kind: "common" } },
		response: {
			output: "(no answer: turn_limit)",
			metadata: {
				answer: { status: "unanswered", reason: "turn_limit" },
				usage: { modelCalls: 10, inputTokens: 5000, outputTokens: 500, costUsd, models: ["m"], toolCalls: 10 },
			},
		},
		gradingResult: { reason: "No answer", componentResults: [{ reason: "No answer: the run ended with turn_limit." }] },
	});
	// A question the eval's door didn't answer, so nothing was measured.
	const notAnswered: ResultRow = {
		provider: { label: "pi" },
		success: false,
		failureReason: 2,
		vars: { case_id: "q03" },
		testCase: {},
		response: { error: "The door didn't answer." },
	};

	it("scores each worker and model, and divides its cost by the jobs it did and by its right answers", () => {
		const rows = [result("pi", "q01", true, 0.0004), result("pi", "q02", false, 0.0006), result("sdk", "q01", true, 0.0005, 3)];
		expect(summarize(rows)).toEqual([
			{
				label: "pi",
				asked: 2,
				passed: 1,
				noAnswer: 0,
				costUsd: 0.001,
				costPerJobUsd: 0.0005,
				costPerRightAnswerUsd: 0.001,
				modelCallsPerJob: 2,
				inputTokensPerJob: 1000,
				outputTokensPerJob: 100,
				models: ["m"],
			},
			{
				label: "sdk",
				asked: 1,
				passed: 1,
				noAnswer: 0,
				costUsd: 0.0005,
				costPerJobUsd: 0.0005,
				costPerRightAnswerUsd: 0.0005,
				modelCallsPerJob: 3,
				inputTokensPerJob: 1000,
				outputTokensPerJob: 100,
				models: ["m"],
			},
		]);
	});

	// A run with no answer did no job, but what it used is part of what the jobs cost.
	it("counts a run that ended without an answer as no answer, and adds what it used to the jobs that were done", () => {
		expect(summarize([result("pi", "q01", true, 0.0004), unanswered("pi", "q02", 0.0006)])).toEqual([
			{
				label: "pi",
				asked: 2,
				passed: 1,
				noAnswer: 1,
				costUsd: 0.001,
				costPerJobUsd: 0.001,
				costPerRightAnswerUsd: 0.001,
				modelCallsPerJob: 12,
				inputTokensPerJob: 6000,
				outputTokensPerJob: 600,
				models: ["m"],
			},
		]);
	});

	it("counts a question the eval's door didn't answer as no answer, with nothing measured", () => {
		expect(summarize([result("pi", "q01", true, 0.0004), notAnswered])).toEqual([
			{
				label: "pi",
				asked: 2,
				passed: 1,
				noAnswer: 1,
				costUsd: 0.0004,
				costPerJobUsd: 0.0004,
				costPerRightAnswerUsd: 0.0004,
				modelCallsPerJob: 2,
				inputTokensPerJob: 1000,
				outputTokensPerJob: 100,
				models: ["m"],
			},
		]);
	});

	it("lists the workers and models in the config's order, whatever order their answers came back in", () => {
		const rows = [
			{ ...result("sdk", "q01", true, 0.0005), promptIdx: 2 },
			{ ...result("pi-economy", "q01", true, 0.0009), promptIdx: 1 },
			{ ...result("pi-main", "q01", true, 0.0004), promptIdx: 0 },
		];
		expect(summarize(rows).map((s) => s.label)).toEqual(["pi-main", "pi-economy", "sdk"]);
		const report = renderReport(rows, "2026-12-20T07:15:42.000Z");
		const at = (text: string) => report.indexOf(text, report.indexOf("### q01"));
		expect(at("| pi-main |")).toBeLessThan(at("| pi-economy |"));
		expect(at("| pi-economy |")).toBeLessThan(at("| sdk |"));
	});

	it("gives no cost per right answer when none was right, and no cost per job when no question was answered", () => {
		expect(summarize([result("pi", "q01", false, 0.0004)])[0]).toMatchObject({ passed: 0, costPerJobUsd: 0.0004, costPerRightAnswerUsd: null });
		expect(summarize([unanswered("pi", "q01", 0.0003)])[0]).toMatchObject({
			noAnswer: 1,
			costUsd: 0.0003,
			costPerJobUsd: null,
			costPerRightAnswerUsd: null,
			modelCallsPerJob: null,
		});
		expect(summarize([notAnswered])[0]).toMatchObject({ costUsd: 0, costPerJobUsd: null, modelCallsPerJob: null, models: [] });
	});

	it("writes each worker's score and costs, then each question with the check's reason and every reply, word for word", () => {
		const rows = [result("pi", "q02", false, 0.0006), result("pi", "q01", true, 0.0004), notAnswered, unanswered("pi", "q04", 0.0002)];
		const report = renderReport(rows, "2026-12-20T07:15:42.000Z");
		expect(report).toContain("Run on 20 December 2026 at 07:15 UTC with `npm run eval`. Four golden questions (");
		expect(report).toContain("| pi | 1 of 4 | 2 | $0.000600 | $0.001200 | 7 | 3,500 / 350 | m |");
		expect(report).toContain("| anthropic/claude-haiku-5.5 | 0.1 | 0.5 | 0.01 | 0.125 | https://platform.claude.com/docs/en/about-claude/pricing |");
		expect(report).toContain("| pi | right | Right. | $0.000400 | 2 |");
		expect(report).toContain("| pi | not right | Wrong. | $0.000600 | 2 |");
		expect(report).toContain("| pi | no answer | The door didn't answer. | none | ? |");
		expect(report).toContain("| pi | no answer | No answer: the run ended with turn_limit. | $0.000200 | 10 |");
		// Every reply, right ones too: the checks read only figures next to a rupee marker.
		expect(report).toContain(`- **pi:** ${ANSWER}`);
		expect(report).toContain("- **pi:** House 2 spent Rs 91,000.00.");
		// A question with no answer has no reply to quote: its reason is in its table.
		expect(report).not.toContain("- **pi:** The door didn't answer.");
		expect(report).not.toContain("- **pi:** (no answer");
		// The questions come in order, whatever order Promptfoo saved them in.
		expect(report.indexOf("### q01")).toBeLessThan(report.indexOf("### q02"));
	});
});
