// Ten faults a second reader found on 31 December 2026: some old, some in the fixes made earlier that day.
// The other two are about the browser's saved list, in store.test.ts. My co-founder's tests: each one failed
// before its fix. The rules they hold are in SPEC.md, sections 8.3, 8.6, 8.8, 10 and 11.
import { describe, expect, it } from "vitest";
import { runDesk } from "../src/core/desk.ts";
import { sabotageWorkbook } from "../src/core/sabotage.ts";
import { PAYMENT_HEADER, QUESTION_HEADER, buildWorkbook, proveWorkbook } from "../src/core/workbook.ts";
import { builderCards, phoneLine, questionLists, refusedActions, restsOnNothing } from "../src/screens/models.ts";
import { ANSWER_SCRIPT } from "../src/sample/expected.ts";
import { answer, loadSampleWeek } from "../src/sample/week.ts";
import type { Action, CorrectionBasis, DeskResult, Evidence, FieldName, FieldValue, Payment, Question, WeekInput } from "../src/core/types.ts";

const FIELDS: FieldName[] = ["for", "site", "category"];
const DIFFER = "An answer and the evidence differ. Both are shown.";

// ---------------------------------------------------------------- actions, as our reviewer sends them

const byReviewer = (week: WeekInput, seq: number) => ({ seq, fingerprint: week.bank.fingerprint, by: "reviewer" as const });
const askBuilder = (week: WeekInput, seq: number, lineId: string, field: FieldName): Action => ({ ...byReviewer(week, seq), type: "ask", lineId, field });
const reopen = (week: WeekInput, seq: number, lineId: string, field: FieldName): Action => ({ ...byReviewer(week, seq), type: "reopen", lineId, field });
const setAside = (week: WeekInput, seq: number, evidenceId: string): Action => ({ ...byReviewer(week, seq), type: "set_aside", evidenceId });
const putBack = (week: WeekInput, seq: number, evidenceId: string): Action => ({ ...byReviewer(week, seq), type: "put_back", evidenceId });
const linkByHand = (week: WeekInput, seq: number, lineId: string, receiptId: string): Action => ({ ...byReviewer(week, seq), type: "link", lineId, receiptId });
const unlinkFrom = (week: WeekInput, seq: number, lineId: string, receiptId: string): Action => ({ ...byReviewer(week, seq), type: "unlink", lineId, receiptId });
const correct = (week: WeekInput, seq: number, lineId: string, field: FieldName, value: FieldValue, basis: CorrectionBasis = { toldByBuilder: true }): Action => ({
  ...byReviewer(week, seq),
  type: "correct",
  lineId,
  field,
  value,
  basis,
});

// ---------------------------------------------------------------- reading a result

const paymentOf = (result: DeskResult, lineId: string): Payment => result.payments.find((p) => p.line.id === lineId)!;
const questionById = (result: DeskResult, id: string): Question | undefined => result.questions.find((q) => q.id === id);
const questionFor = (result: DeskResult, lineId: string, field: FieldName): Question => {
  const at = paymentOf(result, lineId)[field];
  if (at.state !== "question") throw new Error(`${lineId}, ${field} holds a value.`);
  return questionById(result, at.questionId)!;
};
const failedChecks = (result: DeskResult): string[] => result.checks.filter((c) => !c.passed).map((c) => c.id);
const textOf = (payment: Payment, field: FieldName): string => {
  const at = payment[field];
  return at.state === "supported" ? at.text : "a question";
};
const quotes = (evidence: Evidence[] | undefined): string[] => (evidence ?? []).map((e) => (e.kind === "follows" ? "" : e.quote));
const differs = (payment: Payment, field: FieldName): string[] => {
  const at = payment[field];
  return at.state === "supported" ? quotes(at.differsFrom) : [];
};
/** Applied in full: no action was refused and every hard check holds. */
const run = (week: WeekInput, actions: Action[], where = ""): DeskResult => {
  const result = runDesk(week, actions);
  expect(result.rejectedActions, where).toEqual([]);
  expect(failedChecks(result), where).toEqual([]);
  return result;
};
/** The questions but for the ones whose answer was taken back. */
const standing = (result: DeskResult): Question[] => result.questions.filter((q) => !q.answer?.takenBack);

describe("Reopen takes back the whole answer", () => {
  const week = loadSampleWeek();
  const first = runDesk(week, []);

  // Line 2: the invoice says steel, for Plot 14. Our reviewer asks, the builder taps "Something for me or my
  // home", and all three fields change. Before the fix, reopening one of them left the other two as they were:
  // steel, "Not a site cost", "None of these", Checked, with nothing to look at.
  it.each(FIELDS)("gives the payment back as it was, whichever field is reopened: %s", (field) => {
    const told = [askBuilder(week, 1, "L02", "for"), answer(week, 2, "Q-L02-what_for", "for_myself")];
    expect(textOf(paymentOf(run(week, told), "L02"), "site")).toBe("Not a site cost");
    const result = run(week, [...told, reopen(week, 3, "L02", field)]);
    expect(result.payments).toEqual(first.payments);
    expect(result.siteSummary).toEqual(first.siteSummary);
    expect(standing(result)).toEqual(first.questions);
  });

  it("works for money that was called a supplier's refund, with the house and the category given for it", () => {
    const told = [
      askBuilder(week, 1, "L01", "for"),
      answer(week, 2, "Q-L01-what_for", "supplier_refund"),
      answer(week, 3, "Q-L01-refund_for", "older"),
      answer(week, 4, "Q-L01-which_site", "site:house-2"),
      answer(week, 5, "Q-L01-which_category", "code:5010"),
    ];
    expect(textOf(paymentOf(run(week, told), "L01"), "site")).toBe("House 2");
    expect(run(week, [...told, reopen(week, 6, "L01", "for")]).payments).toEqual(first.payments);
  });

  it("works for a refund that turned out to be something else", () => {
    // Line 17 is a refund that follows line 5.
    const before = run(week, [askBuilder(week, 1, "L17", "for"), answer(week, 2, "Q-L17-what_for", "client_before"), reopen(week, 3, "L17", "for")]);
    expect(before.payments).toEqual(first.payments);
    for (const field of FIELDS) {
      const loan = [askBuilder(week, 1, "L17", "for"), answer(week, 2, "Q-L17-what_for", "loan"), reopen(week, 3, "L17", field)];
      expect(run(week, loan).payments, field).toEqual(first.payments);
    }
  });

  // The rule behind them, on every payment the desk checked by itself, every answer and every field it filled.
  it("holds for every payment, every answer and every field the answer filled", () => {
    let tried = 0;
    for (const payment of first.payments.filter((p) => p.status === "CHECKED")) {
      const lineId = payment.line.id;
      for (const asked of FIELDS) {
        const ask = askBuilder(week, 1, lineId, asked);
        const question = questionFor(runDesk(week, [ask]), lineId, asked);
        for (const choice of question.choices.filter((c) => c.id !== "not_sure")) {
          const told = [ask, answer(week, 2, question.id, choice.id, choice.needsText ? "in my own words" : undefined)];
          const after = paymentOf(runDesk(week, told), lineId);
          for (const field of FIELDS) {
            const now = after[field];
            const filled = now.state === "supported" ? now.evidence.some((e) => e.kind === "answer" && e.seq === 2) : questionFor(runDesk(week, told), lineId, field).askWho === "reviewer";
            if (!filled) continue;
            const where = `${question.id}, ${choice.id}, reopen ${field}`;
            const result = run(week, [...told, reopen(week, 3, lineId, field)], where);
            expect(result.payments, where).toEqual(first.payments);
            expect(standing(result), where).toEqual(first.questions);
            tried += 1;
          }
        }
      }
    }
    expect(tried).toBeGreaterThan(300);
  });

  it("leaves a correction our reviewer laid over the answer", () => {
    const actions = [
      askBuilder(week, 1, "L02", "for"),
      answer(week, 2, "Q-L02-what_for", "for_myself"),
      correct(week, 3, "L02", "site", { kind: "site", siteId: "house-2" }),
      reopen(week, 4, "L02", "for"),
    ];
    const line = paymentOf(run(week, actions), "L02");
    expect(line.for).toEqual(paymentOf(first, "L02").for);
    expect(line.category).toEqual(paymentOf(first, "L02").category);
    // What it replaced is now what the desk has, because the answer no longer counts.
    expect(line.site.state === "supported" && [line.site.text, line.site.by, line.site.was]).toEqual(["House 2", "reviewer", "House 3"]);
    expect(line.notices).not.toContain("Our reviewer changed an answer the builder gave.");
    expect(line.accountantNotes).not.toContain("You told us it was for yourself.");
  });

  it("asks again only what the reopened field needs, where the desk has nothing of its own", () => {
    // Line 8: one answer fills What for and Category, and the desk had neither.
    const told = [answer(week, 1, "Q-L08-what_for", "small_site_items")];
    const category = run(week, [...told, reopen(week, 2, "L08", "category")]);
    expect(questionFor(category, "L08", "category").kind).toBe("which_category");
    expect(paymentOf(category, "L08").for).toEqual(paymentOf(run(week, told), "L08").for);
    expect(category.counts.answers).toBe(1);
    // What for brings the builder's question back, and that question settles both.
    const whatFor = run(week, [...told, reopen(week, 2, "L08", "for")]);
    expect([questionFor(whatFor, "L08", "for").id, questionFor(whatFor, "L08", "category").id]).toEqual(["Q-L08-what_for", "Q-L08-what_for"]);
    expect(questionById(whatFor, "Q-L08-what_for")!.state).toBe("open");
    expect(whatFor.counts.answers).toBe(0);
  });

  it("says on the second tab that the answer was taken back, and doesn't count it", () => {
    const actions = [askBuilder(week, 1, "L02", "for"), answer(week, 2, "Q-L02-what_for", "for_myself"), reopen(week, 3, "L02", "for")];
    const result = run(week, actions);
    const question = questionById(result, "Q-L02-what_for")!;
    expect(question.state).toBe("answered");
    expect(question.answer?.takenBack).toBe(true);
    expect([result.counts.answers, result.counts.questionsAnswered, result.counts.questionsOpen]).toEqual([0, 0, 12]);
    const book = buildWorkbook(week, result);
    const row = book.sheets[1].rows.find((r) => r[0] === `Q${question.number}`)!;
    expect(row[QUESTION_HEADER.indexOf("Status")]).toBe("Taken back by our reviewer");
    expect(row[QUESTION_HEADER.indexOf("Answer")]).toBe("Something for me or my home");
    // It is under its own heading on the Ask page, not among the answers that count.
    const lists = questionLists(result);
    expect(lists.takenBack.map((q) => q.id)).toEqual(["Q-L02-what_for"]);
    expect(lists.answered).toEqual([]);
    expect(lists.open).toHaveLength(12);
    // Asked again and answered again, it counts again.
    const again = run(week, [...actions, askBuilder(week, 4, "L02", "for"), answer(week, 5, "Q-L02-what_for", "cement_steel")]);
    expect(questionById(again, "Q-L02-what_for")!.answer).toEqual(expect.objectContaining({ choiceId: "cement_steel", seq: 5 }));
    expect(questionById(again, "Q-L02-what_for")!.answer?.takenBack).toBeUndefined();
    expect(again.counts.answers).toBe(1);
  });

  it("keeps the 'Try to break it' button honest: it drops an open question, not a taken back one", () => {
    const actions = ANSWER_SCRIPT.map((a, i) => answer(week, i + 1, a.questionId, a.choiceId));
    const next = actions.length + 1;
    const result = run(week, [...actions, askBuilder(week, next, "L02", "for"), answer(week, next + 1, "Q-L02-what_for", "for_myself"), reopen(week, next + 2, "L02", "for"), askBuilder(week, next + 3, "L15", "for")]);
    expect(result.questions.filter((q) => q.state !== "answered").map((q) => q.lineId)).toEqual(["L15"]);
    const proof = proveWorkbook(week, sabotageWorkbook(buildWorkbook(week, result), "drop_question_row"));
    expect(proof.checks.find((c) => c.id === "K11")!.passed).toBe(false);
  });
});

describe("a paper the builder said is not the one", () => {
  const week = loadSampleWeek();
  // Line 7: delivery slips 3312 (R05, House 2) and 3318 (R06, House 3) both fit.
  const chose = answer(week, 1, "Q-L07-which_paper", "paper:R05");
  const neither = answer(week, 1, "Q-L07-which_paper", "none");

  it.each([
    ["the chosen paper is unlinked", [chose, unlinkFrom(week, 2, "L07", "R05")]],
    ["the chosen paper is set aside", [chose, setAside(week, 2, "R05")]],
    ["neither was right, and one is linked by hand and unlinked again", [neither, linkByHand(week, 2, "L07", "R05"), unlinkFrom(week, 3, "L07", "R05")]],
  ])("is never linked to the payment by the desk alone: %s", (_, actions) => {
    const result = run(week, actions);
    const line = paymentOf(result, "L07");
    expect(line.receiptIds).toEqual([]);
    expect(line.status).toBe("WAITING");
    expect(textOf(line, "site")).toBe("a question");
    expect(result.unusedReceipts.find((u) => u.receiptId === "R06")!.why).toBe("The builder said it is not the paper for line 7.");
  });

  it("can still be linked by our reviewer, and the builder's own choice comes back with its paper", () => {
    const byHand = paymentOf(run(week, [chose, setAside(week, 2, "R05"), linkByHand(week, 3, "L07", "R06")]), "L07");
    expect([byHand.receiptIds, byHand.linkedBy]).toEqual([["R06"], "reviewer"]);
    const back = paymentOf(run(week, [chose, setAside(week, 2, "R05"), putBack(week, 3, "R05")]), "L07");
    expect(back).toEqual(paymentOf(run(week, [chose]), "L07"));
    expect([back.receiptIds, back.linkedBy]).toEqual([["R05"], "builder"]);
  });

  it("stays unlinked after a No to 'Is this the paper', even when its reading is put right", () => {
    // Line 16, the scaffolding: a near miss. The builder says no. Our reviewer then types the date the line has.
    const question = runDesk(week, []).questions.find((q) => q.lineId === "L16" && q.kind === "confirm_paper")!;
    const line = paymentOf(runDesk(week, []), "L16").line;
    const receiptId = question.receiptIds[0]!;
    const fix: Action = { ...byReviewer(week, 2), type: "fix_reading", receiptId, changes: { date: line.date, totalMinor: line.amountMinor } };
    expect(paymentOf(run(week, [{ ...fix, seq: 1 }]), "L16").receiptIds).toEqual([receiptId]);
    expect(paymentOf(run(week, [answer(week, 1, question.id, "no"), fix]), "L16").receiptIds).toEqual([]);
  });
});

describe("a question asked again after I am not sure", () => {
  const week = loadSampleWeek();
  const asksL15 = (result: DeskResult): string[] => builderCards(result).filter((card) => card.lineId === "L15").flatMap((card) => card.questions.map((q) => q.id));

  it("reaches the builder's page again, until they say it once more", () => {
    // Line 15: the plumber's bill is set aside, the builder isn't sure, the bill comes back, and our reviewer asks.
    const actions = [setAside(week, 1, "R11"), answer(week, 2, "Q-L15-what_for", "not_sure"), putBack(week, 3, "R11"), askBuilder(week, 4, "L15", "for")];
    const asked = run(week, actions);
    expect(asksL15(asked)).toEqual(["Q-L15-what_for"]);
    expect(questionById(asked, "Q-L15-what_for")!.answer).toBeUndefined();
    const again = run(week, [...actions, answer(week, 5, "Q-L15-what_for", "not_sure")]);
    expect(asksL15(again)).toEqual([]);
    expect(questionById(again, "Q-L15-what_for")!.state).toBe("not_sure");
  });

  it("does so after our reviewer answered it from evidence and reopened it too", () => {
    const actions = [
      askBuilder(week, 1, "L15", "for"),
      answer(week, 2, "Q-L15-what_for", "not_sure"),
      correct(week, 3, "L15", "for", "Pipes and fittings", { evidenceId: "R11" }),
      reopen(week, 4, "L15", "for"),
      askBuilder(week, 5, "L15", "for"),
    ];
    expect(asksL15(run(week, actions))).toEqual(["Q-L15-what_for"]);
  });

  it("does so when the question did not cover that field yet", () => {
    // Line 16: our reviewer gives the category, the builder isn't sure about the paper, and then the category is asked too.
    const actions = [correct(week, 1, "L16", "category", { kind: "none" }), answer(week, 2, "Q-L16-confirm_paper-R12", "not_sure")];
    const before = run(week, actions);
    expect(builderCards(before).some((card) => card.lineId === "L16")).toBe(false);
    const asked = run(week, [...actions, askBuilder(week, 3, "L16", "category")]);
    expect(questionFor(asked, "L16", "category").id).toBe("Q-L16-confirm_paper-R12");
    expect(builderCards(asked).filter((card) => card.lineId === "L16").flatMap((card) => card.questions.map((q) => q.id))).toEqual(["Q-L16-confirm_paper-R12"]);
  });
});

describe("money the builder calls a supplier's refund", () => {
  const week = loadSampleWeek();

  it("is never asked about as a client's payment", () => {
    // Line 13: the bank's words say a client's final instalment for House 1.
    const actions = [askBuilder(week, 1, "L13", "for"), answer(week, 2, "Q-L13-client_money", "not_sure"), answer(week, 3, "Q-L13-what_for", "supplier_refund")];
    const result = run(week, actions);
    expect(questionFor(result, "L13", "site").kind).toBe("refund_for");
    expect(questionFor(result, "L13", "category").kind).toBe("refund_for");
    const older = run(week, [...actions, answer(week, 4, "Q-L13-refund_for", "older")]);
    expect(questionFor(older, "L13", "category").kind).toBe("which_category");
    expect(older.questions.some((q) => q.kind === "client_money" && q.state !== "answered")).toBe(false);
  });
});

describe("Unlink this paper", () => {
  const week = loadSampleWeek();
  // Bill 114 (R10) backs line 14, its balance, and line 4, the cash the bill says was paid before.
  const cash = answer(week, 1, "Q-L04-cash_for_bill-R10", "yes");
  const both = runDesk(week, [cash]);

  it("starts from a bill that backs two payments", () => {
    expect([paymentOf(both, "L04").receiptIds, paymentOf(both, "L14").receiptIds]).toEqual([["R10"], ["R10"]]);
  });

  it("takes the paper from the one payment it was pressed on", () => {
    const four = run(week, [cash, unlinkFrom(week, 2, "L04", "R10")]);
    expect(paymentOf(four, "L14")).toEqual(paymentOf(both, "L14"));
    expect(paymentOf(four, "L04").receiptIds).toEqual([]);
    expect(questionFor(four, "L04", "for").kind).toBe("cash_use");

    const fourteen = run(week, [cash, unlinkFrom(week, 2, "L14", "R10")]);
    expect(paymentOf(fourteen, "L04")).toEqual(paymentOf(both, "L04"));
    expect(paymentOf(fourteen, "L14").receiptIds).toEqual([]);
    expect(paymentOf(fourteen, "L14").status).toBe("WAITING");
  });

  it("lets our reviewer link it again there, without taking it from the other payment", () => {
    const result = run(week, [cash, unlinkFrom(week, 2, "L14", "R10"), linkByHand(week, 3, "L14", "R10")]);
    expect(paymentOf(result, "L04")).toEqual(paymentOf(both, "L04"));
    expect([paymentOf(result, "L14").receiptIds, paymentOf(result, "L14").linkedBy]).toEqual([["R10"], "reviewer"]);
  });

  it("does not link it again by itself, and says why the paper backs nothing", () => {
    // Line 15 and its bill fit each other and nothing else.
    const result = run(week, [unlinkFrom(week, 1, "L15", "R11")]);
    expect(paymentOf(result, "L15").receiptIds).toEqual([]);
    expect(result.unusedReceipts.find((u) => u.receiptId === "R11")!.why).toBe("Unlinked by the reviewer.");
  });

  it("without a line, as in a list saved before 31 December 2026, still means every payment", () => {
    const result = run(week, [cash, { ...byReviewer(week, 2), type: "unlink", receiptId: "R10" }]);
    expect([paymentOf(result, "L04").receiptIds, paymentOf(result, "L14").receiptIds]).toEqual([[], []]);
  });

  it("is refused, with the reason, when the paper does not back that payment", () => {
    const result = runDesk(week, [unlinkFrom(week, 1, "L02", "R10"), unlinkFrom(week, 2, "L99", "R10")]);
    expect(result.rejectedActions).toEqual([
      { seq: 1, why: "That paper is not linked to this payment." },
      { seq: 2, why: "There is no such bank line." },
    ]);
    expect(result.payments).toEqual(runDesk(week, []).payments);
  });
});

describe("a question's number", () => {
  const week = loadSampleWeek();
  const script = ANSWER_SCRIPT.map((a, i) => answer(week, i + 1, a.questionId, a.choiceId));

  // The questions are copied into a chat, and the builder answers by number: "Q6 House 3".
  it("never changes, so an answer by number always lands on the payment it was about", () => {
    const first = runDesk(week, []);
    const no = run(week, [answer(week, 1, "Q-L04-cash_for_bill-R10", "no")]);
    for (const question of first.questions) expect(questionById(no, question.id)!.number, question.id).toBe(question.number);
    // The new question takes the next free number, and the list stays in the bank's order.
    expect(questionById(no, "Q-L04-cash_use")!.number).toBe(first.questions.length + 1);
    expect(no.questions.map((q) => q.lineId)).toEqual([...no.questions.map((q) => q.lineId)].sort());
  });

  it("stays the same through the whole script, and after our reviewer asks, reopens and asks again", () => {
    const actions = [...script, askBuilder(week, script.length + 1, "L02", "for"), reopen(week, script.length + 2, "L02", "for"), askBuilder(week, script.length + 3, "L15", "for"), askBuilder(week, script.length + 4, "L02", "for")];
    const given = new Map<string, number>();
    for (let n = 0; n <= actions.length; n += 1) {
      const { questions } = run(week, actions.slice(0, n));
      expect(new Set(questions.map((q) => q.number)).size).toBe(questions.length);
      for (const question of questions) {
        if (given.has(question.id)) expect(question.number, `${question.id}, after ${n}`).toBe(given.get(question.id));
        given.set(question.id, question.number);
      }
    }
    expect(new Set(given.values()).size).toBe(given.size);
  });

  it("is not used up by an action that was refused", () => {
    const refused = answer(week, 1, "Q-L04-cash_use", "site_cash");
    const result = runDesk(week, [refused, answer(week, 2, "Q-L04-cash_for_bill-R10", "no")]);
    expect(result.rejectedActions).toHaveLength(1);
    expect(questionById(result, "Q-L04-cash_use")!.number).toBe(13);
  });
});

describe("a value that an answer pushes aside", () => {
  const week = loadSampleWeek();

  it("is named in our reviewer's task when the answer leaves the field to them", () => {
    // Line 10, diesel: House 2 first, then "Both": used for work and for the owner.
    const result = run(week, [answer(week, 1, "Q-L10-which_site", "site:house-2"), answer(week, 2, "Q-L10-mixed_use", "both")]);
    const task = questionFor(result, "L10", "site");
    expect(task.askWho).toBe("reviewer");
    expect(task.known.join(" ")).toContain("Before this answer, Site was House 2.");
    expect(paymentOf(result, "L10").notices).toContain(DIFFER);
  });

  it("is named when it came from a paper", () => {
    // Line 2: the invoice says steel, and the builder says something in their own words.
    const result = run(week, [askBuilder(week, 1, "L02", "for"), answer(week, 2, "Q-L02-what_for", "something_else", "Paint for the gate")]);
    const known = questionFor(result, "L02", "category").known.join(" ");
    expect(known).toContain("Before this answer, Category was 5010 Materials: cement and steel.");
    expect(paymentOf(result, "L02").notices).toContain(DIFFER);
    // The spreadsheet's second tab says it too.
    const book = buildWorkbook(week, result);
    const row = book.sheets[1].rows.find((r) => r[0] === `Q${questionFor(result, "L02", "category").number}`)!;
    expect(String(row[QUESTION_HEADER.indexOf("What we already have")])).toContain("5010 Materials: cement and steel");
  });

  it("is not named, and nothing is called different, when the field was empty", () => {
    const result = run(week, [answer(week, 1, "Q-L10-mixed_use", "both")]);
    expect(questionFor(result, "L10", "site").known.join(" ")).not.toContain("Before this answer");
    expect(paymentOf(result, "L10").notices).not.toContain(DIFFER);
  });

  it("is named beside the answer when it was our reviewer's own correction", () => {
    // Line 10: our reviewer writes House 2, then the builder says "My own car".
    const result = run(week, [correct(week, 1, "L10", "site", { kind: "site", siteId: "house-2" }), answer(week, 2, "Q-L10-mixed_use", "personal")]);
    const line = paymentOf(result, "L10");
    expect(textOf(line, "site")).toBe("Not a site cost");
    expect(line.notices).toContain(DIFFER);
    expect(differs(line, "site").join(" ")).toContain("House 2");
    const row = buildWorkbook(week, result).sheets[0].rows[line.line.row - 1]!;
    expect(String(row[PAYMENT_HEADER.indexOf("Evidence")])).toMatch(/Says something else: .*House 2/);
  });
});

describe("what still waits, and for whom", () => {
  const week = loadSampleWeek();

  it("the builder's card counts the payments its page still asks about", () => {
    const first = runDesk(week, []);
    expect(phoneLine(first)).toBe("10 payments are checked. 10 need you.");
    const actions: Action[] = [];
    for (let turn = 0; turn < 60; turn += 1) {
      const result = runDesk(week, actions);
      const cards = builderCards(result);
      expect(phoneLine(result)).toBe(`10 payments are checked. ${cards.length} ${cards.length === 1 ? "needs" : "need"} you.`);
      if (cards.length === 0) break;
      actions.push(answer(week, actions.length + 1, cards[0]!.questions[0]!.id, "not_sure"));
    }
    expect(actions).toHaveLength(12);
  });

  it("the Sites page tells the builder's answers from our reviewer's work", () => {
    // Everything is answered, but the diesel was for both: our reviewer sets the share.
    const both = ANSWER_SCRIPT.map((a, i) => answer(week, i + 1, a.questionId, a.questionId === "Q-L10-mixed_use" ? "both" : a.choiceId));
    const result = runDesk(week, both);
    const open = result.questions.filter((q) => q.state !== "answered");
    expect(new Set(open.map((q) => q.askWho))).toEqual(new Set(["reviewer"]));
    expect(result.counts.waiting).toBe(1);
    expect(restsOnNothing(result)).toMatch(/1 payment waits for our reviewer\.$/);
    expect(restsOnNothing(result)).not.toContain("your answer");
    // One of each.
    const site = runDesk(week, both.filter((a) => !(a.type === "answer" && a.questionId === "Q-L06-which_site")));
    expect(restsOnNothing(site)).toMatch(/1 payment waits for your answer\. 1 payment waits for our reviewer\.$/);
  });
});

describe("money that rests on the builder's word against a paper", () => {
  const week = loadSampleWeek();

  it("is not counted as resting on the paper", () => {
    // Line 2: the invoice is still linked, and the builder says it was for their home.
    const result = run(week, [askBuilder(week, 1, "L02", "for"), answer(week, 2, "Q-L02-what_for", "for_myself")]);
    expect(paymentOf(result, "L02").receiptIds).toHaveLength(1);
    expect(paymentOf(result, "L02").basisClass).toBe("answer");
    const by = (key: string): string[] => result.siteSummary.byBasis.find((b) => b.key === key)!.lineIds;
    expect(by("answer")).toContain("L02");
    expect(by("paper")).not.toContain("L02");
  });

  it("still counts as the paper's while one field rests on it", () => {
    const result = run(week, [askBuilder(week, 1, "L02", "for"), answer(week, 2, "Q-L02-what_for", "bricks_sand")]);
    expect(paymentOf(result, "L02").basisClass).toBe("paper");
    // A bill the builder said yes to is still a paper, and so is one our reviewer names as what shows it.
    expect(paymentOf(run(week, [answer(week, 1, "Q-L04-cash_for_bill-R10", "yes")]), "L04").basisClass).toBe("paper");
    const shown = correct(week, 1, "L02", "site", { kind: "site", siteId: "house-2" }, { evidenceId: paymentOf(result, "L02").receiptIds[0]! });
    expect(paymentOf(run(week, [shown]), "L02").basisClass).toBe("paper");
  });
});

describe("more than one site", () => {
  const week = loadSampleWeek();
  const first = paymentOf(runDesk(week, []), "L18");

  it("agrees with a paper that names two sites, and keeps their names", () => {
    // Line 18: the labour sheet names House 2 and Plot 14, which is House 3.
    expect(textOf(first, "site")).toBe("Shared between sites: House 2 and House 3");
    const told = paymentOf(run(week, [askBuilder(week, 1, "L18", "site"), answer(week, 2, "Q-L18-which_site", "shared")]), "L18");
    expect(textOf(told, "site")).toBe(textOf(first, "site"));
    expect(told.notices).not.toContain(DIFFER);
    expect(differs(told, "site")).toEqual([]);
    expect(told.site.state === "supported" && told.site.by).toBe("builder");
    // The same when our reviewer writes it.
    const written = paymentOf(run(week, [correct(week, 1, "L18", "site", { kind: "shared", siteIds: [] })]), "L18");
    expect(textOf(written, "site")).toBe(textOf(first, "site"));
    expect(differs(written, "site")).toEqual([]);
  });

  it("still differs from a paper that names one", () => {
    const told = paymentOf(run(week, [askBuilder(week, 1, "L02", "site"), answer(week, 2, "Q-L02-which_site", "shared")]), "L02");
    expect(textOf(told, "site")).toBe("Shared between sites");
    expect(told.notices).toContain(DIFFER);
  });
});

describe("an action the desk refused", () => {
  const week = loadSampleWeek();

  it("is listed for a person to read, with its payment and the reason", () => {
    const actions: Action[] = [
      answer(week, 1, "Q-L19-owner_transfer", "for_myself"),
      reopen(week, 2, "L19", "for"),
      // A question an older version asked here, and this one doesn't.
      answer(week, 3, "Q-L19-what_for", "office_costs"),
      { ...byReviewer(week, 4), type: "link", lineId: "L02", receiptId: "R99" },
    ];
    const result = runDesk(week, actions);
    expect(result.rejectedActions.map((r) => r.seq)).toEqual([3, 4]);
    expect(refusedActions(actions, result)).toEqual([
      "Line 19, an answer: That question is not open now.",
      "Line 2, a paper linked by hand: There is no such paper on the desk.",
    ]);
    expect(refusedActions([], runDesk(week, []))).toEqual([]);
  });
});

describe("any series of answers and reviewer actions", () => {
  // A random run like this one found that a question asked again could still be left off the builder's page.
  it("keeps the desk's promises", () => {
    const week = loadSampleWeek();
    let seed = 20261231;
    const chance = (): number => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
    const pick = <T>(list: readonly T[]): T => list[Math.floor(chance() * list.length)]!;
    let takenBack = 0;
    for (let round = 0; round < 16; round += 1) {
      const actions: Action[] = [];
      const numbers = new Map<string, number>();
      let result = runDesk(week, []);
      for (let seq = 1; seq <= 12; seq += 1) {
        const tap = chance();
        const settled = result.payments.flatMap((p) => FIELDS.filter((name) => p[name].state === "supported" && (p[name] as { by: string }).by !== "desk").map((name) => [p.line.id, name] as const));
        const [lineId, field] = settled.length > 0 && chance() < 0.8 ? pick(settled) : ([pick(result.payments).line.id, pick(FIELDS)] as const);
        if (tap < 0.5) {
          const question = pick(result.questions.filter((q) => q.choices.length > 0 && !q.answer?.takenBack));
          const choice = pick(question.choices);
          actions.push(answer(week, seq, question.id, choice.id, choice.needsText ? "in my own words" : undefined));
        } else if (tap < 0.7) actions.push(reopen(week, seq, lineId, field));
        else if (tap < 0.8) actions.push(askBuilder(week, seq, lineId, field));
        else if (tap < 0.85) actions.push(setAside(week, seq, pick(week.receipts).id));
        else if (tap < 0.9 && result.setAside.length > 0) actions.push(putBack(week, seq, pick(result.setAside)));
        else if (tap < 0.95) actions.push(linkByHand(week, seq, lineId, pick(week.receipts).id));
        else actions.push(unlinkFrom(week, seq, lineId, paymentOf(result, lineId).receiptIds[0] ?? "R01"));
        result = runDesk(week, actions);
        const where = JSON.stringify(actions.map((a) => ({ ...a, fingerprint: undefined })));

        expect(failedChecks(result), where).toEqual([]);
        // A number is given once, never moves and is never shared.
        expect(new Set(result.questions.map((q) => q.number)).size, where).toBe(result.questions.length);
        for (const question of result.questions) {
          expect(numbers.get(question.id) ?? question.number, `${question.id} ${where}`).toBe(question.number);
          numbers.set(question.id, question.number);
        }
        // A value rests only on answers that count, and an open field waits on an open question.
        for (const payment of result.payments) {
          for (const name of FIELDS) {
            const at = payment[name];
            if (at.state === "question") expect(questionById(result, at.questionId)?.state, `${payment.line.id} ${name} ${where}`).not.toBe("answered");
            else for (const e of at.evidence) if (e.kind === "answer") expect(questionById(result, e.questionId)?.answer, where).toEqual(expect.objectContaining({ seq: e.seq }));
            if (at.state === "supported") for (const e of at.evidence) if (e.kind === "answer") expect(questionById(result, e.questionId)?.answer?.takenBack, where).toBeUndefined();
          }
        }
        // What our reviewer asks reaches the builder's page.
        const last = actions.at(-1)!;
        if (last.type === "ask") expect(questionFor(result, last.lineId, last.field), where).toEqual(expect.objectContaining({ askWho: "builder", state: "open" }));
        if (questionLists(result).takenBack.length > 0) takenBack += 1;
      }
    }
    expect(takenBack).toBeGreaterThan(20);
  }, 30_000);
});
