// Fourteen faults that the last two readers found on 31 December 2026: five were there before, nine came with
// that day's own fixes. The one about Undo is in store.test.ts. Then my co-founder's random taps found that a
// builder's yes to a paper could be lost in three more ways, all there before that day: when a bill that fits
// better was free again, when the desk gave the bill to another payment, and when the other of two bills was set
// aside. My co-founder's tests: each fault's test failed before its fix. The rules they hold are in SPEC.md,
// sections 8.3, 8.6 and 8.8.
import { describe, expect, it } from "vitest";
import { runDesk } from "../src/core/desk.ts";
import { PAYMENT_HEADER, buildWorkbook } from "../src/core/workbook.ts";
import { mayLink } from "../src/screens/models.ts";
import { answer, buildWeek, loadSampleWeek } from "../src/sample/week.ts";
import type { Action, CorrectionBasis, DeskResult, FieldName, FieldValue, Payment, Question, ReceiptReading, WeekInput } from "../src/core/types.ts";

const FIELDS: FieldName[] = ["for", "site", "category"];

const byReviewer = (week: WeekInput, seq: number) => ({ seq, fingerprint: week.bank.fingerprint, by: "reviewer" as const });
const askBuilder = (week: WeekInput, seq: number, lineId: string, field: FieldName): Action => ({ ...byReviewer(week, seq), type: "ask", lineId, field });
const reopen = (week: WeekInput, seq: number, lineId: string, field: FieldName): Action => ({ ...byReviewer(week, seq), type: "reopen", lineId, field });
const setAside = (week: WeekInput, seq: number, evidenceId: string): Action => ({ ...byReviewer(week, seq), type: "set_aside", evidenceId });
const putBack = (week: WeekInput, seq: number, evidenceId: string): Action => ({ ...byReviewer(week, seq), type: "put_back", evidenceId });
const linkByHand = (week: WeekInput, seq: number, lineId: string, receiptId: string): Action => ({ ...byReviewer(week, seq), type: "link", lineId, receiptId });
const unlinkFrom = (week: WeekInput, seq: number, lineId: string, receiptId: string): Action => ({ ...byReviewer(week, seq), type: "unlink", lineId, receiptId });
const correct = (week: WeekInput, seq: number, lineId: string, field: FieldName, value: FieldValue, basis: CorrectionBasis = { toldByBuilder: true }): Action => ({ ...byReviewer(week, seq), type: "correct", lineId, field, value, basis });
const accept = (week: WeekInput, seq: number, result: DeskResult, lineId: string): Action => {
  const payment = paymentOf(result, lineId);
  const seen: Partial<Record<FieldName, string>> = {};
  for (const name of FIELDS) {
    const field = payment[name];
    if (field.state === "supported") seen[name] = field.text;
  }
  return { ...byReviewer(week, seq), type: "accept", lineId, seen };
};

const paymentOf = (result: DeskResult, lineId: string): Payment => result.payments.find((p) => p.line.id === lineId)!;
const questionFor = (result: DeskResult, lineId: string, field: FieldName): Question | undefined => {
  const at = paymentOf(result, lineId)[field];
  return at.state === "question" ? result.questions.find((q) => q.id === at.questionId) : undefined;
};
const textOf = (payment: Payment, field: FieldName): string => {
  const at = payment[field];
  return at.state === "supported" ? at.text : "a question";
};
const failedChecks = (result: DeskResult): string[] => result.checks.filter((c) => !c.passed).map((c) => c.id);
/** Applied in full: no action was refused and every hard check holds. */
const run = (week: WeekInput, actions: Action[], where = ""): DeskResult => {
  const result = runDesk(week, actions);
  expect(result.rejectedActions, where).toEqual([]);
  expect(failedChecks(result), where).toEqual([]);
  return result;
};

describe("a correction whose paper or message is set aside", () => {
  const week = loadSampleWeek();
  const HOUSE_2 = { kind: "site", siteId: "house-2" } as const;
  const ASIDE = "A correction by our reviewer rests on something that is set aside, so it does not count now.";

  it("waits as a question while it is aside, and counts again once it is put back", () => {
    // Line 18: the labour sheet (R14) names two houses. Our reviewer writes House 2 and names the sheet.
    const actions = [correct(week, 1, "L18", "site", HOUSE_2, { evidenceId: "R14" })];
    const corrected = paymentOf(run(week, actions), "L18");
    expect([textOf(corrected, "site"), corrected.status]).toEqual(["House 2", "CHECKED"]);
    const aside = paymentOf(run(week, [...actions, setAside(week, 2, "R14")]), "L18");
    // The bank's words name no house, so nothing may say that they do.
    expect([textOf(aside, "site"), aside.status]).toEqual(["a question", "WAITING"]);
    expect(aside.notices).toContain(ASIDE);
    const back = paymentOf(run(week, [...actions, setAside(week, 2, "R14"), putBack(week, 3, "R14")]), "L18");
    expect(back).toEqual(corrected);
  });

  it.each([
    ["a paper", "L18", "R14"],
    ["a message", "L05", "M04"],
    ["the bank's own words", "L20", "L20"],
  ])("leaves the payment as if it had never been made: %s", (_, lineId, evidenceId) => {
    const without = paymentOf(run(week, [setAside(week, 2, evidenceId)]), lineId);
    const result = paymentOf(run(week, [correct(week, 1, lineId, "site", HOUSE_2, { evidenceId }), setAside(week, 2, evidenceId)]), lineId);
    expect({ ...result, notices: result.notices.filter((notice) => notice !== ASIDE) }).toEqual(without);
    expect(result.notices).toContain(ASIDE);
  });

  it("is not named any more once the field is reopened or corrected again", () => {
    const actions = [correct(week, 1, "L18", "site", HOUSE_2, { evidenceId: "R14" }), setAside(week, 2, "R14")];
    for (const next of [reopen(week, 3, "L18", "site"), correct(week, 3, "L18", "site", HOUSE_2)]) {
      expect(paymentOf(run(week, [...actions, next]), "L18").notices, next.type).not.toContain(ASIDE);
    }
  });
});

describe("money the builder says is not a client's", () => {
  const week = loadSampleWeek();
  // Line 13: the bank's words say a client's final instalment for House 1.
  const told = (choiceId: string): Action[] => [
    askBuilder(week, 1, "L13", "for"),
    answer(week, 2, "Q-L13-what_for", choiceId, choiceId === "something_else" ? "A prize" : undefined),
    reopen(week, 3, "L13", "category"),
  ];

  it.each(["loan", "other_account", "own_money", "something_else"])("is never asked about as a client's payment: %s", (choiceId) => {
    const result = run(week, told(choiceId));
    expect(questionFor(result, "L13", "category")?.id).toBe("Q-L13-which_category");
    expect(result.questions.filter((q) => q.kind === "client_money" && q.state === "open")).toEqual([]);
  });

  it.each(["client_before", "client_finished"])("while a client's payment still is: %s", (choiceId) => {
    expect(questionFor(run(week, told(choiceId)), "L13", "category")?.id).toBe("Q-L13-client_money");
  });
});

describe("Reopen on the site of something that was the owner's own", () => {
  const week = loadSampleWeek();
  const first = runDesk(week, []);

  // Before, only the site was asked again. "House 3" then stood beside "None of these" and "You told us it was
  // for yourself", on a payment that read Checked.
  it.each([
    ["my own car", "L10", "Q-L10-mixed_use", "personal"],
    ["my own phone", "L12", "Q-L12-mixed_use", "personal"],
    ["something for my home", "L08", "Q-L08-what_for", "for_myself"],
  ])("asks the same question again, and leaves nothing of the answer: %s", (_, lineId, questionId, choiceId) => {
    const given = answer(week, 1, questionId, choiceId);
    expect(paymentOf(run(week, [given]), lineId).status).toBe("CHECKED");
    for (const again of [reopen(week, 2, lineId, "site"), askBuilder(week, 2, lineId, "site")]) {
      const result = run(week, [given, again], again.type);
      expect(result.questions.find((q) => q.id === questionId)?.state, again.type).toBe("open");
      expect(paymentOf(result, lineId).accountantNotes, again.type).not.toContain("You told us it was for yourself.");
      expect([textOf(paymentOf(result, lineId), "site"), textOf(paymentOf(result, lineId), "category")], again.type).toEqual(["a question", "a question"]);
    }
    expect(run(week, [given, reopen(week, 2, lineId, "site")]).payments).toEqual(first.payments);
  });

  it("asks only which site for a work phone: it may belong to a house", () => {
    const result = run(week, [answer(week, 1, "Q-L12-mixed_use", "work"), reopen(week, 2, "L12", "site")]);
    expect(questionFor(result, "L12", "site")?.id).toBe("Q-L12-which_site");
    expect(textOf(paymentOf(result, "L12"), "category")).toBe("6020 Office and admin");
  });
});

describe("a paper our reviewer unlinked by mistake", () => {
  const week = loadSampleWeek();
  // Bill 114 (R10) of 47,300.00 backs line 14, its balance of 27,300.00, and line 4, the 20,000.00 in cash.
  const cash = answer(week, 1, "Q-L04-cash_for_bill-R10", "yes");

  it("is listed for that payment again, with what else it backs", () => {
    const result = run(week, [cash, unlinkFrom(week, 2, "L14", "R10")]);
    const near = paymentOf(result, "L14").nearPapers;
    expect(near.map((n) => n.receiptId)).toEqual(["R10"]);
    expect(near[0]!.checks.map((c) => c.words)).toContain("It is linked to line 4.");
    // Said of a payment that has no paper, so never "too".
    expect(paymentOf(run(week, []), "L04").nearPapers[0]!.checks.map((c) => c.words)).toContain("It is linked to line 14.");
    expect(mayLink(result, paymentOf(result, "L14"), "R10")).toBe(true);
    // Nobody tells the builder that it was not used: it is, on line 4.
    expect(questionFor(result, "L14", "for")!.known.join(" ")).not.toContain("We did not use Bill 114");
  });

  it("counts once for a payment, also when the builder and our reviewer both put it there, so there is room for the other", () => {
    const again = [cash, unlinkFrom(week, 2, "L04", "R10"), unlinkFrom(week, 3, "L14", "R10"), linkByHand(week, 4, "L04", "R10")];
    const result = run(week, again);
    expect(paymentOf(result, "L14").nearPapers.map((n) => n.receiptId)).toEqual(["R10"]);
    expect(mayLink(result, paymentOf(result, "L14"), "R10")).toBe(true);
    const both = run(week, [...again, linkByHand(week, 5, "L14", "R10")]);
    expect([paymentOf(both, "L04").receiptIds, paymentOf(both, "L14").receiptIds]).toEqual([["R10"], ["R10"]]);
  });

  it("can be linked again on the cash line too, where only the builder's word ties a bill to the cash", () => {
    const first = runDesk(week, []);
    expect(mayLink(first, paymentOf(first, "L04"), "R10")).toBe(false);
    const cut = run(week, [cash, unlinkFrom(week, 2, "L04", "R10")]);
    expect(paymentOf(cut, "L04").nearPapers.map((n) => n.receiptId)).toEqual(["R10"]);
    expect(mayLink(cut, paymentOf(cut, "L04"), "R10")).toBe(true);
    const again = paymentOf(run(week, [cash, unlinkFrom(week, 2, "L04", "R10"), linkByHand(week, 3, "L04", "R10")]), "L04");
    expect(FIELDS.map((field) => textOf(again, field))).toEqual(FIELDS.map((field) => textOf(paymentOf(run(week, [cash]), "L04"), field)));
  });

  it("stays where our reviewer put it, in a list saved when Unlink still meant from every payment", () => {
    // The bill fits line 14, and there would be room for both.
    const old: Action[] = [{ ...byReviewer(week, 1), type: "unlink", receiptId: "R10" }, linkByHand(week, 2, "L08", "R10")];
    const result = run(week, old);
    expect(result.payments.filter((p) => p.receiptIds.includes("R10")).map((p) => p.line.id)).toEqual(["L08"]);
    expect(result.unusedReceipts.map((r) => r.receiptId)).not.toContain("R10");
    const none = run(week, [...old, unlinkFrom(week, 3, "L08", "R10")]);
    expect(none.payments.filter((p) => p.receiptIds.includes("R10"))).toEqual([]);
    expect(none.unusedReceipts.find((r) => r.receiptId === "R10")?.why).toBe("Unlinked by the reviewer.");
  });

  it("is not listed where it has no room left, and no first run lists a linked paper", () => {
    // Line 2's invoice is used up by line 2.
    const result = run(week, [cash]);
    const linked = new Set(result.payments.flatMap((p) => p.receiptIds));
    for (const payment of result.payments) for (const near of payment.nearPapers) expect(linked, payment.line.id).not.toContain(near.receiptId);
  });
});

// ---------------------------------------------------------------- weeks of two payments to one supplier

const clear = <V>(value: V): { state: "clear"; value: V } => ({ state: "clear", value });
const absent = { state: "absent", value: null } as const;

type Paid = [day: string, amount: string];
interface Bill {
  totalMinor: number;
  paidBeforeMinor?: number;
  balanceMinor?: number;
  date: string;
}

/** Payments to one supplier (L01, L02 and so on), and bills of theirs (R01, R02 and so on). Made up. */
function oneSupplier(paid: Paid[], bills: Bill[]): WeekInput {
  const minor = (amount: string): number => Number(amount.replace(/[,.]/g, ""));
  const money = (value: number): string => (value / 100).toLocaleString("en-US", { minimumFractionDigits: 2 });
  let balance = 50_000_000;
  const row = ([day, amount]: [string, string]): string => {
    balance -= minor(amount);
    return `${day}/11/2026,ROCKSOLID PRECAST SLABS,"${amount}",,"${money(balance)}"`;
  };
  const rows = paid.map(row);
  const like = loadSampleWeek().receipts.find((r) => r.id === "R11")!;
  const reading = (bill: Bill, i: number): ReceiptReading => ({
    ...like,
    id: `R0${i + 1}`,
    supplier: clear("Rocksolid Precast Slabs"),
    number: clear(String(77 + i)),
    date: clear(bill.date),
    totalMinor: clear(bill.totalMinor),
    paidBeforeMinor: bill.paidBeforeMinor === undefined ? absent : clear(bill.paidBeforeMinor),
    balanceMinor: bill.balanceMinor === undefined ? absent : clear(bill.balanceMinor),
    items: clear([{ text: "Precast slabs, 20", amountMinor: bill.totalMinor }]),
  });
  return buildWeek({
    bankCsv: ["Account,DEMO BUILDER (made-up sample)", "Period,23/11/2026 to 29/11/2026", 'Opening balance,"500,000.00"', "Date,Description,Debit,Credit,Balance", ...rows, `Closing balance,"${money(balance)}"`].join("\n"),
    chat: "",
    receipts: bills.map(reading),
    messageReadings: [],
  });
}

const twoPayments = (first: Paid, second: Paid, bill: Bill): WeekInput => oneSupplier([first, second], [bill]);

describe("one bill and two equal payments", () => {
  // The bill: 100,000.00 in all, 60,000.00 paid before, 40,000.00 to pay. Two payments of 40,000.00.
  const week = twoPayments(["24", "40,000.00"], ["26", "40,000.00"], { totalMinor: 10_000_000, paidBeforeMinor: 6_000_000, balanceMinor: 4_000_000, date: "2026-11-25" });

  it("the desk links the second to it by itself neither before nor after our reviewer links the first", () => {
    expect(run(week, []).payments.map((p) => p.receiptIds)).toEqual([[], []]);
    for (const [linked, other] of [["L01", "L02"], ["L02", "L01"]] as const) {
      const result = run(week, [linkByHand(week, 1, linked, "R01")]);
      expect(paymentOf(result, linked).receiptIds).toEqual(["R01"]);
      expect(paymentOf(result, other).receiptIds, other).toEqual([]);
      expect(paymentOf(result, other).status).toBe("WAITING");
      // Our reviewer sees why it may be a payment made twice, and may still decide.
      expect(paymentOf(result, other).nearPapers.map((n) => n.receiptId)).toEqual(["R01"]);
      expect(run(week, [linkByHand(week, 1, linked, "R01"), linkByHand(week, 2, other, "R01")]).payments.map((p) => p.receiptIds)).toEqual([["R01"], ["R01"]]);
    }
  });

  it("while a small link by hand elsewhere still leaves a bill to its own payment", () => {
    const sample = loadSampleWeek();
    // Line 8 is 3,450.00. Bill 114 leaves 27,300.00 to pay, which is line 14.
    const result = run(sample, [linkByHand(sample, 1, "L08", "R10")]);
    expect([paymentOf(result, "L14").receiptIds, paymentOf(result, "L14").linkedBy]).toEqual([["R10"], "desk"]);
  });
});

describe("a link by hand and what the builder said about the same paper", () => {
  // The bill: 100,000.00, dated 23 November. 40,000.00 the next day, 60,000.00 five days later.
  const week = twoPayments(["24", "40,000.00"], ["28", "60,000.00"], { totalMinor: 10_000_000, date: "2026-11-23" });
  const part = answer(week, 1, "Q-L01-confirm_paper-R01", "yes_part");

  it("both hold, when the paper has room for both", () => {
    const result = run(week, [part, linkByHand(week, 2, "L02", "R01")]);
    expect(result.payments.map((p) => [p.receiptIds, p.linkedBy])).toEqual([[["R01"], "builder"], [["R01"], "reviewer"]]);
  });

  it("what the builder said about one payment is said on that payment only", () => {
    const notices = run(week, [part, linkByHand(week, 2, "L02", "R01")]).payments.map((p) => p.notices.join(" "));
    expect(notices[0]).toContain("The builder said: A part payment: more to pay.");
    expect(notices[1]).toContain("The bank paid 60,000.00.");
    expect(notices[1]).not.toContain("The builder said");
  });

  it("the builder's yes still holds once our reviewer takes the bill off the other payment", () => {
    // The same bill, with the second payment a day after the first: it is close to both.
    const near = twoPayments(["24", "40,000.00"], ["25", "60,000.00"], { totalMinor: 10_000_000, date: "2026-11-23" });
    const linked = linkByHand(near, 1, "L02", "R01");
    expect(run(near, [linked]).questions.map((q) => q.id)).toContain("Q-L01-confirm_paper-R01");
    const yes = answer(near, 2, "Q-L01-confirm_paper-R01", "yes_part");
    expect(run(near, [linked, yes]).payments.map((p) => p.receiptIds)).toEqual([["R01"], ["R01"]]);
    const result = run(near, [linked, yes, unlinkFrom(near, 3, "L02", "R01")]);
    expect(result.payments.map((p) => p.receiptIds)).toEqual([["R01"], []]);
    expect(paymentOf(result, "L01").linkedBy).toBe("builder");
  });

  it("the builder's yes about cash still holds once a second bill that fits is put back", () => {
    const sample = loadSampleWeek();
    const bill = sample.receipts.find((r) => r.id === "R10")!;
    const two: WeekInput = { ...sample, receipts: [...sample.receipts, { ...bill, id: "R99", number: clear("999") }] };
    const alone = [setAside(two, 1, "R99"), answer(two, 2, "Q-L04-cash_for_bill-R10", "yes")];
    expect(paymentOf(run(two, alone), "L04").receiptIds).toEqual(["R10"]);
    expect(paymentOf(run(two, [...alone, putBack(two, 3, "R99")]), "L04").receiptIds).toEqual(["R10"]);
  });

  it("the builder's yes still holds once a bill that fits better is free again", () => {
    // Bill R02 is for 40,000.00: the same as both payments. Bill R01 is for 100,000.00.
    const twins = oneSupplier([["24", "40,000.00"], ["25", "40,000.00"]], [{ totalMinor: 10_000_000, date: "2026-11-23" }, { totalMinor: 4_000_000, date: "2026-11-24" }]);
    const actions = [linkByHand(twins, 1, "L02", "R02"), answer(twins, 2, "Q-L01-confirm_paper-R01", "yes_part")];
    expect(run(twins, actions).payments.map((p) => p.receiptIds)).toEqual([["R01"], ["R02"]]);
    const result = run(twins, [...actions, unlinkFrom(twins, 3, "L02", "R02")]);
    expect(result.payments.map((p) => [p.receiptIds, p.linkedBy])).toEqual([[["R01"], "builder"], [[], undefined]]);
    expect(paymentOf(result, "L01").notices.join(" ")).toContain("The builder said: A part payment: more to pay.");
  });

  it("the desk never gives a bill to another payment that fits it, once the builder said yes to it", () => {
    // Bill R01, of 70,000.00, is read only after our reviewer linked R02 to line 1. It is close to line 2, a part payment.
    const rows: Paid[] = [["24", "70,000.00"], ["25", "50,000.00"]];
    const late = oneSupplier(rows, [{ totalMinor: 7_000_000, date: "2026-11-24" }, { totalMinor: 9_000_000, date: "2026-11-10" }]);
    const actions = [setAside(late, 1, "R01"), linkByHand(late, 2, "L01", "R02"), putBack(late, 3, "R01"), answer(late, 4, "Q-L02-confirm_paper-R01", "yes_part")];
    expect(run(late, actions).payments.map((p) => p.receiptIds)).toEqual([["R02"], ["R01"]]);
    const result = run(late, [...actions, unlinkFrom(late, 5, "L01", "R02")]);
    expect(result.payments.map((p) => [p.receiptIds, p.linkedBy])).toEqual([[[], undefined], [["R01"], "builder"]]);
    // With its bill unlinked from line 2 again, the desk is free to link it where it fits.
    expect(run(late, [...actions, unlinkFrom(late, 5, "L01", "R02"), unlinkFrom(late, 6, "L02", "R01")]).payments.map((p) => [p.receiptIds, p.linkedBy])).toEqual([[["R01"], "desk"], [[], undefined]]);
  });

  it("the bill the builder chose stays, once the other one is set aside", () => {
    // Both bills fit line 1. The one the builder chooses fits line 2 as well, so the desk could not link it by itself.
    const choice = oneSupplier([["24", "40,000.00"], ["26", "40,000.00"]], [{ totalMinor: 4_000_000, date: "2026-11-25" }, { totalMinor: 4_000_000, date: "2026-11-22" }]);
    const chosen = answer(choice, 1, "Q-L01-which_paper", "paper:R01");
    expect(run(choice, [chosen]).payments.map((p) => p.receiptIds)).toEqual([["R01"], []]);
    const result = run(choice, [chosen, setAside(choice, 2, "R02")]);
    expect(result.payments.map((p) => [p.receiptIds, p.linkedBy])).toEqual([[["R01"], "builder"], [[], undefined]]);
  });

  it("a bill that fits a payment which has another one says so, and asks nobody", () => {
    // R02 fits line 1 to the last unit, and is read after the builder said yes to R01.
    const better = oneSupplier([["24", "40,000.00"]], [{ totalMinor: 10_000_000, date: "2026-11-23" }, { totalMinor: 4_000_000, date: "2026-11-24" }]);
    const result = run(better, [setAside(better, 1, "R02"), answer(better, 2, "Q-L01-confirm_paper-R01", "yes_part"), putBack(better, 3, "R02")]);
    expect(paymentOf(result, "L01").receiptIds).toEqual(["R01"]);
    expect(result.unusedReceipts).toEqual([{ receiptId: "R02", why: "It fits line 1, but that payment already has another paper." }]);
  });

  it("our reviewer's later link to another bill outranks the builder's yes, also when that bill is put back", () => {
    const two = oneSupplier([["24", "40,000.00"]], [{ totalMinor: 10_000_000, date: "2026-11-23" }, { totalMinor: 9_000_000, date: "2026-11-10" }]);
    const actions = [answer(two, 1, "Q-L01-confirm_paper-R01", "yes_part"), setAside(two, 2, "R01"), linkByHand(two, 3, "L01", "R02"), putBack(two, 4, "R01")];
    expect(run(two, actions).payments.map((p) => [p.receiptIds, p.linkedBy])).toEqual([[["R02"], "reviewer"]]);
  });

  it("the reason the builder gave comes back with a bill that was unlinked by mistake", () => {
    const again = [part, unlinkFrom(week, 2, "L01", "R01"), linkByHand(week, 3, "L01", "R01")];
    expect(paymentOf(run(week, again.slice(0, 2)), "L01").notices.join(" ")).not.toContain("The builder said");
    expect(paymentOf(run(week, again), "L01").notices.join(" ")).toContain("The builder said: A part payment: more to pay.");
  });

  it("the link is refused, and names the payment, when it would take the paper from it", () => {
    const sample = loadSampleWeek();
    // Lines 4 and 14 use up bill 114. Line 8 would need 3,450.00 more.
    const cash = answer(sample, 1, "Q-L04-cash_for_bill-R10", "yes");
    const result = runDesk(sample, [cash, linkByHand(sample, 2, "L08", "R10")]);
    expect(result.rejectedActions).toEqual([{ seq: 2, why: "That paper already backs line 4 and line 14, and its total does not cover this payment as well. Unlink it there first." }]);
    expect(result.payments).toEqual(runDesk(sample, [cash]).payments);
    // The same when the desk had linked it by itself: line 15 and its bill of 19,800.00.
    const own = runDesk(sample, [linkByHand(sample, 1, "L16", "R11")]);
    expect(own.rejectedActions).toEqual([{ seq: 1, why: "That paper already backs line 15, and its total does not cover this payment as well. Unlink it there first." }]);
    expect(paymentOf(own, "L15").receiptIds).toEqual(["R11"]);
    // Unlinked there, it can be linked here.
    const moved = run(sample, [unlinkFrom(sample, 1, "L15", "R11"), linkByHand(sample, 2, "L16", "R11")]);
    expect([paymentOf(moved, "L15").receiptIds, paymentOf(moved, "L16").receiptIds]).toEqual([[], ["R11"]]);
  });
});

describe("Looked at", () => {
  const week = loadSampleWeek();

  it("ends when a field is reopened, and does not come back with the same answer", () => {
    // Line 19: one answer fills all three fields, so reopening one empties all three.
    const told = answer(week, 1, "Q-L19-owner_transfer", "for_myself");
    const looked = [told, accept(week, 2, run(week, [told]), "L19")];
    expect(paymentOf(run(week, looked), "L19").lookedAt).toBe(true);
    for (const again of [reopen(week, 3, "L19", "for"), askBuilder(week, 3, "L19", "for")]) {
      const opened = run(week, [...looked, again], again.type);
      expect([paymentOf(opened, "L19").lookedAt, opened.counts.lookedAt], again.type).toEqual([false, 0]);
      const same = run(week, [...looked, again, answer(week, 4, "Q-L19-owner_transfer", "for_myself")], again.type);
      expect([paymentOf(same, "L19").status, paymentOf(same, "L19").lookedAt], again.type).toEqual(["CHECKED", false]);
      const anew = [...looked, again, answer(week, 4, "Q-L19-owner_transfer", "for_myself")];
      expect(paymentOf(run(week, [...anew, accept(week, 5, run(week, anew), "L19")]), "L19").lookedAt, again.type).toBe(true);
    }
  });

  it("is never said of a payment with nothing filled", () => {
    const result = run(week, [{ ...byReviewer(week, 1), type: "accept", lineId: "L19", seen: {} }]);
    expect(FIELDS.map((field) => textOf(paymentOf(result, "L19"), field))).toEqual(["a question", "a question", "a question"]);
    expect(paymentOf(result, "L19").lookedAt).toBe(false);
  });
});

describe("a refund of an older purchase", () => {
  const week = loadSampleWeek();
  // Line 17: the credit note (R13), which names the purchase on line 5, is set aside. The builder says "older".
  const older = [
    setAside(week, 1, "R13"),
    answer(week, 2, "Q-L17-refund_for", "older"),
    answer(week, 3, "Q-L17-which_site", "site:house-1"),
    answer(week, 4, "Q-L17-which_category", "code:5020"),
  ];

  it.each(["site", "category"] as const)("can be taken back: reopening its %s asks again which purchase it was", (field) => {
    expect(paymentOf(run(week, older), "L17").status).toBe("CHECKED");
    const result = run(week, [...older, reopen(week, 5, "L17", field)]);
    expect([questionFor(result, "L17", "site")?.id, questionFor(result, "L17", "category")?.id]).toEqual(["Q-L17-refund_for", "Q-L17-refund_for"]);
  });

  it("follows its purchase again once the credit note is back", () => {
    const result = run(week, [...older, putBack(week, 5, "R13"), reopen(week, 6, "L17", "site")]);
    expect(paymentOf(result, "L17")).toEqual(paymentOf(runDesk(week, []), "L17"));
  });
});

describe("house names the desk read, beside an answer that names none", () => {
  const week = loadSampleWeek();

  it("show the paper they come from", () => {
    // Line 18: the builder says "More than one site". The labour sheet (R14) names House 2 and Plot 14.
    const answered = [askBuilder(week, 1, "L18", "site"), answer(week, 2, "Q-L18-which_site", "shared")];
    const written = [correct(week, 1, "L18", "site", { kind: "shared", siteIds: [] })];
    for (const actions of [answered, written]) {
      const result = run(week, actions);
      const site = paymentOf(result, "L18").site;
      expect(site.state === "supported" && site.text).toBe("Shared between sites: House 2 and House 3");
      expect(site.state === "supported" && site.evidence.filter((e) => e.kind === "receipt").map((e) => e.kind === "receipt" && e.receiptId)).toEqual(["R14", "R14"]);
      const row = buildWorkbook(week, result).sheets[0].rows.find((r) => r[2] === paymentOf(result, "L18").line.words)!;
      expect(String(row[PAYMENT_HEADER.indexOf("Evidence")])).toContain("Plot 14");
    }
  });
});
