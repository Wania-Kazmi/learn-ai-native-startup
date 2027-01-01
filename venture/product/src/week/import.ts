// Importing one week's bank export, a CSV file (spec.md, sections 1 and 2; my review desk's spec,
// section 5, whose importer this follows). The import is strict on purpose: it never skips, repairs
// or merges a row. One row it can't read refuses the whole file, naming the row (the file's own line
// number) and the column, because after a skipped row the totals could no longer be proved.
//
// - Layout: optional heading rows, a header row with Date, Description, Debit and Credit (and maybe
//   Balance), each named once, one row per bank line, and an optional closing row. A row whose first cell
//   or description says "Opening balance" or "Closing balance" gives that balance, and is never a payment.
//   A payment above the header row is refused, not skipped.
// - Every bank line's row has as many cells as the header (commas at the end aside, when every row has
//   them and a payment shows that they are at the end, and Excel's shorter blocks: savedInBlocks), and a
//   quotation mark stands only around a cell or doubled inside one. Otherwise a missing mark or comma
//   could turn 1,500.00 into 1.00, a payment out into one in, or two payments into one, and the totals,
//   added up from what was read, would still agree.
// - A bank line has a date inside the week, words, and exactly one of a debit or a credit, above
//   zero: a row with anything in both columns, 0.00 included, is refused. An amount with more digits
//   before the point than the builder's records hold (src/money.ts) is refused too.
// - Dates: 2026-12-14 is read as written. 14/12/2026 is read only when the order of day and month is
//   proved by some row, or the caller says it; the import never guesses, not even from the week. When
//   that is all it needs, the refusal says so (`asks`), and the builder's page asks which comes first.
// - Balances: each row's balance, and the closing balance, must follow from the opening balance and
//   the lines, read down the file. A file that lists the newest payment first is refused, saying so, and
//   so is one with a balance below zero, which isn't read yet.
// - Twin rows (the same date, words, direction and amount) are both kept; the later one gets a notice.
// - The control totals are added up once, here, and never change afterwards.
import { add, fromMinor, isLineAmount, LINE_WHOLE_DIGITS, money, toMinor, type Money } from "../money";
import { amountValue } from "./amounts";
import { dayOf, inWeek, isIsoDay, isIsoWeek } from "./dates";
import { importFingerprint } from "./fingerprint";
import { notKeptAt } from "./text";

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

// `asks`: which comes first in the file's dates, the day or the month, is all the import still needs.
export type ImportResult = { ok: true; export: BankExport } | { ok: false; problems: ImportProblem[]; asks?: "date-order" };

export const DATE_ORDERS = ["day-first", "month-first"] as const;
export type DateOrder = (typeof DATE_ORDERS)[number];

export interface ImportOptions {
	fileName: string;
	week: string;
	currency: string;
	dateOrder?: DateOrder;
}

// Splits CSV text into rows of cells. Handles quoted cells such as "250,000.00", and "" for a quote.
// A quotation mark or a line break anywhere it can't be read one way is told to `refuse`, with its row.
export function parseCsv(text: string, refuse: (row: number, words: string) => void): string[][] {
	const rows: string[][] = [];
	let row: string[] = [];
	let cell = "";
	// Where the reading is in its cell: before any word, in one written plainly, or inside or after the
	// quotation marks around one.
	let place: "start" | "plain" | "quoted" | "closed" = "start";
	let faulty = 0;
	const fault = (words: string) => {
		const at = rows.length + 1;
		if (faulty !== at) refuse(at, `Row ${at}: ${words}`);
		faulty = at;
	};
	const endCell = () => {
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
			} else if (ch === "\n" || ch === "\r") fault("a cell in quotation marks runs over more than one line, so a payment may be hidden in it. Nothing was merged.");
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
			if (ch === '"') fault("a quotation mark stands in the middle of a cell. Nothing was guessed.");
			else if (place === "closed") fault("there are words after a closing quotation mark. Nothing was guessed.");
			place = "plain";
			cell += ch;
		}
	}
	if (place === "quoted") fault("a quotation mark is opened and never closed. Nothing was guessed.");
	if (cell.length > 0 || row.length > 0) {
		row.push(cell.trim());
		rows.push(row);
	}
	return rows;
}

const blank = (row: readonly string[]): boolean => row.every((cell) => cell === "");

// Excel saves a CSV in blocks of 16 rows, and leaves a block's last columns out when no row of it fills
// them (Microsoft's article 77295), so a whole block after the header's can be shorter than the header.
// A file is read as saved that way only when every row of the header's own block is as long as the header,
// every later block is even, with its last column filled in some row, and the file ends with a line break:
// a missing comma or a file cut off breaks that.
const BLOCK_ROWS = 16;
const blockOf = (row: number) => Math.floor(row / BLOCK_ROWS);
function savedInBlocks(text: string, rows: readonly (readonly string[])[], headerAt: number): boolean {
	const own = blockOf(headerAt) * BLOCK_ROWS;
	if (!/[\r\n]$/.test(text) || rows.slice(own, own + BLOCK_ROWS).some((row) => row.length !== rows[headerAt]!.length)) return false;
	for (let at = own + BLOCK_ROWS; at < rows.length; at += BLOCK_ROWS) {
		const block = rows.slice(at, at + BLOCK_ROWS);
		const length = block[0]?.length ?? 0;
		if (block.some((row) => row.length !== length) || (length > 1 && block.every((row) => row[length - 1] === ""))) return false;
	}
	return true;
}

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

// True for a cell that may be a day, whichever comes first in it, the day or the month.
const isDay = (text: string): boolean => readDay(text, "day-first") !== undefined || readDay(text, "month-first") !== undefined;

// True when the cells from `index` on, joined with commas, are one amount, such as 1 and 500.00: an amount
// whose comma isn't inside quotation marks is split into cells that way. A cell with a comma of its own was
// inside quotation marks, so it is no piece of one. Whole pieces, such as 1 and 500, count when `whole` says so.
const isSplitAmount = (cells: readonly string[], index: number, whole: boolean): boolean =>
	[2, 3, 4].some((count) => {
		const parts = cells.slice(index, index + count);
		return parts.length === count && !parts.some((part) => part.includes(",")) && (whole || parts.at(-1)!.includes(".")) && amountValue(parts.join(",")) !== undefined;
	});

// The names a bank gives the rows that hold a balance.
const BALANCE_NAMES = {
	opening: ["opening balance", "balance brought forward", "brought forward", "balance b/f", "b/f"],
	closing: ["closing balance", "balance carried forward", "carried forward", "balance c/f", "c/f"],
};

// What to say of a balance that can't be read: one below zero is an amount, but isn't read yet.
const unreadBalance = (text: string): string =>
	/^[-\u2212(]|-$/.test(text) && /\d/.test(text)
		? `"${text}" is below zero, and Ledger Desk can't read an account below zero yet. Nothing was guessed.`
		: `"${text}" isn't an amount.`;

const isHeader = (row: readonly string[]): boolean => row.some((cell) => reads(cell, "date")) && row.some((cell) => reads(cell, "description"));

// What a file's cells are separated by, when its header row can be found only with that mark.
function otherMark(text: string): string | undefined {
	const lines = text.replaceAll('"', "").split(/[\r\n]+/);
	const found = (mark: string) => lines.some((line) => isHeader(line.split(mark)));
	return found(",") ? undefined : found(";") ? "semicolons" : found("\t") ? "tabs" : undefined;
}

// How many of a file's faults a refusal names; the rest are counted. A file bad in every row would
// otherwise make a reason many times its own size, and the bank feed's record keeps the reason.
const MOST_PROBLEMS = 20;

export function importBankCsv(text: string, options: ImportOptions): ImportResult {
	const problems: ImportProblem[] = [];
	let faults = 0;
	const refuse = (row: number, field: string, words: string) => {
		faults += 1;
		if (faults <= MOST_PROBLEMS) problems.push({ row, field, text: words });
	};
	const refused = (): ImportResult & { ok: false } => ({
		ok: false,
		problems: faults > MOST_PROBLEMS ? [...problems, { row: 0, field: "file", text: `And ${faults - MOST_PROBLEMS} more like these.` }] : problems,
	});
	if (!isIsoWeek(options.week)) return { ok: false, problems: [{ row: 0, field: "week", text: `${options.week} isn't a week such as 2026-W51.` }] };
	const mark = otherMark(text);
	if (mark) return { ok: false, problems: [{ row: 0, field: "file", text: `This file's cells are separated by ${mark}, not by commas. Save it as a CSV file with commas, and load that one.` }] };
	const odd = notKeptAt(text);
	if (odd !== undefined) {
		const row = text.slice(0, odd).split(/\r\n|\r|\n/).length;
		return { ok: false, problems: [{ row, field: "file", text: `Row ${row} holds a character that isn't text, so it can't be kept as the bank wrote it. Open the file in a spreadsheet, save it as a CSV file again, and load that one. Nothing was changed.` }] };
	}
	const rows = parseCsv(text, (row, words) => refuse(row, "file", words));
	// Past a mark out of place, the rows aren't the file's own any more: nothing else is worth saying.
	if (faults > 0) return refused();

	const headerAt = rows.findIndex(isHeader);
	if (headerAt < 0) {
		return { ok: false, problems: [{ row: 0, field: "file", text: "This bank file has no header row with Date, Description, Debit and Credit." }] };
	}
	const header = rows[headerAt]!;
	const column = (name: string) => header.findIndex((cell) => reads(cell, name));
	const at = { date: column("date"), words: column("description"), debit: column("debit"), credit: column("credit"), balance: column("balance") };
	if (at.debit < 0 || at.credit < 0) {
		return { ok: false, problems: [{ row: headerAt + 1, field: "file", text: "The header row needs a Debit column and a Credit column." }] };
	}
	const twice = ["Date", "Description", "Debit", "Credit", "Balance"].find((wanted) => header.filter((cell) => reads(cell, wanted.toLowerCase())).length > 1);
	if (twice) {
		return { ok: false, problems: [{ row: headerAt + 1, field: "file", text: `The header row names ${twice} more than once, so nothing shows which column to read. Nothing was guessed.` }] };
	}
	const name = (index: number) => header[index] ?? "";

	// Every amount as the file writes it, with its place.
	const amounts: { rowNumber: number; index: number; text: string }[] = [];
	const given: { opening?: string; closing?: string } = {};
	// Which balance a row holds, if any, and the cell that says so: its first, or its description. Above the
	// header only a row with a day, written like the payments, has a description.
	const balanceIn = (row: readonly string[], above = false) => {
		const places = above && !isDay(row[at.date] ?? "") ? [0] : [0, at.words];
		for (const which of ["opening", "closing"] as const) {
			const named = places.find((index) => BALANCE_NAMES[which].some((name) => reads(row[index], name)));
			if (named !== undefined) return { which, named };
		}
		return undefined;
	};
	const balanceRow = (row: readonly string[], rowNumber: number, { which, named }: { which: "opening" | "closing"; named: number }) => {
		// The row's one amount, wherever it stands: beside the row's name, or under one of the file's columns.
		// A day is none: the row may have more than one, such as a value date.
		const filled = row.flatMap((text, index) => (text === "" || index === named || isDay(text) ? [] : [{ rowNumber, index, text }]));
		const only = filled[0];
		const value = amountValue(only?.text ?? "");
		const says = `Row ${rowNumber}: the ${which} balance`;
		if (filled.length > 1) refuse(rowNumber, "Balance", `${says} must be one amount, but this row has ${filled.length} filled cells after its name. A comma inside an amount needs quotation marks around the amount.`);
		else if (!only || value === undefined) refuse(rowNumber, "Balance", `${says} ${unreadBalance(only?.text ?? "")}`);
		else if (named > 0 && only.index === at.debit) refuse(rowNumber, "Balance", `${says} stands under ${name(at.debit)}, so it may be below zero, and Ledger Desk can't read an account below zero yet. Nothing was guessed.`);
		else if ((given[which] ?? value) !== value) refuse(rowNumber, "Balance", `${says} is ${value}, but an earlier row gives ${given[which]}. Nothing was picked.`);
		else {
			given[which] = value;
			amounts.push(only);
		}
	};
	rows.slice(0, headerAt).forEach((row, index) => {
		const balance = balanceIn(row, true);
		if (balance) balanceRow(row, index + 1, balance);
		else if (isDay(row[at.date] ?? "") && [at.debit, at.credit].some((column) => (row[column] ?? "") !== "")) {
			refuse(index + 1, "file", `Row ${index + 1} stands above the header row, with a date and something under Debit or Credit, so it may be a payment. The header row must come first, and every payment after it. Nothing was skipped.`);
		}
	});

	const data: { cells: string[]; rowNumber: number }[] = [];
	let closingAt = 0;
	rows.slice(headerAt + 1).forEach((cells, index) => {
		const rowNumber = headerAt + 2 + index;
		if (blank(cells)) return;
		const balance = balanceIn(cells);
		if (balance?.which === "closing") {
			balanceRow(cells, rowNumber, balance);
			closingAt = rowNumber;
		} else if (closingAt > 0) refuse(rowNumber, "file", `Row ${rowNumber} comes after the closing balance. Nothing was skipped.`);
		else if (!balance) data.push({ cells, rowNumber });
		else if (data.length > 0) refuse(rowNumber, "Balance", `Row ${rowNumber}: the opening balance comes after a payment. Nothing was guessed.`);
		else balanceRow(cells, rowNumber, balance);
	});
	const { opening, closing } = given;
	for (const { cells, rowNumber } of data) {
		for (const index of [at.debit, at.credit, at.balance]) if (cells[index]) amounts.push({ rowNumber, index, text: cells[index] });
	}

	// Each row must reach the header's last name, with nothing under a column that has no name, and be as
	// long as the header, unless Excel left empty last columns out of its whole block. When most rows have
	// another length (a bank may end every row, or only the header, with one more comma), all of them must
	// have that one, and something must show that they aren't all one place off: a balance on every row, or a
	// payment where none could stand then, which is under the first of the two amount columns in longer rows
	// and under the second in shorter ones. In shorter rows, anything under the header's last name shows it
	// too: one place off, it would stand under no name. A file's only payment must always be as long as the
	// header.
	const from = header.findIndex((cell) => cell !== "");
	const width = header.length - [...header].reverse().findIndex((cell) => cell !== "");
	const inBlocks = savedInBlocks(text, rows, headerAt);
	const leftShort = ({ cells, rowNumber }: { cells: string[]; rowNumber: number }) => inBlocks && cells.length < header.length && blockOf(rowNumber - 1) > blockOf(headerAt);
	const compared = data.filter((row) => !leftShort(row));
	const counts = new Map<number, number>();
	for (const { cells } of compared) counts.set(cells.length, (counts.get(cells.length) ?? 0) + 1);
	const most = [...counts].filter(([, count]) => count === Math.max(...counts.values())).map(([cells]) => cells);
	const length = data.length === 1 || most.includes(header.length) ? header.length : (most[0] ?? header.length);
	const likeHeader = length === header.length;
	const alike = compared.filter(({ cells }) => cells.length === length);
	const filled = (index: number) => ({ cells }: { cells: string[] }) => (cells[index] ?? "") !== "";
	const telling = length > header.length ? [Math.min(at.debit, at.credit)] : [Math.max(at.debit, at.credit), width - 1];
	const inPlace = likeHeader || alike.every(filled(at.balance)) || telling.some((index) => alike.some(filled(index)));
	// Beside a Balance column, 100 and 900.50 may be right: the lines are checked against that balance, if
	// the file has another to follow it from, or to.
	const balanceProved = opening !== undefined || closing !== undefined || data.filter(filled(at.balance)).length > 1;
	// A file that writes an amount of 1,000 or more in one cell doesn't cut its amounts, so 100 beside a
	// branch's number 123 is no piece of one there.
	const cutsNone = amounts.some(({ text }) => toMinor(money(amountValue(text) ?? "0.00", "XXX")) >= 100_000n);
	// A row refused here isn't read any further: nothing shows what its cells are.
	const unread = new Set<number>();
	for (const { cells, rowNumber } of data) {
		const before = faults;
		const split = [at.debit, at.credit].find((index) => (index + 1 !== at.balance || !balanceProved) && isSplitAmount(cells, index, !cutsNone));
		if (split !== undefined) {
			refuse(rowNumber, name(split), `Row ${rowNumber}: "${cells[split]}" and the next cell, "${cells[split + 1]}", look like one amount. A comma inside an amount needs quotation marks around the amount. Nothing was guessed.`);
		} else if (!blank(cells.slice(width))) {
			refuse(rowNumber, "file", `Row ${rowNumber} has more cells than the header. A comma inside an amount or a description needs quotation marks around it. Nothing was guessed.`);
		} else if (cells.some((cell, index) => cell !== "" && index > from && header[index] === "")) {
			refuse(rowNumber, "file", `Row ${rowNumber} has something under a column the header doesn't name, so its amount may be in the wrong column. Nothing was guessed.`);
		} else if (leftShort({ cells, rowNumber })) continue;
		else if (cells.length < width) {
			refuse(rowNumber, "file", `Row ${rowNumber} has fewer cells than the header. The file may be cut off, or a comma may be missing.`);
		} else if (cells.length !== length || !inPlace) {
			refuse(rowNumber, "file", `Row ${rowNumber} doesn't have as many cells as ${likeHeader || !inPlace ? "the header" : "the other rows"}, so its amount may be in the wrong column. Nothing was guessed.`);
		}
		if (faults > before) unread.add(rowNumber);
	}
	// A file that stops inside its last amount: no line break follows it, and it lacks the two decimals that
	// every other amount has. Where some other amount lacks them too, nothing shows a cut.
	const whole = ({ text: written }: { text: string }) => /\.\d\d$/.test(written);
	const end = amounts.find(({ rowNumber, index }) => rowNumber === rows.length && index === rows[rowNumber - 1]!.length - 1);
	const others = amounts.filter((amount) => amount !== end);
	if (end && /[\d.]$/.test(text) && !unread.has(end.rowNumber) && !whole(end) && others.length > 0 && others.every(whole)) {
		refuse(end.rowNumber, name(end.index), `Row ${end.rowNumber} is the file's last, and it stops at "${end.text}", without the two decimals every other amount has and with no line break after it, so the file may be cut off there. Get the file again, or, if the amount is right, write it with its two decimals. Nothing was guessed.`);
		unread.add(end.rowNumber);
	}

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
	let orderAsked = 0;
	for (const { cells, rowNumber } of data) {
		if (unread.has(rowNumber)) continue;
		const before = faults;
		const dateText = (cells[at.date] ?? "").trim();
		const date = readDay(dateText, order);
		if (date === undefined) {
			const twoWays = NUMERIC_DATE.test(dateText) && order === undefined;
			if (twoWays) orderAsked += 1;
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
			if (balance === undefined) refuse(rowNumber, name(at.balance), `Row ${rowNumber}: the balance ${unreadBalance(balanceText)}`);
		}

		if (faults > before || date === undefined || amount === undefined) continue;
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
	if (faults === 0 && lines.length === 0) refuse(0, "file", "This bank file has no bank lines in it.");
	if (faults > 0) return { ...refused(), ...(faults === orderAsked ? { asks: "date-order" as const } : {}) };

	const currency = options.currency;
	let moneyOut: Money = money("0.00", currency);
	let moneyIn: Money = money("0.00", currency);
	for (const line of lines) {
		if (line.direction === "out") moneyOut = add(moneyOut, money(line.amount, currency));
		else moneyIn = add(moneyIn, money(line.amount, currency));
	}

	// Each balance must follow from the one before it: a broken chain means a row is missing or changed,
	// or, when every balance follows from the row below it, that the newest payment comes first.
	const moves = lines.map((line, index) => {
		const moved = toMinor(money(line.amount, currency));
		const shown = balances[index];
		return { index, moved: line.direction === "in" ? moved : -moved, shown: shown === undefined ? undefined : toMinor(money(shown, currency)) };
	});
	const chain = (steps: typeof moves) => {
		let running = opening === undefined ? undefined : toMinor(money(opening, currency));
		const broken: number[] = [];
		for (const { index, moved, shown } of steps) {
			if (running !== undefined) running += moved;
			if (shown === undefined) continue;
			if (running !== undefined && shown !== running) broken.push(index);
			running = shown;
		}
		return { running, broken };
	};
	const { running, broken } = chain(moves);
	if (broken.length > 0 && chain([...moves].reverse()).broken.length === 0) {
		const rowNumber = data[broken[0]!]!.rowNumber;
		refuse(rowNumber, name(at.balance), "This file lists the newest payment first, and its balances can be checked only from the oldest to the newest. Export it again with the oldest payment first. Nothing was changed.");
		return refused();
	}
	for (const index of broken) {
		const rowNumber = data[index]!.rowNumber;
		refuse(rowNumber, name(at.balance), `Row ${rowNumber} shows a balance of ${balances[index]}, but the rows before it give another. A row may be missing or changed.`);
	}
	if (closing !== undefined && running !== undefined && running !== toMinor(money(closing, currency))) {
		const shown = running < 0n ? `-${fromMinor(-running, currency).amount}` : fromMinor(running, currency).amount;
		refuse(closingAt, "Balance", `The closing balance is ${closing}, but the opening balance and the lines give ${shown}. A row may be missing or changed.`);
	}
	if (faults > 0) return refused();

	const notices = [...twinsOf(lines)].map(([line, first]) => ({ line, text: `Looks the same as line ${first}.` }));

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

// How a line looks to a person: two that look the same differ only in their IDs.
export const lookOf = ({ date, words, direction, amount }: BankLine) => `${date}|${words}|${direction}|${amount}`;

// Each line that looks the same as an earlier one of its week, and that earlier line. Both are kept: a
// builder may pay the same amount twice in a day.
export function twinsOf(lines: readonly BankLine[]): Map<string, string> {
	const first = new Map<string, string>();
	const twins = new Map<string, string>();
	for (const line of lines) {
		const key = lookOf(line);
		const earlier = first.get(key);
		if (earlier === undefined) first.set(key, line.id);
		else twins.set(line.id, earlier);
	}
	return twins;
}

// Which one each is, of those that look the same, by its ID: "2 of 3 that look the same". One that looks like
// no other isn't in it.
export function whichAlike(each: readonly (readonly [id: string, looks: string])[]): Map<string, string> {
	const same = new Map<string, string[]>();
	for (const [id, looks] of each) same.set(looks, [...(same.get(looks) ?? []), id]);
	const which = new Map<string, string>();
	for (const ids of same.values()) if (ids.length > 1) ids.forEach((id, at) => void which.set(id, `${at + 1} of ${ids.length} that look the same`));
	return which;
}
