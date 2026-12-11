// Reads the saved results of step 6's eval (venture/toolkit/tiny-worker/results/)
// and writes src/sample/earlier-worker.ts: what the earlier worker, which was
// told to always pick one category, answered on the same twenty bank lines.
//
// The Score page shows these beside the desk. Nothing in that file is typed by
// hand: run this script again after a new eval run.
//
//   node scripts/extract-earlier-worker.ts
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const results = join(here, "../../../toolkit/tiny-worker/results");

type Saved = {
  results: {
    timestamp: string;
    results: {
      provider: { label?: string };
      vars: { case_id: string; bank_line: string; expected: string };
      response?: { output?: unknown };
      gradingResult?: { componentResults?: { reason?: string; assertion?: { type?: string } }[] };
    }[];
  };
};

type Row = { caseId: string; bankLine: string; model: string; ranAt: string; expected: string; chose: string; right: boolean; answer: string };

const rows = new Map<string, Row>();
// Later files win, so a model's newest run on a case is the one kept.
for (const file of ["main.json", "main-haiku.json", "held-out.json"]) {
  const saved = JSON.parse(readFileSync(join(results, file), "utf8")) as Saved;
  for (const r of saved.results.results) {
    const check = r.gradingResult?.componentResults?.find((c) => c?.assertion?.type === "javascript");
    const chose = /chose (\w+)/.exec(check?.reason ?? "")?.[1];
    if (!chose) continue;
    const model = r.provider.label ?? "unknown";
    rows.set(`${r.vars.case_id}|${model}`, {
      caseId: r.vars.case_id,
      bankLine: r.vars.bank_line,
      model,
      ranAt: saved.results.timestamp.slice(0, 10),
      expected: r.vars.expected,
      chose,
      right: chose === r.vars.expected,
      answer: typeof r.response?.output === "string" ? r.response.output : "",
    });
  }
}

// The instruction the worker had when these results were made (10 December 2026).
// It is copied here, word for word, from src/loop.ts as committed in b2f1e3a
// ("step-06: golden set, eval, Haiku compared"). It must not be read from today's
// src/loop.ts: on 11 December 2026 the founder changed it to allow NONE and ASK, so
// today's text is not the one these answers were written under. If the eval runs
// again under the new instruction, this script needs the new text and the new date.
const INSTRUCTION_OF_THESE_RUNS =
  "You are a bookkeeping assistant for a small business. Call lookupCategories to get the business's " +
  "categories, then suggest exactly one category for the bank line, using only a category the tool " +
  "returned, and say why in one or two short sentences.";
const instruction = INSTRUCTION_OF_THESE_RUNS;

const all = [...rows.values()].sort((a, b) => a.caseId.localeCompare(b.caseId) || a.model.localeCompare(b.model));
const models = [...new Set(all.map((r) => r.model))].sort();
const summary = models.map((model) => {
  const mine = all.filter((r) => r.model === model);
  const hard = mine.filter((r) => r.expected === "NONE" || r.expected === "ASK");
  return {
    model,
    lines: mine.length,
    right: mine.filter((r) => r.right).length,
    // The lines where the right answer is "none of the categories fits".
    hardLines: hard.length,
    pickedOnHardLines: hard.filter((r) => r.chose !== "NONE" && r.chose !== "ASK").length,
  };
});
// Only the hard lines keep the worker's full answer: they are the ones the page shows.
const hardRows = all.filter((r) => r.expected === "NONE" || r.expected === "ASK");

const text = `// WRITTEN BY scripts/extract-earlier-worker.ts FROM THE SAVED EVAL RESULTS OF STEP 6.
// Do not edit by hand. Run the script again after a new eval run.
//
// What the earlier worker answered on the same twenty made-up bank lines. It saw
// only the bank line, and its instructions told it to suggest exactly one
// category. "chose" is read from the answer by code (the first category named).

export const EARLIER_WORKER = ${JSON.stringify({ instruction, summary, hardLines: hardRows }, null, 2)} as const;
`;
writeFileSync(join(here, "../src/sample/earlier-worker.ts"), text);
console.log(`Wrote ${hardRows.length} answers on the hard lines, for ${models.join(" and ")}.`);
for (const s of summary) console.log(`${s.model}: ${s.right} of ${s.lines} right; picked a category on ${s.pickedOnHardLines} of ${s.hardLines} hard lines.`);
