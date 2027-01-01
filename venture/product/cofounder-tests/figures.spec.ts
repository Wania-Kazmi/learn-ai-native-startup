// The spending desk's check on figures (docs/spending-desk-spec.md, section 4; src/core.ts), written by
// my co-founder on 31 December 2026: a figure with a rupee marker next to it is read on either side of
// the marker, so a made-up one can't get through by the way it is written.
import { describe, expect, it } from "vitest";
import { figuresChecked, figuresIn } from "../src/core";

describe("the check on figures", () => {
	it.each([
		["You spent 250,000 Rs on cement.", ["250000.00"]],
		["You spent 250,000 Rs.", ["250000.00"]],
		["You spent 250000rs on cement.", ["250000.00"]],
		["You spent Rupees 250,000 on cement.", ["250000.00"]],
		["You spent rupee 1 on a stamp.", ["1.00"]],
		["Cement: 187,500.00 Rs. Steel: 62,500 Rs", ["187500.00", "62500.00"]],
		// One marker between two numbers: the first is read too when it is written like an amount.
		["250,000 Rs. 12,000 Rs.", ["250000.00", "12000.00"]],
		["250000.50 Rs 187,500.00", ["250000.50", "187500.00"]],
		["Cement came to 250000 Rs. 187500 Rs went on steel.", ["250000.00", "187500.00"]],
		["Sand came to 4500 Rs. 3000 Rs went on bricks.", ["4500.00", "3000.00"]],
		["187,500.00 Rs.450 for sand", ["187500.00", "450.00"]],
		["House 2: 30 Rs, 187,500.00 in all.", ["30.00", "187500.00"]],
		["₨250,000 for cement", ["250000.00"]],
		// A bracket, the "/-" of a bill or a line break may stand between the marker and an amount.
		["A change of Rs (125,000.00).", ["125000.00"]],
		["It came to 2,50,000/- PKR.", ["250000.00"]],
		["Total in PKR:\n250000", ["250000.00"]],
		// Urdu digits, and other spellings of the word for rupees.
		["سیمنٹ پر ۲۵۰٬۰۰۰ روپے لگے۔", ["250000.00"]],
		["٢٥٠٬٠٠٠٫٥٠ روپیہ", ["250000.50"]],
		["You spent 250,000 rupiye, or rupaiya 250,000.", ["250000.00", "250000.00"]],
		["187,500.00 Rs\n62,500.00 Rs", ["187500.00", "62500.00"]],
	])("reads %s", (text, figures) => {
		expect(figuresIn(text)).toEqual(figures);
		expect(figuresChecked(text, ["1000.00"])).toBe(false);
		expect(figuresChecked(text, figures)).toBe(true);
	});

	it.each([
		["House 2 Rs 187,500.00", ["187500.00"]],
		["In November 2026 Rs 187,500.00 went on cement.", ["187500.00"]],
		["It took 24 hrs, 3 firs and 2 rs", ["2.00"]],
		["House 2, 3 payments, a total of 999,999.", []],
		["The rupees went on 3 houses.", []],
		// A line's number, a count or a date beside a marker is no amount.
		["In rupees:\n1. House 2: Rs 187,500.00\n2. House 3: Rs 62,500.00", ["187500.00", "62500.00"]],
		["You spent 187,500.00 rupees\n3 payments", ["187500.00"]],
		["You spent 187,500.00 rupees: 3 payments.", ["187500.00"]],
		["You spent 187,500.00 Rs. 3 payments were made.", ["187500.00"]],
		["House 2\nPKR 187,500.00", ["187500.00"]],
		["On 30.11.2026 Rs 187,500.00 went on cement.", ["187500.00"]],
		// A category's number looks like an amount. It is none when its marker has an amount on the other side.
		["Cement and steel (5010): Rs 187,500.00, in 3 payments.", ["187500.00"]],
		["Cement and steel (5010): Rs. 187,500.00", ["187500.00"]],
		["| Cement and steel | 5010 | Rs 187,500.00 |", ["187500.00"]],
		["Category 5010 PKR 187,500.00", ["187500.00"]],
		["187,500.00 PKR (5010 Cement and steel)", ["187500.00"]],
		// Nor is it one after a heading that gives the currency, or in a table with the currency in a cell of its own.
		["Your November totals (PKR):\n\n- 5010 Cement and steel: Rs 187,500.00", ["187500.00"]],
		["In rupees:\n5010 Cement and steel, 187,500.00 Rs", ["187500.00"]],
		["| 5010 | PKR | 187,500.00 |", ["187500.00"]],
	])("still reads only the amount of %s", (text, figures) => {
		expect(figuresIn(text)).toEqual(figures);
	});

	// The same digits as a made-up amount: nothing else beside the marker can be the amount it belongs to.
	it.each([
		["You spent Rs 5010 on cement.", ["5010.00"]],
		["You spent 5010 Rs. 3 payments were made.", ["5010.00"]],
		["You spent 5,010 Rs 187,500.00", ["5010.00", "187500.00"]],
		["Cement (5010): Rs 5020", ["5020.00"]],
		["5010 Rs 5020", ["5020.00"]],
		["5010 PKR. 187,500.00 PKR went on steel.", ["5010.00", "187500.00"]],
		["Rs: 5010", ["5010.00"]],
		["187,500.00 PKR 5,010", ["187500.00", "5010.00"]],
	])("still reads a made-up amount of %s", (text, figures) => {
		expect(figuresIn(text)).toEqual(figures);
	});

	it.each([
		"a change of Rs -125,000.00",
		"a change of PKR −125,000.00",
		"Rs -187,500.00",
		// The minus sign may stand before the marker too, or before a number whose marker comes after it.
		"-Rs 187,500.00",
		"a change of −PKR 125,000.00",
		"(-Rs. 125,000.00)",
		"-125,000.00 PKR",
		"a change of –125,000.00 rupees",
		"2.5 lakh rupees",
		"Rs 1.875 lakh",
		"250 thousand PKR",
		"Rs 250k",
		"250 hazar rupay",
		"2.5 لاکھ روپے",
	])("never takes %s for a total", (written) => {
		const totals = ["312500.00", "187500.00", "125000.00", "2.50", "250.00"];
		expect(figuresIn(`House 2: ${written}.`)).toHaveLength(1);
		expect(figuresChecked(`House 2: ${written}.`, totals)).toBe(false);
	});

	it.each(["House 2 - Rs 187,500.00", "House 2 – 187,500.00 PKR", "- Rs 187,500.00", "1-30 November: Rs 187,500.00", "House 2-Rs 187,500.00", "from 62,500-187,500.00 PKR"])("takes no other dash for a minus sign: %s", (written) => {
		expect(figuresChecked(written, ["187500.00"])).toBe(true);
	});
});
