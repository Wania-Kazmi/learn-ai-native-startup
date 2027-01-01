// The checked week's spreadsheet (spec.md, sections 12.3 and 12.4): what goes on each of its two
// tabs, built from the week as the door gives it and Ledger Desk's own questions and answers, and
// the hard checks K4, K7 and K9 to K12, which it must pass before the week can go back.
//
// It is built only for a week that passed the checks of section 4 (K1, K2, K3, K5, K6 and K8), so
// a broken week fails those, once, and these checks look at the sheet itself: each one fails when
// one thing on a copy of a good sheet, or in its file, is broken.
import { fromMinor, money, toMinor } from "../money";
import { reasonInWords, type RulesToApply } from "../rules/engine";
import { FIELDS, type FieldName } from "../rules/load";
import { canonicalJson, sha256Hex } from "../week/canonical";
import type { QuestionAbout } from "../week/check";
import type { BankLine, Control } from "../week/import";
import { type Cell, readWorkbook, type SheetRow, type Tab, writeWorkbook } from "./xlsx";

export const CHECKED_TAB = "Checked payments";
export const QUESTIONS_TAB = "Questions to answer";
export const NONE_OF_THESE = "None of these";
export const FIXED_SITES = ["Office", "Not a site cost", "Shared between sites"] as const;
export const SITE_NOT_KNOWN = "Site not known yet";
export const BANK_WORDS = "Bank's words";
export const NOTHING_YET = "Nothing yet";
const NOT_LINKED = "No admitted rule links a paper to a bank line yet.";

export const XLSX_TYPE = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

// Where a process's spreadsheet is kept, in the papers bucket, under its company (spec.md, 12.3).
export const sheetObjectKey = (company: string, week: string, process: string) => `org:${company}/sheets/${week}/${process}.xlsx`;

export interface SheetQuestionInput {
	id: string;
	about: QuestionAbout;
	reason: string;
	status: "open" | "answered";
	// What settled an answered question: in this step, only an admitted rule's row.
	answeredBy?: { row?: unknown } | null;
}

export interface SheetInput {
	week: string;
	control: Control;
	// The bank lines as the builder's records hold them, in bank order.
	lines: readonly BankLine[];
	// Each filled field, with its fingerprint (fieldFingerprint of the door's record of it), so an
	// acceptance counts only for the field as it is now.
	fields: readonly { line: string; field: string; value: string; source?: string; fingerprint?: string }[];
	questions: readonly SheetQuestionInput[];
	// The builder's answers in the order they were recorded: the latest to a question is the one shown.
	// Words null means "I'm not sure".
	answers: readonly { question: string; words: string | null }[];
	papers: readonly { paper: string; fileName: string }[];
	// Our reviewer's reviews, in the order they were recorded: the latest to a field counts. None is
	// applied in this step.
	reviews: readonly SheetReview[];
	rules: RulesToApply;
	// The company's sites. None is recorded in this step.
	sites: readonly string[];
}

// Our reviewer's review of one field, as the sheet shows it: an acceptance names the field it
// accepted by its fingerprint, never its value; a correction carries our reviewer's value and the
// quote of its basis, found again in the bank's words or the message it points at.
export type SheetReview =
	| { line: string; field: string; action: "accept"; filled: string }
	| { line: string; field: string; action: "correct"; value: string; basis: { kind: string; ref: string; quote: string } };

// A filled field's fingerprint: the SHA-256 of the door's record of it (its value, the rule that
// filled it and the rule's quote), in canonical JSON. An acceptance keeps this, never the value, so
// the case file copies none of the builder's records (spec.md, section 11).
export function fieldFingerprint(record: object): string {
	return sha256Hex(canonicalJson(record));
}

export type FieldCell = { kind: "filled"; value: string; restsOn: string } | { kind: "asked"; question: string | null };

export interface SheetLine {
	no: number;
	line: string;
	date: string;
	words: string;
	direction: "in" | "out";
	amount: string;
	status: "Checked" | "Waiting";
	cells: Record<FieldName, FieldCell>;
	paper: string | null;
	// The names (Q1, Q2 and on) of the open questions about this line.
	questions: string[];
	// The filled fields whose value our reviewer accepted, as it is now.
	accepted: FieldName[];
	// Looked at by a person: every filled field accepted, and at least one filled.
	lookedAt: boolean;
}

export interface SheetCorrection {
	payment: number | null;
	line: string;
	field: string;
	value: string;
	basis: string;
	quote: string;
}

export interface SheetQuestion {
	name: string;
	id: string;
	payment: number | null;
	about: string;
	question: string;
	why: string;
	who: string;
	answer: string;
	enteredBy: string;
	status: string;
}

export interface WeekSheet {
	week: string;
	control: Control;
	lines: SheetLine[];
	questions: SheetQuestion[];
	notLinked: { paper: string; fileName: string; reason: string }[];
	// Our reviewer's latest correction of each field, not applied yet.
	corrections: SheetCorrection[];
	bySite: { group: string; amount: string }[];
	byBasis: { basis: string; amount: string }[];
	// Added up from the sheet's own rows.
	moneyOut: string;
	moneyIn: string;
}

export type SheetCheck = "K4" | "K7" | "K9" | "K10" | "K11" | "K12";

export interface SheetFailure {
	check: SheetCheck;
	text: string;
}

const BASIS_WORDS: Record<string, string> = { bank_words: "The bank's words of", paper: "The paper", message: "The message" };

const FIELD_LABEL: Record<FieldName, string> = { what_for: "What for", site: "Site", category: "Category" };
const FIELD_QUESTION: Record<FieldName, string> = {
	what_for: "What was this payment for?",
	site: "Which site was it for: one of your sites, Office, Not a site cost, or Shared between sites?",
	category: "Which category does it go in?",
};

// The category codes the admitted rules give. None, until a document is admitted.
export function admittedCategories(rules: RulesToApply): Set<string> {
	const codes = new Set<string>();
	for (const row of rules.bankWords) {
		const cell = row.fields.category;
		if ("value" in cell) codes.add(cell.value);
	}
	return codes;
}

const minor = (amount: string, currency: string) => toMinor(money(amount, currency));
const total = (amounts: readonly string[], currency: string) => fromMinor(amounts.reduce((sum, amount) => sum + minor(amount, currency), 0n), currency).amount;

export function aboutWords(about: QuestionAbout): { about: string; question: string } {
	switch (about.kind) {
		case "field":
			return { about: FIELD_LABEL[about.field], question: FIELD_QUESTION[about.field] };
		case "paper":
			return { about: "A paper", question: "What does this part of the paper say?" };
		case "duplicate":
			return { about: "A paper sent twice", question: "Is this the same paper as one you sent before?" };
		case "week":
			return { about: "The week", question: about.reason };
	}
}

// Why a question is asked, for a person who doesn't have the spreadsheet: only that lists the papers by their
// IDs, so here a receipt is called by its file's name. `named` gives that name, for a paper of this week.
export function whyAsked({ about, reason }: { about: QuestionAbout; reason: string }, week: string, named: (paper: string) => string | undefined): string {
	if (about.kind === "paper") return reason.replace(/^Paper [^:]+: (.)/, (_all, first: string) => first.toUpperCase());
	if (about.kind !== "duplicate") return reasonInWords(reason);
	const { earlier } = about;
	const other = earlier.week === week ? (named(earlier.paper) ?? "another receipt of this week") : `a receipt of week ${earlier.week}`;
	return `It has the same supplier, date and total as ${other}, so it may be one receipt sent twice.`;
}

export function buildWeekSheet(input: SheetInput): WeekSheet {
	const currency = input.control.currency;
	const lineIndex = new Map(input.lines.map((line, index) => [line.id, index]));
	const fieldOrder = (field: string) => FIELDS.indexOf(field as FieldName);

	// The builder's questions, in bank order, named Q1, Q2 and on. A question left for a person at
	// Ledger Desk (about the week itself) isn't the builder's to answer, so it isn't on the sheet.
	const ordered = input.questions
		.filter((question) => question.about.kind !== "week")
		.map((question) => ({
			question,
			at: question.about.kind === "field" ? (lineIndex.get(question.about.line) ?? Number.MAX_SAFE_INTEGER) : Number.MAX_SAFE_INTEGER,
			field: question.about.kind === "field" ? fieldOrder(question.about.field) : FIELDS.length,
		}))
		.sort((a, b) => a.at - b.at || a.field - b.field || (a.question.id < b.question.id ? -1 : a.question.id > b.question.id ? 1 : 0));
	const nameOf = new Map(ordered.map(({ question }, index) => [question.id, `Q${index + 1}`]));

	const latest = new Map<string, string | null>();
	for (const answer of input.answers) latest.set(answer.question, answer.words);

	const filled = new Map(input.fields.map((field) => [`${field.line} ${field.field}`, field]));
	const reviewed = new Map<string, SheetReview>();
	for (const review of input.reviews) reviewed.set(`${review.line} ${review.field}`, review);
	const openAbout = new Map<string, string>();
	for (const { question } of ordered) {
		if (question.status === "open" && question.about.kind === "field") openAbout.set(`${question.about.line} ${question.about.field}`, question.id);
	}

	const lines: SheetLine[] = input.lines.map((line, index) => {
		const cells = {} as Record<FieldName, FieldCell>;
		const questions: string[] = [];
		for (const field of FIELDS) {
			const record = filled.get(`${line.id} ${field}`);
			if (record) {
				cells[field] = { kind: "filled", value: record.value, restsOn: record.source === "bank_words" || record.source === undefined ? BANK_WORDS : record.source };
				continue;
			}
			const asked = openAbout.get(`${line.id} ${field}`);
			const name = asked === undefined ? null : (nameOf.get(asked) ?? null);
			cells[field] = { kind: "asked", question: name };
			if (name !== null) questions.push(name);
		}
		const checked = FIELDS.every((field) => cells[field].kind === "filled");
		const filledFields = FIELDS.filter((field) => cells[field].kind === "filled");
		const accepted = filledFields.filter((field) => {
			const review = reviewed.get(`${line.id} ${field}`);
			const fingerprint = filled.get(`${line.id} ${field}`)?.fingerprint;
			return review?.action === "accept" && fingerprint !== undefined && review.filled === fingerprint;
		});
		return {
			no: index + 1,
			line: line.id,
			date: line.date,
			words: line.words,
			direction: line.direction,
			amount: line.amount,
			status: checked ? "Checked" : "Waiting",
			cells,
			paper: null,
			questions,
			accepted,
			lookedAt: filledFields.length > 0 && accepted.length === filledFields.length,
		};
	});

	const questions: SheetQuestion[] = ordered.map(({ question }) => {
		const words = aboutWords(question.about);
		const at = question.about.kind === "field" ? lineIndex.get(question.about.line) : undefined;
		const answered = latest.has(question.id);
		const answer = latest.get(question.id);
		const row = question.answeredBy && typeof question.answeredBy.row === "string" ? question.answeredBy.row : undefined;
		return {
			name: nameOf.get(question.id)!,
			id: question.id,
			payment: at === undefined ? null : at + 1,
			about: words.about,
			question: words.question,
			why: reasonInWords(question.reason),
			who: "You",
			answer: answered ? (answer ?? "Not sure") : "",
			enteredBy: answered ? "Builder" : question.status === "answered" && row !== undefined ? `Rule ${row}` : "",
			status: question.status === "answered" ? "Settled by a rule" : answered ? "Answered, not applied yet" : "Open",
		};
	});

	const out = lines.filter((line) => line.direction === "out");
	const groups = new Map<string, string[]>([...input.sites, ...FIXED_SITES, SITE_NOT_KNOWN].map((group) => [group, []]));
	const basis = new Map<string, string[]>([
		[BANK_WORDS, []],
		[NOTHING_YET, []],
	]);
	for (const line of out) {
		const site = line.cells.site;
		const group = site.kind === "filled" ? site.value : SITE_NOT_KNOWN;
		// A site no group expects gets its own group, so its money is never lost; K7 refuses it.
		if (!groups.has(group)) groups.set(group, []);
		groups.get(group)!.push(line.amount);
		basis.get(line.status === "Checked" ? BANK_WORDS : NOTHING_YET)!.push(line.amount);
	}

	return {
		week: input.week,
		control: input.control,
		lines,
		questions,
		notLinked: input.papers.map((paper) => ({ paper: paper.paper, fileName: paper.fileName, reason: NOT_LINKED })),
		corrections: [...reviewed.values()]
			.filter((review): review is Extract<SheetReview, { action: "correct" }> => review.action === "correct")
			.map((review) => ({
				payment: lineIndex.has(review.line) ? lineIndex.get(review.line)! + 1 : null,
				line: review.line,
				field: review.field,
				value: review.value,
				basis: `${BASIS_WORDS[review.basis.kind] ?? review.basis.kind} ${review.basis.ref}`,
				quote: review.basis.quote,
			}))
			.sort((a, b) => (a.payment ?? Number.MAX_SAFE_INTEGER) - (b.payment ?? Number.MAX_SAFE_INTEGER) || fieldOrder(a.field) - fieldOrder(b.field)),
		bySite: [...groups].map(([group, amounts]) => ({ group, amount: total(amounts, currency) })),
		byBasis: [...basis].map(([name, amounts]) => ({ basis: name, amount: total(amounts, currency) })),
		moneyOut: total(
			out.map((line) => line.amount),
			currency,
		),
		moneyIn: total(
			lines.filter((line) => line.direction === "in").map((line) => line.amount),
			currency,
		),
	};
}

const cellText = (cell: FieldCell) => (cell.kind === "filled" ? cell.value : `Asked: ${cell.question ?? "no question"}`);
const restsOn = (cell: FieldCell) => (cell.kind === "filled" ? cell.restsOn : NOTHING_YET);

export const CHECKED_HEADER = (currency: string) => [
	"No.",
	"Date",
	"Bank description",
	`Money out (${currency})`,
	`Money in (${currency})`,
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
];

export const QUESTIONS_HEADER = (currency: string) => [
	"Question no.",
	"Payment no.",
	"Date",
	"Bank description",
	`Money out (${currency})`,
	`Money in (${currency})`,
	"About",
	"Question",
	"Why we ask",
	"Who answers",
	"Answer",
	"Entered by",
	"Status",
];

const text = (line: string): SheetRow => ({ cells: [line] });

// The sheet's two tabs, as the file shows them.
export function sheetTabs(sheet: WeekSheet): Tab[] {
	const { control } = sheet;
	const currency = control.currency;
	const checked = sheet.lines.filter((line) => line.status === "Checked").length;
	const n = sheet.lines.length;
	const amountOf = (line: SheetLine, direction: "in" | "out"): Cell => (line.direction === direction ? { amount: line.amount } : null);

	const checkedRows: SheetRow[] = [
		{ cells: [`Ledger Desk: checked payments for the week ${sheet.week}`], bold: true },
		text(`Bank export: ${control.count} lines, money out ${control.moneyOut} ${currency}, money in ${control.moneyIn} ${currency}.`),
		text(`This sheet: ${n} lines, money out ${sheet.moneyOut} ${currency}, money in ${sheet.moneyIn} ${currency}.`),
		text("Balances: each one that follows an earlier balance in the bank export was checked against it when it was imported."),
		text(`Checked ${checked} of ${n}. Waiting ${n - checked}.`),
		text(`Money out by what it rests on: ${sheet.byBasis.map((group) => `${group.basis} ${group.amount}`).join("; ")}.`),
		text(`Money out by site: ${sheet.bySite.map((group) => `${group.group} ${group.amount}`).join("; ")}. Money in isn't taken off any site.`),
		text("This follows payments, not deliveries. Cash paid on site and unpaid bills are not in it. Don't use these figures to bill a client or to judge a house's profit."),
		text(
			"Checked means an admitted rule finds the field in the bank's own words. It doesn't mean the payment was right, approved or allowed for tax. Nothing here was posted to any books. Nobody was paid. It isn't a tax filing, and it isn't signed off.",
		),
		{ cells: [] },
		{ cells: CHECKED_HEADER(currency), bold: true },
		...sheet.lines.map((line) => ({
			cells: [
				String(line.no),
				line.date,
				line.words,
				amountOf(line, "out"),
				amountOf(line, "in"),
				line.status,
				cellText(line.cells.what_for),
				restsOn(line.cells.what_for),
				cellText(line.cells.site),
				restsOn(line.cells.site),
				cellText(line.cells.category),
				restsOn(line.cells.category),
				line.paper ?? "",
				line.questions.join(", "),
				line.lookedAt ? "Yes" : "No",
			],
		})),
		{ cells: ["Total", "", "", { amount: sheet.moneyOut }, { amount: sheet.moneyIn }], bold: true },
	];

	const byLine = new Map(sheet.lines.map((line) => [line.no, line]));
	const questionRows: SheetRow[] = [
		{ cells: QUESTIONS_HEADER(currency), bold: true },
		...sheet.questions.map((question) => {
			const line = question.payment === null ? undefined : byLine.get(question.payment);
			return {
				cells: [
					question.name,
					question.payment === null ? "" : String(question.payment),
					line?.date ?? "",
					line?.words ?? "",
					line ? amountOf(line, "out") : null,
					line ? amountOf(line, "in") : null,
					question.about,
					question.question,
					question.why,
					question.who,
					question.answer,
					question.enteredBy,
					question.status,
				],
			};
		}),
		{ cells: [] },
		{ cells: ["Papers not linked to a payment"], bold: true },
		{ cells: ["Paper", "File name", "Why it isn't linked"], bold: true },
		...sheet.notLinked.map((paper) => ({ cells: [paper.paper, paper.fileName, paper.reason] })),
		{ cells: [] },
		{ cells: ["Our reviewer's corrections, not applied yet"], bold: true },
		{ cells: ["Payment no.", "About", "Corrected to", "Basis", "Quote"], bold: true },
		...sheet.corrections.map((correction) => ({
			cells: [
				correction.payment === null ? "" : String(correction.payment),
				FIELD_LABEL[correction.field as FieldName] ?? correction.field,
				correction.value,
				correction.basis,
				correction.quote,
			],
		})),
	];

	return [
		{ name: CHECKED_TAB, widths: [6, 12, 40, 16, 16, 10, 28, 16, 22, 16, 12, 16, 14, 14, 10], rows: checkedRows },
		{ name: QUESTIONS_TAB, widths: [12, 12, 12, 40, 16, 16, 14, 48, 40, 12, 32, 12, 24], rows: questionRows },
	];
}

export function writeWeekSheet(sheet: WeekSheet): Uint8Array {
	return writeWorkbook(sheetTabs(sheet));
}

// K4, K7, K9, K10 and K11, on the sheet as built.
export function sheetFailures(sheet: WeekSheet, input: SheetInput): SheetFailure[] {
	const failed: SheetFailure[] = [];
	const fail = (check: SheetCheck, text: string) => failed.push({ check, text });
	const currency = input.control.currency;

	// K4: every paper of the week is in exactly one place, and a paper is linked only by a rule.
	const places = new Map<string, number>();
	for (const line of sheet.lines) {
		if (line.paper === null) continue;
		places.set(line.paper, (places.get(line.paper) ?? 0) + 1);
		fail("K4", `Payment ${line.no} names the paper ${line.paper}, but no admitted rule links a paper to a bank line yet.`);
	}
	for (const paper of sheet.notLinked) {
		places.set(paper.paper, (places.get(paper.paper) ?? 0) + 1);
		if (paper.reason.trim() === "") fail("K4", `The paper ${paper.paper} is on the list of papers not linked without a reason.`);
	}
	const papers = new Set(input.papers.map((paper) => paper.paper));
	for (const paper of papers) {
		const count = places.get(paper) ?? 0;
		if (count !== 1) fail("K4", `The paper ${paper} is in ${count} places on the sheet instead of one.`);
	}
	for (const paper of places.keys()) if (!papers.has(paper)) fail("K4", `The sheet names the paper ${paper}, which the week doesn't have.`);

	// K7: every category is one an admitted rule gives, or None of these; every site is one we know.
	const categories = admittedCategories(input.rules);
	const sites = new Set<string>([...input.sites, ...FIXED_SITES]);
	for (const line of sheet.lines) {
		const { site, category } = line.cells;
		if (category.kind === "filled" && category.value !== NONE_OF_THESE && !categories.has(category.value)) {
			fail("K7", `Payment ${line.no}'s category ${category.value} isn't one an admitted rule gives, or ${NONE_OF_THESE}.`);
		}
		if (site.kind === "filled" && !sites.has(site.value)) {
			fail("K7", `Payment ${line.no}'s site ${site.value} isn't one of the company's sites, ${FIXED_SITES.join(", ")}.`);
		}
	}

	// K9: the groups by site and by what they rest on add up to money out, and money in to money in.
	try {
		const out = sheet.lines.filter((line) => line.direction === "out").reduce((sum, line) => sum + minor(line.amount, currency), 0n);
		const into = sheet.lines.filter((line) => line.direction === "in").reduce((sum, line) => sum + minor(line.amount, currency), 0n);
		const bySite = sheet.bySite.reduce((sum, group) => sum + minor(group.amount, currency), 0n);
		const byBasis = sheet.byBasis.reduce((sum, group) => sum + minor(group.amount, currency), 0n);
		const shown = (value: bigint) => fromMinor(value, currency).amount;
		if (bySite !== out) fail("K9", `Money out by site adds up to ${shown(bySite)}, but the sheet's money out is ${shown(out)}.`);
		if (byBasis !== out) fail("K9", `Money out by what it rests on adds up to ${shown(byBasis)}, but the sheet's money out is ${shown(out)}.`);
		if (minor(sheet.moneyOut, currency) !== out) fail("K9", `The sheet shows money out ${sheet.moneyOut}, but its payments add up to ${shown(out)}.`);
		if (minor(sheet.moneyIn, currency) !== into) fail("K9", `The sheet shows money in ${sheet.moneyIn}, but its payments add up to ${shown(into)}.`);
	} catch (error) {
		fail("K9", `The sheet's money can't be added up: ${error instanceof Error ? error.message : String(error)}`);
	}

	// K10: checked if and only if all three fields are filled; looked at only when every filled field
	// was accepted, as it is now.
	for (const line of sheet.lines) {
		const all = FIELDS.every((field) => line.cells[field].kind === "filled");
		if ((line.status === "Checked") !== all) {
			fail("K10", `Payment ${line.no} is marked ${line.status}, but ${all ? "all three of its fields are" : "not all three of its fields are"} filled.`);
		}
		const filledFields = FIELDS.filter((field) => line.cells[field].kind === "filled");
		const everyAccepted = filledFields.length > 0 && filledFields.every((field) => line.accepted.includes(field));
		if (line.lookedAt && !everyAccepted) fail("K10", `Payment ${line.no} is marked looked at, but our reviewer didn't accept every filled field.`);
	}

	// K11: every question named on tab 1 is on tab 2, and every payment named on tab 2 is on tab 1.
	const names = new Set(sheet.questions.map((question) => question.name));
	const payments = new Set(sheet.lines.map((line) => line.no));
	for (const line of sheet.lines) {
		for (const field of FIELDS) {
			const cell = line.cells[field];
			if (cell.kind !== "asked") continue;
			if (cell.question === null) fail("K11", `Payment ${line.no}'s ${FIELD_LABEL[field]} is waiting, and names no question.`);
			else if (!names.has(cell.question)) fail("K11", `Payment ${line.no}'s ${FIELD_LABEL[field]} names ${cell.question}, which isn't on the questions tab.`);
		}
		for (const name of line.questions) if (!names.has(name)) fail("K11", `Payment ${line.no} names ${name}, which isn't on the questions tab.`);
	}
	for (const question of sheet.questions) {
		if (question.payment !== null && !payments.has(question.payment)) fail("K11", `${question.name} names payment ${question.payment}, which isn't on the checked payments tab.`);
	}
	for (const correction of sheet.corrections) {
		if (correction.payment === null || !payments.has(correction.payment)) fail("K11", `A correction names ${correction.line}, which isn't on the checked payments tab.`);
	}
	return failed;
}

// K12: the file, read back, has one row per bank line and the bank export's two totals.
export function readBackFailures(bytes: Uint8Array, input: SheetInput): SheetFailure[] {
	const failed: SheetFailure[] = [];
	const fail = (text: string) => failed.push({ check: "K12", text });
	const currency = input.control.currency;
	try {
		const tabs = readWorkbook(bytes);
		const names = tabs.map((tab) => tab.name);
		if (names.join("|") !== [CHECKED_TAB, QUESTIONS_TAB].join("|")) fail(`The file's tabs are ${names.join(", ")}, not ${CHECKED_TAB} and ${QUESTIONS_TAB}.`);
		const rows = tabs.find((tab) => tab.name === CHECKED_TAB)?.rows ?? [];
		const header = rows.findIndex((row) => row[0] === "No.");
		const end = rows.findIndex((row, index) => index > header && row[0] === "Total");
		if (header < 0 || end < 0) {
			fail("The file's checked payments tab has no header row or no totals row.");
			return failed;
		}
		const payments = rows.slice(header + 1, end);
		if (payments.length !== input.lines.length) fail(`The file has ${payments.length} payment rows, but the week has ${input.lines.length} bank lines.`);
		const column = (index: number) => {
			let sum = 0n;
			for (const row of payments) {
				const cell = row[index];
				if (cell !== null && cell !== undefined) sum += minor(cell, currency);
			}
			return fromMinor(sum, currency).amount;
		};
		const out = column(3);
		const into = column(4);
		if (out !== input.control.moneyOut || into !== input.control.moneyIn) {
			fail(`The file's payments add up to money out ${out} and money in ${into}, not the bank export's ${input.control.moneyOut} and ${input.control.moneyIn}.`);
		}
	} catch (error) {
		fail(`The file can't be read back: ${error instanceof Error ? error.message : String(error)}`);
	}
	return failed;
}
