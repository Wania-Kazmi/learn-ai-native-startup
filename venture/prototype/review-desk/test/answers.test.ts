// What an answer does when it says something other than what the desk filled (SPEC.md, sections 8.7 and 8.8),
// and what happens after "I am not sure". My co-founder's tests, from its review of 31 December 2026.
//
// The fault they were written for: our reviewer asked the builder what a payment was for, the builder said
// "Something for me or my home", and the desk still showed House 3, steel, Checked, with nothing to look at.
import { describe, expect, it } from "vitest";
import { runDesk } from "../src/core/desk.ts";
import { ANSWER_TABLES, CASH_USE, CLIENT_MONEY, MIXED_USE_FUEL, MIXED_USE_PHONE, MIXED_USE_TRANSPORT, OWNER_TRANSFER, WHAT_FOR_IN, WHAT_FOR_OUT, type AnswerChoice } from "../src/core/rules.ts";
import { sameCategory, sameSite } from "../src/core/values.ts";
import { PAYMENT_HEADER, buildWorkbook } from "../src/core/workbook.ts";
import { builderCards, everyCard, fillingWords, restsOnNothing } from "../src/screens/models.ts";
import { ANSWER_SCRIPT } from "../src/sample/expected.ts";
import { answer, loadSampleWeek } from "../src/sample/week.ts";
import type { Action, DeskResult, FieldName, Payment, Question, ReceiptReading, WeekInput } from "../src/core/types.ts";

const FIELDS: FieldName[] = ["for", "site", "category"];
const DIFFER = "An answer and the evidence differ. Both are shown.";
const REVIEWER_ASKS = "Our reviewer wants to hear this from you.";

const askBuilder = (week: WeekInput, seq: number, lineId: string, field: FieldName): Action => ({
  type: "ask",
  seq,
  fingerprint: week.bank.fingerprint,
  by: "reviewer",
  lineId,
  field,
});
const reopen = (week: WeekInput, seq: number, lineId: string, field: FieldName): Action => ({
  type: "reopen",
  seq,
  fingerprint: week.bank.fingerprint,
  by: "reviewer",
  lineId,
  field,
});

const paymentOf = (result: DeskResult, lineId: string): Payment => result.payments.find((p) => p.line.id === lineId)!;
const questionFor = (result: DeskResult, lineId: string, field: FieldName): Question => {
  const at = paymentOf(result, lineId)[field];
  if (at.state !== "question") throw new Error(`${lineId}, ${field} holds a value.`);
  return result.questions.find((q) => q.id === at.questionId)!;
};
const failedChecks = (result: DeskResult): string[] => result.checks.filter((c) => !c.passed).map((c) => c.id);
const textOf = (payment: Payment, field: FieldName): string => {
  const at = payment[field];
  return at.state === "supported" ? at.text : "a question";
};

/** The table a question's answers come from, or nothing for the questions whose choices are values. */
function tableOf(question: Question, payment: Payment): AnswerChoice[] | undefined {
  if (question.kind === "what_for") return payment.line.direction === "out" ? WHAT_FOR_OUT : WHAT_FOR_IN;
  if (question.kind === "cash_use") return CASH_USE;
  if (question.kind === "owner_transfer") return OWNER_TRANSFER;
  if (question.kind === "client_money") return CLIENT_MONEY;
  if (question.kind === "mixed_use") return question.topic === "phone" ? MIXED_USE_PHONE : question.topic === "transport" ? MIXED_USE_TRANSPORT : MIXED_USE_FUEL;
  return undefined;
}

describe("an answer that says something other than what the desk filled", () => {
  const week = loadSampleWeek();

  it("counts in full: a payment for the owner's home is no longer steel for House 3", () => {
    // Line 2: the invoice says steel, for Plot 14. Our reviewer asks what it was for.
    const result = runDesk(week, [askBuilder(week, 1, "L02", "for"), answer(week, 2, "Q-L02-what_for", "for_myself")]);
    expect(result.rejectedActions).toEqual([]);
    const line = paymentOf(result, "L02");
    expect(line.site.state === "supported" && line.site.value).toEqual({ kind: "not_a_site_cost" });
    expect(line.category.state === "supported" && line.category.value).toEqual({ kind: "none" });
    // Both stay on the screen: the builder's word, and what the invoice says.
    expect(line.notices).toContain(DIFFER);
    expect(line.site.state === "supported" && line.site.differsFrom?.some((e) => e.kind === "receipt")).toBe(true);
    expect(line.accountantNotes).toContain("You told us it was for yourself.");
    expect(failedChecks(result)).toEqual([]);
  });

  it("puts both on the spreadsheet too, not only on the screen", () => {
    const result = runDesk(week, [askBuilder(week, 1, "L02", "for"), answer(week, 2, "Q-L02-what_for", "for_myself")]);
    const book = buildWorkbook(week, result);
    const row = book.sheets[0].rows.find((r) => r[2] === paymentOf(result, "L02").line.words)!;
    const evidence = String(row[PAYMENT_HEADER.indexOf("Evidence")]);
    expect(evidence).toContain('"Something for me or my home"');
    expect(evidence).toMatch(/Says something else: .*"Deliver to: Plot 14"/);
    expect(String(row[PAYMENT_HEADER.indexOf("Notes for your accountant")])).toContain(DIFFER);
  });

  it("shows as different only what is different, when two papers name different sites", () => {
    // Line 9: a slip and a message disagree about the site, and the builder says which is right.
    const before = runDesk(week, []);
    const question = before.questions.find((q) => q.id === "Q-L09-conflict-site")!;
    const quotes = (id: string): string[] => {
      const field = paymentOf(runDesk(week, [answer(week, 1, question.id, id)]), "L09").site;
      return field.state === "supported" ? (field.differsFrom ?? []).map((e) => (e.kind === "follows" ? "" : e.quote)) : [];
    };
    const [first, second] = question.choices.filter((c) => c.id.startsWith("site:")).map((c) => quotes(c.id));
    expect(first!.length).toBeGreaterThan(0);
    expect(second!.length).toBeGreaterThan(0);
    expect(first!.some((quote) => second!.includes(quote))).toBe(false);
    expect([...quotes("shared")].sort()).toEqual([...first!, ...second!].sort());
  });

  it("changes the category when the builder names another kind of material", () => {
    const result = runDesk(week, [askBuilder(week, 1, "L02", "for"), answer(week, 2, "Q-L02-what_for", "bricks_sand")]);
    const line = paymentOf(result, "L02");
    expect(line.category.state === "supported" && line.category.value).toEqual({ kind: "code", code: "5020" });
    expect(line.site.state === "supported" && line.site.value).toEqual({ kind: "site", siteId: "house-3" });
    expect(line.site.state === "supported" && line.site.by).toBe("desk");
    expect(line.notices).toContain(DIFFER);
  });

  it("leaves a field as it is when the answer says the same", () => {
    const first = paymentOf(runDesk(week, []), "L02");
    const line = paymentOf(runDesk(week, [askBuilder(week, 1, "L02", "for"), answer(week, 2, "Q-L02-what_for", "cement_steel")]), "L02");
    expect(line.category).toEqual(first.category);
    expect(line.site).toEqual(first.site);
    expect(line.notices).not.toContain(DIFFER);
  });

  it("replaces an earlier answer of the builder's own, and shows that one beside it", () => {
    // Line 10, fuel: the site is answered first, then whose car it was.
    const result = runDesk(week, [answer(week, 1, "Q-L10-which_site", "site:house-2"), answer(week, 2, "Q-L10-mixed_use", "personal")]);
    const line = paymentOf(result, "L10");
    expect(line.site.state === "supported" && line.site.value).toEqual({ kind: "not_a_site_cost" });
    expect(line.site.state === "supported" && line.site.differsFrom).toEqual([expect.objectContaining({ kind: "answer", questionId: "Q-L10-which_site" })]);
    expect(line.notices).toContain(DIFFER);
  });

  it("keeps the newest answer's own note for the accountant, even when the category stays the same", () => {
    // Line 10: "My own car", then our reviewer asks again what it bought: "A tool or equipment bought to keep". Both are "None of these".
    const result = runDesk(week, [answer(week, 1, "Q-L10-mixed_use", "personal"), askBuilder(week, 2, "L10", "for"), answer(week, 3, "Q-L10-what_for", "tool_to_keep")]);
    expect(result.rejectedActions).toEqual([]);
    const line = paymentOf(result, "L10");
    expect(line.accountantNotes).toEqual(["Your list has no category for a tool or equipment bought to keep."]);
    expect(line.category.state === "supported" && line.category.evidence).toEqual([expect.objectContaining({ kind: "answer", seq: 3 })]);
  });

  it("sends the category to a person when the builder answers in their own words", () => {
    const result = runDesk(week, [askBuilder(week, 1, "L02", "for"), answer(week, 2, "Q-L02-what_for", "something_else", "Paint for the gate")]);
    const line = paymentOf(result, "L02");
    expect(line.status).toBe("WAITING");
    expect(textOf(line, "for")).toBe("Paint for the gate");
    expect(questionFor(result, "L02", "category").askWho).toBe("reviewer");
  });

  it("asks which purchase, when money that looked like a client's is a supplier's refund", () => {
    // Line 1: the bank's words say a client's deposit for House 3.
    const actions = [askBuilder(week, 1, "L01", "for"), answer(week, 2, "Q-L01-what_for", "supplier_refund")];
    const result = runDesk(week, actions);
    expect(questionFor(result, "L01", "site").kind).toBe("refund_for");
    expect(questionFor(result, "L01", "category").kind).toBe("refund_for");
    expect(failedChecks(result)).toEqual([]);
    // Our reviewer takes the answer back: the line is a client's deposit again.
    expect(paymentOf(runDesk(week, [...actions, reopen(week, 3, "L01", "for")]), "L01")).toEqual(paymentOf(runDesk(week, []), "L01"));
  });

  it("no longer follows a purchase, when a refund turns out to be a client's money", () => {
    const result = runDesk(week, [askBuilder(week, 1, "L17", "for"), answer(week, 2, "Q-L17-what_for", "client_before")]);
    const line = paymentOf(result, "L17");
    expect(line.category.state === "supported" && line.category.value).toEqual({ kind: "code", code: "2010" });
    expect(questionFor(result, "L17", "site").kind).toBe("which_site");
  });

  // The rule behind all of them, tried on every field the desk fills in the sample week and on every answer
  // the builder can give: no field says anything but what the answer says.
  it("never leaves a field saying something else, whatever the line and the answer", () => {
    const first = runDesk(week, []);
    let tried = 0;
    for (const payment of first.payments) {
      for (const asked of FIELDS) {
        if (payment[asked].state !== "supported") continue;
        const waiting = runDesk(week, [askBuilder(week, 1, payment.line.id, asked)]);
        const question = questionFor(waiting, payment.line.id, asked);
        expect(question.why, `${question.id}: the reason is our reviewer's`).toBe(REVIEWER_ASKS);
        const table = tableOf(question, payment);
        for (const choice of question.choices) {
          if (choice.id === "not_sure") continue;
          const result = runDesk(week, [askBuilder(week, 1, payment.line.id, asked), answer(week, 2, question.id, choice.id, choice.needsText ? "in my own words" : undefined)]);
          const where = `${question.id}, ${choice.id}`;
          expect(result.rejectedActions, where).toEqual([]);
          expect(failedChecks(result), where).toEqual([]);
          const after = paymentOf(result, payment.line.id);
          const effect = table?.find((c) => c.id === choice.id)?.effect;
          if (effect?.site) expect(after.site.state === "supported" && sameSite(after.site.value, effect.site), `${where}: site`).toBe(true);
          if (effect?.category) expect(after.category.state === "supported" && sameCategory(after.category.value, effect.category), `${where}: category`).toBe(true);
          for (const field of effect?.toReviewer?.fields ?? []) expect(questionFor(result, payment.line.id, field).askWho, `${where}: ${field}`).toBe("reviewer");
          // What the answer changed is never silent.
          const changed = (["site", "category"] as const).some((field) => {
            const was = payment[field];
            const now = after[field];
            return was.state === "supported" && now.state === "supported" && was.text !== now.text;
          });
          if (changed) expect(after.notices, where).toContain(DIFFER);
          tried += 1;
        }
      }
    }
    expect(tried).toBeGreaterThan(300);
  });

  it("knows every table of answers", () => {
    expect(ANSWER_TABLES.map((t) => t.choices)).toEqual([WHAT_FOR_OUT, WHAT_FOR_IN, CASH_USE, OWNER_TRANSFER, MIXED_USE_FUEL, MIXED_USE_TRANSPORT, MIXED_USE_PHONE, CLIENT_MONEY]);
  });
});

describe("a field our reviewer reopens", () => {
  const week = loadSampleWeek();
  const aboutPapers = ANSWER_SCRIPT.filter((a) => /-(which_paper|confirm_paper|cash_for_bill)/.test(a.questionId));
  const told = (choice?: string): Action[] => aboutPapers.map((a, i) => answer(week, i + 1, a.questionId, choice ?? a.choiceId));

  // Before this test, reopening "what the cash was for" asked "What did this payment buy?" instead: a question
  // whose answers put a cash withdrawal under cement or steel with no paper at all (8.5 says it never is).
  it("is asked again with the question the builder answered, and the line is as it was before the answer", () => {
    let tried = 0;
    const kinds = new Set<string>();
    for (const start of [[], told(), aboutPapers.map((a, i) => answer(week, i + 1, a.questionId, a.questionId.includes("which_paper") ? "none" : "no"))]) {
      const before = runDesk(week, start);
      expect(before.rejectedActions).toEqual([]);
      for (const question of before.questions) {
        if (question.askWho !== "builder" || question.state !== "open" || question.settlesLink) continue;
        for (const choice of question.choices) {
          if (choice.id === "not_sure") continue;
          const where = `${question.id}, ${choice.id}`;
          const given = answer(week, start.length + 1, question.id, choice.id, choice.needsText ? "in my own words" : undefined);
          const after = paymentOf(runDesk(week, [...start, given]), question.lineId);
          for (const { field } of question.settles.filter((s) => s.lineId === question.lineId)) {
            if (after[field].state !== "supported") continue;
            const again = runDesk(week, [...start, given, reopen(week, start.length + 2, question.lineId, field)]);
            // A category alone, once we know what was bought, has its own shorter question. So has a work phone's site.
            const alone = question.kind === "what_for" && field === "category" ? "which_category" : question.kind === "mixed_use" && field === "site" && choice.id === "work" ? "which_site" : undefined;
            const same = alone ? `Q-${question.lineId}-${alone}` : question.id;
            expect(questionFor(again, question.lineId, field).id, `${where}: ${field}`).toBe(same);
            expect(failedChecks(again), `${where}: ${field}`).toEqual([]);
          }
          const all = runDesk(week, [...start, given, ...FIELDS.map((field, i) => reopen(week, start.length + 2 + i, question.lineId, field))]);
          expect(paymentOf(all, question.lineId), where).toEqual(paymentOf(before, question.lineId));
          kinds.add(question.kind);
          tried += 1;
        }
      }
    }
    for (const kind of ["cash_use", "owner_transfer", "client_money", "mixed_use", "what_for", "which_site"]) expect(kinds).toContain(kind);
    expect(tried).toBeGreaterThan(100);
  });
});

describe("a payment larger than the paper it is asked about", () => {
  it("is never backed by that paper, and the reason says why", () => {
    const week = loadSampleWeek();
    // Line 8 is 3,450.00. A made-up cash memo from the same shop for 3,000.00, not paid in cash.
    const memo = week.receipts.find((r) => r.supplier.state === "clear" && /HARDWARE/i.test(String(r.supplier.value)))!;
    const smaller = structuredClone(memo) as ReceiptReading;
    const clear = <V>(value: V): { state: "clear"; value: V } => ({ state: "clear", value });
    smaller.totalMinor = clear(300_000);
    smaller.balanceMinor = { state: "absent" } as unknown as ReceiptReading["balanceMinor"];
    smaller.paidInCash = clear(false);
    smaller.items = clear([{ text: "Nails 3 inch, 10 kg", amountMinor: 300_000 }]);
    week.receipts = week.receipts.map((r) => (r.id === memo.id ? smaller : r));
    const asked = runDesk(week, []);
    const question = asked.questions.find((q) => q.lineId === "L08" && q.kind === "confirm_paper")!;
    expect(question.choices.map((c) => c.id)).toContain("yes_also_other");
    const result = runDesk(week, [answer(week, 1, question.id, "yes_also_other")]);
    expect(result.rejectedActions).toEqual([{ seq: 1, why: "This payment is more than that paper shows, so the paper can't back all of it. A person must look at the rest." }]);
    // Nothing is filled, and the question is still there to answer.
    expect(paymentOf(result, "L08")).toEqual(paymentOf(asked, "L08"));
    expect(result.questions.find((q) => q.id === question.id)!.state).toBe("open");
  });
});

describe("the builder's page after I am not sure", () => {
  const week = loadSampleWeek();

  it("goes on to the payment's next question, then to the next payment, and never asks the same one again", () => {
    // Line 8 has two questions: what it bought, and which site.
    const before = builderCards(runDesk(week, []));
    const at = before.findIndex((card) => card.lineId === "L08");
    expect(before[at]!.questions.map((q) => q.id)).toEqual(["Q-L08-what_for", "Q-L08-which_site"]);
    const one = builderCards(runDesk(week, [answer(week, 1, "Q-L08-what_for", "not_sure")]));
    expect(one[at]!.lineId).toBe("L08");
    expect(one[at]!.questions.map((q) => q.id)).toEqual(["Q-L08-which_site"]);
    const both = builderCards(runDesk(week, [answer(week, 1, "Q-L08-what_for", "not_sure"), answer(week, 2, "Q-L08-which_site", "not_sure")]));
    expect(both.map((card) => card.lineId)).not.toContain("L08");
    expect(both[at]!.lineId).toBe(before[at + 1]!.lineId);
  });

  it("reaches the end when every question has an answer or an I am not sure", () => {
    const actions: Action[] = [];
    for (let turn = 0; turn < 60; turn += 1) {
      const next = builderCards(runDesk(week, actions))[0];
      if (!next) break;
      actions.push(answer(week, actions.length + 1, next.questions[0]!.id, "not_sure"));
    }
    const result = runDesk(week, actions);
    expect(builderCards(result)).toEqual([]);
    expect(actions).toHaveLength(12);
    // Nothing is filled: the ten payments still wait.
    expect(result.counts.waiting).toBe(10);
  });

  it("keeps those questions for our reviewer, after the open ones, on one card for each payment", () => {
    const all = builderCards(runDesk(week, [])).map((card) => card.lineId);
    const cardsAfter = (...ids: string[]): { lineId: string; questions: string[] }[] =>
      everyCard(runDesk(week, ids.map((id, i) => answer(week, i + 1, id, "not_sure")))).map((card) => ({ lineId: card.lineId, questions: card.questions.map((q) => q.id) }));
    const one = cardsAfter("Q-L08-what_for");
    expect(one.map((card) => card.lineId)).toEqual(all);
    expect(one.find((card) => card.lineId === "L08")!.questions).toEqual(["Q-L08-which_site", "Q-L08-what_for"]);
    const both = cardsAfter("Q-L08-what_for", "Q-L08-which_site");
    expect(both.at(-1)).toEqual({ lineId: "L08", questions: ["Q-L08-what_for", "Q-L08-which_site"] });
    expect(both.map((card) => card.lineId).sort()).toEqual([...all].sort());
  });
});

describe("two sentences about what is filled", () => {
  const week = loadSampleWeek();
  const scripted = (skip: string[] = []): DeskResult =>
    runDesk(
      week,
      ANSWER_SCRIPT.filter((a) => !skip.includes(a.questionId)).map((a, i) => answer(week, i + 1, a.questionId, a.choiceId)),
    );

  it("a payment's history counts for the desk only what the desk filled", () => {
    const first = runDesk(week, []);
    expect(fillingWords(paymentOf(first, "L02"), 0)).toBe("the desk filled in all 3 fields");
    expect(fillingWords(paymentOf(first, "L08"), 2)).toBe("the desk filled in 0 of 3 fields and asks 2 questions");
    const one = runDesk(week, [answer(week, 1, "Q-L08-what_for", "small_site_items")]);
    expect(fillingWords(paymentOf(one, "L08"), 1)).toBe("the desk filled in 0 of 3 fields and asks 1 question");
    expect(fillingWords(paymentOf(scripted(), "L08"), 0)).toBe("the desk filled in 0 of 3 fields and a person gave the rest");
  });

  it("the Sites page never says that nothing waits while a payment waits", () => {
    expect(restsOnNothing(scripted())).toBe("Nothing waits for an answer.");
    // Everything answered but where the bricks went: the payment has its paper, and its site is still a question.
    const bricks = scripted(["Q-L06-which_site"]);
    expect(bricks.counts.waiting).toBe(1);
    expect(restsOnNothing(bricks)).toBe("1 payment waits for your answer.");
    // Money in waits too.
    expect(restsOnNothing(scripted(["Q-L13-client_money"]))).toBe("1 payment waits for your answer.");
    expect(restsOnNothing(runDesk(week, []))).toMatch(/rests on nothing yet and waits for an answer\.$/);
  });
});
