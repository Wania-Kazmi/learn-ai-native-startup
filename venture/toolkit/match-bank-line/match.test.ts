// One test per case in SPEC.md, with the same name. Written before match.ts.
// The code that matches bank lines must pass these as they are: never change a test
// to make it pass. If a test looks wrong, stop and tell me why.
import { describe, expect, it } from "vitest";
import { matchBankLine } from "./match.ts";
import type { BankLine, MatchContext, RecordedTransaction } from "./types.ts";

// The business keeps its books in PKR, and 1 USD is 280.00 PKR.
const HOME: MatchContext = { homeCurrency: "PKR", rates: { USD: "280.00" } };
const NO_RATES: MatchContext = { homeCurrency: "PKR" };

// Amounts in the smallest unit: 8_500_000 is PKR 85,000.00. Minus is money out.
function line(fields: Partial<BankLine> = {}): BankLine {
  return { id: "B1", date: "2026-03-10", amountMinor: -8_500_000, currency: "PKR", ...fields };
}
function tx(id: string, fields: Partial<RecordedTransaction> = {}): RecordedTransaction {
  return { id, date: "2026-03-10", amountMinor: -8_500_000, currency: "PKR", alreadyMatched: false, ...fields };
}

describe("one transaction, the basic rules", () => {
  it("C1 One exact fit", () => {
    const result = matchBankLine(line({ reference: "INV-104" }), [tx("T1", { reference: "INV-104" })], HOME);
    expect(result).toEqual({ result: "matched", transactionIds: ["T1"] });
  });

  it("C2 Three days apart", () => {
    expect(matchBankLine(line(), [tx("T1", { date: "2026-03-07" })], HOME)).toEqual({
      result: "matched",
      transactionIds: ["T1"],
    });
  });

  it("C3 Four days apart", () => {
    expect(matchBankLine(line(), [tx("T1", { date: "2026-03-14" })], HOME)).toEqual({ result: "no_match" });
  });

  it("C4 Only the bank shows a reference", () => {
    expect(matchBankLine(line({ reference: "INV-104" }), [tx("T1")], HOME)).toEqual({
      result: "matched",
      transactionIds: ["T1"],
    });
  });

  it("C5 Off by one paisa", () => {
    expect(matchBankLine(line(), [tx("T1", { amountMinor: -8_499_999 })], HOME)).toEqual({ result: "no_match" });
  });

  it("C6 Nothing recorded", () => {
    expect(matchBankLine(line(), [], HOME)).toEqual({ result: "no_match" });
  });
});

describe("references (my decisions 1 and 2)", () => {
  it("C7 Two fit, the reference decides", () => {
    const result = matchBankLine(
      line({ amountMinor: -25_000, reference: "INV-104" }),
      [
        tx("T1", { amountMinor: -25_000, date: "2026-03-09", reference: "INV-103" }),
        tx("T2", { amountMinor: -25_000, date: "2026-03-11", reference: "INV-104" }),
      ],
      HOME,
    );
    expect(result).toEqual({ result: "matched", transactionIds: ["T2"] });
  });

  it("C8 Two fit, nothing decides", () => {
    const result = matchBankLine(
      line({ amountMinor: -25_000 }),
      [
        tx("T1", { amountMinor: -25_000, date: "2026-03-09" }),
        tx("T2", { amountMinor: -25_000, date: "2026-03-11" }),
      ],
      HOME,
    );
    expect(result).toEqual({ result: "needs_review", reason: "two_or_more_fit", candidates: [["T1"], ["T2"]] });
  });

  it("C9 One fits, references differ", () => {
    const result = matchBankLine(line({ reference: "INV-104" }), [tx("T1", { reference: "INV-105" })], HOME);
    expect(result).toEqual({ result: "needs_review", reason: "reference_differs", candidates: [["T1"]] });
  });

  it("C10 Same reference, written differently", () => {
    const result = matchBankLine(line({ reference: "inv 104" }), [tx("T1", { reference: "INV-104" })], HOME);
    expect(result).toEqual({ result: "matched", transactionIds: ["T1"] });
  });
});

describe("direction and transactions already used", () => {
  it("C11 A refund comes in", () => {
    const result = matchBankLine(
      line({ amountMinor: 1_200_000 }),
      [tx("T1", { amountMinor: -1_200_000 }), tx("T2", { amountMinor: 1_200_000 })],
      HOME,
    );
    expect(result).toEqual({ result: "matched", transactionIds: ["T2"] });
  });

  it("C12 The refund isn't recorded", () => {
    const result = matchBankLine(line({ amountMinor: 1_200_000 }), [tx("T1", { amountMinor: -1_200_000 })], HOME);
    expect(result).toEqual({ result: "no_match" });
  });

  it("C13 Already matched", () => {
    expect(matchBankLine(line(), [tx("T1", { alreadyMatched: true })], HOME)).toEqual({ result: "no_match" });
  });
});

describe("split payments (my decision 3)", () => {
  it("C14 One payment, two instalments", () => {
    const result = matchBankLine(
      line({ amountMinor: 50_000_000 }),
      [
        tx("T1", { amountMinor: 30_000_000 }),
        tx("T2", { amountMinor: 20_000_000 }),
        tx("T3", { amountMinor: 15_000_000 }),
      ],
      HOME,
    );
    expect(result).toEqual({ result: "matched", transactionIds: ["T1", "T2"] });
  });

  it("C15 One payment, three instalments", () => {
    const result = matchBankLine(
      line({ amountMinor: 60_000_000 }),
      [
        tx("T1", { amountMinor: 30_000_000 }),
        tx("T2", { amountMinor: 20_000_000 }),
        tx("T3", { amountMinor: 10_000_000 }),
      ],
      HOME,
    );
    expect(result).toEqual({ result: "matched", transactionIds: ["T1", "T2", "T3"] });
  });

  it("C16 Two groups fit", () => {
    const result = matchBankLine(
      line({ amountMinor: 50_000_000 }),
      [
        tx("T1", { amountMinor: 30_000_000 }),
        tx("T2", { amountMinor: 20_000_000 }),
        tx("T3", { amountMinor: 25_000_000 }),
        tx("T4", { amountMinor: 25_000_000 }),
      ],
      HOME,
    );
    expect(result).toEqual({
      result: "needs_review",
      reason: "two_or_more_groups_fit",
      candidates: [
        ["T1", "T2"],
        ["T3", "T4"],
      ],
    });
  });

  it("C17 Four would be needed", () => {
    const four = ["T1", "T2", "T3", "T4"].map((id) => tx(id, { amountMinor: 10_000_000 }));
    expect(matchBankLine(line({ amountMinor: 40_000_000 }), four, HOME)).toEqual({ result: "no_match" });
  });

  it("C18 Too many to search", () => {
    const many = Array.from({ length: 51 }, (_, i) => tx(`T${i + 1}`, { amountMinor: -10_000 }));
    expect(matchBankLine(line({ amountMinor: -30_000 }), many, HOME)).toEqual({
      result: "needs_review",
      reason: "too_many_to_search",
      candidates: [],
    });
  });
});

describe("another currency (my decision 4)", () => {
  // USD 100.00 out is PKR 28,000.00 out at 280.00, and 1 percent of that is PKR 280.00.
  const dollars = line({ amountMinor: -10_000, currency: "USD" });

  it("C19 Dollars, inside the fee margin", () => {
    expect(matchBankLine(dollars, [tx("T1", { amountMinor: -2_815_000 })], HOME)).toEqual({
      result: "matched",
      transactionIds: ["T1"],
    });
  });

  it("C20 Dollars, exactly 1 percent off", () => {
    expect(matchBankLine(dollars, [tx("T1", { amountMinor: -2_828_000 })], HOME)).toEqual({
      result: "matched",
      transactionIds: ["T1"],
    });
  });

  it("C21 Dollars, one paisa past 1 percent", () => {
    expect(matchBankLine(dollars, [tx("T1", { amountMinor: -2_828_001 })], HOME)).toEqual({ result: "no_match" });
  });

  it("C22 Dollars on both sides, no rate", () => {
    const result = matchBankLine(dollars, [tx("T1", { amountMinor: -10_000, currency: "USD" })], NO_RATES);
    expect(result).toEqual({ result: "matched", transactionIds: ["T1"] });
  });

  it("C23 Dollars with no rate", () => {
    expect(matchBankLine(dollars, [tx("T1", { amountMinor: -2_800_000 })], NO_RATES)).toEqual({
      result: "needs_review",
      reason: "no_exchange_rate",
      candidates: [],
    });
  });
});

describe("bad input and a very long list", () => {
  it("C24 An amount with a fraction", () => {
    expect(() => matchBankLine(line({ amountMinor: -8_500_000.5 }), [tx("T1")], HOME)).toThrow(/amountMinor/);
  });

  it("C25 A date that doesn't exist", () => {
    expect(() => matchBankLine(line({ date: "2026-02-30" }), [tx("T1")], HOME)).toThrow(/\bdate\b/);
  });

  it("C26 Two transactions share an id", () => {
    expect(() => matchBankLine(line(), [tx("T1"), tx("T1")], HOME)).toThrow(/\bid\b/);
  });

  it("C27 A very long list", () => {
    const june = Array.from({ length: 10_000 }, (_, i) => tx(`T${i + 1}`, { date: "2026-06-15" }));
    const start = performance.now();
    const result = matchBankLine(line(), june, HOME);
    expect(performance.now() - start).toBeLessThan(1000);
    expect(result).toEqual({ result: "no_match" });
  });
});
