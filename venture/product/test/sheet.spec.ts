// The checked week's spreadsheet file and its hard checks (spec.md, sections 12.3 and 12.4).
// My co-founder's draft, written on 24 December 2026 while I was away: mine to read and confirm.
// Made-up lines only.
import { describe, expect, it } from "vitest";
import { ADMITTED_RULES } from "../src/rules/admitted";
import {
	admittedCategories,
	buildWeekSheet,
	readBackFailures,
	type SheetInput,
	sheetFailures,
	sheetTabs,
	type WeekSheet,
	writeWeekSheet,
} from "../src/sheet/week-sheet";
import { readWorkbook, writeWorkbook } from "../src/sheet/xlsx";
import { crc32, unzip, zip } from "../src/sheet/zip";

const line = (id: string, date: string, words: string, direction: "in" | "out", amount: string) => ({ id, date, words, direction, amount, currency: "PKR" });
// A made-up fingerprint for each filled field: the sheet only compares them.
const fingerprint = (lineId: string, name: string, value: string) => `${lineId}:${name}:${value}`;
const field = (lineId: string, name: string, value: string) => ({ line: lineId, field: name, value, source: "bank_words", fingerprint: fingerprint(lineId, name, value) });
const asked = (lineId: string, name: "what_for" | "site" | "category") => ({
	id: `field:${lineId}:${name}`,
	about: { kind: "field" as const, line: lineId, field: name },
	reason: "No admitted rule finds it in the bank's words.",
	status: "open" as const,
});

const INPUT: SheetInput = {
	week: "2026-W51",
	control: { count: 4, moneyOut: "60250.50", moneyIn: "300000.00", currency: "PKR" },
	lines: [
		line("L01", "2026-12-14", "RENT DEC OFFICE", "out", "45000.00"),
		line("L02", "2026-12-15", "MOBILE BILL", "out", "2500.00"),
		line("L03", "2026-12-16", "=SUM(A1:A9) & <cement> \"bags\"", "out", "12750.50"),
		line("L04", "2026-12-17", "CLIENT ADVANCE", "in", "300000.00"),
	],
	fields: [field("L01", "what_for", "Office rent"), field("L01", "site", "Office"), field("L01", "category", "6020"), field("L02", "what_for", "Phone bill")],
	questions: [
		// Out of order on purpose: the sheet puts them in bank order.
		asked("L04", "category"),
		asked("L02", "site"),
		asked("L02", "category"),
		asked("L03", "what_for"),
		asked("L03", "site"),
		asked("L03", "category"),
		asked("L04", "what_for"),
		asked("L04", "site"),
		{ id: "paper:P1:total", about: { kind: "paper", paper: "P1", part: "total" }, reason: "The total can't be read.", status: "open" },
		{ id: "week:stopped by the stop switch", about: { kind: "week", reason: "stopped by the stop switch" }, reason: "stopped", status: "open" },
	],
	answers: [
		{ question: "field:L02:site", words: "Office phone" },
		{ question: "field:L03:what_for", words: null },
		{ question: "field:L02:site", words: "The office phone" },
	],
	papers: [{ paper: "P1", fileName: "receipt-1.jpg" }],
	reviews: [
		// Our reviewer accepted L01's three fields; a later correction of L03's site supersedes an earlier one.
		{ line: "L01", field: "what_for", action: "accept", filled: fingerprint("L01", "what_for", "Office rent") },
		{ line: "L01", field: "site", action: "accept", filled: fingerprint("L01", "site", "Office") },
		{ line: "L01", field: "category", action: "accept", filled: fingerprint("L01", "category", "6020") },
		// Accepted as it was before: L02's what for has changed since, so this doesn't count.
		{ line: "L02", field: "what_for", action: "accept", filled: fingerprint("L02", "what_for", "Something else") },
		{ line: "L03", field: "site", action: "correct", value: "House 1", basis: { kind: "paper", ref: "P1", quote: "Deliver to house 1" } },
		{ line: "L03", field: "site", action: "correct", value: "House 2", basis: { kind: "paper", ref: "P1", quote: "Deliver to house 2" } },
	],
	rules: ADMITTED_RULES,
	sites: [],
};

const copy = (sheet: WeekSheet): WeekSheet => structuredClone(sheet);
const checksOf = (failed: readonly { check: string }[]) => [...new Set(failed.map((failure) => failure.check))];
const decode = (bytes: Uint8Array | undefined) => new TextDecoder().decode(bytes);

describe("the spreadsheet's ZIP file", () => {
	it("is the same bytes every time, and reads back as it was written", () => {
		const files = [
			{ name: "a.xml", data: new TextEncoder().encode("<a>one</a>") },
			{ name: "b/c.xml", data: new TextEncoder().encode("<c>two</c>") },
		];
		const first = zip(files);
		expect(zip(files)).toEqual(first);
		const read = unzip(first);
		expect([...read.keys()]).toEqual(["a.xml", "b/c.xml"]);
		expect(decode(read.get("b/c.xml"))).toBe("<c>two</c>");
		// The standard CRC-32 check value.
		expect(crc32(new TextEncoder().encode("123456789"))).toBe(0xcbf43926);
	});

	it("refuses a file changed after it was written", () => {
		const bytes = zip([{ name: "a.xml", data: new TextEncoder().encode("<a>one</a>") }]);
		// The file's bytes start after its 30-byte header and its 5-letter name.
		const changed = bytes.slice();
		changed[36] = changed[36]! ^ 0xff;
		expect(() => unzip(changed)).toThrow(/changed or damaged/);
		const renamed = bytes.slice();
		renamed[32] = renamed[32]! ^ 0x01;
		expect(() => unzip(renamed)).toThrow(/another name/);
		expect(() => unzip(bytes.slice(0, bytes.length - 5))).toThrow(/can't be read/);
	});
});

describe("the checked week's spreadsheet", () => {
	const sheet = buildWeekSheet(INPUT);

	it("passes K4, K7, K9, K10, K11 and, read back, K12", () => {
		expect(sheetFailures(sheet, INPUT)).toEqual([]);
		expect(readBackFailures(writeWeekSheet(sheet), INPUT)).toEqual([]);
	});

	it("puts every bank line on tab 1 in bank order, and asks for what it can't fill", () => {
		expect(sheet.lines.map((row) => [row.no, row.line, row.status])).toEqual([
			[1, "L01", "Checked"],
			[2, "L02", "Waiting"],
			[3, "L03", "Waiting"],
			[4, "L04", "Waiting"],
		]);
		expect(sheet.lines[1]!.cells.site).toEqual({ kind: "asked", question: "Q1" });
		expect(sheet.lines[1]!.questions).toEqual(["Q1", "Q2"]);
		expect(sheet.moneyOut).toBe("60250.50");
		expect(sheet.moneyIn).toBe("300000.00");
		expect(sheet.bySite).toEqual([
			{ group: "Office", amount: "45000.00" },
			{ group: "Not a site cost", amount: "0.00" },
			{ group: "Shared between sites", amount: "0.00" },
			{ group: "Site not known yet", amount: "15250.50" },
		]);
		expect(sheet.byBasis).toEqual([
			{ basis: "Bank's words", amount: "45000.00" },
			{ basis: "Nothing yet", amount: "15250.50" },
		]);
	});

	it("lists the builder's questions in bank order, with the latest answer, and none left for a person", () => {
		expect(sheet.questions.map((question) => [question.name, question.id, question.payment])).toEqual([
			["Q1", "field:L02:site", 2],
			["Q2", "field:L02:category", 2],
			["Q3", "field:L03:what_for", 3],
			["Q4", "field:L03:site", 3],
			["Q5", "field:L03:category", 3],
			["Q6", "field:L04:what_for", 4],
			["Q7", "field:L04:site", 4],
			["Q8", "field:L04:category", 4],
			["Q9", "paper:P1:total", null],
		]);
		expect(sheet.questions[0]).toMatchObject({ answer: "The office phone", enteredBy: "Builder", status: "Answered, not applied yet" });
		expect(sheet.questions[2]).toMatchObject({ answer: "Not sure", enteredBy: "Builder" });
		expect(sheet.questions[1]).toMatchObject({ answer: "", enteredBy: "", status: "Open" });
		// No answer fills a field in this step: the line still waits.
		expect(sheet.lines[1]!.status).toBe("Waiting");
		expect(sheet.notLinked).toEqual([{ paper: "P1", fileName: "receipt-1.jpg", reason: "No admitted rule links a paper to a bank line yet." }]);
	});

	it("writes text as text and amounts as numbers, never a formula, and the same bytes every time", () => {
		const bytes = writeWeekSheet(sheet);
		expect(writeWeekSheet(buildWeekSheet(INPUT))).toEqual(bytes);
		const xml = decode(unzip(bytes).get("xl/worksheets/sheet1.xml"));
		expect(xml).not.toContain("<f>");
		expect(xml).toContain("=SUM(A1:A9) &amp; &lt;cement&gt; &quot;bags&quot;");
		const [checked, questions] = readWorkbook(bytes);
		expect(checked!.name).toBe("Checked payments");
		expect(questions!.name).toBe("Questions to answer");
		const header = checked!.rows.findIndex((row) => row[0] === "No.");
		expect(checked!.rows[header]).toEqual([
			"No.",
			"Date",
			"Bank description",
			"Money out (PKR)",
			"Money in (PKR)",
			"Status",
			"What for",
			"What for rests on",
			"Site",
			"Site rests on",
			"Category",
			"Category rests on",
			"Paper",
			"Questions",
			"Looked at",
		]);
		expect(checked!.rows[header + 1]).toEqual(["1", "2026-12-14", "RENT DEC OFFICE", "45000.00", null, "Checked", "Office rent", "Bank's words", "Office", "Bank's words", "6020", "Bank's words", null, null, "Yes"]);
		expect(checked!.rows[header + 3]).toEqual([
			"3",
			"2026-12-16",
			"=SUM(A1:A9) & <cement> \"bags\"",
			"12750.50",
			null,
			"Waiting",
			"Asked: Q3",
			"Nothing yet",
			"Asked: Q4",
			"Nothing yet",
			"Asked: Q5",
			"Nothing yet",
			null,
			"Q3, Q4, Q5",
			"No",
		]);
		expect(checked!.rows[header + 5]!.slice(0, 5)).toEqual(["Total", null, null, "60250.50", "300000.00"]);
		expect(checked!.rows.slice(0, header).flat()).toContain("This sheet: 4 lines, money out 60250.50 PKR, money in 300000.00 PKR.");
		expect(questions!.rows[1]!.slice(0, 2)).toEqual(["Q1", "2"]);
		expect(questions!.rows.flat()).toContain("Papers not linked to a payment");
	});

	it("never leaves a waiting cell blank or holding a value: it names its question", () => {
		const rows = sheetTabs(sheet)[0]!.rows;
		for (const row of sheet.lines) {
			const shown = rows.find((candidate) => candidate.cells[0] === String(row.no))!;
			for (const [name, at] of [
				["what_for", 6],
				["site", 8],
				["category", 10],
			] as const) {
				const cell = row.cells[name];
				expect(shown.cells[at]).toBe(cell.kind === "asked" ? `Asked: ${cell.question}` : cell.value);
				if (cell.kind === "asked") expect(cell.question).toMatch(/^Q\d+$/);
			}
		}
	});

	it("shows a line as looked at only when our reviewer accepted every filled field as it is, and lists corrections, none applied", () => {
		expect(sheet.lines.map((row) => row.lookedAt)).toEqual([true, false, false, false]);
		// L02's acceptance names the field as it was, not as it is now, so it doesn't count.
		expect(sheet.lines[1]!.accepted).toEqual([]);
		// The latest correction of a field counts, and it changes nothing on tab 1.
		expect(sheet.corrections).toEqual([{ payment: 3, line: "L03", field: "site", value: "House 2", basis: "The paper P1", quote: "Deliver to house 2" }]);
		expect(sheet.lines[2]!.cells.site).toEqual({ kind: "asked", question: "Q4" });
		const rows = readWorkbook(writeWeekSheet(sheet))[1]!.rows;
		const at = rows.findIndex((row) => row[0] === "Our reviewer's corrections, not applied yet");
		expect(rows[at + 2]).toEqual(["3", "Site", "House 2", "The paper P1", "Deliver to house 2"]);
	});

	it("knows the category codes only from the admitted rules", () => {
		expect([...admittedCategories(ADMITTED_RULES)].sort()).toEqual(["5030", "6020"]);
		expect(admittedCategories({ bankWords: [] }).size).toBe(0);
	});
});

describe("each hard check fails when one thing on a good sheet is broken, and only that check", () => {
	const good = buildWeekSheet(INPUT);

	it("K4: a paper left off the list, or linked with no rule", () => {
		const left = copy(good);
		left.notLinked = [];
		expect(checksOf(sheetFailures(left, INPUT))).toEqual(["K4"]);
		const linked = copy(good);
		linked.lines[2]!.paper = "P1";
		expect(checksOf(sheetFailures(linked, INPUT))).toEqual(["K4"]);
	});

	it("K7: a category no admitted rule gives, or a site we don't know", () => {
		const category = copy(good);
		category.lines[0]!.cells.category = { kind: "filled", value: "9999", restsOn: "Bank's words" };
		expect(checksOf(sheetFailures(category, INPUT))).toEqual(["K7"]);
		const site = copy(good);
		site.lines[0]!.cells.site = { kind: "filled", value: "House 9", restsOn: "Bank's words" };
		expect(checksOf(sheetFailures(site, INPUT))).toEqual(["K7"]);
	});

	it("K9: a group that doesn't add up", () => {
		const groups = copy(good);
		groups.bySite[0]!.amount = "45001.00";
		expect(checksOf(sheetFailures(groups, INPUT))).toEqual(["K9"]);
		const basis = copy(good);
		basis.byBasis[1]!.amount = "0.00";
		expect(checksOf(sheetFailures(basis, INPUT))).toEqual(["K9"]);
	});

	it("K10: a line marked checked while a field waits", () => {
		const marked = copy(good);
		marked.lines[1]!.status = "Checked";
		expect(checksOf(sheetFailures(marked, INPUT))).toEqual(["K10"]);
		const looked = copy(good);
		looked.lines[1]!.lookedAt = true;
		expect(checksOf(sheetFailures(looked, INPUT))).toEqual(["K10"]);
	});

	it("K11: a question named on tab 1 but missing from tab 2, or a payment tab 1 doesn't have", () => {
		const missing = copy(good);
		missing.questions = missing.questions.filter((question) => question.name !== "Q4");
		expect(checksOf(sheetFailures(missing, INPUT))).toEqual(["K11"]);
		const payment = copy(good);
		payment.questions[0]!.payment = 99;
		expect(checksOf(sheetFailures(payment, INPUT))).toEqual(["K11"]);
		const correction = copy(good);
		correction.corrections[0]!.payment = 99;
		expect(checksOf(sheetFailures(correction, INPUT))).toEqual(["K11"]);
	});

	it("K12: a file that loses a row, or can't be read back", () => {
		const tabs = sheetTabs(good);
		const rows = [...tabs[0]!.rows];
		const at = rows.findIndex((row) => row.cells[0] === "2");
		rows.splice(at, 1);
		const short = writeWorkbook([{ ...tabs[0]!, rows }, tabs[1]!]);
		expect(checksOf(readBackFailures(short, INPUT))).toEqual(["K12"]);
		expect(sheetFailures(good, INPUT)).toEqual([]);
		const damaged = writeWeekSheet(good).slice();
		damaged[200] = damaged[200]! ^ 0xff;
		expect(readBackFailures(damaged, INPUT)).toEqual([{ check: "K12", text: expect.stringMatching(/can't be read back/) }]);
	});
});
