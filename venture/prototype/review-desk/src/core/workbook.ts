// The spreadsheet the builder gets back: two tabs. SPEC.md section 10.
//
// "Measured twice": the proof compares the bank export's own control totals
// with totals taken from this spreadsheet's rows, and again from the written
// file after reading it back. If any of them differ, no file is handed over.
import { strFromU8, unzipSync } from "fflate";
import { longDay } from "./dates.ts";
import { formatMoney, toDecimal } from "./money.ts";
import { paperName, trusted } from "./readings.ts";
import { ruleById } from "./rules.ts";
import { BASIS_LABELS } from "./summary.ts";
import { roleWords } from "./values.ts";
import { writeXlsx, type CellValue, type SheetSpec } from "./xlsx.ts";
import type { Basis, CheckResult, DeskResult, Evidence, Field, FieldName, Minor, Payment, Question, WeekInput } from "./types.ts";

export const TAB_PAYMENTS = "Checked payments";
export const TAB_QUESTIONS = "Questions to answer";

export const PAYMENT_HEADER = [
  "No.",
  "Date",
  "Bank description",
  "Money out",
  "Money in",
  "Balance",
  "Status",
  "What for",
  "What for rests on",
  "Site",
  "Site rests on",
  "Category code",
  "Category name",
  "Category rests on",
  "Paper",
  "Paper total",
  "Evidence",
  "Why",
  "Questions",
  "Looked at",
  "Notes for your accountant",
];

export const QUESTION_HEADER = [
  "Question",
  "Payment no.",
  "Date",
  "Bank description",
  "Money out",
  "Money in",
  "About",
  "Question",
  "What we already have",
  "Why we ask",
  "Answers offered",
  "Who answers",
  "Answer",
  "Entered by",
  "Status",
];

const BASIS_WORDS: Record<Basis, string> = { paper: "Paper", message: "Message", bank: "Bank's words", answer: "Your answer", reviewer: "Reviewer" };
const FIELD_WORDS: Record<FieldName, string> = { for: "What for", site: "Site", category: "Category" };

export const LIMITS =
  "Checked means a paper, a message, the bank's words or your own answer supports it. It does not mean the payment was right, approved or allowed for tax. " +
  "Nothing here was posted to any books. Nobody was paid. It is not a tax filing and it is not signed off. Rules marked draft have not been checked by an accountant.";

export interface Workbook {
  fileName: string;
  sheets: [SheetSpec, SheetSpec];
  /** How many rows of tab 1 are bank lines (the totals row comes after them). */
  paymentRows: number;
}

function evidenceWords(evidence: Evidence[], questions: Question[]): string[] {
  const out: string[] = [];
  for (const e of evidence) {
    let words: string;
    if (e.kind === "receipt") words = `${e.receiptId} "${e.quote}"`;
    else if (e.kind === "message") words = `${e.messageId} "${e.quote}"`;
    else if (e.kind === "bank") words = `Bank's words "${e.quote}"`;
    else if (e.kind === "answer") {
      const q = questions.find((question) => question.id === e.questionId);
      words = `Your answer${q ? ` to Q${q.number}` : ""} "${e.quote}"`;
    } else if (e.kind === "reviewer") words = e.quote;
    else words = `Follows line ${Number(e.lineId.slice(1))}`;
    if (!out.includes(words)) out.push(words);
  }
  return out;
}

export function buildWorkbook(input: WeekInput, result: DeskResult): Workbook {
  const { bank, profile } = input;
  const questions = result.questions;
  const numberOf = (questionId: string): string => {
    const q = questions.find((question) => question.id === questionId);
    return q ? `Q${q.number}` : "Q?";
  };
  const asked = (field: Field<unknown>): string => (field.state === "question" ? `Asked: ${numberOf(field.questionId)}` : "");

  // ---- tab 1: one row per bank line, in bank order
  const rows: CellValue[][] = [];
  const pinkCells: [number, number][] = [];
  result.payments.forEach((p: Payment, r) => {
    const fields: [FieldName, Field<unknown>][] = [
      ["for", p.for],
      ["site", p.site],
      ["category", p.category],
    ];
    const papers = p.receiptIds.map((id) => input.receipts.find((reading) => reading.id === id)).filter((x) => x !== undefined);
    const evidence = evidenceWords(
      fields.flatMap(([, f]) => (f.state === "supported" ? f.evidence : [])),
      questions,
    );
    // What says something else is on the sheet too, never only on the screen.
    const against = evidenceWords(
      fields.flatMap(([, f]) => (f.state === "supported" ? (f.differsFrom ?? []) : [])),
      questions,
    );
    if (against.length > 0) evidence.push(`Says something else: ${against.join("; ")}`);
    const why = fields.filter(([, f]) => f.state === "supported").map(([name, f]) => `${FIELD_WORDS[name]}: ${f.state === "supported" ? f.why : ""}`);
    const open = questions.filter((q) => q.state !== "answered" && q.settles.some((s) => s.lineId === p.line.id)).map((q) => `Q${q.number}`);
    const drafts = [...new Set(fields.flatMap(([, f]) => (f.state === "supported" ? f.ruleIds.filter((id) => ruleById(id)?.draft) : [])))];
    const notes = [...p.notices, ...p.accountantNotes];
    if (drafts.length > 0) notes.push(`Draft rules used: ${drafts.join(", ")}.`);
    const category = p.category;
    const paperTotal = papers.length === 1 ? trusted(papers[0]!.totalMinor) : null;
    const row: CellValue[] = [
      p.line.row,
      p.line.date,
      p.line.words,
      p.line.direction === "out" ? toDecimal(p.line.amountMinor) : null,
      p.line.direction === "in" ? toDecimal(p.line.amountMinor) : null,
      p.line.balanceMinor === undefined ? null : toDecimal(p.line.balanceMinor),
      p.status === "CHECKED" ? "Checked" : "Waiting",
      p.for.state === "supported" ? p.for.text : asked(p.for),
      p.for.state === "supported" ? BASIS_WORDS[p.for.basis] : "",
      p.site.state === "supported" ? p.site.text : asked(p.site),
      p.site.state === "supported" ? BASIS_WORDS[p.site.basis] : "",
      category.state === "supported" ? (category.value.kind === "code" ? category.value.code : "None of these") : asked(category),
      category.state === "supported" && category.value.kind === "code" ? (profile.categories.find((c) => c.code === (category.value.kind === "code" ? category.value.code : ""))?.name ?? "") : "",
      category.state === "supported" ? BASIS_WORDS[category.basis] : "",
      papers.map((reading) => `${reading.id}: ${paperName(reading)} from ${trusted(reading.supplier) ?? "?"}, ${trusted(reading.date) ? longDay(trusted(reading.date)!) : "?"}`).join("; "),
      paperTotal === null ? null : toDecimal(paperTotal),
      evidence.join("; "),
      why.join(" "),
      open.join(", "),
      p.lookedAt ? "Yes" : "Not yet",
      notes.join(" "),
    ];
    rows.push(row);
    for (const col of [7, 9, 11]) if (typeof row[col] === "string" && (row[col] as string).startsWith("Asked: ")) pinkCells.push([r, col]);
  });

  // The totals row is added up from the rows above it, not from the bank export.
  const sumColumn = (col: number): number => rows.reduce((sum, row) => sum + Math.round(((row[col] as number | null) ?? 0) * 100), 0);
  const sheetOut = sumColumn(3);
  const sheetIn = sumColumn(4);
  const paymentRows = rows.length;
  // "Totals" sits in the first column on purpose: some spreadsheet previews misplace a row whose first cell is empty.
  rows.push(["Totals", "", "", toDecimal(sheetOut), toDecimal(sheetIn), ...PAYMENT_HEADER.slice(5).map(() => null)]);

  const c = bank.control;
  const balances =
    c.openingMinor !== undefined && c.closingMinor !== undefined
      ? `Opening balance ${formatMoney(c.openingMinor)}, plus money in, less money out, gives ${formatMoney(c.openingMinor + c.inMinor - c.outMinor)}. The bank's closing balance is ${formatMoney(c.closingMinor)}.`
      : "This file has no balances, so we cannot tell if a line is missing from it.";
  const basis = result.siteSummary.byBasis.map((g) => `${BASIS_LABELS[g.key].toLowerCase()} ${formatMoney(g.outMinor)} (${g.lineIds.length})`).join("; ");
  const preamble: CellValue[][] = [
    [`${profile.builderName}: checked payments, ${input.weekLabel}`],
    [`Bank file: ${bank.fileName}`],
    [`Bank export: ${c.count} lines, money out ${formatMoney(c.outMinor)}, money in ${formatMoney(c.inMinor)}`],
    [`This sheet: ${paymentRows} lines, money out ${formatMoney(sheetOut)}, money in ${formatMoney(sheetIn)}`],
    [balances],
    [`Checked ${result.counts.checked} of ${result.counts.lines}. Waiting ${result.counts.waiting}. Looked at by a person: ${result.counts.lookedAt} of ${result.counts.lines}.`],
    [`Money out by what it rests on: ${basis}.`],
    [`Version: after ${result.counts.answers} ${result.counts.answers === 1 ? "answer" : "answers"} and ${result.counts.reviewerActions} reviewer ${result.counts.reviewerActions === 1 ? "action" : "actions"}.`],
    [LIMITS],
    [],
  ];

  const payments: SheetSpec = {
    name: TAB_PAYMENTS,
    header: PAYMENT_HEADER,
    rows,
    preamble,
    pinkCells,
    moneyColumns: [3, 4, 5, 15],
    boldRows: [paymentRows],
    columnWidths: [6, 12, 44, 14, 14, 14, 10, 44, 16, 30, 14, 14, 32, 16, 44, 14, 60, 60, 12, 10, 60],
  };

  // ---- tab 2: every question, open or answered, in bank order
  const lineOf = new Map(bank.lines.map((line) => [line.id, line]));
  const questionRows: CellValue[][] = questions.map((q) => {
    const line = lineOf.get(q.lineId)!;
    const about = [...new Set(q.settles.filter((s) => s.lineId === q.lineId).map((s) => FIELD_WORDS[s.field]))].join(", ");
    const offered = q.choices.map((choice, i) => `${String.fromCharCode(65 + i)}) ${choice.label}`).join("  ");
    const status = q.answer?.takenBack ? "Taken back by our reviewer" : q.state === "answered" ? "Answered" : q.state === "not_sure" ? "Not sure yet" : "Open";
    const answerText = q.answer && q.state === "answered" ? (q.answer.text ? `${q.answer.label}: ${q.answer.text}` : q.answer.label) : "";
    return [
      `Q${q.number}`,
      line.row,
      line.date,
      line.words,
      line.direction === "out" ? toDecimal(line.amountMinor) : null,
      line.direction === "in" ? toDecimal(line.amountMinor) : null,
      about,
      q.text,
      q.known.join(" "),
      q.why,
      offered,
      q.askWho === "builder" ? "You" : "Our reviewer",
      answerText,
      q.answer ? (q.answer.by === "builder" ? "You" : "Our reviewer") : "",
      status,
    ];
  });
  const boldRows: number[] = [];
  const pad = (cells: CellValue[]): CellValue[] => [...cells, ...QUESTION_HEADER.slice(cells.length).map(() => null)];
  questionRows.push(pad([]));
  boldRows.push(questionRows.length);
  questionRows.push(pad(["Receipts with no bank payment in this export"]));
  for (const unused of result.unusedReceipts) {
    const reading = input.receipts.find((r) => r.id === unused.receiptId);
    const total = reading ? trusted(reading.totalMinor) : null;
    questionRows.push(
      pad([unused.receiptId, null, reading ? (trusted(reading.date) ?? "") : "", reading ? `${paperName(reading)} from ${trusted(reading.supplier) ?? "?"}` : "", total === null ? null : toDecimal(total), null, "", unused.why]),
    );
  }
  if (result.unusedReceipts.length === 0) questionRows.push(pad(["None."]));
  questionRows.push(pad([]));
  boldRows.push(questionRows.length);
  questionRows.push(pad(["Messages we read and did not use"]));
  for (const unused of result.unusedMessages) {
    const message = input.messages.find((m) => m.id === unused.messageId);
    questionRows.push(pad([unused.messageId, null, message?.date ?? "", message ? `From the ${roleWords(message.role)}` : "", null, null, "", message?.text ?? "", unused.why]));
  }
  if (result.unusedMessages.length === 0) questionRows.push(pad(["None."]));

  const questionSheet: SheetSpec = {
    name: TAB_QUESTIONS,
    header: QUESTION_HEADER,
    rows: questionRows,
    preamble: [[`${profile.builderName}: questions to answer, ${input.weekLabel}`], ["Every question offers \"I am not sure\". That answer is fine: the payment stays open and nothing is guessed."], []],
    moneyColumns: [4, 5],
    boldRows,
    columnWidths: [10, 12, 12, 44, 14, 14, 22, 70, 60, 50, 70, 14, 40, 14, 14],
  };

  return { fileName: `ledger-desk-${profile.builderId}-week-${bank.lines[0]?.date ?? "sample"}.xlsx`, sheets: [payments, questionSheet], paymentRows };
}

// ---------------------------------------------------------------- the proof

export interface Totals {
  lines: number;
  outMinor: Minor;
  inMinor: Minor;
}

export interface Proof {
  bank: Totals;
  /** Taken from the spreadsheet's own rows, never from the working data. */
  sheet: Totals;
  /** Bank rows that are not in the spreadsheet, and rows that are there twice. */
  missing: number[];
  doubled: number[];
  checks: CheckResult[];
  ok: boolean;
}

const toMinor = (cell: CellValue | undefined): Minor => (typeof cell === "number" ? Math.round(cell * 100) : 0);

/** Counts and totals of tab 1, read from its rows. */
export function sheetTotals(workbook: Workbook): Totals & { rowNumbers: number[] } {
  const rows = workbook.sheets[0].rows.slice(0, workbook.paymentRows);
  return {
    lines: rows.length,
    outMinor: rows.reduce((sum, row) => sum + toMinor(row[3]), 0),
    inMinor: rows.reduce((sum, row) => sum + toMinor(row[4]), 0),
    rowNumbers: rows.map((row) => Number(row[0])),
  };
}

export function proveWorkbook(input: WeekInput, workbook: Workbook): Proof {
  const c = input.bank.control;
  const bank: Totals = { lines: c.count, outMinor: c.outMinor, inMinor: c.inMinor };
  const { rowNumbers, ...sheet } = sheetTotals(workbook);
  const missing = input.bank.lines.map((line) => line.row).filter((row) => !rowNumbers.includes(row));
  const doubled = [...new Set(rowNumbers.filter((row, i) => rowNumbers.indexOf(row) !== i))];

  // K11: the two tabs point at each other and nothing points nowhere.
  const tab1 = workbook.sheets[0].rows.slice(0, workbook.paymentRows);
  const tab2 = workbook.sheets[1].rows;
  const questionNumbers = new Set(tab2.map((row) => String(row[0] ?? "")).filter((cell) => /^Q\d+$/.test(cell)));
  const k11: string[] = [];
  for (const row of tab1) {
    row.forEach((cell, col) => {
      if (typeof cell !== "string") return;
      // Cells that name questions: an asked field ("Asked: Q3") and the Questions column ("Q3, Q4").
      if (!cell.startsWith("Asked: ") && col !== PAYMENT_HEADER.indexOf("Questions")) return;
      for (const q of cell.match(/Q\d+/g) ?? []) {
        if (!questionNumbers.has(q)) k11.push(`Payment ${row[0]} points at ${q}, which is not on the second tab.`);
      }
    });
  }
  for (const row of tab2) {
    if (/^Q\d+$/.test(String(row[0] ?? "")) && !rowNumbers.includes(Number(row[1]))) k11.push(`${row[0]} names payment ${row[1]}, which is not on the first tab.`);
  }

  const problems: string[] = [];
  if (missing.length > 0) problems.push(`${missing.length === 1 ? "Line" : "Lines"} ${missing.join(", ")} ${missing.length === 1 ? "is" : "are"} missing.`);
  if (doubled.length > 0) problems.push(`${doubled.length === 1 ? "Line" : "Lines"} ${doubled.join(", ")} ${doubled.length === 1 ? "is" : "are"} there twice.`);
  if (sheet.outMinor !== bank.outMinor) problems.push(`Bank export: ${formatMoney(bank.outMinor)} out. Spreadsheet: ${formatMoney(sheet.outMinor)} out. The difference is ${formatMoney(Math.abs(bank.outMinor - sheet.outMinor))}.`);
  if (sheet.inMinor !== bank.inMinor) problems.push(`Bank export: ${formatMoney(bank.inMinor)} in. Spreadsheet: ${formatMoney(sheet.inMinor)} in. The difference is ${formatMoney(Math.abs(bank.inMinor - sheet.inMinor))}.`);

  const checks: CheckResult[] = [
    {
      id: "K11",
      title: "Every question on the first tab is on the second, and every payment on the second is on the first",
      passed: k11.length === 0,
      detail: k11.length === 0 ? `${questionNumbers.size} questions` : k11.slice(0, 3).join(" "),
    },
    {
      id: "K12",
      title: "The spreadsheet has one row for each bank line and the same two totals",
      passed: problems.length === 0,
      detail: problems.length === 0 ? `${sheet.lines} lines, ${formatMoney(sheet.outMinor)} out, ${formatMoney(sheet.inMinor)} in` : problems.join(" "),
    },
  ];
  return { bank, sheet, missing, doubled, checks, ok: checks.every((check) => check.passed) };
}

// ---------------------------------------------------------------- writing the file and reading it back

/** Reads tab 1 of a written file: how many bank rows it has and what they add up to. */
export function readBack(bytes: Uint8Array): Totals {
  const files = unzipSync(bytes);
  const xml = files["xl/worksheets/sheet1.xml"];
  if (!xml) throw new Error("The spreadsheet file has no first tab.");
  const text = strFromU8(xml);
  const cellText = (row: string, column: string): string | undefined => {
    const m = new RegExp(`<c r="${column}\\d+"[^>]*>(?:<is><t[^>]*>([^<]*)</t></is>|<v>([^<]*)</v>)</c>`).exec(row);
    return m ? (m[1] ?? m[2]) : undefined;
  };
  let inTable = false;
  const totals: Totals = { lines: 0, outMinor: 0, inMinor: 0 };
  for (const match of text.matchAll(/<row [^>]*>(.*?)<\/row>/g)) {
    const row = match[1]!;
    const first = cellText(row, "A");
    if (!inTable) {
      if (first === PAYMENT_HEADER[0]) inTable = true;
      continue;
    }
    if (first === undefined || !/^\d+$/.test(first)) break; // the totals row ends the table
    totals.lines += 1;
    totals.outMinor += Math.round(Number(cellText(row, "D") ?? 0) * 100);
    totals.inMinor += Math.round(Number(cellText(row, "E") ?? 0) * 100);
  }
  return totals;
}

/** Every hard check, the workbook and (only when all checks pass) the file's bytes. */
export function prepareSheet(input: WeekInput, result: DeskResult): { workbook: Workbook; proof: Proof; checks: CheckResult[]; bytes: Uint8Array | null } {
  const workbook = buildWorkbook(input, result);
  const proof = proveWorkbook(input, workbook);
  const checks = [...result.checks, ...proof.checks];
  if (!checks.every((check) => check.passed)) return { workbook, proof, checks, bytes: null };
  const bytes = writeXlsx(workbook.sheets);
  const back = readBack(bytes);
  if (back.lines !== proof.bank.lines || back.outMinor !== proof.bank.outMinor || back.inMinor !== proof.bank.inMinor) {
    const k12 = checks.find((check) => check.id === "K12")!;
    k12.passed = false;
    k12.detail = `The written file reads back as ${back.lines} lines, ${formatMoney(back.outMinor)} out, ${formatMoney(back.inMinor)} in. It does not match the bank export.`;
    return { workbook, proof: { ...proof, ok: false }, checks, bytes: null };
  }
  return { workbook, proof, checks, bytes };
}

/** The spreadsheet file. Throws when any hard check fails: a file that does not match the bank export is never handed over. */
export function toXlsx(input: WeekInput, result: DeskResult): Uint8Array {
  const { checks, bytes } = prepareSheet(input, result);
  if (!bytes) {
    const failed = checks.filter((check) => !check.passed);
    throw new Error(`Stop. The spreadsheet is not ready. ${failed.map((check) => `${check.id}: ${check.detail}`).join(" ")}`);
  }
  return bytes;
}
