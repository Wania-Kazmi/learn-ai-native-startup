// The spending desk's own logic, the same on both foundations (docs/spending-desk-spec.md, called
// spec.md in this file's comments, sections 2 to 5): the made-up records, the one read-only tool, the
// instructions, the turn limit and the check on figures. Nothing here knows which foundation runs it.
import demoBuilder from "../data/demo-builder.json";

// The two fixed sentences of spec.md, section 4.
export const OUT_OF_JOB = "I can only tell you how much was spent, from your records.";
export const UNCHECKED = "I couldn't check that figure against your records, so I won't give it. Please ask again.";

// The most tool rounds one question may take, the same on both foundations, so a model that keeps
// calling the tool can't run up the bill. If the model still asks for the tool in the last round,
// the question ends unanswered, with reason "turn_limit". Ten is the OpenAI Agents SDK's own
// default; Pi has no limit unless one is set. A question can call the model more often than this:
// Pi asks a busy model service again, up to three times by default, and the SDK worker doesn't.
export const MAX_TOOL_ROUNDS = 10;

// What `ask` and `result` give back (spec.md, section 5).
export type Answer =
	| { status: "done"; text: string; figuresChecked: boolean; toolTotals: string[] }
	| { status: "unanswered"; reason: string }
	| { status: "unknown" };

type Payment = { id: string; date: string; house: string; category: string; payee: string; amount: string };
type Book = {
	company: string;
	currency: string;
	from: string;
	to: string;
	houses: string[];
	categories: Record<string, string>;
	payments: Payment[];
};

// The made-up records, by company. Read-only, and the same for every conversation.
const BOOKS: Readonly<Record<string, Book>> = { [demoBuilder.company]: demoBuilder };

// A company's records, if it has any. Only the records' own companies: a name such as
// "constructor" isn't one.
function bookOf(company: string): Book | undefined {
	return Object.hasOwn(BOOKS, company) ? BOOKS[company] : undefined;
}

// A conversation's object is named "<company>/<conversation>", and the company is the part before
// the first "/" (spec.md, section 3). It never comes from the model or a tool's input. A name with
// no company gives undefined, and the workers then refuse every call with NO_COMPANY.
export function companyOf(objectName: string | undefined): string | undefined {
	const slash = objectName?.indexOf("/") ?? -1;
	return slash > 0 ? objectName?.slice(0, slash) : undefined;
}

export const NO_COMPANY = 'A conversation\'s name must be "<company>/<conversation>".';

export type SumInput = { from: string; to: string; house?: string | null | undefined; category?: string | null | undefined };
export type SumResult = {
	total: string;
	currency: string;
	payments: number;
	ids: string[];
	from: string;
	to: string;
	house: string;
	category: string;
};

// A bad input, or a company with no records. The model gets its message and can ask again.
export class ToolInputError extends Error {}

// What the model sees when the tool fails: a ToolInputError's message, and nothing of any other
// error, which is logged for me instead.
export function toolErrorMessage(error: unknown): string {
	if (error instanceof ToolInputError) return error.message;
	console.error("sum_payments failed:", error);
	return "The tool failed.";
}

export const TOOL_DESCRIPTION =
	"Adds up the builder's spending between two dates, both included, for one house or all houses " +
	"and one category or all categories. Returns the total in rupees as an exact decimal, the number " +
	"of payments and their IDs. Read-only.";

// The tool's inputs, described to the model in the same words on both foundations. They name no
// company's houses: the instructions do, in that company's own conversations.
export const INPUT_WORDS = {
	from: "The first day, YYYY-MM-DD, included",
	to: "The last day, YYYY-MM-DD, included",
	house: "One house ID from the instructions. Leave it out, or null, for all houses.",
	category: "One category code from the instructions. Leave it out, or null, for all categories.",
} as const;

// The tool (spec.md, section 3). It only reads, so running it twice changes nothing.
export function sumPayments(company: string, input: SumInput): SumResult {
	const book = bookOf(company);
	if (!book) throw new ToolInputError("There are no records for this company.");
	const { from, to } = input;
	// An empty, null or left-out filter means all houses or all categories.
	const house = input.house || undefined;
	const category = input.category || undefined;
	if (!isDay(from) || !isDay(to)) throw new ToolInputError("Dates must be real days written YYYY-MM-DD.");
	if (from > to) throw new ToolInputError("The first day is after the last day.");
	if (from < book.from || to > book.to) throw new ToolInputError(`The records cover ${book.from} to ${book.to} only.`);
	if (house !== undefined && !book.houses.includes(house)) {
		throw new ToolInputError(`Unknown house. The houses are ${book.houses.join(", ")}.`);
	}
	if (category !== undefined && !Object.hasOwn(book.categories, category)) {
		throw new ToolInputError(`Unknown category. The categories are ${Object.keys(book.categories).join(", ")}.`);
	}
	const matched = book.payments.filter(
		(p) =>
			p.date >= from &&
			p.date <= to &&
			(house === undefined || p.house === house) &&
			(category === undefined || p.category === category),
	);
	// Added in whole paisa, so the total is exact.
	const paisa = matched.reduce((sum, p) => sum + paisaOf(p), 0);
	return {
		total: decimal(paisa),
		currency: book.currency,
		payments: matched.length,
		ids: matched.map((p) => p.id),
		from,
		to,
		house: house ?? "all",
		category: category ?? "all",
	};
}

// A real day, written YYYY-MM-DD: not 2026-11-31, and not 2026/11/01.
function isDay(value: string): boolean {
	if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
	const date = new Date(`${value}T00:00:00Z`);
	return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(value);
}

// A payment's amount, "62500.00", to 6250000 paisa. The records always have two decimals. The error
// names the payment, never its amount, which would otherwise reach the logs.
function paisaOf(payment: Payment): number {
	const match = /^(\d+)\.(\d{2})$/.exec(payment.amount);
	if (!match) throw new Error(`Payment ${payment.id} has an amount that isn't rupees and two-digit paisa.`);
	return Number(match[1]) * 100 + Number(match[2]);
}

// 18750000 paisa to "187500.00".
function decimal(paisa: number): string {
	return `${Math.floor(paisa / 100)}.${String(paisa % 100).padStart(2, "0")}`;
}

// The model's instructions for one company's conversations (spec.md, sections 1, 2 and 4). They name
// that company's houses, categories and record dates, and nothing of any other company's. "Today"
// is fixed, so the tests and the golden questions give the same answer whenever they run.
export function instructionsFor(company: string): string {
	const book = bookOf(company);
	return [
		"You are Ledger Desk's spending desk for one house builder. Your only job is to tell the builder how much was spent, on which house, on which kind of cost and between which dates, from the builder's payment records.",
		'Today is 1 December 2026, so "last month" means November 2026.' +
			(book ? ` The records cover ${longDate(book.from)} to ${longDate(book.to)}.` : ""),
		...(book
			? [
					`Houses: ${listed(book.houses.map(houseName))}.`,
					`Categories: ${Object.entries(book.categories)
						.map(([code, name]) => `${code} ${name}`)
						.join("; ")}.`,
				]
			: []),
		"To answer, call the sum_payments tool and give the total it returns. Never work out, estimate or guess a figure yourself. Write each total the tool returns at its exact value, in rupees, with Rs in front and a comma every three digits, like Rs 187,500.00, and say which house, category and dates it covers and how many payments.",
		`If the question is about anything else, such as advice, tax, paying someone, changing a record or another company, don't call the tool, and answer with exactly this sentence and nothing else: ${OUT_OF_JOB}`,
	].join("\n\n");
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

// "2026-10-01" to "1 October 2026".
function longDate(day: string): string {
	const [year, month, date] = day.split("-").map(Number);
	return `${date} ${MONTHS[(month ?? 1) - 1]} ${year}`;
}

// "house-2" to "house-2 (House 2)", the way a builder says it.
function houseName(house: string): string {
	const number = /^house-(\d+)$/.exec(house)?.[1];
	return number === undefined ? house : `${house} (House ${number})`;
}

// "a, b and c".
function listed(items: readonly string[]): string {
	return items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}

// The check on figures (docs/spending-desk-spec.md, section 4). Every amount with a rupee marker next to it
// must equal, by value, a total the tool returned for this question. A marker is Rs, PKR, rupees or a rupee
// sign, in any case, before the number or after it. What counts as next to it:
// - For a number written like an amount (with a comma, with decimals, or of four digits or more, unless it
//   could be a year): only spaces, line breaks and signs stand between them, as in "Rs (125,000.00)" or
//   "2,50,000/- PKR".
// - For any other number, which may be a house, a count or a year: only spaces, or after the marker also a
//   colon, the point of "Rs." and a minus sign. After an amount and its marker, a colon, or a point and a
//   space, starts something new, so the 3 of "187,500.00 PKR: 3 payments" isn't read.
// One marker between two numbers is next to both, so both are read: in "187,500.00 PKR 999" the 999 is
// checked too, and in "November 2026 PKR ..." so is the year. Only Rs or a sign between two numbers belongs
// to the second one, so the 2 of "House 2 Rs ..." isn't read, unless it is written like an amount.
// A category's number, such as 5010, is written like an amount too. It is read only right beside its marker,
// so not after a heading such as "Totals (PKR):", and not when that marker has an amount on its other side,
// as in "Cement and steel (5010): Rs 187,500.00".
// Bold, italics, strikethrough and code marks, Markdown's or WhatsApp's, are read as spaces, and Urdu and
// Arabic digits as 0 to 9, so they can't hide a figure.
const EMPHASIS = /[*_~`]/g;
const DIGIT = /[\u0660-\u0669\u06F0-\u06F9]/g;
const plainly = (reply: string): string =>
	reply
		.replace(EMPHASIS, " ")
		.replace(DIGIT, (digit) => String(digit.charCodeAt(0) % 16))
		// Their marks for thousands (and the Urdu comma used as one) and for decimals.
		.replace(/(?<=\d)[\u066C\u060C](?=\d)/g, ",")
		.replace(/(?<=\d)\u066B(?=\d)/g, ".");
// A number ends at its last digit. A date such as 30.11.2026 is one number, and no amount.
const NUMBER = String.raw`\d(?:[\d,]*\d)?(?:\.\d+)*`;
const IN_FRONT = "rs|₨|₹";
const MARKER = String.raw`(${IN_FRONT}|pkrs?|rup(?:ee|ay|ai|iy)\p{L}{0,4}|روپ\p{L}{1,3})`;
const SIGNS = String.raw`([^\p{L}\p{N}]{0,8})`;
const NUMBERS = new RegExp(NUMBER, "g");
const MARKER_BEFORE = new RegExp(String.raw`(?<!\p{L})${MARKER}${SIGNS}$`, "iu");
const MARKER_AFTER = new RegExp(String.raw`^${SIGNS}${MARKER}(?!\p{L})`, "iu");
const NUMBER_BEFORE = new RegExp(String.raw`(${NUMBER})[^\S\r\n]*$`);
const NUMBER_AFTER = new RegExp(String.raw`^${SIGNS}(${NUMBER})`, "u");
const SCALE = /^(?:k|\s*(?:thousand|hazaa?r|ہزار|lakhs?|lacs?|لاکھ|crores?|کروڑ|million|billion))(?!\p{L})/iu;
// A minus sign before an amount or its marker. After a letter, a digit, a closing bracket or another dash it
// is a dash, as in "House 2-Rs 187,500.00", and so is one with a space after it.
const MINUS = /(?<![\p{L}\p{N})\]\-−–])[-−–]$/u;

const likeAmount = (written: string): boolean => /,|^\d+\.\d+$|^(?!(?:19|20)\d\d$)\d{4,}$/.test(written);
const CATEGORY_NUMBERS: ReadonlySet<string> = new Set(Object.values(BOOKS).flatMap(({ categories }) => Object.keys(categories)));

// What may stand between a marker and a number that isn't written like an amount.
const BESIDE = /^[^\S\r\n]*:?[^\S\r\n]*[-−–]?$/;
const beside = (marker: string, between: string): boolean => BESIDE.test(/^rs$/i.test(marker) ? between.replace(/^\./, "") : between);

// The marker right before a number, the signs between the two, and the text in front of the marker.
type Marker = { marker: string; signs: string; front: string };
function markerBefore(before: string): Marker | undefined {
	// The longest marker and the signs after it are shorter than this.
	const near = before.slice(-24);
	const found = MARKER_BEFORE.exec(near);
	return found ? { marker: found[1]!, signs: found[2]!, front: before.slice(0, before.length - near.length + found.index) } : undefined;
}

function markedBefore({ marker, signs, front }: Marker, written: string): boolean {
	const amount = NUMBER_BEFORE.exec(front.slice(-24))?.[1];
	const other = amount !== undefined && likeAmount(amount);
	if (CATEGORY_NUMBERS.has(written)) return beside(marker, signs) && (!other || CATEGORY_NUMBERS.has(amount));
	if (likeAmount(written)) return true;
	return other ? /^(?:\.|[^\S\r\n]*)[-−–]?$/.test(signs) : beside(marker, signs);
}

function markedAfter(after: string, written: string): boolean {
	const found = MARKER_AFTER.exec(after);
	if (!found) return false;
	const next = NUMBER_AFTER.exec(after.slice(found[0].length));
	// The currency may have a cell of its own in a table: "| 5010 | PKR | 187,500.00 |".
	if (CATEGORY_NUMBERS.has(written) && next !== null && likeAmount(next[2]!) && beside(found[2]!, next[1]!.replace("|", " "))) return false;
	if (likeAmount(written)) return true;
	const taken = next !== null && beside(found[2]!, next[1]!);
	if (!/^[^\S\r\n]*$/.test(found[1]!)) return false;
	return !new RegExp(`^(?:${IN_FRONT})$`, "iu").test(found[2]!) || !taken;
}

// "1,87,500.5" to 18750050 paisa, whatever the grouping. More than two decimals isn't an amount.
function writtenToPaisa(written: string): number | undefined {
	const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(written.replaceAll(",", ""));
	if (!match) return undefined;
	return Number(match[1]) * 100 + Number((match[2] ?? "").padEnd(2, "0"));
}

// Every amount the check reads in a reply, in order, as an exact decimal such as "187500.00". One it can't
// read as rupees and paisa, such as "1.234" or "2.5 lakh", stays as written, and one with a minus sign keeps
// it, so neither ever equals a total. The eval's code checks read a reply's figures with this too
// (eval/checks.ts).
export function figuresIn(reply: string): string[] {
	const text = plainly(reply);
	return [...text.matchAll(NUMBERS)].flatMap((match) => {
		const written = match[0];
		const before = text.slice(0, match.index);
		const after = text.slice(match.index + written.length);
		const scale = SCALE.exec(after)?.[0] ?? "";
		const near = markerBefore(before);
		const first = near !== undefined && markedBefore(near, written);
		if (!first && !markedAfter(after.slice(scale.length), written)) return [];
		const minus = first ? /[-−–]$/.test(near.signs) || MINUS.test(near.front) : MINUS.test(before);
		const sign = minus ? "-" : "";
		const paisa = scale === "" ? writtenToPaisa(written) : undefined;
		return [sign + (paisa === undefined ? written + scale : decimal(paisa))];
	});
}

export function figuresChecked(text: string, toolTotals: readonly string[]): boolean {
	const allowed = new Set(
		toolTotals.flatMap((total) => {
			const paisa = writtenToPaisa(total);
			return paisa === undefined ? [] : [decimal(paisa)];
		}),
	);
	return figuresIn(text).every((figure) => allowed.has(figure));
}

// What the builder gets: the model's reply if its figures check, the fixed sentence if not.
export function finish(text: string, toolTotals: string[]): Answer {
	const checked = figuresChecked(text, toolTotals);
	return { status: "done", text: checked ? text : UNCHECKED, figuresChecked: checked, toolTotals };
}
