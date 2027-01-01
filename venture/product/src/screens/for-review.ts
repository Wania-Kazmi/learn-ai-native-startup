// What our reviewer's page shows besides the week's own screen (docs/screens.md), because the approval rests
// on it: the builder's answers to the questions no rule has settled, what is filled in for each payment and
// what that rests on, the papers as they were read, and what the builder wrote in the chat. Only shown:
// nothing here changes a week. My co-founder's draft of 31 December 2026.
import type { WeekView } from "../dsor/door";
import type { KeptReading } from "../ledger/records";
import type { CaseRecord } from "../process/records";
import { FIELDS, type FieldName } from "../rules/load";
import { twinsOf } from "../week/import";
import { PARTS, type PartName } from "../week/reading";
import type { ForReviewer } from "./data";

const FIELD_WORDS: Record<FieldName, string> = { what_for: "What for", site: "Site", category: "Category" };
const PART_WORDS: Record<PartName, string> = { kind: "Kind", supplier: "Supplier", number: "Number", date: "Date", total: "Total", tax: "Tax", currency: "Currency" };

// The builder's latest answer to each question they answered, by the question's ID.
export function answersIn(records: readonly CaseRecord[]): ForReviewer["answers"] {
	const answers: Record<string, { words?: string; notSure?: true }> = {};
	for (const { what, body } of records) {
		if (what === "answer") answers[String(body.question)] = body.notSure === true ? { notSure: true } : { words: String(body.words) };
	}
	return answers;
}

// `view` is the week as the builder's records hold it, or undefined when they can't be read now.
export function forReviewer(view: WeekView | undefined, readings: readonly Pick<KeptReading, "paper" | "reading">[], records: readonly CaseRecord[]): ForReviewer {
	const said = { answers: answersIn(records), messages: records.filter(({ what }) => what === "message").map(({ body }) => String(body.text)) };
	if (view === undefined) return said;
	const twins = new Set([...twinsOf(view.lines)].flat());
	const payments: Record<string, NonNullable<ForReviewer["payments"]>[string]> = {};
	for (const line of view.lines) {
		const filled = view.fields.filter((field) => field.line === line.id);
		payments[line.id] = {
			filled: filled.map(({ field, value, quote, rule }) => ({ field: FIELD_WORDS[field], value, restsOn: `“${quote}” in the bank's words, by the rule ${rule.doc}, version ${rule.version}` })),
			missing: FIELDS.filter((field) => !filled.some((one) => one.field === field)).map((field) => FIELD_WORDS[field]),
			twin: twins.has(line.id),
		};
	}
	const papers = view.papers.map(({ paper, fileName }) => {
		const reading = readings.find((one) => one.paper === paper)?.reading;
		if (reading === undefined) return { fileName, read: [], unsure: [], notRead: true as const };
		const parts = PARTS.map((part) => ({ part, ...reading[part] }));
		return {
			fileName,
			read: parts.flatMap(({ part, state, text }) => (text === null || (state !== "clear" && state !== "unsure") ? [] : [{ part: PART_WORDS[part], words: text }])),
			unsure: parts.filter(({ state }) => state === "unsure" || state === "unreadable").map(({ part }) => PART_WORDS[part]),
		};
	});
	return { ...said, payments, papers };
}
