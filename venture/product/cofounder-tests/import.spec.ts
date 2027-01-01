// My co-founder's tests, from its review of 31 December 2026: a bank file that isn't written as a CSV
// file should be. Read on anyway, a stray quotation mark or a missing one makes two payments one, or
// 1,500.00 into 1.00, and the totals still look right, because they are added up from what was read.
// So the whole file is refused, naming the row (spec.md, section 2).
import { describe, expect, it } from "vitest";
import { importBankCsv } from "../src/week/import";

const options = { fileName: "week.csv", week: "2026-W51", currency: "PKR" };
const HEADER = "Date,Description,Debit,Credit";
const file = (...rows: string[]) => `${rows.join("\n")}\n`;

// The rows a file was refused for. A file that was read fails the test, showing what was read.
function refusedRows(text: string): number[] {
	const result = importBankCsv(text, options);
	if (result.ok) throw new Error(`The file was read: ${JSON.stringify(result.export.lines)}`);
	return result.problems.map((problem) => problem.row);
}

function read(text: string) {
	const result = importBankCsv(text, options);
	if (!result.ok) throw new Error(`The file was refused: ${JSON.stringify(result.problems)}`);
	return result.export;
}

describe("a bank file with a quotation mark out of place", () => {
	it("is refused when a cell written without quotation marks holds one, so two payments never become one", () => {
		expect(refusedRows(file(HEADER, '2026-12-14,Pipe 3" long,100.00,', '2026-12-15,Pipe 4" wide,200.00,', "2026-12-16,Cement,300.00,"))).toEqual([2, 3]);
	});

	it("is refused when words follow a closing quotation mark, or one is never closed", () => {
		expect(refusedRows(file(HEADER, '2026-12-14,"Best" Steel,300.00,'))).toEqual([2]);
		expect(refusedRows(file(HEADER, "2026-12-14,Sand,100.00,", '2026-12-15,"Cement,300.00,', "2026-12-16,Gravel,50.00,"))).toContain(3);
	});

	it("is refused when a cell runs over more than one line, because a payment may be hidden in it", () => {
		expect(refusedRows(file(HEADER, '2026-12-14,"Cement,300.00,', '2026-12-15,Sand",100.00,'))).toEqual([2]);
	});

	it("is read as written when its quotation marks are right", () => {
		const { lines } = read(`\uFEFF"Date","Description","Debit","Credit"\r\n2026-12-14,"Pipe 3"" long, House 1","1,500.00",\r\n2026-12-15, "Al-Noor, Traders" ,,"2,000.50"\r\n`);
		expect(lines.map((line) => [line.words, line.direction, line.amount])).toEqual([
			['Pipe 3" long, House 1', "out", "1500.00"],
			["Al-Noor, Traders", "in", "2000.50"],
		]);
	});
});

describe("a bank file whose rows don't fit its header", () => {
	it("is refused when an amount's thousands comma isn't inside quotation marks, never read as 1.00", () => {
		expect(refusedRows(file(HEADER, "2026-12-14,Client advance,,1,500.00", "2026-12-16,Cement,300.00,"))).toContain(2);
	});

	it("is refused when a row has one comma too many or too few, because its amount may be in the wrong column", () => {
		expect(refusedRows(file(HEADER, "2026-12-14,Cement,300.00,", "2026-12-15,Sand,,100.00,"))).toContain(3);
		expect(refusedRows(file(HEADER, "2026-12-14,Client advance,966.86", "2026-12-15,Sand,100.00,"))).toContain(2);
	});

	it("names the row with a comma too many or too few, even the first one, and never the good rows after it", () => {
		expect(refusedRows(file(HEADER, "2026-12-14,Sand,,100.00,", "2026-12-15,Cement,300.00,", "2026-12-16,Steel,500.00,"))).toEqual([2]);
		expect(refusedRows(file(`${HEADER},Balance`, "2026-12-14,Sand,100.00", "2026-12-15,Cement,300.00,,", "2026-12-16,Steel,500.00,,"))).toEqual([2]);
		// Also when the good rows all end with one more comma than the header, or the header with one more than they do.
		expect(refusedRows(file(HEADER, "2026-12-14,Sand,100.00,,", "2026-12-15,Cement,300.00,,", "2026-12-16,Client advance,700.00,"))).toEqual([4]);
		expect(refusedRows(file(`${HEADER},`, "2026-12-14,Sand,100.00,", "2026-12-15,Client advance,,300.00", "2026-12-16,Steel,,700.00,"))).toEqual([4]);
	});

	it("is refused when every row has the same comma too many or too few and no payment shows where it belongs", () => {
		// Money paid out, one place off: it would be read as money received.
		expect(refusedRows(file(HEADER, "2026-12-14,Sand,,100.00,", "2026-12-15,Cement,,300.00,"))).toEqual([2, 3]);
		// Two amounts with a thousands comma: they would be read as 1.00 and 2.00.
		expect(refusedRows(file(`${HEADER},Remarks`, "2026-12-14,Client advance,,1,500.00,", "2026-12-16,Client advance,,2,750.00,"))).toEqual([2, 3]);
		// Money received, one place short: it would be read as money paid out.
		expect(refusedRows(file(`${HEADER},`, "2026-12-14,Client advance,900.00,", "2026-12-16,Client advance,700.00,"))).toEqual([2, 3]);
		// A payment that couldn't stand where it does, were every row one place short, shows that none is.
		expect(read(file(`${HEADER},`, "2026-12-14,Cement,300.00,", "2026-12-15,Client advance,,500.00")).control).toMatchObject({ moneyOut: "300.00", moneyIn: "500.00" });
		// So does a balance on every row, in a week with money in only.
		expect(read(file(`${HEADER},Balance`, "2026-12-14,Client advance,,900.00,1900.00,", "2026-12-16,Client advance,,700.00,2600.00,")).control.moneyIn).toBe("1600.00");
		// So does one balance under the header's last name: one place short, it would stand under no name.
		expect(read(file(`${HEADER},Balance,`, "2026-12-14,Sand,100.00,,", "2026-12-14,Cement,300.00,,600.00")).control.moneyOut).toBe("400.00");
		expect(refusedRows(file(`${HEADER},Balance,`, "2026-12-14,Client advance,900.00,,", "2026-12-16,Client advance,700.00,,"))).toEqual([2, 3]);
	});

	it("is refused when an amount's comma splits it, though the row is as long as the header or as the other rows", () => {
		expect(refusedRows(file(`${HEADER},Remarks`, "2026-12-14,Client advance,,1,500.00"))).toEqual([2]);
		expect(refusedRows(file(`${HEADER},Remarks,Cheque`, "2026-12-14,Client advance,,1,28,000.00", "2026-12-15,Sand,100.00,,,"))).toEqual([2]);
		expect(refusedRows(file(`${HEADER},Remarks`, "2026-12-14,Client advance,,1,500.00,", "2026-12-15,Sand,100.00,,,"))).toEqual([2]);
		expect(refusedRows(file(`${HEADER},Balance`, "2026-12-14,Client advance,,1,500.00"))).toEqual([2]);
		// Without decimals too, unless the file writes some amount of 1,000 or more in one cell, so it never cuts one.
		expect(refusedRows(file(`${HEADER},Remarks`, "2026-12-14,Client advance,,1,500"))).toEqual([2]);
		expect(refusedRows(file(`${HEADER},Remarks,Cheque`, "2026-12-14,Client advance,,1,28,000", "2026-12-15,Sand,100,,,"))).toEqual([2]);
		expect(read(file(`${HEADER},Branch`, "2026-12-14,Client advance,,100,123", "2026-12-15,Steel,128000,,")).control.moneyIn).toBe("100.00");
		// A whole amount beside a balance that fits another, or beside one that has a comma of its own, is no such amount.
		expect(read(file(`${HEADER},Balance`, '2026-12-14,Client advance,,500,"112,345.50"')).control.moneyIn).toBe("500.00");
		expect(read(file("Opening balance,800.50", `${HEADER},Balance`, "2026-12-14,Client advance,,100,900.50")).control.moneyIn).toBe("100.00");
		expect(read(file(`${HEADER},Balance`, "2026-12-14,Client advance,,100,900.50", "2026-12-15,Sand,50,,850.50")).control.moneyIn).toBe("100.00");
	});

	it("is refused when a payment stands above the header row, as when the whole sheet was sorted", () => {
		const sorted = file("2026-12-14,Cement,300.00,", "15/12/2026,Client advance,,500.00", HEADER, "2026-12-16,Sand,100.00,", "2026-12-17,Steel,200.00,");
		expect(refusedRows(sorted)).toEqual([1, 2]);
		// Heading rows with dates in them are no payments.
		const headed = file("Statement date,2026-12-21,,", "2026-12-14,to 2026-12-20,,", HEADER, "2026-12-16,Sand,100.00,");
		expect(read(headed).control.count).toBe(1);
	});

	it("is refused when the header names a column it reads twice, because nothing shows which one counts", () => {
		expect(refusedRows(file(`${HEADER},Debit,Credit`, "2026-12-14,Cement,300.00,,,", "2026-12-15,Client advance,,900.00,,200.00"))).toEqual([1]);
		expect(refusedRows(file(`${HEADER},Balance,Balance`, "2026-12-14,Cement,300.00,,700.00,700.00"))).toEqual([1]);
	});

	it("is refused when the header has a comma too many, so every column would be read one place off", () => {
		expect(refusedRows(file("Date,,Description,Debit,Credit,Balance,,", "2026-12-14,Cement,300.00,,700.00,,", "2026-12-15,Sand,100.00,,600.00,,"))).toEqual([2, 3]);
	});

	it("is refused when its only payment has a comma too many or too few: no other row shows where it belongs", () => {
		expect(refusedRows(file(HEADER, "2026-12-14,Sand,,100.00,"))).toEqual([2]);
		expect(refusedRows(file(`${HEADER},,`, "2026-12-14,Client advance,100.00,,"))).toEqual([2]);
	});

	it("is refused when a cell holds a character no record can hold, naming its row, so the import is never left without an answer", () => {
		expect(refusedRows(file(HEADER, "2026-12-14,Sand,100.00,", "2026-12-15,CEMENT\u0000\u0000,300.00,"))).toEqual([3]);
		expect(refusedRows("Date,Description,Debit,Credit\r\n\u0000,CEMENT,300.00,\r\n")).toEqual([2]);
		expect(refusedRows(file(HEADER, "2026-12-14,CEMENT \uD800,300.00,"))).toEqual([2]);
		expect(read(file(HEADER, "2026-12-14,CEMENT \u{1F9F1},300.00,")).lines[0]!.words).toBe("CEMENT \u{1F9F1}");
	});

	it("is refused when it was cut off in the middle of its last row", () => {
		expect(refusedRows(`${HEADER}\n2026-12-14,Sand,100.00,\n2026-12-16,Cement,3`)).toContain(3);
	});

	it("reads a row whose description is Opening balance or Closing balance as that balance, never as a payment", () => {
		const cement = "2026-12-15,Cement,300.00,";
		for (const text of [
			file("2026-12-14,Opening balance,,1000000.00", HEADER, cement),
			file(HEADER, "2026-12-14,Opening balance,,1000000.00", cement, "2026-12-20,CLOSING BALANCE,,999700.00"),
			file(`${HEADER},Balance`, "14/12/2026,Balance brought forward,,,1000000.00", `${cement},999700.00`, "20/12/2026,Balance c/f,,,999700.00"),
			// So do the short names alone, in a bank's own words for them.
			file(HEADER, "2026-12-14,B/F,,1000000.00", cement, "2026-12-20,Carried forward,,999700.00"),
			file(`${HEADER},Balance`, "2026-12-14,BROUGHT FORWARD,,,1000000.00", `${cement},999700.00`, "2026-12-20,C/F,,,999700.00"),
			// A second day beside the row's own is no amount, and no cell too many.
			file("Date,Value date,Description,Debit,Credit,Balance", "2026-12-14,2026-12-14,Opening balance,,,1000000.00", "2026-12-15,2026-12-15,Cement,300.00,,999700.00"),
		]) {
			expect(read(text).lines.map((line) => line.words)).toEqual(["Cement"]);
			expect(read(text).opening).toBe("1000000.00");
		}
		// Above the header, words that only happen to stand under Description name no balance.
		const besideNumber = file("Account number,1234,Opening balance,1000000.00", "Date,Value date,Description,Debit,Credit", "2026-12-15,2026-12-15,Cement,300.00,");
		expect(read(besideNumber)).toMatchObject({ lines: [{ words: "Cement" }] });
		expect(read(besideNumber).opening).toBeUndefined();
		// A payment whose words only mention a balance is a payment.
		expect(read(file(HEADER, "2026-12-14,Opening balance of the tile order,300.00,")).control.moneyOut).toBe("300.00");
		// It is refused where it isn't clear: under Debit it may be below zero, in the middle it opens nothing,
		// two that differ can't both be right, and a cut amount isn't one.
		expect(refusedRows(file(HEADER, "2026-12-14,Opening balance,1000.00,", cement))).toEqual([2]);
		expect(refusedRows(file(HEADER, cement, "2026-12-16,Opening balance,,1000.00", "2026-12-17,Sand,100.00,"))).toEqual([3]);
		expect(refusedRows(file("Opening balance,900.00", HEADER, "2026-12-14,Opening balance,,1000.00", cement))).toEqual([3]);
		expect(refusedRows(file(HEADER, "2026-12-14,Opening balance,,1,000.00", cement))).toEqual([2]);
	});

	it("is refused when it stops inside its last amount, which every other amount of the file shows by its two decimals", () => {
		const rows = [HEADER, "2026-12-14,Sand,100.00,"];
		expect(refusedRows([...rows, "2026-12-16,Client advance,,5000"].join("\n"))).toEqual([3]);
		expect(refusedRows([...rows, "2026-12-16,Client advance,,500000.0"].join("\r\n"))).toEqual([3]);
		expect(refusedRows([...rows, "Closing balance,99"].join("\n"))).toEqual([3]);
		// A whole amount is whole where the file goes on, where it has its decimals, or where the file writes others without.
		expect(read(file(...rows, "2026-12-16,Client advance,,5000")).control.moneyIn).toBe("5000.00");
		expect(read([...rows, "2026-12-16,Client advance,,5000.00"].join("\n")).control.moneyIn).toBe("5000.00");
		expect(read([HEADER, "2026-12-14,Sand,100,", "2026-12-16,Client advance,,5000"].join("\n")).control.moneyIn).toBe("5000.00");
	});

	it("is refused when a balance row's thousands comma isn't inside quotation marks", () => {
		expect(refusedRows(file("Opening balance,1,000.00", HEADER, "2026-12-14,Sand,100.00,"))).toEqual([1]);
		expect(refusedRows(file(HEADER, "2026-12-14,Sand,100.00,", "Closing balance,1,900.00"))).toEqual([3]);
	});

	it("is read when every row ends with the same extra comma, or a spreadsheet filled the short rows up", () => {
		const extra = read(file(HEADER, "2026-12-14,Sand,100.00,,", "2026-12-15,Client advance,,250.00,"));
		expect(extra.control).toEqual({ count: 2, moneyOut: "100.00", moneyIn: "250.00", currency: "PKR" });
		const filled = read(file('Opening balance,"1,000.00",,', `${HEADER}`, "2026-12-14,Sand,100.00,", ",,,", 'Closing balance,"900.00",,'));
		expect(filled.closing).toBe("900.00");
	});
});

// Excel saves a CSV in blocks of 16 rows, and leaves a block's last columns out when no row of it fills
// them (Microsoft's article 77295, "Column delimiters are missing in an Excel spreadsheet that is saved
// as text"). A week with no money in on its later rows then has rows shorter than its header.
describe("a bank file saved from Excel", () => {
	const out = (count: number, end = ",") => Array.from({ length: count }, (_, at) => `2026-12-14,Payment ${at + 1},10.00${end}`);
	const excel = (...rows: string[]) => `${rows.join("\r\n")}\r\n`;

	it("is read when a whole block of 16 rows leaves out its empty last column", () => {
		const { control, lines } = read(excel(HEADER, ...out(15), "2026-12-18,Steel,128000.00", "2026-12-18,Sand,50.00"));
		expect(control).toEqual({ count: 17, moneyOut: "128200.00", moneyIn: "0.00", currency: "PKR" });
		expect(lines.at(-1)).toMatchObject({ words: "Sand", direction: "out", amount: "50.00" });
		// The next block has money in again, so it is as wide as the header again.
		const wide = read(excel(HEADER, ...out(15), ...out(16, ""), "2026-12-19,Client advance,,900.00", "2026-12-19,Sand,50.00,"));
		expect(wide.control).toEqual({ count: 33, moneyOut: "360.00", moneyIn: "900.00", currency: "PKR" });
	});

	it("is read when a title above its header is wider than the rows", () => {
		const text = excel("Account statement,,,,,Page 1", `${HEADER},,`, ...out(14, ",,,"), "2026-12-18,Client advance,,900.00", "2026-12-18,Sand,50.00,");
		expect(read(text).control).toEqual({ count: 16, moneyOut: "190.00", moneyIn: "900.00", currency: "PKR" });
	});

	it("is refused when one row of a block is shorter or longer than the others, or its last row was cut off", () => {
		expect(refusedRows(excel(HEADER, ...out(15), "2026-12-18,Client advance,900.00", "2026-12-18,Client advance,,900.00"))).toContain(17);
		expect(refusedRows(excel(HEADER, ...out(15), "2026-12-18,Sand,,50.00,"))).toEqual([17]);
		expect(refusedRows(`${[HEADER, ...out(15)].join("\r\n")}\r\n2026-12-18,Sand,50`)).toEqual([17]);
		// A header that alone ends with a comma isn't Excel's: its rows are all in place, as the one money in shows.
		expect(read(excel(`${HEADER},`, ...out(15), "2026-12-18,Client advance,,900.00")).control).toMatchObject({ count: 16, moneyIn: "900.00" });
		// The first block holds the header, so every row in it is as wide as the header.
		expect(refusedRows(excel(HEADER, "2026-12-14,Client advance,900.00"))).toEqual([2]);
		// A file whose second block keeps its empty last column isn't Excel's: its short last row is a fault.
		expect(refusedRows(excel(HEADER, ...out(15), ...out(16), "2026-12-18,Client advance,900.00"))).toEqual([33]);
	});
});

describe("what a refusal tells the builder", () => {
	const reasons = (text: string, week = options.week) => {
		const result = importBankCsv(text, { ...options, week });
		if (result.ok) throw new Error(`The file was read: ${JSON.stringify(result.export.lines)}`);
		return { asks: result.asks, words: result.problems.map((problem) => problem.text).join(" ") };
	};

	it("asks which comes first, the day or the month, only when that is all that is missing", () => {
		const rows = [HEADER, "04/01/2027,Cement,300.00,", "10/01/2027,Sand,100.00,"];
		expect(reasons(file(...rows), "2027-W01").asks).toBe("date-order");
		expect(importBankCsv(file(...rows), { ...options, week: "2027-W01", dateOrder: "day-first" }).ok).toBe(true);
		// The other order puts every line outside the week, so a wrong answer is refused too.
		expect(importBankCsv(file(...rows), { ...options, week: "2027-W01", dateOrder: "month-first" }).ok).toBe(false);
		expect(reasons(file(...rows, "05/01/2027,Gravel,,"), "2027-W01").asks).toBeUndefined();
		expect(reasons(file(HEADER, "2026-12-14,Cement,,")).asks).toBeUndefined();
	});

	it("says that the file lists the newest payment first, when its balances add up only from the bottom", () => {
		const newestFirst = file(`${HEADER},Balance`, "2026-12-16,Cash,200.00,,700.00", "2026-12-15,Steel,100.00,,900.00", "2026-12-14,Client advance,,500.00,1000.00");
		expect(reasons(newestFirst).words).toMatch(/newest payment first/);
		expect(reasons(newestFirst).words).not.toMatch(/missing or changed/);
		expect(reasons(newestFirst.replace("900.00", "901.00")).words).toMatch(/missing or changed/);
	});

	it("says that a balance is below zero, which it can't read yet, never that it isn't an amount", () => {
		for (const text of [
			file("Opening balance,200.00", `${HEADER},Balance`, "2026-12-14,Cement,700.00,,-500.00"),
			file("Opening balance,-200.00", HEADER, "2026-12-14,Cement,700.00,"),
			file(HEADER, "2026-12-14,Cement,700.00,", "Closing balance,(500.00)"),
		]) {
			expect(reasons(text).words).toMatch(/below zero/);
			expect(reasons(text).words).not.toMatch(/isn't an amount/);
		}
		expect(reasons(file(HEADER, "2026-12-14,Cement,700.00,", "Closing balance,about 500")).words).toMatch(/isn't an amount/);
	});

	it("names the mark between the cells when it isn't a comma, never that there is no header row", () => {
		expect(reasons(file("Account;Current", "Date;Description;Debit;Credit", "2026-12-14;Cement;300.00;")).words).toMatch(/separated by semicolons/);
		expect(reasons(file('"Date"\t"Description"\t"Debit"\t"Credit"', "2026-12-14\tCement\t300.00\t")).words).toMatch(/separated by tabs/);
		expect(reasons(file("Day;Words;Out;In", "2026-12-14;Cement;300.00;")).words).toMatch(/no header row/);
	});

	it("reads a balance row's one amount from any cell, and refuses a row with more than one", () => {
		expect(read(file(`${HEADER},Balance`, "2026-12-14,Cement,300.00,,700.00", "Closing balance,,,,700.00")).closing).toBe("700.00");
		expect(read(file("Opening balance,,,,1000.00", `${HEADER},Balance`, "2026-12-14,Cement,300.00,,700.00")).opening).toBe("1000.00");
		expect(reasons(file(`${HEADER},Balance`, "2026-12-14,Cement,300.00,,700.00", "Closing balance,,300.00,0.00,700.00")).words).toMatch(/one amount/);
	});
});

describe("a refusal's length", () => {
	it("names the first twenty faults and counts the rest, however many rows are bad", () => {
		const bad = importBankCsv(file(HEADER, ...Array.from({ length: 5000 }, () => "a,,,")), options);
		if (bad.ok) throw new Error("The file was read.");
		expect(bad.problems).toHaveLength(21);
		expect(bad.problems.slice(0, 20).every(({ row }) => row > 0)).toBe(true);
		// Each of these rows has no date, no words and no amount.
		expect(bad.problems.at(-1)?.text).toBe("And 14980 more like these.");
		// Twenty or fewer are all named.
		const few = importBankCsv(file(HEADER, ...Array.from({ length: 20 }, () => "2026-12-14,Cement,,")), options);
		expect(few.ok ? [] : few.problems.map(({ row }) => row)).toEqual(Array.from({ length: 20 }, (_, index) => index + 2));
	});

	it("still asks which comes first in a long file whose dates can be read two ways", () => {
		const long = importBankCsv(file(HEADER, ...Array.from({ length: 60 }, (_, index) => `04/01/2027,Payment ${index},10.00,`)), { ...options, week: "2027-W01" });
		expect(long).toMatchObject({ ok: false, asks: "date-order" });
		const oneMore = importBankCsv(file(HEADER, ...Array.from({ length: 60 }, (_, index) => `04/01/2027,Payment ${index},10.00,`), "05/01/2027,,10.00,"), { ...options, week: "2027-W01" });
		expect(oneMore).not.toHaveProperty("asks");
	});
});
