// One change, one flip.
//
// Each test here changes exactly one thing in the made-up sample week, runs the
// desk again, and checks two things: the lines that should change did change in
// the way SPEC.md says, and every other payment is the same as before.
//
// These tests were written by an independent tester who had not seen the code in
// src/core/. Every expected outcome was worked out by hand, by applying SPEC.md
// to the files in src/sample/. The comment above each test names the section of
// SPEC.md it rests on. No test checks the wording of a question, a reason or a
// notice.
//
// Everything in the sample is made up. Money is a whole number of the smallest
// unit, so 3,450.00 is written 345_000.
import { describe, expect, it } from "vitest";
import { runDesk } from "../src/core/desk.ts";
import type {
  CategoryValue,
  DeskResult,
  Field,
  FieldName,
  MessageReading,
  PaperKind,
  Payment,
  Profile,
  Question,
  Read,
  ReceiptReading,
  SiteValue,
  Supported,
  WeekInput,
} from "../src/core/types.ts";
import { SAMPLE_MESSAGE_READINGS } from "../src/sample/message-readings.ts";
import { SAMPLE_PROFILE } from "../src/sample/profile.ts";
import { SAMPLE_RECEIPTS } from "../src/sample/receipts.ts";
import { SAMPLE_BANK_CSV, SAMPLE_CHAT, answer, buildWeek, loadSampleWeek } from "../src/sample/week.ts";

// ---------------------------------------------------------------- small values

const FIELDS: FieldName[] = ["for", "site", "category"];

/** Money out and money in of the sample bank export: 570,650.00 and 655,000.00 (SPEC.md section 14). */
const BANK_MONEY_OUT = 57_065_000;
const BANK_MONEY_IN = 65_500_000;

const clear = <T>(value: T): Read<T> => ({ value, state: "clear" });
const absent = <T>(): Read<T> => ({ value: null, state: "absent" });

const atSite = (siteId: string): SiteValue => ({ kind: "site", siteId });
const inCategory = (code: string): CategoryValue => ({ kind: "code", code });

// ---------------------------------------------------------------- building a changed week

/** The five parts a week is built from. */
interface Parts {
  bankCsv: string;
  chat: string;
  receipts: ReceiptReading[];
  messageReadings: MessageReading[];
  profile: Profile;
}

/** A deep copy, so that a test can change its copy and never touch the sample itself. */
function copy<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/** The unchanged sample, as fresh copies. */
function sampleParts(): Parts {
  return {
    bankCsv: SAMPLE_BANK_CSV,
    chat: SAMPLE_CHAT,
    receipts: copy(SAMPLE_RECEIPTS),
    messageReadings: copy(SAMPLE_MESSAGE_READINGS),
    profile: copy(SAMPLE_PROFILE),
  };
}

/** One change to the sample week. */
interface Flip {
  /** A change made to the parts before the week is built, such as a different reading. */
  parts?: (parts: Parts) => void;
  /** Something taken out of the week after it is built, such as one message. */
  week?: (built: WeekInput) => WeekInput;
}

/**
 * Runs the desk twice with no answers: once on the unchanged week and once on
 * the changed week. Both weeks are built the same way, from the sample's parts.
 */
function runFlip(flip: Flip): { before: DeskResult; week: WeekInput; after: DeskResult } {
  const before = runDesk(buildWeek(sampleParts()), []);
  const parts = sampleParts();
  flip.parts?.(parts);
  const built = buildWeek(parts);
  const week = flip.week === undefined ? built : flip.week(built);
  return { before, week, after: runDesk(week, []) };
}

function receipt(parts: Parts, receiptId: string): ReceiptReading {
  const found = parts.receipts.find((reading) => reading.id === receiptId);
  if (found === undefined) throw new Error(`The sample has no receipt ${receiptId}.`);
  return found;
}

function messageReading(parts: Parts, messageId: string): MessageReading {
  const found = parts.messageReadings.find((reading) => reading.messageId === messageId);
  if (found === undefined) throw new Error(`The sample has no reading for message ${messageId}.`);
  return found;
}

function setFirstItemAmount(reading: ReceiptReading, amountMinor: number): void {
  const first = reading.items.value?.[0];
  if (first === undefined) throw new Error(`Receipt ${reading.id} has no first item.`);
  first.amountMinor = amountMinor;
}

function itemsTotal(reading: ReceiptReading): number {
  return (reading.items.value ?? []).reduce((sum, item) => sum + (item.amountMinor ?? 0), 0);
}

/**
 * Takes one caption out of a built week and keeps the photo it was sent with.
 * The message is removed from the built week, not from the chat text, so that
 * every other message keeps its id and the other payments can be compared.
 */
function withoutCaption(week: WeekInput, messageId: string, photoOf: string): WeekInput {
  const message = week.messages.find((m) => m.id === messageId);
  expect(message?.captionOf, `${messageId} should be the caption sent with the photo of ${photoOf}`).toBe(photoOf);
  return {
    ...week,
    messages: week.messages.filter((m) => m.id !== messageId),
    messageReadings: week.messageReadings.filter((reading) => reading.messageId !== messageId),
  };
}

/** Takes receipts out of a built week, together with the chat's record of their photos. */
function withoutReceipts(week: WeekInput, receiptIds: string[]): WeekInput {
  for (const receiptId of receiptIds) {
    expect(week.receipts.map((reading) => reading.id), `the sample should have ${receiptId}`).toContain(receiptId);
  }
  const captions = week.messages.filter((m) => m.captionOf !== undefined && receiptIds.includes(m.captionOf));
  expect(captions, "these photos should have no caption").toEqual([]);
  return {
    ...week,
    receipts: week.receipts.filter((reading) => !receiptIds.includes(reading.id)),
    photoSends: week.photoSends.filter((photo) => !receiptIds.includes(photo.receiptId)),
  };
}

/** A week with the bank export only: no receipts, no photos and no messages. */
function withNothingButTheBank(week: WeekInput): WeekInput {
  return { ...week, receipts: [], messages: [], photoSends: [], messageReadings: [] };
}

// ---------------------------------------------------------------- reading a result

function payment(result: DeskResult, lineId: string): Payment {
  const found = result.payments.find((p) => p.line.id === lineId);
  if (found === undefined) throw new Error(`The result has no payment for bank line ${lineId}.`);
  return found;
}

function question(result: DeskResult, questionId: string): Question {
  const found = result.questions.find((q) => q.id === questionId);
  if (found === undefined) throw new Error(`The result has no question ${questionId}.`);
  return found;
}

function openQuestionIds(result: DeskResult): string[] {
  return result.questions
    .filter((q) => q.state === "open")
    .map((q) => q.id)
    .sort();
}

function openQuestionIdsOn(result: DeskResult, lineId: string): string[] {
  return result.questions
    .filter((q) => q.state === "open" && q.lineId === lineId)
    .map((q) => q.id)
    .sort();
}

/** The open questions of the first run, with the named ones taken away and added. */
function idsAfter(before: DeskResult, change: { added?: string[]; removed?: string[] }): string[] {
  const added = change.added ?? [];
  const removed = change.removed ?? [];
  const start = openQuestionIds(before);
  for (const id of removed) expect(start, `the first run should ask ${id}`).toContain(id);
  for (const id of added) expect(start, `the first run should not ask ${id}`).not.toContain(id);
  return [...start.filter((id) => !removed.includes(id)), ...added].sort();
}

function choiceIds(asked: Question): string[] {
  return asked.choices.map((choice) => choice.id);
}

function unusedReceiptIds(result: DeskResult): string[] {
  return result.unusedReceipts.map((unused) => unused.receiptId);
}

function unusedMessageIds(result: DeskResult): string[] {
  return result.unusedMessages.map((unused) => unused.messageId);
}

/** A filled field of a payment. Throws when the field is a question. */
function filled(result: DeskResult, lineId: string, field: FieldName): Supported<unknown> {
  const value: Field<unknown> = payment(result, lineId)[field];
  if (value.state !== "supported") {
    throw new Error(`${lineId} ${field} is a question (${value.questionId}), but it should be filled.`);
  }
  return value;
}

/** The kinds of evidence a filled field shows, each kind once, in A to Z order. */
function evidenceKinds(field: Supported<unknown>): string[] {
  return Array.from(new Set(field.evidence.map((evidence) => evidence.kind))).sort();
}

/** The receipts a filled field quotes, each once, in A to Z order. */
function receiptsBehind(field: Supported<unknown>): string[] {
  const ids: string[] = [];
  for (const evidence of field.evidence) {
    if (evidence.kind === "receipt") ids.push(evidence.receiptId);
  }
  return Array.from(new Set(ids)).sort();
}

// ---------------------------------------------------------------- checks used by many tests

/** The field is filled, the named rule fired, and (when given) the value is the one expected. */
function expectFilled(
  result: DeskResult,
  lineId: string,
  field: FieldName,
  ruleId: string,
  value?: SiteValue | CategoryValue,
): Supported<unknown> {
  const got = filled(result, lineId, field);
  expect(got.ruleIds, `${lineId} ${field} should rest on ${ruleId}`).toContain(ruleId);
  if (value !== undefined) expect(got.value, `${lineId} ${field}`).toEqual(value);
  return got;
}

/** The field is filled in both runs and holds the same value in both. */
function expectValueKept(after: DeskResult, before: DeskResult, lineId: string, field: FieldName): void {
  expect(filled(after, lineId, field).value, `${lineId} ${field}`).toEqual(filled(before, lineId, field).value);
}

/**
 * The field is a question. The question it points at exists, is open and
 * settles this field (SPEC.md section 9, check K6). Returns the question's id.
 *
 * A question settles a field in one of two ways. Either the field is in its
 * list of fields an answer can fill, or it is a link question on the same bank
 * line: its answer decides whether a paper is linked, and the paper then fills
 * the fields (section 8.6, point 1).
 */
function waitingOn(result: DeskResult, lineId: string, field: FieldName): string {
  const value: Field<unknown> = payment(result, lineId)[field];
  if (value.state !== "question") {
    throw new Error(`${lineId} ${field} is filled, but it should be a question.`);
  }
  const asked = question(result, value.questionId);
  expect(asked.state, `question ${asked.id}`).toBe("open");
  const fillsIt = asked.settles.some((ref) => ref.lineId === lineId && ref.field === field);
  const decidesItsPaper = asked.settlesLink && asked.lineId === lineId;
  expect(fillsIt || decidesItsPaper, `question ${asked.id} should settle ${lineId} ${field}`).toBe(true);
  return value.questionId;
}

/** The field is a question and waits on exactly the named question. */
function expectWaitsOn(result: DeskResult, lineId: string, field: FieldName, questionId: string): void {
  expect(payment(result, lineId)[field], `${lineId} ${field}`).toMatchObject({ state: "question", questionId });
  expect(waitingOn(result, lineId, field)).toBe(questionId);
}

/** The named payments are the same, in every part, as on the first run. */
function expectSamePayments(after: DeskResult, before: DeskResult, lineIds: string[]): void {
  for (const lineId of lineIds) {
    expect(payment(after, lineId), `bank line ${lineId} should be the same as on the first run`).toEqual(
      payment(before, lineId),
    );
  }
}

/** Every bank line is still there, in bank order, and every line not named is the same as before. */
function expectOthersUnchanged(after: DeskResult, before: DeskResult, changedLineIds: string[]): void {
  const order = before.payments.map((p) => p.line.id);
  expect(after.payments.map((p) => p.line.id)).toEqual(order);
  expectSamePayments(
    after,
    before,
    order.filter((lineId) => !changedLineIds.includes(lineId)),
  );
}

/** No hard check of SPEC.md section 9 (K1, K2 and so on) fails on this result. */
function expectHardChecksPass(result: DeskResult): void {
  const failed = result.checks.filter((check) => /^K\d+$/.test(check.id) && !check.passed).map((check) => check.id);
  expect(failed, "hard checks that failed").toEqual([]);
}

// ---------------------------------------------------------------- the starting point

describe("the starting point of every flip", () => {
  // SPEC.md section 13, point 18: the same input gives the same result. The flips
  // below build the week from its parts, so this test first shows that building
  // the unchanged parts gives the same payments as loadSampleWeek().
  it("gives the same payments whether the sample week is loaded or built from its unchanged parts", () => {
    const loaded = runDesk(loadSampleWeek(), []);
    const built = runDesk(buildWeek(sampleParts()), []);

    expect(built.payments).toEqual(loaded.payments);
    expect(openQuestionIds(built)).toEqual(openQuestionIds(loaded));
  });

  // SPEC.md section 14: rows 1, 2, 3, 5, 11, 14, 15, 17, 18 and 20 are checked on
  // the first run and the other ten wait, with 12 questions on 10 payments. The
  // question ids follow API.md and sections 8.3, 8.5 and 8.6: one link question
  // each for rows 4, 7 and 16, "what did this buy" and "which site" for row 8,
  // one question each for rows 6, 9, 12, 13 and 19, and two for the fuel on row 10.
  it("starts from ten checked lines and twelve open questions on ten payments", () => {
    const first = runDesk(buildWeek(sampleParts()), []);
    const checked = first.payments.filter((p) => p.status === "CHECKED").map((p) => p.line.id);

    expect(first.payments).toHaveLength(20);
    expect(checked).toEqual(["L01", "L02", "L03", "L05", "L11", "L14", "L15", "L17", "L18", "L20"]);
    expect(openQuestionIds(first)).toEqual(
      [
        "Q-L04-cash_for_bill-R10",
        "Q-L06-which_site",
        "Q-L07-which_paper",
        "Q-L08-what_for",
        "Q-L08-which_site",
        "Q-L09-conflict-site",
        "Q-L10-mixed_use",
        "Q-L10-which_site",
        "Q-L12-mixed_use",
        "Q-L13-client_money",
        "Q-L16-confirm_paper-R12",
        "Q-L19-owner_transfer",
      ].sort(),
    );
    expect(first.secondPhotos).toEqual([{ receiptId: "R02", sameAs: "R01" }]);
    expectHardChecksPass(first);
  });
});

// ---------------------------------------------------------------- flips in the messages

describe("one change in the messages", () => {
  // Flip 1. SPEC.md section 8.5, Site: with the caption gone, no source names a
  // site for the cement payment. The invoice's "Deliver to" is empty and the
  // bank's words name no house, so Site is a question, and section 8.6 makes it
  // "which site". What for and Category still come from the invoice (FOR-R,
  // CAT-I). The refund rule of section 8.5 then says: "If that line's field is a
  // question, the refund's field waits on the same question". The refund's
  // Category still follows the purchase (CAT-F, 5010).
  it("asks which site the cement was for when its caption is gone, and makes the refund wait on the same question", () => {
    const { before, week, after } = runFlip({ week: (built) => withoutCaption(built, "M04", "R03") });

    // Before the change both lines are checked. The photo of the invoice stays in the chat.
    expect(payment(before, "L05").status).toBe("CHECKED");
    expect(payment(before, "L17").status).toBe("CHECKED");
    expect(week.photoSends.map((photo) => photo.receiptId)).toContain("R03");

    const cement = payment(after, "L05");
    expect(cement.receiptIds).toEqual(["R03"]);
    expect(cement.messageIds).toEqual([]);
    expectWaitsOn(after, "L05", "site", "Q-L05-which_site");
    expectValueKept(after, before, "L05", "for");
    expect(evidenceKinds(expectFilled(after, "L05", "for", "FOR-R"))).not.toContain("message");
    expectFilled(after, "L05", "category", "CAT-I", inCategory("5010"));
    expect(cement.status).toBe("WAITING");

    const refund = payment(after, "L17");
    expect(refund.receiptIds).toEqual(["R13"]);
    expectWaitsOn(after, "L17", "site", "Q-L05-which_site");
    expectFilled(after, "L17", "category", "CAT-F", inCategory("5010"));
    expectValueKept(after, before, "L17", "for");
    expect(refund.status).toBe("WAITING");
    // The refund has no question of its own: it shares the cement line's question.
    expect(openQuestionIdsOn(after, "L17")).toEqual([]);

    const asked = question(after, "Q-L05-which_site");
    expect(asked.kind).toBe("which_site");
    expect(asked.lineId).toBe("L05");
    expect(choiceIds(asked)).toEqual([
      "site:house-1",
      "site:house-2",
      "site:house-3",
      "office",
      "not_a_site_cost",
      "shared",
      "not_sure",
    ]);

    expect(openQuestionIds(after)).toEqual(idsAfter(before, { added: ["Q-L05-which_site"] }));
    expectOthersUnchanged(after, before, ["L05", "L17"]);
    expectHardChecksPass(after);
  });

  // Flip 1, one step further. SPEC.md section 8.5, the refund rule: the refund
  // waits on the purchase's question "so one answer fills both". Section 8.8: an
  // answer fills the field its question settles and stays as its evidence
  // (SITE-A). Section 13, point 14: the refund follows its purchase on every run
  // and is never copied, so its site still rests on the purchase line.
  it("fills the cement's site and the refund's site from one answer to that question", () => {
    const { week } = runFlip({ week: (built) => withoutCaption(built, "M04", "R03") });
    const after = runDesk(week, [answer(week, 1, "Q-L05-which_site", "site:house-3")]);

    expect(after.rejectedActions).toEqual([]);
    expect(question(after, "Q-L05-which_site").state).toBe("answered");

    const cementSite = expectFilled(after, "L05", "site", "SITE-A", atSite("house-3"));
    expect(evidenceKinds(cementSite)).toContain("answer");
    expect(cementSite.by).toBe("builder");

    const refundSite = expectFilled(after, "L17", "site", "SITE-F", atSite("house-3"));
    expect(evidenceKinds(refundSite)).toContain("follows");

    expect(payment(after, "L05").status).toBe("CHECKED");
    expect(payment(after, "L17").status).toBe("CHECKED");
    expectHardChecksPass(after);
  });

  // Flip 15. SPEC.md section 14, "An honest limit, also tested": take the mixer's
  // caption away and the desk fills the site from the slip. Section 8.5, Site:
  // the hire slip is now the only source that names a site ("Site: Plot 14",
  // which is House 3), so the site is filled by SITE-R.
  it("fills the mixer's site from the hire slip when the caption that disagrees is gone", () => {
    const { before, week, after } = runFlip({ week: (built) => withoutCaption(built, "M07", "R08") });

    // Before the change the slip and its caption disagree, so the site is a question.
    expectWaitsOn(before, "L09", "site", "Q-L09-conflict-site");
    expect(payment(before, "L09").status).toBe("WAITING");
    expect(week.photoSends.map((photo) => photo.receiptId)).toContain("R08");

    const mixer = payment(after, "L09");
    expect(mixer.receiptIds).toEqual(["R08"]);
    expect(mixer.messageIds).toEqual([]);
    const site = expectFilled(after, "L09", "site", "SITE-R", atSite("house-3"));
    expect(site.ruleIds).not.toContain("SITE-M");
    expect(evidenceKinds(site)).toEqual(["receipt"]);
    expect(receiptsBehind(site)).toEqual(["R08"]);
    expectValueKept(after, before, "L09", "for");
    expect(evidenceKinds(expectFilled(after, "L09", "for", "FOR-R"))).not.toContain("message");
    expectFilled(after, "L09", "category", "CAT-I", inCategory("5050"));
    expect(mixer.status).toBe("CHECKED");

    expect(openQuestionIds(after)).toEqual(idsAfter(before, { removed: ["Q-L09-conflict-site"] }));
    expectOthersUnchanged(after, before, ["L09"]);
    expectHardChecksPass(after);
  });

  // Flip 16. SPEC.md section 8.5: "Cash withdrawals and owner transfers take
  // nothing from papers or messages. Every field comes from their own question."
  // The message states 20,000, which is the amount of the cash withdrawal and of
  // no other line, so it can touch no other payment (section 8.4). The whole cash
  // payment is not compared, because a notice beside it may name the kind of
  // message, and SPEC.md does not fix that wording.
  it("fills nothing on the cash withdrawal from a message, even when the message is read as a fact", () => {
    const { before, after } = runFlip({
      parts: (parts) => {
        const reading = messageReading(parts, "M01");
        expect(reading.kind).toBe("request");
        reading.kind = "fact";
      },
    });

    const cashBefore = payment(before, "L04");
    const cash = payment(after, "L04");
    for (const field of FIELDS) {
      expectWaitsOn(after, "L04", field, "Q-L04-cash_for_bill-R10");
      expect(cash[field], `L04 ${field}`).toEqual(cashBefore[field]);
    }
    expect(cash.status).toBe("WAITING");
    expect(cash.receiptIds).toEqual([]);
    expect(cash.messageIds).toEqual(cashBefore.messageIds);

    expect(openQuestionIds(after)).toEqual(openQuestionIds(before));
    expectOthersUnchanged(after, before, ["L04"]);
    expectHardChecksPass(after);
  });

  // Flip 17. SPEC.md section 8.4: a message is tied only as the caption of a
  // linked receipt's photo, or by an amount or a reference it states. Next week's
  // plan is no caption and states neither, so it is tied to no line whatever
  // kind it is read as. Section 8.5: a message that is not tied is never enough
  // for a site. So no payment changes at all.
  it("does not let next week's plan touch any payment, even when it is read as a fact", () => {
    const { before, after } = runFlip({
      parts: (parts) => {
        const reading = messageReading(parts, "M05");
        expect(reading.kind).toBe("plan");
        reading.kind = "fact";
      },
    });

    expect(after.payments).toEqual(before.payments);
    for (const p of after.payments) {
      expect(p.messageIds, `bank line ${p.line.id}`).not.toContain("M05");
    }
    expect(unusedMessageIds(before)).toContain("M05");
    expect(unusedMessageIds(after)).toContain("M05");
    expect(openQuestionIds(after)).toEqual(openQuestionIds(before));
    expectHardChecksPass(after);
  });
});

// ---------------------------------------------------------------- flips in what a paper says

describe("one change in what a paper says", () => {
  // Flip 2. SPEC.md section 8.3: a strong fit needs dates at most 3 days apart.
  // A bill dated 23 November is 4 days before the payment of 27 November, so the
  // line has no candidate. The bill is then a near miss in exactly one way, (b)
  // "dated 4 to 31 days before the bank line", and the only one for this line, so
  // the desk asks "is this the paper" and links nothing before "Yes". Section 8.6,
  // point 1: while that question is open, every open field waits on it. The bank's
  // words match no row of section 8.1, so all three fields are open.
  it("does not link the plumber's bill when it is dated four days before the payment", () => {
    const { before, after } = runFlip({
      parts: (parts) => {
        receipt(parts, "R11").date = clear("2026-11-23");
      },
    });

    expect(payment(before, "L15").receiptIds).toEqual(["R11"]);
    expect(payment(before, "L15").status).toBe("CHECKED");

    const plumber = payment(after, "L15");
    expect(plumber.receiptIds).toEqual([]);
    for (const field of FIELDS) expectWaitsOn(after, "L15", field, "Q-L15-confirm_paper-R11");
    expect(plumber.status).toBe("WAITING");

    const asked = question(after, "Q-L15-confirm_paper-R11");
    expect(asked.kind).toBe("confirm_paper");
    expect(asked.lineId).toBe("L15");
    expect(asked.receiptIds).toEqual(["R11"]);
    expect(asked.settlesLink).toBe(true);
    // The date differs, not the amount, so the answers are a plain yes or no.
    expect(choiceIds(asked)).toEqual(["yes", "no", "not_sure"]);

    // Section 8.3, point 8: a receipt that is not linked is listed as having no bank payment.
    expect(unusedReceiptIds(after)).toContain("R11");
    expect(openQuestionIds(after)).toEqual(idsAfter(before, { added: ["Q-L15-confirm_paper-R11"] }));
    expectOthersUnchanged(after, before, ["L15"]);
    expectHardChecksPass(after);
  });

  // Flip 3. SPEC.md section 6: the bank's reference 2231 and the paper's number
  // 2213 both exist and their keys differ. Section 8.3: a strong fit needs that
  // the references do not differ, so nothing is linked. The first photo is a near
  // miss in exactly one way, (d) "the references differ", so the desk asks one
  // yes or no question about it. Section 7: the two photos still agree with each
  // other in name, number, date and total, so the later one is still a second
  // photo and counts for nothing on its own.
  it("does not link the steel invoice when both photos read its number as 2213, not 2231", () => {
    const { before, after } = runFlip({
      parts: (parts) => {
        receipt(parts, "R01").number = clear("2213");
        receipt(parts, "R02").number = clear("2213");
      },
    });

    expect(payment(before, "L02").receiptIds).toEqual(["R01"]);
    expect(payment(before, "L02").status).toBe("CHECKED");

    const steel = payment(after, "L02");
    expect(steel.receiptIds).toEqual([]);
    for (const field of FIELDS) expectWaitsOn(after, "L02", field, "Q-L02-confirm_paper-R01");
    expect(steel.status).toBe("WAITING");
    expect(openQuestionIdsOn(after, "L02")).toEqual(["Q-L02-confirm_paper-R01"]);

    const asked = question(after, "Q-L02-confirm_paper-R01");
    expect(asked.kind).toBe("confirm_paper");
    expect(asked.receiptIds).toContain("R01");
    expect(asked.settlesLink).toBe(true);
    // The number differs, not the amount, so the answers are a plain yes or no.
    expect(choiceIds(asked)).toEqual(["yes", "no", "not_sure"]);

    expect(after.secondPhotos).toContainEqual({ receiptId: "R02", sameAs: "R01" });
    expect(unusedReceiptIds(after)).toContain("R01");
    expect(unusedReceiptIds(after)).not.toContain("R02");

    expect(openQuestionIds(after)).toEqual(idsAfter(before, { added: ["Q-L02-confirm_paper-R01"] }));
    expectOthersUnchanged(after, before, ["L02"]);
    expectHardChecksPass(after);
  });

  // Flip 4. SPEC.md section 8.3: a strong fit needs the amount to pay to equal
  // the bank amount exactly. 84,999.99 is not 85,000.00, so nothing is linked.
  // The invoice is a near miss in exactly one way, (a) "the amount differs", so
  // the question offers the "amount differs" answers of section 8.7. Section 8.4:
  // the caption belongs to a photo whose receipt is not linked, and it states no
  // amount and no reference, so it is tied to nothing. Section 8.5, the refund
  // rule: the refunded number must agree with a paper linked to a money-out line.
  // Invoice 4417 is no longer linked, so "the desk asks which purchase it was for".
  it("does not link the cement invoice when its total is 0.01 less than the payment, and then asks which purchase the refund was for", () => {
    const { before, after } = runFlip({
      parts: (parts) => {
        const invoice = receipt(parts, "R03");
        setFirstItemAmount(invoice, 4_999_999);
        invoice.totalMinor = clear(8_499_999);
        // The items still add up, so the reading stays usable (section 7).
        expect(itemsTotal(invoice)).toBe(8_499_999);
      },
    });

    expect(payment(before, "L05").receiptIds).toEqual(["R03"]);
    expect(payment(before, "L05").status).toBe("CHECKED");
    expect(payment(before, "L17").status).toBe("CHECKED");

    const cement = payment(after, "L05");
    expect(cement.receiptIds).toEqual([]);
    expect(cement.messageIds).toEqual([]);
    for (const field of FIELDS) expectWaitsOn(after, "L05", field, "Q-L05-confirm_paper-R03");
    expect(cement.status).toBe("WAITING");

    const isThisThePaper = question(after, "Q-L05-confirm_paper-R03");
    expect(isThisThePaper.kind).toBe("confirm_paper");
    expect(isThisThePaper.receiptIds).toEqual(["R03"]);
    expect(isThisThePaper.settlesLink).toBe(true);
    expect(choiceIds(isThisThePaper)).toEqual([
      "yes_part",
      "yes_discount",
      "yes_also_other",
      "yes_held_back",
      "no",
      "not_sure",
    ]);

    const refund = payment(after, "L17");
    expect(refund.receiptIds).toEqual(["R13"]);
    expectValueKept(after, before, "L17", "for");
    expectFilled(after, "L17", "for", "FOR-R");
    expectWaitsOn(after, "L17", "site", "Q-L17-refund_for");
    expectWaitsOn(after, "L17", "category", "Q-L17-refund_for");
    expect(refund.status).toBe("WAITING");
    expect(question(after, "Q-L17-refund_for").kind).toBe("refund_for");
    expect(question(after, "Q-L17-refund_for").lineId).toBe("L17");

    expect(unusedReceiptIds(after)).toContain("R03");
    expect(unusedMessageIds(after)).toContain("M04");
    expect(openQuestionIds(after)).toEqual(
      idsAfter(before, { added: ["Q-L05-confirm_paper-R03", "Q-L17-refund_for"] }),
    );
    expectOthersUnchanged(after, before, ["L05", "L17"]);
    expectHardChecksPass(after);
  });

  // Flip 6. SPEC.md section 7: a part that is unsure is invisible to every rule,
  // which is why the bricks have no site on the first run. Once the slip's site
  // reads clearly as "Plot 14", section 8.5 fills the site from the paper
  // (SITE-R): the slip is the only source that names a site, and section 6 says
  // Plot 14 is a name of House 3. The caption still names no site.
  it("fills the bricks' site from the kiln slip once its plot number is read clearly", () => {
    const { before, after } = runFlip({
      parts: (parts) => {
        receipt(parts, "R04").sites = clear(["Plot 14"]);
      },
    });

    expectWaitsOn(before, "L06", "site", "Q-L06-which_site");
    expect(payment(before, "L06").status).toBe("WAITING");

    const bricks = payment(after, "L06");
    expect(bricks.receiptIds).toEqual(["R04"]);
    const site = expectFilled(after, "L06", "site", "SITE-R", atSite("house-3"));
    expect(evidenceKinds(site)).toEqual(["receipt"]);
    expect(receiptsBehind(site)).toEqual(["R04"]);
    expectValueKept(after, before, "L06", "for");
    expectFilled(after, "L06", "category", "CAT-I", inCategory("5020"));
    expect(bricks.status).toBe("CHECKED");

    expect(openQuestionIds(after)).toEqual(idsAfter(before, { removed: ["Q-L06-which_site"] }));
    expectOthersUnchanged(after, before, ["L06"]);
    expectHardChecksPass(after);
  });

  // Flip 7. SPEC.md section 8.3: the new cash memo is a strong fit for the
  // hardware payment (same amount, same day, the names agree, not marked as paid
  // in cash). It is the line's only candidate and fits no other line, so the desk
  // links it. Section 8.5 then fills What for from its item (FOR-R) and Site from
  // "Plot 14" (SITE-R, House 3). Section 8.2: the name part "Wire nails" ends
  // with "nail" on a goods paper, so the category is 6010 (CAT-I). The first cash
  // memo is still marked as paid in cash, so it is still linked to nothing, and
  // its caption is still tied to nothing.
  it("fills the hardware line from a cash memo for the same amount that is not marked as paid in cash", () => {
    const { before, after } = runFlip({
      parts: (parts) => {
        parts.receipts.push({
          id: "R15",
          image: "R15.svg",
          readBy: "typed",
          title: clear("Cash memo"),
          kind: clear<PaperKind>("goods"),
          supplier: clear("City Hardware Mart"),
          number: clear("7740"),
          date: clear("2026-11-25"),
          totalMinor: clear(345_000),
          paidBeforeMinor: absent(),
          balanceMinor: absent(),
          paidInCash: absent(),
          againstNumber: absent(),
          sites: clear(["Plot 14"]),
          items: clear([{ text: "Wire nails, 12 kg", amountMinor: 345_000 }]),
          unreadableNotes: [],
        });
      },
    });

    expect(payment(before, "L08").receiptIds).toEqual([]);
    expect(payment(before, "L08").status).toBe("WAITING");

    const hardware = payment(after, "L08");
    expect(hardware.receiptIds).toEqual(["R15"]);
    expect(hardware.linkedBy).toBe("desk");
    expect(hardware.messageIds).toEqual([]);
    const whatFor = expectFilled(after, "L08", "for", "FOR-R");
    expect(String(whatFor.value)).toContain("Wire nails");
    const site = expectFilled(after, "L08", "site", "SITE-R", atSite("house-3"));
    expect(evidenceKinds(site)).toEqual(["receipt"]);
    expect(receiptsBehind(site)).toEqual(["R15"]);
    expectFilled(after, "L08", "category", "CAT-I", inCategory("6010"));
    expect(hardware.status).toBe("CHECKED");

    expect(unusedReceiptIds(after)).toContain("R07");
    expect(unusedReceiptIds(after)).not.toContain("R15");
    expect(openQuestionIds(after)).toEqual(
      idsAfter(before, { removed: ["Q-L08-what_for", "Q-L08-which_site"] }),
    );
    expectOthersUnchanged(after, before, ["L08"]);
    expectHardChecksPass(after);
  });

  // Flip 8. SPEC.md section 8.3, points 3 and 4: with two slips that fit, the
  // sand line gets one "which paper" question and nothing is linked. With one
  // slip left, that slip is the line's only candidate and fits no other line, so
  // the desk links it. Section 8.5 fills the site from "Plot 19" (SITE-R, House
  // 2), and section 8.2 maps "Sand" and "Crush" on a goods paper to 5020 (CAT-I).
  it("links the one sand slip that is left and fills the line from it", () => {
    const { before, after } = runFlip({ week: (built) => withoutReceipts(built, ["R06"]) });

    expect(payment(before, "L07").receiptIds).toEqual([]);
    for (const field of FIELDS) expectWaitsOn(before, "L07", field, "Q-L07-which_paper");

    const sand = payment(after, "L07");
    expect(sand.receiptIds).toEqual(["R05"]);
    expect(sand.linkedBy).toBe("desk");
    const whatFor = expectFilled(after, "L07", "for", "FOR-R");
    expect(String(whatFor.value)).toContain("Sand");
    const site = expectFilled(after, "L07", "site", "SITE-R", atSite("house-2"));
    expect(evidenceKinds(site)).toEqual(["receipt"]);
    expect(receiptsBehind(site)).toEqual(["R05"]);
    expectFilled(after, "L07", "category", "CAT-I", inCategory("5020"));
    expect(sand.status).toBe("CHECKED");

    expect(unusedReceiptIds(after)).not.toContain("R05");
    expect(openQuestionIds(after)).toEqual(idsAfter(before, { removed: ["Q-L07-which_paper"] }));
    expectOthersUnchanged(after, before, ["L07"]);
    expectHardChecksPass(after);
  });

  // Flip 9. SPEC.md section 8.3: the direction fits only for "a money_back paper
  // with money in; any other with money out". Read as goods, the credit note
  // cannot fit the refund, which is money in, and it cannot be a near miss
  // either, because a near miss needs the right direction. It also fits no
  // money-out line, because no payment is for 5,000.00. So it is listed as having
  // no bank payment. Section 8.5: What for falls back to the bank's words (row
  // BW10, FOR-B), and with no linked credit note "the desk asks which purchase it
  // was for". Section 8.4: the supplier's message states a reference, and the
  // refund now has no reference of its own and no linked paper for that reference
  // to agree with, so the message is tied to no line.
  it("does not link a credit note that is read as a goods invoice to the refund", () => {
    const { before, after } = runFlip({
      parts: (parts) => {
        receipt(parts, "R13").kind = clear<PaperKind>("goods");
      },
    });

    expect(payment(before, "L17").receiptIds).toEqual(["R13"]);
    expect(payment(before, "L17").status).toBe("CHECKED");

    const refund = payment(after, "L17");
    expect(refund.receiptIds).toEqual([]);
    expect(refund.messageIds).toEqual([]);
    const whatFor = expectFilled(after, "L17", "for", "FOR-B");
    expect(whatFor.ruleIds).not.toContain("FOR-R");
    expect(evidenceKinds(whatFor)).toEqual(["bank"]);
    expect(whatFor.basis).toBe("bank");
    expectWaitsOn(after, "L17", "site", "Q-L17-refund_for");
    expectWaitsOn(after, "L17", "category", "Q-L17-refund_for");
    expect(refund.status).toBe("WAITING");
    expect(openQuestionIdsOn(after, "L17")).toEqual(["Q-L17-refund_for"]);
    expect(question(after, "Q-L17-refund_for").kind).toBe("refund_for");

    expect(unusedReceiptIds(after)).toContain("R13");
    expect(unusedMessageIds(after)).toContain("M10");
    expect(openQuestionIds(after)).toEqual(idsAfter(before, { added: ["Q-L17-refund_for"] }));
    expectOthersUnchanged(after, before, ["L17"]);
    expectHardChecksPass(after);
  });

  // Flip 10. SPEC.md section 7, "Amount to pay: the balance when it is clear or
  // confirmed, else the total". With no balance written, the bill asks for its
  // total of 47,300.00, which is not the payment of 27,300.00, so nothing is
  // linked (section 8.3). The bill is a near miss in exactly one way, (a) "the
  // amount differs", so the desk asks with the "amount differs" answers. Section
  // 8.3, "Cash and a bill": no receipt now says an amount was paid before, so the
  // cash withdrawal gets no "is this the same money" question. Section 8.5 says
  // every field of a cash line comes from its own question, which section 8.6
  // names: what was the cash for.
  it("does not link the electrician's bill by its total, and no longer asks whether the cash was paid on that bill", () => {
    const { before, after } = runFlip({
      parts: (parts) => {
        const bill = receipt(parts, "R10");
        bill.paidBeforeMinor = absent();
        bill.balanceMinor = absent();
      },
    });

    expect(payment(before, "L14").receiptIds).toEqual(["R10"]);
    expect(payment(before, "L14").status).toBe("CHECKED");
    for (const field of FIELDS) expectWaitsOn(before, "L04", field, "Q-L04-cash_for_bill-R10");

    const electrician = payment(after, "L14");
    expect(electrician.receiptIds).toEqual([]);
    for (const field of FIELDS) expectWaitsOn(after, "L14", field, "Q-L14-confirm_paper-R10");
    expect(electrician.status).toBe("WAITING");

    const isThisThePaper = question(after, "Q-L14-confirm_paper-R10");
    expect(isThisThePaper.kind).toBe("confirm_paper");
    expect(isThisThePaper.receiptIds).toEqual(["R10"]);
    expect(isThisThePaper.settlesLink).toBe(true);
    expect(choiceIds(isThisThePaper)).toEqual([
      "yes_part",
      "yes_discount",
      "yes_also_other",
      "yes_held_back",
      "no",
      "not_sure",
    ]);

    const cash = payment(after, "L04");
    expect(cash.receiptIds).toEqual([]);
    for (const field of FIELDS) expectWaitsOn(after, "L04", field, "Q-L04-cash_use");
    expect(cash.status).toBe("WAITING");
    expect(after.questions.some((q) => q.kind === "cash_for_bill")).toBe(false);

    const cashUse = question(after, "Q-L04-cash_use");
    expect(cashUse.kind).toBe("cash_use");
    expect(choiceIds(cashUse)).toEqual([
      "site_cash",
      "labour_cash",
      "for_myself",
      "not_spent",
      "several",
      "something_else",
      "not_sure",
    ]);

    expect(unusedReceiptIds(after)).toContain("R10");
    expect(openQuestionIds(after)).toEqual(
      idsAfter(before, {
        removed: ["Q-L04-cash_for_bill-R10"],
        added: ["Q-L04-cash_use", "Q-L14-confirm_paper-R10"],
      }),
    );
    expectOthersUnchanged(after, before, ["L04", "L14"]);
    expectHardChecksPass(after);
  });

  // Flip 12. SPEC.md section 7, checkReading: "when every item has an amount and
  // the amounts do not add up to the total, items and total both become unsure".
  // A receipt whose total is unsure is not usable, and an unsure part "never
  // fits a payment". So neither photo can be linked, neither can be a near miss,
  // and neither is a second photo, because that needs two usable receipts. Each
  // ends on the list of receipts with no bank payment (section 8.3, point 8).
  // With no paper, no message and no bank-words row, all three fields are open,
  // and section 8.6 asks "what did this payment buy" (which also settles
  // Category) and "which site".
  it("uses neither photo of the steel invoice when its items do not add up to its total", () => {
    const { before, after } = runFlip({
      parts: (parts) => {
        for (const receiptId of ["R01", "R02"]) {
          const photo = receipt(parts, receiptId);
          setFirstItemAmount(photo, 5_900_000);
          expect(itemsTotal(photo)).not.toBe(photo.totalMinor.value);
        }
      },
    });

    expect(payment(before, "L02").receiptIds).toEqual(["R01"]);
    expect(payment(before, "L02").status).toBe("CHECKED");

    const steel = payment(after, "L02");
    expect(steel.receiptIds).toEqual([]);
    expectWaitsOn(after, "L02", "for", "Q-L02-what_for");
    expectWaitsOn(after, "L02", "category", "Q-L02-what_for");
    expectWaitsOn(after, "L02", "site", "Q-L02-which_site");
    expect(steel.status).toBe("WAITING");
    expect(openQuestionIdsOn(after, "L02")).toEqual(["Q-L02-what_for", "Q-L02-which_site"]);

    expect(after.secondPhotos).toEqual([]);
    expect(unusedReceiptIds(after)).toContain("R01");
    expect(unusedReceiptIds(after)).toContain("R02");

    expect(openQuestionIds(after)).toEqual(idsAfter(before, { added: ["Q-L02-what_for", "Q-L02-which_site"] }));
    expectOthersUnchanged(after, before, ["L02"]);
    expectHardChecksPass(after);
  });

  // Flip 13. SPEC.md section 7, "The same paper twice", needs the numbers to
  // agree. 2232 and 2231 differ, so the second photo is now a paper of its own.
  // Section 8.3: its number differs from the bank's reference 2231, so it is not
  // a strong fit. The first photo is still the line's only candidate, so the
  // line stays linked to it and stays checked. A near miss is looked for only
  // "for a line with no candidate", so no question is asked about the other
  // paper. It ends on the list of receipts with no bank payment.
  it("keeps the steel line checked from invoice 2231 when the other photo reads 2232, and lists that photo as a paper with no bank payment", () => {
    const { before, after } = runFlip({
      parts: (parts) => {
        receipt(parts, "R02").number = clear("2232");
      },
    });

    expect(before.secondPhotos).toContainEqual({ receiptId: "R02", sameAs: "R01" });

    const steel = payment(after, "L02");
    expect(steel.status).toBe("CHECKED");
    expect(steel.receiptIds).toEqual(["R01"]);
    expect(steel.linkedBy).toBe("desk");
    for (const field of FIELDS) expectValueKept(after, before, "L02", field);
    // Nothing on the steel line rests on the other paper.
    expect(receiptsBehind(expectFilled(after, "L02", "for", "FOR-R"))).toEqual(["R01"]);
    expect(receiptsBehind(expectFilled(after, "L02", "site", "SITE-R", atSite("house-3")))).toEqual(["R01"]);
    expect(receiptsBehind(expectFilled(after, "L02", "category", "CAT-I", inCategory("5010")))).toEqual(["R01"]);

    expect(after.secondPhotos.map((photo) => photo.receiptId)).not.toContain("R02");
    expect(unusedReceiptIds(after)).toContain("R02");
    expect(unusedReceiptIds(after)).not.toContain("R01");

    expect(openQuestionIds(after)).toEqual(openQuestionIds(before));
    expectOthersUnchanged(after, before, ["L02"]);
    expectHardChecksPass(after);
  });

  // Flip 14. SPEC.md section 1: "If no rule fires, the field is a question." With
  // no invoice, the steel line has no paper and no tied message, and its bank
  // words match no row of section 8.1 (a payee's name is never a row). Section
  // 8.6 then asks "what did this payment buy", which also settles Category, and
  // "which site". These are the same two questions the hardware line gets on the
  // first run.
  it("asks what the steel payment bought and which site it was for when no invoice was sent", () => {
    const { before, after } = runFlip({ week: (built) => withoutReceipts(built, ["R01", "R02"]) });

    expect(payment(before, "L02").status).toBe("CHECKED");

    const steel = payment(after, "L02");
    expect(steel.receiptIds).toEqual([]);
    expectWaitsOn(after, "L02", "for", "Q-L02-what_for");
    expectWaitsOn(after, "L02", "category", "Q-L02-what_for");
    expectWaitsOn(after, "L02", "site", "Q-L02-which_site");
    expect(steel.status).toBe("WAITING");
    expect(openQuestionIdsOn(after, "L02")).toEqual(["Q-L02-what_for", "Q-L02-which_site"]);

    const whatFor = question(after, "Q-L02-what_for");
    const hardwareWhatFor = question(before, "Q-L08-what_for");
    expect(whatFor.kind).toBe("what_for");
    expect(choiceIds(whatFor)).toEqual(choiceIds(hardwareWhatFor));
    const whichSite = question(after, "Q-L02-which_site");
    expect(whichSite.kind).toBe("which_site");
    expect(choiceIds(whichSite)).toEqual(choiceIds(question(before, "Q-L08-which_site")));

    expect(after.secondPhotos).toEqual([]);
    expect(unusedReceiptIds(after)).not.toContain("R01");
    expect(unusedReceiptIds(after)).not.toContain("R02");

    expect(openQuestionIds(after)).toEqual(idsAfter(before, { added: ["Q-L02-what_for", "Q-L02-which_site"] }));
    expectOthersUnchanged(after, before, ["L02"]);
    expectHardChecksPass(after);
  });
});

// ---------------------------------------------------------------- a flip in the builder's setup

describe("one change in the builder's setup", () => {
  // Flip 5. SPEC.md section 6: a site is found only through the names in the
  // builder's setup, and "a phrase shaped PLOT, HOUSE or SITE followed by a
  // number that matches no site is an unknown site word". Section 8.5, Site:
  // "Any source holds an unknown site word: question". Without the name
  // "Plot 14", three sources hold an unknown site word: the steel invoice
  // ("Deliver to: Plot 14"), the bank's words of the approval fee ("PLOT 14") and
  // the labour sheet ("Plot 14"). The cement caption's site fact is no longer one
  // of the builder's site names (section 7), so no source names a site for the
  // cement. The refund waits with the cement line (the refund rule). "HOUSE 3"
  // in the bank's words of the deposit is still House 3.
  //
  // SPEC.md does not say which kind of question an unknown site word gets, so
  // this test checks that each site is a question and does not check its id. The
  // mixer line is left out of the comparison for the same reason: its slip also
  // says "Plot 14", so its site question may change kind.
  it("stops reading Plot 14 as House 3 when the builder's setup no longer lists that name", () => {
    const { before, after } = runFlip({
      parts: (parts) => {
        const house3 = parts.profile.sites.find((s) => s.id === "house-3");
        if (house3 === undefined) throw new Error("The sample has no site with the id house-3.");
        expect(house3.names).toContain("Plot 14");
        house3.names = house3.names.filter((name) => name !== "Plot 14");
      },
    });

    // Before the change all five lines are checked.
    for (const lineId of ["L02", "L03", "L05", "L17", "L18"]) {
      expect(payment(before, lineId).status, `bank line ${lineId} before the change`).toBe("CHECKED");
    }

    // The site becomes a question. What for and Category keep their values.
    for (const lineId of ["L02", "L03", "L05", "L18"]) {
      waitingOn(after, lineId, "site");
      expectValueKept(after, before, lineId, "for");
      expectValueKept(after, before, lineId, "category");
      expect(payment(after, lineId).status, `bank line ${lineId}`).toBe("WAITING");
    }

    // The refund's site waits on the cement line's question. Its category still follows the purchase.
    expect(waitingOn(after, "L17", "site")).toBe(waitingOn(after, "L05", "site"));
    expectFilled(after, "L17", "category", "CAT-F", inCategory("5010"));
    expectValueKept(after, before, "L17", "for");
    expect(payment(after, "L17").status).toBe("WAITING");

    // The mixer's site was a question before and is still one.
    waitingOn(before, "L09", "site");
    waitingOn(after, "L09", "site");
    expectValueKept(after, before, "L09", "for");
    expectValueKept(after, before, "L09", "category");

    // Only the line whose own bank words say "HOUSE 3" is still at House 3.
    const atHouse3 = after.payments
      .filter((p) => p.site.state === "supported" && p.site.value.kind === "site" && p.site.value.siteId === "house-3")
      .map((p) => p.line.id);
    expect(atHouse3).toEqual(["L01"]);
    expectFilled(after, "L01", "site", "SITE-B", atSite("house-3"));

    // Four more sites are asked. The refund shares the cement line's question.
    expect(openQuestionIds(after)).toHaveLength(openQuestionIds(before).length + 4);
    expectOthersUnchanged(after, before, ["L02", "L03", "L05", "L09", "L17", "L18"]);
    expectHardChecksPass(after);
  });
});

// ---------------------------------------------------------------- a flip in the bank file

describe("one change in the bank file", () => {
  // Flip 11. SPEC.md section 5, Balances: "If a row has a balance, it must equal
  // the balance before it plus money in, less money out. If opening and closing
  // are given, opening plus in less out must equal closing." Every row of the
  // sample has a balance, so with any one row deleted the next row's balance no
  // longer follows, and with the last row deleted the closing balance no longer
  // follows. "One bad row refuses the whole file", and API.md says buildWeek
  // throws when the bank file is refused.
  it("refuses the bank file when any one of its twenty rows is deleted", () => {
    const lines = SAMPLE_BANK_CSV.split(/\r?\n/);
    const rowIndexes: number[] = [];
    lines.forEach((line, index) => {
      if (/^\d{2}\/\d{2}\/\d{4},/.test(line)) rowIndexes.push(index);
    });
    expect(rowIndexes).toHaveLength(20);

    // The untouched file is accepted, so each refusal below is caused by the missing row.
    expect(() => buildWeek(sampleParts())).not.toThrow();

    for (const index of rowIndexes) {
      const deleted = lines[index] ?? "";
      const shorter = lines.filter((_line, at) => at !== index).join("\n");
      expect(
        () => buildWeek({ ...sampleParts(), bankCsv: shorter }),
        `with this bank row deleted: ${deleted}`,
      ).toThrow();
    }
  });
});

// ---------------------------------------------------------------- the bank export only

function sumOf(amounts: number[]): number {
  return amounts.reduce((sum, amount) => sum + amount, 0);
}

describe("a week with the bank export only", () => {
  // Flip 18. With no receipts and no messages, only the bank-words rows of
  // SPEC.md section 8.1 can fill a field (section 1: "If no rule fires, the
  // field is a question").
  // - Rows BW4, BW3, BW6 and BW1 fill all three fields of lines 1, 3, 11 and 20.
  // - Row BW2 fills What for on line 12 and asks whose phone it is.
  // - Row BW5 fills What for on line 13, the site rules read "HOUSE 1" from the
  //   bank's words, and the desk asks whether the work was finished.
  // - Row BW10 fills What for on line 17. With no credit note, the refund rule of
  //   section 8.5 asks which purchase it was for.
  // - Row BW7 fills What for and Category 5030 on line 18. Its bank words name no
  //   site, so the desk asks which site.
  // - Rows BW9 and BW8: lines 4 and 19 ask their own question. No bill says cash
  //   was paid before, so the cash question is "what was the cash for".
  // - The other ten lines name only a payee, and "a payee's name is never a
  //   row". Section 8.6 asks what the payment bought (which also settles
  //   Category) and which site.
  // That gives 4 checked lines, 12 + 1 + 2 + 1 + 2 = 18 filled fields, and
  // 10 x 2 + 6 = 26 open questions on 16 payments.
  it("checks only the four lines that the bank's own words settle when there are no receipts and no messages", () => {
    const { before, week, after } = runFlip({ week: withNothingButTheBank });

    expect(week.receipts).toEqual([]);
    expect(week.messages).toEqual([]);

    const checked = after.payments.filter((p) => p.status === "CHECKED").map((p) => p.line.id);
    expect(checked).toEqual(["L01", "L03", "L11", "L20"]);

    expectFilled(after, "L01", "for", "FOR-B");
    expectFilled(after, "L01", "site", "SITE-B", atSite("house-3"));
    expectFilled(after, "L01", "category", "CAT-B", inCategory("2010"));
    expectFilled(after, "L03", "for", "FOR-B");
    expectFilled(after, "L03", "site", "SITE-B", atSite("house-3"));
    expectFilled(after, "L03", "category", "CAT-B", inCategory("5060"));
    expectFilled(after, "L11", "for", "FOR-B");
    expectFilled(after, "L11", "site", "SITE-B", atSite("house-2"));
    expectFilled(after, "L11", "category", "CAT-B", inCategory("1210"));
    expectFilled(after, "L20", "for", "FOR-B");
    expectFilled(after, "L20", "site", "SITE-N", { kind: "office" });
    expectFilled(after, "L20", "category", "CAT-B", inCategory("6020"));

    expectFilled(after, "L12", "for", "FOR-B");
    expectWaitsOn(after, "L12", "site", "Q-L12-mixed_use");
    expectWaitsOn(after, "L12", "category", "Q-L12-mixed_use");

    expectFilled(after, "L13", "for", "FOR-B");
    expectFilled(after, "L13", "site", "SITE-B", atSite("house-1"));
    expectWaitsOn(after, "L13", "category", "Q-L13-client_money");

    expectFilled(after, "L17", "for", "FOR-B");
    expectWaitsOn(after, "L17", "site", "Q-L17-refund_for");
    expectWaitsOn(after, "L17", "category", "Q-L17-refund_for");

    expectFilled(after, "L18", "for", "FOR-B");
    expectWaitsOn(after, "L18", "site", "Q-L18-which_site");
    expectFilled(after, "L18", "category", "CAT-B", inCategory("5030"));

    for (const field of FIELDS) {
      expectWaitsOn(after, "L04", field, "Q-L04-cash_use");
      expectWaitsOn(after, "L19", field, "Q-L19-owner_transfer");
    }

    const expectedQuestions = [
      "Q-L04-cash_use",
      "Q-L12-mixed_use",
      "Q-L13-client_money",
      "Q-L17-refund_for",
      "Q-L18-which_site",
      "Q-L19-owner_transfer",
    ];
    for (const lineId of ["L02", "L05", "L06", "L07", "L08", "L09", "L10", "L14", "L15", "L16"]) {
      expectWaitsOn(after, lineId, "for", `Q-${lineId}-what_for`);
      expectWaitsOn(after, lineId, "category", `Q-${lineId}-what_for`);
      expectWaitsOn(after, lineId, "site", `Q-${lineId}-which_site`);
      expectedQuestions.push(`Q-${lineId}-what_for`, `Q-${lineId}-which_site`);
    }
    expect(openQuestionIds(after)).toEqual(expectedQuestions.sort());

    // Nothing is linked or tied, and every filled field rests on the bank's words and on nothing else.
    for (const p of after.payments) {
      expect(p.receiptIds, `bank line ${p.line.id}`).toEqual([]);
      expect(p.messageIds, `bank line ${p.line.id}`).toEqual([]);
      for (const field of FIELDS) {
        const value: Field<unknown> = p[field];
        if (value.state !== "supported") continue;
        expect(value.basis, `${p.line.id} ${field}`).toBe("bank");
        expect(value.by, `${p.line.id} ${field}`).toBe("desk");
        expect(evidenceKinds(value), `${p.line.id} ${field}`).toEqual(["bank"]);
      }
    }

    expect(after.counts).toMatchObject({
      lines: 20,
      checked: 4,
      waiting: 16,
      fieldsSupported: 18,
      fieldsAsked: 42,
      questionsOpen: 26,
      paymentsWithQuestions: 16,
    });
    expect(after.secondPhotos).toEqual([]);
    expect(after.unusedReceipts).toEqual([]);
    expect(after.unusedMessages).toEqual([]);

    // These five lines never rested on a paper or a message, so they are the same as on the first run.
    expectSamePayments(after, before, ["L01", "L03", "L12", "L19", "L20"]);
    expectHardChecksPass(after);
  });

  // Flip 18, the totals. SPEC.md section 13, points 1, 2 and 15: every bank line
  // appears once, money out and money in equal the bank export, and "waiting
  // money is never spread across houses and never left out of a total". Section
  // 11: every unit of money out lands in exactly one group, and every line whose
  // site is a question is under "site not known yet". Only three money-out lines
  // have a site here: line 3 (9,400.00, House 3), line 11 (15,000.00, House 2)
  // and line 20 (30,000.00, Office). The other 516,250.00 is not known yet.
  it("keeps both totals equal to the bank export when there are no receipts and no messages", () => {
    const { week, after } = runFlip({ week: withNothingButTheBank });

    expect(after.payments).toHaveLength(20);
    const moneyOut = sumOf(after.payments.filter((p) => p.line.direction === "out").map((p) => p.line.amountMinor));
    const moneyIn = sumOf(after.payments.filter((p) => p.line.direction === "in").map((p) => p.line.amountMinor));
    expect(moneyOut).toBe(BANK_MONEY_OUT);
    expect(moneyIn).toBe(BANK_MONEY_IN);
    expect(week.bank.control).toMatchObject({ count: 20, outMinor: BANK_MONEY_OUT, inMinor: BANK_MONEY_IN });

    const summary = after.siteSummary;
    expect(summary.outMinor).toBe(BANK_MONEY_OUT);
    expect(summary.inMinor).toBe(BANK_MONEY_IN);
    expect(sumOf(summary.groups.map((group) => group.outMinor))).toBe(BANK_MONEY_OUT);
    expect(sumOf(summary.groups.map((group) => group.inMinor))).toBe(BANK_MONEY_IN);
    expect(sumOf(summary.byBasis.map((group) => group.outMinor))).toBe(BANK_MONEY_OUT);

    const outAt = (key: string): number => summary.groups.find((group) => group.key === key)?.outMinor ?? 0;
    expect(outAt("house-1")).toBe(0);
    expect(outAt("house-2")).toBe(1_500_000);
    expect(outAt("house-3")).toBe(940_000);
    expect(outAt("shared")).toBe(0);
    expect(outAt("office")).toBe(3_000_000);
    expect(outAt("not_a_site_cost")).toBe(0);
    expect(outAt("unknown")).toBe(51_625_000);

    // With no paper, no message and no answer, no money can rest on one.
    const outRestingOn = (key: string): number => summary.byBasis.find((group) => group.key === key)?.outMinor ?? 0;
    expect(outRestingOn("paper")).toBe(0);
    expect(outRestingOn("message")).toBe(0);
    expect(outRestingOn("answer")).toBe(0);
  });

  // Flip 18, given the way a builder with no photos and no chat would give it:
  // no receipts and a chat export with no lines. It is the same week, so
  // SPEC.md section 13, point 18 says the result is the same.
  it("gives the same payments when the week is built from no receipts and a chat with no lines", () => {
    const stripped = runFlip({ week: withNothingButTheBank }).after;
    const built = buildWeek({ ...sampleParts(), chat: "", receipts: [], messageReadings: [] });

    expect(built.messages).toEqual([]);
    expect(built.photoSends).toEqual([]);
    expect(runDesk(built, []).payments).toEqual(stripped.payments);
  });
});
