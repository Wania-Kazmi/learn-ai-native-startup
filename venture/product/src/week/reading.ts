// A paper's reading (spec.md, section 4). The reader model gives seven parts, each `clear`, `unsure`,
// `unreadable` or `absent` (not written), with its text as read. The code takes only that closed
// answer, checks it, and only ever lowers its trust. A reading is data, never instructions: whatever
// a paper says can only be text in a part, and no reading ever fills a field in this step.
import { z } from "zod";
import { isCurrency, money, toMinor } from "../money";
import { amountValue } from "./amounts";
import { isIsoDay } from "./dates";

export { amountValue };

export const PART_STATES = ["clear", "unsure", "unreadable", "absent"] as const;
export type PartState = (typeof PART_STATES)[number];
export const PARTS = ["kind", "supplier", "number", "date", "total", "tax", "currency"] as const;
export type PartName = (typeof PARTS)[number];

// The parts a usable receipt needs clear, in the order questions about them are asked.
export const REQUIRED_PARTS = ["kind", "supplier", "date", "total"] as const satisfies readonly PartName[];

export const ReadingPart = z.strictObject({
	state: z.enum(PART_STATES),
	text: z.string().nullable(),
});
export type ReadingPart = z.infer<typeof ReadingPart>;

// The reader's answer: exactly the seven parts, nothing more.
export const Reading = z.strictObject({
	kind: ReadingPart,
	supplier: ReadingPart,
	number: ReadingPart,
	date: ReadingPart,
	total: ReadingPart,
	tax: ReadingPart,
	currency: ReadingPart,
});
export type Reading = z.infer<typeof Reading>;

// The kinds of paper (my review desk's spec, section 7). A `not_a_bill` paper never backs a payment.
export const NOT_A_BILL = "not_a_bill";
// The six kinds the reader may answer (prompts/paper-reader.v1.md). Any other kind is unreadable.
export const PAPER_KINDS = ["goods", "work", "fee", "hire", "money_back", NOT_A_BILL] as const;

export type ParsedAnswer = { ok: true; reading: Reading } | { ok: false; problem: string };

// The reader's text answer, taken only if it is JSON with exactly the seven parts.
export function parseReaderAnswer(text: string): ParsedAnswer {
	let json: unknown;
	try {
		json = JSON.parse(text);
	} catch {
		return { ok: false, problem: "The reader's answer wasn't JSON." };
	}
	const parsed = Reading.safeParse(json);
	if (!parsed.success) return { ok: false, problem: "The reader's answer wasn't the seven parts of a reading." };
	return { ok: true, reading: parsed.data };
}

// A reading where nothing could be read: for a PDF, a file the reader couldn't take, or an answer
// that wasn't a reading.
export function unreadableReading(): Reading {
	const unreadable = (): ReadingPart => ({ state: "unreadable", text: null });
	return {
		kind: unreadable(),
		supplier: unreadable(),
		number: unreadable(),
		date: unreadable(),
		total: unreadable(),
		tax: unreadable(),
		currency: unreadable(),
	};
}

const readable = (part: ReadingPart): boolean => part.state === "clear" || part.state === "unsure";
const lower = (part: ReadingPart, state: "unsure" | "unreadable"): ReadingPart => {
	const order: Record<PartState, number> = { clear: 0, unsure: 1, unreadable: 2, absent: 3 };
	return order[part.state] >= order[state] ? part : { state, text: part.text };
};

// The code's check of a reading. It only ever lowers trust, never raises it.
export function checkReading(reading: Reading): Reading {
	const checked: Reading = structuredClone(reading);
	for (const name of PARTS) {
		// A part read with no text has nothing to trust.
		if (readable(checked[name]) && (checked[name].text === null || checked[name].text.trim() === "")) checked[name] = lower(checked[name], "unreadable");
	}
	for (const name of ["total", "tax"] as const) {
		if (readable(checked[name]) && amountValue(checked[name].text ?? "") === undefined) checked[name] = lower(checked[name], "unreadable");
	}
	if (readable(checked.kind) && !(PAPER_KINDS as readonly string[]).includes(checked.kind.text ?? "")) checked.kind = lower(checked.kind, "unreadable");
	if (readable(checked.date) && !isIsoDay(checked.date.text ?? "")) checked.date = lower(checked.date, "unreadable");
	if (readable(checked.currency) && !isCurrency(checked.currency.text ?? "")) checked.currency = lower(checked.currency, "unreadable");
	if (readable(checked.total) && readable(checked.tax)) {
		const total = toMinor(money(amountValue(checked.total.text ?? "")!, "XXX"));
		const tax = toMinor(money(amountValue(checked.tax.text ?? "")!, "XXX"));
		if (tax > total) {
			checked.total = lower(checked.total, "unsure");
			checked.tax = lower(checked.tax, "unsure");
		}
	}
	return checked;
}

// A usable receipt: kind, supplier, date and total all clear, and a kind that isn't `not_a_bill`.
export function isUsableReceipt(reading: Reading): boolean {
	return REQUIRED_PARTS.every((name) => reading[name].state === "clear") && reading.kind.text !== NOT_A_BILL;
}

// The required parts that aren't clear: one question for each.
export function partsToAsk(reading: Reading): PartName[] {
	return REQUIRED_PARTS.filter((name) => reading[name].state !== "clear");
}

// Words that say nothing about who was paid (my review desk's spec, section 6).
const NAME_STOP_WORDS = new Set(["THE", "AND", "OF", "CO", "INV", "INVOICE", "BILL", "REF", "NO", "DR", "CR"]);

// A name as it is compared: in capitals, and each accented letter in its one form.
const asOneForm = (text: string): string => text.normalize("NFC").trim().toUpperCase();

// The words of a name, in any script: split on whatever is neither a letter, with its marks, nor a digit.
function nameTokens(text: string): Set<string> {
	return new Set(
		asOneForm(text)
			.split(/[^\p{L}\p{M}\p{N}]+/u)
			.filter((token) => token.length > 0 && !/^\p{N}+$/u.test(token) && !NAME_STOP_WORDS.has(token)),
	);
}

// Two names agree when every word of the shorter is in the longer, and a shared word has at least
// four letters.
export function namesAgree(a: string, b: string): boolean {
	const left = nameTokens(a);
	const right = nameTokens(b);
	if (left.size === 0 || right.size === 0) return false;
	const [smaller, larger] = left.size <= right.size ? [left, right] : [right, left];
	let longShared = false;
	for (const token of smaller) {
		if (!larger.has(token)) return false;
		if (token.length >= 4) longShared = true;
	}
	return longShared;
}

// Two usable receipts may be one paper when their supplier names agree, or are the same name, however
// short, and their dates and totals are equal. Totals are compared by value: "62,500" and "62500.00"
// are the same total.
export function maybeSamePaper(a: Reading, b: Reading): boolean {
	if (!isUsableReceipt(a) || !isUsableReceipt(b)) return false;
	if (a.date.text !== b.date.text) return false;
	const totalA = amountValue(a.total.text ?? "");
	const totalB = amountValue(b.total.text ?? "");
	if (totalA === undefined || totalB === undefined || totalA !== totalB) return false;
	const [one, other] = [a.supplier.text ?? "", b.supplier.text ?? ""];
	return namesAgree(one, other) || (asOneForm(one) !== "" && asOneForm(one) === asOneForm(other));
}
