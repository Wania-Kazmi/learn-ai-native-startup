// Filling a bank line's fields from the admitted rules (spec.md, sections 4 and 10). A field is
// filled only from an admitted row whose phrase is in the line's words, as whole words side by side
// and in order, and whose direction fits; the first such row wins. A field holds its value, the
// rule's document, version and row, and the quote from the bank's own words. A row's "ask" cell, and
// every field of a line no admitted row fits, is a question with its reason. A model, a payee's name,
// habit or the closest fit never fills a field.
import type { BankLine } from "../week/import";
import type { FieldName, RuleCell } from "./load";
import { FIELDS } from "./load";

// The rules as the code that applies them reads them: only the bank-words rows, as a JSON file of
// rules gives them back, so a row's direction is plain text here. A row whose direction isn't the
// line's never fits.
export interface RulesToApply {
	bankWords: readonly RowToApply[];
}

export interface RowToApply {
	doc: string;
	version: string;
	row: string;
	phrases: readonly (readonly string[])[];
	direction: string;
	fields: Readonly<Record<FieldName, RuleCell>>;
}

export interface RuleRef {
	doc: string;
	version: string;
	row: string;
}

export type FieldPlan =
	| { state: "supported"; value: string; rule: RuleRef; quote: string }
	| { state: "question"; reason: string; rule?: RuleRef };

export const NO_RULE_FITS = "no admitted rule fits this line";
// The same for a person: "admitted" and "line" are words of the rules' tool and of the bank's file.
export const reasonInWords = (reason: string) => (reason === NO_RULE_FITS ? "no approved rule covers this payment yet" : reason);

// A bank line, whole or in part: the rules read only its words and its direction.
export type LineForRules = Pick<BankLine, "words" | "direction"> & Partial<BankLine>;

// The line's words, upper case, split into whole words.
export function wordsOf(text: string): string[] {
	return text
		.toUpperCase()
		.split(/[^A-Z0-9]+/)
		.filter((word) => word !== "");
}

// Whether a phrase's words are in the line's words, side by side and in order.
export function phraseIn(phrase: readonly string[], words: readonly string[]): boolean {
	if (phrase.length === 0) return false;
	for (let start = 0; start + phrase.length <= words.length; start += 1) {
		if (phrase.every((word, index) => words[start + index] === word)) return true;
	}
	return false;
}

// The first admitted row that fits the line, and the phrase that fitted.
export function rowFor(line: LineForRules, rules: RulesToApply): { row: RowToApply; phrase: readonly string[] } | undefined {
	const words = wordsOf(line.words);
	for (const row of rules.bankWords) {
		if (row.direction !== line.direction) continue;
		const phrase = row.phrases.find((candidate) => phraseIn(candidate, words));
		if (phrase) return { row, phrase };
	}
	return undefined;
}

export function fieldsForLine(line: LineForRules, rules: RulesToApply): Record<FieldName, FieldPlan> {
	const found = rowFor(line, rules);
	const plan = {} as Record<FieldName, FieldPlan>;
	for (const field of FIELDS) {
		if (!found) {
			plan[field] = { state: "question", reason: NO_RULE_FITS };
			continue;
		}
		const rule: RuleRef = { doc: found.row.doc, version: found.row.version, row: found.row.row };
		const cell = found.row.fields[field];
		plan[field] = "value" in cell ? { state: "supported", value: cell.value, rule, quote: found.phrase.join(" ") } : { state: "question", reason: cell.ask, rule };
	}
	return plan;
}
