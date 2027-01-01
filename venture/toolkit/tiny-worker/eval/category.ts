// Reads which category the worker chose from its answer, so code (not a model)
// can check it.
//
// Since 11 December 2026 the worker ends every answer with one fixed line:
//   Category: 5010      (a code from the chart)
//   Category: NONE      (no category in the chart fits this kind of payment)
//   Category: ASK       (the bank line alone can't tell; only the owner can say)
// My choice that day: the worker may answer NONE or ASK besides a code (decision
// log, 2026-12-11). The checker reads only that last line. An answer without it,
// or with a value that is not a code, NONE or ASK, can't be read, and it fails.
//
// Answers saved before that day have no fixed line: the worker then wrote free
// text. For those answers only ("legacy"), the checker reads the free text as it
// did then: the first category the answer names, by code or by exact name, where
// saying that no category fits counts as NONE. An old answer that names no
// category at all now fails as unreadable, instead of counting as NONE.
import { CHARTS, type Category } from "../src/tool.ts";

// The one made-up business every golden case belongs to.
export const BUSINESS_ID = "demo-builder";
export const CHART: Category[] = CHARTS[BUSINESS_ID]!;

export const NO_FIT = "NONE"; // no category in the chart fits
export const ASK_OWNER = "ASK"; // the bank line can't tell: ask the owner
export const UNREADABLE = "UNREADABLE"; // the checker can't read the answer: it fails

// The answers a golden case may expect: a code from the chart, NONE or ASK.
export const VALID_EXPECTED = new Set([...CHART.map((c) => c.code), NO_FIT, ASK_OWNER]);

// Marks a result whose answer was written under the fixed-line instruction
// (provider.ts puts it in the result's metadata).
export const FIXED_LINE_FORMAT = "fixed last line";

export type Choice = {
  code: string; // the chosen category's code, NONE, ASK, or UNREADABLE
  alsoNamed: string[]; // other categories the answer names, for the report
};

export type Reading = Choice & {
  how: "fixed line" | "free text" | "unreadable";
  why: string; // in plain words, for the report and the check's reason
};

// Ways an answer says that no category fits. Each stays inside one sentence.
const NO_CATEGORY_FITS = [
  /\bnone of\b[^.\n]{0,40}?\b(fit|fits|apply|applies|suit|suits|match|matches|cover|covers)\b/i,
  /\bno (existing |suitable |matching )?categor(y|ies)\b[^.\n]{0,20}?\b(fit|fits|applies|suits|matches)\b/i,
  /\b(doesn't|does not|don't|do not) fit (in )?any\b/i,
  /\bcategory:\s*\**\s*none\b/i,
];

// Every category an answer names, in the order it names them, with NONE where it
// says no category fits. Used for the old free-text answers, and to list the
// other codes an answer mentions.
function named(answer: string, chart: Category[]): { at: number; code: string }[] {
  const hits: { at: number; code: string }[] = [];
  const lower = answer.toLowerCase();
  for (const pattern of NO_CATEGORY_FITS) {
    const match = pattern.exec(answer);
    if (match) hits.push({ at: match.index, code: NO_FIT });
  }
  for (const category of chart) {
    // The code as a whole number: "5010," and "5010." match, but 15010 and 5010.00 don't.
    for (const match of answer.matchAll(new RegExp(`(?<!\\d[.,]?)${category.code}(?![.,]?\\d)`, "g"))) {
      hits.push({ at: match.index, code: category.code });
    }
    const at = lower.indexOf(category.name.toLowerCase());
    if (at >= 0) hits.push({ at, code: category.code });
  }
  return hits.sort((a, b) => a.at - b.at);
}

/**
 * The old reading of free text: the first category the answer names. Kept for
 * the answers saved before 11 December 2026, and for the tests that pin it.
 * An answer that names nothing is UNREADABLE (it used to count as NONE).
 */
export function chosenCategory(answer: string, chart: Category[] = CHART): Choice {
  const hits = named(answer, chart);
  if (hits.length === 0) return { code: UNREADABLE, alsoNamed: [] };
  const code = hits[0]!.code;
  const alsoNamed = [...new Set(hits.map((h) => h.code))].filter((c) => c !== code && c !== NO_FIT);
  return { code, alsoNamed };
}

// The fixed last line starts with "Category:". Bold or code marks around it, and a
// list or quote mark in front of it, are fine. It must name exactly one answer: a
// code from the chart, the exact name of one, NONE or ASK. So "Category: 5010",
// "Category: 5010 – Materials: cement and steel" and "Category: Materials: cement
// and steel (5010)" all read as 5010, while "Category: 5010 or 5020" names two
// answers and can't be read (changed on 11 December 2026, before any run under the
// fixed line: until then only "Category: <code>" and a full stop were accepted).
const FIXED_LINE = /^(?:[-•>]\s*)*category\s*:\s*(.*)$/i;

/** The lines that aren't empty, without the marks Markdown puts around words. */
function cleanLines(answer: string): string[] {
  return answer
    .split("\n")
    .map((line) => line.replace(/[*_`]/g, "").trim())
    .filter((line) => line !== "");
}

/**
 * Every answer the text after "Category:" names. NONE and ASK count in capitals,
 * or as the whole value in any case, so "none of the others fit" after a code
 * doesn't count as NONE.
 */
function answersNamed(rest: string, chart: Category[]): string[] {
  const found = new Set<string>();
  const bare = rest.replace(/[.\s]+$/, "").trim();
  if (/^none$/i.test(bare) || /\bNONE\b/.test(rest)) found.add(NO_FIT);
  if (/^ask$/i.test(bare) || /\bASK\b/.test(rest)) found.add(ASK_OWNER);
  const lower = rest.toLowerCase();
  for (const category of chart) {
    if (new RegExp(`(?<!\\d[.,]?)${category.code}(?![.,]?\\d)`).test(rest)) found.add(category.code);
    if (lower.includes(category.name.toLowerCase())) found.add(category.code);
  }
  return [...found];
}

// Where a second answer would stand: at the start, or after "or", "and" ("or maybe" too), a comma, a slash or a dash.
const ANOTHER_CODE = /(?:^|\b(?:or|and)\b(?:\s+(?:maybe|perhaps|possibly|probably|likely|even|also|else|rather))*|[,;/–-])\s*(\d{4})(?![.,]?\d)/gi;
const A_DATE = /\b(?:\d{1,2}[/.-]\d{1,2}[/.-]\d{4}|\d{4}[/.-]\d{1,2}[/.-]\d{1,2})\b/g;

/** Other four-digit codes on the line, which the chart doesn't have. A date, an amount or a longer number isn't one. */
function codesOutsideChart(rest: string, chart: Category[]): string[] {
  const known = new Set(chart.map((c) => c.code));
  return [...new Set([...rest.replace(A_DATE, "a day").matchAll(ANOTHER_CODE)].map((m) => m[1]!))].filter((code) => !known.has(code));
}

/**
 * What the checker reads from one answer. With `legacy`, an answer that has no
 * fixed last line is read as free text, the way answers saved before
 * 11 December 2026 were read. Without it, such an answer is unreadable.
 */
export function readCategory(answer: string, opts: { legacy?: boolean; chart?: Category[] } = {}): Reading {
  const chart = opts.chart ?? CHART;
  const lines = cleanLines(answer);
  const match = FIXED_LINE.exec(lines.at(-1) ?? "");
  if (match) {
    const rest = match[1]!;
    const values = answersNamed(rest, chart);
    const others = (value: string) => [...new Set(named(answer, chart).map((h) => h.code))].filter((c) => c !== value && c !== NO_FIT);
    // "5010 or 7000" names two answers too, though the chart has no 7000 (since 31 December 2026:
    // until then it was read as 5010, and could count as right).
    const all = [...values, ...codesOutsideChart(rest, chart)];
    if (all.length > 1) {
      return { code: UNREADABLE, alsoNamed: others(""), how: "unreadable", why: `its last line names more than one answer (${all.join(", ")})` };
    }
    if (values.length === 1) {
      const value = values[0]!;
      return { code: value, alsoNamed: others(value), how: "fixed line", why: `its last line says Category: ${value}` };
    }
    // A number that isn't in the chart is read as the code it is, and fails as a
    // wrong category: the format was right, the choice wasn't. Two numbers with only a comma
    // or a full stop between them ("5010,5020") aren't one code, so they can't be read
    // (since 31 December 2026: until then the first one was read, and could count as right).
    const number = /^\s*(\d+)\b(?![.,]?\d)/.exec(rest);
    if (number) {
      const code = number[1]!;
      return { code, alsoNamed: others(code), how: "fixed line", why: `its last line says Category: ${code}, a code that isn't in the chart` };
    }
    return { code: UNREADABLE, alsoNamed: others(""), how: "unreadable", why: `its last line says "${rest.trim()}", which names no code, NONE or ASK` };
  }
  if (opts.legacy) {
    const choice = chosenCategory(answer, chart);
    if (choice.code === UNREADABLE) return { ...choice, how: "unreadable", why: "it names no category (an answer saved before the fixed last line)" };
    return { ...choice, how: "free text", why: "read from the free text: it was saved before the fixed last line" };
  }
  if (lines.slice(0, -1).some((line) => FIXED_LINE.test(line))) {
    return { code: UNREADABLE, alsoNamed: [], how: "unreadable", why: "it wrote more after its Category: line, so its last line isn't that line" };
  }
  return { code: UNREADABLE, alsoNamed: [], how: "unreadable", why: "it doesn't end with a line such as Category: 5010" };
}

// The chart as plain lines, for the judge: it judges whether the reason fits the
// category picked, so it needs to know what each category covers.
export function chartAsText(chart: Category[] = CHART): string {
  return chart.map((c) => `${c.code} ${c.name}: ${c.use}`).join("\n");
}
