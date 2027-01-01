// Reads a bank export (a CSV file) into bank lines. SPEC.md section 5.
//
// The import is strict on purpose. It never skips, repairs or merges a row: one
// row it cannot read refuses the whole file, because after a skipped row the
// totals could no longer be proved against the bank's own figures.
import { parseDay, type Day } from "./dates.ts";
import { formatMoney, parseMoney } from "./money.ts";
import { findReference } from "./text.ts";
import type { BankExport, BankLine, ImportProblem, ImportResult, Minor } from "./types.ts";

/**
 * Splits CSV text into rows of cells. Handles quoted cells such as "250,000.00" and "" for a quote.
 * A quotation mark or a line break anywhere it can't be read one way is told to `refuse`, with its row:
 * read on anyway, it could make two payments one, and the totals would still agree.
 */
export function parseCsv(text: string, refuse: (row: number, problem: string) => void): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  // Where the reading is in its cell: before any word, in one written plainly, or inside or after the
  // quotation marks around one.
  let place: "start" | "plain" | "quoted" | "closed" = "start";
  let faulty = 0;
  const fault = (problem: string): void => {
    const at = rows.length + 1;
    if (faulty !== at) refuse(at, `Row ${at}: ${problem}`);
    faulty = at;
  };
  const endCell = (): void => {
    row.push(cell.trim());
    cell = "";
    place = "start";
  };
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]!;
    if (place === "quoted") {
      if (ch === '"' && text[i + 1] === '"') i += 1;
      else if (ch === '"') {
        place = "closed";
        continue;
      } else if (ch === "\n" || ch === "\r") fault("a cell in quotation marks runs over more than one line, so a payment may be hidden in it. We did not merge them.");
      cell += ch;
    } else if (ch === ",") endCell();
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i += 1;
      endCell();
      rows.push(row);
      row = [];
    } else if (ch.trim() === "") cell += ch;
    else if (ch === '"' && place === "start") place = "quoted";
    else {
      if (ch === '"') fault("a quotation mark stands in the middle of a cell. We did not guess.");
      else if (place === "closed") fault("there are words after a closing quotation mark. We did not guess.");
      place = "plain";
      cell += ch;
    }
  }
  if (place === "quoted") fault("a quotation mark is opened and never closed. We did not guess.");
  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    rows.push(row);
  }
  return rows;
}

const isBlank = (row: string[]): boolean => row.every((cell) => cell === "");

// Excel saves a CSV in blocks of 16 rows, and leaves a block's last columns out when no row of it fills
// them (Microsoft's article 77295), so a whole block after the header's can be shorter than the header.
// A file is read as saved that way only when every row of the header's own block is as long as the header,
// every later block is even, with its last column filled in some row, and the file ends with a line break:
// a missing comma or a file cut off breaks that.
const BLOCK_ROWS = 16;
const blockOf = (row: number): number => Math.floor(row / BLOCK_ROWS);
function savedInBlocks(text: string, rows: string[][], headerAt: number): boolean {
  const own = blockOf(headerAt) * BLOCK_ROWS;
  if (!/[\r\n]$/.test(text) || rows.slice(own, own + BLOCK_ROWS).some((row) => row.length !== rows[headerAt]!.length)) return false;
  for (let at = own + BLOCK_ROWS; at < rows.length; at += BLOCK_ROWS) {
    const block = rows.slice(at, at + BLOCK_ROWS);
    const length = block[0]?.length ?? 0;
    if (block.some((row) => row.length !== length) || (length > 1 && block.every((row) => row[length - 1] === ""))) return false;
  }
  return true;
}
const same = (cell: string | undefined, word: string): boolean => (cell ?? "").trim().toLowerCase() === word;
const isHeader = (row: string[]): boolean => row.some((c) => same(c, "date")) && row.some((c) => same(c, "description"));

/** What a file's cells are separated by, when its header row can be found only with that mark. */
function otherMark(text: string): string | undefined {
  const lines = text.replaceAll('"', "").split(/[\r\n]+/);
  const found = (mark: string): boolean => lines.some((line) => isHeader(line.split(mark)));
  return found(",") ? undefined : found(";") ? "semicolons" : found("\t") ? "tabs" : undefined;
}

const reads = (read: () => unknown): boolean => {
  try {
    read();
    return true;
  } catch {
    return false;
  }
};

/** True for a cell that may be a day, whichever comes first in it, the day or the month. */
const isDay = (text: string): boolean => reads(() => readDate(text, "DMY")) || reads(() => readDate(text, "MDY"));

/**
 * True when the cells from `index` on, joined with commas, are one amount, such as 1 and 500.00: an amount
 * whose comma isn't inside quotation marks is split into cells that way. A cell with a comma of its own was
 * inside quotation marks, so it is no piece of one. Whole pieces, such as 1 and 500, count when `whole` says so.
 */
const isSplitAmount = (cells: string[], index: number, whole: boolean): boolean =>
  [2, 3, 4].some((count) => {
    const parts = cells.slice(index, index + count);
    return parts.length === count && !parts.some((part) => part.includes(",")) && (whole || parts.at(-1)!.includes(".")) && reads(() => parseMoney(parts.join(",")));
  });

/** The names a bank gives the rows that hold a balance. */
const BALANCE_NAMES = {
  opening: ["opening balance", "balance brought forward", "brought forward", "balance b/f", "b/f"],
  closing: ["closing balance", "balance carried forward", "carried forward", "balance c/f", "c/f"],
};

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
  const mark = otherMark(text);
  if (mark) {
    return { ok: false, problems: [{ row: 0, field: "file", problem: `This file's cells are separated by ${mark}, not by commas. Save it as a CSV file with commas, and load that one.` }] };
  }
  const rows = parseCsv(text, (row, problem) => problems.push({ row, field: "file", problem }));
  // Past a mark out of place, the rows are not the file's own any more: nothing else is worth saying.
  if (problems.length > 0) return { ok: false, problems };

  const headerAt = rows.findIndex(isHeader);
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
  const twice = ["Date", "Description", "Debit", "Credit", "Balance"].find((name) => header.filter((c) => same(c, name.toLowerCase())).length > 1);
  if (twice) {
    return {
      ok: false,
      problems: [{ row: headerAt + 1, field: "file", problem: `The header row names ${twice} more than once, so nothing shows which column to read. We did not guess.` }],
    };
  }

  // The rows above the header: kept as text, and read for the opening and closing balance.
  const headings: string[] = [];
  const given: { opening?: Minor; closing?: Minor } = {};
  // Every amount as the file writes it, with its place.
  const amounts: { rowNumber: number; index: number; text: string }[] = [];
  type BalanceRow = { which: "opening" | "closing"; named: number };
  /**
   * Which balance a row holds, if any, and the cell that says so: its first, or its description. Above the
   * header only a row with a day, written like the payments, has a description.
   */
  const balanceIn = (row: string[], above = false): BalanceRow | undefined => {
    const places = above && !isDay(row[col.date] ?? "") ? [0] : [0, col.words];
    for (const which of ["opening", "closing"] as const) {
      const named = places.find((index) => BALANCE_NAMES[which].some((name) => same(row[index], name)));
      if (named !== undefined) return { which, named };
    }
    return undefined;
  };
  const readBalanceRow = (row: string[], rowNumber: number, { which, named }: BalanceRow): void => {
    const refuse = (problem: string): void => void problems.push({ row: rowNumber, field: "balance", problem: `Row ${rowNumber}: the ${which} balance ${problem}` });
    // The row's one amount, wherever it stands: beside the row's name, or under one of the file's columns.
    // A day is none: the row may have more than one, such as a value date.
    const filled = row.flatMap((cell, index) => (cell === "" || index === named || isDay(cell) ? [] : [{ rowNumber, index, text: cell }]));
    const only = filled[0];
    if (filled.length > 1) return refuse(`must be one amount, but this row has ${filled.length} filled cells after its name. A comma inside an amount needs quotation marks around the amount.`);
    if (only && named > 0 && only.index === col.debit) return refuse(`stands under ${header[col.debit]}, so it may be below zero. We did not guess.`);
    try {
      const value = parseMoney(only?.text ?? "");
      if ((given[which] ?? value) !== value) return refuse(`is ${formatMoney(value)}, but an earlier row gives ${formatMoney(given[which]!)}. We did not pick one.`);
      given[which] = value;
      if (only) amounts.push(only);
    } catch (error) {
      refuse(`${message(error)}.`);
    }
  };
  rows.slice(0, headerAt).forEach((row, i) => {
    if (isBlank(row)) return;
    headings.push(row.filter((c) => c !== "").join(": "));
    const balance = balanceIn(row, true);
    if (balance) readBalanceRow(row, i + 1, balance);
    else if (isDay(row[col.date] ?? "") && [col.debit, col.credit].some((index) => (row[index] ?? "") !== "")) {
      problems.push({ row: i + 1, field: "file", problem: `Row ${i + 1} stands above the header row, with a date and something under Debit or Credit, so it may be a payment. The header row must come first, and every payment after it. We did not skip it.` });
    }
  });

  // The bank lines, and the closing row if there is one.
  const dataRows: { cells: string[]; rowNumber: number }[] = [];
  let closingSeenAt = 0;
  rows.slice(headerAt + 1).forEach((cells, i) => {
    const rowNumber = headerAt + 2 + i;
    if (isBlank(cells)) return;
    const balance = balanceIn(cells);
    if (balance?.which === "closing") {
      readBalanceRow(cells, rowNumber, balance);
      closingSeenAt = rowNumber;
    } else if (closingSeenAt > 0) problems.push({ row: rowNumber, field: "file", problem: `Row ${rowNumber} comes after the closing balance. We did not skip it.` });
    else if (!balance) dataRows.push({ cells, rowNumber });
    else if (dataRows.length > 0) problems.push({ row: rowNumber, field: "balance", problem: `Row ${rowNumber}: the opening balance comes after a payment. We did not guess.` });
    else readBalanceRow(cells, rowNumber, balance);
  });
  const { opening: openingMinor, closing: closingMinor } = given;
  for (const { cells, rowNumber } of dataRows) {
    for (const index of [col.debit, col.credit, col.balance]) if (cells[index]) amounts.push({ rowNumber, index, text: cells[index] });
  }

  // Each row must reach the header's last name, with nothing under a column that has no name, and be as
  // long as the header, unless Excel left empty last columns out of its whole block. When most rows have
  // another length (a bank may end every row, or only the header, with one more comma), all of them must
  // have that one, and something must show that they aren't all one place off: a balance on every row, or a
  // payment where none could stand then, which is under the first of the two amount columns in longer rows
  // and under the second in shorter ones. In shorter rows, anything under the header's last name shows it
  // too: one place off, it would stand under no name. A file's only payment must always be as long as the
  // header.
  type Row = (typeof dataRows)[number];
  const from = header.findIndex((cell) => cell !== "");
  const width = header.length - [...header].reverse().findIndex((cell) => cell !== "");
  const inBlocks = savedInBlocks(text, rows, headerAt);
  const leftShort = ({ cells, rowNumber }: Row): boolean => inBlocks && cells.length < header.length && blockOf(rowNumber - 1) > blockOf(headerAt);
  const compared = dataRows.filter((row) => !leftShort(row));
  const counts = new Map<number, number>();
  for (const { cells } of compared) counts.set(cells.length, (counts.get(cells.length) ?? 0) + 1);
  const most = [...counts].filter(([, count]) => count === Math.max(...counts.values())).map(([cells]) => cells);
  const length = dataRows.length === 1 || most.includes(header.length) ? header.length : (most[0] ?? header.length);
  const likeHeader = length === header.length;
  const alike = compared.filter(({ cells }) => cells.length === length);
  const filled = (index: number) => ({ cells }: Row): boolean => (cells[index] ?? "") !== "";
  const telling = length > header.length ? [Math.min(col.debit, col.credit)] : [Math.max(col.debit, col.credit), width - 1];
  const inPlace = likeHeader || alike.every(filled(col.balance)) || telling.some((index) => alike.some(filled(index)));
  // Beside a Balance column, 100 and 900.50 may be right: the lines are checked against that balance, if
  // the file has another to follow it from, or to.
  const balanceProved = openingMinor !== undefined || closingMinor !== undefined || dataRows.filter(filled(col.balance)).length > 1;
  // A file that writes an amount of 1,000 or more in one cell does not cut its amounts, so 100 beside a
  // branch's number 123 is no piece of one there.
  const cutsNone = amounts.some(({ text: written }) => reads(() => parseMoney(written)) && Math.abs(parseMoney(written)) >= 100_000);
  // A row refused here is not read any further: nothing shows what its cells are.
  const unread = new Set<number>();
  for (const row of dataRows) {
    const { cells, rowNumber } = row;
    const misplaced = (problem: string): void => {
      problems.push({ row: rowNumber, field: "file", problem: `Row ${rowNumber}${problem}` });
      unread.add(rowNumber);
    };
    const split = [col.debit, col.credit].find((index) => (index + 1 !== col.balance || !balanceProved) && isSplitAmount(cells, index, !cutsNone));
    if (split !== undefined) {
      misplaced(`: "${cells[split]}" and the next cell, "${cells[split + 1]}", look like one amount. A comma inside an amount needs quotation marks around the amount. We did not guess.`);
    } else if (!isBlank(cells.slice(width))) {
      misplaced(" has more cells than the header. A comma inside an amount or a description needs quotation marks around it. We did not guess.");
    } else if (cells.some((cell, index) => cell !== "" && index > from && header[index] === "")) {
      misplaced(" has something under a column the header does not name, so its amount may be in the wrong column. We did not guess.");
    } else if (leftShort(row)) continue;
    else if (cells.length < width) misplaced(" has fewer cells than the header. The file may be cut off, or a comma may be missing.");
    else if (cells.length !== length || !inPlace) {
      misplaced(` does not have as many cells as ${likeHeader || !inPlace ? "the header" : "the other rows"}, so its amount may be in the wrong column. We did not guess.`);
    }
  }
  // A file that stops inside its last amount: no line break follows it, and it lacks the two decimals that
  // every other amount has. Where some other amount lacks them too, nothing shows a cut.
  const hasDecimals = (amount: { text: string }): boolean => /\.\d\d$/.test(amount.text);
  const end = amounts.find(({ rowNumber, index }) => rowNumber === rows.length && index === rows[rowNumber - 1]!.length - 1);
  const others = amounts.filter((amount) => amount !== end);
  if (end && /[\d.]$/.test(text) && !unread.has(end.rowNumber) && !hasDecimals(end) && others.length > 0 && others.every(hasDecimals)) {
    problems.push({
      row: end.rowNumber,
      field: "file",
      problem: `Row ${end.rowNumber} is the file's last, and it stops at "${end.text}", without the two decimals every other amount has and with no line break after it, so the file may be cut off there. Get the file again, or, if the amount is right, write it with its two decimals. We did not guess.`,
    });
    unread.add(end.rowNumber);
  }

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
    if (unread.has(rowNumber)) continue;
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

  // Balances: each must follow from the one before. A broken chain means a row is missing or changed, or,
  // when every balance follows from the row below it, that the newest payment comes first.
  if (problems.length === 0) {
    const chain = (inOrder: BankLine[]): { running: Minor | undefined; broken: { line: BankLine; expected: Minor }[] } => {
      let running = openingMinor;
      const broken: { line: BankLine; expected: Minor }[] = [];
      for (const line of inOrder) {
        if (running !== undefined) running += line.direction === "in" ? line.amountMinor : -line.amountMinor;
        if (line.balanceMinor === undefined) continue;
        if (running !== undefined && line.balanceMinor !== running) broken.push({ line, expected: running });
        running = line.balanceMinor;
      }
      return { running, broken };
    };
    const rowOf = (line: BankLine): number => dataRows[line.row - 1]!.rowNumber;
    const { running, broken } = chain(lines);
    if (broken.length > 0 && chain([...lines].reverse()).broken.length === 0) {
      problems.push({
        row: rowOf(broken[0]!.line),
        field: "balance",
        problem: "This file lists the newest payment first, and its balances can be checked only from the oldest to the newest. Export it again with the oldest payment first. We changed nothing.",
      });
      return { ok: false, problems };
    }
    for (const { line, expected } of broken) {
      problems.push({
        row: rowOf(line),
        field: "balance",
        problem: `Row ${rowOf(line)} shows a balance of ${formatMoney(line.balanceMinor!)}. From the rows before it, the balance should be ${formatMoney(expected)}. A row may be missing or changed.`,
      });
    }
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
