// Fifty made-up jobs for step 18's cost run (instruction 5): one checked week each, for the made-up
// builder demo-builder, sized like step 13's base case (venture/toolkit/cost-model/: 20 bank lines
// and 15 receipt photos a week; my choice of 23 December 2026). Made by code, the same every time,
// in memory: nothing goes into data/, and nothing here is a real bank, firm, person or payment.
//
// - Job n (0 to 49) is the ISO week 2025-W(n + 1).
// - 20 bank lines: 3 in (a client's money for a house) and 17 out, dated Monday to Saturday.
// - 15 receipt pictures, one for each of 15 money-out lines: PNG files of 960 by 1,280 dots, the
//   photo size step 13 priced, each showing six of the seven parts the reader reads
//   (prompts/paper-reader.v1.md), with the date and the total of its bank line. None prints a tax,
//   so the reader should answer that the tax is absent.
// - The kinds of week: five jobs (n ending in 3) have one torn receipt, whose date and total are
//   missing, and are approved; five (n ending in 7) are rejected by our made-up reviewer; the other
//   forty are clear, and approved.
import { isoWeekDays } from "../src/week/dates.ts";
import { GLYPH_HEIGHT, GLYPH_WIDTH, GLYPHS } from "./font.ts";
import { greyPng } from "./png.ts";

export const JOB_COUNT = 50;
export const LINES_PER_WEEK = 20;
export const PAPERS_PER_WEEK = 15;
export const PAPER_WIDTH = 960;
export const PAPER_HEIGHT = 1280;

// What the bank export's first line says, as data/week-2026-W51.csv's does.
const MADE_UP_EXPORT = '"Account statement, made up for tests and demos only: not a real bank, firm, person or payment"';
// The first line of every receipt picture.
export const MADE_UP_RECEIPT = "MADE-UP RECEIPT FOR TESTS ONLY";

export const BUILDER_MESSAGE = "This week's bank export and receipts are in. Please check the week.";
export const REJECT_REASON = "Made-up rejection for the cost run: the receipts need another look.";

export type Decision = "approve" | "reject";

export interface MadeUpLine {
	date: string;
	words: string;
	direction: "in" | "out";
	// Whole rupees, written as the bank export writes them: 62500.00.
	amount: string;
}

export interface MadeUpPaper {
	fileName: string;
	// The bank line it is for (0 is the first).
	line: number;
	torn: boolean;
	supplier: string;
	number: string;
	date: string;
	total: string;
	// The words on the picture, top to bottom: on a torn receipt, only its top shows.
	text: string[];
	bytes: Uint8Array;
}

export interface MadeUpJob {
	index: number;
	week: string;
	fileName: string;
	csv: string;
	lines: MadeUpLine[];
	papers: MadeUpPaper[];
	// The week's kind: a torn receipt, a rejection, or neither.
	torn: boolean;
	decision: Decision;
	reason: string | null;
	message: string;
}

// What a builder of three houses pays for in a week: the bank's words, and, for most, the paper
// the seller gives. Made up, and named by trade, never after a real firm.
interface Trade {
	words: string;
	paper: null | { supplier: string; title: string; item: string; unit: [number, number]; quantity: [number, number] };
	// For a line with no paper: its amount, in whole rupees.
	amount?: [number, number];
}

const TRADES: Trade[] = [
	{ words: "CEMENT DEALER INV", paper: { supplier: "CEMENT DEALER", title: "CASH MEMO", item: "CEMENT BAG 50KG", unit: [1200, 1350], quantity: [20, 70] } },
	{ words: "STEEL SUPPLIER", paper: { supplier: "STEEL SUPPLIER", title: "INVOICE", item: "STEEL BAR 12MM PER KG", unit: [245, 280], quantity: [250, 700] } },
	{ words: "BRICK KILN", paper: { supplier: "BRICK KILN", title: "CASH MEMO", item: "BRICKS PER 1000", unit: [14000, 17000], quantity: [2, 5] } },
	{ words: "SAND AND GRAVEL", paper: { supplier: "SAND AND GRAVEL TRADER", title: "CASH MEMO", item: "SAND TRUCK LOAD", unit: [9000, 13000], quantity: [1, 4] } },
	{ words: "ELECTRICAL SUPPLIES", paper: { supplier: "ELECTRICAL STORE", title: "INVOICE", item: "WIRE COIL 7/29", unit: [5200, 6400], quantity: [2, 6] } },
	{ words: "PLUMBING FITTINGS", paper: { supplier: "PLUMBING STORE", title: "INVOICE", item: "PVC PIPE 4IN LENGTH", unit: [850, 1100], quantity: [6, 24] } },
	{ words: "TILE SHOP", paper: { supplier: "TILE SHOP", title: "INVOICE", item: "FLOOR TILE BOX", unit: [1800, 2600], quantity: [10, 30] } },
	{ words: "PAINT STORE", paper: { supplier: "PAINT STORE", title: "CASH MEMO", item: "EMULSION PAINT GALLON", unit: [2400, 3100], quantity: [4, 12] } },
	{ words: "HARDWARE STORE", paper: { supplier: "HARDWARE STORE", title: "CASH MEMO", item: "NAILS AND SCREWS KG", unit: [450, 700], quantity: [5, 20] } },
	{ words: "TIMBER MERCHANT", paper: { supplier: "TIMBER MERCHANT", title: "INVOICE", item: "SHUTTERING PLY SHEET", unit: [3800, 4600], quantity: [4, 12] } },
	{ words: "WATER TANKER", paper: { supplier: "WATER TANKER SERVICE", title: "BILL", item: "WATER TANKER TRIP", unit: [1800, 2600], quantity: [1, 3] } },
	{ words: "SCAFFOLDING HIRE", paper: { supplier: "SCAFFOLDING HIRE", title: "HIRE BILL", item: "SCAFFOLD SET PER WEEK", unit: [9000, 12000], quantity: [1, 2] } },
	{ words: "TRANSPORT CHARGES", paper: { supplier: "GOODS TRANSPORT", title: "BILL", item: "LOADER TRIP", unit: [3500, 5500], quantity: [1, 4] } },
	{ words: "FUEL STATION", paper: { supplier: "FUEL STATION", title: "CASH MEMO", item: "DIESEL LITRE", unit: [265, 290], quantity: [15, 45] } },
	{ words: "CREW CONTRACTOR WEEKLY", paper: { supplier: "MASON CREW CONTRACTOR", title: "LABOUR BILL", item: "MASON CREW ONE WEEK", unit: [70000, 110000], quantity: [1, 1] } },
	{ words: "MOBILE BILL", paper: { supplier: "MOBILE NETWORK", title: "BILL", item: "MONTHLY PACKAGE", unit: [2500, 4500], quantity: [1, 1] } },
	{ words: "OFFICE RENT", paper: null, amount: [45000, 45000] },
	{ words: "ATM CASH WITHDRAWAL", paper: null, amount: [10, 30] },
];

const MONEY_IN = ["DEPOSIT FROM CLIENT HOUSE 1", "STAGE PAYMENT HOUSE 2", "ADVANCE FROM CLIENT HOUSE 3"];

// A small seeded random number generator (mulberry32), so job n is the same every time.
function seeded(seed: number): () => number {
	let state = seed >>> 0;
	return () => {
		state = (state + 0x6d2b79f5) >>> 0;
		let t = state;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

function between(random: () => number, [low, high]: [number, number]): number {
	return low + Math.floor(random() * (high - low + 1));
}

function shuffled<T>(items: readonly T[], random: () => number): T[] {
	const copy = [...items];
	for (let at = copy.length - 1; at > 0; at--) {
		const other = Math.floor(random() * (at + 1));
		[copy[at], copy[other]] = [copy[other] as T, copy[at] as T];
	}
	return copy;
}

function addDays(day: string, days: number): string {
	const time = Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10))) + days * 86_400_000;
	return new Date(time).toISOString().slice(0, 10);
}

// 62500 as the bank writes it, 62500.00, and as a receipt does, 62,500.00.
const bankAmount = (rupees: number) => `${rupees}.00`;
const receiptAmount = (rupees: number) => `${String(rupees).replace(/\B(?=(\d{3})+(?!\d))/g, ",")}.00`;

// The kind of week job n is.
export function kindOf(index: number): { torn: boolean; decision: Decision } {
	return { torn: index % 10 === 3, decision: index % 10 === 7 ? "reject" : "approve" };
}

export function weekOf(index: number): string {
	if (!Number.isInteger(index) || index < 0 || index >= JOB_COUNT) throw new Error(`There are ${JOB_COUNT} made-up jobs, 0 to ${JOB_COUNT - 1}: not ${index}.`);
	return `2025-W${String(index + 1).padStart(2, "0")}`;
}

export async function madeUpJob(index: number): Promise<MadeUpJob> {
	const week = weekOf(index);
	const days = isoWeekDays(week);
	if (days === undefined) throw new Error(`${week} isn't a week.`);
	const random = seeded(1000 + index);
	const workdays = Array.from({ length: 6 }, (_, day) => addDays(days.first, day));
	const pickDay = () => workdays[Math.floor(random() * workdays.length)] as string;

	// 17 of the 18 trades, each paid once, and the 3 sums of money in.
	type Planned = MadeUpLine & { trade: Trade | null; number: string; quantity: number; unit: number; rupees: number };
	const planned: Planned[] = [];
	for (const trade of shuffled(TRADES, random).slice(0, LINES_PER_WEEK - MONEY_IN.length)) {
		const number = String(between(random, [1000, 9999]));
		let rupees: number;
		let quantity = 1;
		let unit = 0;
		if (trade.paper) {
			unit = between(random, trade.paper.unit);
			quantity = between(random, trade.paper.quantity);
			rupees = unit * quantity;
		} else if (trade.words === "ATM CASH WITHDRAWAL") {
			rupees = between(random, trade.amount ?? [10, 30]) * 1000;
		} else {
			rupees = between(random, trade.amount ?? [0, 0]);
		}
		const words = trade.words === "CEMENT DEALER INV" ? `CEMENT DEALER INV ${number}` : trade.words;
		planned.push({ date: pickDay(), words, direction: "out", amount: bankAmount(rupees), trade, number, quantity, unit, rupees });
	}
	for (const words of MONEY_IN) {
		const rupees = between(random, [150, 600]) * 1000;
		planned.push({ date: pickDay(), words, direction: "in", amount: bankAmount(rupees), trade: null, number: "", quantity: 1, unit: 0, rupees });
	}
	// In date order, as a bank lists them; a day's lines keep the order they were made in.
	planned.sort((a, b) => a.date.localeCompare(b.date));
	const lines: MadeUpLine[] = planned.map(({ date, words, direction, amount }) => ({ date, words, direction, amount }));

	const opening = 800_000 + index * 25_000;
	const moneyIn = planned.filter((line) => line.direction === "in").reduce((sum, line) => sum + line.rupees, 0);
	const moneyOut = planned.filter((line) => line.direction === "out").reduce((sum, line) => sum + line.rupees, 0);
	const csv = [
		MADE_UP_EXPORT,
		`Opening balance,${bankAmount(opening)}`,
		"Date,Description,Debit,Credit",
		...lines.map((line) => `${line.date},${line.words},${line.direction === "out" ? line.amount : ""},${line.direction === "in" ? line.amount : ""}`),
		`Closing balance,${bankAmount(opening + moneyIn - moneyOut)}`,
		"",
	].join("\n");

	// 15 of the money-out lines that have a paper.
	const { torn, decision } = kindOf(index);
	const withPaper = planned.flatMap((line, at) => (line.trade?.paper ? [at] : []));
	const chosen = new Set(shuffled(withPaper, random).slice(0, PAPERS_PER_WEEK));
	const papers: MadeUpPaper[] = [];
	for (const at of withPaper.filter((line) => chosen.has(line))) {
		const line = planned[at] as Planned;
		const paper = line.trade?.paper;
		if (!paper) continue;
		// A torn week's first receipt shows only its top three lines: the date and the total are gone.
		const isTorn = torn && papers.length === 0;
		const text = receiptText({ ...paper, number: line.number, date: line.date, quantity: line.quantity, unit: line.unit, total: line.rupees });
		const shown = isTorn ? text.slice(0, 3) : text;
		papers.push({
			fileName: `receipt-${String(papers.length + 1).padStart(2, "0")}.png`,
			line: at,
			torn: isTorn,
			supplier: paper.supplier,
			number: line.number,
			date: line.date,
			total: line.amount,
			text: shown,
			bytes: await drawReceipt(shown, isTorn),
		});
	}
	if (papers.length !== PAPERS_PER_WEEK) throw new Error(`Job ${index} has ${papers.length} receipts, not ${PAPERS_PER_WEEK}.`);
	return {
		index,
		week,
		fileName: `week-${week}.csv`,
		csv,
		lines,
		papers,
		torn,
		decision,
		reason: decision === "reject" ? REJECT_REASON : null,
		message: BUILDER_MESSAGE,
	};
}

// The receipt's words, each line at most 36 characters, the width of the picture.
export const RECEIPT_COLUMNS = 36;

function receiptText(paper: { supplier: string; title: string; item: string; number: string; date: string; quantity: number; unit: number; total: number }): string[] {
	const rule = "-".repeat(RECEIPT_COLUMNS);
	const both = (left: string, right: string) => `${left}${" ".repeat(Math.max(1, RECEIPT_COLUMNS - left.length - right.length))}${right}`;
	return [
		MADE_UP_RECEIPT,
		paper.supplier,
		`${paper.title} NO ${paper.number}`,
		`DATE ${paper.date}`,
		rule,
		paper.item,
		both(`${paper.quantity} X ${receiptAmount(paper.unit)}`, receiptAmount(paper.total)),
		rule,
		both("TOTAL PKR", receiptAmount(paper.total)),
		"PAID BY BANK TRANSFER",
		"THANK YOU",
	];
}

// Each dot of the font is a square of 4 by 4 dots of the picture.
const SCALE = 4;
const LEFT = 48;
const TOP = 64;
const ADVANCE = (GLYPH_WIDTH + 1) * SCALE;
const LINE = (GLYPH_HEIGHT + 4) * SCALE;

// White paper, black words. A torn receipt shows its top lines, then a torn edge, and below it only
// the dark table it lies on.
async function drawReceipt(text: string[], torn: boolean): Promise<Uint8Array> {
	const dots = new Uint8Array(PAPER_WIDTH * PAPER_HEIGHT).fill(255);
	text.forEach((words, row) => {
		if (words.length > RECEIPT_COLUMNS) throw new Error(`"${words}" is too long for a receipt line.`);
		[...words].forEach((letter, column) => {
			const glyph = GLYPHS[letter];
			if (glyph === undefined) throw new Error(`The receipts' font has no "${letter}".`);
			glyph.forEach((pattern, y) => {
				[...pattern].forEach((dot, x) => {
					if (dot !== "#") return;
					const left = LEFT + column * ADVANCE + x * SCALE;
					const top = TOP + row * LINE + y * SCALE;
					for (let dy = 0; dy < SCALE; dy++) dots.fill(0, (top + dy) * PAPER_WIDTH + left, (top + dy) * PAPER_WIDTH + left + SCALE);
				});
			});
		});
	});
	if (torn) {
		const edge = TOP + text.length * LINE + 16;
		for (let x = 0; x < PAPER_WIDTH; x++) {
			// A jagged edge, 12 dots deep.
			const from = edge + (Math.floor(x / 9) % 2 === 0 ? (x % 9) + 3 : 12 - (x % 9));
			for (let y = from; y < PAPER_HEIGHT; y++) dots[y * PAPER_WIDTH + x] = 96;
		}
	}
	return greyPng(PAPER_WIDTH, PAPER_HEIGHT, dots);
}
