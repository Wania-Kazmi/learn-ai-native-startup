// Screen models: plain functions that turn the core's result into exactly what
// a screen shows (rows, cells, counts). They hold no page elements, so they are
// tested like the core. Every number here comes from the core's result: none is
// typed into a screen.
import { runDesk } from "../core/desk.ts";
import { formatMoney } from "../core/money.ts";
import { recheck, sabotage, sabotageWorkbook, type Sabotage, type SheetSabotage } from "../core/sabotage.ts";
import { scoreDesk, scoreLinks } from "../core/score.ts";
import { UNKNOWN } from "../core/summary.ts";
import { buildWorkbook, prepareSheet, proveWorkbook, type Proof, type Workbook } from "../core/workbook.ts";
import type { Action, CheckResult, DeskResult, ExpectedLine, FieldName, Payment, Question, Score, WeekInput } from "../core/types.ts";
import { shortDay } from "../core/dates.ts";
import { WORDS, phoneSummary, reviewerWaiting, sitesWaiting } from "./words.ts";

// ---------------------------------------------------------------- the week strip

export interface StripCell {
  lineId: string;
  row: number;
  state: "checked" | "waiting";
  looked: boolean;
  corrected: boolean;
  selected: boolean;
  /** The first line of a new day: the strip leaves a small gap before it. */
  dayStart: boolean;
}

/** One cell for each bank line, in the bank's order. A filter on the list never changes the strip. */
export function stripCells(result: DeskResult, selectedLineId?: string): StripCell[] {
  return result.payments.map((p, i) => ({
    lineId: p.line.id,
    row: p.line.row,
    state: p.status === "CHECKED" ? "checked" : "waiting",
    looked: p.lookedAt,
    corrected: [p.for, p.site, p.category].some((f) => f.state === "supported" && f.by === "reviewer"),
    selected: p.line.id === selectedLineId,
    dayStart: i > 0 && result.payments[i - 1]!.line.date !== p.line.date,
  }));
}

/** The sentence a screen reader hears in place of the strip. */
export function stripSentence(result: DeskResult): string {
  const c = result.counts;
  return `${c.lines} bank lines. ${c.checked} checked. ${c.waiting} waiting. ${c.lookedAt} looked at by a person.`;
}

// ---------------------------------------------------------------- papers our reviewer may link

/**
 * Whether the desk offers "Link" for a paper on this payment: for the papers listed as close to it. Only the builder's
 * word ties a bill to cash (8.3), so on a cash line that is a bill they said yes to, which our reviewer then unlinked.
 */
export function mayLink(result: DeskResult, payment: Payment, receiptId: string): boolean {
  if (!payment.nearPapers.some((n) => n.receiptId === receiptId)) return false;
  if (payment.kind !== "cash_withdrawal") return true;
  const asked = result.questions.find((q) => q.kind === "cash_for_bill" && q.lineId === payment.line.id && q.receiptIds.includes(receiptId));
  return asked?.answer?.choiceId === "yes" && !asked.answer.takenBack;
}

// ---------------------------------------------------------------- the list of payments

export type Filter = "all" | "waiting" | "to_look_at";

/** A filter hides rows in the list and does nothing else. */
export function listedPayments(result: DeskResult, filter: Filter): Payment[] {
  if (filter === "waiting") return result.payments.filter((p) => p.status === "WAITING");
  if (filter === "to_look_at") return result.payments.filter((p) => !p.lookedAt);
  return result.payments;
}

export function nextLine(result: DeskResult, fromRow: number, want: (p: Payment) => boolean): Payment | undefined {
  const after = result.payments.filter((p) => p.line.row > fromRow && want(p));
  return after[0] ?? result.payments.find((p) => want(p));
}

// ---------------------------------------------------------------- the builder's cards

export interface PaymentCard {
  lineId: string;
  /** The open questions of one payment, in the order they are asked. Never more than two. */
  questions: Question[];
}

function cardsOf(questions: Question[]): PaymentCard[] {
  const cards: PaymentCard[] = [];
  for (const question of questions) {
    if (question.askWho !== "builder") continue;
    const card = cards.find((c) => c.lineId === question.lineId);
    if (card) card.questions.push(question);
    else cards.push({ lineId: question.lineId, questions: [question] });
  }
  return cards;
}

/**
 * One card for each payment that waits for the builder, in the bank's order. A question the builder said
 * "I am not sure" to is left out: it stays open, and the same page never asks it a second time.
 */
export function builderCards(result: DeskResult): PaymentCard[] {
  return cardsOf(result.questions.filter((q) => q.state === "open"));
}

/**
 * The same cards with the questions the builder wasn't sure about after the others, on the payment's own card
 * and in the order of the cards, so our reviewer can still enter an answer. Each payment has one card.
 */
export function everyCard(result: DeskResult): PaymentCard[] {
  return cardsOf([...result.questions.filter((q) => q.state === "open"), ...result.questions.filter((q) => q.state === "not_sure")]);
}

/** The line at the top of a card: how many payments are checked, and how many the builder's page still asks about. */
export function phoneLine(result: DeskResult): string {
  return phoneSummary(result.counts.checked, builderCards(result).length);
}

/** The Ask page's three lists. An answer our reviewer took back is neither open nor an answer that counts. */
export function questionLists(result: DeskResult): { open: Question[]; answered: Question[]; takenBack: Question[] } {
  const answered = result.questions.filter((q) => q.state === "answered");
  return {
    open: result.questions.filter((q) => q.state !== "answered"),
    answered: answered.filter((q) => !q.answer?.takenBack),
    takenBack: answered.filter((q) => q.answer?.takenBack),
  };
}

/** How a payment's history starts: what the desk filled, counting only what the desk itself filled. */
export function fillingWords(payment: Payment, asks: number): string {
  const desk = [payment.for, payment.site, payment.category].filter((f) => f.state === "supported" && f.by === "desk").length;
  if (asks > 0) return `the desk filled in ${desk} of 3 fields and asks ${asks} ${asks === 1 ? "question" : "questions"}`;
  return desk === 3 ? "the desk filled in all 3 fields" : `the desk filled in ${desk} of 3 fields and a person gave the rest`;
}

/** The payments with one of these fields still open, by who must act next. A payment the builder can still answer waits for them. */
export function paymentsWaiting(result: DeskResult, fields: FieldName[] = ["for", "site", "category"]): { builder: number; reviewer: number } {
  const waits = { builder: 0, reviewer: 0 };
  for (const payment of result.payments) {
    const asked = fields.map((name) => payment[name]).flatMap((field) => (field.state === "question" ? result.questions.filter((q) => q.id === field.questionId) : []));
    if (asked.length === 0) continue;
    if (asked.some((q) => q.askWho === "builder")) waits.builder += 1;
    else waits.reviewer += 1;
  }
  return waits;
}

/** "3 payments wait for your answers. 1 payment waits for our reviewer.", or nothing when none waits. */
export function waitingSentence(waits: { builder: number; reviewer: number }): string {
  return [waits.builder > 0 ? sitesWaiting(waits.builder) : "", waits.reviewer > 0 ? reviewerWaiting(waits.reviewer) : ""].filter(Boolean).join(" ");
}

/** The end of "what it rests on": the money with nothing behind it yet, or the payments that still wait for something. */
export function restsOnNothing(result: DeskResult): string {
  const nothing = result.siteSummary.byBasis.find((b) => b.key === "nothing")?.outMinor ?? 0;
  if (nothing > 0) return `${formatMoney(nothing)} rests on nothing yet and waits for an answer.`;
  return waitingSentence(paymentsWaiting(result)) || "Nothing waits for an answer.";
}

const ACTION_WORDS: Record<Action["type"], string> = {
  answer: "an answer",
  accept: "an accepted payment",
  correct: "a change",
  ask: "a question for the builder",
  reopen: "a reopened field",
  link: "a paper linked by hand",
  unlink: "a paper unlinked",
  set_aside: "a paper or message set aside",
  put_back: "a paper or message put back",
  fix_reading: "a reading put right",
};

/** The actions the desk did not apply, in words: the payment or the paper, what it was, and why not. */
export function refusedActions(actions: Action[], result: DeskResult): string[] {
  return result.rejectedActions.map(({ seq, why }) => {
    const action = actions.find((a) => a.seq === seq);
    if (!action) return why;
    const lineId = action.type === "answer" ? /^Q-(L\d+)-/.exec(action.questionId)?.[1] : "lineId" in action ? action.lineId : undefined;
    const paper = "receiptId" in action ? action.receiptId : "evidenceId" in action ? action.evidenceId : undefined;
    const about = lineId ? `Line ${Number(lineId.slice(1))}, ` : paper ? `${paper}, ` : "";
    return `${about}${ACTION_WORDS[action.type]}: ${why}`;
  });
}

/** The open questions as plain text, to paste into a chat with the builder. */
export function questionsAsMessage(input: WeekInput, result: DeskResult): string {
  const lines: string[] = [`Questions about your payments, ${input.weekLabel}. "I am not sure" is a fine answer.`, ""];
  for (const question of result.questions) {
    if (question.askWho !== "builder" || question.state === "answered") continue;
    const line = input.bank.lines.find((l) => l.id === question.lineId)!;
    lines.push(`Q${question.number}. ${shortDay(line.date)}, ${line.words}, ${formatMoney(line.amountMinor)} ${line.direction === "out" ? "out" : "in"}`);
    lines.push(question.text);
    question.choices.forEach((choice, i) => lines.push(`   ${String.fromCharCode(65 + i)}) ${choice.label}`));
    lines.push("");
  }
  return lines.join("\n").trimEnd();
}

// ---------------------------------------------------------------- money by site

export interface SitesTable {
  columns: { key: string; label: string; outMinor: number; inMinor: number; waiting: boolean }[];
  rows: { key: string; label: string; cells: number[]; totalMinor: number; waiting: boolean }[];
  outMinor: number;
  inMinor: number;
  /** True when the table's own cells add up to the bank export's money out. */
  outSameAsBank: boolean;
  inSameAsBank: boolean;
  /** Payments whose site or category is still a question, by who must act next. */
  waiting: { builder: number; reviewer: number };
}

export function sitesTable(input: WeekInput, result: DeskResult): SitesTable {
  const groups = result.siteSummary.groups;
  const categoryRows = [
    ...input.profile.categories.map((c) => ({ key: c.code, label: `${c.code} ${c.name}` })),
    { key: "none", label: "None of these" },
    { key: UNKNOWN, label: "Category not known yet" },
  ];
  const rows = categoryRows
    .map((row) => {
      const cells = groups.map((g) => g.outByCategory[row.key] ?? 0);
      return { ...row, cells, totalMinor: cells.reduce((a, b) => a + b, 0), waiting: row.key === UNKNOWN };
    })
    .filter((row) => row.totalMinor > 0 || row.key !== UNKNOWN);
  const outMinor = rows.reduce((sum, row) => sum + row.totalMinor, 0);
  const inMinor = groups.reduce((sum, g) => sum + g.inMinor, 0);
  return {
    columns: groups.map((g) => ({ key: g.key, label: g.label, outMinor: g.outMinor, inMinor: g.inMinor, waiting: g.key === UNKNOWN })),
    rows,
    outMinor,
    inMinor,
    outSameAsBank: outMinor === input.bank.control.outMinor,
    inSameAsBank: inMinor === input.bank.control.inMinor,
    waiting: paymentsWaiting(result, ["site", "category"]),
  };
}

// ---------------------------------------------------------------- the score

export interface ScoreModel {
  score: Score;
  links: { right: number; wrong: number; leftUnlinked: number };
  /** After the scripted answers: how many lines are checked, of how many. */
  afterScript: { checked: number; lines: number; answers: number; rejected: number };
  /** The same week with every paper and message taken away: only the bank's words are left. */
  bankWordsOnly: { checked: number; questions: number; fields: number; checksFailed: number };
  checksPassed: number;
  checksTotal: number;
}

/** Runs the sample week again, from nothing, and scores it. No saved result is reused. */
export function scoreModel(
  sample: WeekInput,
  expected: ExpectedLine[],
  expectedLinks: Record<string, string[]>,
  script: { questionId: string; choiceId: string }[],
): ScoreModel {
  const first = runDesk(sample, []);
  const actions: Action[] = script.map((a, i) => ({ type: "answer", seq: i + 1, fingerprint: sample.bank.fingerprint, by: "builder", questionId: a.questionId, choiceId: a.choiceId }));
  const after = runDesk(sample, actions);
  const bare = runDesk({ ...sample, receipts: [], messages: [], photoSends: [], messageReadings: [] }, []);
  return {
    score: scoreDesk(first, expected),
    links: scoreLinks(first, expectedLinks),
    afterScript: { checked: after.counts.checked, lines: after.counts.lines, answers: after.counts.answers, rejected: after.rejectedActions.length },
    bankWordsOnly: { checked: bare.counts.checked, questions: bare.counts.questionsOpen, fields: bare.counts.fieldsSupported, checksFailed: bare.checks.filter((c) => !c.passed).length },
    checksPassed: first.checks.filter((c) => c.passed).length,
    checksTotal: first.checks.length,
  };
}

// ---------------------------------------------------------------- the sheet and its proof

export type Break = Sabotage | SheetSabotage | null;

export interface SheetModel {
  workbook: Workbook;
  proof: Proof;
  checks: CheckResult[];
  /** The file, or null when a hard check fails: then no download is offered. */
  bytes: Uint8Array | null;
  /** The checks that failed, for the stop bar. */
  failed: CheckResult[];
}

const SHEET_BREAKS: SheetSabotage[] = ["remove_row", "change_amount", "drop_question_row"];

/**
 * Everything the Send screen shows. With `broken` set, one thing is damaged on
 * a COPY first, so a visitor can watch the checks refuse to hand over the file.
 */
export function sheetModel(input: WeekInput, actions: Action[], result: DeskResult, broken: Break = null): SheetModel {
  if (broken && (SHEET_BREAKS as string[]).includes(broken)) {
    const workbook = sabotageWorkbook(buildWorkbook(input, result), broken as SheetSabotage);
    const proof = proveWorkbook(input, workbook);
    const checks = [...result.checks, ...proof.checks];
    return { workbook, proof, checks, bytes: null, failed: checks.filter((c) => !c.passed) };
  }
  if (broken) {
    const damaged = sabotage(result, broken as Sabotage);
    damaged.checks = recheck(input, actions, damaged);
    const prepared = prepareSheet(input, damaged);
    return { ...prepared, bytes: prepared.checks.every((c) => c.passed) ? prepared.bytes : null, failed: prepared.checks.filter((c) => !c.passed) };
  }
  const prepared = prepareSheet(input, result);
  return { ...prepared, failed: prepared.checks.filter((c) => !c.passed) };
}

// ---------------------------------------------------------------- the one-payment example on Start

export interface Example {
  lineId: string;
  /** The paper all three fields rest on. */
  receiptId: string;
  /** The payment with the paper on the desk, and with it taken away. Both come from the core. */
  on: Payment;
  off: Payment;
  offQuestions: Question[];
}

/**
 * A payment whose three fields rest on one paper, shown twice: with the paper,
 * and after the core has run again without it. Nothing here is a fixed picture.
 */
export function startExample(sample: WeekInput, lineId: string): Example | undefined {
  const first = runDesk(sample, []);
  const on = first.payments.find((p) => p.line.id === lineId);
  if (!on || on.receiptIds.length !== 1) return undefined;
  const receiptId = on.receiptIds[0]!;
  const without = runDesk(sample, [{ type: "set_aside", seq: 1, fingerprint: sample.bank.fingerprint, by: "reviewer", evidenceId: receiptId }]);
  const off = without.payments.find((p) => p.line.id === lineId)!;
  return { lineId, receiptId, on, off, offQuestions: without.questions.filter((q) => q.lineId === lineId) };
}
