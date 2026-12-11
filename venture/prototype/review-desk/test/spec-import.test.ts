// SPEC.md section 5: importing the bank export.
//
// An independent tester wrote this file from SPEC.md and API.md alone, without
// seeing any code in src/core/. The expected lines, totals and balances were
// worked out by hand from src/sample/bank.csv. A refused file is the sample text
// with one thing changed, so each test names the one rule it breaks. A few
// tests use a small file of two to five rows instead, and say so.
// Everything here is made up.
//
// This file was written without being run, so its first run is also its first
// check. When a test fails, read the rule it names in SPEC.md before changing
// the code or the test.
import { describe, expect, it } from "vitest";
import { importBankCsv } from "../src/core/import.ts";
import type { BankExport, BankLine, ImportProblem, ImportResult } from "../src/core/types.ts";
import { SAMPLE_BANK_CSV } from "../src/sample/week.ts";

// ---------------------------------------------------------------- what the tests start from

const FILE_NAME = "bank.csv";

// Rows of the sample file that the tests below change, exactly as the file writes them.
const OPENING_ROW = 'Opening balance,"148,200.00"';
const HEADER_ROW = "Date,Description,Debit,Credit,Balance";
/** The fifth bank line. It is row 9 of the file: three heading rows and the header row come first. */
const CEMENT_ROW = '24/11/2026,SUNRISE CEMENT DEPOT,"85,000.00",,"141,300.00"';
const CEMENT_FILE_ROW = 9;
/** The last bank line, row 24 of the file. */
const RENT_ROW = '28/11/2026,OFFICE RENT DECEMBER,"30,000.00",,"232,550.00"';
const CLOSING_ROW = 'Closing balance,"232,550.00"';

// Money is a whole number of the smallest unit: 148,200.00 is 14_820_000.
const OPENING_MINOR = 14_820_000;
const CLOSING_MINOR = 23_255_000;
const OUT_MINOR = 57_065_000;
const IN_MINOR = 65_500_000;

type ExpectedLine = {
  id: string;
  date: string;
  words: string;
  direction: "out" | "in";
  amountMinor: number;
  balanceMinor: number;
};

/** The twenty bank lines of the sample, read by hand from src/sample/bank.csv. */
const EXPECTED_LINES: ExpectedLine[] = [
  { id: "L01", date: "2026-11-23", words: "DEPOSIT FROM CLIENT HOUSE 3 BOOKING", direction: "in", amountMinor: 25_000_000, balanceMinor: 39_820_000 },
  { id: "L02", date: "2026-11-23", words: "IRONLINE STEEL TRADERS INV 2231", direction: "out", amountMinor: 14_250_000, balanceMinor: 25_570_000 },
  { id: "L03", date: "2026-11-24", words: "MUNICIPAL BUILDING APPROVAL FEE PLOT 14", direction: "out", amountMinor: 940_000, balanceMinor: 24_630_000 },
  { id: "L04", date: "2026-11-24", words: "CASH WITHDRAWAL ATM", direction: "out", amountMinor: 2_000_000, balanceMinor: 22_630_000 },
  { id: "L05", date: "2026-11-24", words: "SUNRISE CEMENT DEPOT", direction: "out", amountMinor: 8_500_000, balanceMinor: 14_130_000 },
  { id: "L06", date: "2026-11-25", words: "REDCLAY BRICK KILN", direction: "out", amountMinor: 6_400_000, balanceMinor: 7_730_000 },
  { id: "L07", date: "2026-11-25", words: "RIVERBED SAND AND GRAVEL", direction: "out", amountMinor: 1_875_000, balanceMinor: 5_855_000 },
  { id: "L08", date: "2026-11-25", words: "CITY HARDWARE MART", direction: "out", amountMinor: 345_000, balanceMinor: 5_510_000 },
  { id: "L09", date: "2026-11-25", words: "MIXMASTER EQUIPMENT HIRE", direction: "out", amountMinor: 650_000, balanceMinor: 4_860_000 },
  { id: "L10", date: "2026-11-25", words: "QUICKFUEL STATION", direction: "out", amountMinor: 185_000, balanceMinor: 4_675_000 },
  { id: "L11", date: "2026-11-26", words: "ADVANCE TO TILE FIXER HOUSE 2", direction: "out", amountMinor: 1_500_000, balanceMinor: 3_175_000 },
  { id: "L12", date: "2026-11-26", words: "MOBILE BILL NOVEMBER", direction: "out", amountMinor: 210_000, balanceMinor: 2_965_000 },
  { id: "L13", date: "2026-11-27", words: "CLIENT PAYMENT HOUSE 1 FINAL INSTALMENT", direction: "in", amountMinor: 40_000_000, balanceMinor: 42_965_000 },
  { id: "L14", date: "2026-11-27", words: "BRIGHTWIRE ELECTRICAL SERVICES", direction: "out", amountMinor: 2_730_000, balanceMinor: 40_235_000 },
  { id: "L15", date: "2026-11-27", words: "CLEARFLOW PLUMBING WORKS", direction: "out", amountMinor: 1_980_000, balanceMinor: 38_255_000 },
  { id: "L16", date: "2026-11-27", words: "SKYFRAME SCAFFOLD RENTAL NOV", direction: "out", amountMinor: 1_200_000, balanceMinor: 37_055_000 },
  { id: "L17", date: "2026-11-27", words: "SUNRISE CEMENT DEPOT REFUND", direction: "in", amountMinor: 500_000, balanceMinor: 37_555_000 },
  { id: "L18", date: "2026-11-28", words: "TRANSFER CREW CONTRACTOR WEEK 48", direction: "out", amountMinor: 3_800_000, balanceMinor: 33_755_000 },
  { id: "L19", date: "2026-11-28", words: "TRANSFER TO OWNER PERSONAL ACCOUNT", direction: "out", amountMinor: 7_500_000, balanceMinor: 26_255_000 },
  { id: "L20", date: "2026-11-28", words: "OFFICE RENT DECEMBER", direction: "out", amountMinor: 3_000_000, balanceMinor: 23_255_000 },
];

// ---------------------------------------------------------------- helpers for these tests only

/** The rows of a file, without the empty text after the last line break. */
function rowsOf(text: string): string[] {
  const rows = text.split(/\r?\n/);
  while (rows.length > 0 && rows[rows.length - 1] === "") rows.pop();
  return rows;
}

/** A file made of these rows, each ended by a line break. */
function fileOf(rows: string[]): string {
  return `${rows.join("\n")}\n`;
}

/** The place of one row in a file, counted from 1, which is how an import problem counts rows. */
function fileRowOf(text: string, row: string): number {
  const rows = rowsOf(text);
  const first = rows.indexOf(row);
  if (first === -1 || rows.lastIndexOf(row) !== first) {
    throw new Error(`The file should hold this row exactly once: ${row}`);
  }
  return first + 1;
}

/** A copy of the file with one row replaced. */
function withRowSwapped(text: string, from: string, to: string): string {
  const at = fileRowOf(text, from) - 1;
  const rows = rowsOf(text);
  rows[at] = to;
  return fileOf(rows);
}

/** A copy of the file with one row taken out. */
function withRowRemoved(text: string, row: string): string {
  const at = fileRowOf(text, row) - 1;
  const rows = rowsOf(text);
  rows.splice(at, 1);
  return fileOf(rows);
}

/**
 * A copy of the sample where the days 23 to 29 become 03 to 09. Every date then
 * has a first number of 12 or below and a second number of 11, so no row proves
 * whether the day or the month comes first. The "Period" heading row changes too.
 */
function withUnprovenDates(text: string): string {
  const changed = text.replace(/2(\d)\/11\/2026/g, "0$1/11/2026");
  if (changed === text) throw new Error("The sample file should hold dates such as 23/11/2026.");
  return changed;
}

/** A copy of the sample where 23/11/2026 becomes 11/23/2026: the second number is above 12, so the month comes first. */
function withMonthFirstDates(text: string): string {
  const changed = text.replace(/(2\d)\/11\/2026/g, "11/$1/2026");
  if (changed === text) throw new Error("The sample file should hold dates such as 23/11/2026.");
  return changed;
}

/** A copy of the sample with no opening row, no closing row and no Balance column. */
function withoutBalances(text: string): string {
  const rows: string[] = [];
  for (const row of rowsOf(text)) {
    if (row === OPENING_ROW || row === CLOSING_ROW) continue;
    if (row === HEADER_ROW) {
      rows.push("Date,Description,Debit,Credit");
      continue;
    }
    if (/^\d{2}\/\d{2}\/\d{4},/.test(row)) {
      const shorter = row.replace(/,"[^"]*"$/, "");
      if (shorter === row) throw new Error(`This bank row should end with a balance in quotes: ${row}`);
      rows.push(shorter);
      continue;
    }
    rows.push(row);
  }
  return fileOf(rows);
}

/** A copy of the sample with the closing row moved up, to just above the header row. */
function withClosingRowBeforeHeader(text: string): string {
  const rows = rowsOf(withRowRemoved(text, CLOSING_ROW));
  const headerAt = rows.indexOf(HEADER_ROW);
  if (headerAt === -1) throw new Error("The sample file should hold the header row.");
  rows.splice(headerAt, 0, CLOSING_ROW);
  return fileOf(rows);
}

/** The export of a file the desk accepted. Throws, with the desk's own reasons, when it was refused. */
function accepted(result: ImportResult): BankExport {
  if (!result.ok) {
    const reasons = result.problems.map((problem) => `row ${problem.row}, ${problem.field}: ${problem.problem}`);
    throw new Error(`The file was refused, and this test expects it to be accepted. ${reasons.join(" | ")}`);
  }
  return result.export;
}

const PROBLEM_FIELDS = ["file", "date", "description", "amount", "balance"];

/**
 * The problems of a file the desk refused. It also checks what section 5 says
 * of every refused file: it gives no lines, and each problem names a row and a field.
 */
function refusedWith(result: ImportResult): ImportProblem[] {
  if (result.ok) {
    throw new Error("The file was accepted, and this test expects the desk to refuse it.");
  }
  expect(Reflect.get(result, "export")).toBeUndefined();
  expect(result.problems.length).toBeGreaterThan(0);
  for (const problem of result.problems) {
    expect(Number.isInteger(problem.row)).toBe(true);
    expect(problem.row).toBeGreaterThanOrEqual(0);
    expect(PROBLEM_FIELDS).toContain(problem.field);
    expect(problem.problem.trim()).not.toBe("");
  }
  return result.problems;
}

/** The problems must point at this row and field, and must not blame a good row above it. */
function expectProblemAt(problems: ImportProblem[], row: number, field: ImportProblem["field"]): void {
  expect(problems).toContainEqual(expect.objectContaining({ row, field }));
  expect(problems.filter((problem) => problem.row >= 1 && problem.row < row)).toEqual([]);
}

function lineOf(bank: BankExport, id: string): BankLine {
  const line = bank.lines.find((candidate) => candidate.id === id);
  if (line === undefined) throw new Error(`The import gave no line ${id}.`);
  return line;
}

function total(lines: { amountMinor: number }[]): number {
  let sum = 0;
  for (const line of lines) sum += line.amountMinor;
  return sum;
}

/** True when a notice names this bank line number, written as "2", "02" or "L02". */
function namesLine(notice: string, lineNumber: number): boolean {
  return new RegExp(`\\b(?:L?0*)${lineNumber}\\b`).test(notice);
}

function importSample(): BankExport {
  return accepted(importBankCsv(SAMPLE_BANK_CSV, { fileName: FILE_NAME }));
}

// ---------------------------------------------------------------- checks of the starting point

describe("the sample file these tests start from", () => {
  // Most refused files below are the sample with one row changed. If the sample
  // changes, this test says so before the other tests fail for a reason that is
  // hard to see.
  it("still holds the rows this file changes, at the places it expects", () => {
    expect(rowsOf(SAMPLE_BANK_CSV).length).toBe(25);
    expect(fileRowOf(SAMPLE_BANK_CSV, OPENING_ROW)).toBe(3);
    expect(fileRowOf(SAMPLE_BANK_CSV, HEADER_ROW)).toBe(4);
    expect(fileRowOf(SAMPLE_BANK_CSV, CEMENT_ROW)).toBe(CEMENT_FILE_ROW);
    expect(fileRowOf(SAMPLE_BANK_CSV, RENT_ROW)).toBe(24);
    expect(fileRowOf(SAMPLE_BANK_CSV, CLOSING_ROW)).toBe(25);
  });

  // SPEC.md section 14: opening 148,200.00, 17 lines out of 570,650.00, 3 lines
  // in of 655,000.00, closing 232,550.00. This checks the tester's own table, so
  // a typing mistake in it shows here, and not as a failure of the import.
  it("uses a hand-written table of expected lines that adds up to the totals in SPEC.md section 14", () => {
    let balance = OPENING_MINOR;
    let out = 0;
    let moneyIn = 0;
    for (const line of EXPECTED_LINES) {
      if (line.direction === "out") {
        out += line.amountMinor;
        balance -= line.amountMinor;
      } else {
        moneyIn += line.amountMinor;
        balance += line.amountMinor;
      }
      expect(line.balanceMinor).toBe(balance);
    }
    expect(EXPECTED_LINES.length).toBe(20);
    expect(EXPECTED_LINES.filter((line) => line.direction === "out").length).toBe(17);
    expect(out).toBe(OUT_MINOR);
    expect(moneyIn).toBe(IN_MINOR);
    expect(balance).toBe(CLOSING_MINOR);
  });
});

// ---------------------------------------------------------------- the good case

describe("SPEC 5: the sample bank file is accepted as it is", () => {
  // Section 5: the sample has three heading rows, a header row, twenty bank
  // lines and a closing row. Every row is good and every balance follows.
  it("accepts the sample file", () => {
    const result = importBankCsv(SAMPLE_BANK_CSV, { fileName: FILE_NAME });
    // When the file is refused, this line stops the test and shows the desk's own reasons.
    const bank = accepted(result);
    expect(result.ok).toBe(true);
    expect(bank.lines.length).toBe(20);
  });

  // Section 5, "Ids": L01, L02 and so on, by row. types.ts: row is 1 for the
  // first bank line. Section 13, rule 1: every bank line appears exactly once.
  it("keeps all twenty bank lines in the bank's order, with ids L01 to L20", () => {
    const bank = importSample();
    expect(bank.lines.map((line) => line.id)).toEqual(EXPECTED_LINES.map((line) => line.id));
    expect(bank.lines.map((line) => line.row)).toEqual(EXPECTED_LINES.map((_, index) => index + 1));
  });

  // Section 3, "Bank line": never changed. types.ts: the bank's own words, exactly as exported.
  it("keeps the bank's words of every line unchanged", () => {
    const bank = importSample();
    expect(bank.lines.map((line) => line.words)).toEqual(EXPECTED_LINES.map((line) => line.words));
  });

  // Section 5, "Dates": every row of the sample has a first number above 12
  // (23 to 28), and no row has a second number above 12, so the day comes first.
  // Section 3: a day is written 2026-11-23.
  it("reads every date day first, because the rows prove it", () => {
    const bank = importSample();
    expect(bank.lines.map((line) => line.date)).toEqual(EXPECTED_LINES.map((line) => line.date));
  });

  // Section 5, "A bank line": exactly one of debit or credit. Section 3: money
  // is a whole number of the smallest unit, so 3,450.00 is 345_000.
  it("reads the amount and the direction of every line", () => {
    const bank = importSample();
    expect(bank.lines.map((line) => ({ id: line.id, direction: line.direction, amountMinor: line.amountMinor }))).toEqual(
      EXPECTED_LINES.map((line) => ({ id: line.id, direction: line.direction, amountMinor: line.amountMinor })),
    );
  });

  // Section 5, "Balances": the sample has a Balance column, and every row fills it.
  it("keeps the balance written on every line", () => {
    const bank = importSample();
    expect(bank.lines.map((line) => ({ id: line.id, balanceMinor: line.balanceMinor }))).toEqual(
      EXPECTED_LINES.map((line) => ({ id: line.id, balanceMinor: line.balanceMinor })),
    );
  });

  // Section 14: 17 lines out, 570,650.00. 3 lines in, 655,000.00. Added up here
  // from the lines themselves, not from the control totals.
  it("gives 17 lines of money out and 3 lines of money in, with the totals of the bank file", () => {
    const bank = importSample();
    const out = bank.lines.filter((line) => line.direction === "out");
    const moneyIn = bank.lines.filter((line) => line.direction === "in");
    expect(out.length).toBe(17);
    expect(total(out)).toBe(OUT_MINOR);
    expect(moneyIn.length).toBe(3);
    expect(total(moneyIn)).toBe(IN_MINOR);
  });

  // Section 5, "Control totals" and "Heading rows": count, money out and money
  // in are added up at import. The opening balance comes from the heading row
  // "Opening balance" and the closing balance from the row "Closing balance".
  it("adds up the control totals and reads the opening and closing balances", () => {
    const bank = importSample();
    expect(bank.control).toMatchObject({
      count: 20,
      outMinor: OUT_MINOR,
      inMinor: IN_MINOR,
      openingMinor: OPENING_MINOR,
      closingMinor: CLOSING_MINOR,
    });
  });

  // Section 5, "Reference": a label word followed by a token that holds a digit.
  // Only line 2 has one: INV 2231. "MOBILE BILL NOVEMBER" has the label word
  // BILL, but NOVEMBER holds no digit. NOV on line 16 is not the label word NO.
  it("finds the reference 2231 on line 2 and no reference on any other line", () => {
    const bank = importSample();
    expect(lineOf(bank, "L02").reference).toBe("2231");
    expect(bank.lines.filter((line) => line.reference !== undefined).map((line) => line.id)).toEqual(["L02"]);
  });

  // Section 5, "Twin rows": the only notice the import gives is for a row that
  // looks the same as an earlier one. No two rows of the sample are equal in
  // date, description and amount.
  it("gives no notice to any line, because no two rows of the sample are the same", () => {
    const bank = importSample();
    expect(bank.lines.filter((line) => line.notices.length > 0).map((line) => line.id)).toEqual([]);
  });

  // Section 5, "Heading rows": kept as text. The "Period" row holds two dates,
  // and they stay as the bank wrote them.
  it("keeps the file name and the heading rows as text", () => {
    const bank = importSample();
    expect(bank.fileName).toBe(FILE_NAME);
    const headings = bank.headings.join("\n");
    expect(headings).toContain("DEMO BUILDER (made-up sample)");
    expect(headings).toContain("23/11/2026 to 29/11/2026");
  });

  // Section 5, "Fingerprint": file name, count, money out, money in. The same
  // file under the same name gives the same fingerprint, and another file name
  // gives another one.
  it("gives the same fingerprint for the same file and name, and another for another file name", () => {
    const first = importSample();
    const again = importSample();
    const renamed = accepted(importBankCsv(SAMPLE_BANK_CSV, { fileName: "another-week.csv" }));
    expect(first.fingerprint.length).toBeGreaterThan(0);
    expect(again.fingerprint).toBe(first.fingerprint);
    expect(renamed.fingerprint).not.toBe(first.fingerprint);
  });

  // Section 5, "Fingerprint": money out is part of it. These two small files
  // have the same name and the same count, and differ only in one amount.
  it("gives another fingerprint when the money out is different", () => {
    const one = fileOf(["Date,Description,Debit,Credit", '2026-11-24,QUICKFUEL STATION,"1,850.00",']);
    const other = fileOf(["Date,Description,Debit,Credit", '2026-11-24,QUICKFUEL STATION,"1,950.00",']);
    const first = accepted(importBankCsv(one, { fileName: FILE_NAME }));
    const second = accepted(importBankCsv(other, { fileName: FILE_NAME }));
    expect(second.fingerprint).not.toBe(first.fingerprint);
  });
});

// ---------------------------------------------------------------- refused: one bad row

describe("SPEC 5: one bad row refuses the whole file", () => {
  // Section 5: "One bad row refuses the whole file, because the totals could no
  // longer be proved." A refused result has no export, so it gives no lines, and
  // each problem names a row and a field. Row 9 of the file is the fifth bank line.
  it("gives no lines at all for a file with one bad row, and names the row and the field", () => {
    const text = withRowSwapped(SAMPLE_BANK_CSV, CEMENT_ROW, '24/11/2026,SUNRISE CEMENT DEPOT,,,"141,300.00"');
    const result = importBankCsv(text, { fileName: FILE_NAME });
    expect(result.ok).toBe(false);
    const problems = refusedWith(result);
    expectProblemAt(problems, CEMENT_FILE_ROW, "amount");
  });

  // Section 5, "A bank line": exactly one of debit or credit. This row has both.
  it("refuses a row that has both a debit and a credit", () => {
    const text = withRowSwapped(
      SAMPLE_BANK_CSV,
      CEMENT_ROW,
      '24/11/2026,SUNRISE CEMENT DEPOT,"85,000.00","85,000.00","141,300.00"',
    );
    const problems = refusedWith(importBankCsv(text, { fileName: FILE_NAME }));
    expectProblemAt(problems, CEMENT_FILE_ROW, "amount");
  });

  // Section 5, "A bank line": exactly one of debit or credit. This row has neither.
  it("refuses a row that has neither a debit nor a credit", () => {
    const text = withRowSwapped(SAMPLE_BANK_CSV, CEMENT_ROW, '24/11/2026,SUNRISE CEMENT DEPOT,,,"141,300.00"');
    const problems = refusedWith(importBankCsv(text, { fileName: FILE_NAME }));
    expectProblemAt(problems, CEMENT_FILE_ROW, "amount");
  });

  // Section 5, "A bank line": at most two decimals. Money is a whole number of
  // the smallest unit, and 85,000.005 is not one.
  it("refuses an amount with three decimals", () => {
    const text = withRowSwapped(SAMPLE_BANK_CSV, CEMENT_ROW, '24/11/2026,SUNRISE CEMENT DEPOT,"85,000.005",,"141,300.00"');
    const problems = refusedWith(importBankCsv(text, { fileName: FILE_NAME }));
    expectProblemAt(problems, CEMENT_FILE_ROW, "amount");
  });

  // Section 5, "A bank line": the amount must be above zero.
  it("refuses an amount of zero", () => {
    const text = withRowSwapped(SAMPLE_BANK_CSV, CEMENT_ROW, '24/11/2026,SUNRISE CEMENT DEPOT,"0.00",,"141,300.00"');
    const problems = refusedWith(importBankCsv(text, { fileName: FILE_NAME }));
    expectProblemAt(problems, CEMENT_FILE_ROW, "amount");
  });

  // Section 5, "A bank line": the amount must be above zero. An amount below
  // zero in the debit column is not a credit: the import never repairs a row.
  it("refuses an amount below zero", () => {
    const text = withRowSwapped(SAMPLE_BANK_CSV, CEMENT_ROW, '24/11/2026,SUNRISE CEMENT DEPOT,"-85,000.00",,"141,300.00"');
    const problems = refusedWith(importBankCsv(text, { fileName: FILE_NAME }));
    expectProblemAt(problems, CEMENT_FILE_ROW, "amount");
  });

  // Section 5, "A bank line": words in the debit column are not an amount above
  // zero with at most two decimals.
  it("refuses an amount that is not a number", () => {
    const text = withRowSwapped(SAMPLE_BANK_CSV, CEMENT_ROW, '24/11/2026,SUNRISE CEMENT DEPOT,eighty-five thousand,,"141,300.00"');
    const problems = refusedWith(importBankCsv(text, { fileName: FILE_NAME }));
    expectProblemAt(problems, CEMENT_FILE_ROW, "amount");
  });

  // Section 5, "A bank line": a description that is not empty.
  it("refuses an empty description", () => {
    const text = withRowSwapped(SAMPLE_BANK_CSV, CEMENT_ROW, '24/11/2026,,"85,000.00",,"141,300.00"');
    const problems = refusedWith(importBankCsv(text, { fileName: FILE_NAME }));
    expectProblemAt(problems, CEMENT_FILE_ROW, "description");
  });

  // Section 5, "A bank line": a bank line needs a date. November has 30 days,
  // so 31/11/2026 does not exist. It must not be read as the first of December.
  it("refuses a date that does not exist", () => {
    const text = withRowSwapped(SAMPLE_BANK_CSV, CEMENT_ROW, '31/11/2026,SUNRISE CEMENT DEPOT,"85,000.00",,"141,300.00"');
    const problems = refusedWith(importBankCsv(text, { fileName: FILE_NAME }));
    expectProblemAt(problems, CEMENT_FILE_ROW, "date");
  });

  // Section 5, "A bank line": a bank line needs a date. The import never skips a
  // row, so a row with no date is a problem, not a row to leave out.
  it("refuses a row with no date", () => {
    const text = withRowSwapped(SAMPLE_BANK_CSV, CEMENT_ROW, ',SUNRISE CEMENT DEPOT,"85,000.00",,"141,300.00"');
    const problems = refusedWith(importBankCsv(text, { fileName: FILE_NAME }));
    expectProblemAt(problems, CEMENT_FILE_ROW, "date");
  });

  // Section 5, "Dates": 2026-11-23 is read as written, and a date must exist.
  // The year 2026 is not a leap year, so it has no 29 February. The bank line is
  // row 2 of this small file, after the header row.
  it("refuses a date written year first that does not exist", () => {
    const text = fileOf(["Date,Description,Debit,Credit", '2026-02-29,OFFICE RENT DECEMBER,"30,000.00",']);
    const problems = refusedWith(importBankCsv(text, { fileName: FILE_NAME }));
    expectProblemAt(problems, 2, "date");
  });
});

// ---------------------------------------------------------------- refused: balances

describe("SPEC 5: balances must follow", () => {
  // Section 5, "Balances": a row's balance must equal the balance before it plus
  // money in, less money out. With the cement row deleted, the brick kiln's row
  // moves up to row 9. The balance before it is 226,300.00, and 226,300.00 less
  // 64,000.00 is 162,300.00, not the 77,300.00 the row says. This is how the
  // desk sees that a line is missing.
  it("refuses the file when a bank line is deleted, because the next balance no longer follows", () => {
    const text = withRowRemoved(SAMPLE_BANK_CSV, CEMENT_ROW);
    const problems = refusedWith(importBankCsv(text, { fileName: FILE_NAME }));
    expectProblemAt(problems, CEMENT_FILE_ROW, "balance");
  });

  // Section 5, "Balances": 226,300.00 less 85,000.00 is 141,300.00. A row that
  // says 141,400.00 does not follow.
  it("refuses a row whose balance does not follow from the row before it", () => {
    const text = withRowSwapped(SAMPLE_BANK_CSV, CEMENT_ROW, '24/11/2026,SUNRISE CEMENT DEPOT,"85,000.00",,"141,400.00"');
    const problems = refusedWith(importBankCsv(text, { fileName: FILE_NAME }));
    expectProblemAt(problems, CEMENT_FILE_ROW, "balance");
  });

  // Section 5, "Balances": opening plus in less out must equal closing. With the
  // last bank line deleted, every row's own balance still follows, but the
  // lines now end at 262,550.00 and the closing row says 232,550.00. SPEC.md
  // does not say whether this problem is filed under "balance" or under "file",
  // or which row it names, so the test accepts either field and checks no row.
  it("refuses the file when its last bank line is deleted, because the closing balance no longer follows", () => {
    const text = withRowRemoved(SAMPLE_BANK_CSV, RENT_ROW);
    const problems = refusedWith(importBankCsv(text, { fileName: FILE_NAME }));
    expect(problems.some((problem) => problem.field === "balance" || problem.field === "file")).toBe(true);
  });

  // Section 5, "Balances": 148,200.00 plus 655,000.00 less 570,650.00 is
  // 232,550.00. A closing row that says 232,560.00 is not what the lines add up to.
  it("refuses a closing balance that the lines do not add up to", () => {
    const text = withRowSwapped(SAMPLE_BANK_CSV, CLOSING_ROW, 'Closing balance,"232,560.00"');
    const problems = refusedWith(importBankCsv(text, { fileName: FILE_NAME }));
    expect(problems.some((problem) => problem.field === "balance" || problem.field === "file")).toBe(true);
  });

  // Section 5, "Balances": with an opening balance of 148,300.00 the first row
  // would end at 398,300.00, not the 398,200.00 it says, and the closing balance
  // would not follow either.
  it("refuses an opening balance that the lines do not follow from", () => {
    const text = withRowSwapped(SAMPLE_BANK_CSV, OPENING_ROW, 'Opening balance,"148,300.00"');
    const problems = refusedWith(importBankCsv(text, { fileName: FILE_NAME }));
    expect(problems.some((problem) => problem.field === "balance" || problem.field === "file")).toBe(true);
  });
});

// ---------------------------------------------------------------- the layout of the file

describe("SPEC 5: the layout of the file", () => {
  // Section 5, "Layout": the header row is the first row with a Date cell and a
  // Description cell. Without it the desk cannot tell which column is which.
  // SPEC.md does not say which row and field this problem names, so the test
  // checks only that the file is refused and that every problem names a row and
  // a field (refusedWith does that).
  it("refuses a file with no header row", () => {
    const text = withRowRemoved(SAMPLE_BANK_CSV, HEADER_ROW);
    const result = importBankCsv(text, { fileName: FILE_NAME });
    expect(result.ok).toBe(false);
    refusedWith(result);
  });

  // Section 5, "Layout": the header row must also have Debit and Credit.
  it("refuses a header row that has no Credit column", () => {
    const text = withRowSwapped(SAMPLE_BANK_CSV, HEADER_ROW, "Date,Description,Debit,Amount,Balance");
    const result = importBankCsv(text, { fileName: FILE_NAME });
    expect(result.ok).toBe(false);
    refusedWith(result);
  });

  // Section 5, "Layout": an empty file has no header row.
  it("refuses an empty file", () => {
    const result = importBankCsv("", { fileName: FILE_NAME });
    expect(result.ok).toBe(false);
    refusedWith(result);
  });

  // Section 5, "Heading rows": a row whose first cell reads "Closing balance",
  // before the header or after the last bank line, gives the closing balance.
  it("reads the closing balance from a row above the header as well", () => {
    const text = withClosingRowBeforeHeader(SAMPLE_BANK_CSV);
    const bank = accepted(importBankCsv(text, { fileName: FILE_NAME }));
    expect(bank.lines.length).toBe(20);
    expect(bank.control).toMatchObject({ count: 20, openingMinor: OPENING_MINOR, closingMinor: CLOSING_MINOR });
  });

  // Section 5, "Layout": the header may have Balance, so it may also not have
  // it, and the opening and closing rows are optional. This is the sample with
  // every balance taken out. The lines and totals stay the same, and there is no
  // opening balance, no closing balance and no balance on any line.
  it("accepts a file with no balances at all, and gives no opening or closing balance", () => {
    const text = withoutBalances(SAMPLE_BANK_CSV);
    const bank = accepted(importBankCsv(text, { fileName: FILE_NAME }));
    expect(bank.lines.map((line) => line.id)).toEqual(EXPECTED_LINES.map((line) => line.id));
    expect(bank.lines.map((line) => line.words)).toEqual(EXPECTED_LINES.map((line) => line.words));
    expect(bank.control).toMatchObject({ count: 20, outMinor: OUT_MINOR, inMinor: IN_MINOR });
    expect(bank.control.openingMinor).toBeUndefined();
    expect(bank.control.closingMinor).toBeUndefined();
    expect(bank.lines.filter((line) => line.balanceMinor !== undefined).map((line) => line.id)).toEqual([]);
  });
});

// ---------------------------------------------------------------- dates

describe("SPEC 5: dates", () => {
  // Section 5, "Dates": 23/11/2026 is read only when the order is proved. In
  // this copy every first number is 03 to 09 and every second number is 11, so
  // nothing proves it. With no dateOrder given, that is a problem: the desk does
  // not guess day and month. SPEC.md does not say which row this problem names,
  // or whether its field is "date" or "file", so the test accepts either field.
  it("refuses slash dates when no row proves whether the day or the month comes first", () => {
    const text = withUnprovenDates(SAMPLE_BANK_CSV);
    const problems = refusedWith(importBankCsv(text, { fileName: FILE_NAME }));
    expect(problems.some((problem) => problem.field === "date" || problem.field === "file")).toBe(true);
  });

  // Section 5, "Dates": the same file is read once dateOrder is given. Day
  // first, 03/11/2026 is 3 November 2026.
  it("accepts the same file as day first once it is told the order", () => {
    const text = withUnprovenDates(SAMPLE_BANK_CSV);
    const bank = accepted(importBankCsv(text, { fileName: FILE_NAME, dateOrder: "DMY" }));
    expect(bank.lines.map((line) => line.date)).toEqual(EXPECTED_LINES.map((line) => `2026-11-0${line.date.slice(-1)}`));
    expect(bank.control).toMatchObject({ count: 20, outMinor: OUT_MINOR, inMinor: IN_MINOR });
  });

  // Section 5, "Dates": the same text read month first means other days.
  // 03/11/2026 is then 11 March 2026. The desk reads it only because it was told.
  it("accepts the same file as month first once it is told the order", () => {
    const text = withUnprovenDates(SAMPLE_BANK_CSV);
    const bank = accepted(importBankCsv(text, { fileName: FILE_NAME, dateOrder: "MDY" }));
    expect(bank.lines.map((line) => line.date)).toEqual(EXPECTED_LINES.map((line) => `2026-0${line.date.slice(-1)}-11`));
    expect(bank.control).toMatchObject({ count: 20, outMinor: OUT_MINOR, inMinor: IN_MINOR });
  });

  // Section 5, "Dates": a second number above 12 proves the month comes first.
  // In this copy every date reads 11/23/2026 to 11/28/2026, and no row says the
  // opposite, so the days are the same as in the sample.
  it("reads a file month first when its rows prove it", () => {
    const text = withMonthFirstDates(SAMPLE_BANK_CSV);
    const bank = accepted(importBankCsv(text, { fileName: FILE_NAME }));
    expect(bank.lines.map((line) => line.date)).toEqual(EXPECTED_LINES.map((line) => line.date));
    expect(bank.control).toMatchObject({ count: 20, outMinor: OUT_MINOR, inMinor: IN_MINOR });
  });

  // Section 5, "Dates": the order is proved only when no row says the opposite.
  // Here nineteen rows say day first and one row, 11/24/2026, says month first.
  it("refuses slash dates when one row says day first and another says month first", () => {
    const text = withRowSwapped(SAMPLE_BANK_CSV, CEMENT_ROW, '11/24/2026,SUNRISE CEMENT DEPOT,"85,000.00",,"141,300.00"');
    const problems = refusedWith(importBankCsv(text, { fileName: FILE_NAME }));
    expect(problems.some((problem) => problem.field === "date" || problem.field === "file")).toBe(true);
  });

  // Section 5, "Dates": 2026-11-23 is read as written. A date written year
  // first needs no proof, even when both its month and its day are 12 or below.
  it("reads a date written year first as it is written, with no order given", () => {
    const text = fileOf([
      "Date,Description,Debit,Credit",
      '2026-03-04,SUNRISE CEMENT DEPOT,"85,000.00",',
      '2026-05-06,QUICKFUEL STATION,"1,850.00",',
    ]);
    const bank = accepted(importBankCsv(text, { fileName: FILE_NAME }));
    expect(bank.lines.map((line) => line.date)).toEqual(["2026-03-04", "2026-05-06"]);
  });

  // Section 5, "Dates": 23 Nov 2026 is read as written. The month is a word, so
  // nothing has to be proved, even for a day of 12 or below.
  it("reads a date written with the month as a word, with no order given", () => {
    const text = fileOf([
      "Date,Description,Debit,Credit",
      '23 Nov 2026,SUNRISE CEMENT DEPOT,"85,000.00",',
      '04 Nov 2026,QUICKFUEL STATION,"1,850.00",',
    ]);
    const bank = accepted(importBankCsv(text, { fileName: FILE_NAME }));
    expect(bank.lines.map((line) => line.date)).toEqual(["2026-11-23", "2026-11-04"]);
  });
});

// ---------------------------------------------------------------- twin rows

describe("SPEC 5: twin rows", () => {
  // Section 5, "Twin rows": two rows equal in date, description and amount are
  // both kept, and the later one gets a notice that names the earlier line.
  // This small file has no Balance column. Its second and third bank lines are
  // the same. Both count in the totals: 85,000.00 and 1,850.00 and 1,850.00 and
  // 30,000.00 make 118,700.00.
  it("keeps both of two identical rows, and gives the later one a notice that names the earlier line", () => {
    const text = fileOf([
      "Date,Description,Debit,Credit",
      '2026-11-23,SUNRISE CEMENT DEPOT,"85,000.00",',
      '2026-11-24,QUICKFUEL STATION,"1,850.00",',
      '2026-11-24,QUICKFUEL STATION,"1,850.00",',
      '2026-11-25,OFFICE RENT DECEMBER,"30,000.00",',
    ]);
    const bank = accepted(importBankCsv(text, { fileName: FILE_NAME }));
    expect(bank.lines.map((line) => line.id)).toEqual(["L01", "L02", "L03", "L04"]);
    expect(bank.lines.map((line) => line.words)).toEqual([
      "SUNRISE CEMENT DEPOT",
      "QUICKFUEL STATION",
      "QUICKFUEL STATION",
      "OFFICE RENT DECEMBER",
    ]);
    expect(bank.control).toMatchObject({ count: 4, outMinor: 11_870_000, inMinor: 0 });

    const later = lineOf(bank, "L03");
    expect(later.notices.length).toBeGreaterThan(0);
    expect(later.notices.some((notice) => namesLine(notice, 2))).toBe(true);
    expect(lineOf(bank, "L01").notices).toEqual([]);
    expect(lineOf(bank, "L02").notices).toEqual([]);
    expect(lineOf(bank, "L04").notices).toEqual([]);
  });

  // Section 5, "Twin rows": the rule does not say the two rows must sit next to
  // each other. Here another payment sits between them.
  it("gives the notice to the later of two identical rows when another row sits between them", () => {
    const text = fileOf([
      "Date,Description,Debit,Credit",
      '2026-11-24,QUICKFUEL STATION,"1,850.00",',
      '2026-11-24,CITY HARDWARE MART,"3,450.00",',
      '2026-11-24,QUICKFUEL STATION,"1,850.00",',
    ]);
    const bank = accepted(importBankCsv(text, { fileName: FILE_NAME }));
    expect(bank.lines.length).toBe(3);
    const later = lineOf(bank, "L03");
    expect(later.notices.length).toBeGreaterThan(0);
    expect(later.notices.some((notice) => namesLine(notice, 1))).toBe(true);
    expect(lineOf(bank, "L01").notices).toEqual([]);
    expect(lineOf(bank, "L02").notices).toEqual([]);
  });

  // Section 5, "Twin rows": twins are equal in date, description AND amount.
  // Here each pair of rows differs in one of the three, so no row gets a notice.
  it("does not call two rows the same when the date, the description or the amount differs", () => {
    const text = fileOf([
      "Date,Description,Debit,Credit",
      '2026-11-24,QUICKFUEL STATION,"1,850.00",',
      '2026-11-24,QUICKFUEL STATION,"1,950.00",',
      '2026-11-25,QUICKFUEL STATION,"1,850.00",',
      '2026-11-25,CITY HARDWARE MART,"1,850.00",',
    ]);
    const bank = accepted(importBankCsv(text, { fileName: FILE_NAME }));
    expect(bank.lines.length).toBe(4);
    expect(bank.lines.filter((line) => line.notices.length > 0).map((line) => line.id)).toEqual([]);
  });
});

// ---------------------------------------------------------------- amounts and words

describe("SPEC 5: amounts and words are read exactly", () => {
  // Section 3: money is a whole number of the smallest unit, never a fraction.
  // Section 5: an amount has at most two decimals. Each of these amounts has two
  // decimals, so each is a valid amount. They are chosen because a computer that
  // multiplies them by 100 as fractions gets a number just below the right one
  // (19.99 becomes 1998.9999999999998), so careless code refuses or shortens them.
  it("reads amounts with two decimals to the exact smallest unit", () => {
    const text = fileOf([
      "Date,Description,Debit,Credit",
      "2026-11-24,QUICKFUEL STATION,19.99,",
      "2026-11-24,CITY HARDWARE MART,4.35,",
      "2026-11-25,QUICKFUEL STATION,8.20,",
      "2026-11-25,SUNRISE CEMENT DEPOT REFUND,,0.57",
    ]);
    const bank = accepted(importBankCsv(text, { fileName: FILE_NAME }));
    expect(bank.lines.map((line) => ({ direction: line.direction, amountMinor: line.amountMinor }))).toEqual([
      { direction: "out", amountMinor: 1_999 },
      { direction: "out", amountMinor: 435 },
      { direction: "out", amountMinor: 820 },
      { direction: "in", amountMinor: 57 },
    ]);
    expect(bank.control).toMatchObject({ count: 4, outMinor: 3_254, inMinor: 57 });
  });

  // Section 5, "A bank line": at most two decimals, so none or one is allowed.
  // 1850 is 1,850.00 and 1850.5 is 1,850.50.
  it("reads an amount written with no decimals or with one decimal", () => {
    const text = fileOf([
      "Date,Description,Debit,Credit",
      "2026-11-26,CITY HARDWARE MART,1850,",
      "2026-11-26,MIXMASTER EQUIPMENT HIRE,1850.5,",
    ]);
    const bank = accepted(importBankCsv(text, { fileName: FILE_NAME }));
    expect(bank.lines.map((line) => line.amountMinor)).toEqual([185_000, 185_050]);
  });

  // Section 3, "Bank line": never changed. A description in quotes may hold a
  // comma, as the sample's amounts do, and the comma is part of the words. A
  // description in mixed case stays in mixed case.
  it("keeps a description with a comma or with lower-case letters exactly as the bank wrote it", () => {
    const text = fileOf([
      "Date,Description,Debit,Credit",
      '2026-11-25,"RIVERBED SAND, GRAVEL AND CRUSH","18,750.00",',
      '2026-11-25,Sunrise Cement Depot,"85,000.00",',
    ]);
    const bank = accepted(importBankCsv(text, { fileName: FILE_NAME }));
    expect(bank.lines.map((line) => line.words)).toEqual(["RIVERBED SAND, GRAVEL AND CRUSH", "Sunrise Cement Depot"]);
    expect(bank.lines.map((line) => line.amountMinor)).toEqual([1_875_000, 8_500_000]);
  });
});
