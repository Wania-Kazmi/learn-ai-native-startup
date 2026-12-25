// Planning a week's fields, and the hard checks a week must pass before it is put to our reviewer
// and before it goes back (spec.md, section 4; my review desk's spec, section 9, the checks that need
// no spreadsheet). K4, K7 and K9 to K12 need the linking rules and the spreadsheet, and come with
// them in step 19.
import { money, sum } from "../money";
import { fieldsForLine, phraseIn, rowFor, wordsOf, type RuleRef, type RulesToApply } from "../rules/engine";
import { FIELDS, type FieldName } from "../rules/load";
import { importFingerprint } from "./fingerprint";
import type { BankLine, Control } from "./import";
import type { Reading } from "./reading";

// A field filled from an admitted rule: its value, the rule's document, version and row, the quote
// from the bank's own words, and where the value came from. In this step, only `bank_words`.
export interface FieldRecord {
	line: string;
	field: FieldName;
	value: string;
	rule: RuleRef;
	quote: string;
	source: "bank_words";
}

// What a question is about (spec.md, sections 4 and 5).
export type QuestionAbout =
	| { kind: "field"; line: string; field: FieldName }
	| { kind: "paper"; paper: string; part: string }
	| { kind: "duplicate"; paper: string; earlier: { week: string; paper: string } }
	| { kind: "week"; reason: string };

export interface PlannedQuestion {
	id: string;
	about: QuestionAbout;
	reason: string;
	rule?: RuleRef;
}

// A question's ID, made from what it is about, so the same question is never asked twice.
export function questionId(about: QuestionAbout): string {
	switch (about.kind) {
		case "field":
			return `field:${about.line}:${about.field}`;
		case "paper":
			return `paper:${about.paper}:${about.part}`;
		case "duplicate":
			return `duplicate:${about.paper}:${about.earlier.week}:${about.earlier.paper}`;
		case "week":
			return `week:${about.reason}`;
	}
}

// The KSoR documents and versions some fields rest on, each once, in the order first used: what a
// decision about those fields relied on (spec.md, section 11.9).
export function documentsReliedOn(fields: readonly { rule: RuleRef }[]): { document: string; version: string }[] {
	const seen = new Map<string, { document: string; version: string }>();
	for (const { rule } of fields) seen.set(`${rule.doc} ${rule.version}`, { document: rule.doc, version: rule.version });
	return [...seen.values()];
}

// The week's fields from the admitted rules, and a question for every field they can't fill.
export function planWeek(lines: readonly BankLine[], rules: RulesToApply): { fields: FieldRecord[]; questions: PlannedQuestion[] } {
	const fields: FieldRecord[] = [];
	const questions: PlannedQuestion[] = [];
	for (const line of lines) {
		const plan = fieldsForLine(line, rules);
		for (const field of FIELDS) {
			const planned = plan[field];
			if (planned.state === "supported") {
				fields.push({ line: line.id, field, value: planned.value, rule: planned.rule, quote: planned.quote, source: "bank_words" });
			} else {
				const about: QuestionAbout = { kind: "field", line: line.id, field };
				const question: PlannedQuestion = { id: questionId(about), about, reason: planned.reason };
				if (planned.rule) question.rule = planned.rule;
				questions.push(question);
			}
		}
	}
	return { fields, questions };
}

export interface WeekToCheck {
	// What the door kept of the import: its fingerprint and its control totals.
	imported: { fingerprint: string; control: Control };
	// The bank lines as the builder's records hold them now.
	stored: readonly BankLine[];
	fields: readonly { line: string; field: string; value: string; rule: RuleRef; quote: string; source: string; evidence?: unknown }[];
	questions: readonly { about: QuestionAbout | { kind: string }; status?: string }[];
	readings: readonly { paper: string; reading: unknown }[];
	rules: RulesToApply;
}

export interface CheckFailure {
	// K4, K7 and K9 to K12 are the spreadsheet's (src/sheet/week-sheet.ts, step 19).
	check: "K1" | "K2" | "K3" | "K4" | "K5" | "K6" | "K7" | "K8" | "K9" | "K10" | "K11" | "K12";
	text: string;
}

const bankFacts = (line: BankLine) => ({
	id: line.id,
	date: line.date,
	words: line.words,
	direction: line.direction,
	amount: line.amount,
	currency: line.currency,
});

export async function runHardChecks(week: WeekToCheck): Promise<{ passed: boolean; failed: CheckFailure[] }> {
	const failed: CheckFailure[] = [];
	const fail = (check: CheckFailure["check"], text: string) => failed.push({ check, text });
	const { control } = week.imported;
	const lineIds = new Set(week.stored.map((line) => line.id));

	// K1: every bank line of the import, exactly once, in bank order.
	const expected = Array.from({ length: control.count }, (_, index) => `L${String(index + 1).padStart(2, "0")}`);
	const ids = week.stored.map((line) => line.id);
	if (ids.length !== expected.length || ids.some((id, index) => id !== expected[index])) {
		fail("K1", `The week has the bank lines ${ids.join(", ") || "none"}, but the import had ${expected.join(", ")}, in that order.`);
	}

	// K2: no bank fact has changed since the import.
	if (importFingerprint(week.stored.map(bankFacts)) !== week.imported.fingerprint) {
		fail("K2", "A bank line's date, words, amount or direction is not what the bank export said.");
	}

	// K3: money out and money in equal the import's control totals.
	try {
		const out = sum(
			week.stored.filter((line) => line.direction === "out").map((line) => money(line.amount, line.currency)),
			control.currency,
		);
		const into = sum(
			week.stored.filter((line) => line.direction === "in").map((line) => money(line.amount, line.currency)),
			control.currency,
		);
		if (out.amount !== control.moneyOut || into.amount !== control.moneyIn) {
			fail("K3", `Money out ${out.amount} and money in ${into.amount} don't equal the bank export's ${control.moneyOut} and ${control.moneyIn}.`);
		}
	} catch (error) {
		fail("K3", `The week's money can't be added up: ${error instanceof Error ? error.message : String(error)}`);
	}

	// K5: every supported field names an admitted rule, holds the value its row gives for that field,
	// and quotes one of the row's phrases, found in the line's words.
	failed.push(...k5Failures(week.fields, week.stored, week.rules));

	// K6: every waiting field has exactly one open question, and every open question about a field
	// points at a waiting field of a line that exists.
	const open = week.questions.filter((question) => question.status === undefined || question.status === "open");
	const fieldQuestions = open.flatMap((question) => (question.about.kind === "field" ? [question.about as { kind: "field"; line: string; field: string }] : []));
	const filled = new Set<string>();
	for (const field of week.fields) {
		const at = `${field.line} ${field.field}`;
		if (filled.has(at)) fail("K6", `${at} is recorded twice.`);
		filled.add(at);
	}
	for (const line of week.stored) {
		for (const field of FIELDS) {
			const at = `${line.id} ${field}`;
			if (filled.has(at)) continue;
			const asked = fieldQuestions.filter((about) => about.line === line.id && about.field === field).length;
			if (asked !== 1) fail("K6", `${at} is waiting, and has ${asked} open questions instead of one.`);
		}
	}
	for (const about of fieldQuestions) {
		if (!lineIds.has(about.line)) fail("K6", `A question asks about ${about.line}, which the week doesn't have.`);
		else if (filled.has(`${about.line} ${about.field}`)) fail("K6", `A question asks about ${about.line} ${about.field}, which is already filled.`);
	}

	// K8: in this step, only the bank's own words are evidence. No field's value came from a model, a
	// reading (clear or not) or a paper.
	failed.push(...k8Failures(week.fields, week.readings));

	return { passed: failed.length === 0, failed };
}

// A field as the checks read it: what it holds and where its value came from.
type FieldToCheck = WeekToCheck["fields"][number];

// K5 for each field: it names an admitted rule, holds the value the rule's row gives for that field,
// and quotes one of the row's phrases, found in the line's words, with the line's direction. The row
// must also be the one the admitted rules pick for the line, the first that fits (spec.md, section 4),
// so two rows never fill one line and a row that a later rule now beats no longer counts. The door
// runs it on every field before it records one and again before a week goes back (src/dsor/door.ts),
// and the hard checks on the week.
export function k5Failures(fields: readonly FieldToCheck[], stored: readonly BankLine[], rules: RulesToApply): CheckFailure[] {
	const failed: CheckFailure[] = [];
	for (const field of fields) {
		const where = `${field.line} ${field.field}`;
		const row = rules.bankWords.find((candidate) => candidate.doc === field.rule.doc && candidate.version === field.rule.version && candidate.row === field.rule.row);
		const line = stored.find((candidate) => candidate.id === field.line);
		if (!row) {
			failed.push({ check: "K5", text: `${where} names ${field.rule.doc} ${field.rule.row}, which isn't an admitted rule.` });
			continue;
		}
		const cell = (FIELDS as readonly string[]).includes(field.field) ? row.fields[field.field as FieldName] : undefined;
		if (!cell || !("value" in cell) || cell.value !== field.value) {
			failed.push({ check: "K5", text: `${where} holds "${field.value}", which its rule's row doesn't give for that field.` });
		}
		const phrases = row.phrases.map((phrase) => phrase.join(" "));
		if (!line || !phrases.includes(field.quote) || !phraseIn(wordsOf(field.quote), wordsOf(line.words)) || row.direction !== line.direction) {
			failed.push({ check: "K5", text: `${where} quotes "${field.quote}", which isn't its rule's phrase in the line's words.` });
		}
		const picked = line ? rowFor(line, rules)?.row : undefined;
		if (picked && (picked.doc !== row.doc || picked.version !== row.version || picked.row !== row.row)) {
			failed.push({ check: "K5", text: `${where} names ${row.row}, but the row the admitted rules pick for this line is ${picked.row}.` });
		}
	}
	return failed;
}

// K8 for each field: in this step, only the bank's own words fill a field.
export function k8Failures(fields: readonly FieldToCheck[], readings: WeekToCheck["readings"] = []): CheckFailure[] {
	const failed: CheckFailure[] = [];
	const read = new Map(readings.map((entry) => [entry.paper, entry.reading as Reading]));
	for (const field of fields) {
		if (field.source !== "bank_words") {
			const evidence = field.evidence as { paper?: string; part?: string } | undefined;
			const part = evidence?.paper && evidence.part ? read.get(evidence.paper)?.[evidence.part as keyof Reading] : undefined;
			const unclear = part !== undefined && part.state !== "clear" ? ", from a part that wasn't read clearly" : "";
			failed.push({ check: "K8", text: `${field.line} ${field.field} came from ${field.source}${unclear}: only the bank's own words fill a field in this step.` });
		}
	}
	return failed;
}
