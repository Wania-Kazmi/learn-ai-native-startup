// Turns golden/cases.jsonl into Promptfoo test cases. The cases stay in my own
// plain file, so another eval framework could read them unchanged.
//
// Which cases run:
//   npm run eval           the 15 cases that aren't held out
//   npm run eval:held-out  only the 5 held-out cases (CASES=held-out)
// A bare "npx promptfoo eval" runs the 15, never the held-out ones.
//
// It refuses to run while any case has no expected answer: my expert and I write
// every right answer before anyone sees what the worker says.
import { readFileSync } from "node:fs";
import { chartAsText, VALID_EXPECTED } from "./category.ts";

export type GoldenCase = {
  id: string;
  kind: "common" | "awkward" | "costly";
  held_out: boolean;
  bank_line: string;
  about: string; // the made-up story, for whoever writes the answer; the worker never sees it
  expected: string; // a chart code or NONE, written by my expert and me
  unsure?: boolean; // true when I wasn't sure of my answer: my accountant checks these first
};

export type CaseSet = "main" | "held-out";

const KINDS = new Set(["common", "awkward", "costly"]);

// Reads and checks every line. A broken line stops the eval with its line number,
// instead of quietly measuring the wrong thing.
export function parseCases(text: string): GoldenCase[] {
  const cases: GoldenCase[] = [];
  const ids = new Set<string>();
  text.split("\n").forEach((line, i) => {
    if (line.trim() === "") return;
    const where = `golden/cases.jsonl line ${i + 1}`;
    let c: GoldenCase;
    try {
      c = JSON.parse(line) as GoldenCase;
    } catch {
      throw new Error(`${where} is not valid JSON`);
    }
    if (typeof c.id !== "string" || c.id === "") throw new Error(`${where} has no id`);
    if (ids.has(c.id)) throw new Error(`${where}: id ${c.id} is used twice`);
    ids.add(c.id);
    if (!KINDS.has(c.kind)) throw new Error(`${where}: kind must be common, awkward or costly`);
    if (typeof c.held_out !== "boolean") throw new Error(`${where}: held_out must be true or false`);
    if (typeof c.bank_line !== "string" || c.bank_line.trim() === "") throw new Error(`${where} has no bank_line`);
    if (typeof c.expected !== "string") throw new Error(`${where}: expected must be text`);
    if (c.unsure !== undefined && typeof c.unsure !== "boolean") throw new Error(`${where}: unsure must be true or false`);
    c.expected = c.expected.trim().toUpperCase();
    if (c.expected !== "" && !VALID_EXPECTED.has(c.expected)) {
      throw new Error(`${where}: expected "${c.expected}" is not a code from the chart or NONE (see golden/README.md)`);
    }
    cases.push(c);
  });
  return cases;
}

export function readCases(): GoldenCase[] {
  // Promptfoo runs from the tiny-worker folder (npm run eval), so the path starts there.
  return parseCases(readFileSync("golden/cases.jsonl", "utf8"));
}

// What Promptfoo needs for one case: the values for the prompt and the checks,
// a name, and labels it can filter and group by.
export type PromptfooTest = {
  description: string;
  vars: { case_id: string; bank_line: string; expected: string; chart: string };
  metadata: { case_id: string; kind: string; held_out: string };
};

export function toTests(cases: GoldenCase[], set: CaseSet): PromptfooTest[] {
  const missing = cases.filter((c) => c.expected === "").map((c) => c.id);
  if (missing.length > 0) {
    throw new Error(
      `${missing.length} case(s) have no expected answer yet: ${missing.join(", ")}. ` +
        "My expert and I fill in every answer in golden/cases.jsonl before the eval runs.",
    );
  }
  const chart = chartAsText();
  return cases
    .filter((c) => c.held_out === (set === "held-out"))
    .map((c) => ({
      description: `${c.id} (${c.kind}): ${c.bank_line}`,
      vars: { case_id: c.id, bank_line: c.bank_line, expected: c.expected, chart },
      metadata: { case_id: c.id, kind: c.kind, held_out: String(c.held_out) },
    }));
}

export function caseSetFromEnv(): CaseSet {
  return process.env.CASES === "held-out" ? "held-out" : "main";
}

// Promptfoo calls this to get the test cases (tests: file://eval/cases.ts in promptfooconfig.yaml).
export default async function loadTests(): Promise<PromptfooTest[]> {
  return toTests(readCases(), caseSetFromEnv());
}
