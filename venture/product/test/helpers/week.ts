// The made-up week the tests use (spec.md, section 2), and made-up papers. None of it is a real
// bank, firm, person or payment.
import weekCsv from "../../data/week-2026-W51.csv?raw";

export const WEEK = "2026-W51";
export const WEEK_FILE = "week-2026-W51.csv";
export { weekCsv };

// The week's bank lines as data/week-2026-W51.csv holds them.
export const LINES = [
	{ id: "L01", date: "2026-12-14", words: "OFFICE RENT DEC", direction: "out", amount: "45000.00" },
	{ id: "L02", date: "2026-12-14", words: "CEMENT DEALER INV 2231", direction: "out", amount: "62500.00" },
	{ id: "L03", date: "2026-12-15", words: "DEPOSIT FROM CLIENT HOUSE 3", direction: "in", amount: "500000.00" },
	{ id: "L04", date: "2026-12-16", words: "CREW CONTRACTOR WEEKLY", direction: "out", amount: "85000.00" },
	{ id: "L05", date: "2026-12-17", words: "MOBILE BILL", direction: "out", amount: "3540.00" },
	{ id: "L06", date: "2026-12-18", words: "STEEL SUPPLIER", direction: "out", amount: "128000.00" },
	{ id: "L07", date: "2026-12-19", words: "ATM CASH WITHDRAWAL", direction: "out", amount: "20000.00" },
] as const;

export const MONEY_OUT = "344040.00";
export const MONEY_IN = "500000.00";

// The lines as the import gives them, each with the file's currency, and the import's control totals.
export const IMPORTED_LINES = LINES.map((line) => ({ ...line, currency: "PKR" }));
export const CONTROL = { count: 7, moneyOut: MONEY_OUT, moneyIn: MONEY_IN, currency: "PKR" };

// The next week, 21 to 27 December 2026: the same made-up export a week later, for the tests that need
// two weeks of one company.
export const WEEK_52 = "2026-W52";
export const WEEK_52_FILE = "week-2026-W52.csv";
export const weekCsv52 = weekCsv.replaceAll(/2026-12-(\d\d)/g, (_match, day: string) => `2026-12-${String(Number(day) + 7).padStart(2, "0")}`);

// The fields the tests' admitted rules fill in the made-up week (test/fixtures/), as line.field=value.
// L02 (cement), L03 (a client's deposit), L06 (steel: only a draft row fits) and L07 (cash: only a
// row of a document taken down fits) get none. The other 15 of the 21 fields are questions.
export const FILLED_FIELDS = [
	"L01.category=6020",
	"L01.site=Office",
	"L01.what_for=Office rent",
	"L04.category=5030",
	"L04.what_for=Payment to a labour contractor's crew",
	"L05.what_for=Phone bill",
];

// The first bytes that mark each kind of file, then a seed, so two papers of the same kind have
// different bytes, and so different hashes.
const MAGIC = {
	png: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
	jpeg: [0xff, 0xd8, 0xff, 0xe0],
	gif: [0x47, 0x49, 0x46, 0x38, 0x39, 0x61],
	webp: [0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50],
	pdf: [0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37],
} as const;

export type PaperKind = keyof typeof MAGIC;

export const MEDIA_TYPES: Record<PaperKind, string> = {
	png: "image/png",
	jpeg: "image/jpeg",
	gif: "image/gif",
	webp: "image/webp",
	pdf: "application/pdf",
};

export function paperBytes(kind: PaperKind, seed: string): Uint8Array {
	const tail = new TextEncoder().encode(`made-up ${kind} paper for the tests: ${seed}`);
	return new Uint8Array([...MAGIC[kind], ...tail]);
}

export function textFile(seed: string): Uint8Array {
	return new TextEncoder().encode(`not a picture: ${seed}`);
}

// A picture one byte over the limit of 5 MB (5,242,880 bytes).
export function bigPaper(): Uint8Array {
	const big = new Uint8Array(5 * 1024 * 1024 + 1);
	big.set(paperBytes("png", "big"));
	return big;
}

// A paper's bytes as base64, as they would look if they ever reached a model.
export function base64Of(bytes: Uint8Array): string {
	let text = "";
	for (const byte of bytes) text += String.fromCharCode(byte);
	return btoa(text);
}

// What the reader model answers for one paper (spec.md, section 4): seven parts, each clear, unsure,
// unreadable or absent, with the text as read. A test changes the parts it needs.
export type PartState = "clear" | "unsure" | "unreadable" | "absent";
export interface ReaderPart {
	state: PartState;
	text: string | null;
}
export type ReaderAnswer = Record<"kind" | "supplier" | "number" | "date" | "total" | "tax" | "currency", ReaderPart>;

export function readerAnswer(changes: Partial<ReaderAnswer> = {}): ReaderAnswer {
	return {
		kind: { state: "clear", text: "goods" },
		supplier: { state: "clear", text: "CEMENT DEALER" },
		number: { state: "clear", text: "2231" },
		date: { state: "clear", text: "2026-12-14" },
		total: { state: "clear", text: "62500.00" },
		tax: { state: "absent", text: null },
		currency: { state: "clear", text: "PKR" },
		...changes,
	};
}

// The name of a week's Durable Object (spec.md, section 1; my choice of 22 December 2026).
export function weekObjectName(company: string, week: string = WEEK): string {
	return `company:${company}:conversation:${week}`;
}
