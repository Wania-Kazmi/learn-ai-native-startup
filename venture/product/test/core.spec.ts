// Unit tests of src/core.ts, the code both workers share: the tool over the made-up records, the
// company in a conversation's name, the instructions and the check on figures. Written by my
// co-founder from spec.md, sections 2 to 4: most before that code, and the rest after the code
// review of 20 December 2026, each before its fix. The three failure tests of section 7 are in
// worker.spec.ts.
//
// The expected totals come from data/demo-builder.json, added up by hand in whole paisa.
import { describe, expect, it, vi } from "vitest";
import { companyOf, figuresChecked, finish, instructionsFor, OUT_OF_JOB, sumPayments, ToolInputError, toolErrorMessage, UNCHECKED } from "../src/core";

const NOVEMBER = { from: "2026-11-01", to: "2026-11-30" };

describe("sum_payments, the tool (spec.md, section 3)", () => {
	it("adds up one house, one category and one month", () => {
		expect(sumPayments("demo-builder", { ...NOVEMBER, house: "house-2", category: "5010" })).toEqual({
			total: "187500.00",
			currency: "PKR",
			payments: 3,
			ids: ["P-012", "P-015", "P-021"],
			from: "2026-11-01",
			to: "2026-11-30",
			house: "house-2",
			category: "5010",
		});
	});

	it("adds paisa exactly: two payments of Rs 8,500.00 and Rs 9,250.50", () => {
		const result = sumPayments("demo-builder", { from: "2026-10-01", to: "2026-11-30", house: "house-1", category: "6010" });
		expect(result.total).toBe("17750.50");
		expect(result.ids).toEqual(["P-006", "P-018"]);
	});

	it("takes every house and every category when a filter is left out, null or empty", () => {
		const all = { total: "1080250.50", payments: 23, house: "all", category: "all" };
		expect(sumPayments("demo-builder", { from: "2026-10-01", to: "2026-11-30" })).toMatchObject(all);
		expect(sumPayments("demo-builder", { from: "2026-10-01", to: "2026-11-30", house: null, category: null })).toMatchObject(all);
		expect(sumPayments("demo-builder", { from: "2026-10-01", to: "2026-11-30", house: "", category: "" })).toMatchObject(all);
	});

	it("filters by house or by category alone", () => {
		expect(sumPayments("demo-builder", { ...NOVEMBER, house: "house-2" })).toMatchObject({
			total: "346500.00",
			ids: ["P-011", "P-012", "P-015", "P-016", "P-019", "P-021"],
		});
		expect(sumPayments("demo-builder", { ...NOVEMBER, category: "5010" })).toMatchObject({
			total: "308500.00",
			ids: ["P-012", "P-015", "P-021", "P-022", "P-023"],
		});
	});

	it("includes both days: one day on its own", () => {
		expect(sumPayments("demo-builder", { from: "2026-11-12", to: "2026-11-12" })).toMatchObject({
			total: "157000.00",
			ids: ["P-015", "P-016"],
		});
	});

	it("gives zero, not an error, for a category with no payments", () => {
		expect(sumPayments("demo-builder", { ...NOVEMBER, category: "6020" })).toMatchObject({ total: "0.00", payments: 0, ids: [] });
	});

	it.each([
		["another company", "other-builder", { ...NOVEMBER }, "There are no records for this company."],
		["a company named like a built-in property", "constructor", { ...NOVEMBER }, "There are no records for this company."],
		["a day that doesn't exist", "demo-builder", { from: "2026-11-31", to: "2026-11-30" }, "Dates must be real days written YYYY-MM-DD."],
		["a date written another way", "demo-builder", { from: "2026/11/01", to: "2026-11-30" }, "Dates must be real days written YYYY-MM-DD."],
		["a first day after the last", "demo-builder", { from: "2026-11-30", to: "2026-11-01" }, "The first day is after the last day."],
		["a range partly before the records", "demo-builder", { from: "2026-09-30", to: "2026-10-05" }, "The records cover 2026-10-01 to 2026-11-30 only."],
		["a range partly after the records", "demo-builder", { from: "2026-11-30", to: "2026-12-01" }, "The records cover 2026-10-01 to 2026-11-30 only."],
		["an unknown house", "demo-builder", { ...NOVEMBER, house: "house-4" }, "Unknown house. The houses are house-1, house-2, house-3."],
		["an unknown category", "demo-builder", { ...NOVEMBER, category: "9999" }, "Unknown category. The categories are 5010, 5020, 5030, 5040, 5050, 5060, 6010, 6020."],
		["a category named like a built-in property", "demo-builder", { ...NOVEMBER, category: "toString" }, "Unknown category. The categories are 5010, 5020, 5030, 5040, 5050, 5060, 6010, 6020."],
		// Advances to contractors aren't spending, so these records leave them out (spec.md, section 1).
		["an advance to a contractor", "demo-builder", { ...NOVEMBER, category: "1210" }, "Unknown category. The categories are 5010, 5020, 5030, 5040, 5050, 5060, 6010, 6020."],
	])("refuses %s, with a message for the model", (_case, company, input, message) => {
		let thrown: unknown;
		try {
			sumPayments(company, input);
		} catch (error) {
			thrown = error;
		}
		expect(thrown).toBeInstanceOf(ToolInputError);
		expect((thrown as Error).message).toBe(message);
	});
});

describe("what the model sees when the tool fails (spec.md, section 3)", () => {
	it("gives the model a refusal's message, and nothing of any other error, which is logged instead", () => {
		const logged = vi.spyOn(console, "error").mockImplementation(() => {});
		try {
			expect(toolErrorMessage(new ToolInputError("There are no records for this company."))).toBe("There are no records for this company.");
			expect(logged).not.toHaveBeenCalled();
			const bug = new Error("a bug, with details the model shouldn't see");
			expect(toolErrorMessage(bug)).toBe("The tool failed.");
			expect(toolErrorMessage("not even an Error")).toBe("The tool failed.");
			expect(logged.mock.calls).toEqual([
				["sum_payments failed:", bug],
				["sum_payments failed:", "not even an Error"],
			]);
		} finally {
			logged.mockRestore();
		}
	});
});

describe("the company, from a conversation's name (spec.md, section 3)", () => {
	it("is the part before the first /", () => {
		expect(companyOf("demo-builder/test-1a")).toBe("demo-builder");
		expect(companyOf("demo-builder/a/b")).toBe("demo-builder");
	});

	it.each([["no-slash"], ["/no-company"], [""], [undefined]])("is missing from the name %s", (name) => {
		expect(companyOf(name)).toBeUndefined();
	});
});

describe("the check on figures (spec.md, section 4)", () => {
	const totals = ["187500.00"];

	// Each way of writing the total must pass. The same way of writing another figure must then fail,
	// which shows the check read it: a figure the check can't read passes unseen. Bold, italics,
	// strikethrough and code marks (Markdown's and WhatsApp's) don't hide a figure, nor does a colon.
	it.each([
		["Rs 187,500.00"],
		["Rs 1,87,500"],
		["Rs. 187,500"],
		["Rs.187500"],
		["rs 187500.00"],
		["PKR 187,500"],
		["PKR187500"],
		["pkr 1,87,500.00"],
		["187,500 rupees"],
		["187500 PKR"],
		["1,87,500 Rupees"],
		["Rs 187,500.0"],
		["Rs **187,500.00**"],
		["**Rs 187,500.00**"],
		["**Rs** 187,500.00"],
		["_Rs 187,500.00_"],
		["*Rs 1,87,500*"],
		["~Rs 187,500~"],
		["__PKR 187,500__"],
		["Rs `187,500.00`"],
		["187,500 **rupees**"],
		["Rs: 187,500.00"],
	])("reads %s as the total, and another figure written that way as a mismatch", (written) => {
		expect(figuresChecked(`House 2 spent ${written} on cement and steel.`, totals)).toBe(true);
		const another = written.replace("87", "88");
		expect(another).not.toBe(written);
		expect(figuresChecked(`House 2 spent ${another} on cement and steel.`, totals)).toBe(false);
	});

	it.each([
		["Rs 250,000.00"],
		["Rs 187,500.50"],
		["Rs 1,87,500.01"],
		["PKR 18750"],
		["187,500.05 rupees"],
		["Rs 187,500.005"],
		["Rs **250,000.00**"],
		["_Rs 250,000_"],
		["Rs: 2,50,000"],
	])("finds %s doesn't match", (written) => {
		expect(figuresChecked(`House 2 spent ${written}.`, totals)).toBe(false);
	});

	it("doesn't take a year before a comma and PKR for an amount", () => {
		expect(figuresChecked("For November 2026, PKR 187,500.00 was spent on cement and steel for House 2.", totals)).toBe(true);
		expect(figuresChecked("For November 2026, PKR 250,000.00 was spent on cement and steel for House 2.", totals)).toBe(false);
	});

	it("needs every figure to match, not just one", () => {
		expect(figuresChecked("Rs 187,500.00 in all, of which Rs 62,500.00 was cement.", totals)).toBe(false);
		expect(figuresChecked("Rs 187,500.00 (PKR 1,87,500).", totals)).toBe(true);
	});

	it("passes a reply with no figure", () => {
		expect(figuresChecked("I can only tell you how much was spent, from your records.", [])).toBe(true);
	});

	it("doesn't read numbers without a rupee marker next to them (its limit)", () => {
		expect(figuresChecked("House 2, 3 payments, from 1 to 30 November 2026, a total of 999,999.", totals)).toBe(true);
		// "Rs" after a number isn't read, so the 2 of House 2 isn't taken for an amount.
		expect(figuresChecked("House 2 Rs 187,500.00", totals)).toBe(true);
		expect(figuresChecked("It took 3 hrs and 2 visits.", [])).toBe(true);
	});

	it("checks against this question's totals only", () => {
		expect(figuresChecked("Rs 187,500.00", [])).toBe(false);
		expect(figuresChecked("Rs 85,000.00", ["187500.00", "85000.00"])).toBe(true);
	});
});

describe("the instructions (spec.md, sections 1, 2 and 4)", () => {
	it("name the company's own houses, categories and record dates", () => {
		const instructions = instructionsFor("demo-builder");
		expect(instructions).toContain("Houses: house-1 (House 1), house-2 (House 2) and house-3 (House 3).");
		expect(instructions).toContain("Categories: 5010 Materials: cement and steel; 5020 Materials: bricks, sand and gravel;");
		expect(instructions).toContain("The records cover 1 October 2026 to 30 November 2026.");
	});

	// A company's houses and records reach only its own conversations' model.
	it.each([["other-builder"], ["constructor"]])("tell %s, a company with no records, nothing of another company's", (company) => {
		const instructions = instructionsFor(company);
		expect(instructions).toContain("sum_payments");
		expect(instructions).toContain(OUT_OF_JOB);
		for (const detail of ["house-1", "House 1", "1 October 2026", "30 November 2026", "5010"]) {
			expect(instructions).not.toContain(detail);
		}
	});
});

describe("the answer the builder gets (spec.md, section 4)", () => {
	it("is the model's reply when its figures check", () => {
		expect(finish("Rs 187,500.00", ["187500.00"])).toEqual({
			status: "done",
			text: "Rs 187,500.00",
			figuresChecked: true,
			toolTotals: ["187500.00"],
		});
	});

	it("is the fixed sentence when they don't", () => {
		expect(finish("Rs 250,000.00", ["187500.00"])).toEqual({
			status: "done",
			text: UNCHECKED,
			figuresChecked: false,
			toolTotals: ["187500.00"],
		});
	});
});
