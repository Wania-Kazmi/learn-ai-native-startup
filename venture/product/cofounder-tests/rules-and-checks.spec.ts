// My co-founder's tests for the fixes of step 18's end-of-step review (24 December 2026). They sit
// outside my test/ and change none of my tests: mine to read, and to move into test/ if I keep
// them. This file: how a rule's cells are read, the import's refusal of an amount no bank line can
// hold, K5 and K6, the reader's kinds of paper, and the approval link's signature. Made-up data only.
import { describe, expect, it } from "vitest";
import rules from "../test/fixtures/admitted-rules.json";
import lock from "../test/fixtures/ksor/build.lock.json";
import bankWords from "../test/fixtures/ksor/knowledge/rules/bank-words.md?raw";
import { importFingerprint, sha256Hex } from "../test/helpers/fingerprint";
import { IMPORTED_LINES, readerAnswer, WEEK, WEEK_FILE, weekCsv } from "../test/helpers/week";

const loader = () => import("../src/rules/load");
const checks = () => import("../src/week/check");
const reading = () => import("../src/week/reading");
const approvalLink = () => import("../src/approval-link");

// The tests' bank-words document, changed, and admitted by a lock that names its new bytes.
async function admit(text: string) {
	const { admittedRules } = await loader();
	const entry = { ...lock.documents[0]!, sha256: await sha256Hex(text) };
	return admittedRules({ ...lock, documents: [entry] }, { "rules/bank-words.md": text });
}

const BW1 = "| BW1 | OFFICE RENT | out | Office rent | Office | 6020 |";
const BW2 = "| BW2 | MOBILE BILL, or PHONE BILL | out | Phone bill | ask: whose phone is it | ask: whose phone is it |";

describe("a rule's cell is a value, or a question written exactly so (spec.md, section 10)", () => {
	it("still loads the tests' document, with BW2's questions as questions", async () => {
		expect(bankWords).toContain(BW2);
		const loaded = await admit(bankWords);
		expect(loaded.bankWords.find((row) => row.row === "BW2")?.fields).toMatchObject({ site: { ask: "whose phone is it" }, category: { ask: "whose phone is it" } });
	});

	it.each(["Ask: whose phone is it", "ASK: whose phone is it", "ask whose phone is it", "ask:", "ask"])(
		"stops the build at a cell written %j, so a question is never loaded as a value",
		async (cell) => {
			// BW2's site cell, written another way. Its category cell stays as it was.
			const changed = bankWords.replace(BW2, BW2.replace("| ask: whose phone is it |", `| ${cell} |`));
			expect(changed).not.toBe(bankWords);
			await expect(admit(changed)).rejects.toThrow(/neither a value nor a question/);
		},
	);

	it.each(["from the site rules", "From the payroll rules", "the refund rule", "from site rules", "per the site rules"])("stops the build at a cell that names another kind of rule (%j), so it never loads as a value", async (cell) => {
		const changed = bankWords.replace(BW1, BW1.replace("| Office |", `| ${cell} |`));
		expect(changed).not.toBe(bankWords);
		await expect(admit(changed)).rejects.toThrow(/names another kind of rule/);
	});

	it("stops the build at a question copied with its backticks, as section 10 prints it", async () => {
		const changed = bankWords.replace(BW2, BW2.replace("| ask: whose phone is it |", "| `ask: whose phone is it` |"));
		expect(changed).not.toBe(bankWords);
		await expect(admit(changed)).rejects.toThrow(/neither a value nor a question/);
	});

	it.each(["*Office*", "`Office`", "_Office_", "~~Office~~", "~Office~", "<s>Office</s>", "Office<br>", "[Office](https://example.com)", "[Office]", "Office [rent](https://example.com) paid", "Office <b>rent</b> paid"])("stops the build at a value written with a Markdown or HTML mark (%j)", async (cell) => {
		const changed = bankWords.replace(BW1, BW1.replace("| Office |", `| ${cell} |`));
		await expect(admit(changed)).rejects.toThrow(/is written with a Markdown or HTML mark/);
	});

	it("keeps a value that only starts with the letters of the word", async () => {
		const changed = bankWords.replace(BW1, BW1.replace("| Office rent |", "| Asking price of the office |"));
		expect((await admit(changed)).bankWords.find((row) => row.row === "BW1")?.fields.what_for).toEqual({ value: "Asking price of the office" });
	});

	it("stops the build at a row named twice in one document", async () => {
		expect(bankWords).toContain(BW1);
		const changed = bankWords.replace(BW1, `${BW1}\n| BW1 | SITE RENT | out | Site rent | Office | 6020 |`);
		await expect(admit(changed)).rejects.toThrow(/BW1 is in the Bank words table twice/);
	});

	// Added 31 December 2026. In venture/ksor/.ksor/governance.yaml only my accountant approves what is
	// in rules/, and I approve every other page. So a table on another page would be a rule of mine alone.
	it.each(["bank-words.md", "guides/bank-words.md", "rules-old/bank-words.md", "guides/rules/bank-words.md"])(
		"stops the build at a Bank words table in %s, outside rules/, where my accountant's approval isn't asked for",
		async (path) => {
			const { admittedRules } = await loader();
			const outside = { ...lock, documents: [{ ...lock.documents[0]!, path }] };
			expect(() => admittedRules(outside, { [path]: bankWords })).toThrow(/outside rules\//);
		},
	);

	it("still admits a page outside rules/ that holds no Bank words table", async () => {
		const { admittedRules } = await loader();
		const text = "# How rules are kept\n\nOnly the accountant approves a rule.\n";
		const page = { ...lock, documents: [{ ...lock.documents[0]!, path: "how-rules-are-kept.md", sha256: await sha256Hex(text) }] };
		const loaded = admittedRules(page, { "how-rules-are-kept.md": text });
		expect(loaded.documents.map((document) => document.id)).toEqual(["knowledge/how-rules-are-kept"]);
		expect(loaded.bankWords).toEqual([]);
	});
});

describe("the import refuses an amount no bank line can hold, naming the row (spec.md, section 2)", () => {
	const imports = () => import("../src/week/import");
	// The made-up export without its balances, so that only the amount can be wrong.
	const noBalances = weekCsv
		.split(/\r?\n/)
		.filter((row) => !/^(Opening|Closing) balance/.test(row))
		.join("\n");

	it("refuses 17 digits before the point", async () => {
		const { importBankCsv } = await imports();
		const csv = noBalances.replace("OFFICE RENT DEC,45000.00,", "OFFICE RENT DEC,12345678901234567.00,");
		expect(csv).not.toBe(noBalances);
		expect(importBankCsv(csv, { fileName: WEEK_FILE, week: WEEK, currency: "PKR" })).toEqual({
			ok: false,
			problems: [{ row: 3, field: "Debit", text: 'Row 3: "12345678901234567.00" has more than 16 digits before the point, more than one bank line can hold.' }],
		});
	});

	it("takes 16 digits, grouped or not", async () => {
		const { importBankCsv } = await imports();
		const csv = noBalances.replace("OFFICE RENT DEC,45000.00,", 'OFFICE RENT DEC,"9,999,999,999,999,999.99",');
		const imported = importBankCsv(csv, { fileName: WEEK_FILE, week: WEEK, currency: "PKR" });
		expect(imported.ok && imported.export.lines[0]!.amount).toBe("9999999999999999.99");
	});
});

describe("K5: a field's row is the one the admitted rules pick for its line (spec.md, section 4)", () => {
	const BANK_WORDS = { doc: rules.documents[0]!.id, version: rules.documents[0]!.version };
	// A made-up line that two rows fit: BW2 (PHONE BILL) comes first in the table, then BW7 (CREW CONTRACTOR).
	const line = { ...IMPORTED_LINES[0]!, words: "PHONE BILL CREW CONTRACTOR" };

	it("fails a field from a row that fits the line but isn't the first that fits", async () => {
		const { k5Failures } = await checks();
		const crewCategory = { line: line.id, field: "category", value: "5030", rule: { ...BANK_WORDS, row: "BW7" }, quote: "CREW CONTRACTOR", source: "bank_words" };
		expect(k5Failures([crewCategory], [line], rules)).toEqual([{ check: "K5", text: expect.stringMatching(/names BW7, but the row the admitted rules pick for this line is BW2/) }]);
	});

	it("passes a field from the first row that fits", async () => {
		const { k5Failures } = await checks();
		const phoneWhatFor = { line: line.id, field: "what_for", value: "Phone bill", rule: { ...BANK_WORDS, row: "BW2" }, quote: "PHONE BILL", source: "bank_words" };
		expect(k5Failures([phoneWhatFor], [line], rules)).toEqual([]);
	});
});

describe("K6, two more ways to break it (drafts for my test/checks.spec.ts)", () => {
	// The good week of my test/checks.spec.ts: the made-up export, its fields from the tests'
	// admitted rules, and a question for every field they can't fill.
	async function goodWeek() {
		const { importBankCsv } = await import("../src/week/import");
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

	it("passes the good week", async () => {
		const { runHardChecks } = await checks();
		expect((await runHardChecks(await goodWeek())).failed).toEqual([]);
	});

	it("fails when an open question asks about a field that is already filled", async () => {
		const { runHardChecks } = await checks();
		const week = await goodWeek();
		week.questions.push({ id: "Q-filled", about: { kind: "field", line: "L01", field: "category" }, reason: "Made up for the test." });
		expect((await runHardChecks(week)).failed).toContainEqual({ check: "K6", text: expect.stringMatching(/L01 category, which is already filled/) });
	});

	it("fails when one field is recorded twice", async () => {
		const { runHardChecks } = await checks();
		const week = await goodWeek();
		week.fields.push({ ...week.fields[0]! });
		expect((await runHardChecks(week)).failed).toContainEqual({ check: "K6", text: expect.stringMatching(/recorded twice/) });
	});
});

describe("a paper's kind is one of the six the reader is told (prompts/paper-reader.v1.md)", () => {
	it.each(["goods", "work", "fee", "hire", "money_back", "not_a_bill"])("keeps the kind %s as read", async (kind) => {
		const { checkReading } = await reading();
		expect(checkReading(readerAnswer({ kind: { state: "clear", text: kind } })).kind).toEqual({ state: "clear", text: kind });
	});

	it.each(["invoice", "Goods", "credit note", "receipt"])("reads a kind it isn't told (%j) as unreadable: the receipt isn't usable, and its kind is asked", async (kind) => {
		const { checkReading, isUsableReceipt, partsToAsk } = await reading();
		const checked = checkReading(readerAnswer({ kind: { state: "clear", text: kind } }));
		expect(checked.kind).toEqual({ state: "unreadable", text: kind });
		expect(isUsableReceipt(checked)).toBe(false);
		expect(partsToAsk(checked)).toContain("kind");
	});
});

describe("the approval link has one way of writing its signature (spec.md, section 5)", () => {
	const SECRET = "made-up-approval-secret-for-the-tests-only";
	const NOW = Date.UTC(2026, 11, 21, 9, 0, 0);
	const claims = {
		purpose: "review_week" as const,
		company: "demo-builder",
		week: "2026-W51",
		approval: "ap-1",
		reviewer: "reviewer:r1",
		expires: NOW + 24 * 60 * 60 * 1000,
	};
	const BASE64URL = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

	it("refuses a link whose signature's last character was changed only in the two bits decoding ignores", async () => {
		const { signLink, verifyLink } = await approvalLink();
		const token = await signLink(SECRET, claims);
		const [body = "", signature = ""] = token.split(".");
		// A 32-byte MAC is 43 characters: the last one carries the MAC's last 4 bits and 2 spare bits.
		expect(signature).toHaveLength(43);
		const last = BASE64URL.indexOf(signature.at(-1)!);
		const twins = [0, 1, 2, 3].map((spare) => BASE64URL[(last & ~3) | spare]!).filter((twin) => twin !== signature.at(-1));
		expect(twins).toHaveLength(3);
		for (const twin of twins) {
			expect(await verifyLink(SECRET, `${body}.${signature.slice(0, -1)}${twin}`, NOW)).toEqual({ ok: false, reason: "invalid" });
		}
		expect(await verifyLink(SECRET, token, NOW)).toEqual({ ok: true, claims });
	});
});
