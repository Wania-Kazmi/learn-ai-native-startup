// Only admitted rules fill a field (spec.md, sections 4 and 10; failure case 14). The rules come
// from the documents that `ksor build` admitted, each named by its document ID and version, and a
// field holds its value, the rule's document, version and row, and the quote from the bank's own
// words. Every field without one is a question.
//
// The rule documents here are made up for the tests (test/fixtures/ksor/), with a made-up lock that
// admits one, lists another as a draft and a third as taken down (stable, but admitted to no one).
// Ledger Desk's own KSoR admits nothing today.
import { describe, expect, it } from "vitest";
import realLock from "../../ksor/build.lock.json";
import expected from "./fixtures/admitted-rules.json";
import lock from "./fixtures/ksor/build.lock.json";
import bankWords from "./fixtures/ksor/knowledge/rules/bank-words.md?raw";
import draftWords from "./fixtures/ksor/knowledge/rules/draft-words.md?raw";
import withdrawnWords from "./fixtures/ksor/knowledge/rules/withdrawn-words.md?raw";
import { LINES } from "./helpers/week";

const loader = () => import("../src/rules/load");
const engine = () => import("../src/rules/engine");
const docs = { "rules/bank-words.md": bankWords, "rules/draft-words.md": draftWords, "rules/withdrawn-words.md": withdrawnWords };
const BANK_WORDS = { doc: "knowledge/rules/bank-words", version: `sha256:${lock.documents[0]?.sha256}` };

// Ledger Desk's own KSoR record, as `ksor build` left it: each document under its path in knowledge/.
const realDocs = Object.fromEntries(
	Object.entries(import.meta.glob<string>("../../ksor/knowledge/**/*.md", { query: "?raw", import: "default", eager: true })).map(([path, text]) => [
		path.replace(/^.*?\/ksor\/knowledge\//, ""),
		text,
	]),
);

// The product's own code, as text, to see which file reads the generated rules.
const sources = import.meta.glob<string>("../src/**/*.ts", { query: "?raw", import: "default", eager: true });

const line = (words: string, direction: "in" | "out" = "out") => ({
	id: "L99",
	date: "2026-12-14",
	words,
	direction,
	amount: "100.00",
	currency: "PKR",
});

describe("loading the admitted rules when the Worker is built (spec.md, section 4)", () => {
	it("loads only the documents the lock admits, each with its document ID and version", async () => {
		const { admittedRules } = await loader();
		expect(admittedRules(lock, docs)).toEqual(expected);
	});

	it("names each document knowledge/ and its path without .md, and its version by the lock's hash", async () => {
		const { admittedRules } = await loader();
		const rules = admittedRules(lock, docs);
		expect(rules.documents).toEqual([
			{ id: "knowledge/rules/bank-words", path: "rules/bank-words.md", version: "sha256:83f991b0b276c3e8a554286d825b6f553f49cd793ac463e2baf3fc51430f1a4f" },
		]);
	});

	it("never loads a draft, nor a document taken down, even one whose phrases would fit a bank line", async () => {
		const { admittedRules } = await loader();
		const rules = admittedRules(lock, docs);
		expect(rules.documents.map((document) => document.id)).toEqual(["knowledge/rules/bank-words"]);
		expect(rules.bankWords.map((row) => row.row)).toEqual(["BW1", "BW2", "BW7"]);
	});

	it("stops when an admitted document's bytes don't match the lock", async () => {
		const { admittedRules } = await loader();
		const changed = { ...docs, "rules/bank-words.md": bankWords.replace("| 6020 |", "| 6021 |") };
		expect(() => admittedRules(lock, changed)).toThrow(/lock/i);
	});

	it("stops when an admitted document is missing", async () => {
		const { admittedRules } = await loader();
		expect(() => admittedRules(lock, { "rules/draft-words.md": draftWords, "rules/withdrawn-words.md": withdrawnWords })).toThrow(/bank-words/);
	});

	it("stops when the lock comes from a build that showed drafts, or doesn't say", async () => {
		const { admittedRules } = await loader();
		// `KSOR_DRAFTS=show` builds a review link, never something to ship (venture/ksor/AGENTS.md).
		expect(() => admittedRules({ ...lock, drafts: "shown" }, docs)).toThrow(/drafts/);
		const { drafts: _drafts, ...silent } = lock;
		expect(() => admittedRules(silent, docs)).toThrow(/drafts/);
	});

	it("loads nothing from Ledger Desk's own KSoR today: no document is admitted yet", async () => {
		const generated = (await import("../src/generated/admitted-rules.json")).default;
		expect(generated.documents).toEqual([]);
		expect(generated.bankWords).toEqual([]);
	});

	it("keeps the generated file exactly what the loader makes from Ledger Desk's own lock and documents", async () => {
		const { admittedRules } = await loader();
		const generated = (await import("../src/generated/admitted-rules.json")).default;
		expect(Object.keys(realDocs).length).toBeGreaterThan(0);
		expect(generated).toEqual(admittedRules(realLock, realDocs));
		expect(generated.lock).toBe(realLock.build_id);
	});

	it("reads the generated file in one place only, src/rules/admitted.ts", () => {
		const readers = Object.entries(sources)
			.filter(([, text]) => text.includes("generated/admitted-rules.json"))
			.map(([path]) => path);
		expect(readers).toEqual(["../src/rules/admitted.ts"]);
		expect(sources["../src/rules/admitted.ts"]).toContain('"../generated/admitted-rules.json"');
	});
});

describe("filling a line's fields from the admitted rules (spec.md, section 4)", () => {
	it("fills a field only from an admitted row, with its document, version, row and quote", async () => {
		const { fieldsForLine } = await engine();
		const fields = fieldsForLine(line("OFFICE RENT DEC"), expected);
		const rule = { ...BANK_WORDS, row: "BW1" };
		expect(fields).toEqual({
			what_for: { state: "supported", value: "Office rent", rule, quote: "OFFICE RENT" },
			site: { state: "supported", value: "Office", rule, quote: "OFFICE RENT" },
			category: { state: "supported", value: "6020", rule, quote: "OFFICE RENT" },
		});
	});

	it("asks where the admitted row says ask, and fills the rest", async () => {
		const { fieldsForLine } = await engine();
		const fields = fieldsForLine(line("CREW CONTRACTOR WEEKLY"), expected);
		expect(fields.what_for).toMatchObject({ state: "supported", value: "Payment to a labour contractor's crew" });
		expect(fields.site).toEqual({ state: "question", reason: "which site was the work for", rule: { ...BANK_WORDS, row: "BW7" } });
		expect(fields.category).toMatchObject({ state: "supported", value: "5030" });
	});

	it.each(["STEEL SUPPLIER", "ATM CASH WITHDRAWAL"])(
		"asks for every field when no admitted row fits, even when a draft row or a row taken down would (%s)",
		async (words) => {
			const { fieldsForLine } = await engine();
			const fields = fieldsForLine(line(words), expected);
			for (const field of ["what_for", "site", "category"] as const) {
				expect(fields[field]).toEqual({ state: "question", reason: "no admitted rule fits this line" });
			}
		},
	);

	it("matches whole words, side by side and in order, and the direction", async () => {
		const { fieldsForLine } = await engine();
		expect(fieldsForLine(line("OFFICERENT DEC"), expected).category.state).toBe("question");
		expect(fieldsForLine(line("RENT OFFICE"), expected).category.state).toBe("question");
		// Both words, in order, but not side by side.
		expect(fieldsForLine(line("OFFICE NEW RENT"), expected).category.state).toBe("question");
		expect(fieldsForLine(line("OFFICE RENT REFUND", "in"), expected).category.state).toBe("question");
		expect(fieldsForLine(line("BACK OFFICE RENT PAID"), expected).category).toMatchObject({ value: "6020", quote: "OFFICE RENT" });
	});

	it("takes the first admitted row that fits", async () => {
		const { fieldsForLine } = await engine();
		expect(fieldsForLine(line("PHONE BILL AND OFFICE RENT"), expected).what_for).toMatchObject({ value: "Office rent" });
	});

	it("asks for every field of every line when nothing is admitted, as today", async () => {
		const { fieldsForLine } = await engine();
		const nothing = { format: 1, lock: "sha256:none", documents: [], bankWords: [] };
		for (const bankLine of LINES) {
			const fields = fieldsForLine({ ...bankLine, currency: "PKR" }, nothing);
			expect(Object.values(fields).every((field) => field.state === "question"), bankLine.id).toBe(true);
		}
	});
});
