// Importing one week's bank export, a CSV file (spec.md, sections 1 and 2; my review desk's spec,
// section 5, whose importer this follows). The import is strict on purpose: it never skips, repairs
// or merges a row. One row it can't read refuses the whole file, naming the row (the file's own line
// number) and the column, because after a skipped row the totals could no longer be proved.
//
// - Layout: optional heading rows, a header row with Date, Description, Debit and Credit (and maybe
//   Balance), one row per bank line, and an optional closing row. "Opening balance" and "Closing
//   balance" rows give the balances.
// - A bank line has a date inside the week, words, and exactly one of a debit or a credit, above
//   zero: a row with anything in both columns, 0.00 included, is refused. An amount with more digits
//   before the point than the builder's records hold (src/money.ts) is refused too.
// - Dates: 2026-12-14 is read as written. 14/12/2026 is read only when the order of day and month is
//   proved by some row, or the caller says it; the import never guesses, not even from the week.
// - Balances: each row's balance, and the closing balance, must follow from the opening balance and
//   the lines.
// - Twin rows (the same date, words, direction and amount) are both kept; the later one gets a notice.
// - The control totals are added up once, here, and never change afterwards.
import { add, fromMinor, isLineAmount, LINE_WHOLE_DIGITS, money, toMinor, type Money } from "../money";
import { amountValue } from "./amounts";
import { dayOf, inWeek, isIsoDay, isIsoWeek } from "./dates";
import { importFingerprint } from "./fingerprint";

export type Direction = "in" | "out";

export interface BankLine {
	id: string;
	date: string;
	words: string;
	direction: Direction;
	amount: string;
	currency: string;
}

export interface Control {
	count: number;
	moneyOut: string;
	moneyIn: string;
	currency: string;
}

export interface BankExport {
	week: string;
	fileName: string;
	lines: BankLine[];
	control: Control;
	opening?: string;
	closing?: string;
	notices: { line: string; text: string }[];
	fingerprint: string;
}

export interface ImportProblem {
	row: number;
	field: string;
	text: string;
}

export type ImportResult = { ok: true; export: BankExport } | { ok: false; problems: ImportProblem[] };

export type DateOrder = "day-first" | "month-first";

export interface ImportOptions {
	fileName: string;
	week: string;
	currency: string;
	dateOrder?: DateOrder;
}

// Splits CSV text into rows of cells. Handles quoted cells such as "250,000.00", and "" for a quote.
export function parseCsv(text: string): string[][] {
	const rows: string[][] = [];
	let row: string[] = [];
	let cell = "";
	let quoted = false;
	for (let i = 0; i < text.length; i += 1) {
		const ch = text[i]!;
		if (quoted) {
			if (ch === '"') {
				if (text[i + 1] === '"') {
					cell += '"';
					i += 1;
				} else quoted = false;
			} else cell += ch;
		} else if (ch === '"') quoted = true;
		else if (ch === ",") {
			row.push(cell.trim());
			cell = "";
		} else if (ch === "\n" || ch === "\r") {
			if (ch === "\r" && text[i + 1] === "\n") i += 1;
			row.push(cell.trim());
			rows.push(row);
			row = [];
			cell = "";
		} else cell += ch;
	}
	if (cell.length > 0 || row.length > 0) {
		row.push(cell.trim());
		rows.push(row);
	}
	return rows;
}

const blank = (row: readonly string[]): boolean => row.every((cell) => cell === "");
const reads = (cell: string | undefined, word: string): boolean => (cell ?? "").trim().toLowerCase() === word;

const NUMERIC_DATE = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/;
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

// Which comes first in the file's numeric dates. Some date with a number above 12 proves it.
function provedOrder(dates: readonly string[]): { order?: DateOrder; contradiction: boolean } {
	let dayFirst = false;
	let monthFirst = false;
	for (const text of dates) {
		const match = NUMERIC_DATE.exec(text);
		if (!match) continue;
		if (Number(match[1]) > 12) dayFirst = true;
		if (Number(match[2]) > 12) monthFirst = true;
	}
	if (dayFirst && monthFirst) return { contradiction: true };
	if (dayFirst) return { order: "day-first", contradiction: false };
	if (monthFirst) return { order: "month-first", contradiction: false };
	return { contradiction: false };
}

// A day as written, or undefined when it can't be read. Numeric dates need the order.
function readDay(text: string, order: DateOrder | undefined): string | undefined {
	const trimmed = text.trim();
	if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return isIsoDay(trimmed) ? trimmed : undefined;
	const numeric = NUMERIC_DATE.exec(trimmed);
	if (numeric) {
		if (!order) return undefined;
		const [day, month] = order === "day-first" ? [numeric[1]!, numeric[2]!] : [numeric[2]!, numeric[1]!];
		return dayOf(Number(numeric[3]), Number(month), Number(day));
	}
	const named = /^(\d{1,2})[ -]([A-Za-z]{3})[A-Za-z]*[ -](\d{4})$/.exec(trimmed);
	if (named) {
		const month = MONTHS.indexOf(named[2]!.toLowerCase()) + 1;
		if (month > 0) return dayOf(Number(named[3]), month, Number(named[1]));
	}
	return undefined;
}

// A bank's amount: above zero, at most two decimals, grouped or not. Its value, with two decimals.
function readAmount(text: string): string | undefined {
	const value = amountValue(text.trim());
	if (value === undefined || toMinor(money(value, "XXX")) === 0n) return undefined;
	return value;
}

export function importBankCsv(text: string, options: ImportOptions): ImportResult {
	const problems: ImportProblem[] = [];
	const refuse = (row: number, field: string, words: string) => problems.push({ row, field, text: words });
	if (!isIsoWeek(options.week)) return { ok: false, problems: [{ row: 0, field: "week", text: `${options.week} isn't a week such as 2026-W51.` }] };
	const rows = parseCsv(text);

	const headerAt = rows.findIndex((row) => row.some((cell) => reads(cell, "date")) && row.some((cell) => reads(cell, "description")));
	if (headerAt < 0) {
		return { ok: false, problems: [{ row: 0, field: "file", text: "This bank file has no header row with Date, Description, Debit and Credit." }] };
	}
	const header = rows[headerAt]!;
	const column = (name: string) => header.findIndex((cell) => reads(cell, name));
	const at = { date: column("date"), words: column("description"), debit: column("debit"), credit: column("credit"), balance: column("balance") };
	if (at.debit < 0 || at.credit < 0) {
		return { ok: false, problems: [{ row: headerAt + 1, field: "file", text: "The header row needs a Debit column and a Credit column." }] };
	}
	const name = (index: number) => header[index] ?? "";

	let opening: string | undefined;
	let closing: string | undefined;
	const balanceRow = (row: readonly string[], rowNumber: number, which: "opening" | "closing") => {
		const value = amountValue((row[1] ?? "").trim());
		if (value === undefined) refuse(rowNumber, "Balance", `Row ${rowNumber}: the ${which} balance "${row[1] ?? ""}" isn't an amount.`);
		else if (which === "opening") opening = value;
		else closing = value;
	};
	rows.slice(0, headerAt).forEach((row, index) => {
		if (reads(row[0], "opening balance")) balanceRow(row, index + 1, "opening");
		if (reads(row[0], "closing balance")) balanceRow(row, index + 1, "closing");
	});

	const data: { cells: string[]; rowNumber: number }[] = [];
	let closingAt = 0;
	rows.slice(headerAt + 1).forEach((cells, index) => {
		const rowNumber = headerAt + 2 + index;
		if (blank(cells)) return;
		if (reads(cells[0], "closing balance")) {
			balanceRow(cells, rowNumber, "closing");
			closingAt = rowNumber;
			return;
		}
		if (closingAt > 0) {
			refuse(rowNumber, "file", `Row ${rowNumber} comes after the closing balance. Nothing was skipped.`);
			return;
		}
		data.push({ cells, rowNumber });
	});

	const proof = provedOrder(data.map((row) => (row.cells[at.date] ?? "").trim()));
	let order = proof.order ?? options.dateOrder;
	if (proof.contradiction) {
		refuse(data[0]?.rowNumber ?? 0, name(at.date), "Some dates in this file have the day first and some the month first. Nothing was guessed.");
		order = undefined;
	} else if (proof.order && options.dateOrder && proof.order !== options.dateOrder) {
		refuse(data[0]?.rowNumber ?? 0, name(at.date), "The dates in this file don't fit the order given for day and month.");
	}

	const lines: BankLine[] = [];
	const balances: (string | undefined)[] = [];
	for (const { cells, rowNumber } of data) {
		const before = problems.length;
		const dateText = (cells[at.date] ?? "").trim();
		const date = readDay(dateText, order);
		if (date === undefined) {
			const twoWays = NUMERIC_DATE.test(dateText) && order === undefined;
			refuse(
				rowNumber,
				name(at.date),
				twoWays
					? `Row ${rowNumber}: "${dateText}" can be read two ways. Say which comes first in this file, the day or the month. Nothing was guessed.`
					: `Row ${rowNumber}: "${dateText}" isn't a date that can be read.`,
			);
		} else if (!inWeek(date, options.week)) {
			refuse(rowNumber, name(at.date), `Row ${rowNumber}: ${date} isn't in the week ${options.week}.`);
		}

		const words = (cells[at.words] ?? "").trim();
		if (words === "") refuse(rowNumber, name(at.words), `Row ${rowNumber} has no description. Nothing was skipped.`);

		const debit = (cells[at.debit] ?? "").trim();
		const credit = (cells[at.credit] ?? "").trim();
		let amount: string | undefined;
		if (debit !== "" && credit !== "") refuse(rowNumber, name(at.debit), `Row ${rowNumber} has both money out and money in. Nothing was picked.`);
		else if (debit === "" && credit === "") refuse(rowNumber, name(at.debit), `Row ${rowNumber} has no amount. Nothing was skipped.`);
		else {
			const column = debit !== "" ? at.debit : at.credit;
			const read = readAmount(debit !== "" ? debit : credit);
			if (read === undefined) {
				refuse(rowNumber, name(column), `Row ${rowNumber}: "${debit || credit}" isn't an amount above zero with at most two decimals.`);
			} else if (!isLineAmount(read)) {
				refuse(rowNumber, name(column), `Row ${rowNumber}: "${debit || credit}" has more than ${LINE_WHOLE_DIGITS} digits before the point, more than one bank line can hold.`);
			} else amount = read;
		}

		let balance: string | undefined;
		const balanceText = at.balance >= 0 ? (cells[at.balance] ?? "").trim() : "";
		if (balanceText !== "") {
			balance = amountValue(balanceText);
			if (balance === undefined) refuse(rowNumber, name(at.balance), `Row ${rowNumber}: the balance "${balanceText}" isn't an amount.`);
		}

		if (problems.length > before || date === undefined || amount === undefined) continue;
		lines.push({
			id: `L${String(lines.length + 1).padStart(2, "0")}`,
			date,
			words,
			direction: debit !== "" ? "out" : "in",
			amount,
			currency: options.currency,
		});
		balances.push(balance);
	}
	if (problems.length === 0 && lines.length === 0) refuse(0, "file", "This bank file has no bank lines in it.");
	if (problems.length > 0) return { ok: false, problems };

	const currency = options.currency;
	let moneyOut: Money = money("0.00", currency);
	let moneyIn: Money = money("0.00", currency);
	for (const line of lines) {
		if (line.direction === "out") moneyOut = add(moneyOut, money(line.amount, currency));
		else moneyIn = add(moneyIn, money(line.amount, currency));
	}

	// Each balance must follow from the one before it: a broken chain means a row is missing or changed.
	let running = opening === undefined ? undefined : toMinor(money(opening, currency));
	lines.forEach((line, index) => {
		const moved = toMinor(money(line.amount, currency));
		if (running !== undefined) running += line.direction === "in" ? moved : -moved;
		const shown = balances[index];
		if (shown === undefined) return;
		const shownMinor = toMinor(money(shown, currency));
		if (running !== undefined && shownMinor !== running) {
			const rowNumber = data[index]!.rowNumber;
			refuse(rowNumber, name(at.balance), `Row ${rowNumber} shows a balance of ${shown}, but the rows before it give another. A row may be missing or changed.`);
		}
		running = shownMinor;
	});
	if (closing !== undefined && running !== undefined && running !== toMinor(money(closing, currency))) {
		const shown = running < 0n ? `-${fromMinor(-running, currency).amount}` : fromMinor(running, currency).amount;
		refuse(closingAt, "Balance", `The closing balance is ${closing}, but the opening balance and the lines give ${shown}. A row may be missing or changed.`);
	}
	if (problems.length > 0) return { ok: false, problems };

	const notices: { line: string; text: string }[] = [];
	const seen = new Map<string, string>();
	for (const line of lines) {
		const key = `${line.date}|${line.words}|${line.direction}|${line.amount}`;
		const first = seen.get(key);
		if (first === undefined) seen.set(key, line.id);
		else notices.push({ line: line.id, text: `Looks the same as line ${first}.` });
	}

	const result: BankExport = {
		week: options.week,
		fileName: options.fileName,
		lines,
		control: { count: lines.length, moneyOut: moneyOut.amount, moneyIn: moneyIn.amount, currency },
		notices,
		fingerprint: importFingerprint(lines),
	};
	if (opening !== undefined) result.opening = opening;
	if (closing !== undefined) result.closing = closing;
	return { ok: true, export: result };
}
