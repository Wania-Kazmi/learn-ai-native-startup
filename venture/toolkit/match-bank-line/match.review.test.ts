// Tests added after the review of match.ts (9 December 2026), one per case from C28 on
// in SPEC.md. They are in their own file, so match.test.ts stays exactly as it was
// written before the code. C28 to C30 failed on the first match.ts, C34 on the second and
// C36 on the third: see REVIEW.md. C37 and C38 passed at once: they pin limits no test covered.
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
