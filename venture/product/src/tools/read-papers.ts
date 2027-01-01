// read_papers (spec.md, section 4, "The readings"): every paper of the week not read yet, read once,
// one after the other, in one tool call however many there are.
//
// - The reader is a separate model call (the worker's readPaper): the paper goes to it alone, never
//   into the worker's conversation. A PDF isn't sent to it: it is kept, and read as unreadable.
// - The reader's answer counts only if it is exactly the seven parts; the code then checks it, and
//   only ever lowers its trust. A part whose text Postgres can't keep (a NUL character, or half of
//   a character) is unreadable.
// - Each reading is kept in the week's Durable Object as soon as it is read, so neither a crash nor
//   a failure to record it ever sends the paper to the reader again: a paper is read once.
// - A paper that can't be read now (the reader or the database failed) doesn't stop the others: it
//   stays unread, the result names it, and the next read_papers tries it again.
// - A question for each required part that isn't clear, and one for a usable receipt that reads the
//   same as an earlier one of the same company, in this week or an earlier one, never another
//   company's.
// - What the tool tells the worker holds no text read on a paper, and no outside error: a reading is
//   data, never instructions.
import { z } from "zod";
import type { PaperInfo } from "../dsor/port";
import type { KeptReading } from "../ledger/records";
import { tries } from "../tries";
import { type PlannedQuestion, type QuestionAbout, questionId } from "../week/check";
import { isPicture } from "../week/media";
import {
	checkReading,
	isUsableReceipt,
	maybeSamePaper,
	PARTS,
	parseReaderAnswer,
	partsToAsk,
	type Reading,
	unreadableReading,
} from "../week/reading";
import { canBeKept } from "../week/text";
import { readWeek } from "./door-calls";
import { defineLedgerTool, type ToolContext } from "./types";

function question(about: QuestionAbout, reason: string): PlannedQuestion {
	return { id: questionId(about), about, reason };
}

const PART_WORDS: Record<string, string> = { kind: "what kind of paper it is", supplier: "the supplier", date: "the date", total: "the total" };
const STATE_WORDS: Record<string, string> = { unsure: "may be misread", unreadable: "can't be read", absent: "isn't written on it" };

// A part whose text can't be stored is unreadable: trust is only ever lowered.
function storable(reading: Reading): Reading {
	const kept: Reading = structuredClone(reading);
	for (const name of PARTS) {
		const text = kept[name].text;
		if (text !== null && !canBeKept(text)) kept[name] = { state: "unreadable", text: null };
	}
	return kept;
}

// One paper's reading: from the reader for a picture, unreadable for a PDF or for an answer that
// isn't the seven parts. It throws when the paper can't be fetched or the reader fails, so that
// nothing is kept and the paper is tried again next time.
async function readOne(context: ToolContext, paper: PaperInfo): Promise<Reading> {
	if (!isPicture(paper.mediaType)) return unreadableReading();
	const file = await context.door.query(context.caller, { operation: "get_paper", input: { week: context.week, paper: paper.paper } });
	if (file.outcome !== "OK") {
		throw new Error(`Paper ${paper.paper} can't be fetched now: ${file.outcome === "DENIED" ? file.reason : "the door can't record its evidence"}.`);
	}
	const answer = parseReaderAnswer(await context.readPaper(file.value.bytes, paper.mediaType));
	return storable(answer.ok ? checkReading(answer.reading) : unreadableReading());
}

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

// Who made a reading, as the case file names it: the paper reader's model, never the builder.
const PAPER_READER = "agent:paper-reader";

const noteOf = (paper: string) => `reading-made:${paper}`;

// From step 19: the week's case file notes each reading, inferred by the paper reader, by the paper's ID
// only (spec.md, section 11.9). The reading itself is kept first, so a note that can't be written now
// doesn't make the paper unread.
async function noteReading(context: ToolContext, paper: string, reading: Reading, questions: number, readAt: number): Promise<void> {
	await tries(() =>
		context.process.addCaseRecord(context.week, {
			id: noteOf(paper),
			what: "reading_made",
			body: { paper, usable: isUsableReceipt(reading), questions },
			occurredAt: readAt,
			by: PAPER_READER,
			evidence: [{ paper }],
		}),
	).catch((error: unknown) => console.error(`read_papers: the case file couldn't note paper ${paper}'s reading now: ${message(error)}`));
}

// The notes an earlier call couldn't write, because the database failed or the object stopped just after
// a reading was kept.
async function noteEarlierReadings(context: ToolContext, kept: readonly KeptReading[]): Promise<void> {
	if (kept.length === 0) return;
	try {
		const noted = new Set((await context.process.caseFile(context.week)).map(({ id }) => id));
		const missing = kept.filter(({ paper }) => !noted.has(noteOf(paper)));
		if (missing.length === 0) return;
		const asked = await context.records.weekQuestions(context.week);
		for (const { paper, reading, readAt } of missing) {
			await noteReading(context, paper, reading, asked.filter(({ about }) => "paper" in about && about.paper === paper).length, readAt);
		}
	} catch (error) {
		console.error(`read_papers: the notes of earlier readings couldn't be checked now: ${message(error)}`);
	}
}

export const readPapers = defineLedgerTool({
	name: "read_papers",
	description:
		"Reads every paper of the week not read yet, with a separate reader, and records each reading. It asks a question for each required part of a receipt (its kind, supplier, date and total) that isn't clear, and one for a receipt that reads the same as an earlier one. A paper is read only once, and a PDF is kept but counted as unreadable. A paper that can't be read now is named, and tried again the next time. It fills no field.",
	input: z.strictObject({}),
	annotations: { readOnlyHint: false, destructiveHint: false },
	role: "worker",
	offeredToModel: true,
	async run(_input, context) {
		const read = await readWeek(context);
		if (!read.ok) return read.answer;
		const kept = await context.records.weekReadings(context.week);
		await noteEarlierReadings(context, kept);
		const already = new Set(kept.map(({ paper }) => paper));
		const unread = read.view.papers.filter((paper) => !already.has(paper.paper));
		const report: { paper: string; usable: boolean; questions: number }[] = [];
		const notReadNow: string[] = [];
		for (const paper of unread) {
			try {
				const reading = await context.remember(`reading:${paper.paper}`, () => readOne(context, paper));
				await context.hold("reading:kept");
				const questions = partsToAsk(reading).map((part) =>
					question({ kind: "paper", paper: paper.paper, part }, `Paper ${paper.paper}: ${PART_WORDS[part] ?? part} ${STATE_WORDS[reading[part].state] ?? "isn't clear"}.`),
				);
				if (isUsableReceipt(reading)) {
					// The earliest usable receipt of the company, from this week or an earlier one, that reads
					// the same. Row-level security keeps every other company's readings out.
					const earlier = (await context.records.companyReadings()).find(
						(kept) => kept.week <= context.week && !(kept.week === context.week && kept.paper === paper.paper) && maybeSamePaper(reading, kept.reading),
					);
					if (earlier) {
						questions.push(
							question(
								{ kind: "duplicate", paper: paper.paper, earlier: { week: earlier.week, paper: earlier.paper } },
								`Paper ${paper.paper} reads the same as ${earlier.paper} of ${earlier.week} (the same supplier, date and total): it may be one receipt sent twice.`,
							),
						);
					}
				}
				await context.records.recordReading(context.week, paper, reading, questions);
				report.push({ paper: paper.paper, usable: isUsableReceipt(reading), questions: questions.length });
				await noteReading(context, paper.paper, reading, questions.length, Date.now());
			} catch (error) {
				// The reason stays in the Worker's log: what an outside service says never reaches the model.
				console.error(`read_papers: paper ${paper.paper} of ${context.week} couldn't be read or recorded now: ${message(error)}`);
				notReadNow.push(paper.paper);
			}
		}
		const data = { read: report, alreadyRead: already.size, notReadNow };
		if (notReadNow.length > 0) {
			return {
				text: `${JSON.stringify(data)} These papers couldn't be read now, and the next read_papers tries them again: ${notReadNow.join(", ")}.`,
				isError: true,
				unfinished: true,
				data,
			};
		}
		return { text: JSON.stringify(data), data };
	},
});
