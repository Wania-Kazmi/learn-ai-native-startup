// Importing a week's bank export (spec.md, sections 1, 2 and 4; my review desk's spec, section 5).
// One bad row refuses the whole file, because the totals could no longer be proved, and the import
// never skips, repairs or merges a row.
import { describe, expect, it } from "vitest";
import { importFingerprint } from "./helpers/fingerprint";
import { LINES, MONEY_IN, MONEY_OUT, WEEK, WEEK_FILE, weekCsv } from "./helpers/week";

const load = () => import("../src/week/import");
const options = { fileName: WEEK_FILE, week: WEEK, currency: "PKR" };

function expectOk<T extends { ok: boolean }>(result: T): Extract<T, { ok: true }> {
	if (!result.ok) throw new Error(`Expected the file to import: ${JSON.stringify(result)}`);
	return result as Extract<T, { ok: true }>;
}

describe("importing the bank export (spec.md, section 2)", () => {
	it("imports the made-up week: seven lines in bank order, L01 to L07, with every bank fact as written", async () => {
		const { importBankCsv } = await load();
		const result = expectOk(importBankCsv(weekCsv, options));
		expect(result.export.lines).toEqual(LINES.map((line) => ({ ...line, currency: "PKR" })));
	});

	it("adds up the control totals once, exactly, and checks them against the balances", async () => {
		const { importBankCsv } = await load();
		const result = expectOk(importBankCsv(weekCsv, options));
		expect(result.export.control).toEqual({ count: 7, moneyOut: MONEY_OUT, moneyIn: MONEY_IN, currency: "PKR" });
		expect(result.export.opening).toBe("1000000.00");
		expect(result.export.closing).toBe("1155960.00");
	});

	it("refuses the whole file when one row's amount has three decimals, naming the row and the field", async () => {
		const { importBankCsv } = await load();
		const result = importBankCsv(weekCsv.replace("MOBILE BILL,3540.00,", "MOBILE BILL,35.405,"), options);
		expect(result.ok).toBe(false);
		if (result.ok) return;
		expect(result.problems).toContainEqual(expect.objectContaining({ row: 8, field: "Debit" }));
	});

	it("refuses a row with both a debit and a credit, and a row with neither, naming the row", async () => {
		const { importBankCsv } = await load();
		// Each file's closing balance is moved to agree with its lines, so the row is the only fault.
		const both = importBankCsv(
			weekCsv.replace("MOBILE BILL,3540.00,", "MOBILE BILL,3540.00,10.00").replace("Closing balance,1155960.00", "Closing balance,1155970.00"),
			options,
		);
		const neither = importBankCsv(
			weekCsv.replace("MOBILE BILL,3540.00,", "MOBILE BILL,,").replace("Closing balance,1155960.00", "Closing balance,1159500.00"),
			options,
		);
		for (const result of [both, neither]) {
			expect(result.ok).toBe(false);
			if (result.ok) continue;
			expect(result.problems).toContainEqual(expect.objectContaining({ row: 8 }));
		}
	});

	it("refuses a file whose closing balance doesn't follow from the opening balance and the lines", async () => {
		const { importBankCsv } = await load();
		const result = importBankCsv(weekCsv.replace("Closing balance,1155960.00", "Closing balance,1155961.00"), options);
		expect(result.ok).toBe(false);
	});

	it("refuses a line dated outside the week", async () => {
		const { importBankCsv } = await load();
		const result = importBankCsv(weekCsv.replace("2026-12-19,ATM", "2026-12-21,ATM"), options);
		expect(result.ok).toBe(false);
		if (result.ok) return;
		expect(result.problems).toContainEqual(expect.objectContaining({ row: 10, field: "Date" }));
	});

	it("reads 14/12/2026 only when some row proves the order of day and month", async () => {
		const { importBankCsv } = await load();
		const proved = importBankCsv(weekCsv.replaceAll(/2026-12-(\d\d)/g, "$1/12/2026"), options);
		expectOk(proved);
		// In week 49 (30 November to 6 December 2026), no row has a first number above 12, so no row
		// proves which number is the day. The import doesn't work it out from the week either: it asks.
		const unproved = [
			"Date,Description,Debit,Credit",
			"01/12/2026,OFFICE RENT DEC,45000.00,",
			"02/12/2026,MOBILE BILL,3540.00,",
		].join("\n");
		const week49 = { ...options, week: "2026-W49" };
		expect(importBankCsv(unproved, week49).ok).toBe(false);
		expectOk(importBankCsv(unproved, { ...week49, dateOrder: "day-first" }));
	});

	it("keeps twin rows, both of them, with a notice on the later one", async () => {
		const { importBankCsv } = await load();
		const twin = weekCsv.replace(
			"2026-12-17,MOBILE BILL,3540.00,",
			"2026-12-17,MOBILE BILL,3540.00,\n2026-12-17,MOBILE BILL,3540.00,",
		);
		const result = expectOk(importBankCsv(twin.replace("Closing balance,1155960.00", "Closing balance,1152420.00"), options));
		expect(result.export.lines).toHaveLength(8);
		expect(result.export.notices).toContainEqual({ line: "L06", text: "Looks the same as line L05." });
	});

	it("gives the same fingerprint for the same file, and another for a changed one", async () => {
		const { importBankCsv } = await load();
		const first = expectOk(importBankCsv(weekCsv, options));
		const again = expectOk(importBankCsv(weekCsv, options));
		const changed = expectOk(
			importBankCsv(
				weekCsv.replace("ATM CASH WITHDRAWAL,20000.00,", "ATM CASH WITHDRAWAL,20001.00,").replace("1155960.00", "1155959.00"),
				options,
			),
		);
		expect(again.export.fingerprint).toBe(first.export.fingerprint);
		expect(changed.export.fingerprint).not.toBe(first.export.fingerprint);
		// "sha256:" and the SHA-256 of the canonical JSON of the lines, in bank order (spec.md, section 2).
		expect(first.export.fingerprint).toBe(await importFingerprint(first.export.lines));
	});
});
