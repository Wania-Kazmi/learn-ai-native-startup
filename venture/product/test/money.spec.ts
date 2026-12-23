// Money is an exact decimal with a currency, added in whole paisa, never in floating point
// (spec.md, section 2). Each test loads the code it tests itself, so before the code exists each
// test fails on its own.
import { describe, expect, it } from "vitest";
import { MONEY_OUT } from "./helpers/week";

const load = () => import("../src/money");

describe("money (spec.md, section 2)", () => {
	it("adds 0.10 and 0.20 to exactly 0.30", async () => {
		const { add, money } = await load();
		expect(add(money("0.10", "PKR"), money("0.20", "PKR"))).toEqual({ amount: "0.30", currency: "PKR" });
	});

	it("adds the made-up week's money out to the bank's own total, to the paisa", async () => {
		const { money, sum } = await load();
		const out = ["45000.00", "62500.00", "85000.00", "3540.00", "128000.00", "20000.00"].map((amount) => money(amount, "PKR"));
		expect(sum(out, "PKR")).toEqual({ amount: MONEY_OUT, currency: "PKR" });
	});

	it("keeps a large amount exact", async () => {
		const { add, money } = await load();
		expect(add(money("99999999999999.99", "PKR"), money("0.01", "PKR"))).toEqual({ amount: "100000000000000.00", currency: "PKR" });
	});

	it("sums nothing to zero in the currency asked for", async () => {
		const { sum } = await load();
		expect(sum([], "PKR")).toEqual({ amount: "0.00", currency: "PKR" });
	});

	it("never adds two currencies", async () => {
		const { add, money, sum } = await load();
		expect(() => add(money("1.00", "PKR"), money("1.00", "XTS"))).toThrow(/currenc/i);
		expect(() => sum([money("1.00", "XTS")], "PKR")).toThrow(/currenc/i);
	});

	it("refuses an amount that isn't a positive or zero decimal with exactly two places", async () => {
		const { money } = await load();
		for (const amount of ["1.005", "1.5", "1", "1e3", "", "12,000.00", "-1.00", " 1.00", "0x10", "NaN"]) {
			expect(() => money(amount, "PKR"), amount).toThrow();
		}
	});

	it("refuses a currency that isn't three capital letters", async () => {
		const { money } = await load();
		for (const currency of ["pkr", "RUPEES", "PK", "", "P1R"]) {
			expect(() => money("1.00", currency), currency).toThrow();
		}
	});

	it("goes to whole paisa and back without losing a paisa", async () => {
		const { fromMinor, money, toMinor } = await load();
		expect(toMinor(money("3540.07", "PKR"))).toBe(354007n);
		expect(fromMinor(354007n, "PKR")).toEqual({ amount: "3540.07", currency: "PKR" });
		expect(fromMinor(5n, "PKR")).toEqual({ amount: "0.05", currency: "PKR" });
	});
});
