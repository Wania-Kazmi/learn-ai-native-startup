// The papers' readings (spec.md, sections 4 and 11.9): my co-founder's tests of 31 December 2026, from
// the review of steps 0 to 21. One receipt sent as two photos is noticed whatever its supplier is called,
// and the week's case file never loses the note that a paper was read. Made-up suppliers and papers.
import { describe, expect, it } from "vitest";
import type { ProcessRecords } from "../src/process/records";
import { readPapers } from "../src/tools/read-papers";
import type { ToolContext } from "../src/tools/types";
import { maybeSamePaper, namesAgree } from "../src/week/reading";
import { readerAnswer, WEEK } from "../test/helpers/week";

const from = (supplier: string) => readerAnswer({ supplier: { state: "clear", text: supplier } });

describe("one receipt sent as two photos", () => {
	it("is noticed when its supplier has only short names, as they are written", () => {
		expect(maybeSamePaper(from("ABC Co"), from("ABC Co"))).toBe(true);
		expect(maybeSamePaper(from("ABC Co"), from(" abc co "))).toBe(true);
		expect(maybeSamePaper(from("ABC Co"), from("XYZ Co"))).toBe(false);
		// The rule for tying a paper to a payment is as strict as it was.
		expect(namesAgree("ABC Co", "ABC Co")).toBe(false);
	});

	it("is noticed when its supplier's name isn't in Latin letters", () => {
		expect(maybeSamePaper(from("المثال سیمنٹ سٹور"), from("المثال سیمنٹ سٹور"))).toBe(true);
		expect(maybeSamePaper(from("المثال سیمنٹ سٹور"), from("سیمنٹ سٹور"))).toBe(true);
		expect(maybeSamePaper(from("المثال سیمنٹ سٹور"), from("مثالی لکڑی مرکز"))).toBe(false);
		expect(maybeSamePaper(from("उदाहरण सीमेंट"), from("उदाहरण लकड़ी"))).toBe(false);
		// One name saved in two ways: é as one character, or as e and its accent.
		expect(namesAgree("CAFÉ BRICKS", "Cafe\u0301 Bricks")).toBe(true);
	});

	it("isn't guessed when the date or the total differs, or a name is only a number", () => {
		expect(maybeSamePaper(from("ABC Co"), { ...from("ABC Co"), total: { state: "clear", text: "62500.01" } })).toBe(false);
		expect(namesAgree("2231", "2231")).toBe(false);
		expect(namesAgree("۲۲۳۱", "۲۲۳۱")).toBe(false);
	});
});

describe("the case file's note that a paper was read", () => {
	// A made-up week kept in memory, with two papers: `failing` is how many of the next notes can't be written.
	function madeUpWeek() {
		const paper = (id: string) => ({ paper: id, fileName: `${id}.jpg`, mediaType: "image/jpeg" as const, sha256: "0".repeat(64), size: 1 });
		const view = { week: WEEK, import: { fingerprint: "", control: {} }, sentBack: false, lines: [], fields: [], papers: [paper("P01"), paper("P02")] };
		const readings: { week: string; paper: string; reading: unknown; readAt: number }[] = [];
		const asked: { about: { kind: string; paper: string } }[] = [];
		const notes: Parameters<ProcessRecords["addCaseRecord"]>[1][] = [];
		const week = { failing: 0, tried: 0, readAt: Date.UTC(2026, 11, 21, 6), notes };
		const context = {
			caller: { company: "co-made-up", principal: "agent:week-worker" },
			week: WEEK,
			door: { query: async (_caller: unknown, { operation }: { operation: string }) => ({ outcome: "OK", value: operation === "show_week" ? view : { bytes: new Uint8Array([1]) } }) },
			records: {
				weekReadings: async () => [...readings],
				companyReadings: async () => [...readings],
				weekQuestions: async () => [...asked],
				recordReading: async (_week: string, { paper: id }: { paper: string }, reading: unknown, questions: typeof asked) => {
					readings.push({ week: WEEK, paper: id, reading, readAt: week.readAt });
					asked.push(...questions);
				},
			},
			process: {
				caseFile: async () => [...notes],
				addCaseRecord: async (_week: string, note: (typeof notes)[number]) => {
					week.tried += 1;
					if (week.failing > 0) {
						week.failing -= 1;
						throw new Error("The database can't be reached (a test's error).");
					}
					notes.push(note);
				},
			},
			readPaper: async () => JSON.stringify(readerAnswer({ total: { state: "unreadable", text: null } })),
			remember: (_name: string, make: () => unknown) => make(),
			hold: async () => undefined,
		} as unknown as ToolContext;
		return { week, read: () => readPapers.run({}, context) };
	}

	it("isn't lost to one brief database error", async () => {
		const { week, read } = madeUpWeek();
		week.failing = 1;
		expect(await read()).not.toMatchObject({ isError: true });
		expect(week.notes.map(({ id }) => id)).toEqual(["reading-made:P01", "reading-made:P02"]);
	});

	it("lost all the same, is written by the next read, with when the paper was read and the questions it raised", async () => {
		const { week, read } = madeUpWeek();
		week.failing = 3;
		await read();
		expect(week.notes.map(({ id }) => id)).toEqual(["reading-made:P02"]);
		await read();
		expect(week.notes).toHaveLength(2);
		expect(week.notes[1]).toEqual({
			id: "reading-made:P01",
			what: "reading_made",
			body: { paper: "P01", usable: false, questions: 1 },
			occurredAt: week.readAt,
			by: "agent:paper-reader",
			evidence: [{ paper: "P01" }],
		});
		// Nothing is written twice.
		const tried = week.tried;
		await read();
		expect(week.tried).toBe(tried);
	});
});
