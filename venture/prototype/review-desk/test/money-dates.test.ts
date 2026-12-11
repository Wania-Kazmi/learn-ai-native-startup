// Money is kept as a whole number of the smallest unit (85,000.00 is 8_500_000),
// so adding and comparing amounts is always exact. Dates are plain calendar days.
import { describe, expect, it } from "vitest";
import { daysApart, parseDay, weekdayName } from "../src/core/dates.ts";
import { formatMoney, parseMoney, toDecimal } from "../src/core/money.ts";

describe("parseMoney", () => {
  it("reads amounts the way a bank export writes them", () => {
    expect(parseMoney("85,000.00")).toBe(8_500_000);
    expect(parseMoney("142,500.00")).toBe(14_250_000);
    expect(parseMoney("1,850.5")).toBe(185_050);
    expect(parseMoney("3450")).toBe(345_000);
    expect(parseMoney(" 0.07 ")).toBe(7);
    expect(parseMoney("-20,000.00")).toBe(-2_000_000);
  });

  it("reads amounts grouped the South Asian way, in lakhs and crores", () => {
    expect(parseMoney("1,85,000.00")).toBe(18_500_000);
    expect(parseMoney("12,34,567.50")).toBe(123_456_750);
    expect(parseMoney("2,50,000")).toBe(25_000_000);
  });

  it("refuses anything it would have to guess at", () => {
    for (const bad of ["", "abc", "85.000,00", "1,8,5000.00", "12.345", "1e5", "85,00.00", "1,850,00.00", "--5", "5-", "USD 500"]) {
      expect(() => parseMoney(bad), bad).toThrow(/isn't an amount/);
    }
  });

  it("refuses an amount too large to hold exactly", () => {
    expect(() => parseMoney("99,999,999,999,999,999.00")).toThrow(/too large/);
  });
});

describe("formatMoney and toDecimal", () => {
  it("writes an amount back with commas and two decimals", () => {
    expect(formatMoney(8_500_000)).toBe("85,000.00");
    expect(formatMoney(185_050)).toBe("1,850.50");
    expect(formatMoney(7)).toBe("0.07");
    expect(formatMoney(0)).toBe("0.00");
    expect(formatMoney(-2_000_000)).toBe("-20,000.00");
    expect(formatMoney(100_000_000_000)).toBe("1,000,000,000.00");
  });

  it("gives the spreadsheet a plain number", () => {
    expect(toDecimal(8_500_000)).toBe(85000);
    expect(toDecimal(185_050)).toBe(1850.5);
    expect(toDecimal(7)).toBe(0.07);
  });

  it("refuses a number that is not a whole amount", () => {
    expect(() => formatMoney(1.5)).toThrow(/whole number/);
    expect(() => toDecimal(Number.NaN)).toThrow(/whole number/);
  });
});

describe("dates", () => {
  it("reads a day written year first, or day first with slashes or dashes", () => {
    expect(parseDay("2026-11-23")).toBe("2026-11-23");
    expect(parseDay("23/11/2026")).toBe("2026-11-23");
    expect(parseDay("23-11-2026")).toBe("2026-11-23");
    expect(parseDay("3/1/2026")).toBe("2026-01-03");
    expect(parseDay("23-Nov-2026")).toBe("2026-11-23");
    expect(parseDay("23 nov 2026")).toBe("2026-11-23");
  });

  it("refuses a day that doesn't exist or that it can't read", () => {
    for (const bad of ["2026-02-30", "31/04/2026", "2026-13-01", "11/23/2026", "yesterday", "", "2026-11-23T10:00:00Z"]) {
      expect(() => parseDay(bad), bad).toThrow(/isn't a date/);
    }
  });

  it("counts days between two dates, whichever comes first", () => {
    expect(daysApart("2026-11-23", "2026-11-26")).toBe(3);
    expect(daysApart("2026-11-26", "2026-11-23")).toBe(3);
    expect(daysApart("2026-11-30", "2026-12-01")).toBe(1);
    expect(daysApart("2026-11-23", "2026-11-23")).toBe(0);
    expect(daysApart("2024-02-28", "2024-03-01")).toBe(2);
  });

  it("names the weekday", () => {
    expect(weekdayName("2026-11-23")).toBe("Monday");
    expect(weekdayName("2026-11-29")).toBe("Sunday");
  });
});
