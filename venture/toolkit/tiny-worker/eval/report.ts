// Turns Promptfoo's results into eval-report.md: the score, every failure with
// the worker's answer and the right one, and what each case cost. The held-out
// cases are scored apart. eval/write-report.ts reads the result files and calls this.
import type { EvaluateResult, GradingResult, OutputFile } from "promptfoo";
import { priceOf, PRICES, PRICES_READ_ON } from "../src/prices.ts";
import { chosenCategory } from "./category.ts";

export type CaseSetName = "main" | "held-out";

export type Row = {
  set: CaseSetName;
  model: string;
  caseId: string;
  kind: string;
  bankLine: string;
  expected: string;
  answer: string;
  error: string | null; // the run failed (for example, the API was unreachable): not scored
  chosen: string;
  alsoNamed: string[];
  categoryRight: boolean;
  reasonGrade: "sound" | "weak" | "wrong" | "not judged";
  judgeSaid: string;
  bothPassed: boolean;
  calls: number;
  tokensIn: number;
  tokensOut: number;
  costUsd: number;
  judgeTokensIn: number;
  judgeTokensOut: number;
};

function component(result: EvaluateResult, test: (c: GradingResult) => boolean): GradingResult | undefined {
  return result.gradingResult?.componentResults?.find((c) => c && test(c)) ?? undefined;
}

function gradeOf(score: number | undefined, judgeFailed: boolean): Row["reasonGrade"] {
  if (score === undefined || judgeFailed) return "not judged";
  if (score >= 0.99) return "sound";
  if (score >= 0.5) return "weak";
  return "wrong";
}

export function toRow(result: EvaluateResult, set: CaseSetName): Row {
  const answer = typeof result.response?.output === "string" ? result.response.output : "";
  const meta = result.response?.metadata ?? {};
  const vars = result.vars as Record<string, unknown>;
  const expected = String(vars.expected ?? "");
  // Promptfoo also writes a failed check's reason into result.error, so only
  // failureReason 2 (ERROR) means the run itself failed and can't be scored.
  const error = result.failureReason === 2 ? result.response?.error || result.error || "the run failed" : null;
  const category = component(result, (c) => c.assertion?.metric === "category");
  const rubric = component(result, (c) => c.assertion?.type === "llm-rubric");
  const { code, alsoNamed } = chosenCategory(answer);
  const answered = meta.stoppedBecause === "answered";
  return {
    set,
    model: result.provider.label ?? result.provider.id ?? "unknown",
    caseId: String(result.testCase.metadata?.case_id ?? vars.case_id ?? "?"),
    kind: String(result.testCase.metadata?.kind ?? "?"),
    bankLine: String(vars.bank_line ?? ""),
    expected,
    answer,
    error,
    chosen: answered ? code : "no answer",
    alsoNamed: answered ? alsoNamed : [],
    // What the category check decided. If it didn't run, work it out the same way.
    categoryRight: !error && (category ? category.pass : answered && code === expected),
    reasonGrade: error ? "not judged" : gradeOf(rubric?.score, Boolean(rubric?.metadata?.graderError)),
    judgeSaid: rubric?.reason ?? "",
    bothPassed: !error && result.success,
    calls: Number(meta.calls ?? 0),
    tokensIn: result.response?.tokenUsage?.prompt ?? 0,
    tokensOut: result.response?.tokenUsage?.completion ?? 0,
    costUsd: result.response?.cost ?? 0,
    judgeTokensIn: rubric?.tokensUsed?.prompt ?? 0,
    judgeTokensOut: rubric?.tokensUsed?.completion ?? 0,
  };
}

const usd = (n: number) => `$${n.toFixed(4)}`;
const pct = (part: number, whole: number) => (whole === 0 ? "-" : `${part}/${whole} (${Math.round((100 * part) / whole)}%)`);

type Summary = {
  model: string;
  cases: number;
  errors: number;
  categoryRight: number;
  sound: number;
  weak: number;
  wrong: number;
  bothPassed: number;
  totalCost: number;
  costPerJob: number;
};

export function summarize(rows: Row[]): Summary[] {
  const models = [...new Set(rows.map((r) => r.model))];
  return models.map((model) => {
    const mine = rows.filter((r) => r.model === model);
    const scored = mine.filter((r) => !r.error);
    const totalCost = mine.reduce((sum, r) => sum + r.costUsd, 0);
    return {
      model,
      cases: scored.length,
      errors: mine.length - scored.length,
      categoryRight: scored.filter((r) => r.categoryRight).length,
      sound: scored.filter((r) => r.reasonGrade === "sound").length,
      weak: scored.filter((r) => r.reasonGrade === "weak").length,
      wrong: scored.filter((r) => r.reasonGrade === "wrong").length,
      bothPassed: scored.filter((r) => r.bothPassed).length,
      totalCost,
      costPerJob: scored.length === 0 ? 0 : scored.reduce((sum, r) => sum + r.costUsd, 0) / scored.length,
    };
  });
}

function scoreTable(rows: Row[]): string[] {
  const lines = [
    "| Model | Category right | Reason: sound / weak / wrong | Both checks passed | Errors (not scored) | Cost per job | Total cost |",
    "| --- | --- | --- | --- | --- | --- | --- |",
  ];
  for (const s of summarize(rows)) {
    lines.push(
      `| ${s.model} | ${pct(s.categoryRight, s.cases)} | ${s.sound} / ${s.weak} / ${s.wrong} | ${pct(s.bothPassed, s.cases)} | ${s.errors} | ${usd(s.costPerJob)} | ${usd(s.totalCost)} |`,
    );
  }
  return lines;
}

function quote(text: string): string {
  return text.trim() === "" ? "> (empty)" : text.trim().split("\n").map((line) => `> ${line}`).join("\n");
}

function failures(rows: Row[]): string[] {
  const failed = rows.filter((r) => r.error || !r.bothPassed);
  if (failed.length === 0) return ["No failures."];
  const out: string[] = [];
  for (const r of failed) {
    out.push(`#### ${r.caseId} (${r.kind}, ${r.model}): \`${r.bankLine}\``, "");
    if (r.error) {
      out.push(`- The run failed, so this case is not scored: ${r.error}`, "");
      continue;
    }
    const also = r.alsoNamed.length > 0 ? ` (it also names ${r.alsoNamed.join(", ")})` : "";
    out.push(`- Right answer: **${r.expected}**. The worker chose: **${r.chosen}**${also}. Category ${r.categoryRight ? "right" : "wrong"}.`);
    out.push(`- Reason: **${r.reasonGrade}**. The judge said: ${r.judgeSaid.replace(/\s+/g, " ").trim() || "(nothing)"}`);
    out.push("- The worker's answer:", "", quote(r.answer), "");
  }
  return out;
}

function costTable(rows: Row[]): string[] {
  const lines = ["| Case | Set | Model | Category | Reason | Calls | Tokens in | Tokens out | Cost |", "| --- | --- | --- | --- | --- | --- | --- | --- | --- |"];
  for (const r of rows) {
    const category = r.error ? "error" : r.categoryRight ? "right" : "wrong";
    lines.push(`| ${r.caseId} | ${r.set} | ${r.model} | ${category} | ${r.reasonGrade} | ${r.calls} | ${r.tokensIn} | ${r.tokensOut} | ${usd(r.costUsd)} |`);
  }
  return lines;
}

function comparison(rows: Row[]): string[] {
  // The dearest model comes first, so each cheaper one is compared against it:
  // "failures the cheaper model added".
  const price = (m: string) => PRICES[m]?.input ?? 0;
  const models = [...new Set(rows.map((r) => r.model))].sort((a, b) => price(b) - price(a));
  if (models.length < 2) return [];
  const [first, ...others] = models as [string, ...string[]];
  const out = ["## Comparison", ""];
  const header = ["| | " + models.join(" | ") + " |", "| --- |" + " --- |".repeat(models.length)];
  const line = (label: string, value: (model: string) => string) => `| ${label} | ${models.map(value).join(" | ")} |`;
  const by = (set: CaseSetName) => summarize(rows.filter((r) => r.set === set));
  const get = (set: CaseSetName, model: string) => by(set).find((s) => s.model === model);
  out.push(
    ...header,
    line("Category right, main cases", (m) => (get("main", m) ? pct(get("main", m)!.categoryRight, get("main", m)!.cases) : "not run")),
    line("Category right, held-out cases", (m) => (get("held-out", m) ? pct(get("held-out", m)!.categoryRight, get("held-out", m)!.cases) : "not run")),
    line("Reasons judged wrong, all cases", (m) => String(summarize(rows).find((s) => s.model === m)!.wrong)),
    line("Cost per job, all cases", (m) => usd(summarize(rows).find((s) => s.model === m)!.costPerJob)),
    line("Input / output price per million tokens", (m) => (PRICES[m] ? `$${PRICES[m]!.input} / $${PRICES[m]!.output}` : "see src/prices.ts")),
    "",
  );
  for (const other of others) {
    const added = rows.filter((r) => {
      if (r.model !== other || r.error || r.categoryRight) return false;
      const ref = rows.find((x) => x.model === first && x.caseId === r.caseId && !x.error);
      return ref?.categoryRight === true;
    });
    out.push(`Failures ${other} added (cases ${first} got right): ${added.length === 0 ? "none." : added.map((r) => `${r.caseId} (${r.set}, chose ${r.chosen}, right answer ${r.expected})`).join("; ") + "."}`, "");
  }
  out.push("Which model to use, and why: *(mine to decide, recorded in venture/docs/decision-log.md)*", "");
  return out;
}

function judgeCost(rows: Row[], judgeModel: string | undefined): string {
  const tokensIn = rows.reduce((sum, r) => sum + r.judgeTokensIn, 0);
  const tokensOut = rows.reduce((sum, r) => sum + r.judgeTokensOut, 0);
  if (tokensIn + tokensOut === 0) return "The judge's cost was not reported.";
  let cost = "not priced (add its model to src/prices.ts)";
  try {
    if (judgeModel) cost = usd(priceOf(judgeModel, tokensIn, tokensOut));
  } catch {
    // keep "not priced"
  }
  return `The judge (${judgeModel ?? "unknown model"}) read ${tokensIn} tokens and wrote ${tokensOut}: ${cost}. This is what the eval costs, not a customer's job. Grades Promptfoo reused from its cache are counted too.`;
}

export function judgeModelOf(file: OutputFile | undefined): string | undefined {
  const provider = (file?.config?.defaultTest as { options?: { provider?: unknown } } | undefined)?.options?.provider;
  const id = typeof provider === "string" ? provider : (provider as { id?: string } | undefined)?.id;
  return id?.replace(/^anthropic:messages:/, "");
}

type Files = OutputFile | OutputFile[] | undefined;

// One case set can come from several runs, for example one model run alone later
// (npm run eval:main-haiku). Each model's rows come from the newest run that has
// that model, so an older run of the same model never counts twice.
function rowsOf(files: Files, set: CaseSetName): Row[] {
  const list = (Array.isArray(files) ? files : files ? [files] : []).slice();
  list.sort((a, b) => String(b.results.timestamp).localeCompare(String(a.results.timestamp)));
  const taken = new Set<string>();
  const rows: Row[] = [];
  for (const file of list) {
    const fileRows = file.results.results.map((r) => toRow(r, set));
    const models = new Set(fileRows.map((r) => r.model));
    rows.push(...fileRows.filter((r) => !taken.has(r.model)));
    models.forEach((m) => taken.add(m));
  }
  return rows;
}

function firstOf(files: Files): OutputFile | undefined {
  return Array.isArray(files) ? files[0] : files;
}

function timestamps(files: Files): string[] {
  return (Array.isArray(files) ? files : files ? [files] : []).map((f) => String(f.results.timestamp));
}

export function buildReport(files: { main?: Files; heldOut?: Files }): string {
  const rows = [...rowsOf(files.main, "main"), ...rowsOf(files.heldOut, "held-out")];
  const main = rows.filter((r) => r.set === "main");
  const heldOut = rows.filter((r) => r.set === "held-out");
  const mainWhen = timestamps(files.main);
  const heldOutWhen = timestamps(files.heldOut);
  const when = [mainWhen.length > 0 && `main cases ${mainWhen.join(" and ")}`, heldOutWhen.length > 0 && `held-out cases ${heldOutWhen.join(" and ")}`]
    .filter(Boolean)
    .join("; ");
  const out = [
    "# Eval report: the tiny worker",
    "",
    `Written by \`npm run report\` from Promptfoo's results (${when || "no results yet"}). Every case is made up. Prices come from \`src/prices.ts\`, read on ${PRICES_READ_ON}. A job is one bank line, start to finish; its cost counts every call the worker made.`,
    "",
    "The category is checked by code (`eval/assert-category.ts`): the worker's choice is the first category its answer names. The reason is graded by a judge model as sound, weak or wrong; weak still passes.",
    "",
    "## Scores, main cases",
    "",
    ...(main.length > 0 ? scoreTable(main) : ["Not run yet: `npm run eval`."]),
    "",
    "## Scores, held-out cases (apart)",
    "",
    "Nobody looks at these answers while improving the worker, so this score stays honest.",
    "",
    ...(heldOut.length > 0 ? scoreTable(heldOut) : ["Not run yet: `npm run eval:held-out`."]),
    "",
    ...comparison(rows),
    "## Failures, main cases",
    "",
    ...failures(main),
    "",
    "## Failures, held-out cases",
    "",
    ...(heldOut.length > 0 ? failures(heldOut) : ["Not run yet."]),
    "",
    "## What each case cost",
    "",
    ...costTable(rows),
    "",
    `Total, all cases and models: ${usd(rows.reduce((sum, r) => sum + r.costUsd, 0))}. ${judgeCost(rows, judgeModelOf(firstOf(files.main) ?? firstOf(files.heldOut)))}`,
    "",
  ];
  return out.join("\n");
}
