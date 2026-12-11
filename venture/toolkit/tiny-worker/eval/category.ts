// Reads which category the worker chose from its answer, so code (not a model)
// can check it. The worker answers in plain words, for example:
//   "I'd put this under **5010 – Materials: cement and steel**. ... that part belongs in 5020."
// The rule: the worker's choice is the first category its answer names, by code
// or by exact name. Saying that no category fits ("none of the existing ones fit")
// counts as naming NONE, so an answer that says so before any code is NONE, even
// when it names codes later to explain why they don't fit. An answer that names no
// category at all is NONE too. The report shows the whole answer next to the
// choice read from it, so a wrong reading is easy to spot.
import { CHARTS, type Category } from "../src/tool.ts";

// The one made-up business every golden case belongs to.
export const BUSINESS_ID = "demo-builder";
export const CHART: Category[] = CHARTS[BUSINESS_ID]!;

// The answers a golden case may expect: a code from the chart, or NONE.
export const VALID_EXPECTED = new Set([...CHART.map((c) => c.code), "NONE"]);

export type Choice = {
  code: string; // the chosen category's code, or "NONE"
  alsoNamed: string[]; // other categories the answer names after it, for the report
};

// Ways an answer says that no category fits. Each stays inside one sentence.
const NO_CATEGORY_FITS = [
  /\bnone of\b[^.\n]{0,40}?\b(fit|fits|apply|applies|suit|suits|match|matches|cover|covers)\b/i,
  /\bno (existing |suitable |matching )?categor(y|ies)\b[^.\n]{0,20}?\b(fit|fits|applies|suits|matches)\b/i,
  /\b(doesn't|does not|don't|do not) fit (in )?any\b/i,
  /\bcategory:\s*\**\s*none\b/i,
];

export function chosenCategory(answer: string, chart: Category[] = CHART): Choice {
  const hits: { at: number; code: string }[] = [];
  const lower = answer.toLowerCase();
  for (const pattern of NO_CATEGORY_FITS) {
    const match = pattern.exec(answer);
    if (match) hits.push({ at: match.index, code: "NONE" });
  }
  for (const category of chart) {
    // The code as a whole number: "5010," and "5010." match, but 15010 and 5010.00 don't.
    for (const match of answer.matchAll(new RegExp(`(?<!\\d[.,]?)${category.code}(?![.,]?\\d)`, "g"))) {
      hits.push({ at: match.index, code: category.code });
    }
    const at = lower.indexOf(category.name.toLowerCase());
    if (at >= 0) hits.push({ at, code: category.code });
  }
  if (hits.length === 0) return { code: "NONE", alsoNamed: [] };
  hits.sort((a, b) => a.at - b.at);
  const code = hits[0]!.code;
  const alsoNamed = [...new Set(hits.map((h) => h.code))].filter((c) => c !== code && c !== "NONE");
  return { code, alsoNamed };
}

// The chart as plain lines, for the judge: it judges whether the reason fits the
// category picked, so it needs to know what each category covers.
export function chartAsText(chart: Category[] = CHART): string {
  return chart.map((c) => `${c.code} ${c.name}: ${c.use}`).join("\n");
}
