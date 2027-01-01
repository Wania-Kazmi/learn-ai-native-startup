// Tests for step 6's eval code. No key, no network, no cost: they replay the
// recorded run from step 2 and use handmade Promptfoo results.
import { readFileSync } from "node:fs";
import type { EvaluateResult, OutputFile } from "promptfoo";
import { describe, expect, it } from "vitest";
import TinyWorkerProvider, { errorResponse, toProviderResponse } from "../provider.ts";
import assertCategory from "../eval/assert-category.ts";
import { HELD_OUT_ALREADY_READ, parseCases, readCases, toTests, type GoldenCase } from "../eval/cases.ts";
import { chosenCategory, FIXED_LINE_FORMAT, readCategory, UNREADABLE, VALID_EXPECTED } from "../eval/category.ts";
import { PLANTED } from "../eval/judge-check.ts";
import { buildReport } from "../eval/report.ts";
import { costOf, runWorker, SYSTEM, type CallModel, type Message, type RunResult } from "../src/loop.ts";
import { runFileName, STEP_2_RECORDING } from "../src/run-file.ts";
import { TASK } from "../src/task.ts";

const recorded = JSON.parse(readFileSync(new URL("../fixtures/recorded-run.json", import.meta.url), "utf8")) as { responses: Message[] };

function replay(): CallModel {
  let i = 0;
  return async () => recorded.responses[i++]!;
}

// The golden set with every expected answer filled in by the test (made-up
// answers, only to exercise the code: the real ones are mine).
function filled(cases: GoldenCase[]): GoldenCase[] {
  return cases.map((c) => ({ ...c, expected: "5010" }));
}

describe("reading the worker's category from its answer", () => {
  it("takes the first category the answer names, and notes the others", () => {
    const answer = recorded.responses.at(-1)!.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("\n");
    expect(chosenCategory(answer)).toEqual({ code: "5010", alsoNamed: ["5020"] });
  });

  it("reads a category named only by its name", () => {
    expect(chosenCategory("This belongs in Equipment hire, because a mixer was hired.").code).toBe("5050");
  });

  it("still reads 'none of these categories fit' as NONE in an old free-text answer", () => {
    expect(chosenCategory("None of these categories fit a transfer to the owner.")).toEqual({ code: "NONE", alsoNamed: [] });
  });

  it("counts an old answer that names no category as unreadable, not as NONE", () => {
    expect(chosenCategory("This looks like a transfer to the owner.")).toEqual({ code: UNREADABLE, alsoNamed: [] });
  });

  it("counts an answer that says no category fits as NONE, even when it names codes later", () => {
    const answer =
      "**Suggested category: none of the existing ones fit. You need a new \"Owner's drawings\" category.**\n" +
      "- **Expense categories (5010–6020)** would wrongly record it as a cost.\n" +
      "- **1210 Advances to contractors** is only for money paid to contractors.";
    expect(chosenCategory(answer).code).toBe("NONE");
    expect(chosenCategory("No category fits this line, so don't use 6010.").code).toBe("NONE");
    expect(chosenCategory("Suggested category: NONE. It isn't 5010.").code).toBe("NONE");
  });

  it("keeps a code chosen before a 'none of the others fit' remark", () => {
    expect(chosenCategory("Use 5010. None of the other categories fit cement.")).toEqual({ code: "5010", alsoNamed: [] });
  });

  it("doesn't mistake an amount or a longer number for a code", () => {
    expect(chosenCategory("Paid 5010.00 and 5,010.00 on invoice 15010.").code).toBe(UNREADABLE);
    expect(chosenCategory("Under 5020, not 5010.")).toEqual({ code: "5020", alsoNamed: ["5010"] });
  });
});

describe("reading the fixed last line (from 11 December 2026)", () => {
  it("reads a code, NONE or ASK from the last line, and only from it", () => {
    expect(readCategory("Cement for a house.\nCategory: 5010")).toMatchObject({ code: "5010", how: "fixed line" });
    expect(readCategory("No category covers the owner's drawings.\nCategory: NONE").code).toBe("NONE");
    expect(readCategory("The line can't tell what the cash paid for.\nCategory: ASK").code).toBe("ASK");
    expect(readCategory("**Category: 5050**").code).toBe("5050");
    expect(readCategory("Hired equipment.\n\n`Category: 5050.`\n").code).toBe("5050");
  });

  it("reads the two sentences the free-text checker got wrong, once the answer has the fixed line", () => {
    expect(chosenCategory("None of the other categories fit as well, so I suggest 5010.").code).toBe("NONE"); // the old misreading
    expect(readCategory("None of the other categories fit as well, so I suggest 5010.\nCategory: 5010").code).toBe("5010");
    expect(chosenCategory("It is not 5010; use 5020.").code).toBe("5010"); // the old misreading
    expect(readCategory("It is not 5010; use 5020.\nCategory: 5020").code).toBe("5020");
  });

  it("fails an answer without the fixed last line, or with a value that isn't a code, NONE or ASK", () => {
    expect(readCategory("Put it under 5050 Equipment hire.")).toMatchObject({ code: UNREADABLE, how: "unreadable" });
    const tail = readCategory("Category: 5050\nI hope this helps."); // the line must be the last one
    expect(tail).toMatchObject({ code: UNREADABLE, how: "unreadable" });
    expect(tail.why).toBe("it wrote more after its Category: line, so its last line isn't that line");
    expect(readCategory("Category: maybe").code).toBe(UNREADABLE);
    expect(readCategory("").code).toBe(UNREADABLE);
  });

  it("accepts marks and the category's own name on the last line, as long as it names one answer", () => {
    expect(readCategory("Cement.\n- Category: 5010").code).toBe("5010");
    expect(readCategory("The owner must say.\n> Category: ASK").code).toBe("ASK");
    expect(readCategory("Cement.\nCategory: 5010 – Materials: cement and steel").code).toBe("5010");
    expect(readCategory("Cement.\nCategory: Materials: cement and steel (5010)").code).toBe("5010");
    expect(readCategory("A transfer to the owner.\nCategory: none").code).toBe("NONE");
    expect(readCategory("Cement.\nCategory: 5010 (none of the others fit)").code).toBe("5010");
  });

  it("fails a last line that names two answers", () => {
    expect(readCategory("Cement or bricks.\nCategory: 5010 or 5020")).toMatchObject({
      code: UNREADABLE,
      why: "its last line names more than one answer (5010, 5020)",
    });
    expect(readCategory("Cement.\nCategory: 5010 – Materials: bricks, sand and gravel").code).toBe(UNREADABLE);
    expect(readCategory("Not sure.\nCategory: 5010 or ASK").code).toBe(UNREADABLE);
    // Added 31 December 2026: with no space between them, the first code was read as the answer.
    expect(readCategory("Cement or bricks.\nCategory: 5010,5020").code).toBe(UNREADABLE);
    expect(readCategory("Cement or bricks.\nCategory: 5010.5020").code).toBe(UNREADABLE);
  });

  it("fails a last line whose second answer isn't in the chart (31 December 2026: the first one was read, and could count as right)", () => {
    expect(readCategory("Cement.\nCategory: 5010 or 7000")).toMatchObject({
      code: UNREADABLE,
      why: "its last line names more than one answer (5010, 7000)",
    });
    expect(readCategory("Cement.\nCategory: 7000 or 5010").code).toBe(UNREADABLE);
    expect(readCategory("Not sure.\nCategory: 7000 or ASK").code).toBe(UNREADABLE);
    expect(readCategory("Not sure.\nCategory: 7000 or 8000").code).toBe(UNREADABLE);
    // Added 1 January 2027: a word between "or" and the second code hid it, and 5010 was read.
    for (const second of ["5010, or maybe 7000", "5010 or perhaps even 7000", "5010/7000", "5010 - 7000"]) expect(readCategory(`Cement.\nCategory: ${second}`).code, second).toBe(UNREADABLE);
  });

  it("still reads one answer beside an amount, a date or a longer number", () => {
    // Added 1 January 2027: the year of a date was taken for a second code, so a right answer failed.
    for (const dated of ["5010 (14/12/2026)", "5010, 14-12-2026", "5010 - 2026-12-14", "5010 (December 2026)", "5010 Materials, cement and steel for invoice 2231"]) expect(readCategory(`Cement.\nCategory: ${dated}`).code, dated).toBe("5010");
    expect(readCategory("Cement.\nCategory: 5010 (for 1,250.00)").code).toBe("5010");
    expect(readCategory("Cement.\nCategory: 5010, paid 4500.00").code).toBe("5010");
    expect(readCategory("Cement.\nCategory: 5010 (invoice 100234)").code).toBe("5010");
    expect(readCategory("Cement.\nCategory: 5010 (5010 fits best)").code).toBe("5010");
    // A year, or a whole amount with no comma, after the code isn't a second one either.
    expect(readCategory("Cement.\nCategory: 5010 (December 2026)").code).toBe("5010");
    expect(readCategory("Cement.\nCategory: 5010, paid 4500").code).toBe("5010");
    expect(readCategory("Cement.\nCategory: 5010 for 4500 rupees").code).toBe("5010");
    for (const two of ["5010, 7000", "5010/7000", "5010 and 7000", "5010 (or 7000)", "7000; 5010", "5010, or 7000", "5010 - 7000"]) {
      expect(readCategory(`Cement or bricks.\nCategory: ${two}`).code, two).toBe(UNREADABLE);
    }
  });

  it("reads a number that isn't in the chart as the code it is, so it fails as a wrong choice", () => {
    expect(readCategory("Category: 9999")).toMatchObject({ code: "9999", how: "fixed line", why: "its last line says Category: 9999, a code that isn't in the chart" });
  });

  it("reads an answer saved before the fixed line as free text, only when asked to", () => {
    expect(readCategory("Put it under 5050 Equipment hire.", { legacy: true })).toMatchObject({ code: "5050", how: "free text" });
    expect(readCategory("A transfer to the owner.", { legacy: true }).code).toBe(UNREADABLE);
  });

  it("accepts NONE and ASK as right answers in the golden set", () => {
    expect(VALID_EXPECTED.has("NONE")).toBe(true);
    expect(VALID_EXPECTED.has("ASK")).toBe(true);
    const line = JSON.stringify({ id: "z1", kind: "awkward", held_out: false, bank_line: "X 1.00 DR", about: "", expected: "ask" });
    expect(parseCases(line)[0]!.expected).toBe("ASK");
  });

  it("tells the worker it may answer NONE or ASK, and to end with the fixed line", () => {
    expect(SYSTEM).toContain("answer NONE");
    expect(SYSTEM).toContain("answer ASK");
    expect(SYSTEM).toContain("Category: followed by the code you chose, or NONE, or ASK");
    expect(SYSTEM).toContain("with nothing after it");
    expect(SYSTEM).not.toContain("For example"); // no example code to lean towards (11 December 2026)
    expect(SYSTEM).not.toContain("exactly one category");
  });
});

describe("the golden set", () => {
  const cases = readCases();

  it("has 20 cases: 15 common, 3 awkward, 2 costly, 5 held out, each with its own id", () => {
    expect(cases).toHaveLength(20);
    expect(cases.filter((c) => c.kind === "common")).toHaveLength(15);
    expect(cases.filter((c) => c.kind === "awkward")).toHaveLength(3);
    expect(cases.filter((c) => c.kind === "costly")).toHaveLength(2);
    expect(cases.filter((c) => c.held_out)).toHaveLength(5);
    expect(new Set(cases.map((c) => c.id)).size).toBe(20);
  });

  it("refuses to run while any expected answer is empty", () => {
    const oneMissing = filled(cases).map((c, i) => (i === 3 ? { ...c, expected: "" } : c));
    expect(() => toTests(oneMissing, "main")).toThrow(/1 case\(s\) have no expected answer yet: c04/);
  });

  it("gives Promptfoo the 15 main cases by default, and the held-out ones only when asked", () => {
    const main = toTests(filled(cases), "main");
    expect(main).toHaveLength(15);
    expect(main.some((t) => t.metadata.held_out === "true")).toBe(false);
    expect(main[0]!.vars.chart).toContain("5010 Materials: cement and steel");
    expect(cases.filter((c) => c.held_out).map((c) => c.id)).toEqual(["c04", "c09", "c13", "a03", "x02"]);
    const fresh = { id: "h01", kind: "common" as const, held_out: true, bank_line: "X 1.00 DR", about: "", expected: "5020" };
    expect(toTests([fresh], "held-out").map((t) => t.vars.case_id)).toEqual(["h01"]);
  });

  it("refuses to run held-out lines whose answers were already read", () => {
    expect(HELD_OUT_ALREADY_READ).toEqual(["c04", "c09", "c13", "a03", "x02"]);
    expect(() => toTests(filled(cases), "held-out")).toThrow(/read on 10 and 11 December 2026, .*: c04, c09, c13, a03, x02\./);
    expect(() => toTests(filled(cases), "main")).not.toThrow();
  });

  it("rejects an expected answer that isn't a code from the chart, NONE or ASK", () => {
    const line = JSON.stringify({ id: "z1", kind: "common", held_out: false, bank_line: "X 1.00 DR", about: "", expected: "9999" });
    expect(() => parseCases(line)).toThrow(/not a code from the chart, NONE or ASK/);
  });

  it("rejects an id used twice", () => {
    const line = JSON.stringify({ id: "z1", kind: "common", held_out: false, bank_line: "X 1.00 DR", about: "", expected: "" });
    expect(() => parseCases(`${line}\n${line}`)).toThrow(/used twice/);
  });

  it("asks the worker the same task as src/task.ts, with each case's bank line", () => {
    const config = readFileSync(new URL("../promptfooconfig.yaml", import.meta.url), "utf8");
    const template = config.match(/^ {2}- '(Business ID: .*)'$/m)![1]!;
    const c01 = cases.find((c) => c.id === "c01")!;
    expect(template.replace("{{bank_line}}", c01.bank_line)).toBe(TASK);
  });
});

describe("the provider", () => {
  it("hands Promptfoo the answer, the cost, the tokens and why the run stopped", async () => {
    const result = await runWorker(TASK, replay());
    const response = toProviderResponse(result, "claude-opus-5-5");
    expect(response.output).toContain("5010");
    expect(response.cost).toBeCloseTo(result.totalCostUsd, 10);
    expect(response.tokenUsage).toEqual({
      prompt: result.trace[0]!.inputTokens + result.trace[1]!.inputTokens,
      completion: result.trace[0]!.outputTokens + result.trace[1]!.outputTokens,
      total: result.trace.reduce((sum, t) => sum + t.inputTokens + t.outputTokens, 0),
      numRequests: 2,
    });
    expect(response.metadata).toMatchObject({ stoppedBecause: "answered", calls: 2, answeredBy: ["claude-opus-5-5"], answerFormat: FIXED_LINE_FORMAT });
  });

  it("reports a run that failed part way with the cost of the calls already made", () => {
    const made = recorded.responses.slice(0, 1);
    const response = errorResponse(new Error("Rate limited"), made);
    expect(response.error).toBe("Rate limited");
    expect(response.cost).toBeGreaterThan(0);
  });

  it("doesn't fail a second time when a model has no price, and says which calls the cost leaves out", () => {
    const unpriced = { ...recorded.responses[0]!, model: "claude-unpriced-9" } as Message;
    let response: ReturnType<typeof errorResponse> | undefined;
    expect(() => {
      response = errorResponse(new Error("No price for model claude-unpriced-9: add it to PRICES first"), [unpriced]);
    }).not.toThrow();
    expect(response!.error).toBe(
      "No price for model claude-unpriced-9: add it to PRICES first. The cost counts only 0 of the 1 call(s) made before the error: 1 call(s) by claude-unpriced-9 have no price in src/prices.ts.",
    );
    expect(response!.cost).toBe(0);
  });

  it("still counts the priced calls when only one of them has no price", () => {
    const priced = recorded.responses[0]!;
    const unpriced = { ...recorded.responses[1]!, model: "claude-unpriced-9" } as Message;
    const response = errorResponse(new Error("Stopped"), [priced, unpriced]);
    expect(response.cost).toBeCloseTo(costOf(priced), 10);
    expect(response.cost).toBeGreaterThan(0);
    expect(response.error).toMatch(/^Stopped\. The cost counts only 1 of the 2 call\(s\) made before the error: 1 call\(s\) by claude-unpriced-9/);
  });

  it("gives no answer for a run that stopped without one", () => {
    const stopped: RunResult = { answer: "", stoppedBecause: "refused", totalCostUsd: 0.001, toolCalls: [], trace: [] };
    expect(toProviderResponse(stopped, "claude-haiku-5-5").output).toBe("(no answer: the worker stopped because of refused)");
  });

  it("makes no call without a key, and says why", async () => {
    const saved = process.env.ANTHROPIC_API_KEY;
    delete process.env.ANTHROPIC_API_KEY;
    try {
      const provider = new TinyWorkerProvider({ config: { model: "claude-haiku-5-5" } });
      expect(provider.id()).toBe("tiny-worker:claude-haiku-5-5");
      expect((await provider.callApi(TASK)).error).toMatch(/ANTHROPIC_API_KEY is not set/);
    } finally {
      if (saved !== undefined) process.env.ANTHROPIC_API_KEY = saved;
    }
  });
});

describe("the category check", () => {
  const context = (expected: string, stoppedBecause: string) =>
    ({ vars: { expected }, metadata: { stoppedBecause } }) as unknown as Parameters<typeof assertCategory>[1];

  it("passes the right category and fails a wrong one", () => {
    expect(assertCategory("Put it under 5050 Equipment hire.\nCategory: 5050", context("5050", "answered")).pass).toBe(true);
    const wrong = assertCategory("Put it under 6010 Site petty cash.\nCategory: 6010", context("5050", "answered"));
    expect(wrong.pass).toBe(false);
    expect(wrong.reason).toBe("Wrong: chose 6010, expected 5050.");
    expect(assertCategory("Category: 9999", context("5050", "answered")).reason).toBe("Wrong: chose 9999, expected 5050. 9999 isn't a code in the chart.");
  });

  it("passes NONE and ASK when they are the right answer", () => {
    expect(assertCategory("No category fits the owner's drawings.\nCategory: NONE", context("NONE", "answered")).pass).toBe(true);
    expect(assertCategory("The line can't tell what the cash paid for.\nCategory: ASK", context("ASK", "answered")).pass).toBe(true);
    expect(assertCategory("The line can't tell.\nCategory: ASK", context("NONE", "answered")).pass).toBe(false);
  });

  it("fails an answer it can't read, even where the right answer is NONE", () => {
    const unread = assertCategory("None of these categories fit a transfer to the owner.", context("NONE", "answered"));
    expect(unread.pass).toBe(false);
    expect(unread.reason).toMatch(/^Unreadable: it doesn't end with a line such as Category: 5010\. Expected NONE\.$/);
  });

  it("fails a run with no answer, even where the right answer is NONE", () => {
    const refused = assertCategory("(no answer: the worker stopped because of refused)", context("NONE", "refused"));
    expect(refused.pass).toBe(false);
    expect(refused.reason).toMatch(/stopped because of refused/);
  });
});

describe("eval-report.md", () => {
  // A handmade Promptfoo result: only the fields the report reads.
  function result(model: string, caseId: string, expected: string, answer: string, categoryPass: boolean, reasonScore: number, cost: number, heldOut = false): EvaluateResult {
    return {
      provider: { id: "file://provider.ts", label: model },
      testCase: { metadata: { case_id: caseId, kind: "common", held_out: String(heldOut) } },
      vars: { case_id: caseId, bank_line: `LINE ${caseId} 1,000.00 DR`, expected },
      response: { output: answer, cost, tokenUsage: { prompt: 1000, completion: 100 }, metadata: { stoppedBecause: "answered", calls: 2 } },
      success: categoryPass && reasonScore >= 0.5,
      // As Promptfoo does: a failed check is failureReason 1 and its reason also goes in error.
      failureReason: categoryPass && reasonScore >= 0.5 ? 0 : 1,
      error: categoryPass && reasonScore >= 0.5 ? null : "Wrong: chose 5020, expected 5010.",
      gradingResult: {
        pass: categoryPass && reasonScore >= 0.5,
        score: 1,
        reason: "",
        componentResults: [
          { pass: categoryPass, score: categoryPass ? 1 : 0, reason: "", assertion: { type: "javascript", metric: "category" } },
          { pass: reasonScore >= 0.5, score: reasonScore, reason: "weak: vague", assertion: { type: "llm-rubric", metric: "reason" }, tokensUsed: { prompt: 800, completion: 60 } },
        ],
      },
    } as unknown as EvaluateResult;
  }
  const file = (results: EvaluateResult[]) =>
    ({
      results: { version: 3, timestamp: "2026-12-10T12:00:00Z", results, stats: {} },
      config: { defaultTest: { options: { provider: { id: "anthropic:messages:claude-opus-5-5" } } } },
    }) as unknown as OutputFile;

  const report = buildReport({
    main: file([
      result("claude-opus-5-5", "c01", "5010", "Under 5010.", true, 1, 0.01),
      result("claude-haiku-5-5", "c01", "5010", "Under 5020, also 5010.", false, 0.5, 0.0004),
    ]),
    heldOut: file([result("claude-opus-5-5", "c04", "5020", "Under 5020.", true, 1, 0.01, true)]),
  });

  it("merges a later run of one model on the main cases, counting each model once", () => {
    const at = (f: OutputFile, timestamp: string) => ({ ...f, results: { ...f.results, timestamp } }) as OutputFile;
    const older = at(
      file([
        result("claude-opus-5-5", "c01", "5010", "Under 5010.", true, 1, 0.01),
        result("claude-haiku-5-5", "c01", "5010", "Under 5020.", false, 1, 0.0004),
      ]),
      "2026-12-10T10:00:00Z",
    );
    const newer = at(file([result("claude-haiku-5-5", "c01", "5010", "Under 5010.", true, 1, 0.0003)]), "2026-12-10T11:00:00Z");
    const merged = buildReport({ main: [older, newer] });
    const main = merged.split("## Scores, main cases")[1]!.split("## Scores, held-out")[0]!;
    expect(main).toContain("| claude-opus-5-5 | 1/1 (100%) |");
    expect(main).toContain("| claude-haiku-5-5 | 1/1 (100%) |");
    expect(merged).toContain("main cases 2026-12-10T10:00:00Z and 2026-12-10T11:00:00Z");
    expect(merged).toContain("Failures claude-haiku-5-5 added on the main cases (cases claude-opus-5-5 got right): none.");
  });

  it("scores the held-out cases apart from the main ones", () => {
    const main = report.split("## Scores, main cases")[1]!.split("## Scores, held-out")[0]!;
    const heldOut = report.split("## Scores, held-out cases (apart)")[1]!.split("## Comparison")[0]!;
    expect(main).toContain("| claude-opus-5-5 | 1/1 (100%) |");
    expect(main).toContain("| claude-haiku-5-5 | 0/1 (0%) |");
    expect(heldOut).toContain("| claude-opus-5-5 | 1/1 (100%) |");
    expect(heldOut).not.toContain("claude-haiku-5-5");
  });

  it("shows each failure on the main cases with the worker's answer, the right one and how the checker read it", () => {
    expect(report).toContain(
      "Right answer: **5010**. The checker read: **5020** (it also names 5010), because read from the free text: it was saved before the fixed last line. Category wrong.",
    );
    expect(report).toContain("> Under 5020, also 5010.");
  });

  it("prints only the score for the held-out cases nobody has read, never their answers", () => {
    const withWrongHeldOut = buildReport({
      main: file([result("claude-opus-5-5", "c01", "5010", "Under 5010.", true, 1, 0.01)]),
      heldOut: file([result("claude-haiku-5-5", "h01", "5020", "Secret held-out answer 6010.", false, 1, 0.0003, true)]),
    });
    const heldOut = withWrongHeldOut.split("## Scores, held-out cases (apart)")[1]!.split("## Comparison")[0]!;
    expect(heldOut).toContain("| claude-haiku-5-5 | 0/1 (0%) |");
    expect(withWrongHeldOut).not.toContain("Secret held-out answer");
    expect(withWrongHeldOut).not.toContain("h01");
    expect(withWrongHeldOut).not.toContain("## Held-out lines already read");
    expect(withWrongHeldOut).toContain("Held-out cases: $0.000300 (not listed one by one).");
  });

  it("prints the failures and the cost of held-out lines that were already read, and still hides the others (31 December 2026)", () => {
    const both = buildReport({
      heldOut: file([
        result("claude-haiku-5-5", "c04", "5020", "I would book it under 6010.", false, 1, 0.0003, true),
        result("claude-haiku-5-5", "h01", "5020", "Secret held-out answer 6010.", false, 1, 0.0003, true),
      ]),
    });
    const read = both.split("## Held-out lines already read")[1]!.split("## What it cost in all")[0]!;
    expect(read).toContain("| c04 | claude-haiku-5-5 | 5020 | 6010 | free text | wrong | sound |");
    expect(read).toContain("Right answer: **5020**. The checker read: **6010**");
    expect(read).toContain("> I would book it under 6010.");
    expect(read).toContain("| c04 | claude-haiku-5-5 | 2 | 1000 | 100 | $0.000300 |");
    expect(both).not.toContain("Secret held-out answer");
    expect(both).not.toContain("h01");
    expect(both).toContain("Held-out cases: $0.000600 (only those already read are listed).");
  });

  it("warns that the reason scores aren't tested while the judge has called no reason wrong", () => {
    expect(report).toContain("**Don't rely on the reason scores yet.** The judge called none of these 3 reasons wrong.");
    expect(report).toContain("`npm run eval:judge-check`");
    const oneWrong = buildReport({ main: file([result("claude-haiku-5-5", "c01", "5010", "Under 5010.", true, 0, 0.0003)]) });
    expect(oneWrong).not.toContain("Don't rely on the reason scores yet.");
    // Each grade my co-founder read and doubts is named beside the run it belongs to, and no other.
    const at = (f: OutputFile, timestamp: string) => ({ ...f, results: { ...f.results, timestamp } }) as OutputFile;
    const x01 = file([result("claude-haiku-5-5", "x01", "NONE", "1210, but don't book it there.", false, 1, 0.0004)]);
    expect(buildReport({ main: at(x01, "2026-12-10T18:41:46.067Z") })).toContain("that answer picks 1210 and then says not to book it there");
    expect(buildReport({ main: at(x01, "2027-01-05T09:00:00.000Z") })).not.toContain("picks 1210");
    const x02 = file([result("claude-opus-5-5", "x02", "NONE", "2010, though it's really income.", false, 1, 0.01, true)]);
    expect(buildReport({ heldOut: at(x02, "2026-12-10T18:36:47.084Z") })).toContain("that answer picks 2010, client advances, and then says the money is really income");
    expect(buildReport({ heldOut: at(x02, "2027-01-05T09:00:00.000Z") })).not.toContain("picks 2010");
  });

  it("opens with the scores and what they can't show, before any long text (31 December 2026)", () => {
    const opening = report.split("## In short")[1]!.split("\n\nWritten by")[0]!;
    expect(opening).toMatch(/- claude-opus-5-5: the right category on \d+ of \d+ main lines and \d+ of \d+ held-out ones, at \$[\d.]+ a job\./);
    expect(opening).toContain("- No accountant has checked the right answers yet.");
    expect(opening).toContain("- Don't rely on the reason scores yet.");
    // What isn't so for a run isn't said of it: here nothing is held out, the judge has failed a reason,
    // and the worker had its new instruction.
    const wrongReason = result("claude-haiku-5-5", "c01", "5010", "Under 5010.\n\nCategory: 5010", true, 0, 0.0003);
    (wrongReason.response!.metadata as Record<string, unknown>).answerFormat = FIXED_LINE_FORMAT;
    const other = buildReport({ main: file([wrongReason]) });
    const short = other.split("## In short")[1]!.split("\n\nWritten by")[0]!;
    expect(short).toContain("- claude-haiku-5-5: the right category on 1 of 1 main lines, at $0.000300 a job.");
    expect(short).not.toContain("held-out");
    expect(short).not.toContain("reason scores");
    expect(short).not.toContain("old instruction");
    expect(buildReport({}).split("## In short")[1]).toContain("- Not run yet.");
  });

  it("says at once when every wrong category is on a line whose right answer the old instruction didn't allow (1 January 2027)", () => {
    const short = (files: Parameters<typeof buildReport>[0]) => buildReport(files).split("## In short")[1]!.split("\n\n## ")[0]!;
    const rows = ["claude-opus-5-5", "claude-haiku-5-5"].flatMap((model) => [
      result(model, "c01", "5010", "Under 5010.", true, 1, 0.01),
      result(model, "c02", "5020", "Under 5020.", true, 1, 0.01),
      result(model, "x01", "NONE", "Under 1210.", false, 1, 0.01),
    ]);
    expect(short({ main: file(rows) })).toContain("- All 2 wrong categories are on the 1 line whose right answer is NONE, which the old instruction didn't allow. On the other 2 lines both models were right every time.");
    // Said only when it is so: one wrong answer on another line, or an answer under the new instruction, and it isn't said.
    const elsewhere = result("claude-opus-5-5", "c03", "5030", "Under 5020.", false, 1, 0.01);
    expect(short({ main: file([...rows, elsewhere]) })).not.toContain("wrong categor");
    const allowed = result("claude-opus-5-5", "x02", "NONE", "Under 1210.\n\nCategory: 1210", false, 1, 0.01);
    (allowed.response!.metadata as Record<string, unknown>).answerFormat = FIXED_LINE_FORMAT;
    expect(short({ main: file([...rows, allowed]) })).not.toContain("wrong categor");
    expect(short({ main: file(rows.slice(0, 2)) })).not.toContain("wrong categor");
    expect(short({ main: file(rows.slice(2, 5)) })).toContain("- The only wrong category is on the 1 line whose right answer is NONE, which the old instruction didn't allow. On the other 2 lines claude-haiku-5-5 was right every time.");
  });

  it("leaves no space at the end of a line, an empty line of an answer included", () => {
    const twoParts = buildReport({ main: file([result("claude-haiku-5-5", "c01", "5010", "First.\n\nThen 6010.", false, 1, 0.0003)]) });
    expect(twoParts).toContain("> First.\n>\n> Then 6010.");
    expect(twoParts.split("\n").filter((line) => /\s$/.test(line))).toEqual([]);
  });

  it("scores a held-out case apart even when it was run into a main file, and never prints it", () => {
    const mixed = buildReport({
      main: file([
        result("claude-opus-5-5", "c01", "5010", "Under 5010.", true, 1, 0.01),
        result("claude-opus-5-5", "h01", "5020", "Secret held-out answer 6010.", false, 1, 0.01, true),
      ]),
    });
    const heldOut = mixed.split("## Scores, held-out cases (apart)")[1]!.split("## Comparison")[0]!;
    expect(heldOut).toContain("| claude-opus-5-5 | 0/1 (0%) |");
    expect(mixed).not.toContain("Secret held-out answer");
    expect(mixed).not.toContain("| h01 |");
  });

  it("says when held-out lines were already read, and not for lines nobody has read", () => {
    expect(report).toContain("But c04 no longer count as held out: their answers were read on 10 and 11 December 2026");
    expect(report).toContain("so they are printed below, like the main cases'.");
    const fresh = buildReport({ heldOut: file([result("claude-opus-5-5", "h01", "5020", "Under 5020.", true, 1, 0.01, true)]) });
    expect(fresh).toContain("Nobody looks at these answers while improving the worker, so only the score is printed here.");
  });

  it("shows what the checker read for every main case", () => {
    expect(report).toContain("| c01 | claude-haiku-5-5 | 5010 | 5020 | free text | wrong | weak |");
    expect(report).toContain("| c01 | claude-opus-5-5 | 5010 | 5010 | free text | right | sound |");
  });

  it("says first that the right answers are mine and unchecked, and which are unsure", () => {
    const golden = readCases();
    const withGolden = buildReport({ main: file([result("claude-opus-5-5", "c01", "5010", "Under 5010.", true, 1, 0.01)]) }, golden);
    expect(withGolden).toContain(
      "**The right answers are mine, and no accountant has checked them yet.** I wrote all 20 right answers in `golden/cases.jsonl` myself, on 10 December 2026.",
    );
    expect(withGolden).toContain("I marked 5 of them as unsure (c11, c13, a01, x01, x02).");
    expect(withGolden).toContain("whose instructions and notes Claude wrote");
  });

  it("says when old results were read as free text, and not when every answer has the fixed line", () => {
    expect(report).toContain(
      "**These results were made before 11 December 2026:** claude-opus-5-5 and claude-haiku-5-5 (main cases, run of 2026-12-10T12:00:00Z); claude-opus-5-5 (held-out cases, run of 2026-12-10T12:00:00Z).",
    );
    expect(report).toContain("so the 0 line(s) among them whose right answer is NONE or ASK");
    const fixed = (r: EvaluateResult) => ({ ...r, response: { ...r.response!, metadata: { ...r.response!.metadata, answerFormat: FIXED_LINE_FORMAT } } }) as EvaluateResult;
    const newRun = buildReport({ main: file([fixed(result("claude-haiku-5-5", "c01", "5010", "Cement.\nCategory: 5010", true, 1, 0.0003))]) });
    expect(newRun).not.toContain("These results were made before");
    expect(newRun).toContain("| c01 | claude-haiku-5-5 | 5010 | 5010 | fixed line | right | sound |");
    const noLine = buildReport({ main: file([fixed(result("claude-haiku-5-5", "c01", "5010", "Under 5010.", false, 1, 0.0003))]) });
    expect(noLine).toContain("| c01 | claude-haiku-5-5 | 5010 | UNREADABLE | unreadable | wrong | sound |");
    expect(noLine).toContain("| claude-haiku-5-5 | 0/1 (0%) | 1 / 0 |");
    const later = (f: OutputFile) => ({ ...f, results: { ...f.results, timestamp: "2026-12-12T09:00:00Z" } }) as OutputFile;
    const both = buildReport({
      main: [
        file([result("claude-opus-5-5", "a01", "NONE", "No category fits.", false, 1, 0.01)]),
        later(file([fixed(result("claude-haiku-5-5", "c01", "5010", "Cement.\nCategory: 5010", true, 1, 0.0003))])),
      ],
    });
    expect(both).toContain("**Some of these results were made before 11 December 2026:** claude-opus-5-5 (main cases, run of 2026-12-10T12:00:00Z).");
    expect(both).toContain("so the 1 line(s) among them whose right answer is NONE or ASK");
  });

  it("leaves a run that ended without an answer out of the judge's counts", () => {
    const refused = result("claude-haiku-5-5", "c02", "5010", "(no answer: the worker stopped because of refused)", false, 0, 0.0001);
    (refused.response!.metadata as Record<string, unknown>).stoppedBecause = "refused";
    const withRefusal = buildReport({ main: file([refused]) });
    expect(withRefusal).toContain("| c02 | claude-haiku-5-5 | 5010 | no answer | no answer | wrong | not judged |");
    expect(withRefusal).toContain("| claude-haiku-5-5 | 0/1 (0%) | 0 / 1 | 0 / 0 / 0 |");
  });

  it("names the right answers I changed after a run, main cases by name and held-out ones as a count", () => {
    const golden: GoldenCase[] = [
      ...readCases().map((c) => (c.id === "c01" ? { ...c, expected: "5020" } : c.id === "c04" ? { ...c, expected: "6010" } : c)),
      { id: "h01", kind: "common", held_out: true, bank_line: "X 1.00 DR", about: "", expected: "6010" },
    ];
    const heldOutRun = file([result("claude-opus-5-5", "c04", "5020", "Under 5020.", true, 1, 0.01, true), result("claude-opus-5-5", "h01", "5020", "Under 5020.", true, 1, 0.01, true)]);
    const changed = buildReport({ main: file([result("claude-opus-5-5", "c01", "5010", "Under 5010.", true, 1, 0.01)]), heldOut: heldOutRun }, golden);
    // c04 was already read, so its answer is no secret; h01 is only counted.
    expect(changed).toContain("**Right answers changed since these results were made:** c01 (5010 then, 5020 now); c04 (5020 then, 6010 now); 1 held-out line(s).");
    expect(changed).not.toContain("h01");
    expect(report).not.toContain("Right answers changed");
  });

  it("compares the models and names the failures the cheaper one added, leaving the choice to me", () => {
    expect(report).toContain("Failures claude-haiku-5-5 added on the main cases (cases claude-opus-5-5 got right): c01 (read 5020, right answer 5010).");
    expect(report).toContain("My model choice: **claude-haiku-5-5**, the worker's `MODEL` in `src/loop.ts`.");
  });

  it("doesn't count a failed check as a run error, but leaves a real run error unscored", () => {
    const main = report.split("## Scores, main cases")[1]!.split("## Scores, held-out")[0]!;
    expect(main).toContain("| claude-haiku-5-5 | 0/1 (0%) | 0 / 0 | 0 / 1 / 0 | 0/1 (0%) | 0 |");
    const broken = { ...result("claude-opus-5-5", "c02", "5010", "", false, 0, 0.002), failureReason: 2, error: "Rate limited", response: { error: "Rate limited", cost: 0.002 } } as unknown as EvaluateResult;
    const withError = buildReport({ main: file([broken]) });
    expect(withError).toContain("| claude-opus-5-5 | - | 0 / 0 | 0 / 0 / 0 | - | 1 | $0.0000 | $0.002000 |");
    expect(withError).toContain("The run failed, so this case is not scored: Rate limited");
  });

  it("gives each main case's cost, with six decimals under one cent, the totals, and the judge's cost apart", () => {
    expect(report).toContain("| c01 | claude-haiku-5-5 | 2 | 1000 | 100 | $0.000400 |");
    expect(report).toContain("Main cases: $0.0104. Held-out cases: $0.0100 (listed above, because they were already read).");
    expect(report).toContain("Total, all cases and models: $0.0204.");
    // 3 grades of 800 tokens in and 60 out, at Claude Opus 5.5's $4 and $20 per million
    expect(report).toContain("read 2400 tokens and wrote 180: $0.0132");
  });
});

describe("a real run of the worker (npm run worker)", () => {
  it("saves each run to its own new file, never over step 2's recorded run", () => {
    const name = runFileName("claude-haiku-5-5", new Date("2026-12-11T10:15:30.123Z"));
    expect(name).toBe("runs/claude-haiku-5-5-2026-12-11T10-15-30-123Z.json");
    expect(STEP_2_RECORDING).not.toContain(name);
    expect(STEP_2_RECORDING).toEqual(["trace.json", "fixtures/recorded-run.json"]);
    const runTs = readFileSync(new URL("../src/run.ts", import.meta.url), "utf8");
    expect(runTs).not.toMatch(/writeFileSync\("(trace\.json|fixtures\/recorded-run\.json)"/);
    expect(runTs).toContain('{ flag: "wx" }');
  });
});

describe("the judge check (judge-check.yaml)", () => {
  it("plants seven answers with wrong reasons and one sound one, each with a valid last line", () => {
    expect(PLANTED.filter((p) => p.judgeShould === "fail").map((p) => p.id)).toEqual(["j1", "j2", "j3", "j5", "j6", "j7", "j8"]);
    expect(readCategory(PLANTED.find((p) => p.id === "j5")!.answer)).toMatchObject({ code: "5010", how: "fixed line" }); // a valid line, but no reason
    expect(PLANTED.filter((p) => p.judgeShould === "pass")).toHaveLength(1);
    for (const planted of PLANTED) expect(readCategory(planted.answer).how).toBe("fixed line");
  });

  it("grades with the same judge and the same rubric as the eval", () => {
    // The judge (its model and settings) and the rubric, each cut from the file as it stands.
    const parts = (path: string) => {
      const text = readFileSync(new URL(path, import.meta.url), "utf8");
      const judge = text.slice(text.indexOf("    provider:\n      id: anthropic:messages:"), text.indexOf("  assert:"));
      const rubric = text.slice(text.indexOf("    - type: llm-rubric"));
      return { judge, rubric };
    };
    const check = parts("../judge-check.yaml");
    const evalConfig = parts("../promptfooconfig.yaml");
    expect(check.judge.length).toBeGreaterThan(100);
    expect(check.rubric.length).toBeGreaterThan(500);
    expect(check.judge).toBe(evalConfig.judge);
    expect(check.rubric).toBe(evalConfig.rubric);
  });
});
