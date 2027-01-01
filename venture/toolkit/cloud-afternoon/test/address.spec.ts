// My co-founder's test of 31 December 2026, from the review of steps 0 to 21. When the database driver can't read an
// address, its error prints the whole of it, password included. So scripts/address.mjs reads it first. Made-up
// addresses only; no database is reached.
import { describe, expect, it } from "vitest";
import { addressOf } from "../scripts/address.mjs";

const refusal = (value: string | undefined): string => {
	try {
		addressOf("DATABASE_URL", value);
	} catch (error) {
		return (error as Error).message;
	}
	return "taken";
};

describe("a database address from .dev.vars", () => {
	it("that the driver can read is given back as it is", () => {
		for (const scheme of ["postgresql", "postgres"]) {
			const good = `${scheme}://made_up:MadeUpPassword123@db.example.test/notes?sslmode=require`;
			expect(addressOf("DATABASE_URL", good)).toBe(good);
		}
	});

	it("that is mistyped is refused by its setting's name, and never shown", () => {
		const good = "postgresql://made_up:MadeUpPassword123@db.example.test/notes";
		for (const mistyped of [good.replace("://", "//"), good.replace("postgresql://", ""), good.replace("postgresql", "https"), `"${good}`, good.replace("/notes", ":not-a-port/notes")]) {
			const said = refusal(mistyped);
			expect(said, "a mistyped address").toBe("DATABASE_URL in .dev.vars isn't a database address the driver can read. Its value isn't shown here. It should start with postgresql:// like the one in .dev.vars.example.");
		}
	});

	it("that is missing says so", () => {
		expect(refusal(undefined)).toBe("DATABASE_URL is missing. Put it in .dev.vars (see .dev.vars.example).");
	});
});
