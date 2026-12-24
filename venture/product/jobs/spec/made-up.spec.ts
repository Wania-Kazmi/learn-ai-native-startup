// My co-founder's tests of the cost run's made-up jobs (jobs/made-up.ts, step 18, instruction 5),
// not part of my spec's tests in test/. Fifty weeks for the made-up builder, each a bank export the
// import takes as a builder's, with fifteen receipt pictures that are real PNG files, sized like
// step 13's base case.
import { describe, expect, it } from "vitest";
import { inWeek, isoWeekDays } from "../../src/week/dates";
import { importBankCsv } from "../../src/week/import";
import { MAX_PAPER_BYTES, sniffMediaType } from "../../src/week/media";
import {
	JOB_COUNT,
	kindOf,
	LINES_PER_WEEK,
	MADE_UP_RECEIPT,
	madeUpJob,
	type MadeUpJob,
	PAPER_HEIGHT,
	PAPER_WIDTH,
	PAPERS_PER_WEEK,
	REJECT_REASON,
	weekOf,
} from "../made-up";
import { crc32 } from "../png";

const jobs: MadeUpJob[] = [];
async function allJobs(): Promise<MadeUpJob[]> {
	if (jobs.length === 0) for (let index = 0; index < JOB_COUNT; index++) jobs.push(await madeUpJob(index));
	return jobs;
}

const sha256 = async (bytes: Uint8Array) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))].map((byte) => byte.toString(16).padStart(2, "0")).join("");

// A PNG file's chunks, each with its CRC checked, and its dots, unpacked.
async function readPng(file: Uint8Array): Promise<{ width: number; height: number; dots: Uint8Array }> {
	const view = new DataView(file.buffer, file.byteOffset, file.byteLength);
	let at = 8;
	let width = 0;
	let height = 0;
	const data: Uint8Array[] = [];
	for (;;) {
		const length = view.getUint32(at);
		const typed = file.subarray(at + 4, at + 8 + length);
		const type = new TextDecoder().decode(typed.subarray(0, 4));
		expect(view.getUint32(at + 8 + length), `the CRC of ${type}`).toBe(crc32(typed));
		if (type === "IHDR") {
			width = view.getUint32(at + 8);
			height = view.getUint32(at + 12);
			expect([...file.subarray(at + 16, at + 21)], "8 bits a dot, grey, no interlace").toEqual([8, 0, 0, 0, 0]);
		}
		if (type === "IDAT") data.push(typed.subarray(4));
		at += 12 + length;
		if (type === "IEND") break;
	}
	expect(at).toBe(file.length);
	const stream = new Blob(data).stream().pipeThrough(new DecompressionStream("deflate"));
	const rows = new Uint8Array(await new Response(stream).arrayBuffer());
	expect(rows.length).toBe((width + 1) * height);
	const dots = new Uint8Array(width * height);
	for (let y = 0; y < height; y++) {
		expect(rows[y * (width + 1)], `row ${y}'s filter`).toBe(0);
		dots.set(rows.subarray(y * (width + 1) + 1, (y + 1) * (width + 1)), y * width);
	}
	return { width, height, dots };
}

describe("the made-up jobs", () => {
	it("are fifty weeks of 2025, one for each job, and no other", () => {
		const weeks = Array.from({ length: JOB_COUNT }, (_, index) => weekOf(index));
		expect(weeks[0]).toBe("2025-W01");
		expect(weeks.at(-1)).toBe("2025-W50");
		expect(new Set(weeks).size).toBe(JOB_COUNT);
		for (const week of weeks) expect(isoWeekDays(week)).toBeDefined();
		expect(() => weekOf(-1)).toThrow();
		expect(() => weekOf(JOB_COUNT)).toThrow();
		expect(() => weekOf(1.5)).toThrow();
	});

	it("have a bank export each that the import takes as a builder's: 20 lines, 3 in and 17 out, in the week, adding up", async () => {
		for (const job of await allJobs()) {
			const imported = importBankCsv(job.csv, { fileName: job.fileName, week: job.week, currency: "PKR" });
			if (!imported.ok) throw new Error(`Job ${job.index}: ${JSON.stringify(imported.problems)}`);
			expect(imported.export.lines).toHaveLength(LINES_PER_WEEK);
			expect(job.lines.filter((line) => line.direction === "in")).toHaveLength(3);
			for (const line of job.lines) expect(inWeek(line.date, job.week), `${job.week} ${line.date}`).toBe(true);
			// Every line's words and amount, as the bank export says them.
			expect(imported.export.lines.map((line) => [line.date, line.words, line.direction, line.amount])).toEqual(
				job.lines.map((line) => [line.date, line.words, line.direction, line.amount]),
			);
			expect(job.csv.split("\n")[0]).toContain("made up for tests and demos only");
			expect(imported.export.control).toMatchObject({ count: LINES_PER_WEEK, currency: "PKR" });
		}
	});

	it("have 15 receipt pictures each: PNG files of 960 by 1,280 dots, under 5 MB, each for its own money-out line", async () => {
		for (const job of await allJobs()) {
			expect(job.papers).toHaveLength(PAPERS_PER_WEEK);
			expect(new Set(job.papers.map((paper) => paper.line)).size).toBe(PAPERS_PER_WEEK);
			expect(new Set(job.papers.map((paper) => paper.fileName)).size).toBe(PAPERS_PER_WEEK);
			for (const paper of job.papers) {
				expect(sniffMediaType(paper.bytes)).toBe("image/png");
				expect(paper.bytes.length).toBeLessThan(MAX_PAPER_BYTES);
				const line = job.lines[paper.line];
				expect(line?.direction).toBe("out");
				// The receipt's date and total are its bank line's.
				expect(paper.date).toBe(line?.date);
				expect(paper.total).toBe(line?.amount);
				expect(paper.text[0]).toBe(MADE_UP_RECEIPT);
				if (!paper.torn) {
					expect(paper.text).toContain(`DATE ${line?.date}`);
					const total = paper.text.find((words) => words.startsWith("TOTAL PKR")) ?? "";
					expect(total.replaceAll(",", "")).toMatch(new RegExp(` ${line?.amount.replace(".", "\\.")}$`));
				}
			}
		}
	});

	it("draw each picture as it says, in black on white paper", async () => {
		const job = await madeUpJob(0);
		for (const paper of job.papers.slice(0, 3)) {
			const { width, height, dots } = await readPng(paper.bytes);
			expect([width, height]).toEqual([PAPER_WIDTH, PAPER_HEIGHT]);
			expect(new Set(dots)).toEqual(new Set([0, 255]));
			// Ink only where the words are: the bottom of the paper is blank.
			expect(dots.subarray(1100 * PAPER_WIDTH).every((dot) => dot === 255)).toBe(true);
		}
	});

	it("tear one receipt in five weeks, which shows its top three lines only: no date and no total", async () => {
		const torn = (await allJobs()).filter((job) => job.torn);
		expect(torn.map((job) => job.index)).toEqual([3, 13, 23, 33, 43]);
		for (const job of torn) {
			const [first, ...rest] = job.papers;
			expect(first?.torn).toBe(true);
			expect(first?.text).toHaveLength(3);
			expect(first?.text.join(" ")).not.toMatch(/DATE|TOTAL/);
			expect(rest.every((paper) => !paper.torn)).toBe(true);
		}
		expect((await allJobs()).filter((job) => !job.torn).every((job) => job.papers.every((paper) => !paper.torn))).toBe(true);
		const { dots } = await readPng((torn[0]?.papers[0]?.bytes ?? new Uint8Array()) as Uint8Array);
		// Below the torn edge, only the table it lies on.
		expect(dots.subarray(400 * PAPER_WIDTH).every((dot) => dot === 96)).toBe(true);
	});

	it("are rejected by our made-up reviewer in five weeks, with a made-up reason, and approved in forty", async () => {
		const all = await allJobs();
		expect(all.filter((job) => job.decision === "reject").map((job) => job.index)).toEqual([7, 17, 27, 37, 47]);
		expect(all.filter((job) => job.decision === "approve")).toHaveLength(45);
		expect(all.filter((job) => job.decision === "approve" && !job.torn)).toHaveLength(40);
		for (const job of all) {
			expect(kindOf(job.index)).toEqual({ torn: job.torn, decision: job.decision });
			expect(job.reason).toBe(job.decision === "reject" ? REJECT_REASON : null);
			expect(REJECT_REASON).toMatch(/made-up/i);
		}
	});

	it("are the same every time", async () => {
		const [once, again] = [await madeUpJob(12), await madeUpJob(12)];
		expect(again.csv).toBe(once.csv);
		for (const [at, paper] of once.papers.entries()) expect(await sha256(again.papers[at]?.bytes ?? new Uint8Array())).toBe(await sha256(paper.bytes));
		expect((await madeUpJob(13)).csv).not.toBe(once.csv);
	});

	it("check each PNG chunk with the standard CRC-32", () => {
		// The CRC every PNG file's last chunk, IEND, carries.
		expect(crc32(new TextEncoder().encode("IEND"))).toBe(0xae426082);
	});
});
