// Tests added after the review of match.ts (9 December 2026), one per case from C28 on
// in SPEC.md. They are in their own file, so match.test.ts stays exactly as it was
// written before the code. C28 to C30 failed on the first match.ts, C34 on the second and
// C36 on the third: see REVIEW.md. C37 and C38 passed at once: they pin limits no test covered.
//
// 11 December 2026: the last block adds tests for behaviour that SPEC.md states today but no
// test pinned. They come from the review of steps 0 to 6 (venture/docs/review-steps-00-06.md) and
// from the hand-checked list in REVIEW.md. They aren't cases in SPEC.md, so they have no case
// number, and match.ts wasn't changed for them. They pin the spec as drafted, defaults included:
// several pin defaults I haven't confirmed yet (step 3's NOTES.md and the decision log), and
// four sit on SPEC.md's open questions (two on 1: the 1 percent margin; one on 2: calendar or
// working days; one on 3: whether a split payment's references count). Their comments name the
// question, so I know which tests change with each answer. One pins my co-founder's reading of "Order" in SPEC.md
// (question 12 in REVIEW.md). Two behaviours on the hand-checked list wait for my decision, so
// they have no test yet: rupees at the bank against dollars in the books (C35, in step 3's
// NOTES.md), and a group in rupees within 1 percent of a bank line in dollars (question 6 in
// REVIEW.md).
import { describe, expect, it } from "vitest";
import { matchBankLine } from "./match.ts";
import type { BankLine, MatchContext, RecordedTransaction } from "./types.ts";

const HOME: MatchContext = { homeCurrency: "PKR", rates: { USD: "280.00" } };

function line(fields: Partial<BankLine> = {}): BankLine {
  return { id: "B1", date: "2026-03-10", amountMinor: -8_500_000, currency: "PKR", ...fields };
}
function tx(id: string, fields: Partial<RecordedTransaction> = {}): RecordedTransaction {
  return { id, date: "2026-03-10", amountMinor: -8_500_000, currency: "PKR", alreadyMatched: false, ...fields };
}

describe("found in the review: references in any alphabet (rule 5)", () => {
  it("C28 References in other digits differ", () => {
    // ۱۰۴ and ۱۰۵ are 104 and 105 written in Arabic-script digits.
    const result = matchBankLine(line({ reference: "۱۰۴" }), [tx("T1", { reference: "۱۰۵" })], HOME);
    expect(result).toEqual({ result: "needs_review", reason: "reference_differs", candidates: [["T1"]] });
  });

  it("C29 References in other letters differ", () => {
    const result = matchBankLine(line({ reference: "ПЛ-104" }), [tx("T1", { reference: "ЗК-104" })], HOME);
    expect(result).toEqual({ result: "needs_review", reason: "reference_differs", candidates: [["T1"]] });
  });

  it("C34 References that differ only in a vowel sign differ", () => {
    // बिल and बाल are two different Hindi words. Their vowel signs are marks written on a
    // letter, not letters, so removing marks would turn both into बल.
    const result = matchBankLine(line({ reference: "बिल-104" }), [tx("T1", { reference: "बाल-104" })], HOME);
    expect(result).toEqual({ result: "needs_review", reason: "reference_differs", candidates: [["T1"]] });
  });
});

describe("found in the review: amounts JavaScript can't hold exactly (rule 10)", () => {
  it("C30 An amount too big to hold exactly", () => {
    // 9,007,199,254,740,993 can't be held exactly: JavaScript stores it as ...992.
    expect(() =>
      matchBankLine(line({ amountMinor: 9_007_199_254_740_993 }), [tx("T1", { amountMinor: 9_007_199_254_740_992 })], HOME),
    ).toThrow(/amountMinor/);
  });
});

describe("rules the first tests didn't reach", () => {
  it("C31 Three days apart across a month end", () => {
    // 2026 isn't a leap year: 27 February to 2 March is 3 days.
    const result = matchBankLine(line({ date: "2026-03-02" }), [tx("T1", { date: "2026-02-27" })], HOME);
    expect(result).toEqual({ result: "matched", transactionIds: ["T1"] });
  });

  it("C32 A group never reuses an already-matched transaction", () => {
    const result = matchBankLine(
      line({ amountMinor: 50_000_000 }),
      [tx("T1", { amountMinor: 30_000_000, alreadyMatched: true }), tx("T2", { amountMinor: 20_000_000 })],
      HOME,
    );
    expect(result).toEqual({ result: "no_match" });
  });

  it("C33 A group never mixes money in and out", () => {
    const result = matchBankLine(
      line({ amountMinor: 50_000_000 }),
      [tx("T1", { amountMinor: 70_000_000 }), tx("T2", { amountMinor: -20_000_000 })],
      HOME,
    );
    expect(result).toEqual({ result: "no_match" });
  });
});

describe("found in a second review: a group total too big to hold exactly (rules 4 and 8)", () => {
  it("C36 A group total too big to hold exactly", () => {
    // Each amount can be held exactly, but together they make 9,007,199,254,740,993, which an
    // ordinary JavaScript number stores as ...992. Counted exactly, the total is just over 1 percent off.
    const result = matchBankLine(
      line({ amountMinor: 8_917_127_262_193_583 }),
      [
        tx("T1", { amountMinor: 4_503_599_627_370_496, currency: "USD" }),
        tx("T2", { amountMinor: 4_503_599_627_370_497, currency: "USD" }),
      ],
      { homeCurrency: "PKR", rates: { USD: "1" } },
    );
    expect(result).toEqual({ result: "no_match" });
  });
});

describe("found in a second review: limits no test pinned (rules 2 and 8)", () => {
  it("C37 Four days before", () => {
    // Every other test has the transaction at most 3 days before the bank line. Without this
    // test, dropping Math.abs from the date check in match.ts would still pass every test.
    const result = matchBankLine(line(), [tx("T1", { date: "2026-03-06" })], HOME);
    expect(result).toEqual({ result: "no_match" });
  });

  it("C38 Exactly 50 to search", () => {
    // Rule 8 skips the group search only when MORE than 50 transactions are left to search.
    const fifty = [
      tx("T1", { amountMinor: -30_000_000 }),
      tx("T2", { amountMinor: -20_000_000 }),
      ...Array.from({ length: 48 }, (_, i) => tx(`T${i + 3}`, { amountMinor: -100 })),
    ];
    const result = matchBankLine(line({ amountMinor: -50_000_000 }), fifty, HOME);
    expect(result).toEqual({ result: "matched", transactionIds: ["T1", "T2"] });
  });
});

describe("found in the review of 11 December 2026: stated in SPEC.md today, defaults included (for me to confirm)", () => {
  // USD 100.00 out is PKR 28,000.00 out at 280.00, and 1 percent of that is PKR 280.00.
  const dollars = line({ amountMinor: -10_000, currency: "USD" });

  // Rule 2: at most 3 calendar days before or after. C2 pins 3 days before; this pins 3 days after.
  it("Three days after the bank line matches", () => {
    expect(matchBankLine(line(), [tx("T1", { date: "2026-03-13" })], HOME)).toEqual({
      result: "matched",
      transactionIds: ["T1"],
    });
  });

  // Rule 4 at "280.25": USD 100.00 is PKR 28,025.00, and 1 percent is PKR 280.25. Read as 280, both results flip.
  // It uses the 1 percent margin, SPEC.md open question 1: a different margin changes it.
  it("A rate with decimals counts in full", () => {
    const context: MatchContext = { homeCurrency: "PKR", rates: { USD: "280.25" } };
    expect(matchBankLine(dollars, [tx("T1", { amountMinor: -2_830_525 })], context)).toEqual({
      result: "matched",
      transactionIds: ["T1"],
    });
    expect(matchBankLine(dollars, [tx("T1", { amountMinor: -2_772_000 })], context)).toEqual({ result: "no_match" });
  });

  // Rule 4: a gap of at most 1 percent fits, above or below. C20 and C21 pin above; this pins below.
  // The 1 percent is SPEC.md open question 1 (a default I still have to confirm).
  it("Dollars, exactly 1 percent below, match; one paisa further doesn't", () => {
    expect(matchBankLine(dollars, [tx("T1", { amountMinor: -2_772_000 })], HOME)).toEqual({
      result: "matched",
      transactionIds: ["T1"],
    });
    expect(matchBankLine(dollars, [tx("T1", { amountMinor: -2_771_999 })], HOME)).toEqual({ result: "no_match" });
  });

  // Rule 4: the same foreign currency on both sides must be exactly equal, though 100.50 is inside 1 percent.
  it("Dollars on both sides must be exactly equal, even with a rate given", () => {
    const result = matchBankLine(dollars, [tx("T1", { amountMinor: -10_050, currency: "USD" })], HOME);
    expect(result).toEqual({ result: "no_match" });
  });

  // Rule 4: two different foreign currencies never fit, even when both convert to nearly the same PKR amount.
  it("Two different foreign currencies never fit", () => {
    // EUR 93.33 at 300.00 is PKR 27,999.00, only PKR 1.00 away from USD 100.00 at 280.00.
    const bothRates: MatchContext = { homeCurrency: "PKR", rates: { USD: "280.00", EUR: "300.00" } };
    const result = matchBankLine(dollars, [tx("T1", { amountMinor: -9_333, currency: "EUR" })], bothRates);
    expect(result).toEqual({ result: "no_match" });
    // Added 31 December 2026: EUR 28,000.00 has the digits of USD 100.00 in rupees, so code that took
    // the books' side for rupees would match it. The case above can't show that mistake.
    expect(matchBankLine(dollars, [tx("T1", { amountMinor: -2_800_000, currency: "EUR" })], bothRates)).toEqual({ result: "no_match" });
  });

  // Rule 5: a reference counts only when both sides have one. C4 tests the bank side; this tests the books side.
  it("A reference only in the books doesn't stop a match", () => {
    expect(matchBankLine(line(), [tx("T1", { reference: "INV-104" })], HOME)).toEqual({
      result: "matched",
      transactionIds: ["T1"],
    });
  });

  // Rule 7: a reference decides only when exactly one fit agrees, so two agreeing fits go to a person.
  it("Two fits whose references both agree go to a person", () => {
    const result = matchBankLine(
      line({ reference: "INV-104" }),
      [tx("T1", { reference: "INV-104" }), tx("T2", { reference: "INV-104" })],
      HOME,
    );
    expect(result).toEqual({ result: "needs_review", reason: "two_or_more_fit", candidates: [["T1"], ["T2"]] });
  });

  // Rule 5's reading, which I haven't confirmed yet: a reference counts only when both sides have one. So a
  // bank line without a reference never prefers the one payment that has none either: a person chooses.
  it("A bank line with no reference doesn't pick the one payment that has none either", () => {
    const result = matchBankLine(
      line({ amountMinor: -25_000 }),
      [tx("T1", { amountMinor: -25_000 }), tx("T2", { amountMinor: -25_000, reference: "INV-104" })],
      HOME,
    );
    expect(result).toEqual({ result: "needs_review", reason: "two_or_more_fit", candidates: [["T1"], ["T2"]] });
  });

  // Rule 8: groups are searched only when no single transaction fits, so T3 alone wins over the group T1 and T2.
  it("A single fit wins over a group that also fits", () => {
    const result = matchBankLine(
      line({ amountMinor: 50_000_000 }),
      [
        tx("T1", { amountMinor: 30_000_000 }),
        tx("T2", { amountMinor: 20_000_000 }),
        tx("T3", { amountMinor: 50_000_000 }),
      ],
      HOME,
    );
    expect(result).toEqual({ result: "matched", transactionIds: ["T3"] });
  });

  // Rules 7 and 8: the limit of 50 is only for the group search, which runs only when no single transaction fits.
  it("A single fit is matched even with more than 50 in the window", () => {
    const many = [tx("T1"), ...Array.from({ length: 50 }, (_, i) => tx(`T${i + 2}`, { amountMinor: -10_000 }))];
    expect(matchBankLine(line(), many, HOME)).toEqual({ result: "matched", transactionIds: ["T1"] });
  });

  // Rule 8: each member of a group must pass rule 2, so T2, 4 days after the bank line, can't complete the group.
  // SPEC.md open question 2: T2 is on Saturday 14 March, three working days after Tuesday 10 March,
  // so if I choose working days, this test changes.
  it("A group never uses a transaction more than 3 days away", () => {
    const result = matchBankLine(
      line({ amountMinor: 50_000_000 }),
      [tx("T1", { amountMinor: 30_000_000 }), tx("T2", { amountMinor: 20_000_000, date: "2026-03-14" })],
      HOME,
    );
    expect(result).toEqual({ result: "no_match" });
  });

  // Rule 8: a group is all in one currency, so USD 50.00 plus PKR 14,000.00 (worth USD 50.00) never fits.
  it("A group never mixes two currencies", () => {
    const result = matchBankLine(
      dollars,
      [tx("T1", { amountMinor: -5_000, currency: "USD" }), tx("T2", { amountMinor: -1_400_000 })],
      HOME,
    );
    expect(result).toEqual({ result: "no_match" });
    // Added 31 December 2026: PKR 900.00 and USD 100.00 have digits that add up to the line's PKR 1,000.00.
    // Without the one-currency check they match, which the case above can't show.
    const digitsAddUp = [tx("T1", { amountMinor: -90_000 }), tx("T2", { amountMinor: -10_000, currency: "USD" })];
    expect(matchBankLine(line({ amountMinor: -100_000 }), digitsAddUp, HOME)).toEqual({ result: "no_match" });
  });

  // Rule 8: references don't count for groups, so differing references don't send a group to a person.
  // A default I still have to confirm: SPEC.md open question 3 asks whether a split payment's
  // references should count. If I say yes, this test changes.
  it("A group matches even when its references differ from the bank line's", () => {
    const result = matchBankLine(
      line({ amountMinor: 50_000_000, reference: "INV-110" }),
      [
        tx("T1", { amountMinor: 30_000_000, reference: "INV-111" }),
        tx("T2", { amountMinor: 20_000_000, reference: "INV-112" }),
      ],
      HOME,
    );
    expect(result).toEqual({ result: "matched", transactionIds: ["T1", "T2"] });
  });

  // Rule 10: an amount that is zero is bad input, and the error names the bank line's field, line.amountMinor.
  it("A zero amount throws, naming the field", () => {
    expect(() => matchBankLine(line({ amountMinor: 0 }), [tx("T1")], HOME)).toThrow(/line\.amountMinor/);
  });

  // Rule 10: a currency must be three capital letters, so "usd" is bad input, named as line.currency.
  it("A currency in small letters throws, naming the field", () => {
    expect(() => matchBankLine(line({ currency: "usd" }), [tx("T1")], HOME)).toThrow(/line\.currency/);
  });

  // Rule 10: a date must be written as YYYY-MM-DD, so "10/03/2026" is bad input although the day exists.
  it("A date not written as YYYY-MM-DD throws, naming the field", () => {
    expect(() => matchBankLine(line({ date: "10/03/2026" }), [tx("T1")], HOME)).toThrow(/line\.date/);
  });

  // Rule 10: a rate must be a positive number. The dollar bank line uses this rate, so it must be checked.
  it("A rate of zero or below throws, naming the rate", () => {
    const rupees = [tx("T1", { amountMinor: -2_800_000 })];
    const zero: MatchContext = { homeCurrency: "PKR", rates: { USD: "0.00" } };
    const belowZero: MatchContext = { homeCurrency: "PKR", rates: { USD: "-280.00" } };
    expect(() => matchBankLine(dollars, rupees, zero)).toThrow(/context\.rates\.USD/);
    expect(() => matchBankLine(dollars, rupees, belowZero)).toThrow(/context\.rates\.USD/);
  });

  // Rule 10: the error names the bad field, here on the first recorded transaction: transactions[0].<field>.
  it("A bad amount, date or currency in the books throws, naming that transaction's field", () => {
    expect(() => matchBankLine(line(), [tx("T1", { amountMinor: -8_500_000.5 })], HOME)).toThrow(
      /transactions\[0\]\.amountMinor/,
    );
    expect(() => matchBankLine(line(), [tx("T1", { date: "2026-02-30" })], HOME)).toThrow(/transactions\[0\]\.date/);
    expect(() => matchBankLine(line(), [tx("T1", { currency: "$" })], HOME)).toThrow(/transactions\[0\]\.currency/);
  });

  // "Order" in SPEC.md: ids follow the order of the transactions list, so T2, listed first, comes first.
  // This is my co-founder's reading of "ordered by their first id"; it could also mean sorted by
  // the ids' values. Mine to confirm: question 12 in REVIEW.md.
  it("Ids and candidates follow the order of the list, not sorted by id", () => {
    const twoFit = matchBankLine(
      line({ amountMinor: -25_000 }),
      [
        tx("T2", { amountMinor: -25_000, date: "2026-03-11" }),
        tx("T1", { amountMinor: -25_000, date: "2026-03-09" }),
      ],
      HOME,
    );
    expect(twoFit).toEqual({ result: "needs_review", reason: "two_or_more_fit", candidates: [["T2"], ["T1"]] });
    const group = matchBankLine(
      line({ amountMinor: 50_000_000 }),
      [tx("T2", { amountMinor: 30_000_000 }), tx("T1", { amountMinor: 20_000_000 })],
      HOME,
    );
    expect(group).toEqual({ result: "matched", transactionIds: ["T2", "T1"] });
  });
});
