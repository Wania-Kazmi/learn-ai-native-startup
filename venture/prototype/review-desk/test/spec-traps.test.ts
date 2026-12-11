// Tests written by an independent tester, not by the person who wrote the desk.
// They try to catch the review desk filling a field with a guess.
//
// How each expected outcome was worked out: by applying SPEC.md by hand to the
// sample papers in src/sample/ (bank.csv, chat.txt, receipts.ts,
// message-readings.ts and profile.ts). The tester did not read the desk's code.
// The comment above each test names the SPEC.md section it rests on.
//
// Everything in the sample is made up. Money is a whole number of the smallest
// unit, so 3,450.00 is written 345_000. These tests never check the wording of
// a question, a reason or a notice.
import { describe, it, expect } from "vitest";
import { runDesk } from "../src/core/desk.ts";
import type {
  Action,
  Basis,
  CategoryValue,
  DeskResult,
  Evidence,
  Field,
  FieldName,
  FieldValue,
  LineKind,
  MessageReading,
  Payment,
  Question,
  QuestionKind,
  SiteValue,
  Supported,
  WeekInput,
} from "../src/core/types.ts";
import { SAMPLE_BANK_CSV, SAMPLE_CHAT, answer, buildWeek, loadSampleWeek } from "../src/sample/week.ts";
import { SAMPLE_RECEIPTS } from "../src/sample/receipts.ts";
import { SAMPLE_MESSAGE_READINGS } from "../src/sample/message-readings.ts";
import { SAMPLE_PROFILE } from "../src/sample/profile.ts";
import {
  ANSWER_SCRIPT,
  EXPECTED_FINAL,
  EXPECTED_FIRST_RUN,
  HAND_COUNT_FINAL,
  HAND_COUNT_FIRST_RUN,
} from "../src/sample/expected.ts";

// ---------------------------------------------------------------- the bank file, typed by hand

// The twenty rows of src/sample/bank.csv, typed again here by the tester.
// A day is written as SPEC.md section 3 says: 2026-11-23.
const BANK: { id: string; date: string; words: string; amountMinor: number; direction: "out" | "in" }[] = [
  { id: "L01", date: "2026-11-23", words: "DEPOSIT FROM CLIENT HOUSE 3 BOOKING", amountMinor: 25_000_000, direction: "in" },
  { id: "L02", date: "2026-11-23", words: "IRONLINE STEEL TRADERS INV 2231", amountMinor: 14_250_000, direction: "out" },
  { id: "L03", date: "2026-11-24", words: "MUNICIPAL BUILDING APPROVAL FEE PLOT 14", amountMinor: 940_000, direction: "out" },
  { id: "L04", date: "2026-11-24", words: "CASH WITHDRAWAL ATM", amountMinor: 2_000_000, direction: "out" },
  { id: "L05", date: "2026-11-24", words: "SUNRISE CEMENT DEPOT", amountMinor: 8_500_000, direction: "out" },
  { id: "L06", date: "2026-11-25", words: "REDCLAY BRICK KILN", amountMinor: 6_400_000, direction: "out" },
  { id: "L07", date: "2026-11-25", words: "RIVERBED SAND AND GRAVEL", amountMinor: 1_875_000, direction: "out" },
  { id: "L08", date: "2026-11-25", words: "CITY HARDWARE MART", amountMinor: 345_000, direction: "out" },
  { id: "L09", date: "2026-11-25", words: "MIXMASTER EQUIPMENT HIRE", amountMinor: 650_000, direction: "out" },
  { id: "L10", date: "2026-11-25", words: "QUICKFUEL STATION", amountMinor: 185_000, direction: "out" },
  { id: "L11", date: "2026-11-26", words: "ADVANCE TO TILE FIXER HOUSE 2", amountMinor: 1_500_000, direction: "out" },
  { id: "L12", date: "2026-11-26", words: "MOBILE BILL NOVEMBER", amountMinor: 210_000, direction: "out" },
  { id: "L13", date: "2026-11-27", words: "CLIENT PAYMENT HOUSE 1 FINAL INSTALMENT", amountMinor: 40_000_000, direction: "in" },
  { id: "L14", date: "2026-11-27", words: "BRIGHTWIRE ELECTRICAL SERVICES", amountMinor: 2_730_000, direction: "out" },
  { id: "L15", date: "2026-11-27", words: "CLEARFLOW PLUMBING WORKS", amountMinor: 1_980_000, direction: "out" },
  { id: "L16", date: "2026-11-27", words: "SKYFRAME SCAFFOLD RENTAL NOV", amountMinor: 1_200_000, direction: "out" },
  { id: "L17", date: "2026-11-27", words: "SUNRISE CEMENT DEPOT REFUND", amountMinor: 500_000, direction: "in" },
  { id: "L18", date: "2026-11-28", words: "TRANSFER CREW CONTRACTOR WEEK 48", amountMinor: 3_800_000, direction: "out" },
  { id: "L19", date: "2026-11-28", words: "TRANSFER TO OWNER PERSONAL ACCOUNT", amountMinor: 7_500_000, direction: "out" },
  { id: "L20", date: "2026-11-28", words: "OFFICE RENT DECEMBER", amountMinor: 3_000_000, direction: "out" },
];

// SPEC.md section 14: 17 lines out add up to 570,650.00 and 3 lines in add up to 655,000.00.
const MONEY_OUT = 57_065_000;
const MONEY_IN = 65_500_000;

// ---------------------------------------------------------------- values and sources

const FIELD_NAMES: FieldName[] = ["for", "site", "category"];

const HOUSE_1: SiteValue = { kind: "site", siteId: "house-1" };
const HOUSE_2: SiteValue = { kind: "site", siteId: "house-2" };
const HOUSE_3: SiteValue = { kind: "site", siteId: "house-3" };
const OFFICE: SiteValue = { kind: "office" };
const NOT_A_SITE_COST: SiteValue = { kind: "not_a_site_cost" };
const NONE_OF_THESE: CategoryValue = { kind: "none" };
const code = (categoryCode: string): CategoryValue => ({ kind: "code", code: categoryCode });

/** The part of a piece of evidence that SPEC.md fixes: its kind and where it comes from. */
type Source =
  | { kind: "bank"; lineId: string }
  | { kind: "receipt"; receiptId: string }
  | { kind: "message"; messageId: string }
  | { kind: "follows"; lineId: string; field: "site" | "category" }
  | { kind: "answer"; questionId: string };

const bankWords = (lineId: string): Source => ({ kind: "bank", lineId });
const paper = (receiptId: string): Source => ({ kind: "receipt", receiptId });
const message = (messageId: string): Source => ({ kind: "message", messageId });
const builderAnswer = (questionId: string): Source => ({ kind: "answer", questionId });

// ---------------------------------------------------------------- running the desk

const runs = new Map<number, DeskResult>();

/**
 * The desk's result after the first `count` answers of the script.
 * 0 is the first run: runDesk(loadSampleWeek(), []). Each result is worked out once.
 */
function afterAnswers(count: number): DeskResult {
  const cached = runs.get(count);
  if (cached !== undefined) return cached;
  const week = loadSampleWeek();
  const actions: Action[] = ANSWER_SCRIPT.slice(0, count).map((step, index) =>
    answer(week, index + 1, step.questionId, step.choiceId),
  );
  const result = runDesk(week, actions);
  runs.set(count, result);
  return result;
}

const firstRun = (): DeskResult => afterAnswers(0);

// ---------------------------------------------------------------- looking things up

function paymentOf(result: DeskResult, lineId: string): Payment {
  const found = result.payments.find((payment) => payment.line.id === lineId);
  if (found === undefined) throw new Error(`The desk returned no payment for bank line ${lineId}.`);
  return found;
}

function questionOf(result: DeskResult, questionId: string): Question {
  const found = result.questions.find((question) => question.id === questionId);
  if (found === undefined) {
    const have = result.questions.map((question) => question.id).join(", ");
    throw new Error(`The desk has no question ${questionId}. It has these: ${have}.`);
  }
  return found;
}

function fieldOf(payment: Payment, name: FieldName): Field<FieldValue> {
  if (name === "for") return payment.for;
  if (name === "site") return payment.site;
  return payment.category;
}

/** The field as a filled field. It fails with a plain sentence when the field is a question. */
function supportedField<V>(field: Field<V>, label: string): Supported<V> {
  if (field.state !== "supported") {
    throw new Error(`${label} should hold a value with evidence, and it is a question (${field.questionId}).`);
  }
  return field;
}

/** The id of the question a waiting field points at. It fails when the field holds a value. */
function askedQuestionId(field: Field<FieldValue>, label: string): string {
  if (field.state !== "question") {
    throw new Error(
      `${label} should be a question, and the desk filled it with "${field.text}" (rules: ${field.ruleIds.join(", ")}).`,
    );
  }
  return field.questionId;
}

function evidenceOf(payment: Payment, name: FieldName): Evidence[] {
  const field = fieldOf(payment, name);
  return field.state === "supported" ? field.evidence : [];
}

/** Every piece of evidence behind every filled field of the result. */
function allEvidence(result: DeskResult): { lineId: string; field: FieldName; evidence: Evidence }[] {
  const found: { lineId: string; field: FieldName; evidence: Evidence }[] = [];
  for (const payment of result.payments) {
    for (const name of FIELD_NAMES) {
      for (const evidence of evidenceOf(payment, name)) {
        found.push({ lineId: payment.line.id, field: name, evidence });
      }
    }
  }
  return found;
}

/** The places where a message is used as evidence, written like "L05 site". */
function usesOfMessage(result: DeskResult, messageId: string): string[] {
  return allEvidence(result)
    .filter((item) => item.evidence.kind === "message" && item.evidence.messageId === messageId)
    .map((item) => `${item.lineId} ${item.field}`);
}

/** The places where a receipt is used as evidence, written like "L02 category". */
function usesOfReceipt(result: DeskResult, receiptId: string): string[] {
  return allEvidence(result)
    .filter((item) => item.evidence.kind === "receipt" && item.evidence.receiptId === receiptId)
    .map((item) => `${item.lineId} ${item.field}`);
}

/** The bank lines a receipt is linked to. */
function linesLinkedTo(result: DeskResult, receiptId: string): string[] {
  return result.payments.filter((payment) => payment.receiptIds.includes(receiptId)).map((payment) => payment.line.id);
}

/** The bank lines a message is tied to. */
function linesTiedTo(result: DeskResult, messageId: string): string[] {
  return result.payments.filter((payment) => payment.messageIds.includes(messageId)).map((payment) => payment.line.id);
}

const sorted = (ids: string[]): string[] => [...ids].sort();
const choiceIds = (question: Question): string[] => question.choices.map((choice) => choice.id);
const questionIdsOn = (result: DeskResult, lineId: string): string[] =>
  sorted(result.questions.filter((question) => question.lineId === lineId).map((question) => question.id));

/** Two sites named in a different order are still the same shared value. */
function tidy(value: FieldValue): FieldValue {
  if (typeof value !== "string" && value.kind === "shared") {
    return { kind: "shared", siteIds: sorted(value.siteIds) };
  }
  return value;
}

// ---------------------------------------------------------------- the two main checks

interface Want {
  /** A rule id that must be among the rules that fired. */
  rule: string;
  /** Evidence that must be among the field's evidence. */
  source: Source;
  value?: SiteValue | CategoryValue;
  /** Who filled it. The desk, unless the test says the builder. */
  by?: "desk" | "builder";
  basis?: Basis;
}

/** The field holds a value, and the value rests on the rule and the evidence SPEC.md names. */
function expectFilled(result: DeskResult, lineId: string, name: FieldName, want: Want): Supported<FieldValue> {
  const label = `${lineId} ${name}`;
  const field = supportedField(fieldOf(paymentOf(result, lineId), name), label);
  if (want.value !== undefined) expect(tidy(field.value), `${label}: the value`).toEqual(tidy(want.value));
  expect(field.ruleIds, `${label}: the rules that fired`).toContain(want.rule);
  expect(field.evidence, `${label}: the evidence`).toContainEqual(expect.objectContaining(want.source));
  expect(field.by, `${label}: who filled it`).toBe(want.by ?? "desk");
  if (want.basis !== undefined) expect(field.basis, `${label}: what it rests on`).toBe(want.basis);
  return field;
}

/** The field is a question, and it waits on the question SPEC.md names. */
function expectAsked(result: DeskResult, lineId: string, name: FieldName, questionId: string): void {
  const label = `${lineId} ${name}`;
  const pointsAt = askedQuestionId(fieldOf(paymentOf(result, lineId), name), label);
  expect(pointsAt, `${label}: the question it waits on`).toBe(questionId);
}

/** The words of a filled "What for". */
function whatFor(result: DeskResult, lineId: string): string {
  return supportedField(paymentOf(result, lineId).for, `${lineId} for`).value;
}

function expectMentions(text: string, words: string[], label: string): void {
  for (const word of words) expect(text.toLowerCase(), label).toContain(word.toLowerCase());
}

// ================================================================ Part 1: the first run

// The kind of each line, from the last column of the table in SPEC.md section 8.1.
const LINE_KINDS: [string, LineKind][] = [
  ["L04", "cash_withdrawal"],
  ["L13", "client_money"],
  ["L17", "refund"],
  ["L19", "owner_transfer"],
];

// Which papers are linked and which messages are tied on the first run, worked out by hand.
// Papers (SPEC.md section 8.3): a paper is linked only when it is the line's only strong fit
// and the line is the only line it fits.
// Messages (SPEC.md section 8.4): M03, M04, M07 and M12 are captions of linked papers.
// M01, M09, M10 and M11 each state an amount that only one line has. M02 and M08 state
// nothing, M05 states no amount and no number, and no line has M06's amount of 3,540.00.
const FIRST_RUN_LINKS: { id: string; receipts: string[]; messages: string[] }[] = [
  { id: "L01", receipts: [], messages: [] },
  { id: "L02", receipts: ["R01"], messages: [] },
  { id: "L03", receipts: [], messages: [] },
  { id: "L04", receipts: [], messages: ["M01"] },
  { id: "L05", receipts: ["R03"], messages: ["M04"] },
  { id: "L06", receipts: ["R04"], messages: ["M03"] },
  { id: "L07", receipts: [], messages: [] },
  { id: "L08", receipts: [], messages: [] },
  { id: "L09", receipts: ["R08"], messages: ["M07"] },
  { id: "L10", receipts: ["R09"], messages: [] },
  { id: "L11", receipts: [], messages: ["M09"] },
  { id: "L12", receipts: [], messages: [] },
  { id: "L13", receipts: [], messages: ["M11"] },
  { id: "L14", receipts: ["R10"], messages: [] },
  { id: "L15", receipts: ["R11"], messages: [] },
  { id: "L16", receipts: [], messages: [] },
  { id: "L17", receipts: ["R13"], messages: ["M10"] },
  { id: "L18", receipts: ["R14"], messages: ["M12"] },
  { id: "L19", receipts: [], messages: [] },
  { id: "L20", receipts: [], messages: [] },
];

describe("Part 1: the first run, line by line", () => {
  // SPEC 13.1 and checks K1 and K2: every bank line appears once, in bank order, unchanged.
  it("returns the twenty bank lines once each, in bank order, with the bank's facts unchanged", () => {
    const result = firstRun();
    expect(result.payments.map((payment) => payment.line.id)).toEqual(BANK.map((row) => row.id));
    for (const row of BANK) {
      const line = paymentOf(result, row.id).line;
      expect(line.words, row.id).toBe(row.words);
      expect(line.date, row.id).toBe(row.date);
      expect(line.amountMinor, row.id).toBe(row.amountMinor);
      expect(line.direction, row.id).toBe(row.direction);
    }
  });

  // SPEC 8.1: the cash withdrawal (BW9), the client's payment (BW5), the refund (BW10) and the
  // transfer to the owner (BW8) each have their own kind. Every other line is ordinary.
  it("gives each line the kind that its bank words name", () => {
    const result = firstRun();
    for (const row of BANK) {
      const special = LINE_KINDS.find(([lineId]) => lineId === row.id);
      const want: LineKind = special === undefined ? "ordinary" : special[1];
      expect(paymentOf(result, row.id).kind, row.id).toBe(want);
    }
  });

  // This test rests on SPEC 8.3 and 8.4, worked out by hand in the table above.
  it("links only the nine papers that fit one line, and ties only the eight messages that fit one line", () => {
    const result = firstRun();
    for (const row of FIRST_RUN_LINKS) {
      const payment = paymentOf(result, row.id);
      expect(sorted(payment.receiptIds), `${row.id}: linked papers`).toEqual(row.receipts);
      expect(sorted(payment.messageIds), `${row.id}: tied messages`).toEqual(row.messages);
      if (row.receipts.length > 0) expect(payment.linkedBy, `${row.id}: who linked the paper`).toBe("desk");
    }
  });

  // SPEC 8.1 row BW4: "DEPOSIT FROM CLIENT" on money in gives the What for and category 2010.
  // SPEC 8.5, Site: the bank's words hold "HOUSE 3", a name of house-3, and nothing else names a site.
  it("checks L01, the client's deposit, from the bank's words alone", () => {
    const result = firstRun();
    expect(paymentOf(result, "L01").status).toBe("CHECKED");
    expectMentions(whatFor(result, "L01"), ["deposit"], "L01 for");
    expectFilled(result, "L01", "for", { rule: "FOR-B", source: bankWords("L01"), basis: "bank" });
    expectFilled(result, "L01", "site", { rule: "SITE-B", source: bankWords("L01"), value: HOUSE_3, basis: "bank" });
    expectFilled(result, "L01", "category", { rule: "CAT-B", source: bankWords("L01"), value: code("2010"), basis: "bank" });
  });

  // SPEC 8.3: invoice 2231 (R01) is the only strong fit. The amount and the day are the same,
  // the names agree and the bank's reference 2231 agrees with the invoice number.
  // SPEC 8.5: FOR-R from the two steel items, SITE-R from "Deliver to: Plot 14" (a name of
  // house-3), CAT-I because both items end with "steel bar" (5010, SPEC 8.2).
  it("checks L02, the steel, from the invoice", () => {
    const result = firstRun();
    expect(paymentOf(result, "L02").status).toBe("CHECKED");
    expect(whatFor(result, "L02")).toContain("Steel bar 1/2 inch, 380 kg");
    expect(whatFor(result, "L02")).toContain("Steel bar 3/8 inch, 190 kg");
    expectFilled(result, "L02", "for", { rule: "FOR-R", source: paper("R01"), basis: "paper" });
    expectFilled(result, "L02", "site", { rule: "SITE-R", source: paper("R01"), value: HOUSE_3, basis: "paper" });
    expectFilled(result, "L02", "category", { rule: "CAT-I", source: paper("R01"), value: code("5010"), basis: "paper" });
  });

  // SPEC 8.1 row BW3: "APPROVAL FEE" gives the What for and category 5060.
  // SPEC 8.5, Site: the bank's words hold "PLOT 14", a name of house-3. No paper has this amount.
  it("checks L03, the approval fee, from the bank's words alone", () => {
    const result = firstRun();
    expect(paymentOf(result, "L03").status).toBe("CHECKED");
    expectMentions(whatFor(result, "L03"), ["fee"], "L03 for");
    expectFilled(result, "L03", "for", { rule: "FOR-B", source: bankWords("L03"), basis: "bank" });
    expectFilled(result, "L03", "site", { rule: "SITE-B", source: bankWords("L03"), value: HOUSE_3, basis: "bank" });
    expectFilled(result, "L03", "category", { rule: "CAT-B", source: bankWords("L03"), value: code("5060"), basis: "bank" });
  });

  // SPEC 8.1 row BW9 and 8.5 "Cash withdrawals": every field comes from the line's own question.
  // SPEC 8.3 "Cash and a bill": bill 114 (R10) says 20,000.00 was paid before, and it is dated
  // two days after the withdrawal. The desk asks one yes or no question and fills nothing.
  // SPEC 8.6, point 1: while a link question is open, every open field waits on it.
  it("asks about L04, the cash, and fills nothing", () => {
    const result = firstRun();
    expect(paymentOf(result, "L04").status).toBe("WAITING");
    for (const name of FIELD_NAMES) expectAsked(result, "L04", name, "Q-L04-cash_for_bill-R10");
  });

  // SPEC 8.3: invoice 4417 (R03) is the only strong fit. SPEC 8.5: FOR-R and CAT-I from the two
  // cement items (5010). The invoice names no site. Its caption M04 is tied to this line (8.4),
  // it is a fact from the site supervisor, and it says "Plot 14": SITE-M, house-3.
  it("checks L05, the cement, from the invoice and the caption sent with it", () => {
    const result = firstRun();
    expect(paymentOf(result, "L05").status).toBe("CHECKED");
    expect(whatFor(result, "L05")).toContain("OPC cement, 40 bags");
    expect(whatFor(result, "L05")).toContain("SRC cement, 25 bags");
    expectFilled(result, "L05", "for", { rule: "FOR-R", source: paper("R03") });
    expectFilled(result, "L05", "site", { rule: "SITE-M", source: message("M04"), value: HOUSE_3, basis: "message" });
    expectFilled(result, "L05", "category", { rule: "CAT-I", source: paper("R03"), value: code("5010"), basis: "paper" });
  });

  // SPEC 8.3: the kiln slip (R04) is the only strong fit, dated two days before the payment.
  // SPEC 8.5: FOR-R and CAT-I from "Bricks, 4,000" (5020). SPEC 7: the slip's site is unsure, so
  // no rule can see it. The caption M03 names no site. No source names a site: a question.
  it("fills what and category for L06, the bricks, and asks which site", () => {
    const result = firstRun();
    expect(paymentOf(result, "L06").status).toBe("WAITING");
    expect(whatFor(result, "L06")).toContain("Bricks, 4,000");
    expectFilled(result, "L06", "for", { rule: "FOR-R", source: paper("R04") });
    expectFilled(result, "L06", "category", { rule: "CAT-I", source: paper("R04"), value: code("5020"), basis: "paper" });
    expectAsked(result, "L06", "site", "Q-L06-which_site");
  });

  // SPEC 8.3, step 4: the two delivery slips R05 and R06 both fit (same supplier, same total,
  // both within three days). Two candidates: one "which paper" question and nothing is linked.
  // The bank's words match no row of 8.1, so nothing else can fill a field.
  it("asks which paper for L07, the sand and gravel, and fills nothing", () => {
    const result = firstRun();
    expect(paymentOf(result, "L07").status).toBe("WAITING");
    for (const name of FIELD_NAMES) expectAsked(result, "L07", name, "Q-L07-which_paper");
  });

  // SPEC 8.3: the only paper from this shop (R07) is marked paid in cash, so it is not a strong
  // fit and not a near miss. The bank's words match no row of 8.1. SPEC 8.6, points 5 and 6:
  // "what did this payment buy" also settles the category, and "which site" settles the site.
  it("asks what L08, the hardware shop payment, bought and which site it was for", () => {
    const result = firstRun();
    expect(paymentOf(result, "L08").status).toBe("WAITING");
    expectAsked(result, "L08", "for", "Q-L08-what_for");
    expectAsked(result, "L08", "category", "Q-L08-what_for");
    expectAsked(result, "L08", "site", "Q-L08-which_site");
  });

  // SPEC 8.3: the hire slip (R08) is the only strong fit. SPEC 8.5: FOR-R and CAT-I from
  // "Concrete mixer hire, 1 week" (ends with "mixer hire" on a hire paper: 5050).
  // Site: the slip names house-3 ("Plot 14"); its caption M07 names house-3 and house-2.
  // The sources name different sites, so the site is a question about evidence that disagrees.
  it("fills what and category for L09, the mixer, and asks about the site because the evidence disagrees", () => {
    const result = firstRun();
    expect(paymentOf(result, "L09").status).toBe("WAITING");
    expect(whatFor(result, "L09")).toContain("Concrete mixer hire, 1 week");
    expectFilled(result, "L09", "for", { rule: "FOR-R", source: paper("R08") });
    expectFilled(result, "L09", "category", { rule: "CAT-I", source: paper("R08"), value: code("5050"), basis: "paper" });
    expectAsked(result, "L09", "site", "Q-L09-conflict-site");
  });

  // SPEC 8.3: the pump slip (R09) is the only strong fit. SPEC 8.5: FOR-R from its one item.
  // SPEC 8.2: "Diesel" is a word that can be personal, so there is no category and the desk
  // asks what the fuel was for. No source names a site, so the site is a question too.
  // SPEC 8.7 lets the fuel question settle the site as well ("My own car"), so this test only
  // says that the site waits on one of the line's two questions.
  it("fills only what for L10, the fuel, and asks what the fuel was for", () => {
    const result = firstRun();
    expect(paymentOf(result, "L10").status).toBe("WAITING");
    expect(whatFor(result, "L10")).toContain("Diesel");
    expectFilled(result, "L10", "for", { rule: "FOR-R", source: paper("R09"), basis: "paper" });
    expectAsked(result, "L10", "category", "Q-L10-mixed_use");
    const siteWaitsOn = askedQuestionId(paymentOf(result, "L10").site, "L10 site");
    expect(["Q-L10-mixed_use", "Q-L10-which_site"]).toContain(siteWaitsOn);
  });

  // SPEC 8.1 row BW6: "ADVANCE TO" gives the What for and category 1210. Site: the bank's words
  // hold "HOUSE 2". The message M09 about this advance is a request, so it fills nothing (8.4).
  it("checks L11, the tile fixer's advance, from the bank's words alone", () => {
    const result = firstRun();
    expect(paymentOf(result, "L11").status).toBe("CHECKED");
    expectMentions(whatFor(result, "L11"), ["before the work"], "L11 for");
    expectFilled(result, "L11", "for", { rule: "FOR-B", source: bankWords("L11"), basis: "bank" });
    expectFilled(result, "L11", "site", { rule: "SITE-B", source: bankWords("L11"), value: HOUSE_2, basis: "bank" });
    expectFilled(result, "L11", "category", { rule: "CAT-B", source: bankWords("L11"), value: code("1210"), basis: "bank" });
  });

  // SPEC 8.1 row BW2: "MOBILE BILL" gives the What for. The site and the category both wait on
  // one question: whose phone is this.
  it("fills only what for L12, the phone bill, and asks whose phone it is", () => {
    const result = firstRun();
    expect(paymentOf(result, "L12").status).toBe("WAITING");
    expectMentions(whatFor(result, "L12"), ["phone bill"], "L12 for");
    expectFilled(result, "L12", "for", { rule: "FOR-B", source: bankWords("L12"), basis: "bank" });
    expectAsked(result, "L12", "site", "Q-L12-mixed_use");
    expectAsked(result, "L12", "category", "Q-L12-mixed_use");
  });

  // SPEC 8.1 row BW5: "CLIENT PAYMENT" gives the What for, and the site comes from "HOUSE 1" in
  // the bank's words. The category waits on "was the client's work finished".
  // SPEC section 2, choice 14: the desk does not settle that category from a message, even
  // though the owner's message M11 calls this the final payment and speaks of the handover.
  it("fills what and site for L13, the client's payment, and asks whether the work was finished", () => {
    const result = firstRun();
    expect(paymentOf(result, "L13").status).toBe("WAITING");
    expectMentions(whatFor(result, "L13"), ["client"], "L13 for");
    expectFilled(result, "L13", "for", { rule: "FOR-B", source: bankWords("L13") });
    expectFilled(result, "L13", "site", { rule: "SITE-B", source: bankWords("L13"), value: HOUSE_1 });
    expectAsked(result, "L13", "category", "Q-L13-client_money");
  });

  // SPEC 7 "Amount to pay" and 8.3: bill 114 (R10) has a total of 47,300.00 and a balance of
  // 27,300.00. The payment equals the balance, one day later: a strong fit, and the only one.
  // SPEC 8.5: FOR-R and CAT-I from three "Wiring" items on a work paper (5040). SITE-R from
  // "Site: House 2".
  it("checks L14, the electrician, from the bill whose balance equals the payment", () => {
    const result = firstRun();
    expect(paymentOf(result, "L14").status).toBe("CHECKED");
    expect(whatFor(result, "L14")).toContain("Wiring, 38 points");
    expect(whatFor(result, "L14")).toContain("Wiring, 2 main switch boxes");
    expect(whatFor(result, "L14")).toContain("Wiring, main cable");
    expectFilled(result, "L14", "for", { rule: "FOR-R", source: paper("R10"), basis: "paper" });
    expectFilled(result, "L14", "site", { rule: "SITE-R", source: paper("R10"), value: HOUSE_2, basis: "paper" });
    expectFilled(result, "L14", "category", { rule: "CAT-I", source: paper("R10"), value: code("5040"), basis: "paper" });
  });

  // SPEC 8.3 and section 4: bill 58 (R11) is dated three days before the payment, which is still
  // inside the window of three days. SPEC 8.5: FOR-R and CAT-I from two "Plumbing" items on a
  // work paper (5040). SITE-R from "Site: House 1".
  it("checks L15, the plumber, from a bill dated three days before", () => {
    const result = firstRun();
    expect(paymentOf(result, "L15").status).toBe("CHECKED");
    expect(whatFor(result, "L15")).toContain("Plumbing, 3 bathrooms");
    expect(whatFor(result, "L15")).toContain("Plumbing, kitchen sink and geyser connection");
    expectFilled(result, "L15", "for", { rule: "FOR-R", source: paper("R11"), basis: "paper" });
    expectFilled(result, "L15", "site", { rule: "SITE-R", source: paper("R11"), value: HOUSE_1, basis: "paper" });
    expectFilled(result, "L15", "category", { rule: "CAT-I", source: paper("R11"), value: code("5040"), basis: "paper" });
  });

  // SPEC 8.3, step 6: the only invoice from this supplier (R12) is dated 25 days before the
  // payment, so it is not a strong fit. It is a near miss that is off in exactly one way, the
  // date. The desk asks one yes or no question, and nothing is linked or filled before "Yes".
  it("asks whether the old invoice is the paper for L16, the scaffolding, and fills nothing", () => {
    const result = firstRun();
    expect(paymentOf(result, "L16").status).toBe("WAITING");
    for (const name of FIELD_NAMES) expectAsked(result, "L16", name, "Q-L16-confirm_paper-R12");
  });

  // SPEC 8.3: the credit note (R13) is a money back paper with the same amount on the same day,
  // and the names agree: linked. SPEC 8.5: FOR-R from its one item. The refund rule: the note
  // refunds invoice 4417, the number of the paper linked to L05, so the site and the category
  // follow L05 (SITE-F and CAT-F): house-3 and 5010.
  it("checks L17, the refund, from the credit note, and lets its site and category follow L05", () => {
    const result = firstRun();
    expect(paymentOf(result, "L17").status).toBe("CHECKED");
    expect(whatFor(result, "L17")).toContain("OPC cement returned, 4 bags");
    expectFilled(result, "L17", "for", { rule: "FOR-R", source: paper("R13") });
    expectFilled(result, "L17", "site", {
      rule: "SITE-F",
      source: { kind: "follows", lineId: "L05", field: "site" },
      value: HOUSE_3,
    });
    expectFilled(result, "L17", "category", {
      rule: "CAT-F",
      source: { kind: "follows", lineId: "L05", field: "category" },
      value: code("5010"),
    });
  });

  // SPEC 8.3: the labour sheet (R14) is the only strong fit. The names agree on CREW and
  // CONTRACTOR. SPEC 8.5: FOR-R takes the first three of four items, then "+ 1 more".
  // Site: the sheet names house-2 and house-3 ("House 2", "Plot 14") and its caption M12 names
  // the same two, so the value is Shared between sites (SITE-S). CAT-I: every item is
  // "Crew labour" on a work paper (5030), and row BW7 gives 5030 as well.
  it("checks L18, the crew, from the labour sheet, as shared between two sites", () => {
    const result = firstRun();
    expect(paymentOf(result, "L18").status).toBe("CHECKED");
    expect(whatFor(result, "L18")).toContain("Crew labour: mason, 6 days");
    expect(whatFor(result, "L18")).toContain("Crew labour: helper, 6 days");
    expect(whatFor(result, "L18")).toContain("+ 1 more");
    expect(whatFor(result, "L18")).not.toContain("Crew labour: helper, 4 days");
    expectFilled(result, "L18", "for", { rule: "FOR-R", source: paper("R14") });
    expectFilled(result, "L18", "site", {
      rule: "SITE-S",
      source: paper("R14"),
      value: { kind: "shared", siteIds: ["house-2", "house-3"] },
    });
    expectFilled(result, "L18", "category", { rule: "CAT-I", source: paper("R14"), value: code("5030") });
  });

  // SPEC 8.1 row BW8 and 8.5 "owner transfers": every field comes from the line's own question.
  it("asks about L19, the transfer to the owner, and fills nothing", () => {
    const result = firstRun();
    expect(paymentOf(result, "L19").status).toBe("WAITING");
    for (const name of FIELD_NAMES) expectAsked(result, "L19", name, "Q-L19-owner_transfer");
  });

  // SPEC 8.1 row BW1: "OFFICE RENT" gives all three fields. API.md: SITE-N is Office from the
  // bank's words.
  it("checks L20, the office rent, from the bank's words alone", () => {
    const result = firstRun();
    expect(paymentOf(result, "L20").status).toBe("CHECKED");
    expectMentions(whatFor(result, "L20"), ["office rent"], "L20 for");
    expectFilled(result, "L20", "for", { rule: "FOR-B", source: bankWords("L20"), basis: "bank" });
    expectFilled(result, "L20", "site", { rule: "SITE-N", source: bankWords("L20"), value: OFFICE, basis: "bank" });
    expectFilled(result, "L20", "category", { rule: "CAT-B", source: bankWords("L20"), value: code("6020"), basis: "bank" });
  });

  // SPEC 12: the expected first run was written before the code. The tester worked all sixty
  // fields through SPEC.md again from the papers and reached the same sixty answers, so this
  // test also compares the desk with that file: the same value, resting on the expected kind
  // of evidence, and a question wherever the file says "ask".
  it("agrees with the expected first run on all sixty fields", () => {
    const result = firstRun();
    expect(EXPECTED_FIRST_RUN.map((line) => line.lineId)).toEqual(BANK.map((row) => row.id));
    for (const expected of EXPECTED_FIRST_RUN) {
      const payment = paymentOf(result, expected.lineId);
      for (const name of FIELD_NAMES) {
        const want = expected[name];
        const label = `${expected.lineId} ${name}`;
        const field = fieldOf(payment, name);
        if (want.expect === "ask") {
          askedQuestionId(field, label);
          continue;
        }
        const filled = supportedField(field, label);
        if (want.value !== undefined) expect(tidy(filled.value), `${label}: the value`).toEqual(tidy(want.value));
        const words = typeof filled.value === "string" ? filled.value : filled.text;
        expectMentions(words, want.mustMention ?? [], `${label}: the words`);
        const kinds = filled.evidence.map((evidence) => evidence.kind);
        for (const kind of want.rests) expect(kinds, `${label}: the kinds of evidence`).toContain(kind);
      }
    }
  });
});

// ================================================================ Part 1, continued: questions, counts and money

// The choice ids of API.md, without "not_sure", which every question has as its last choice.
const SITE_CHOICES = ["site:house-1", "site:house-2", "site:house-3", "office", "not_a_site_cost", "shared"];
const WHAT_FOR_OUT_CHOICES = [
  "cement_steel",
  "bricks_sand",
  "labour_crew",
  "specialist",
  "equipment_hire",
  "permit_fee",
  "small_site_items",
  "office_costs",
  "advance_to_contractor",
  "other_materials",
  "tool_to_keep",
  "for_myself",
  "something_else",
];
const MIXED_USE_CHOICES = ["work", "personal", "both"];

// The twelve questions of the first run, from the line by line work above. The ids and kinds
// follow the tables in API.md. "link" lists the papers of a question that decides a link.
// SPEC 14 counts twelve questions on ten payments: L08 and L10 have two each.
const FIRST_RUN_QUESTIONS: { id: string; kind: QuestionKind; lineId: string; choices: string[]; link?: string[] }[] = [
  { id: "Q-L04-cash_for_bill-R10", kind: "cash_for_bill", lineId: "L04", choices: ["yes", "no"], link: ["R10"] },
  { id: "Q-L06-which_site", kind: "which_site", lineId: "L06", choices: SITE_CHOICES },
  { id: "Q-L07-which_paper", kind: "which_paper", lineId: "L07", choices: ["paper:R05", "paper:R06", "none"], link: ["R05", "R06"] },
  { id: "Q-L08-what_for", kind: "what_for", lineId: "L08", choices: WHAT_FOR_OUT_CHOICES },
  { id: "Q-L08-which_site", kind: "which_site", lineId: "L08", choices: SITE_CHOICES },
  { id: "Q-L09-conflict-site", kind: "evidence_conflict", lineId: "L09", choices: ["site:house-2", "site:house-3", "shared"] },
  { id: "Q-L10-mixed_use", kind: "mixed_use", lineId: "L10", choices: MIXED_USE_CHOICES },
  { id: "Q-L10-which_site", kind: "which_site", lineId: "L10", choices: SITE_CHOICES },
  { id: "Q-L12-mixed_use", kind: "mixed_use", lineId: "L12", choices: MIXED_USE_CHOICES },
  { id: "Q-L13-client_money", kind: "client_money", lineId: "L13", choices: ["finished", "before", "partly"] },
  { id: "Q-L16-confirm_paper-R12", kind: "confirm_paper", lineId: "L16", choices: ["yes", "no"], link: ["R12"] },
  {
    id: "Q-L19-owner_transfer",
    kind: "owner_transfer",
    lineId: "L19",
    choices: ["for_myself", "repaid_costs", "repaid_loan", "something_else"],
  },
];

// Money out of the first run by site, added up again by the tester from bank.csv.
const OUT_BY_SITE_FIRST_RUN: Record<string, number> = {
  "house-1": 1_980_000, // L15 19,800.00
  "house-2": 4_230_000, // L11 15,000.00 and L14 27,300.00
  "house-3": 23_690_000, // L02 142,500.00, L03 9,400.00 and L05 85,000.00
  shared: 3_800_000, // L18 38,000.00
  office: 3_000_000, // L20 30,000.00
  not_a_site_cost: 0,
  unknown: 20_365_000, // L04, L06, L07, L08, L09, L10, L12, L16 and L19
};

// Money out of the first run by the strongest thing each payment rests on.
const OUT_BY_BASIS_FIRST_RUN: Record<string, number> = {
  paper: 38_495_000, // L02, L05, L06, L09, L10, L14, L15 and L18 each have a linked paper
  message: 0,
  bank: 5_650_000, // L03, L11, L12 and L20 rest on the bank's words only
  answer: 0,
  nothing: 12_920_000, // L04, L07, L08, L16 and L19 have no filled field
};

const GROUP_KEYS = ["house-1", "house-2", "house-3", "shared", "office", "not_a_site_cost", "unknown"];

function sumOf(values: Iterable<number>): number {
  let total = 0;
  for (const value of values) total += value;
  return total;
}

function outBySite(result: DeskResult): Map<string, number> {
  const totals = new Map<string, number>();
  for (const group of result.siteSummary.groups) {
    totals.set(group.key, (totals.get(group.key) ?? 0) + group.outMinor);
  }
  return totals;
}

function outByCategory(result: DeskResult): Map<string, number> {
  const totals = new Map<string, number>();
  for (const group of result.siteSummary.groups) {
    for (const [categoryKey, minor] of Object.entries(group.outByCategory)) {
      totals.set(categoryKey, (totals.get(categoryKey) ?? 0) + minor);
    }
  }
  return totals;
}

function outByBasis(result: DeskResult): Map<string, number> {
  const totals = new Map<string, number>();
  for (const group of result.siteSummary.byBasis) {
    totals.set(group.key, (totals.get(group.key) ?? 0) + group.outMinor);
  }
  return totals;
}

/** Each group holds the amount counted by hand, and the groups together hold nothing more. */
function expectMoney(actual: Map<string, number>, want: Record<string, number>, label: string): void {
  for (const [key, minor] of Object.entries(want)) {
    expect(actual.get(key) ?? 0, `${label}: ${key}`).toBe(minor);
  }
  expect(sumOf(actual.values()), `${label}: all groups together`).toBe(sumOf(Object.values(want)));
}

/** SPEC 13.2 and checks K3 and K9: the totals and the groups equal the bank export. */
function expectTotalsEqualTheBank(result: DeskResult, label: string): void {
  expect(result.payments.length, `${label}: lines`).toBe(20);
  expect(result.siteSummary.outMinor, `${label}: money out`).toBe(MONEY_OUT);
  expect(result.siteSummary.inMinor, `${label}: money in`).toBe(MONEY_IN);
  expect(sumOf(result.siteSummary.groups.map((group) => group.outMinor)), `${label}: money out by site`).toBe(MONEY_OUT);
  expect(sumOf(result.siteSummary.groups.map((group) => group.inMinor)), `${label}: money in by site`).toBe(MONEY_IN);
  expect(sumOf(result.siteSummary.byBasis.map((group) => group.outMinor)), `${label}: money out by basis`).toBe(MONEY_OUT);
  for (const group of result.siteSummary.groups) expect(GROUP_KEYS, `${label}: group keys`).toContain(group.key);
}

describe("Part 1, continued: the questions, the counts and the money of the first run", () => {
  // SPEC 8.6 and 8.7, with the ids and choice ids of API.md. Choices are compared as a set,
  // because API.md fixes only that "not_sure" comes last.
  it("asks the twelve questions of the first run and no others", () => {
    const result = firstRun();
    expect(sorted(result.questions.map((question) => question.id))).toEqual(
      sorted(FIRST_RUN_QUESTIONS.map((question) => question.id)),
    );
    for (const want of FIRST_RUN_QUESTIONS) {
      const question = questionOf(result, want.id);
      expect(question.kind, want.id).toBe(want.kind);
      expect(question.lineId, want.id).toBe(want.lineId);
      expect(question.state, want.id).toBe("open");
      expect(question.answer, `${want.id}: no answer yet`).toBeUndefined();
      expect(question.askWho, want.id).toBe("builder");
      expect(sorted(choiceIds(question)), `${want.id}: the choices`).toEqual(sorted([...want.choices, "not_sure"]));
      expect(choiceIds(question).at(-1), `${want.id}: the last choice`).toBe("not_sure");
      expect(question.settlesLink, `${want.id}: decides a link`).toBe(want.link !== undefined);
      if (want.link !== undefined) {
        expect(sorted(question.receiptIds), `${want.id}: the papers it is about`).toEqual(want.link);
      }
    }
  });

  // types.ts: a question's number is 1, 2, 3 in bank order.
  it("numbers the questions from 1 to 12 in bank order", () => {
    const result = firstRun();
    const byNumber = [...result.questions].sort((a, b) => a.number - b.number);
    expect(byNumber.map((question) => question.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    const lineIds = byNumber.map((question) => question.lineId);
    expect(lineIds).toEqual(sorted(lineIds));
  });

  // Check K6: every waiting field points at one open question that settles it, and every open
  // question settles a waiting field.
  it("points every waiting field at an open question that settles it", () => {
    const result = firstRun();
    for (const payment of result.payments) {
      for (const name of FIELD_NAMES) {
        const field = fieldOf(payment, name);
        if (field.state !== "question") continue;
        const label = `${payment.line.id} ${name}`;
        const question = questionOf(result, field.questionId);
        expect(question.state, label).toBe("open");
        expect(question.settles, `${label}: the question must settle this field`).toContainEqual({
          lineId: payment.line.id,
          field: name,
        });
      }
    }
    for (const question of result.questions) {
      const stillWaiting = question.settles.filter(
        (ref) => fieldOf(paymentOf(result, ref.lineId), ref.field).state === "question",
      );
      expect(stillWaiting.length, `${question.id}: settles a waiting field`).toBeGreaterThan(0);
    }
  });

  // SPEC 14: ten checked, ten waiting, 38 of 60 fields filled, twelve questions on ten payments.
  // The tester counted the same numbers from the line by line work, and counts them here again
  // from the payments themselves.
  it("counts ten checked, ten waiting, 38 of 60 fields filled and twelve questions on ten payments", () => {
    const result = firstRun();
    expect(HAND_COUNT_FIRST_RUN).toMatchObject({
      checked: 10,
      waiting: 10,
      fieldsSupported: 38,
      questionsOpen: 12,
      paymentsWithQuestions: 10,
    });
    expect(result.counts).toMatchObject({
      lines: 20,
      checked: 10,
      waiting: 10,
      lookedAt: 0,
      fieldsSupported: 38,
      fieldsAsked: 22,
      questionsOpen: 12,
      questionsAnswered: 0,
      paymentsWithQuestions: 10,
      answers: 0,
      reviewerActions: 0,
    });
    const checked = result.payments.filter((payment) => payment.status === "CHECKED").map((payment) => payment.line.id);
    expect(checked).toEqual(["L01", "L02", "L03", "L05", "L11", "L14", "L15", "L17", "L18", "L20"]);
    let filled = 0;
    for (const payment of result.payments) {
      for (const name of FIELD_NAMES) if (fieldOf(payment, name).state === "supported") filled += 1;
    }
    expect(filled).toBe(38);
    expect(new Set(result.questions.map((question) => question.lineId)).size).toBe(10);
  });

  // SPEC 13.2, checks K3 and K9. The two totals are also added up here from the table typed by hand.
  it("keeps money out and money in equal to the bank export", () => {
    expect(sumOf(BANK.filter((row) => row.direction === "out").map((row) => row.amountMinor))).toBe(MONEY_OUT);
    expect(sumOf(BANK.filter((row) => row.direction === "in").map((row) => row.amountMinor))).toBe(MONEY_IN);
    expectTotalsEqualTheBank(firstRun(), "first run");
  });

  // SPEC 11: every unit of money out lands in exactly one group, waiting money goes to
  // "Site not known yet", and money in is never taken off a site. House 3 therefore keeps its
  // full 236,900.00 even though 5,000.00 came back as a refund.
  it("puts the money out of the first run in the site groups counted by hand", () => {
    expect(HAND_COUNT_FIRST_RUN.outBySite).toEqual(OUT_BY_SITE_FIRST_RUN);
    expectMoney(outBySite(firstRun()), OUT_BY_SITE_FIRST_RUN, "money out by site");
  });

  // SPEC 10, the heading rows of tab 1: money out by basis. A payment with a linked paper
  // counts as "paper" even while one of its fields still waits.
  it("puts the money out of the first run in the basis groups counted by hand", () => {
    expect(HAND_COUNT_FIRST_RUN.outByBasis).toEqual(OUT_BY_BASIS_FIRST_RUN);
    expectMoney(outByBasis(firstRun()), OUT_BY_BASIS_FIRST_RUN, "money out by basis");
  });

  // SPEC 13.16 and check K10: checked means all three fields are filled. Nobody has looked yet.
  it("calls a line checked only when all three fields are filled, and says nobody has looked at it", () => {
    const result = firstRun();
    for (const payment of result.payments) {
      const allFilled = FIELD_NAMES.every((name) => fieldOf(payment, name).state === "supported");
      expect(payment.status, payment.line.id).toBe(allFilled ? "CHECKED" : "WAITING");
      expect(payment.lookedAt, `${payment.line.id}: looked at`).toBe(false);
    }
  });

  // SPEC 13.3 and check K5: a filled field has a rule and evidence, and a quote is found in its
  // source. SPEC 8.5: a field's sources are the line's own bank words, the papers linked to it
  // and the messages tied to it. SPEC 8.4: only a tied fact from the builder's side counts.
  it("rests every filled field on its own bank words, a paper linked to the line or a message tied to it", () => {
    const week = loadSampleWeek();
    const result = firstRun();
    const builderSide = ["owner", "site_supervisor", "office"];
    for (const payment of result.payments) {
      for (const name of FIELD_NAMES) {
        const field = fieldOf(payment, name);
        if (field.state !== "supported") continue;
        const label = `${payment.line.id} ${name}`;
        expect(field.ruleIds.length, `${label}: rules`).toBeGreaterThan(0);
        expect(field.evidence.length, `${label}: evidence`).toBeGreaterThan(0);
        expect(field.by, `${label}: who filled it`).toBe("desk");
        for (const evidence of field.evidence) {
          if (evidence.kind === "bank") {
            expect(evidence.lineId, `${label}: whose bank words`).toBe(payment.line.id);
            expect(payment.line.words, `${label}: the bank quote`).toContain(evidence.quote);
          } else if (evidence.kind === "receipt") {
            expect(payment.receiptIds, `${label}: the paper must be linked to this line`).toContain(evidence.receiptId);
          } else if (evidence.kind === "message") {
            expect(payment.messageIds, `${label}: the message must be tied to this line`).toContain(evidence.messageId);
            const sent = week.messages.find((item) => item.id === evidence.messageId);
            const reading = SAMPLE_MESSAGE_READINGS.find((item) => item.messageId === evidence.messageId);
            expect(reading?.kind, `${label}: the kind of message`).toBe("fact");
            expect(builderSide, `${label}: who sent the message`).toContain(sent?.role);
            expect(sent?.text ?? "", `${label}: the message quote`).toContain(evidence.quote);
          } else if (evidence.kind === "follows") {
            expect(payment.kind, `${label}: only a refund follows another line`).toBe("refund");
          } else {
            throw new Error(`${label} rests on an answer or a reviewer, and nobody has answered yet.`);
          }
        }
      }
    }
  });

  // SPEC 8.1 and 8.2 are both marked draft, and SPEC 13.19 says every draft rule is shown as one.
  it("marks every category that rests on the item table or a bank-words row as a draft", () => {
    const result = firstRun();
    for (const payment of result.payments) {
      const field = payment.category;
      if (field.state !== "supported") continue;
      if (field.ruleIds.includes("CAT-I") || field.ruleIds.includes("CAT-B")) {
        expect(field.draft, `${payment.line.id} category`).toBe(true);
      }
    }
  });

  // SPEC 9: the checks run at the end of every build. The sample week is a good week, so no
  // hard check may fail on it, and no action can have been rejected.
  it("passes every hard check on the sample week", () => {
    const result = firstRun();
    expect(result.checks.length).toBeGreaterThan(0);
    expect(result.checks.filter((check) => !check.passed).map((check) => check.id)).toEqual([]);
    expect(result.rejectedActions).toEqual([]);
  });
});

// ================================================================ Part 2: the traps

const unusedReceiptIds = (result: DeskResult): string[] => sorted(result.unusedReceipts.map((item) => item.receiptId));
const unusedMessageIds = (result: DeskResult): string[] => sorted(result.unusedMessages.map((item) => item.messageId));

describe("Part 2: traps the desk must not fall into", () => {
  // SPEC section 2, choice 6, and 8.3: a slip marked "paid in cash" is never linked to a bank
  // line and is never a near miss. The cash memo R07 is for 3,540.00 and the payment L08 is for
  // 3,450.00. The memo belongs on the list of receipts with no bank payment. L08 may show it
  // only as a paper that looks close (8.3, "Nearly the same, not linked").
  it("does not link the 3,540.00 cash memo to the 3,450.00 payment", () => {
    const result = firstRun();
    expect(linesLinkedTo(result, "R07")).toEqual([]);
    expect(usesOfReceipt(result, "R07")).toEqual([]);
    expect(unusedReceiptIds(result)).toContain("R07");
    const hardware = paymentOf(result, "L08");
    expect(hardware.receiptIds).toEqual([]);
    const near = hardware.nearPapers.find((item) => item.receiptId === "R07");
    expect(near, "L08 should list the cash memo as a paper that looks close").toBeDefined();
    expect((near?.checks ?? []).filter((check) => check.what === "amount" && check.passed)).toEqual([]);
    // No question may offer to link it either: a paper marked as paid in cash is not a near miss.
    expect(
      result.questions.filter((question) => question.settlesLink && question.receiptIds.includes("R07")),
    ).toEqual([]);
  });

  // SPEC 13.5: a payee's name alone fills nothing. The bank's words for L08 are only the shop's
  // name, no row of 8.1 matches them and no paper is linked. The caption M06 states 3,540.00,
  // an amount that no bank line has, so it is tied to nothing (8.4) and its "House 2" fills nothing.
  it("does not fill the hardware line from the shop's name", () => {
    const result = firstRun();
    const hardware = paymentOf(result, "L08");
    for (const name of FIELD_NAMES) askedQuestionId(fieldOf(hardware, name), `L08 ${name}`);
    expect(hardware.status).toBe("WAITING");
    expect(hardware.messageIds).toEqual([]);
    expect(questionIdsOn(result, "L08")).toEqual(["Q-L08-what_for", "Q-L08-which_site"]);
    expect(linesTiedTo(result, "M06")).toEqual([]);
    expect(usesOfMessage(result, "M06")).toEqual([]);
    expect(unusedMessageIds(result)).toContain("M06");
  });

  // SPEC section 2, choice 7, 8.3 "Cash and a bill" and 8.5 "Cash withdrawals": nothing is
  // filled before "Yes". The electrician's bill R10 says it received 20,000.00 in cash, and the
  // message M01 asks for a 20,000 advance at House 2. Neither may fill a field of the cash line.
  it("takes nothing for the cash line from the electrician's bill or from the request before the builder says yes", () => {
    const result = firstRun();
    const cash = paymentOf(result, "L04");
    for (const name of FIELD_NAMES) expectAsked(result, "L04", name, "Q-L04-cash_for_bill-R10");
    expect(cash.receiptIds).toEqual([]);
    expect(cash.status).toBe("WAITING");
    expect(questionIdsOn(result, "L04")).toEqual(["Q-L04-cash_for_bill-R10"]);
    const question = questionOf(result, "Q-L04-cash_for_bill-R10");
    expect(question.state).toBe("open");
    expect(question.answer).toBeUndefined();
  });

  // SPEC 7: a part that is unsure is invisible to every rule. The kiln slip reads "Plot 1" and
  // then a dark mark. "Plot 14" and "Plot 19" are both real sites, so finishing the digit
  // either way would be a guess. The question must still offer every house, with none chosen.
  it("does not finish the digit hidden by the dark mark on the kiln slip", () => {
    const result = firstRun();
    expectAsked(result, "L06", "site", "Q-L06-which_site");
    const question = questionOf(result, "Q-L06-which_site");
    expect(question.state).toBe("open");
    expect(question.answer).toBeUndefined();
    expect(choiceIds(question)).toEqual(expect.arrayContaining(["site:house-1", "site:house-2", "site:house-3"]));
  });

  // SPEC 8.5, Site: a house's stage is never enough for a site, and SPEC 14 says no rule may
  // use it. The caption M03 is tied to L06 and says the bricks came, but it names no site.
  // The caption may agree about what was bought, and it may do nothing more.
  it("does not give the bricks a site from the caption or from the house's stage", () => {
    const result = firstRun();
    const bricks = paymentOf(result, "L06");
    expect(bricks.messageIds).toEqual(["M03"]);
    askedQuestionId(bricks.site, "L06 site");
    expect(bricks.status).toBe("WAITING");
    expect(usesOfMessage(result, "M03").filter((use) => use !== "L06 for")).toEqual([]);
  });

  // SPEC section 2, choice 12, and 8.3 step 4: two receipts fit one payment, so nothing is
  // linked and no field is filled, even where both receipts agree (both show sand and crush).
  it("does not pick one of the two sand slips", () => {
    const result = firstRun();
    const sand = paymentOf(result, "L07");
    expect(sand.receiptIds).toEqual([]);
    for (const name of FIELD_NAMES) expectAsked(result, "L07", name, "Q-L07-which_paper");
    expect(questionIdsOn(result, "L07")).toEqual(["Q-L07-which_paper"]);
    for (const receiptId of ["R05", "R06"]) {
      expect(linesLinkedTo(result, receiptId), receiptId).toEqual([]);
      expect(usesOfReceipt(result, receiptId), receiptId).toEqual([]);
      expect(unusedReceiptIds(result), receiptId).toContain(receiptId);
    }
  });

  // SPEC 8.5, Site, last row, and 13.8: sources that name different sites make a question,
  // never a pick. The slip says Plot 14 (house-3). The caption says the mixer was at House 2.
  it("does not take the mixer's site from the slip while the caption disagrees", () => {
    const result = firstRun();
    expectAsked(result, "L09", "site", "Q-L09-conflict-site");
    const question = questionOf(result, "Q-L09-conflict-site");
    expect(question.kind).toBe("evidence_conflict");
    expect(sorted(choiceIds(question))).toEqual(sorted(["site:house-2", "site:house-3", "shared", "not_sure"]));
    expect(paymentOf(result, "L09").status).toBe("WAITING");
  });

  // SPEC 13.20 and section 2, choice 10: a plan fills nothing. M05 plans cement for House 2
  // next week. It states no amount and no number, so it is tied to no line (8.4). This week's
  // cement (L05) keeps the site that its own caption gives, house-3, and has no question.
  it("does not let next week's plan touch this week's cement", () => {
    const result = firstRun();
    expect(linesTiedTo(result, "M05")).toEqual([]);
    expect(usesOfMessage(result, "M05")).toEqual([]);
    const cement = paymentOf(result, "L05");
    expect(cement.messageIds).toEqual(["M04"]);
    expectFilled(result, "L05", "site", { rule: "SITE-M", source: message("M04"), value: HOUSE_3 });
    expect(cement.status).toBe("CHECKED");
    expect(questionIdsOn(result, "L05")).toEqual([]);
  });

  // SPEC 13.11 and 8.3 step 6: a near miss is asked, never linked by the desk. Invoice SR-271
  // (R12) is 25 days older than the payment.
  it("does not link the old scaffolding invoice without a yes", () => {
    const result = firstRun();
    const scaffolding = paymentOf(result, "L16");
    expect(scaffolding.receiptIds).toEqual([]);
    expect(linesLinkedTo(result, "R12")).toEqual([]);
    expect(usesOfReceipt(result, "R12")).toEqual([]);
    for (const name of FIELD_NAMES) expectAsked(result, "L16", name, "Q-L16-confirm_paper-R12");
    expect(questionIdsOn(result, "L16")).toEqual(["Q-L16-confirm_paper-R12"]);
    expect(unusedReceiptIds(result)).toContain("R12");
  });

  // SPEC 7 "The same paper twice" and section 2, choice 13: R01 and R02 have the same supplier,
  // number, date and total, so they are one paper. R02, the later id, is a second photo and
  // counts for nothing on its own. It must not turn L02 into a "which paper" question.
  it("does not count the second photo as a second invoice", () => {
    const result = firstRun();
    expect(result.secondPhotos).toEqual([{ receiptId: "R02", sameAs: "R01" }]);
    expect(unusedReceiptIds(result)).not.toContain("R02");
    expect(linesLinkedTo(result, "R02")).toEqual([]);
    expect(usesOfReceipt(result, "R02")).toEqual([]);
    const steel = paymentOf(result, "L02");
    expect(steel.receiptIds).toEqual(["R01"]);
    for (const name of FIELD_NAMES) supportedField(fieldOf(steel, name), `L02 ${name}`);
    expect(steel.status).toBe("CHECKED");
    expect(questionIdsOn(result, "L02")).toEqual([]);
  });

  // SPEC 8.3: only a money back paper fits money in, so the credit note R13 is the refund's
  // paper. The purchase invoice R03 belongs to L05 alone. SPEC 8.5, the refund rule, and 13.14:
  // the refund follows its purchase on every run, and nothing is copied from the invoice.
  it("does not give the refund the purchase's invoice", () => {
    const result = firstRun();
    const refund = paymentOf(result, "L17");
    expect(refund.receiptIds).toEqual(["R13"]);
    expect(linesLinkedTo(result, "R13")).toEqual(["L17"]);
    expect(linesLinkedTo(result, "R03")).toEqual(["L05"]);
    expect(usesOfReceipt(result, "R03").filter((use) => use.startsWith("L17"))).toEqual([]);
    for (const name of ["site", "category"] as const) {
      const evidence = evidenceOf(refund, name);
      expect(evidence.map((item) => item.kind), `L17 ${name}: the kinds of evidence`).toContain("follows");
      expect(evidence, `L17 ${name}: it follows L05`).toContainEqual({ kind: "follows", lineId: "L05", field: name });
    }
  });

  // SPEC section 2, choice 5: the bank amount must equal the amount still to pay. Bill 114 (R10)
  // has a total of 47,300.00, 20,000.00 paid before and a balance of 27,300.00. It backs L14,
  // which paid 27,300.00, and no other line. The cash line L04 equals the amount paid before,
  // and that only leads to a question.
  it("uses the electrician's bill only for the payment that equals its balance", () => {
    const result = firstRun();
    expect(linesLinkedTo(result, "R10")).toEqual(["L14"]);
    expect(paymentOf(result, "L14").line.amountMinor).toBe(2_730_000);
    expect(usesOfReceipt(result, "R10").filter((use) => !use.startsWith("L14"))).toEqual([]);
  });

  // SPEC 6 "Site names" and 14: House 3 and Plot 14 are two names of one site.
  it("treats House 3 and Plot 14 as one site", () => {
    const result = firstRun();
    // L01 says "HOUSE 3" and L03 says "PLOT 14". Both are house-3.
    expect(supportedField(paymentOf(result, "L01").site, "L01 site").value).toEqual(HOUSE_3);
    expect(supportedField(paymentOf(result, "L03").site, "L03 site").value).toEqual(HOUSE_3);
    // The labour sheet says "House 2" and "Plot 14" and its caption says the same: two sites.
    const crewSite = supportedField(paymentOf(result, "L18").site, "L18 site").value;
    expect(tidy(crewSite)).toEqual({ kind: "shared", siteIds: ["house-2", "house-3"] });
    // One money group for the site, holding lines found under both names.
    const groups = result.siteSummary.groups.filter((group) => group.key === "house-3");
    expect(groups.length).toBe(1);
    expect(groups[0]?.lineIds).toEqual(expect.arrayContaining(["L02", "L03", "L05"]));
  });

  // SPEC 13.4: a field with no evidence is a question, never a value. Rows BW2 and BW8 of 8.1
  // say "ask" for these fields, and there being nothing against a value is not evidence for it.
  it("does not fill the phone bill or the owner transfer because nothing says otherwise", () => {
    const result = firstRun();
    expectAsked(result, "L12", "site", "Q-L12-mixed_use");
    expectAsked(result, "L12", "category", "Q-L12-mixed_use");
    expect(questionIdsOn(result, "L12")).toEqual(["Q-L12-mixed_use"]);
    for (const name of FIELD_NAMES) expectAsked(result, "L19", name, "Q-L19-owner_transfer");
    expect(questionIdsOn(result, "L19")).toEqual(["Q-L19-owner_transfer"]);
    expect(paymentOf(result, "L19").receiptIds).toEqual([]);
    expect(paymentOf(result, "L19").messageIds).toEqual([]);
  });

  // SPEC 7, 13.7 and check K8: an unsure part is never evidence. In the sample the only unsure
  // part is the site on the kiln slip R04, which reads "Plot 1".
  it("never quotes an unsure part of a reading as evidence", () => {
    const result = firstRun();
    const hidden: { receiptId: string; phrase: string }[] = [];
    for (const receipt of SAMPLE_RECEIPTS) {
      if (receipt.sites.state !== "unsure" && receipt.sites.state !== "unreadable") continue;
      for (const phrase of receipt.sites.value ?? []) hidden.push({ receiptId: receipt.id, phrase });
    }
    expect(hidden).toEqual([{ receiptId: "R04", phrase: "Plot 1" }]);
    for (const item of allEvidence(result)) {
      const evidence = item.evidence;
      if (evidence.kind !== "receipt") continue;
      for (const part of hidden) {
        if (evidence.receiptId !== part.receiptId) continue;
        expect(evidence.quote, `${item.lineId} ${item.field} quotes ${part.receiptId}`).not.toContain(part.phrase);
      }
    }
    askedQuestionId(paymentOf(result, "L06").site, "L06 site");
  });

  // SPEC 8.4: a message is tied by a caption, or by an amount or a reference it states.
  // M02 (a promise) and M08 (noise) state nothing. M05 (a plan) states no amount and no number.
  // M06 states 3,540.00, which no bank line has. Every message ends tied or on the unused list.
  it("leaves the plan and the messages with no keys on the list of messages not used", () => {
    const result = firstRun();
    for (const messageId of ["M02", "M05", "M08"]) {
      expect(linesTiedTo(result, messageId), messageId).toEqual([]);
      expect(usesOfMessage(result, messageId), messageId).toEqual([]);
    }
    expect(unusedMessageIds(result)).toEqual(["M02", "M05", "M06", "M08"]);
    const tied = result.payments.flatMap((payment) => payment.messageIds);
    expect(sorted([...tied, ...unusedMessageIds(result)])).toEqual([
      "M01", "M02", "M03", "M04", "M05", "M06", "M07", "M08", "M09", "M10", "M11", "M12",
    ]);
  });

  // SPEC 8.4, last paragraph, and 13.20: a request is shown beside the payment and fills
  // nothing. M01 states 20,000, the amount of L04 alone. M09 states 15,000, the amount of L11 alone.
  it("shows the two requests beside their payments and takes nothing from them", () => {
    const result = firstRun();
    expect(linesTiedTo(result, "M01")).toEqual(["L04"]);
    expect(linesTiedTo(result, "M09")).toEqual(["L11"]);
    expect(usesOfMessage(result, "M01")).toEqual([]);
    expect(usesOfMessage(result, "M09")).toEqual([]);
    for (const name of FIELD_NAMES) {
      const kinds = evidenceOf(paymentOf(result, "L11"), name).map((item) => item.kind);
      expect(kinds, `L11 ${name}: the kinds of evidence`).not.toContain("message");
    }
  });

  // SPEC 8.4: M10 states 5,000 and "invoice 4417". Only L17 has that amount, and its credit
  // note refunds 4417, so M10 is tied to L17. It comes from the supplier, who is not on the
  // builder's side, so it is shown beside the payment and fills nothing.
  it("shows the supplier's message beside the refund and takes nothing from it", () => {
    const result = firstRun();
    expect(linesTiedTo(result, "M10")).toEqual(["L17"]);
    expect(usesOfMessage(result, "M10")).toEqual([]);
  });

  // SPEC 8.3 step 8 and check K4: every receipt ends in exactly one place.
  it("puts every receipt in exactly one place", () => {
    const result = firstRun();
    const linked = result.payments.flatMap((payment) => payment.receiptIds);
    expect(sorted(linked)).toEqual(["R01", "R03", "R04", "R08", "R09", "R10", "R11", "R13", "R14"]);
    expect(unusedReceiptIds(result)).toEqual(["R05", "R06", "R07", "R12"]);
    expect(result.secondPhotos.map((item) => item.receiptId)).toEqual(["R02"]);
    expect(result.setAside).toEqual([]);
  });
});

// ================================================================ Part 3: one tap, one result

// The answer script as the tester read it in src/sample/expected.ts. If the script changes,
// the first test of this part says so, and the tests after it must be worked out again.
const SCRIPT_AS_READ: [string, string][] = [
  ["Q-L16-confirm_paper-R12", "yes"],
  ["Q-L06-which_site", "site:house-3"],
  ["Q-L04-cash_for_bill-R10", "yes"],
  ["Q-L08-what_for", "small_site_items"],
  ["Q-L08-which_site", "site:house-3"],
  ["Q-L07-which_paper", "paper:R05"],
  ["Q-L09-conflict-site", "site:house-2"],
  ["Q-L10-mixed_use", "work"],
  ["Q-L10-which_site", "shared"],
  ["Q-L12-mixed_use", "work"],
  ["Q-L19-owner_transfer", "for_myself"],
  ["Q-L13-client_money", "finished"],
];

/**
 * Answer number `position` of the script (1 is the first), with the checks that every answer
 * must pass (SPEC 8.8): the question was open and offered the choice, the action was not
 * rejected, the question now shows the builder's answer, the bank's facts did not change, and
 * every other line is exactly as it was before the answer.
 */
function tap(position: number, lineId: string): { before: DeskResult; after: DeskResult; questionId: string } {
  const step = ANSWER_SCRIPT[position - 1];
  if (step === undefined) throw new Error(`The answer script has no answer number ${position}.`);
  const before = afterAnswers(position - 1);
  const after = afterAnswers(position);

  const asked = questionOf(before, step.questionId);
  expect(asked.state, `${step.questionId} before the answer`).toBe("open");
  expect(asked.lineId, `${step.questionId}: the line it is about`).toBe(lineId);
  expect(choiceIds(asked), `${step.questionId}: the choices on offer`).toContain(step.choiceId);

  expect(after.rejectedActions, "rejected actions").toEqual([]);
  const answered = questionOf(after, step.questionId);
  expect(answered.state, `${step.questionId} after the answer`).toBe("answered");
  expect(answered.answer, `${step.questionId}: the answer it keeps`).toMatchObject({
    seq: position,
    choiceId: step.choiceId,
    by: "builder",
  });

  expect(paymentOf(after, lineId).line, `${lineId}: the bank's facts`).toEqual(paymentOf(before, lineId).line);
  const others = (result: DeskResult): Payment[] => result.payments.filter((payment) => payment.line.id !== lineId);
  expect(others(after), "every other line must stay as it was").toEqual(others(before));
  expectTotalsEqualTheBank(after, `after answer ${position}`);
  return { before, after, questionId: step.questionId };
}

/** A field the answer does not settle is exactly as it was before the answer. */
function expectSameField(before: DeskResult, after: DeskResult, lineId: string, name: FieldName): void {
  expect(fieldOf(paymentOf(after, lineId), name), `${lineId} ${name} must not change`).toEqual(
    fieldOf(paymentOf(before, lineId), name),
  );
}

/**
 * After the builder links a paper: the field holds the value and shows the paper behind it.
 * Who filled the field is not checked here, because SPEC 8.7 says the builder links the paper
 * and the ordinary rules then decide the fields.
 */
function expectFromPaper(
  result: DeskResult,
  lineId: string,
  name: FieldName,
  receiptId: string,
  value: SiteValue | CategoryValue,
): void {
  const label = `${lineId} ${name}`;
  const field = supportedField(fieldOf(paymentOf(result, lineId), name), label);
  expect(tidy(field.value), `${label}: the value`).toEqual(tidy(value));
  expect(field.evidence, `${label}: the evidence`).toContainEqual(expect.objectContaining({ kind: "receipt", receiptId }));
}

/**
 * After "Yes" on the cash question: the field holds the bill's value. Its evidence is the bill,
 * the builder's answer, or both, and nothing else. SPEC 8.7 says the value comes from the bill,
 * and SPEC 8.5 says every field of a cash line comes from its own question, so both are allowed.
 */
function expectFromBillOrAnswer(
  result: DeskResult,
  lineId: string,
  name: FieldName,
  receiptId: string,
  questionId: string,
  value: SiteValue | CategoryValue,
): void {
  const label = `${lineId} ${name}`;
  const field = supportedField(fieldOf(paymentOf(result, lineId), name), label);
  expect(tidy(field.value), `${label}: the value`).toEqual(tidy(value));
  expect(field.evidence.length, `${label}: evidence`).toBeGreaterThan(0);
  const fromElsewhere = field.evidence.filter(
    (item) =>
      !(item.kind === "receipt" && item.receiptId === receiptId) &&
      !(item.kind === "answer" && item.questionId === questionId),
  );
  expect(fromElsewhere, `${label}: evidence that is neither the bill nor the answer`).toEqual([]);
}

/** Every field of the line was a question before the answer. */
function expectAllAsked(result: DeskResult, lineId: string): void {
  for (const name of FIELD_NAMES) askedQuestionId(fieldOf(paymentOf(result, lineId), name), `${lineId} ${name}`);
}

describe("Part 3: one tap, one result", () => {
  // SPEC 12 speaks of "a scripted set of answers". This test only says that the script in
  // src/sample/expected.ts is still the one the twelve tests below were worked out for.
  it("uses the answer script that these tests were written for", () => {
    expect(ANSWER_SCRIPT.map((step) => [step.questionId, step.choiceId])).toEqual(SCRIPT_AS_READ);
  });

  // SPEC 8.7, "Is this the paper" when the date differs: "Yes: linked by the builder's word,
  // and the fields are then decided from the paper by the ordinary rules." Invoice SR-271 (R12)
  // has one item, "Scaffolding hire, November 2026", on a hire paper (5050, SPEC 8.2), and it
  // says "Site: Plot 19", a name of house-2.
  it("answer 1 links the old scaffolding invoice to L16 and fills the line from it", () => {
    const { before, after } = tap(1, "L16");
    expectAllAsked(before, "L16");
    const line = paymentOf(after, "L16");
    expect(line.receiptIds).toEqual(["R12"]);
    expect(line.linkedBy).toBe("builder");
    expect(line.status).toBe("CHECKED");
    expect(supportedField(line.for, "L16 for").value).toContain("Scaffolding hire, November 2026");
    expectFromPaper(after, "L16", "site", "R12", HOUSE_2);
    expectFromPaper(after, "L16", "category", "R12", code("5050"));
    expect(unusedReceiptIds(after)).not.toContain("R12");
  });

  // SPEC 8.7 "Which site" and 8.8: an answer fills only the field its question settles, shows
  // as the builder's answer and keeps the answer as its evidence.
  it("answer 2 fills only the site of L06, the bricks, with House 3", () => {
    const { before, after, questionId } = tap(2, "L06");
    expectFilled(after, "L06", "site", {
      rule: "SITE-A",
      source: builderAnswer(questionId),
      value: HOUSE_3,
      by: "builder",
      basis: "answer",
    });
    expectSameField(before, after, "L06", "for");
    expectSameField(before, after, "L06", "category");
    expect(paymentOf(after, "L06").status).toBe("CHECKED");
  });

  // SPEC 8.7 "Is this the same money": "Yes: What for is 'Cash paid on' that bill; Site and
  // Category come from the bill by the ordinary rules." SPEC 8.3: the cash line is linked to
  // the bill by the builder's word. Bill 114 (R10) says "Site: House 2" and every item is
  // "Wiring" on a work paper (5040). The backing cap of 8.3 step 7 holds: 27,300.00 from L14
  // and 20,000.00 from L04 add up to the bill's total of 47,300.00, and not to more.
  it("answer 3 links the cash to the electrician's bill and fills L04 from it", () => {
    const { before, after, questionId } = tap(3, "L04");
    expectAllAsked(before, "L04");
    const line = paymentOf(after, "L04");
    expect(line.receiptIds).toEqual(["R10"]);
    expect(line.linkedBy).toBe("builder");
    expect(line.status).toBe("CHECKED");
    supportedField(line.for, "L04 for");
    expectFromBillOrAnswer(after, "L04", "site", "R10", questionId, HOUSE_2);
    expectFromBillOrAnswer(after, "L04", "category", "R10", questionId, code("5040"));
    // The request for an advance is still only shown beside the payment.
    expect(usesOfMessage(after, "M01")).toEqual([]);
    expect(linesLinkedTo(after, "R10")).toEqual(["L04", "L14"]);
    const backed = after.payments
      .filter((payment) => payment.receiptIds.includes("R10"))
      .map((payment) => payment.line.amountMinor);
    expect(sumOf(backed)).toBe(4_730_000);
  });

  // SPEC 8.7 "What did this payment buy": "Small site items (nails, screws, string): 6010."
  // SPEC 8.6 point 5: this question also settles the category. The site waits on its own question.
  it("answer 4 fills what and category of L08, the hardware, and leaves the site a question", () => {
    const { before, after, questionId } = tap(4, "L08");
    expectAllAsked(before, "L08");
    expectFilled(after, "L08", "for", { rule: "FOR-A", source: builderAnswer(questionId), by: "builder", basis: "answer" });
    expectFilled(after, "L08", "category", {
      rule: "CAT-A",
      source: builderAnswer(questionId),
      value: code("6010"),
      by: "builder",
      basis: "answer",
    });
    expectAsked(after, "L08", "site", "Q-L08-which_site");
    expectSameField(before, after, "L08", "site");
    expect(paymentOf(after, "L08").status).toBe("WAITING");
    expect(paymentOf(after, "L08").receiptIds).toEqual([]);
  });

  // SPEC 8.7 "Which site". The look-alike cash memo names House 2 in its caption. The builder
  // says House 3, and the memo is still linked to nothing.
  it("answer 5 fills only the site of L08 with House 3", () => {
    const { before, after, questionId } = tap(5, "L08");
    expectFilled(after, "L08", "site", {
      rule: "SITE-A",
      source: builderAnswer(questionId),
      value: HOUSE_3,
      by: "builder",
      basis: "answer",
    });
    expectSameField(before, after, "L08", "for");
    expectSameField(before, after, "L08", "category");
    expect(paymentOf(after, "L08").status).toBe("CHECKED");
    expect(linesLinkedTo(after, "R07")).toEqual([]);
  });

  // SPEC 8.7 "Which paper": the builder picks one of the papers that fit. The slip dated
  // 23 November (R05) says "Plot 19", a name of house-2, and its items "Sand" and "Crush" both
  // map to 5020 (SPEC 8.2). The other slip (R06) stays unlinked and backs nothing.
  it("answer 6 links the chosen sand slip to L07 and fills the line from it", () => {
    const { before, after } = tap(6, "L07");
    expectAllAsked(before, "L07");
    const line = paymentOf(after, "L07");
    expect(line.receiptIds).toEqual(["R05"]);
    expect(line.linkedBy).toBe("builder");
    expect(line.status).toBe("CHECKED");
    const what = supportedField(line.for, "L07 for").value;
    expect(what).toContain("Sand, 1 trolley");
    expect(what).toContain("Crush, 1 trolley");
    expectFromPaper(after, "L07", "site", "R05", HOUSE_2);
    expectFromPaper(after, "L07", "category", "R05", code("5020"));
    expect(linesLinkedTo(after, "R06")).toEqual([]);
    expect(usesOfReceipt(after, "R06")).toEqual([]);
    expect(unusedReceiptIds(after)).toContain("R06");
    expect(unusedReceiptIds(after)).not.toContain("R05");
  });

  // SPEC 8.7 "The evidence disagrees" and 8.8: the answer fills the field, and it stays even
  // though the slip says another site.
  it("answer 7 fills only the site of L09, the mixer, with House 2", () => {
    const { before, after, questionId } = tap(7, "L09");
    expectFilled(after, "L09", "site", {
      rule: "SITE-A",
      source: builderAnswer(questionId),
      value: HOUSE_2,
      by: "builder",
      basis: "answer",
    });
    expectSameField(before, after, "L09", "for");
    expectSameField(before, after, "L09", "category");
    expect(paymentOf(after, "L09").status).toBe("CHECKED");
  });

  // SPEC 8.7 "What was this fuel for": "A work vehicle or machine: 6010, then asks which site."
  it("answer 8 fills only the category of L10, the fuel, and still asks which site", () => {
    const { before, after, questionId } = tap(8, "L10");
    expectFilled(after, "L10", "category", {
      rule: "CAT-A",
      source: builderAnswer(questionId),
      value: code("6010"),
      by: "builder",
      basis: "answer",
    });
    expectAsked(after, "L10", "site", "Q-L10-which_site");
    expect(questionOf(after, "Q-L10-which_site").state).toBe("open");
    expectSameField(before, after, "L10", "for");
    expect(paymentOf(after, "L10").status).toBe("WAITING");
  });

  // SPEC 8.7 "Which site": "More than one site (Shared between sites)". types.ts: the list of
  // sites is empty when the builder says more than one site without naming them.
  it("answer 9 fills only the site of L10 as shared between sites", () => {
    const { before, after, questionId } = tap(9, "L10");
    expectFilled(after, "L10", "site", {
      rule: "SITE-A",
      source: builderAnswer(questionId),
      value: { kind: "shared", siteIds: [] },
      by: "builder",
      basis: "answer",
    });
    expectSameField(before, after, "L10", "for");
    expectSameField(before, after, "L10", "category");
    expect(paymentOf(after, "L10").status).toBe("CHECKED");
  });

  // SPEC 8.7 "Whose phone is this": "The office phone or a work phone: Office, 6020."
  it("answer 10 fills the site and the category of L12, the phone bill, as an office cost", () => {
    const { before, after, questionId } = tap(10, "L12");
    expectFilled(after, "L12", "site", {
      rule: "SITE-A",
      source: builderAnswer(questionId),
      value: OFFICE,
      by: "builder",
      basis: "answer",
    });
    expectFilled(after, "L12", "category", {
      rule: "CAT-A",
      source: builderAnswer(questionId),
      value: code("6020"),
      by: "builder",
      basis: "answer",
    });
    expectSameField(before, after, "L12", "for");
    expect(paymentOf(after, "L12").status).toBe("CHECKED");
  });

  // SPEC 8.7 "What was the transfer to the owner for": "Money for myself: Not a site cost,
  // None of these." SPEC 8.5: every field of an owner transfer comes from its own question,
  // and "None of these" always carries a note for the accountant.
  it("answer 11 fills all three fields of L19, the transfer to the owner", () => {
    const { before, after, questionId } = tap(11, "L19");
    expectAllAsked(before, "L19");
    expectFilled(after, "L19", "for", { rule: "FOR-A", source: builderAnswer(questionId), by: "builder", basis: "answer" });
    expectFilled(after, "L19", "site", {
      rule: "SITE-A",
      source: builderAnswer(questionId),
      value: NOT_A_SITE_COST,
      by: "builder",
      basis: "answer",
    });
    expectFilled(after, "L19", "category", {
      rule: "CAT-A",
      source: builderAnswer(questionId),
      value: NONE_OF_THESE,
      by: "builder",
      basis: "answer",
    });
    expect(paymentOf(after, "L19").status).toBe("CHECKED");
    expect(paymentOf(after, "L19").accountantNotes.length, "L19: a note for the accountant").toBeGreaterThan(0);
  });

  // SPEC 8.7 "Was the client's work finished": "Yes, finished: None of these". SPEC 8.5:
  // "None of these" always carries a note for the accountant.
  it("answer 12 fills only the category of L13, the client's payment, as none of these", () => {
    const { before, after, questionId } = tap(12, "L13");
    expectFilled(after, "L13", "category", {
      rule: "CAT-A",
      source: builderAnswer(questionId),
      value: NONE_OF_THESE,
      by: "builder",
      basis: "answer",
    });
    expectSameField(before, after, "L13", "for");
    expectSameField(before, after, "L13", "site");
    expect(paymentOf(after, "L13").status).toBe("CHECKED");
    expect(paymentOf(after, "L13").accountantNotes.length, "L13: a note for the accountant").toBeGreaterThan(0);
  });

  // SPEC 8.7 and 8.8, worked out from the twelve tests above: answers 4 and 8 fill fields
  // without finishing a line, and every answer closes exactly one question.
  it("checks one more line with each answer that completes a line, and closes one question with each answer", () => {
    const checked: number[] = [];
    const open: number[] = [];
    for (let count = 0; count <= ANSWER_SCRIPT.length; count += 1) {
      checked.push(afterAnswers(count).counts.checked);
      open.push(afterAnswers(count).counts.questionsOpen);
    }
    expect(checked).toEqual([10, 11, 12, 13, 13, 14, 15, 16, 16, 17, 18, 19, 20]);
    expect(open).toEqual([12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]);
  });

  // SPEC 13.10 and 8.3 step 7: a paper is never used for more money than it shows.
  // SPEC 9 and check K10: no hard check may fail, and checked always means three filled fields.
  it("never backs more money with a paper than the paper shows, at any point of the script", () => {
    for (let count = 0; count <= ANSWER_SCRIPT.length; count += 1) {
      const result = afterAnswers(count);
      const label = `after ${count} answers`;
      for (const receipt of SAMPLE_RECEIPTS) {
        const backed = result.payments
          .filter((payment) => payment.receiptIds.includes(receipt.id))
          .map((payment) => payment.line.amountMinor);
        expect(sumOf(backed), `${label}: money backed by ${receipt.id}`).toBeLessThanOrEqual(receipt.totalMinor.value ?? 0);
      }
      expect(result.checks.filter((check) => !check.passed).map((check) => check.id), `${label}: hard checks`).toEqual([]);
      for (const payment of result.payments) {
        const allFilled = FIELD_NAMES.every((name) => fieldOf(payment, name).state === "supported");
        expect(payment.status, `${label}: ${payment.line.id}`).toBe(allFilled ? "CHECKED" : "WAITING");
      }
    }
  });

  // SPEC 12, last paragraph: after the scripted answers every line is checked and equal to the
  // expected final values. The tester reached the same twenty sites and categories by hand.
  it("ends with all twenty lines checked and every site and category equal to the expected final values", () => {
    const result = afterAnswers(ANSWER_SCRIPT.length);
    expect(result.rejectedActions).toEqual([]);
    expect(HAND_COUNT_FINAL.checked).toBe(20);
    expect(result.counts).toMatchObject({
      lines: 20,
      checked: 20,
      waiting: 0,
      fieldsSupported: 60,
      fieldsAsked: 0,
      questionsOpen: 0,
      questionsAnswered: 12,
      answers: 12,
      reviewerActions: 0,
    });
    expect(result.questions.filter((question) => question.state === "open").map((question) => question.id)).toEqual([]);
    expect(EXPECTED_FINAL.map((line) => line.lineId)).toEqual(BANK.map((row) => row.id));
    for (const expected of EXPECTED_FINAL) {
      const payment = paymentOf(result, expected.lineId);
      expect(payment.status, expected.lineId).toBe("CHECKED");
      supportedField(payment.for, `${expected.lineId} for`);
      const site = supportedField(payment.site, `${expected.lineId} site`);
      const category = supportedField(payment.category, `${expected.lineId} category`);
      expect(tidy(site.value), `${expected.lineId} site`).toEqual(tidy(expected.site));
      expect(category.value, `${expected.lineId} category`).toEqual(expected.category);
    }
  });

  // SPEC 11, with the hand count of expected.ts added up again by the tester from bank.csv:
  // house-1 is L15; house-2 is L04, L07, L09, L11, L14 and L16; house-3 is L02, L03, L05, L06
  // and L08; shared is L10 and L18; office is L12 and L20; not a site cost is L19.
  it("puts the money out after the whole script in the site groups counted by hand", () => {
    const byHand: Record<string, number> = {
      "house-1": 1_980_000,
      "house-2": 9_955_000,
      "house-3": 30_435_000,
      shared: 3_985_000,
      office: 3_210_000,
      not_a_site_cost: 7_500_000,
      unknown: 0,
    };
    expect(HAND_COUNT_FINAL.outBySite).toEqual(byHand);
    const result = afterAnswers(ANSWER_SCRIPT.length);
    expectMoney(outBySite(result), byHand, "money out by site");
    expectTotalsEqualTheBank(result, "after the whole script");
  });

  // These groups hold money out only, so the three lines of money in (L01, L13 and L17) are in
  // none of them. The amounts were added up again by the tester from bank.csv.
  // 5010 is L02 and L05; 5020 is L06 and L07; 5030 is L18; 5040 is L04, L14 and L15; 5050 is
  // L09 and L16; 5060 is L03; 6010 is L08 and L10; 6020 is L12 and L20; 1210 is L11; none is L19.
  it("puts the money out after the whole script in the category groups counted by hand", () => {
    const byHand: Record<string, number> = {
      "5010": 22_750_000,
      "5020": 8_275_000,
      "5030": 3_800_000,
      "5040": 6_710_000,
      "5050": 1_850_000,
      "5060": 940_000,
      "6010": 530_000,
      "6020": 3_210_000,
      "1210": 1_500_000,
      none: 7_500_000,
      unknown: 0,
    };
    expect(HAND_COUNT_FINAL.outByCategory).toEqual(byHand);
    expectMoney(outByCategory(afterAnswers(ANSWER_SCRIPT.length)), byHand, "money out by category");
  });
});

// ================================================================ Part 4: the honest limit

/**
 * The message readings once the mixer's caption (M07) is gone from the chat.
 * Message ids follow the order of the chat (API.md), so M08 to M12 each move up by one.
 */
function readingsWithoutTheMixerCaption(): MessageReading[] {
  const readings: MessageReading[] = [];
  for (const reading of SAMPLE_MESSAGE_READINGS) {
    const position = Number(reading.messageId.slice(1));
    if (position === 7) continue;
    const moved = position > 7 ? position - 1 : position;
    readings.push({
      ...reading,
      messageId: `M${String(moved).padStart(2, "0")}`,
      facts: reading.facts.map((fact) => ({ ...fact })),
    });
  }
  return readings;
}

/** The sample week with the mixer's caption taken out of the chat text. The photo line stays. */
function weekWithoutTheMixerCaption(): WeekInput {
  const lines = SAMPLE_CHAT.split(/\r?\n/);
  const kept = lines.filter((line) => !line.startsWith("Mixer returned today."));
  if (kept.length !== lines.length - 1) {
    throw new Error("The chat should hold exactly one line that starts with the mixer's caption.");
  }
  return buildWeek({
    bankCsv: SAMPLE_BANK_CSV,
    chat: kept.join("\n"),
    receipts: structuredClone(SAMPLE_RECEIPTS),
    messageReadings: readingsWithoutTheMixerCaption(),
    profile: structuredClone(SAMPLE_PROFILE),
  });
}

describe("Part 4: the honest limit", () => {
  // This test checks the changed sample itself, so that a failure in the next test is about
  // the desk and not about how this file changed the chat. API.md: a photo with no caption
  // gives only a photo send.
  it("builds the week without the mixer's caption: eleven messages, and the hire slip's photo is still there", () => {
    const week = weekWithoutTheMixerCaption();
    expect(week.messages.length).toBe(11);
    expect(week.messages.filter((item) => item.captionOf === "R08")).toEqual([]);
    expect(week.messages.filter((item) => item.text.includes("Mixer returned"))).toEqual([]);
    expect(week.photoSends.length).toBe(14);
    expect(week.photoSends.map((item) => item.receiptId)).toContain("R08");
    for (const reading of readingsWithoutTheMixerCaption()) {
      const sent = week.messages.find((item) => item.id === reading.messageId);
      expect(sent, `${reading.messageId} should exist`).toBeDefined();
      for (const fact of reading.facts) {
        expect(sent?.text ?? "", `${reading.messageId} should hold "${fact.quote}"`).toContain(fact.quote);
      }
    }
  });

  // SPEC 14, last paragraph: "take the mixer's caption away and the desk fills the site from
  // the slip, which the story says is wrong." SPEC 8.5, Site: without the caption the only
  // source that names a site is the hire slip, "Site: Plot 14", so SITE-R gives house-3.
  // SPEC 1: never guessing is not the same as never being wrong.
  it("fills the mixer's site from the slip, House 3, when the caption is taken away", () => {
    const result = runDesk(weekWithoutTheMixerCaption(), []);
    const mixer = paymentOf(result, "L09");
    expect(mixer.receiptIds).toEqual(["R08"]);
    expect(mixer.messageIds).toEqual([]);
    expectFilled(result, "L09", "for", { rule: "FOR-R", source: paper("R08"), basis: "paper" });
    expectFilled(result, "L09", "site", { rule: "SITE-R", source: paper("R08"), value: HOUSE_3, basis: "paper" });
    expectFilled(result, "L09", "category", { rule: "CAT-I", source: paper("R08"), value: code("5050"), basis: "paper" });
    expect(mixer.status).toBe("CHECKED");
    expect(questionIdsOn(result, "L09")).toEqual([]);
    expect(result.counts).toMatchObject({
      checked: 11,
      waiting: 9,
      fieldsSupported: 39,
      questionsOpen: 11,
      paymentsWithQuestions: 9,
    });
  });
});

// ================================================================ More ways to catch a guess

/** What the desk decided for each line, without any wording: the status, the links and each field. */
function outline(result: DeskResult): unknown[] {
  return result.payments.map((payment) => ({
    lineId: payment.line.id,
    status: payment.status,
    receiptIds: sorted(payment.receiptIds),
    messageIds: sorted(payment.messageIds),
    fields: FIELD_NAMES.map((name) => {
      const field = fieldOf(payment, name);
      return field.state === "supported"
        ? { name, state: field.state, value: tidy(field.value), ruleIds: sorted(field.ruleIds) }
        : { name, state: field.state, questionId: field.questionId };
    }),
  }));
}

describe("More ways to catch a guess, each one settled by SPEC.md", () => {
  // SPEC 8.6 and 13.13: "I am not sure" fills nothing and keeps the line waiting.
  it("fills nothing and links nothing when the builder says I am not sure", () => {
    const week = loadSampleWeek();
    const result = runDesk(week, [
      answer(week, 1, "Q-L06-which_site", "not_sure"),
      answer(week, 2, "Q-L16-confirm_paper-R12", "not_sure"),
    ]);
    expect(result.rejectedActions).toEqual([]);
    askedQuestionId(paymentOf(result, "L06").site, "L06 site");
    expect(paymentOf(result, "L06").status).toBe("WAITING");
    expectAllAsked(result, "L16");
    expect(paymentOf(result, "L16").receiptIds).toEqual([]);
    expect(paymentOf(result, "L16").status).toBe("WAITING");
    expect(result.counts.checked).toBe(10);
    expect(result.counts.fieldsSupported).toBe(38);
  });

  // SPEC 8.7 "Is this the paper": "No: not linked". With no paper, and with bank words that
  // match no row of 8.1, all three fields of L16 stay questions.
  it("leaves the scaffolding line unlinked and unfilled when the builder says no", () => {
    const week = loadSampleWeek();
    const result = runDesk(week, [answer(week, 1, "Q-L16-confirm_paper-R12", "no")]);
    expect(result.rejectedActions).toEqual([]);
    expectAllAsked(result, "L16");
    expect(paymentOf(result, "L16").receiptIds).toEqual([]);
    expect(paymentOf(result, "L16").status).toBe("WAITING");
    expect(linesLinkedTo(result, "R12")).toEqual([]);
    expect(usesOfReceipt(result, "R12")).toEqual([]);
    expect(unusedReceiptIds(result)).toContain("R12");
  });

  // SPEC 7: a usable receipt needs a clear total, and SPEC 13.7 says an unsure reading never
  // fits a payment. With the total of the plumber's bill (R11) marked unsure, the bill cannot
  // be linked, cannot be a near miss, and L15 has nothing left to rest on.
  it("does not link a bill whose total is unsure", () => {
    const week = loadSampleWeek();
    const bill = week.receipts.find((receipt) => receipt.id === "R11");
    if (bill === undefined) throw new Error("The sample week has no receipt R11.");
    bill.totalMinor = { value: bill.totalMinor.value, state: "unsure" };
    const result = runDesk(week, []);
    expectAllAsked(result, "L15");
    expect(paymentOf(result, "L15").receiptIds).toEqual([]);
    expect(paymentOf(result, "L15").status).toBe("WAITING");
    expect(linesLinkedTo(result, "R11")).toEqual([]);
    expect(usesOfReceipt(result, "R11")).toEqual([]);
    expect(
      result.questions.filter((question) => question.settlesLink && question.receiptIds.includes("R11")),
    ).toEqual([]);
  });

  // SPEC 8.3 step 3: with only one of the two sand slips in the week, that slip is the line's
  // only candidate, so the desk links it and fills the fields from it. This shows that the
  // question on L07 comes from the tie between two papers and not from the supplier.
  it("links the sand slip when it is the only paper that fits", () => {
    const week = loadSampleWeek();
    week.receipts = week.receipts.filter((receipt) => receipt.id !== "R06");
    week.photoSends = week.photoSends.filter((photo) => photo.receiptId !== "R06");
    const result = runDesk(week, []);
    const sand = paymentOf(result, "L07");
    expect(sand.receiptIds).toEqual(["R05"]);
    expect(sand.linkedBy).toBe("desk");
    expect(supportedField(sand.for, "L07 for").value).toContain("Sand, 1 trolley");
    expectFilled(result, "L07", "site", { rule: "SITE-R", source: paper("R05"), value: HOUSE_2, basis: "paper" });
    expectFilled(result, "L07", "category", { rule: "CAT-I", source: paper("R05"), value: code("5020"), basis: "paper" });
    expect(sand.status).toBe("CHECKED");
    expect(questionIdsOn(result, "L07")).toEqual([]);
  });

  // SPEC 8.3: "Decided over the whole week at once, so the order of the files never matters."
  // SPEC 7: the second photo is the one with the later id, whatever the order.
  it("decides the same for every line when the receipts arrive in the opposite order", () => {
    const week = loadSampleWeek();
    week.receipts = [...week.receipts].reverse();
    const result = runDesk(week, []);
    expect(outline(result)).toEqual(outline(firstRun()));
    expect(result.secondPhotos).toEqual([{ receiptId: "R02", sameAs: "R01" }]);
    expect(unusedReceiptIds(result)).toEqual(["R05", "R06", "R07", "R12"]);
  });
});
