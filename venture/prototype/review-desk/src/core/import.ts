// Reads a bank export (a CSV file) into bank lines. SPEC.md section 5.
//
// The import is strict on purpose. It never skips, repairs or merges a row: one
// row it cannot read refuses the whole file, because after a skipped row the
// totals could no longer be proved against the bank's own figures.
import { parseDay, type Day } from "./dates.ts";
import { formatMoney, parseMoney } from "./money.ts";
import { findReference } from "./text.ts";
import type { BankExport, BankLine, ImportProblem, ImportResult, Minor } from "./types.ts";

/** Splits CSV text into rows of cells. Handles quoted cells such as "250,000.00" and "" for a quote. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]!;
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          cell += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell.trim());
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i += 1;
      row.push(cell.trim());
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }
  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    rows.push(row);
  }
  return rows;
}

const isBlank = (row: string[]): boolean => row.every((cell) => cell === "");
const same = (cell: string | undefined, word: string): boolean => (cell ?? "").trim().toLowerCase() === word;

type DateOrder = "DMY" | "MDY";

// A date written with numbers only, such as 23/11/2026 or 03-12-2026.
const NUMERIC_DATE = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/;

/**
 * Which comes first in the file's numeric dates: the day or the month?
 * The file proves it when some date has a number above 12 in one place.
 */
function proveDateOrder(dates: string[]): { order?: DateOrder; contradiction: boolean } {
  let dayFirst = false;
  let monthFirst = false;
  for (const text of dates) {
    const m = NUMERIC_DATE.exec(text);
    if (!m) continue;
    if (Number(m[1]) > 12) dayFirst = true;
    if (Number(m[2]) > 12) monthFirst = true;
  }
  if (dayFirst && monthFirst) return { contradiction: true };
  if (dayFirst) return { order: "DMY", contradiction: false };
  if (monthFirst) return { order: "MDY", contradiction: false };
  return { contradiction: false };
}

function readDate(text: string, order: DateOrder | undefined): Day {
  const m = NUMERIC_DATE.exec(text);
  if (!m) return parseDay(text); // 2026-11-23 or 23 Nov 2026: read as written
  if (!order) throw new Error(`"${text}" can be read two ways. Tell us which comes first in this file: the day or the month.`);
  const [day, month] = order === "DMY" ? [m[1]!, m[2]!] : [m[2]!, m[1]!];
  return parseDay(`${m[3]}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`);
}

const message = (error: unknown): string => (error instanceof Error ? error.message : String(error));

export function importBankCsv(text: string, opts: { fileName: string; dateOrder?: DateOrder }): ImportResult {
  const problems: ImportProblem[] = [];
  const rows = parseCsv(text);

  const headerAt = rows.findIndex((row) => row.some((c) => same(c, "date")) && row.some((c) => same(c, "description")));
  if (headerAt < 0) {
    return {
      ok: false,
      problems: [
        {
          row: 0,
          field: "file",
          problem:
            "We could not read this bank file. It needs a header row with Date, Description, Debit and Credit, and one row for each payment.",
        },
      ],
    };
  }
  const header = rows[headerAt]!;
  const column = (name: string): number => header.findIndex((c) => same(c, name));
  const col = { date: column("date"), words: column("description"), debit: column("debit"), credit: column("credit"), balance: column("balance") };
  if (col.debit < 0 || col.credit < 0) {
    return {
      ok: false,
      problems: [{ row: headerAt + 1, field: "file", problem: "The header row needs a Debit column and a Credit column." }],
    };
  }

  // The rows above the header: kept as text, and read for the opening and closing balance.
  const headings: string[] = [];
  let openingMinor: Minor | undefined;
  let closingMinor: Minor | undefined;
  const readBalanceRow = (row: string[], rowNumber: number, which: "opening" | "closing"): void => {
    try {
      const value = parseMoney(row[1] ?? "");
      if (which === "opening") openingMinor = value;
      else closingMinor = value;
    } catch (error) {
      problems.push({ row: rowNumber, field: "balance", problem: `Row ${rowNumber}: the ${which} balance ${message(error)}.` });
    }
  };
  rows.slice(0, headerAt).forEach((row, i) => {
    if (isBlank(row)) return;
    headings.push(row.filter((c) => c !== "").join(": "));
    if (same(row[0], "opening balance")) readBalanceRow(row, i + 1, "opening");
    if (same(row[0], "closing balance")) readBalanceRow(row, i + 1, "closing");
  });

  // The bank lines, and the closing row if there is one.
  const dataRows: { cells: string[]; rowNumber: number }[] = [];
  let closingSeenAt = 0;
  rows.slice(headerAt + 1).forEach((cells, i) => {
    const rowNumber = headerAt + 2 + i;
    if (isBlank(cells)) return;
    if (same(cells[0], "closing balance")) {
      readBalanceRow(cells, rowNumber, "closing");
      closingSeenAt = rowNumber;
      return;
    }
    if (closingSeenAt > 0) {
      problems.push({ row: rowNumber, field: "file", problem: `Row ${rowNumber} comes after the closing balance. We did not skip it.` });
      return;
    }
    dataRows.push({ cells, rowNumber });
  });

  // Day first or month first? Decide once for the whole file.
  const proof = proveDateOrder(dataRows.map((r) => r.cells[col.date] ?? ""));
  let order: DateOrder | undefined = proof.order ?? opts.dateOrder;
  if (proof.contradiction) {
    problems.push({ row: 0, field: "date", problem: "Some dates in this file have the day first and some have the month first. We did not guess." });
    order = undefined;
  } else if (proof.order && opts.dateOrder && proof.order !== opts.dateOrder) {
    problems.push({ row: 0, field: "date", problem: "The dates in this file do not fit the order you chose for day and month." });
  }
  // Dates such as 03/12/2026 with nothing to prove the order: say so once, for the whole file.
  const firstUnproved = order ? undefined : dataRows.find((r) => NUMERIC_DATE.test(r.cells[col.date] ?? ""));
  if (firstUnproved && !proof.contradiction) {
    problems.push({
      row: firstUnproved.rowNumber,
      field: "date",
      problem: `Dates such as "${firstUnproved.cells[col.date]}" can be read two ways. Tell us which comes first in this file: the day or the month. We did not guess.`,
    });
  }

  const lines: BankLine[] = [];
  for (const { cells, rowNumber } of dataRows) {
    const before = problems.length;
    let date: Day = "";
    const dateText = cells[col.date] ?? "";
    if (!order && NUMERIC_DATE.test(dateText)) {
      // Already reported once for the whole file.
    } else {
      try {
        date = readDate(dateText, order);
      } catch (error) {
        problems.push({ row: rowNumber, field: "date", problem: `Row ${rowNumber}: ${message(error)}` });
      }
    }

    const words = cells[col.words] ?? "";
    if (words === "") problems.push({ row: rowNumber, field: "description", problem: `Row ${rowNumber} has no description. We did not skip it.` });

    const debit = cells[col.debit] ?? "";
    const credit = cells[col.credit] ?? "";
    let amountMinor = 0;
    if (debit !== "" && credit !== "") {
      problems.push({ row: rowNumber, field: "amount", problem: `Row ${rowNumber} has both money out and money in. We did not pick one.` });
    } else if (debit === "" && credit === "") {
      problems.push({ row: rowNumber, field: "amount", problem: `Row ${rowNumber} has no amount. We did not skip it.` });
    } else {
      try {
        amountMinor = parseMoney(debit !== "" ? debit : credit);
        if (amountMinor <= 0) throw new Error("must be above zero");
      } catch (error) {
        problems.push({ row: rowNumber, field: "amount", problem: `Row ${rowNumber}: the amount ${message(error)}.` });
      }
    }

    let balanceMinor: Minor | undefined;
    const balanceCell = col.balance >= 0 ? (cells[col.balance] ?? "") : "";
    if (balanceCell !== "") {
      try {
        balanceMinor = parseMoney(balanceCell);
      } catch (error) {
        problems.push({ row: rowNumber, field: "balance", problem: `Row ${rowNumber}: the balance ${message(error)}.` });
      }
    }

    if (problems.length > before) continue;
    const row = lines.length + 1;
    const line: BankLine = {
      id: `L${String(row).padStart(2, "0")}`,
      row,
      date,
      words,
      amountMinor,
      direction: debit !== "" ? "out" : "in",
      notices: [],
    };
    if (balanceMinor !== undefined) line.balanceMinor = balanceMinor;
    const reference = findReference(words);
    if (reference !== undefined) line.reference = reference;
    lines.push(line);
  }

  if (problems.length === 0 && lines.length === 0) {
    problems.push({ row: 0, field: "file", problem: "This bank file has no payments in it." });
  }

  // Control totals, added up once.
  let outMinor = 0;
  let inMinor = 0;
  for (const line of lines) {
    if (line.direction === "out") outMinor += line.amountMinor;
    else inMinor += line.amountMinor;
  }

  // Balances: each must follow from the one before. A broken chain means a row is missing or changed.
  if (problems.length === 0) {
    let running = openingMinor;
    lines.forEach((line, i) => {
      const moved = line.direction === "in" ? line.amountMinor : -line.amountMinor;
      if (running !== undefined) running += moved;
      if (line.balanceMinor === undefined) return;
      if (running !== undefined && line.balanceMinor !== running) {
        const rowNumber = dataRows[i]!.rowNumber;
        problems.push({
          row: rowNumber,
          field: "balance",
          problem: `Row ${rowNumber} shows a balance of ${formatMoney(line.balanceMinor)}. From the rows before it, the balance should be ${formatMoney(running)}. A row may be missing or changed.`,
        });
      }
      running = line.balanceMinor;
    });
    if (closingMinor !== undefined && running !== undefined && running !== closingMinor) {
      problems.push({
        row: closingSeenAt,
        field: "balance",
        problem: `The closing balance is ${formatMoney(closingMinor)}. From the rows, it should be ${formatMoney(running)}. A row may be missing or changed.`,
      });
    }
  }

  if (problems.length > 0) return { ok: false, problems };

  // Twin rows: both are kept; the later one says so.
  const seen = new Map<string, number>();
  for (const line of lines) {
    const key = `${line.date}|${line.words}|${line.direction}|${line.amountMinor}`;
    const first = seen.get(key);
    if (first !== undefined) line.notices.push(`Looks the same as line ${first}.`);
    else seen.set(key, line.row);
  }

  const control: BankExport["control"] = { count: lines.length, outMinor, inMinor };
  if (openingMinor !== undefined) control.openingMinor = openingMinor;
  if (closingMinor !== undefined) control.closingMinor = closingMinor;
  return {
    ok: true,
    export: {
      fileName: opts.fileName,
      headings,
      lines,
      control,
      fingerprint: `${opts.fileName}|${lines.length}|${outMinor}|${inMinor}`,
    },
  };
}
