// The two fingerprints (spec.md, sections 2 and 5), worked out by src/week/fingerprint.ts and
// checked here against test/helpers/fingerprint.ts, which works them out apart from the code, from
// the spec's own words. The import's fingerprint lets check_week prove that no bank fact changed
// after the import (K2); the week's fingerprint binds our reviewer's approval to the very week they
// saw (DSOR-APR-03c).
import { describe, expect, it } from "vitest";
import { canonicalJson, importFingerprint, sha256Hex, weekFingerprint, type WeekParts } from "./helpers/fingerprint";
import { CONTROL, IMPORTED_LINES, WEEK } from "./helpers/week";

const load = () => import("../src/week/fingerprint");

const parts: WeekParts = {
	week: WEEK,
	import: { fingerprint: "sha256:made-up", control: CONTROL },
	lines: IMPORTED_LINES,
	papers: [
		{ paper: "P01", sha256: "a".repeat(64) },
		{ paper: "P02", sha256: "b".repeat(64) },
	],
	fields: [
		{ line: "L01", field: "category", value: "6020" },
		{ line: "L01", field: "site", value: "Office" },
		{ line: "L04", field: "category", value: "5030" },
	],
	questions: [
		{ kind: "field", line: "L02", field: "site" },
		{ kind: "paper", paper: "P02", part: "total" },
	],
};

describe("the tests' own fingerprint helper", () => {
	it("writes canonical JSON (RFC 8785) for the values the fingerprints hold", () => {
		expect(canonicalJson({ b: 1, a: [true, null, "x"], c: { z: "1", y: "2" } })).toBe('{"a":[true,null,"x"],"b":1,"c":{"y":"2","z":"1"}}');
		expect(canonicalJson("a \"quoted\" word")).toBe('"a \\"quoted\\" word"');
	});

	it("gives SHA-256 in lowercase hex", async () => {
		expect(await sha256Hex("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
	});
});

describe("the import's fingerprint (spec.md, section 2)", () => {
	it("is sha256: and the SHA-256 of the canonical JSON of the lines, in bank order", async () => {
		const { importFingerprint: ofImport } = await load();
		expect(await ofImport(IMPORTED_LINES)).toBe(await importFingerprint(IMPORTED_LINES));
		expect(await ofImport(IMPORTED_LINES)).toMatch(/^sha256:[0-9a-f]{64}$/);
	});

	it("changes with any bank fact, and with the lines' order", async () => {
		const { importFingerprint: ofImport } = await load();
		const first = await ofImport(IMPORTED_LINES);
		for (const change of [{ date: "2026-12-15" }, { words: "OFFICE RENT NOV" }, { amount: "45000.01" }, { direction: "in" }, { currency: "USD" }]) {
			const changed = IMPORTED_LINES.map((line) => (line.id === "L01" ? { ...line, ...change } : line));
			expect(await ofImport(changed), JSON.stringify(change)).not.toBe(first);
		}
		expect(await ofImport([...IMPORTED_LINES].reverse())).not.toBe(first);
	});
});

describe("the week's fingerprint (spec.md, section 5)", () => {
	it("is sha256: and the SHA-256 of the canonical JSON of the week, its import, lines, papers, fields and open questions", async () => {
		const { weekFingerprint: ofWeek } = await load();
		expect(await ofWeek(parts)).toBe(await weekFingerprint(parts));
	});

	it("doesn't depend on the order papers, fields and questions come in", async () => {
		const { weekFingerprint: ofWeek } = await load();
		const shuffled = { ...parts, papers: [...parts.papers].reverse(), fields: [...parts.fields].reverse(), questions: [...parts.questions].reverse() };
		expect(await ofWeek(shuffled)).toBe(await ofWeek(parts));
	});

	it.each([
		["the week", { week: "2026-W52" }],
		["the import", { import: { ...parts.import, fingerprint: "sha256:another" } }],
		["a bank line", { lines: IMPORTED_LINES.map((line) => (line.id === "L03" ? { ...line, amount: "500001.00" } : line)) }],
		["a paper's bytes", { papers: [{ paper: "P01", sha256: "c".repeat(64) }, parts.papers[1]!] }],
		["a paper more", { papers: [...parts.papers, { paper: "P03", sha256: "d".repeat(64) }] }],
		["a field more", { fields: [...parts.fields, { line: "L05", field: "what_for", value: "Phone bill" }] }],
		["a field's value", { fields: parts.fields.map((field) => (field.field === "category" && field.line === "L01" ? { ...field, value: "6021" } : field)) }],
		["a question answered", { questions: parts.questions.slice(1) }],
	])("changes when %s changes", async (_what, change) => {
		const { weekFingerprint: ofWeek } = await load();
		expect(await ofWeek({ ...parts, ...change })).not.toBe(await ofWeek(parts));
	});
});
