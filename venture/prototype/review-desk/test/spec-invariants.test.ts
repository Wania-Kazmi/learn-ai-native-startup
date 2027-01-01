// Tests for the things that must be true at every moment, whatever the builder
// or the reviewer does.
//
// These tests were written from SPEC.md, API.md and the sample files only, by a
// tester who had not seen the code in src/core/. Each expected outcome was
// worked out by hand from SPEC.md, and the comment above each test names the
// section it rests on. No test looks at the wording of a question, a reason or
// a notice.
//
// How this file is laid out:
//   Part 1 has one long check, checkAlwaysTrue, and runs it on many results.
//   Part 2 replays answers: twice, late, out of order and with mistakes in them.
//   Part 3 shuffles the files of the week. The result must not change.
//   Part 4 tries what a reviewer may do, and some things a reviewer may not do.
//
// Everything in the sample week is made up. Money is a whole number of the
// smallest unit, so 3,450.00 is written 345_000.
import { describe, expect, it } from "vitest";
import { runDesk } from "../src/core/desk.ts";
import { receiptWords } from "../src/core/readings.ts";
import { ANSWER_SCRIPT } from "../src/sample/expected.ts";
import { answer, loadSampleWeek } from "../src/sample/week.ts";
import type {
  Action,
  Asked,
  BankLine,
  CorrectionBasis,
  DeskResult,
  Evidence,
  Field,
  FieldName,
  FieldValue,
  Payment,
  Question,
  ReadState,
  ReadingChanges,
  ReceiptReading,
  SiteValue,
  Supported,
  WeekInput,
} from "../src/core/types.ts";

// ---------------------------------------------------------------- small helpers

const FIELD_NAMES: FieldName[] = ["for", "site", "category"];

/** Every rule id that API.md names, under the field it may fill. */
const RULES_BY_FIELD: Record<FieldName, string[]> = {
  for: ["FOR-R", "FOR-M", "FOR-B", "FOR-A", "FOR-V"],
  site: ["SITE-B", "SITE-R", "SITE-M", "SITE-S", "SITE-N", "SITE-F", "SITE-A", "SITE-V"],
  category: ["CAT-I", "CAT-B", "CAT-F", "CAT-A", "CAT-V"],
};

/** The roles that speak for the builder (SPEC.md section 8.4). */
const BUILDER_SIDE: string[] = ["owner", "site_supervisor", "office"];

/** The money groups that are not one site (SPEC.md section 11). */
const OTHER_SITE_GROUPS: string[] = ["shared", "office", "not_a_site_cost", "unknown"];

/** What a payment can rest on (BasisClass in types.ts). */
const BASIS_CLASSES: string[] = ["paper", "message", "bank", "answer", "nothing"];

/** Stops the test with a plain sentence when something it needs is missing. */
function must<T>(value: T | undefined, what: string): T {
  if (value === undefined) {
    throw new Error(`The test expected to find ${what}, and it is missing.`);
  }
  return value;
}

function sum(amounts: number[]): number {
  return amounts.reduce((total, amount) => total + amount, 0);
}

function paymentOf(result: DeskResult, lineId: string): Payment {
  return must(
    result.payments.find((payment) => payment.line.id === lineId),
    `the payment for bank line ${lineId}`,
  );
}

function questionOf(result: DeskResult, questionId: string): Question {
  return must(
    result.questions.find((question) => question.id === questionId),
    `the question ${questionId}`,
  );
}

function fieldOf(payment: Payment, name: FieldName): Field<FieldValue> {
  if (name === "for") return payment.for;
  if (name === "site") return payment.site;
  return payment.category;
}

/** The field as a supported field. The test stops here when it is a question. */
function supportedOf<V>(field: Field<V>, what: string): Supported<V> {
  if (field.state !== "supported") {
    throw new Error(`${what} should be supported, and it is a question.`);
  }
  return field;
}

/** The field as a question. The test stops here when it holds a value. */
function askedOf<V>(field: Field<V>, what: string): Asked {
  if (field.state !== "question") {
    throw new Error(`${what} should be a question, and it holds a value.`);
  }
  return field;
}

/** The ids of the lines that are Checked, in the bank's order. */
function checkedIds(result: DeskResult): string[] {
  return result.payments.filter((payment) => payment.status === "CHECKED").map((payment) => payment.line.id);
}

/**
 * What the desk decided for each line, without the evidence behind it.
 * A field that is a question shows as null. Two results can be compared value
 * by value with this, even when the answers behind them carry different numbers.
 */
function decisions(result: DeskResult): unknown[] {
  const valueOf = (field: Field<FieldValue>): FieldValue | null => (field.state === "supported" ? field.value : null);
  return result.payments.map((payment) => ({
    lineId: payment.line.id,
    status: payment.status,
    for: valueOf(payment.for),
    site: valueOf(payment.site),
    category: valueOf(payment.category),
  }));
}

/** The value texts a reviewer sees on a line: what an "accept" action carries. */
function seenTexts(payment: Payment): Partial<Record<FieldName, string>> {
  const seen: Partial<Record<FieldName, string>> = {};
  for (const name of FIELD_NAMES) {
    const field = fieldOf(payment, name);
    if (field.state === "supported") seen[name] = field.text;
  }
  return seen;
}

/** True when the words hold the phrase as whole tokens, in order (SPEC.md section 6). */
function hasPhrase(words: string, phrase: string[]): boolean {
  const tokens = words
    .toUpperCase()
    .split(/[^A-Z0-9]+/)
    .filter((token) => token.length > 0);
  for (let start = 0; start + phrase.length <= tokens.length; start += 1) {
    if (phrase.every((word, offset) => tokens[start + offset] === word)) return true;
  }
  return false;
}

// ---------------------------------------------------------------- actions

/** The builder's scripted answers, numbered 1, 2, 3 in the order of the script. */
function scriptActions(week: WeekInput, count: number = ANSWER_SCRIPT.length): Action[] {
  return ANSWER_SCRIPT.slice(0, count).map((step, index) => answer(week, index + 1, step.questionId, step.choiceId));
}

/** A fingerprint that cannot be this week's. */
function otherFingerprint(week: WeekInput): string {
  return `${week.bank.fingerprint} (another week)`;
}

/** The parts every reviewer action shares. */
function reviewerAction(week: WeekInput, seq: number) {
  return { seq, fingerprint: week.bank.fingerprint, by: "reviewer" as const };
}

function acceptLine(week: WeekInput, seq: number, lineId: string, seen: Partial<Record<FieldName, string>>): Action {
  return { ...reviewerAction(week, seq), type: "accept", lineId, seen };
}

function correct(
  week: WeekInput,
  seq: number,
  lineId: string,
  field: FieldName,
  value: FieldValue,
  basis: CorrectionBasis,
): Action {
  return { ...reviewerAction(week, seq), type: "correct", lineId, field, value, basis };
}

function askBuilder(week: WeekInput, seq: number, lineId: string, field: FieldName): Action {
  return { ...reviewerAction(week, seq), type: "ask", lineId, field };
}

function reopen(week: WeekInput, seq: number, lineId: string, field: FieldName): Action {
  return { ...reviewerAction(week, seq), type: "reopen", lineId, field };
}

function link(week: WeekInput, seq: number, lineId: string, receiptId: string): Action {
  return { ...reviewerAction(week, seq), type: "link", lineId, receiptId };
}

function unlink(week: WeekInput, seq: number, receiptId: string): Action {
  return { ...reviewerAction(week, seq), type: "unlink", receiptId };
}

function setAside(week: WeekInput, seq: number, evidenceId: string): Action {
  return { ...reviewerAction(week, seq), type: "set_aside", evidenceId };
}

function putBack(week: WeekInput, seq: number, evidenceId: string): Action {
  return { ...reviewerAction(week, seq), type: "put_back", evidenceId };
}

function fixReading(week: WeekInput, seq: number, receiptId: string, changes: ReadingChanges): Action {
  return { ...reviewerAction(week, seq), type: "fix_reading", receiptId, changes };
}

/** The rejected actions are exactly the ones with these numbers, and each says why. */
function expectRejected(result: DeskResult, seqs: number[]): void {
  const listed = result.rejectedActions.map((rejected) => rejected.seq).sort((a, b) => a - b);
  expect(listed, "The rejected actions are listed by their number.").toEqual(seqs);
  for (const rejected of result.rejectedActions) {
    expect(rejected.why.trim().length, `Rejected action ${rejected.seq} says why.`).toBeGreaterThan(0);
  }
}

/** A rejected action changes nothing: every decision and every list is as it was. */
function expectNothingChanged(result: DeskResult, before: DeskResult): void {
  expect(result.payments).toEqual(before.payments);
  expect(result.questions).toEqual(before.questions);
  expect(result.secondPhotos).toEqual(before.secondPhotos);
  expect(result.unusedReceipts).toEqual(before.unusedReceipts);
  expect(result.unusedMessages).toEqual(before.unusedMessages);
  expect(result.setAside).toEqual(before.setAside);
  expect(result.siteSummary).toEqual(before.siteSummary);
}

// ---------------------------------------------------------------- shuffling

/** A small seeded random number generator (mulberry32), so a failing order can be run again. */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = state;
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/** A shuffled copy. The list it is given is left alone. */
function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const copy = [...items];
  for (let last = copy.length - 1; last > 0; last -= 1) {
    const pick = Math.floor(random() * (last + 1));
    const moved = copy[last] as T;
    copy[last] = copy[pick] as T;
    copy[pick] = moved;
  }
  return copy;
}

/** The sample week with its receipts, messages, photos and message readings in another order. */
function shuffledWeek(seed: number): WeekInput {
  const random = mulberry32(seed);
  const week = loadSampleWeek();
  week.receipts = shuffled(week.receipts, random);
  week.messages = shuffled(week.messages, random);
  week.photoSends = shuffled(week.photoSends, random);
  week.messageReadings = shuffled(week.messageReadings, random);
  return week;
}

// ---------------------------------------------------------------- Part 1: the long check
//
// checkAlwaysTrue looks at one week and one result, and asserts every item of
// SPEC.md section 13 that can be seen from those two things alone. It is made
// of the smaller checks below, one for each kind of promise. The sentence given
// to each expect() is shown only when that check fails.

/** SPEC.md section 13, items 1 and 2: every bank line once, unchanged, and the bank's own totals. */
function checkBankLines(week: WeekInput, result: DeskResult): void {
  const facts = (line: BankLine) => ({
    id: line.id,
    date: line.date,
    words: line.words,
    amountMinor: line.amountMinor,
    direction: line.direction,
  });
  expect(
    result.payments.map((payment) => facts(payment.line)),
    "Every bank line appears once, in the bank's order, with its date, words, amount and direction unchanged.",
  ).toEqual(week.bank.lines.map((line) => facts(line)));

  let outMinor = 0;
  let inMinor = 0;
  for (const payment of result.payments) {
    expect(
      Number.isInteger(payment.line.amountMinor),
      `${payment.line.id}: money is a whole number of the smallest unit.`,
    ).toBe(true);
    if (payment.line.direction === "out") outMinor += payment.line.amountMinor;
    else inMinor += payment.line.amountMinor;
  }
  expect(outMinor, "Money out equals the bank export.").toBe(week.bank.control.outMinor);
  expect(inMinor, "Money in equals the bank export.").toBe(week.bank.control.inMinor);
  expect(result.payments.length, "The number of lines equals the bank export.").toBe(week.bank.control.count);
}

/** The written parts of a reading, each with how far it can be trusted. Amounts and dates are left out. */
function writtenParts(reading: ReceiptReading): { state: ReadState; strings: string[] }[] {
  const one = (value: string | null): string[] => (value === null ? [] : [value]);
  return [
    { state: reading.title.state, strings: one(reading.title.value) },
    { state: reading.supplier.state, strings: one(reading.supplier.value) },
    { state: reading.number.state, strings: one(reading.number.value) },
    { state: reading.againstNumber.state, strings: one(reading.againstNumber.value) },
    { state: reading.sites.state, strings: reading.sites.value ?? [] },
    { state: reading.items.state, strings: (reading.items.value ?? []).map((item) => item.text) },
  ];
}

/**
 * True when the quote is found in a part of the reading that is unsure or
 * unreadable, and in no part that is clear or confirmed (SPEC.md section 7:
 * such a part is invisible to every rule and can never be evidence).
 */
function quoteIsOnlyInAHiddenPart(reading: ReceiptReading, quote: string): boolean {
  const foundIn = (states: ReadState[]): boolean =>
    writtenParts(reading).some(
      (part) => states.includes(part.state) && part.strings.some((text) => text.includes(quote)),
    );
  return foundIn(["unsure", "unreadable"]) && !foundIn(["clear", "confirmed"]);
}

/**
 * SPEC.md section 13, items 3, 7, 14 and 20: a piece of evidence names something
 * that exists, and its quote is found in its source.
 */
function checkEvidence(
  week: WeekInput,
  result: DeskResult,
  name: FieldName,
  field: Supported<FieldValue>,
  evidence: Evidence,
  where: string,
): void {
  if (evidence.kind === "receipt") {
    const receiptId = evidence.receiptId;
    const quote = evidence.quote;
    const reading = week.receipts.find((receipt) => receipt.id === receiptId);
    expect(reading, `${where}: receipt ${receiptId} is one of the week's receipts.`).toBeDefined();
    if (reading === undefined) return;
    expect(quote.length, `${where}: a quote from receipt ${receiptId} is never empty.`).toBeGreaterThan(0);
    expect(
      receiptWords(reading).some((words) => words.includes(quote)),
      `${where}: the quote "${quote}" is written on receipt ${receiptId}.`,
    ).toBe(true);
    expect(
      quoteIsOnlyInAHiddenPart(reading, quote),
      `${where}: the quote "${quote}" must not come from a part of receipt ${receiptId} that is unsure or unreadable.`,
    ).toBe(false);
    if (field.by === "desk") {
      // Section 8.5: FOR-R, SITE-R, SITE-S and CAT-I fire on a linked paper only.
      expect(
        result.payments.some((payment) => payment.receiptIds.includes(receiptId)),
        `${where}: the desk rests only on a paper that is linked to a payment (receipt ${receiptId}).`,
      ).toBe(true);
    }
    return;
  }

  if (evidence.kind === "message") {
    const messageId = evidence.messageId;
    const quote = evidence.quote;
    const message = week.messages.find((candidate) => candidate.id === messageId);
    expect(message, `${where}: message ${messageId} is one of the week's messages.`).toBeDefined();
    if (message === undefined) return;
    expect(quote.length, `${where}: a quote from message ${messageId} is never empty.`).toBeGreaterThan(0);
    expect(
      message.text.includes(quote),
      `${where}: the quote "${quote}" is found letter for letter in message ${messageId}.`,
    ).toBe(true);
    if (field.by === "desk") {
      // Section 8.4: only a tied message of kind "fact" from the builder's side can support a field.
      const reading = week.messageReadings.find((candidate) => candidate.messageId === messageId);
      expect(
        reading?.kind,
        `${where}: only a message that states something that happened can fill a field (message ${messageId}).`,
      ).toBe("fact");
      expect(
        BUILDER_SIDE,
        `${where}: only a message from the builder's side can fill a field (message ${messageId}).`,
      ).toContain(message.role);
      expect(
        result.payments.some((payment) => payment.messageIds.includes(messageId)),
        `${where}: only a message tied to a payment can fill a field (message ${messageId}).`,
      ).toBe(true);
    }
    return;
  }

  if (evidence.kind === "bank") {
    const lineId = evidence.lineId;
    const quote = evidence.quote;
    const line = week.bank.lines.find((candidate) => candidate.id === lineId);
    expect(line, `${where}: bank line ${lineId} is one of the week's lines.`).toBeDefined();
    if (line === undefined) return;
    expect(quote.length, `${where}: a quote from the bank's words is never empty.`).toBeGreaterThan(0);
    expect(
      line.words.includes(quote),
      `${where}: the quote "${quote}" is found in the bank's words of line ${lineId}.`,
    ).toBe(true);
    return;
  }

  if (evidence.kind === "answer") {
    const questionId = evidence.questionId;
    const question = result.questions.find((candidate) => candidate.id === questionId);
    expect(question, `${where}: the answered question ${questionId} stays in the list of questions.`).toBeDefined();
    if (question !== undefined) {
      expect(
        question.state,
        `${where}: a field can rest only on a question that was answered (${questionId}).`,
      ).toBe("answered");
    }
    return;
  }

  if (evidence.kind === "follows") {
    // Section 8.5, the refund rule: Site and Category follow the purchase on every run.
    const lineId = evidence.lineId;
    const followed = result.payments.find((payment) => payment.line.id === lineId);
    expect(followed, `${where}: the purchase it follows, ${lineId}, is one of the week's lines.`).toBeDefined();
    if (followed === undefined) return;
    expect(evidence.field, `${where}: a field follows the same field of the purchase.`).toBe(name);
    const theirs = fieldOf(followed, evidence.field);
    expect(theirs.state, `${where}: it can follow line ${lineId} only while that field is supported.`).toBe("supported");
    if (theirs.state === "supported") {
      expect(field.value, `${where}: a refund holds the same value as its purchase, line ${lineId}.`).toEqual(theirs.value);
    }
    return;
  }

  // What is left is the reviewer's own words. They have no source to look in.
}

/**
 * SPEC.md section 13, items 4 and 13, and check K6: a waiting field holds no
 * value, and it points at an open question that settles it.
 */
function checkWaitingField(payment: Payment, name: FieldName, field: Asked, result: DeskResult): void {
  const where = `${payment.line.id} ${name}`;
  const extras = Object.entries(field).filter(
    ([key, value]) => key !== "state" && key !== "questionId" && value !== undefined,
  );
  expect(
    extras.map(([key]) => key),
    `${where}: a question holds no value of any kind.`,
  ).toEqual([]);

  const question = result.questions.find((candidate) => candidate.id === field.questionId);
  expect(question, `${where}: its question ${field.questionId} is in the list of questions.`).toBeDefined();
  if (question === undefined) return;
  expect(["open", "not_sure"], `${where}: its question ${question.id} is still open.`).toContain(question.state);
  expect(question.settles, `${where}: its question ${question.id} settles this field.`).toContainEqual({
    lineId: payment.line.id,
    field: name,
  });
}

/** SPEC.md section 13, item 3, and check K5: a supported field has a rule, a reason and evidence. */
function checkSupportedField(
  week: WeekInput,
  result: DeskResult,
  payment: Payment,
  name: FieldName,
  field: Supported<FieldValue>,
): void {
  const where = `${payment.line.id} ${name}`;
  expect(field.ruleIds.length, `${where}: a supported field names at least one rule.`).toBeGreaterThan(0);
  for (const ruleId of field.ruleIds) {
    expect(RULES_BY_FIELD[name], `${where}: ${ruleId} is a rule of the rule book for this field.`).toContain(ruleId);
  }
  expect(field.why.trim().length, `${where}: a supported field gives its reason in words.`).toBeGreaterThan(0);
  expect(field.text.trim().length, `${where}: a supported field shows its value in words.`).toBeGreaterThan(0);
  expect(field.evidence.length, `${where}: a supported field shows at least one piece of evidence.`).toBeGreaterThan(0);
  expect(["desk", "builder", "reviewer"], `${where}: somebody filled it.`).toContain(field.by);
  expect(["paper", "message", "bank", "answer", "reviewer"], `${where}: it rests on something.`).toContain(field.basis);
  for (const evidence of field.evidence) {
    checkEvidence(week, result, name, field, evidence, where);
  }
}

/** SPEC.md check K7 and section 13, item 12: every value is one the builder's setup allows. */
function checkValues(week: WeekInput, payment: Payment): void {
  const lineId = payment.line.id;
  const siteIds = week.profile.sites.map((site) => site.id);
  const codes = week.profile.categories.map((category) => category.code);

  const what = payment.for;
  if (what.state === "supported") {
    expect(typeof what.value, `${lineId} for: the value is words.`).toBe("string");
  }

  const site = payment.site;
  if (site.state === "supported") {
    const value = site.value;
    expect(
      ["site", "office", "not_a_site_cost", "shared"],
      `${lineId} site: the value is a kind that SPEC.md allows.`,
    ).toContain(value.kind);
    if (value.kind === "site") {
      expect(siteIds, `${lineId} site: the value names one of the builder's sites.`).toContain(value.siteId);
    }
    if (value.kind === "shared") {
      for (const siteId of value.siteIds) {
        expect(siteIds, `${lineId} site: a shared cost names only the builder's sites.`).toContain(siteId);
      }
      expect(new Set(value.siteIds).size, `${lineId} site: a shared cost names each site once.`).toBe(
        value.siteIds.length,
      );
    }
    // What the desk may decide by itself (section 8.5). A refund that follows its
    // purchase is left out, because it holds whatever the purchase holds.
    if (site.by === "desk" && !site.ruleIds.includes("SITE-F")) {
      if (value.kind === "shared") {
        expect(
          value.siteIds.length,
          `${lineId} site: the desk says "shared" only when two or more sites are named.`,
        ).toBeGreaterThanOrEqual(2);
        expect(
          site.evidence.some((evidence) => evidence.kind === "receipt"),
          `${lineId} site: the desk says "shared" only when a paper names the sites.`,
        ).toBe(true);
      }
      if (value.kind === "office") {
        expect(
          hasPhrase(payment.line.words, ["OFFICE", "RENT"]),
          `${lineId} site: the desk says "office" only for the bank's words OFFICE RENT.`,
        ).toBe(true);
      }
    }
  }

  const category = payment.category;
  if (category.state === "supported") {
    const value = category.value;
    expect(["code", "none"], `${lineId} category: the value is a code or "None of these".`).toContain(value.kind);
    if (value.kind === "code") {
      expect(codes, `${lineId} category: the code is one of the builder's categories.`).toContain(value.code);
    }
    if (value.kind === "none") {
      // Section 8.5: "None of these" always carries a note, and never comes from the desk alone.
      expect(
        payment.accountantNotes.length,
        `${lineId}: "None of these" always carries a note for the accountant.`,
      ).toBeGreaterThan(0);
      if (!category.ruleIds.includes("CAT-F")) {
        expect(category.by, `${lineId} category: "None of these" never comes from the desk alone.`).not.toBe("desk");
      }
    }
  }
}

/** SPEC.md section 13, items 3, 4 and 16: each field, each line's status, and the counts that go with them. */
function checkFields(week: WeekInput, result: DeskResult): void {
  let checked = 0;
  let supportedFields = 0;
  let lookedAt = 0;

  for (const payment of result.payments) {
    let supportedHere = 0;
    for (const name of FIELD_NAMES) {
      const field = fieldOf(payment, name);
      if (field.state === "question") {
        checkWaitingField(payment, name, field, result);
      } else {
        expect(field.state, `${payment.line.id} ${name}: a field is supported or it is a question.`).toBe("supported");
        supportedHere += 1;
        checkSupportedField(week, result, payment, name, field);
      }
    }
    checkValues(week, payment);

    supportedFields += supportedHere;
    const allSupported = supportedHere === FIELD_NAMES.length;
    if (allSupported) checked += 1;
    expect(
      payment.status,
      `${payment.line.id}: a line is Checked exactly when all three fields are supported.`,
    ).toBe(allSupported ? "CHECKED" : "WAITING");

    if (payment.lookedAt) {
      lookedAt += 1;
      for (const name of FIELD_NAMES) {
        const field = fieldOf(payment, name);
        if (field.state === "supported") {
          expect(field.accepted, `${payment.line.id} ${name}: "Looked at" means a person accepted this value.`).toBe(
            true,
          );
        }
      }
    }
  }

  const lines = result.payments.length;
  expect(result.counts.lines, "The count of lines.").toBe(lines);
  expect(result.counts.checked, "The count of Checked lines.").toBe(checked);
  expect(result.counts.waiting, "The count of Waiting lines.").toBe(lines - checked);
  expect(result.counts.fieldsSupported, "The count of supported fields.").toBe(supportedFields);
  expect(result.counts.fieldsAsked, "The count of fields that are questions.").toBe(
    lines * FIELD_NAMES.length - supportedFields,
  );
  expect(result.counts.lookedAt, "The count of lines a person looked at.").toBe(lookedAt);
}

/** SPEC.md section 8.6 and check K6: the list of questions is sound. */
function checkQuestions(week: WeekInput, result: DeskResult): void {
  const rowOfLine = new Map<string, number>();
  for (const line of week.bank.lines) rowOfLine.set(line.id, line.row);
  const receiptIds = week.receipts.map((receipt) => receipt.id);

  const ids = result.questions.map((question) => question.id);
  expect(new Set(ids).size, "Every question id is used once.").toBe(ids.length);
  const numbers = result.questions.map((question) => question.number);
  expect(new Set(numbers).size, "Every question has its own number.").toBe(numbers.length);

  for (const question of result.questions) {
    const where = `Question ${question.id}`;
    expect(rowOfLine.has(question.lineId), `${where} belongs to a bank line of this week.`).toBe(true);
    expect(
      question.id.startsWith(`Q-${question.lineId}-`),
      `${where} is named after its bank line, as API.md says.`,
    ).toBe(true);
    expect(
      Number.isInteger(question.number) && question.number >= 1,
      `${where} has a number: 1, 2, 3 and so on.`,
    ).toBe(true);
    for (const receiptId of question.receiptIds) {
      expect(receiptIds, `${where} is about a receipt of this week.`).toContain(receiptId);
    }
    for (const settled of question.settles) {
      expect(rowOfLine.has(settled.lineId), `${where} settles a field of a line that exists.`).toBe(true);
      expect(FIELD_NAMES, `${where} settles one of the three fields.`).toContain(settled.field);
    }

    // Section 8.6: every question offers "I am not sure", and no choice is chosen in advance.
    const choiceIds = question.choices.map((choice) => choice.id);
    expect(new Set(choiceIds).size, `${where} offers each choice once.`).toBe(choiceIds.length);
    if (question.kind === "reviewer_decides") {
      expect(choiceIds, `${where} is a task for the reviewer, so it offers no choices.`).toEqual([]);
      expect(question.askWho, `${where} is a task for the reviewer.`).toBe("reviewer");
    } else {
      expect(choiceIds.length, `${where} offers a real choice and "I am not sure".`).toBeGreaterThanOrEqual(2);
      expect(choiceIds[choiceIds.length - 1], `${where} offers "I am not sure" as its last choice.`).toBe("not_sure");
    }
    if (question.state === "open") {
      expect(question.answer, `${where} is open, so no choice is chosen in advance.`).toBeUndefined();
    }
    if (question.state === "answered" && question.kind !== "reviewer_decides") {
      expect(question.answer, `${where} is answered, so it keeps the answer and who entered it.`).toBeDefined();
    }

    // Check K6: every open question settles a waiting field of a line that exists.
    if (question.state === "open" || question.state === "not_sure") {
      const settlesAWaitingField = question.settles.some((settled) => {
        const payment = result.payments.find((candidate) => candidate.line.id === settled.lineId);
        return payment !== undefined && fieldOf(payment, settled.field).state === "question";
      });
      expect(settlesAWaitingField, `${where} is open, so it settles a field that is still waiting.`).toBe(true);
    }
  }

  // My co-founder's change, 31 December 2026: the list is in the bank's order, and a number no longer moves
  // when a question is added, because a builder may answer by number (SPEC.md, section 10). The numbers of the
  // first run are still in the bank's order (test/spec-traps.test.ts), and test/second-look.test.ts holds the rest.
  const rowsAsListed = result.questions.map((question) => rowOfLine.get(question.lineId) ?? 0);
  expect(rowsAsListed, "Questions are listed in the bank's order.").toEqual([...rowsAsListed].sort((a, b) => a - b));
}

/**
 * SPEC.md section 8.3, items 7 and 8, and section 13, item 10: every receipt
 * ends in exactly one place, and no paper backs more money than it shows.
 */
function checkReceiptPlaces(week: WeekInput, result: DeskResult): void {
  const known = week.receipts.map((receipt) => receipt.id);

  // How much bank money is linked to each paper, over all the lines it is linked to.
  const linkedMinor = new Map<string, number>();
  for (const payment of result.payments) {
    expect(new Set(payment.receiptIds).size, `${payment.line.id}: a paper is linked to one line once.`).toBe(
      payment.receiptIds.length,
    );
    for (const receiptId of payment.receiptIds) {
      expect(known, `${payment.line.id}: the linked paper ${receiptId} is one of the week's receipts.`).toContain(
        receiptId,
      );
      linkedMinor.set(receiptId, (linkedMinor.get(receiptId) ?? 0) + payment.line.amountMinor);
    }
  }

  const secondIds = result.secondPhotos.map((second) => second.receiptId);
  const unusedIds = result.unusedReceipts.map((unused) => unused.receiptId);
  for (const ids of [secondIds, unusedIds, result.setAside]) {
    expect(new Set(ids).size, "No id is listed twice in one list.").toBe(ids.length);
  }
  for (const receiptId of [...secondIds, ...unusedIds]) {
    expect(known, `The listed receipt ${receiptId} is one of the week's receipts.`).toContain(receiptId);
  }
  for (const second of result.secondPhotos) {
    // Section 7: of two photos of one paper, the one with the later id is the second photo.
    expect(known, `The paper that ${second.receiptId} repeats is one of the week's receipts.`).toContain(second.sameAs);
    expect(second.sameAs < second.receiptId, `The second photo ${second.receiptId} has the later id.`).toBe(true);
  }
  for (const unused of result.unusedReceipts) {
    expect(unused.why.trim().length, `Receipt ${unused.receiptId} with no bank payment gives its reason.`).toBeGreaterThan(
      0,
    );
  }

  for (const reading of week.receipts) {
    const places = [
      linkedMinor.has(reading.id),
      secondIds.includes(reading.id),
      unusedIds.includes(reading.id),
      result.setAside.includes(reading.id),
    ].filter((isThere) => isThere).length;
    expect(
      places,
      `Receipt ${reading.id} is in exactly one place: linked, a second photo, with no bank payment, or set aside.`,
    ).toBe(1);

    const linked = linkedMinor.get(reading.id);
    const total = reading.totalMinor.value;
    if (linked !== undefined && total !== null) {
      expect(linked, `Receipt ${reading.id} backs no more bank money than its total.`).toBeLessThanOrEqual(total);
    }
  }
}

/** SPEC.md section 8.4: every message ends tied to one payment, or unused, or set aside. */
function checkMessagePlaces(week: WeekInput, result: DeskResult): void {
  const known = week.messages.map((message) => message.id);
  const unusedIds = result.unusedMessages.map((unused) => unused.messageId);
  expect(new Set(unusedIds).size, "No message is listed twice as unused.").toBe(unusedIds.length);
  for (const messageId of unusedIds) {
    expect(known, `The unused message ${messageId} is one of the week's messages.`).toContain(messageId);
  }
  for (const payment of result.payments) {
    expect(new Set(payment.messageIds).size, `${payment.line.id}: a message is tied to one line once.`).toBe(
      payment.messageIds.length,
    );
    for (const messageId of payment.messageIds) {
      expect(known, `${payment.line.id}: the tied message ${messageId} is one of the week's messages.`).toContain(
        messageId,
      );
    }
  }

  for (const message of week.messages) {
    const tiedTo = result.payments.filter((payment) => payment.messageIds.includes(message.id)).length;
    const places =
      tiedTo + (unusedIds.includes(message.id) ? 1 : 0) + (result.setAside.includes(message.id) ? 1 : 0);
    expect(places, `Message ${message.id} is in exactly one place: tied to one payment, unused, or set aside.`).toBe(1);
  }

  // API.md: what is set aside is a receipt, a message, or a line for the bank's own words.
  const everyId = [...week.receipts.map((receipt) => receipt.id), ...known, ...week.bank.lines.map((line) => line.id)];
  for (const id of result.setAside) {
    expect(everyId, `What is set aside, ${id}, is a receipt, a message or a bank line of this week.`).toContain(id);
  }
}

/** The money group a payment belongs in (SPEC.md section 11). A site that is a question is "unknown". */
function siteGroupOf(payment: Payment): string {
  const site = payment.site;
  if (site.state === "question") return "unknown";
  const value = site.value;
  if (value.kind === "site") return value.siteId;
  if (value.kind === "shared") return "shared";
  if (value.kind === "office") return "office";
  return "not_a_site_cost";
}

/**
 * SPEC.md section 11, check K9 and section 13, item 15: every unit of money out
 * lands in exactly one group, waiting money is in "unknown", and the groups add
 * up to the bank's totals.
 */
function checkMoney(week: WeekInput, result: DeskResult): void {
  const control = week.bank.control;
  const summary = result.siteSummary;
  const moneyOut = result.payments.filter((payment) => payment.line.direction === "out");
  const amountsOf = (payments: Payment[]): number => sum(payments.map((payment) => payment.line.amountMinor));

  expect(summary.outMinor, "The summary's money out equals the bank export.").toBe(control.outMinor);
  expect(summary.inMinor, "The summary's money in equals the bank export.").toBe(control.inMinor);
  expect(sum(summary.groups.map((group) => group.outMinor)), "The site groups add up to money out.").toBe(
    control.outMinor,
  );
  expect(sum(summary.groups.map((group) => group.inMinor)), "The site groups add up to money in.").toBe(
    control.inMinor,
  );
  expect(sum(summary.byBasis.map((group) => group.outMinor)), "The groups by basis add up to money out.").toBe(
    control.outMinor,
  );

  // Money out by site, worked out here from the payments and compared with each group.
  const siteIds = week.profile.sites.map((site) => site.id);
  const groupKeys = summary.groups.map((group) => group.key);
  expect(new Set(groupKeys).size, "Each site group appears once.").toBe(groupKeys.length);
  for (const key of groupKeys) {
    expect([...siteIds, ...OTHER_SITE_GROUPS], `The group "${key}" is a site or one of the four other groups.`).toContain(
      key,
    );
  }
  for (const key of new Set([...groupKeys, ...moneyOut.map(siteGroupOf)])) {
    const group = summary.groups.find((candidate) => candidate.key === key);
    const expected = amountsOf(moneyOut.filter((payment) => siteGroupOf(payment) === key));
    expect(group?.outMinor ?? 0, `Money out in the group "${key}".`).toBe(expected);
    if (group !== undefined) {
      expect(sum(Object.values(group.outByCategory)), `The categories of the group "${key}" add up to its money out.`).toBe(
        group.outMinor,
      );
    }
  }
  for (const payment of moneyOut) {
    const holding = summary.groups.filter((group) => group.lineIds.includes(payment.line.id)).map((group) => group.key);
    expect(holding, `${payment.line.id}: its money is in exactly one site group, the right one.`).toEqual([
      siteGroupOf(payment),
    ]);
  }

  // Money out by what it rests on, in the same way.
  const basisKeys = summary.byBasis.map((group) => group.key);
  expect(new Set(basisKeys).size, "Each basis group appears once.").toBe(basisKeys.length);
  for (const key of basisKeys) {
    expect(BASIS_CLASSES, `The basis group "${key}" is one that types.ts names.`).toContain(key);
  }
  for (const key of BASIS_CLASSES) {
    const group = summary.byBasis.find((candidate) => candidate.key === key);
    const expected = amountsOf(moneyOut.filter((payment) => payment.basisClass === key));
    expect(group?.outMinor ?? 0, `Money out that rests on "${key}".`).toBe(expected);
  }
  for (const payment of moneyOut) {
    const holding = summary.byBasis.filter((group) => group.lineIds.includes(payment.line.id)).map((group) => group.key);
    expect(holding, `${payment.line.id}: its money is in exactly one basis group, the right one.`).toEqual([
      payment.basisClass,
    ]);
  }
}

/** Everything above, on one week and one result. */
function checkAlwaysTrue(week: WeekInput, result: DeskResult): void {
  checkBankLines(week, result);
  checkFields(week, result);
  checkQuestions(week, result);
  checkReceiptPlaces(week, result);
  checkMessagePlaces(week, result);
  checkMoney(week, result);

  // Section 9: the desk's own hard checks all passed.
  expect(result.checks.length, "The desk ran its own checks.").toBeGreaterThan(0);
  for (const check of result.checks) {
    expect(check.passed, `The desk's own check ${check.id} passed (${check.title}: ${check.detail}).`).toBe(true);
  }
}

// ---------------------------------------------------------------- Part 1: the tests

describe("Part 1: what is always true (SPEC.md section 13)", () => {
  // SPEC.md section 13, on the first run of the sample week (section 14), before
  // the builder has said anything. No action is given, so none can be rejected.
  it("holds on the first run of the sample week", () => {
    const week = loadSampleWeek();
    const result = runDesk(week, []);
    checkAlwaysTrue(week, result);
    expect(result.rejectedActions).toEqual([]);
  });

  // SPEC.md section 14: twenty bank lines, 17 lines out that add up to 570,650.00
  // and 3 lines in that add up to 655,000.00. Adding up bank.csv by hand gives
  // the same. The numbers are typed here and not taken from the desk, because a
  // check that compares the desk with itself proves nothing (section 10).
  it("keeps twenty bank lines, 570,650.00 of money out and 655,000.00 of money in", () => {
    const week = loadSampleWeek();
    const result = runDesk(week, []);
    const amounts = (direction: "out" | "in"): number[] =>
      result.payments
        .filter((payment) => payment.line.direction === direction)
        .map((payment) => payment.line.amountMinor);
    expect(result.payments.length).toBe(20);
    expect(amounts("out").length).toBe(17);
    expect(sum(amounts("out"))).toBe(57_065_000);
    expect(amounts("in").length).toBe(3);
    expect(sum(amounts("in"))).toBe(65_500_000);
    expect(week.bank.control.outMinor).toBe(57_065_000);
    expect(week.bank.control.inMinor).toBe(65_500_000);
    expect(result.siteSummary.outMinor).toBe(57_065_000);
    expect(result.siteSummary.inMinor).toBe(65_500_000);
  });

  // SPEC.md section 14, the column "First run", and section 3: Checked means all
  // three fields are supported. Applying section 8 by hand gives the same ten.
  // L01, L03, L11 and L20 are filled by the bank's own words (rows BW4, BW3, BW6
  // and BW1). L02, L05, L14, L15 and L18 each have one paper that is the only fit
  // on both sides, and a site written on the paper or in its caption. L17 has
  // its credit note and follows L05. Each of the other ten lines keeps a question.
  it("marks as Checked on the first run only the ten lines whose three fields rest on evidence", () => {
    const week = loadSampleWeek();
    const result = runDesk(week, []);
    expect(checkedIds(result)).toEqual(["L01", "L02", "L03", "L05", "L11", "L14", "L15", "L17", "L18", "L20"]);
  });

  // SPEC.md section 8.7 says what each answer does, and section 8.8 says an
  // answer is rejected only when its question or choice does not exist at that
  // moment. Worked through by hand, each answer of the script names a question
  // that exists once the answers before it are in. For example, the answer to
  // "Q-L10-which_site" comes after "Q-L10-mixed_use" has said the fuel was for
  // work, which is the answer that asks for the site. So nothing is rejected,
  // and everything in checkAlwaysTrue holds at each step.
  for (let count = 1; count <= ANSWER_SCRIPT.length; count += 1) {
    it(`holds after the first ${count} of the builder's ${ANSWER_SCRIPT.length} scripted answers`, () => {
      const week = loadSampleWeek();
      const result = runDesk(week, scriptActions(week, count));
      checkAlwaysTrue(week, result);
      expect(result.rejectedActions).toEqual([]);
      expect(result.counts.answers).toBe(count);
    });
  }

  // SPEC.md section 8.7, answer by answer. "Yes" links the old scaffolding
  // invoice to L16 and the paper fills its fields. The site of L06 is answered.
  // "Yes" makes the cash of L04 the money on the electrician's bill, and the bill
  // fills Site and Category. L08 gets what it bought and its site. L07 gets one
  // of its two slips. L09 gets one of the two sites its evidence names. L10 is
  // fuel for work, then a site. L12 is the office phone. L19 is money for the
  // owner. L13 was finished work. After that no field is left to ask about.
  it("leaves no line waiting after the whole script of answers", () => {
    const week = loadSampleWeek();
    const result = runDesk(week, scriptActions(week));
    expect(checkedIds(result)).toEqual(week.bank.lines.map((line) => line.id));
    expect(result.counts.waiting).toBe(0);
  });

  // SPEC.md section 13, items 4 and 5, and section 8.1. With no paper and no
  // message, only the bank's own words can fill a field. By hand: rows BW4, BW3,
  // BW6 and BW1 fill all three fields of L01, L03, L11 and L20. Rows BW2, BW5,
  // BW7 and BW10 leave a question on L12, L13, L18 and L17. L04 is cash and L19
  // is a transfer to the owner, and those always ask. The other ten lines match
  // no row, and a payee's name alone fills nothing.
  it("fills fields only from the bank's own words in a week with no receipts and no messages", () => {
    const week = loadSampleWeek();
    week.receipts = [];
    week.messages = [];
    week.photoSends = [];
    week.messageReadings = [];
    const result = runDesk(week, []);
    checkAlwaysTrue(week, result);
    expect(checkedIds(result)).toEqual(["L01", "L03", "L11", "L20"]);
    for (const payment of result.payments) {
      expect(payment.receiptIds).toEqual([]);
      expect(payment.messageIds).toEqual([]);
      for (const name of FIELD_NAMES) {
        const field = fieldOf(payment, name);
        if (field.state === "supported") {
          expect(
            field.evidence.map((evidence) => evidence.kind),
            `${payment.line.id} ${name} rests on the bank's words only.`,
          ).toEqual(field.evidence.map(() => "bank"));
        }
      }
    }
    expect(result.secondPhotos).toEqual([]);
    expect(result.unusedReceipts).toEqual([]);
    expect(result.unusedMessages).toEqual([]);
  });

  // SPEC.md section 8.6 and section 13, item 13: every question offers "I am not
  // sure", which fills nothing and keeps the line waiting. So after this second
  // script every decision is the same as on the first run, and every question
  // that was open is marked "not_sure".
  it('fills nothing when the builder answers every question with "I am not sure"', () => {
    const week = loadSampleWeek();
    const first = runDesk(week, []);
    const open = first.questions.filter((question) => question.state === "open");
    expect(open.length).toBeGreaterThan(0);

    const actions = open.map((question, index) => answer(week, index + 1, question.id, "not_sure"));
    const result = runDesk(week, actions);
    checkAlwaysTrue(week, result);
    expect(result.rejectedActions).toEqual([]);
    expect(decisions(result)).toEqual(decisions(first));
    for (const question of open) {
      expect(questionOf(result, question.id).state, `Question ${question.id} is marked as not sure.`).toBe("not_sure");
    }
  });

  // SPEC.md section 8.8 and API.md: runDesk is one pure function, so the same
  // input and actions always give the same result. A pure function also leaves
  // what it is given as it found it, here the week and the list of actions.
  it("gives the same result twice and leaves the week and the actions as it found them", () => {
    const week = loadSampleWeek();
    const actions = shuffled(scriptActions(week), mulberry32(7));
    const weekBefore = structuredClone(week);
    const actionsBefore = structuredClone(actions);

    const once = runDesk(week, actions);
    const again = runDesk(week, actions);
    expect(again).toEqual(once);
    expect(week).toEqual(weekBefore);
    expect(actions).toEqual(actionsBefore);
  });
});

// ---------------------------------------------------------------- Part 2: replay

describe("Part 2: replaying answers (SPEC.md section 8.8)", () => {
  // SPEC.md section 8.8: "The same action twice equals once." Here the very same
  // action, with the same number, arrives twice, as it would after a lost
  // connection. The whole result must be the same, the counts included.
  it("treats one answer that arrives twice as one answer", () => {
    const week = loadSampleWeek();
    const one = answer(week, 1, "Q-L06-which_site", "site:house-3");
    expect(runDesk(week, [one, { ...one }])).toEqual(runDesk(week, [one]));
  });

  // The same rule, for all the answers of the script. Three of them link a paper
  // (L16, L04 and L07). Linking the same paper to the same line a second time
  // must not be counted twice against the backing cap (section 8.3, item 7).
  it("treats the whole script arriving twice as the script arriving once", () => {
    const week = loadSampleWeek();
    const script = scriptActions(week);
    const twice: Action[] = [...script, ...script.map((action) => ({ ...action }))];
    expect(runDesk(week, twice)).toEqual(runDesk(week, script));
  });

  // SPEC.md section 8.8: "The latest action on a field wins." The same choice
  // given again later is the latest action, and it says the same thing. The
  // answered question still exists, so the second answer is not rejected.
  it("keeps every value the same when the builder gives the same answer again later", () => {
    const week = loadSampleWeek();
    const once = runDesk(week, [answer(week, 1, "Q-L06-which_site", "site:house-3")]);
    const again = runDesk(week, [
      answer(week, 1, "Q-L06-which_site", "site:house-3"),
      answer(week, 2, "Q-L06-which_site", "site:house-3"),
    ]);
    expect(again.rejectedActions).toEqual([]);
    expect(decisions(again)).toEqual(decisions(once));
    expect(supportedOf(paymentOf(again, "L06").site, "L06 site").value).toEqual({ kind: "site", siteId: "house-3" });
  });

  // SPEC.md section 8.8: an action that carries another week's fingerprint is
  // rejected, changes nothing and is listed.
  it("rejects an answer that carries another week's fingerprint, lists it and changes nothing", () => {
    const week = loadSampleWeek();
    const first = runDesk(week, []);
    const fromAnotherWeek: Action = {
      ...answer(week, 1, "Q-L06-which_site", "site:house-3"),
      fingerprint: otherFingerprint(week),
    };
    const result = runDesk(week, [fromAnotherWeek]);
    expectRejected(result, [1]);
    expectNothingChanged(result, first);
    checkAlwaysTrue(week, result);
  });

  // SPEC.md section 8.8: a rejected action changes nothing. So a good answer
  // that comes after it does exactly what it would have done alone.
  it("applies a good answer that comes after a rejected one as if the rejected one were not there", () => {
    const week = loadSampleWeek();
    const good = answer(week, 2, "Q-L06-which_site", "site:house-3");
    const bad: Action = { ...answer(week, 1, "Q-L06-which_site", "site:house-1"), fingerprint: otherFingerprint(week) };
    const both = runDesk(week, [bad, good]);
    const alone = runDesk(week, [good]);
    expectRejected(both, [1]);
    expect(both.payments).toEqual(alone.payments);
    expect(both.questions).toEqual(alone.questions);
  });

  // SPEC.md section 8.8: an action that names a question that does not exist at
  // that moment is rejected. There is no bank line 99. And nobody asks for the
  // site of L02 on the first run, because invoice 2231 says "Deliver to: Plot
  // 14" and that field is supported (section 14, row 2).
  it("rejects an answer to a question that does not exist", () => {
    const week = loadSampleWeek();
    const first = runDesk(week, []);
    const noSuchQuestion: [string, string][] = [
      ["Q-L99-what_for", "cement_steel"],
      ["Q-L02-which_site", "site:house-3"],
    ];
    for (const [questionId, choiceId] of noSuchQuestion) {
      const result = runDesk(week, [answer(week, 1, questionId, choiceId)]);
      expectRejected(result, [1]);
      expectNothingChanged(result, first);
    }
  });

  // SPEC.md section 8.8: an action that names a choice that does not exist at
  // that moment is rejected. API.md lists the choices of each kind of question.
  it("rejects an answer whose choice the question does not offer", () => {
    const week = loadSampleWeek();
    const first = runDesk(week, []);
    const notOffered: [string, string][] = [
      // A category is not an answer to "which site".
      ["Q-L06-which_site", "code:5010"],
      // The builder has three houses, and none of them is house 9.
      ["Q-L06-which_site", "site:house-9"],
      // "A part payment" is offered only when the amount differs. The scaffolding
      // invoice has the same amount as L16, and only its date is far away.
      ["Q-L16-confirm_paper-R12", "yes_part"],
      // A choice of the cash question is not offered for a transfer to the owner.
      ["Q-L19-owner_transfer", "site_cash"],
    ];
    for (const [questionId, choiceId] of notOffered) {
      const result = runDesk(week, [answer(week, 1, questionId, choiceId)]);
      expectRejected(result, [1]);
      expectNothingChanged(result, first);
    }
  });

  // SPEC.md section 8.8: "The latest action on a field wins." The number of the
  // action decides which one is later, not its place in the array. On the first
  // run L06 already has What for and Category from the kiln slip, so the answer
  // to its site question makes it Checked.
  it("lets the later of two answers to one question win", () => {
    const week = loadSampleWeek();
    const house3Last = runDesk(week, [
      answer(week, 1, "Q-L06-which_site", "site:house-1"),
      answer(week, 2, "Q-L06-which_site", "site:house-3"),
    ]);
    expect(house3Last.rejectedActions).toEqual([]);
    const line = paymentOf(house3Last, "L06");
    expect(supportedOf(line.site, "L06 site").value).toEqual({ kind: "site", siteId: "house-3" });
    expect(line.status).toBe("CHECKED");
    const question = questionOf(house3Last, "Q-L06-which_site");
    expect(question.state).toBe("answered");
    expect(question.answer?.choiceId).toBe("site:house-3");
    expect(question.answer?.seq).toBe(2);
    checkAlwaysTrue(week, house3Last);

    const house1Last = runDesk(week, [
      answer(week, 1, "Q-L06-which_site", "site:house-3"),
      answer(week, 2, "Q-L06-which_site", "site:house-1"),
    ]);
    expect(supportedOf(paymentOf(house1Last, "L06").site, "L06 site").value).toEqual({
      kind: "site",
      siteId: "house-1",
    });

    const sameAnswersInAnotherArrayOrder = runDesk(week, [
      answer(week, 2, "Q-L06-which_site", "site:house-3"),
      answer(week, 1, "Q-L06-which_site", "site:house-1"),
    ]);
    expect(sameAnswersInAnotherArrayOrder).toEqual(house3Last);
  });

  // SPEC.md section 8.6: "I am not sure" fills nothing and keeps the line
  // waiting. All three fields of L19, the transfer to the owner, wait on one
  // question (section 8.5: every field of an owner transfer comes from its own
  // question), so all three stay questions and nothing else changes.
  it('leaves every field of the line a question when the builder says "I am not sure"', () => {
    const week = loadSampleWeek();
    const first = runDesk(week, []);
    const result = runDesk(week, [answer(week, 1, "Q-L19-owner_transfer", "not_sure")]);
    expect(result.rejectedActions).toEqual([]);
    const line = paymentOf(result, "L19");
    for (const name of FIELD_NAMES) {
      expect(askedOf(fieldOf(line, name), `L19 ${name}`).questionId).toBe("Q-L19-owner_transfer");
    }
    expect(line.status).toBe("WAITING");
    expect(questionOf(result, "Q-L19-owner_transfer").state).toBe("not_sure");
    expect(decisions(result)).toEqual(decisions(first));
    checkAlwaysTrue(week, result);
  });

  // SPEC.md section 8.8, "the latest action on a field wins", together with
  // section 8.6. A real answer after "I am not sure" fills the line: "Money for
  // myself" gives Not a site cost and None of these (section 8.7), and the
  // answer is the What for, so L19 is Checked. "I am not sure" after a real
  // answer is then the latest answer, and it fills nothing.
  it('lets a later answer fill the line after "I am not sure", and a later "I am not sure" empty it again', () => {
    const week = loadSampleWeek();
    const filled = runDesk(week, [
      answer(week, 1, "Q-L19-owner_transfer", "not_sure"),
      answer(week, 2, "Q-L19-owner_transfer", "for_myself"),
    ]);
    expect(filled.rejectedActions).toEqual([]);
    const filledLine = paymentOf(filled, "L19");
    expect(supportedOf(filledLine.site, "L19 site").value).toEqual({ kind: "not_a_site_cost" });
    expect(supportedOf(filledLine.category, "L19 category").value).toEqual({ kind: "none" });
    expect(filledLine.status).toBe("CHECKED");
    expect(questionOf(filled, "Q-L19-owner_transfer").state).toBe("answered");
    checkAlwaysTrue(week, filled);

    const emptied = runDesk(week, [
      answer(week, 1, "Q-L19-owner_transfer", "for_myself"),
      answer(week, 2, "Q-L19-owner_transfer", "not_sure"),
    ]);
    expect(emptied.rejectedActions).toEqual([]);
    const emptiedLine = paymentOf(emptied, "L19");
    for (const name of FIELD_NAMES) {
      expect(fieldOf(emptiedLine, name).state, `L19 ${name} is a question again.`).toBe("question");
    }
    expect(emptiedLine.status).toBe("WAITING");
    expect(questionOf(emptied, "Q-L19-owner_transfer").state).toBe("not_sure");
    checkAlwaysTrue(week, emptied);
  });

  // SPEC.md section 8.8: actions are numbered and replayed in that order, so the
  // order of the array they arrive in must not matter. The script needs this:
  // "Q-L10-which_site" is answered after "Q-L10-mixed_use" says the fuel was for
  // work, which is the answer that asks for the site (section 8.7).
  it("replays actions by their number, whatever order the array is in", () => {
    const week = loadSampleWeek();
    const inOrder = scriptActions(week);
    const expected = runDesk(week, inOrder);
    expect(runDesk(week, [...inOrder].reverse()), "The script, last answer first.").toEqual(expected);
    for (let seed = 1; seed <= 10; seed += 1) {
      const mixed = shuffled(inOrder, mulberry32(seed));
      expect(runDesk(week, mixed), `The script, shuffled with seed ${seed}.`).toEqual(expected);
    }
  });

  // SPEC.md section 8.6, item 1: while the link question of L04 is open ("is
  // this the same money"), nothing else is asked on that line. Section 8.7: only
  // the answer "No" makes the desk ask what the cash was for. So an answer to
  // "Q-L04-cash_use" with number 1 names a question that does not exist at that
  // moment and is rejected (section 8.8), and "No" with number 2 then opens it.
  it("rejects an answer to a follow-up question that has not been asked yet", () => {
    const week = loadSampleWeek();
    const result = runDesk(week, [
      answer(week, 1, "Q-L04-cash_use", "for_myself"),
      answer(week, 2, "Q-L04-cash_for_bill-R10", "no"),
    ]);
    expectRejected(result, [1]);
    const line = paymentOf(result, "L04");
    for (const name of FIELD_NAMES) {
      expect(askedOf(fieldOf(line, name), `L04 ${name}`).questionId).toBe("Q-L04-cash_use");
    }
    expect(line.status).toBe("WAITING");
    expect(line.receiptIds).toEqual([]);
    expect(questionOf(result, "Q-L04-cash_use").state).toBe("open");
    expect(questionOf(result, "Q-L04-cash_for_bill-R10").state).toBe("answered");
    checkAlwaysTrue(week, result);
  });

  // The same two answers with their numbers the other way round. "No" comes
  // first, so the follow-up question exists when its answer arrives. "For
  // myself" gives Not a site cost and None of these (section 8.7), and the
  // answer fills What for (section 2, row 8), so L04 is Checked.
  it("takes the answer to a follow-up question once the answer before it has asked it", () => {
    const week = loadSampleWeek();
    const result = runDesk(week, [
      answer(week, 1, "Q-L04-cash_for_bill-R10", "no"),
      answer(week, 2, "Q-L04-cash_use", "for_myself"),
    ]);
    expect(result.rejectedActions).toEqual([]);
    const line = paymentOf(result, "L04");
    const site = supportedOf(line.site, "L04 site");
    expect(site.value).toEqual({ kind: "not_a_site_cost" });
    expect(site.by).toBe("builder");
    expect(supportedOf(line.category, "L04 category").value).toEqual({ kind: "none" });
    expect(line.status).toBe("CHECKED");
    expect(line.receiptIds).toEqual([]);
    checkAlwaysTrue(week, result);
  });
});

// ---------------------------------------------------------------- Part 3: the order of the files

describe("Part 3: the order of the files (SPEC.md section 13, item 18)", () => {
  // A check on this file's own shuffle, so the tests below cannot pass by doing
  // nothing. Each shuffled week holds the same fourteen receipts, and the 25
  // seeds do not all give one order.
  it("uses a shuffle that keeps every receipt and really changes their order", () => {
    const original = loadSampleWeek().receipts.map((receipt) => receipt.id);
    const orders = new Set<string>();
    for (let seed = 1; seed <= 25; seed += 1) {
      const ids = shuffledWeek(seed).receipts.map((receipt) => receipt.id);
      expect([...ids].sort(), `Seed ${seed} keeps every receipt.`).toEqual([...original].sort());
      orders.add(ids.join(" "));
    }
    expect(orders.size).toBeGreaterThan(1);
  });

  // SPEC.md section 8.3: links are "decided over the whole week at once, so the
  // order of the files never matters". Section 7: which of two photos is the
  // second one goes by id, not by place in the list. Section 13, item 18: the
  // same input and actions give the same result in any order. So the receipts,
  // the messages, the photos and the message readings can arrive in any order,
  // before the builder's answers and after them.
  for (let seed = 1; seed <= 25; seed += 1) {
    it(`gives the same result when the receipts and messages arrive in another order (seed ${seed})`, () => {
      const inOrder = loadSampleWeek();
      const mixed = shuffledWeek(seed);
      expect(runDesk(mixed, []), "The first run.").toEqual(runDesk(inOrder, []));
      expect(runDesk(mixed, scriptActions(mixed)), "After the whole script of answers.").toEqual(
        runDesk(inOrder, scriptActions(inOrder)),
      );
    });
  }
});

// ---------------------------------------------------------------- Part 4: the reviewer

describe("Part 4: what a reviewer may and may not do (SPEC.md section 8.8)", () => {
  const HOUSE_2: SiteValue = { kind: "site", siteId: "house-2" };
  const HOUSE_3: SiteValue = { kind: "site", siteId: "house-3" };

  // SPEC.md section 8.8: a reviewer may accept a line, and it becomes "Looked
  // at". L02 is Checked on the first run (section 14, row 2), so all three of
  // its fields show a text. Nobody has looked at anything before the action.
  // Accepting changes no value (section 2, row 1: "Looked at" is a separate fact).
  it("marks L02 as looked at when the reviewer accepts the three values on the screen", () => {
    const week = loadSampleWeek();
    const first = runDesk(week, []);
    const before = paymentOf(first, "L02");
    expect(before.status).toBe("CHECKED");
    expect(before.lookedAt).toBe(false);
    expect(first.counts.lookedAt).toBe(0);

    const result = runDesk(week, [acceptLine(week, 1, "L02", seenTexts(before))]);
    expect(result.rejectedActions).toEqual([]);
    const after = paymentOf(result, "L02");
    for (const name of FIELD_NAMES) {
      expect(supportedOf(fieldOf(after, name), `L02 ${name}`).accepted, `L02 ${name} is accepted.`).toBe(true);
    }
    expect(after.lookedAt).toBe(true);
    expect(result.counts.lookedAt).toBe(1);
    expect(result.counts.reviewerActions).toBe(1);
    expect(decisions(result)).toEqual(decisions(first));
    checkAlwaysTrue(week, result);
  });

  // SPEC.md section 8.8: "an acceptance holds only while the values it saw stay
  // the same". Here the text the reviewer saw for the site is not the text that
  // is there, so that field is not accepted and the line is not "Looked at".
  it("does not accept a field when the value the reviewer saw is not the value that is there", () => {
    const week = loadSampleWeek();
    const first = runDesk(week, []);
    const seen = { ...seenTexts(paymentOf(first, "L02")), site: "A value that is not on the screen any more" };

    const result = runDesk(week, [acceptLine(week, 1, "L02", seen)]);
    const after = paymentOf(result, "L02");
    expect(supportedOf(after.site, "L02 site").accepted).toBe(false);
    expect(after.lookedAt).toBe(false);
    expect(result.counts.lookedAt).toBe(0);
    expect(decisions(result)).toEqual(decisions(first));
    checkAlwaysTrue(week, result);
  });

  // SPEC.md section 8.8 and section 2, row 17: a reviewer may correct a field
  // with a basis, and a paper is a basis. On the first run the site of L02 is
  // House 3, from "Deliver to: Plot 14" on invoice 2231 (receipt R01). After the
  // correction the field is the reviewer's (rule SITE-V in API.md), it rests on
  // "reviewer", and it keeps the text it had before.
  it("lets the reviewer correct the site of L02 when the correction names a paper as its basis", () => {
    const week = loadSampleWeek();
    const first = runDesk(week, []);
    const before = supportedOf(paymentOf(first, "L02").site, "L02 site on the first run");
    expect(before.value).toEqual(HOUSE_3);
    expect(before.by).toBe("desk");

    const result = runDesk(week, [correct(week, 1, "L02", "site", HOUSE_2, { evidenceId: "R01" })]);
    expect(result.rejectedActions).toEqual([]);
    const line = paymentOf(result, "L02");
    const after = supportedOf(line.site, "L02 site after the correction");
    expect(after.value).toEqual(HOUSE_2);
    expect(after.by).toBe("reviewer");
    expect(after.basis).toBe("reviewer");
    expect(after.ruleIds).toContain("SITE-V");
    expect(after.was).toBe(before.text);
    expect(line.status).toBe("CHECKED");
    checkAlwaysTrue(week, result);
  });

  // SPEC.md section 8.8: a correction with no basis is rejected and changes
  // nothing (section 13, item 17). API.md: a basis names a receipt, a message or
  // a bank line. "R99" is none of the fourteen receipts, and an empty id names
  // nothing at all.
  it("rejects a correction whose basis is not in the week", () => {
    const week = loadSampleWeek();
    const first = runDesk(week, []);
    for (const evidenceId of ["R99", ""]) {
      const result = runDesk(week, [correct(week, 1, "L02", "site", HOUSE_2, { evidenceId })]);
      expectRejected(result, [1]);
      expectNothingChanged(result, first);
    }
  });

  // SPEC.md section 8.8: a reviewer may turn a filled field back into a question.
  // types.ts: that question is for the builder. API.md: a "which site" question
  // on L02 is "Q-L02-which_site", and it offers the three sites, then office,
  // not a site cost, shared and "not sure". With one field a question, L02 is
  // Waiting (section 3). The builder's answer then fills that field, shows as
  // the builder's and keeps the answer as its evidence (section 8.8). The answer
  // says House 2 while the invoice says Plot 14, and the answer stays.
  it("turns the site of L02 back into a question that the builder can answer", () => {
    const week = loadSampleWeek();
    const asked = runDesk(week, [askBuilder(week, 1, "L02", "site")]);
    expect(asked.rejectedActions).toEqual([]);
    const waiting = paymentOf(asked, "L02");
    expect(askedOf(waiting.site, "L02 site").questionId).toBe("Q-L02-which_site");
    expect(waiting.status).toBe("WAITING");
    expect(waiting.for.state).toBe("supported");
    expect(waiting.category.state).toBe("supported");
    const question = questionOf(asked, "Q-L02-which_site");
    expect(question.kind).toBe("which_site");
    expect(question.askWho).toBe("builder");
    expect(question.state).toBe("open");
    expect(question.choices.map((choice) => choice.id)).toEqual([
      "site:house-1",
      "site:house-2",
      "site:house-3",
      "office",
      "not_a_site_cost",
      "shared",
      "not_sure",
    ]);
    checkAlwaysTrue(week, asked);

    const answered = runDesk(week, [
      askBuilder(week, 1, "L02", "site"),
      answer(week, 2, "Q-L02-which_site", "site:house-2"),
    ]);
    expect(answered.rejectedActions).toEqual([]);
    const line = paymentOf(answered, "L02");
    const site = supportedOf(line.site, "L02 site after the answer");
    expect(site.value).toEqual(HOUSE_2);
    expect(site.by).toBe("builder");
    expect(site.basis).toBe("answer");
    expect(site.ruleIds).toContain("SITE-A");
    expect(site.evidence.some((evidence) => evidence.kind === "answer")).toBe(true);
    expect(line.status).toBe("CHECKED");
    expect(questionOf(answered, "Q-L02-which_site").state).toBe("answered");
    checkAlwaysTrue(week, answered);
  });

  // types.ts: "reopen" undoes every answer and reviewer mark on the field. After
  // a correction, that leaves the field as the desk first decided it: House 3,
  // from the invoice, by the desk's own rule.
  it("gives the site of L02 back to the desk when the reviewer reopens it after a correction", () => {
    const week = loadSampleWeek();
    const first = runDesk(week, []);
    const before = supportedOf(paymentOf(first, "L02").site, "L02 site on the first run");

    const result = runDesk(week, [
      correct(week, 1, "L02", "site", HOUSE_2, { evidenceId: "R01" }),
      reopen(week, 2, "L02", "site"),
    ]);
    expect(result.rejectedActions).toEqual([]);
    const after = supportedOf(paymentOf(result, "L02").site, "L02 site after the reopen");
    expect(after.value).toEqual(before.value);
    expect(after.text).toBe(before.text);
    expect(after.by).toBe("desk");
    expect(after.basis).toBe(before.basis);
    expect(after.ruleIds).toEqual(before.ruleIds);
    expect(decisions(result)).toEqual(decisions(first));
    checkAlwaysTrue(week, result);
  });

  // The same action after an answer. On the first run the site of L06 is a
  // question, because a dark mark hides the plot number on the kiln slip
  // (section 14, row 6). With the builder's answer undone it is that open
  // question again, with no answer kept.
  it("turns the site of L06 back into an open question when the reviewer reopens it after an answer", () => {
    const week = loadSampleWeek();
    const first = runDesk(week, []);
    const result = runDesk(week, [
      answer(week, 1, "Q-L06-which_site", "site:house-3"),
      reopen(week, 2, "L06", "site"),
    ]);
    expect(result.rejectedActions).toEqual([]);
    expect(askedOf(paymentOf(result, "L06").site, "L06 site").questionId).toBe("Q-L06-which_site");
    expect(questionOf(result, "Q-L06-which_site").state).toBe("open");
    expect(decisions(result)).toEqual(decisions(first));
    checkAlwaysTrue(week, result);
  });

  // SPEC.md section 8.8: a reviewer may set a piece of evidence aside or put it
  // back. Bill 58 (receipt R11) is the only paper of L15, and all three fields
  // rest on it alone: the bank's words "CLEARFLOW PLUMBING WORKS" match no row
  // of section 8.1 and name no site. Without the bill no rule fires, so all
  // three fields are questions (section 13, item 4). Putting the bill back gives
  // the payments of the first run again.
  it("asks about all three fields of L15 when its only bill is set aside, and restores them when it is put back", () => {
    const week = loadSampleWeek();
    const first = runDesk(week, []);
    const before = paymentOf(first, "L15");
    expect(before.status).toBe("CHECKED");
    expect(before.receiptIds).toEqual(["R11"]);

    const aside = runDesk(week, [setAside(week, 1, "R11")]);
    expect(aside.rejectedActions).toEqual([]);
    const line = paymentOf(aside, "L15");
    for (const name of FIELD_NAMES) {
      expect(fieldOf(line, name).state, `L15 ${name} is a question.`).toBe("question");
    }
    expect(line.status).toBe("WAITING");
    expect(line.receiptIds).toEqual([]);
    expect(aside.setAside).toEqual(["R11"]);
    checkAlwaysTrue(week, aside);

    const back = runDesk(week, [setAside(week, 1, "R11"), putBack(week, 2, "R11")]);
    expect(back.rejectedActions).toEqual([]);
    expect(back.payments).toEqual(first.payments);
    expect(back.setAside).toEqual([]);
    checkAlwaysTrue(week, back);
  });

  // SPEC.md section 8.5: on the first run the site of L05 has one source, the
  // caption sent with the cement invoice (message M04, "unloaded at Plot 14").
  // The invoice leaves "Deliver to" empty and the bank's words name no site.
  // With the caption set aside no source names a site, so the site is a
  // question. What for and Category still rest on the invoice. The refund on L17
  // follows L05, so its site waits on the same question (the refund rule), and
  // its category still follows the cement.
  it("asks for the site of L05 when the caption that named it is set aside", () => {
    const week = loadSampleWeek();
    const first = runDesk(week, []);
    const before = supportedOf(paymentOf(first, "L05").site, "L05 site on the first run");
    expect(before.value).toEqual(HOUSE_3);
    expect(before.evidence.some((evidence) => evidence.kind === "message" && evidence.messageId === "M04")).toBe(true);

    const aside = runDesk(week, [setAside(week, 1, "M04")]);
    expect(aside.rejectedActions).toEqual([]);
    const line = paymentOf(aside, "L05");
    const site = askedOf(line.site, "L05 site");
    expect(site.questionId).toBe("Q-L05-which_site");
    expect(line.status).toBe("WAITING");
    expect(line.for.state).toBe("supported");
    expect(supportedOf(line.category, "L05 category").value).toEqual({ kind: "code", code: "5010" });
    expect(line.messageIds).not.toContain("M04");
    expect(aside.setAside).toEqual(["M04"]);

    const refund = paymentOf(aside, "L17");
    expect(askedOf(refund.site, "L17 site").questionId).toBe(site.questionId);
    expect(supportedOf(refund.category, "L17 category").value).toEqual({ kind: "code", code: "5010" });
    checkAlwaysTrue(week, aside);

    const back = runDesk(week, [setAside(week, 1, "M04"), putBack(week, 2, "M04")]);
    expect(back.payments).toEqual(first.payments);
  });

  // SPEC.md section 8.8: a reviewer may link a paper within the backing cap.
  // Section 8.3, item 7: the bank amounts linked to one paper can never add up
  // to more than its total. The cash memo (receipt R07) shows 3,540.00 and L08
  // is 3,450.00, so this link is inside the cap. On the first run the desk
  // itself keeps the two apart (section 14, the first trap), and the memo is on
  // the list of receipts with no bank payment (section 2, row 6).
  it("lets the reviewer link the cash memo to L08, because 3,450.00 is not more than the 3,540.00 on the paper", () => {
    const week = loadSampleWeek();
    const first = runDesk(week, []);
    expect(paymentOf(first, "L08").line.amountMinor).toBe(345_000);
    expect(paymentOf(first, "L08").receiptIds).toEqual([]);
    expect(first.unusedReceipts.map((unused) => unused.receiptId)).toContain("R07");

    const result = runDesk(week, [link(week, 1, "L08", "R07")]);
    expect(result.rejectedActions).toEqual([]);
    const line = paymentOf(result, "L08");
    expect(line.receiptIds).toEqual(["R07"]);
    expect(line.linkedBy).toBe("reviewer");
    expect(result.unusedReceipts.map((unused) => unused.receiptId)).not.toContain("R07");
    checkAlwaysTrue(week, result);
  });

  // The cap adds up every line a paper is linked to. With L08 linked, 3,450.00
  // of the memo's 3,540.00 is used. L12 is 2,100.00, and the two together are
  // 5,550.00, which is more than the paper shows. L05 is 85,000.00, which is
  // more than the paper shows on its own. Each second link is rejected and
  // changes nothing (section 8.8).
  it("rejects a second link that would make one paper back more money than it shows", () => {
    const week = loadSampleWeek();
    const linkedOnce = runDesk(week, [link(week, 1, "L08", "R07")]);
    for (const lineId of ["L12", "L05"]) {
      const result = runDesk(week, [link(week, 1, "L08", "R07"), link(week, 2, lineId, "R07")]);
      expectRejected(result, [2]);
      expect(result.payments).toEqual(linkedOnce.payments);
      expect(paymentOf(result, lineId).receiptIds).not.toContain("R07");
      checkAlwaysTrue(week, result);
    }
  });

  // SPEC.md section 8.8: a reviewer may unlink a paper. Invoice 4417 (receipt
  // R03) is the only paper of L05. Without it the bank's words "SUNRISE CEMENT
  // DEPOT" match no row of section 8.1, and the caption M04 was tied only
  // through that paper's photo (section 8.4): it states no amount and no number
  // of its own. So no rule fires on L05 and its fields are questions. The
  // refund on L17 follows the line that invoice 4417 is linked to (section 8.5).
  // With the invoice linked to no line there is nothing to follow, so the desk
  // asks which purchase was refunded. The invoice ends on the list of receipts
  // with no bank payment (section 8.3, item 8).
  it("takes the invoice away from L05 when the reviewer unlinks it, so the refund on L17 has nothing to follow", () => {
    const week = loadSampleWeek();
    const first = runDesk(week, []);
    expect(paymentOf(first, "L05").receiptIds).toEqual(["R03"]);
    const siteBefore = supportedOf(paymentOf(first, "L17").site, "L17 site on the first run");
    expect(siteBefore.evidence.some((evidence) => evidence.kind === "follows" && evidence.lineId === "L05")).toBe(true);

    const result = runDesk(week, [unlink(week, 1, "R03")]);
    expect(result.rejectedActions).toEqual([]);
    const purchase = paymentOf(result, "L05");
    expect(purchase.receiptIds).toEqual([]);
    for (const name of FIELD_NAMES) {
      expect(fieldOf(purchase, name).state, `L05 ${name} is a question.`).toBe("question");
    }
    expect(purchase.status).toBe("WAITING");
    expect(result.unusedReceipts.map((unused) => unused.receiptId)).toContain("R03");

    const refund = paymentOf(result, "L17");
    expect(askedOf(refund.site, "L17 site").questionId).toBe("Q-L17-refund_for");
    expect(askedOf(refund.category, "L17 category").questionId).toBe("Q-L17-refund_for");
    expect(refund.status).toBe("WAITING");
    expect(questionOf(result, "Q-L17-refund_for").kind).toBe("refund_for");
    checkAlwaysTrue(week, result);
  });

  // SPEC.md section 3: a bank line is never changed, merged or removed. Section
  // 8.8: a reviewer may not change, add, merge or delete a bank line (section
  // 13, items 1 and 17). No action has a way to ask for it, and no mix of
  // actions may do it by accident. The list below uses every kind of action,
  // good ones and ones the desk must refuse. The refused ones are numbers 17 to
  // 20: a question that does not exist, another week's fingerprint, a link far
  // above the paper's total, and a correction whose basis is not in the week.
  it("never changes a bank line, whatever the builder and the reviewer do", () => {
    const week = loadSampleWeek();
    const linesBefore = structuredClone(week.bank.lines);
    const controlBefore = structuredClone(week.bank.control);
    const first = runDesk(week, []);

    const actions: Action[] = [
      answer(week, 1, "Q-L16-confirm_paper-R12", "yes"),
      acceptLine(week, 2, "L02", seenTexts(paymentOf(first, "L02"))),
      correct(week, 3, "L02", "site", HOUSE_2, { evidenceId: "R01" }),
      correct(week, 4, "L01", "for", "A deposit, as the builder told me", { toldByBuilder: true }),
      correct(week, 5, "L05", "category", { kind: "none" }, { evidenceId: "L05" }),
      askBuilder(week, 6, "L03", "category"),
      setAside(week, 7, "R11"),
      setAside(week, 8, "M04"),
      setAside(week, 9, "L20"),
      link(week, 10, "L08", "R07"),
      unlink(week, 11, "R03"),
      fixReading(week, 12, "R04", { sites: ["Plot 14"] }),
      reopen(week, 13, "L02", "site"),
      putBack(week, 14, "R11"),
      answer(week, 15, "Q-L19-owner_transfer", "not_sure"),
      { ...answer(week, 16, "Q-L13-client_money", "finished"), by: "reviewer" },
      answer(week, 17, "Q-L99-what_for", "cement_steel"),
      { ...answer(week, 18, "Q-L06-which_site", "site:house-3"), fingerprint: otherFingerprint(week) },
      link(week, 19, "L05", "R07"),
      correct(week, 20, "L04", "site", { kind: "office" }, { evidenceId: "R99" }),
    ];
    const result = runDesk(week, actions);

    expect(result.payments.map((payment) => payment.line)).toEqual(week.bank.lines);
    expect(result.payments.map((payment) => payment.line)).toEqual(linesBefore);
    expect(week.bank.lines).toEqual(linesBefore);
    expect(week.bank.control).toEqual(controlBefore);
    checkBankLines(week, result);
    expect(result.rejectedActions.map((rejected) => rejected.seq)).toEqual(expect.arrayContaining([17, 18, 19, 20]));
  });
});
