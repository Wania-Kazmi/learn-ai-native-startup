// The hard checks a week must pass before it is put to our reviewer and before it goes back
// (spec.md, section 4; my review desk's spec, section 9). Each check has a sabotage test: break one
// thing on a copy of a good week, and that check must fail.
import { describe, expect, it } from "vitest";
import rules from "./fixtures/admitted-rules.json";
import { importFingerprint } from "./helpers/fingerprint";
import { readerAnswer, WEEK, WEEK_FILE, weekCsv } from "./helpers/week";

const checks = () => import("../src/week/check");
const importer = () => import("../src/week/import");

// A good week: what the door kept of the made-up export (its fingerprint and control totals, never
// a second copy of its lines), the lines as the builder's records hold them, the fields planned from
// the tests' admitted rules, and a question for every field the rules can't fill.
async function goodWeek() {
	const { importBankCsv } = await importer();
	const { planWeek } = await checks();
	const result = importBankCsv(weekCsv, { fileName: WEEK_FILE, week: WEEK, currency: "PKR" });
	if (!result.ok) throw new Error("The made-up week should import.");
	const plan = planWeek(result.export.lines, rules);
	return {
		imported: { fingerprint: await importFingerprint(result.export.lines), control: result.export.control },
		stored: structuredClone(result.export.lines),
		fields: plan.fields,
		questions: plan.questions,
		readings: [] as { paper: string; reading: unknown }[],
		rules,
	};
}

describe("planning a week's fields (spec.md, section 4)", () => {
	it("fills only what an admitted rule fills, and asks one question for every other field", async () => {
		const week = await goodWeek();
		// L01 is filled whole by BW1; L04 has two fields from BW7; L05 has one from BW2. The other
		// 21 - 6 = 15 fields are questions.
		expect(week.fields.map((field) => `${field.line}.${field.field}`).sort()).toEqual(
			["L01.category", "L01.site", "L01.what_for", "L04.category", "L04.what_for", "L05.what_for"].sort(),
		);
		expect(week.questions).toHaveLength(15);
		expect(week.fields.every((field) => field.source === "bank_words")).toBe(true);
	});
});

describe("the hard checks (spec.md, section 4)", () => {
	it("pass on a good week", async () => {
		const { runHardChecks } = await checks();
		expect(await runHardChecks(await goodWeek())).toEqual({ passed: true, failed: [] });
	});

	it("K1 fails when a bank line is missing, twice, or out of bank order", async () => {
		const { runHardChecks } = await checks();
		for (const sabotage of [
			(lines: unknown[]) => lines.splice(2, 1),
			(lines: unknown[]) => lines.push(lines[0]),
			(lines: unknown[]) => lines.reverse(),
		]) {
			const week = await goodWeek();
			sabotage(week.stored);
			expect((await runHardChecks(week)).failed.map((failure) => failure.check)).toContain("K1");
		}
	});

	it("K2 fails when a bank fact differs from the import", async () => {
		const { runHardChecks } = await checks();
		for (const change of [{ date: "2026-12-15" }, { words: "OFFICE RENT NOV" }, { amount: "45000.01" }, { direction: "in" }]) {
			const week = await goodWeek();
			week.stored[0] = { ...week.stored[0]!, ...change } as (typeof week.stored)[0];
			expect((await runHardChecks(week)).failed.map((failure) => failure.check), JSON.stringify(change)).toContain("K2");
		}
	});

	it.each([{ moneyOut: "344040.01" }, { moneyIn: "500000.01" }])(
		"K3 fails when the money out or in no longer equals the import's control totals (%o)",
		async (change) => {
			const { runHardChecks } = await checks();
			const week = await goodWeek();
			week.imported = { ...week.imported, control: { ...week.imported.control, ...change } };
			expect((await runHardChecks(week)).failed.map((failure) => failure.check)).toContain("K3");
		},
	);

	it("K5 fails when a supported field names a rule that isn't admitted, a value its row doesn't give, or a quote not in the line", async () => {
		const { runHardChecks } = await checks();
		const sabotages = [
			(field: { rule: { doc: string } }) => (field.rule = { ...field.rule, doc: "knowledge/rules/draft-words" }),
			(field: { value: string }) => (field.value = "6099"),
			// A value its row gives, but for another field: BW1's site, in the category.
			(field: { value: string }) => (field.value = "Office"),
			(field: { quote: string }) => (field.quote = "YARD RENT"),
		];
		for (const sabotage of sabotages) {
			const week = await goodWeek();
			const category = week.fields.find((field) => field.line === "L01" && field.field === "category");
			if (!category) throw new Error("L01's category should be filled by BW1.");
			sabotage(category as never);
			expect((await runHardChecks(week)).failed.map((failure) => failure.check)).toContain("K5");
		}
	});

	it("K6 fails when a waiting field has no open question, or a question points at a line that doesn't exist", async () => {
		const { runHardChecks } = await checks();
		const noQuestion = await goodWeek();
		noQuestion.questions.shift();
		expect((await runHardChecks(noQuestion)).failed.map((failure) => failure.check)).toContain("K6");
		const strayQuestion = await goodWeek();
		strayQuestion.questions.push({ ...strayQuestion.questions[0]!, id: "Q-stray", about: { kind: "field", line: "L99", field: "site" } });
		expect((await runHardChecks(strayQuestion)).failed.map((failure) => failure.check)).toContain("K6");
		const twoQuestions = await goodWeek();
		twoQuestions.questions.push({ ...twoQuestions.questions[0]!, id: "Q-twice" });
		expect((await runHardChecks(twoQuestions)).failed.map((failure) => failure.check)).toContain("K6");
	});

	it.each([
		["a model", { source: "model" }],
		["the reader's reading of a paper, even one it read clearly", { source: "reading", evidence: { paper: "P01", part: "total" } }],
		["the reader's unsure reading of a paper", { source: "reading", evidence: { paper: "P02", part: "total" } }],
		["a paper, which no admitted rule here quotes", { source: "paper", evidence: { paper: "P01" } }],
	])("K8 fails when a field's value came from %s", async (_what, change) => {
		const { runHardChecks } = await checks();
		const week = await goodWeek();
		week.readings = [
			{ paper: "P01", reading: readerAnswer() },
			{ paper: "P02", reading: readerAnswer({ total: { state: "unsure", text: "62500.00" } }) },
		];
		week.fields[0] = { ...week.fields[0]!, ...change } as (typeof week.fields)[0];
		expect((await runHardChecks(week)).failed.map((failure) => failure.check)).toContain("K8");
	});
});
