// Turns Promptfoo's results into eval-report.md: who wrote the right answers, the
// score, what the checker read from every answer, every failure on the main cases
// with the worker's answer and the right one, and what each case cost. The held-out
// cases are scored apart, and only their score is printed, so nobody reads their
// answers while improving the worker. The lines whose answers were already read are
// printed like the main ones (since 31 December 2026). eval/write-report.ts reads the
// result files and calls this. Rebuilding the report makes no API call.
import type { EvaluateResult, GradingResult, OutputFile } from "promptfoo";
import { MODEL } from "../src/loop.ts";
import { priceOf, PRICES, PRICES_READ_ON } from "../src/prices.ts";
import { HELD_OUT_ALREADY_READ, type GoldenCase } from "./cases.ts";
import { ASK_OWNER, FIXED_LINE_FORMAT, NO_FIT, readCategory, UNREADABLE } from "./category.ts";

export type CaseSetName = "main" | "held-out";

export type Row = {
  set: CaseSetName;
  model: string;
  caseId: string;
  kind: string;
  bankLine: string;
  expected: string; // the right answer saved with the run
  answer: string;
  error: string | null; // the run failed (for example, the API was unreachable): not scored
  chosen: string; // what the checker read: a code, NONE, ASK, UNREADABLE, or "no answer"
  readHow: string; // "fixed line", "free text", "unreadable" or "no answer"
  readWhy: string; // how the checker read it, in plain words
  legacy: boolean; // made before the fixed last line, so read as free text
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
  runAt: string; // when the run that made this row started (Promptfoo's timestamp)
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

export function toRow(result: EvaluateResult, set: CaseSetName, runAt = ""): Row {
  const answer = typeof result.response?.output === "string" ? result.response.output : "";
  const meta = result.response?.metadata ?? {};
  const vars = result.vars as Record<string, unknown>;
  const expected = String(vars.expected ?? "");
  // Promptfoo also writes a failed check's reason into result.error, so only
  // failureReason 2 (ERROR) means the run itself failed and can't be scored.
  const error = result.failureReason === 2 ? result.response?.error || result.error || "the run failed" : null;
  const rubric = component(result, (c) => c.assertion?.type === "llm-rubric");
  const answered = meta.stoppedBecause === "answered";
  // The category is read again here, with today's checker, so an old result is
  // scored by today's rules. An answer written before the fixed last line is read
  // as free text, as it was then (eval/category.ts).
  const legacy = meta.answerFormat !== FIXED_LINE_FORMAT;
  const reading = readCategory(answer, { legacy });
  const categoryRight = !error && answered && reading.code === expected;
  // A run that ended without an answer (refused, cut off, a cap) gave no reason to
  // judge: the judge only saw "(no answer: ...)". Its grade stays out of the counts.
  const reasonGrade = error || !answered ? "not judged" : gradeOf(rubric?.score, Boolean(rubric?.metadata?.graderError));
  return {
    set,
    model: result.provider.label ?? result.provider.id ?? "unknown",
    caseId: String(result.testCase.metadata?.case_id ?? vars.case_id ?? "?"),
    kind: String(result.testCase.metadata?.kind ?? "?"),
    bankLine: String(vars.bank_line ?? ""),
    expected,
    answer,
    error,
    chosen: answered ? reading.code : "no answer",
    readHow: answered ? reading.how : "no answer",
    readWhy: answered ? reading.why : `the worker stopped because of ${String(meta.stoppedBecause ?? "an unknown reason")}`,
    legacy,
    alsoNamed: answered ? reading.alsoNamed : [],
    categoryRight,
    reasonGrade,
    judgeSaid: rubric?.reason ?? "",
    bothPassed: categoryRight && rubric?.pass === true,
    calls: Number(meta.calls ?? 0),
    tokensIn: result.response?.tokenUsage?.prompt ?? 0,
    tokensOut: result.response?.tokenUsage?.completion ?? 0,
    costUsd: result.response?.cost ?? 0,
    judgeTokensIn: rubric?.tokensUsed?.prompt ?? 0,
    judgeTokensOut: rubric?.tokensUsed?.completion ?? 0,
    runAt,
  };
}

// Dollars. A cost under one cent gets six decimals, so a Haiku job (a few
// hundredths of a cent) doesn't show as $0.0000 or round to the same figure.
export const usd = (n: number) => `$${n !== 0 && Math.abs(n) < 0.01 ? n.toFixed(6) : n.toFixed(4)}`;
const pct = (part: number, whole: number) => (whole === 0 ? "-" : `${part}/${whole} (${Math.round((100 * part) / whole)}%)`);

type Summary = {
  model: string;
  cases: number;
  errors: number;
  categoryRight: number;
  unreadable: number; // answers the checker couldn't read: a format miss, not a wrong choice
  noAnswer: number; // runs that ended without an answer (refused, cut off, a cap)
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
      unreadable: scored.filter((r) => r.chosen === UNREADABLE).length,
      noAnswer: scored.filter((r) => r.chosen === "no answer").length,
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
    "| Model | Category right | Unreadable / no answer | Reason: sound / weak / wrong | Both checks passed | Errors (not scored) | Cost per job | Total cost |",
    "| --- | --- | --- | --- | --- | --- | --- | --- |",
  ];
  for (const s of summarize(rows)) {
    lines.push(
      `| ${s.model} | ${pct(s.categoryRight, s.cases)} | ${s.unreadable} / ${s.noAnswer} | ${s.sound} / ${s.weak} / ${s.wrong} | ${pct(s.bothPassed, s.cases)} | ${s.errors} | ${usd(s.costPerJob)} | ${usd(s.totalCost)} |`,
    );
  }
  return lines;
}

function quote(text: string): string {
  return text.trim() === "" ? "> (empty)" : text.trim().split("\n").map((line) => `> ${line}`.trimEnd()).join("\n");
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
    out.push(`- Right answer: **${r.expected}**. The checker read: **${r.chosen}**${also}, because ${r.readWhy}. Category ${r.categoryRight ? "right" : "wrong"}.`);
    out.push(`- Reason: **${r.reasonGrade}**. The judge said: ${r.judgeSaid.replace(/\s+/g, " ").trim() || "(nothing)"}`);
    out.push("- The worker's answer:", "", quote(r.answer), "");
  }
  return out;
}

// Every main case, with what the checker read from it, so a misreading is easy to spot.
function readTable(rows: Row[]): string[] {
  const lines = [
    "| Case | Model | Right answer | The checker read | How it read it | Category | Reason |",
    "| --- | --- | --- | --- | --- | --- | --- |",
  ];
  for (const r of rows) {
    if (r.error) {
      lines.push(`| ${r.caseId} | ${r.model} | ${r.expected} | (run failed) | - | error | not judged |`);
      continue;
    }
    lines.push(`| ${r.caseId} | ${r.model} | ${r.expected} | ${r.chosen} | ${r.readHow} | ${r.categoryRight ? "right" : "wrong"} | ${r.reasonGrade} |`);
  }
  return lines;
}

function costTable(rows: Row[]): string[] {
  const lines = ["| Case | Model | Calls | Tokens in | Tokens out | Cost |", "| --- | --- | --- | --- | --- | --- |"];
  for (const r of rows) {
    lines.push(`| ${r.caseId} | ${r.model} | ${r.calls} | ${r.tokensIn} | ${r.tokensOut} | ${usd(r.costUsd)} |`);
  }
  return lines;
}

function comparison(rows: Row[]): string[] {
  // The dearest model comes first, so each cheaper one is compared against it:
  // "failures the cheaper model added".
  const models = dearestFirst(rows);
  const out = ["## Comparison", ""];
  if (models.length >= 2) {
    const [first, ...others] = models as [string, ...string[]];
    const header = ["| | " + models.join(" | ") + " |", "| --- |" + " --- |".repeat(models.length)];
    const line = (label: string, value: (model: string) => string) => `| ${label} | ${models.map(value).join(" | ")} |`;
    const by = (set: CaseSetName) => summarize(rows.filter((r) => r.set === set));
    const get = (set: CaseSetName, model: string) => by(set).find((s) => s.model === model);
    out.push(
      ...header,
      line("Category right, main cases", (m) => (get("main", m) ? pct(get("main", m)!.categoryRight, get("main", m)!.cases) : "not run")),
      line("Unreadable / no answer, main cases", (m) => (get("main", m) ? `${get("main", m)!.unreadable} / ${get("main", m)!.noAnswer}` : "not run")),
      line("Category right, held-out cases", (m) => (get("held-out", m) ? pct(get("held-out", m)!.categoryRight, get("held-out", m)!.cases) : "not run")),
      line("Reasons judged wrong, all cases", (m) => String(summarize(rows).find((s) => s.model === m)!.wrong)),
      line("Cost per job, all cases", (m) => usd(summarize(rows).find((s) => s.model === m)!.costPerJob)),
      line("Input / output price per million tokens", (m) => (PRICES[m] ? `$${PRICES[m]!.input} / $${PRICES[m]!.output}` : "see src/prices.ts")),
      "",
    );
    for (const other of others) {
      // Main cases only: the held-out cases stay scored and unread.
      const added = rows.filter((r) => {
        if (r.set !== "main" || r.model !== other || r.error || r.categoryRight) return false;
        const ref = rows.find((x) => x.set === "main" && x.model === first && x.caseId === r.caseId && !x.error);
        return ref?.categoryRight === true;
      });
      out.push(`Failures ${other} added on the main cases (cases ${first} got right): ${added.length === 0 ? "none." : added.map((r) => `${r.caseId} (read ${r.chosen}, right answer ${r.expected})`).join("; ") + "."}`, "");
    }
  }
  out.push(`My model choice: **${MODEL}**, the worker's \`MODEL\` in \`src/loop.ts\`. Why, and when, is in \`venture/docs/decision-log.md\`.`, "");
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
  return `The judge (${judgeModel ?? "unknown model"}) read ${tokensIn} tokens and wrote ${tokensOut}: ${cost}. This is what the eval costs, not a customer's job.`;
}

export function judgeModelOf(file: OutputFile | undefined): string | undefined {
  const provider = (file?.config?.defaultTest as { options?: { provider?: unknown } } | undefined)?.options?.provider;
  const id = typeof provider === "string" ? provider : (provider as { id?: string } | undefined)?.id;
  return id?.replace(/^anthropic:messages:/, "");
}

type Files = OutputFile | OutputFile[] | undefined;

const asList = (files: Files): OutputFile[] => (Array.isArray(files) ? files : files ? [files] : []);

// The set a result belongs to is its own case's held_out label, so a held-out case
// run into a main file (CASES=held-out left set in the terminal) is still scored
// apart and never printed. A result without the label keeps its file's set.
function setOf(result: EvaluateResult, fallback: CaseSetName): CaseSetName {
  const label = result.testCase?.metadata?.held_out;
  return label === "true" ? "held-out" : label === "false" ? "main" : fallback;
}

type Used = { set: CaseSetName; when: string };

// A case set can come from several runs, for example one model run alone later
// (npm run eval:main-haiku). For each case set and model, the rows come from the
// newest run that has them, so an older run of the same model never counts twice.
// It also says which runs gave rows, so the report names only those.
function collect(files: { main?: Files; heldOut?: Files }): { rows: Row[]; used: Used[] } {
  const tagged = [
    ...asList(files.main).map((file) => ({ file, set: "main" as CaseSetName })),
    ...asList(files.heldOut).map((file) => ({ file, set: "held-out" as CaseSetName })),
  ].sort((a, b) => String(b.file.results.timestamp).localeCompare(String(a.file.results.timestamp)));
  const taken = new Set<string>();
  const rows: Row[] = [];
  const used: Used[] = [];
  for (const { file, set } of tagged) {
    const when = String(file.results.timestamp);
    const fileRows = file.results.results.map((r) => toRow(r, setOf(r, set), when));
    const fresh = fileRows.filter((r) => !taken.has(`${r.set}|${r.model}`));
    fileRows.forEach((r) => taken.add(`${r.set}|${r.model}`));
    if (fresh.length > 0) used.push({ set, when });
    rows.push(...fresh);
  }
  return { rows, used };
}

function firstOf(files: Files): OutputFile | undefined {
  return asList(files)[0];
}

function runsText(used: Used[]): string {
  const of = (set: CaseSetName) =>
    used
      .filter((u) => u.set === set)
      .map((u) => u.when)
      .sort();
  const main = of("main");
  const heldOut = of("held-out");
  return [main.length > 0 && `main cases ${main.join(" and ")}`, heldOut.length > 0 && `held-out cases ${heldOut.join(" and ")}`]
    .filter(Boolean)
    .join("; ");
}

// Who wrote the right answers, and how far they can be trusted. Said before
// the score tables, because every score is measured against them. The first sentence changes
// when my accountant checks answers.
function aboutTheAnswers(golden: GoldenCase[] | undefined): string[] {
  const unsure = (golden ?? []).filter((c) => c.unsure).map((c) => c.id);
  const unsureText = !golden ? "" : unsure.length === 0 ? " I marked none of them as unsure." : ` I marked ${unsure.length} of them as unsure (${unsure.join(", ")}).`;
  const count = golden ? `all ${golden.length}` : "all the";
  const day = golden && golden.length > 20 ? " (the first 20 on 10 December 2026)" : ", on 10 December 2026";
  return [
    `**The right answers are mine, and no accountant has checked them yet.** I wrote ${count} right answers in \`golden/cases.jsonl\` myself${day}.${unsureText} I learned to answer them with a practice accountant in ChatGPT, whose instructions and notes Claude wrote, so until my accountant checks them, these scores compare the worker with answers I drafted with an AI's help.`,
    "",
  ];
}

// Results made before 11 December 2026: which runs, and what that means for them.
function legacyNote(rows: Row[]): string[] {
  const read = rows.filter((r) => !r.error && r.readHow !== "no answer");
  const old = read.filter((r) => r.legacy);
  if (old.length === 0) return [];
  const groups = new Map<string, Set<string>>();
  for (const r of old) {
    const key = `${r.set} cases, run of ${r.runAt || "an unknown time"}`;
    groups.set(key, (groups.get(key) ?? new Set<string>()).add(r.model));
  }
  const which = [...groups.entries()].map(([key, models]) => `${[...models].join(" and ")} (${key})`).join("; ");
  const noneOrAsk = new Set(old.filter((r) => r.expected === NO_FIT || r.expected === ASK_OWNER).map((r) => r.caseId)).size;
  const opening = old.length === read.length ? "These results were made before 11 December 2026" : "Some of these results were made before 11 December 2026";
  return [
    `**${opening}:** ${which}. They were made under the old instruction, which said to suggest exactly one category, so the ${noneOrAsk} line(s) among them whose right answer is NONE or ASK expect an answer the worker was told never to give. Their answers have no fixed last line, so the checker reads them as free text, as it did then (${old.length} answer(s)). A run under the new instruction needs an API call.`,
    "",
  ];
}

// A right answer I changed after a run: that run's rows are still scored against
// the answer saved with them, and this says so. Main cases, and held-out lines that
// were already read, by name; the other held-out lines only as a count.
function changedAnswers(rows: Row[], golden: GoldenCase[] | undefined): string[] {
  if (!golden) return [];
  const today = new Map(golden.map((c) => [c.id, c.expected]));
  const main = new Map<string, string>();
  const heldOut = new Set<string>();
  for (const r of rows) {
    const now = today.get(r.caseId);
    if (now === r.expected || now === "") continue;
    if (r.set === "held-out" && !alreadyRead(r)) heldOut.add(r.caseId);
    else main.set(r.caseId, now === undefined ? `${r.caseId} (no longer in golden/cases.jsonl)` : `${r.caseId} (${r.expected} then, ${now} now)`);
  }
  if (main.size + heldOut.size === 0) return [];
  const parts = [...main.values()];
  if (heldOut.size > 0) parts.push(`${heldOut.size} held-out line(s)`);
  return [
    `**Right answers changed since these results were made:** ${parts.join("; ")}. Their rows are still scored against the answer saved with the run; the next run uses today's.`,
    "",
  ];
}

const alreadyRead = (r: Row): boolean => r.set === "held-out" && HELD_OUT_ALREADY_READ.includes(r.caseId);

function heldOutNote(heldOut: Row[]): string {
  const read = [...new Set(heldOut.filter(alreadyRead).map((r) => r.caseId))];
  if (read.length === 0) return "Nobody looks at these answers while improving the worker, so only the score is printed here.";
  const rest = heldOut.every(alreadyRead) ? "" : " Of the other held-out lines, only the score is printed.";
  return `These lines are scored apart. But ${read.join(", ")} no longer count as held out: their answers were read on 10 and 11 December 2026 (the first report printed them, and the review of steps 0 to 6 used them when the worker's instruction changed). So this score doesn't test the worker on lines nobody has read, and hiding those answers has no use any more, so they are printed below, like the main cases'.${rest} New held-out lines are drafted in \`golden/held-out-2-draft.md\`.`;
}

// Grades of the judge that my co-founder has read and doubts, each for one saved answer.
const DOUBTED = [
  {
    caseId: "x01",
    model: "claude-haiku-5-5",
    runAt: "2026-12-10T18:41:46.067Z",
    what: "It even called Haiku's x01 reason sound, although that answer picks 1210 and then says not to book it there.",
  },
  {
    caseId: "x02",
    model: "claude-opus-5-5",
    runAt: "2026-12-10T18:36:47.084Z",
    what: "It also called Opus's x02 reason sound, although that answer picks 2010, client advances, and then says the money is really income.",
  },
];

// A judge that has called no reason wrong may be right each time, or may not see a wrong one.
// Only planted wrong reasons can tell (eval/judge-check.ts). Said until a run has a wrong one.
function judgeNote(rows: Row[]): string[] {
  const graded = rows.filter((r) => r.reasonGrade !== "not judged");
  if (graded.length === 0 || graded.some((r) => r.reasonGrade === "wrong")) return [];
  const doubts = DOUBTED.filter((d) => rows.some((r) => r.caseId === d.caseId && r.model === d.model && r.runAt === d.runAt)).map((d) => ` ${d.what}`);
  return [
    `**Don't rely on the reason scores yet.** The judge called none of these ${graded.length} reasons wrong.${doubts.join("")} Whether it can fail a wrong reason is what the judge check tests (\`npm run eval:judge-check\`, an API call; its result goes in step 6's \`NOTES.md\`).`,
    "",
  ];
}

// The held-out lines whose answers were already read, shown like the main cases.
function readHeldOutLines(heldOut: Row[]): string[] {
  const read = heldOut.filter(alreadyRead);
  if (read.length === 0) return [];
  return ["## Held-out lines already read", "", ...readTable(read), "", ...failures(read), "", ...costTable(read), ""];
}

function heldOutCostNote(heldOut: Row[]): string {
  if (heldOut.length > 0 && heldOut.every(alreadyRead)) return "listed above, because they were already read";
  return heldOut.some(alreadyRead) ? "only those already read are listed" : "not listed one by one";
}

const dearestFirst = (rows: Row[]) => [...new Set(rows.map((r) => r.model))].sort((a, b) => (PRICES[b]?.input ?? 0) - (PRICES[a]?.input ?? 0));

// Where the wrong categories are, when all of them are on lines whose right answer the old instruction didn't allow:
// without this, the scores above read as mistakes all over.
function onlyWhereBarred(read: Row[]): string[] {
  const barred = (r: Row): boolean => r.legacy && (r.expected === NO_FIT || r.expected === ASK_OWNER);
  const wrong = read.filter((r) => !r.categoryRight);
  if (wrong.length === 0 || !wrong.every(barred)) return [];
  const count = (rows: Row[]): string => {
    const n = new Set(rows.map((r) => r.caseId)).size;
    return `${n} ${n === 1 ? "line" : "lines"}`;
  };
  const onBarred = read.filter(barred);
  const others = read.filter((r) => !barred(r));
  const models = [...new Set(others.map((r) => r.model))];
  const who = models.length === 1 ? `${models[0]} was` : models.length === 2 ? "both models were" : "every model was";
  return [
    `- ${wrong.length === 1 ? "The only wrong category is" : `All ${wrong.length} wrong categories are`} on the ${count(onBarred)} whose right answer is ${[...new Set(onBarred.map((r) => r.expected))].join(" or ")}, which the old instruction didn't allow.${others.length === 0 ? "" : ` On the other ${count(others)} ${who} right every time.`}`,
  ];
}

// What a reader needs before the long text: each model's scores, and what they can't show yet.
function inShort(rows: Row[]): string[] {
  if (rows.length === 0) return ["- Not run yet."];
  const all = summarize(rows);
  const of = (set: CaseSetName, model: string) => summarize(rows.filter((r) => r.set === set)).find((s) => s.model === model);
  const scores = dearestFirst(rows).map((model) => {
    const main = of("main", model);
    const heldOut = of("held-out", model);
    const right = [
      main && `${main.categoryRight} of ${main.cases} main lines`,
      heldOut && `${heldOut.categoryRight} of ${heldOut.cases} held-out ${main ? "ones" : "lines"}`,
    ].filter(Boolean);
    return `- ${model}: the right category on ${right.join(" and ")}, at ${usd(all.find((s) => s.model === model)!.costPerJob)} a job.`;
  });
  const read = rows.filter((r) => !r.error && r.readHow !== "no answer");
  const old = read.filter((r) => r.legacy).length;
  return [
    ...scores,
    ...onlyWhereBarred(read),
    "- No accountant has checked the right answers yet.",
    ...(judgeNote(rows).length > 0 ? ["- Don't rely on the reason scores yet."] : []),
    ...(old === 0 ? [] : [`- ${old === read.length ? "These" : "Some of these"} answers were given under the worker's old instruction.${old === read.length ? " The one it has now hasn't been scored." : ""}`]),
  ];
}

export function buildReport(files: { main?: Files; heldOut?: Files }, golden?: GoldenCase[]): string {
  const { rows, used } = collect(files);
  const main = rows.filter((r) => r.set === "main");
  const heldOut = rows.filter((r) => r.set === "held-out");
  const when = runsText(used);
  const out = [
    "# Eval report: the tiny worker",
    "",
    "## In short",
    "",
    ...inShort(rows),
    "",
    "## How these scores were made",
    "",
    `Written by \`npm run report\` from Promptfoo's results (${when || "no results yet"}). Rebuilding it makes no API call. Every case is made up. Prices come from \`src/prices.ts\`, read on ${PRICES_READ_ON}. A job is one bank line, start to finish; its cost counts every call the worker made.`,
    "",
    ...aboutTheAnswers(golden),
    "**How the category is checked.** Code checks it (`eval/assert-category.ts`). Since 11 December 2026 the worker may answer a code, NONE (no category fits) or ASK (the bank line can't tell; ask the owner), and it ends every answer with one line such as `Category: 5010`; the checker reads only that line, which must name exactly one answer. An answer it can't read fails, and the score table counts those apart from wrong choices. The reason is graded by a judge model as sound, weak or wrong; weak still passes. A run that ended without an answer isn't graded.",
    "",
    ...legacyNote(rows),
    ...changedAnswers(rows, golden),
    "## Scores, main cases",
    "",
    ...(main.length > 0 ? scoreTable(main) : ["Not run yet: `npm run eval`."]),
    "",
    "## Scores, held-out cases (apart)",
    "",
    heldOutNote(heldOut),
    "",
    ...(heldOut.length > 0 ? scoreTable(heldOut) : ["Not run yet: `npm run eval:held-out`."]),
    "",
    ...judgeNote(rows),
    ...comparison(rows),
    "## What the checker read, main cases",
    "",
    ...(main.length > 0 ? readTable(main) : ["Not run yet."]),
    "",
    "## Failures, main cases",
    "",
    ...failures(main),
    "",
    "## What each main case cost",
    "",
    ...costTable(main),
    "",
    ...readHeldOutLines(heldOut),
    "## What it cost in all",
    "",
    `Main cases: ${usd(main.reduce((sum, r) => sum + r.costUsd, 0))}. Held-out cases: ${usd(heldOut.reduce((sum, r) => sum + r.costUsd, 0))} (${heldOutCostNote(heldOut)}). Total, all cases and models: ${usd(rows.reduce((sum, r) => sum + r.costUsd, 0))}. ${judgeCost(rows, judgeModelOf(firstOf(files.main) ?? firstOf(files.heldOut)))}`,
    "",
  ];
  return out.join("\n");
}
