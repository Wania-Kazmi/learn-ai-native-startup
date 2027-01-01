// My co-founder's test of the spreadsheet's words (31 December 2026), from the review of steps 0 to 21,
// beside mine in test/sheet.spec.ts. Made-up lines only.
import { describe, expect, it } from "vitest";
import { ADMITTED_RULES } from "../src/rules/admitted";
import { buildWeekSheet, type SheetInput, sheetTabs } from "../src/sheet/week-sheet";

const INPUT: SheetInput = {
	week: "2026-W51",
	control: { count: 1, moneyOut: "62500.00", moneyIn: "0.00", currency: "PKR" },
	lines: [{ id: "L01", date: "2026-12-14", words: "CEMENT DEALER INV 2231", direction: "out", amount: "62500.00", currency: "PKR" }],
	fields: [],
	questions: [],
	answers: [],
	papers: [],
	reviews: [],
	rules: ADMITTED_RULES,
	sites: [],
};

describe("the words above the checked payments", () => {
	// The import compares each balance with the one before it, so the first balance of a file without an
	// opening balance is compared with nothing (src/week/import.ts).
	it("say which of the bank's balances were checked, and never that all were", () => {
		const words = sheetTabs(buildWeekSheet(INPUT))[0]?.rows.map((row) => row.cells[0]).filter((cell) => typeof cell === "string" && cell.startsWith("Balances"));
		expect(words).toEqual(["Balances: each one that follows an earlier balance in the bank export was checked against it when it was imported."]);
	});
});
