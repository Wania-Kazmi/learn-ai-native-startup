// Tests for step 6's eval code. No key, no network, no cost: they replay the
// recorded run from step 2 and use handmade Promptfoo results.
import { readFileSync } from "node:fs";
import type { EvaluateResult, OutputFile } from "promptfoo";
import { describe, expect, it } from "vitest";
import TinyWorkerProvider, { toProviderResponse } from "../provider.ts";
import assertCategory from "../eval/assert-category.ts";
import { parseCases, readCases, toTests, type GoldenCase } from "../eval/cases.ts";
import { chosenCategory } from "../eval/category.ts";
import { buildReport } from "../eval/report.ts";
import { runWorker, type CallModel, type Message, type RunResult } from "../src/loop.ts";
import { TASK } from "../src/task.ts";

const recorded = JSON.parse(readFileSync(new URL("../fixtures/recorded-run.json", import.meta.url), "utf8")) as { responses: Message[] };

function replay(): CallModel {
  let i = 0;
  return async () => recorded.responses[i++]!;
}

// The golden set with every expected answer filled in by the test (made-up
// answers, only to exercise the code: the real ones are my expert's and mine).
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

  it("counts an answer that names no category as NONE", () => {
    expect(chosenCategory("None of these categories fit a transfer to the owner.")).toEqual({ code: "NONE", alsoNamed: [] });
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
    expect(chosenCategory("Paid 5010.00 and 5,010.00 on invoice 15010.").code).toBe("NONE");
    expect(chosenCategory("Under 5020, not 5010.")).toEqual({ code: "5020", alsoNamed: ["5010"] });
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

  it("gives Promptfoo the 15 main cases by default and the 5 held-out ones only when asked", () => {
    const main = toTests(filled(cases), "main");
    const heldOut = toTests(filled(cases), "held-out");
    expect(main).toHaveLength(15);
    expect(heldOut.map((t) => t.vars.case_id)).toEqual(["c04", "c09", "c13", "a03", "x02"]);
    expect(main.some((t) => t.metadata.held_out === "true")).toBe(false);
    expect(main[0]!.vars.chart).toContain("5010 Materials: cement and steel");
  });

  it("rejects an expected answer that isn't a code from the chart or NONE", () => {
    const line = JSON.stringify({ id: "z1", kind: "common", held_out: false, bank_line: "X 1.00 DR", about: "", expected: "9999" });
    expect(() => parseCases(line)).toThrow(/not a code from the chart or NONE/);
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
    expect(response.metadata).toMatchObject({ stoppedBecause: "answered", calls: 2, answeredBy: ["claude-opus-5-5"] });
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
    expect(assertCategory("Put it under 5050 Equipment hire.", context("5050", "answered")).pass).toBe(true);
    const wrong = assertCategory("Put it under 6010 Site petty cash.", context("5050", "answered"));
    expect(wrong.pass).toBe(false);
    expect(wrong.reason).toBe("Wrong: chose 6010, expected 5050.");
  });

  it("fails a run with no answer, even where the right answer is NONE", () => {
    const refused = assertCategory("(no answer: the worker stopped because of refused)", context("NONE", "refused"));
    expect(refused.pass).toBe(false);
    expect(refused.reason).toMatch(/stopped because of refused/);
  });
});

describe("eval-report.md", () => {
  // A handmade Promptfoo result: only the fields the report reads.
  function result(model: string, caseId: string, expected: string, answer: string, categoryPass: boolean, reasonScore: number, cost: number): EvaluateResult {
    return {
      provider: { id: "file://provider.ts", label: model },
      testCase: { metadata: { case_id: caseId, kind: "common", held_out: "false" } },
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
    heldOut: file([result("claude-opus-5-5", "c04", "5020", "Under 5020.", true, 1, 0.01)]),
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
    expect(merged).toContain("Failures claude-haiku-5-5 added (cases claude-opus-5-5 got right): none.");
  });

  it("scores the held-out cases apart from the main ones", () => {
    const main = report.split("## Scores, main cases")[1]!.split("## Scores, held-out")[0]!;
    const heldOut = report.split("## Scores, held-out cases (apart)")[1]!.split("## Comparison")[0]!;
    expect(main).toContain("| claude-opus-5-5 | 1/1 (100%) |");
    expect(main).toContain("| claude-haiku-5-5 | 0/1 (0%) |");
    expect(heldOut).toContain("| claude-opus-5-5 | 1/1 (100%) |");
    expect(heldOut).not.toContain("claude-haiku-5-5");
  });

  it("shows each failure with the worker's answer and the right one", () => {
    expect(report).toContain("Right answer: **5010**. The worker chose: **5020** (it also names 5010). Category wrong.");
    expect(report).toContain("> Under 5020, also 5010.");
  });

  it("compares the models and names the failures the cheaper one added, leaving the choice to me", () => {
    expect(report).toContain("Failures claude-haiku-5-5 added (cases claude-opus-5-5 got right): c01 (main, chose 5020, right answer 5010).");
    expect(report).toContain("*(mine to decide");
  });

  it("doesn't count a failed check as a run error, but leaves a real run error unscored", () => {
    const main = report.split("## Scores, main cases")[1]!.split("## Scores, held-out")[0]!;
    expect(main).toContain("| claude-haiku-5-5 | 0/1 (0%) | 0 / 1 / 0 | 0/1 (0%) | 0 |");
    const broken = { ...result("claude-opus-5-5", "c02", "5010", "", false, 0, 0.002), failureReason: 2, error: "Rate limited", response: { error: "Rate limited", cost: 0.002 } } as unknown as EvaluateResult;
    const withError = buildReport({ main: file([broken]) });
    expect(withError).toContain("| claude-opus-5-5 | - | 0 / 0 / 0 | - | 1 | $0.0000 | $0.0020 |");
    expect(withError).toContain("The run failed, so this case is not scored: Rate limited");
  });

  it("gives each case's cost, the total, and the judge's cost apart", () => {
    expect(report).toContain("| c01 | main | claude-haiku-5-5 | wrong | weak | 2 | 1000 | 100 | $0.0004 |");
    expect(report).toContain("Total, all cases and models: $0.0204.");
    // 3 grades of 800 tokens in and 60 out, at Claude Opus 5.5's $4 and $20 per million
    expect(report).toContain("read 2400 tokens and wrote 180: $0.0132");
  });
});
