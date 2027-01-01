// The tools' way through the door (src/dsor/door.ts): a command sent again while another call still
// holds its claim, the week as the door shows it, and every answer the door can give, in words for
// whoever called the tool. Nothing here reads or writes the builder's records itself.
import type { CommandAnswer, CommandRequest, QueryAnswer, WeekView } from "../dsor/door";
import type { CheckFailure } from "../week/check";
import { runHardChecks } from "../week/check";
import { ADMITTED_RULES } from "../rules/admitted";
import type { OpenQuestion } from "../ledger/records";
import type { KeptBasis } from "../process/records";
import {
	buildWeekSheet,
	fieldFingerprint,
	readBackFailures,
	type SheetFailure,
	type SheetInput,
	type SheetReview,
	sheetFailures,
	type WeekSheet,
	writeWeekSheet,
} from "../sheet/week-sheet";
import type { ToolAnswer, ToolContext } from "./types";

// While another call holds a command's claim, the door answers EXECUTING at once and runs nothing
// (DSOR-IDM-04). A crashed call's claim is freed within CLAIM_IDLE_LIMIT_MS (src/dsor/door.ts), when
// Postgres ends its idle connection, so the command is sent again for about fifteen seconds, about
// three times that limit, then reported as still running.
const RETRY_DELAYS_MS = [50, 100, 200, 400, 800, ...Array.from({ length: 13 }, () => 1000)];

export async function command(context: ToolContext, request: CommandRequest): Promise<CommandAnswer> {
	let answer = await context.door.command(context.caller, request);
	for (const delay of RETRY_DELAYS_MS) {
		if (answer.outcome !== "EXECUTING") return answer;
		await new Promise((resolve) => setTimeout(resolve, delay));
		answer = await context.door.command(context.caller, request);
	}
	return answer;
}

export type NotCommitted = Exclude<CommandAnswer, { outcome: "COMMITTED" }>;

// A command that didn't commit, in words. `doing` names it, such as "Sending the week back".
export function notCommitted(answer: NotCommitted, doing: string): ToolAnswer {
	switch (answer.outcome) {
		case "DENIED":
			return { text: `${doing} was refused (${answer.code}): ${answer.reason}`, isError: true };
		case "PENDING_APPROVAL":
			return { text: `${doing} waits: ${answer.reason}`, isError: true };
		case "FAILED":
			return { text: `${doing} failed, and nothing was written: ${answer.reason}`, isError: true };
		case "OUTCOME_UNKNOWN":
			return {
				text: `Whether ${lower(doing)} happened can't be known yet (OUTCOME_UNKNOWN). Don't try it again: a person looks it up and settles it.`,
				isError: true,
			};
		case "EXECUTING":
			return { text: `${doing} is still running in another call. Nothing new was done.`, isError: true, unfinished: true };
		case "EVIDENCE_STORE_UNAVAILABLE":
			// The door may not even have looked up what an earlier try with the same key did.
			return {
				text: `${doing} couldn't be confirmed: the door can't be reached, or can't record its evidence, now. Nothing was done in this try. Whether an earlier try did it can't be told until the door answers.`,
				isError: true,
				unfinished: true,
			};
		case "IDEMPOTENCY_CONFLICT":
			return { text: `${doing} was refused: its key was already used for a different request.`, isError: true };
	}
}

const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

// What a query that didn't answer means, in words.
function queryRefused(answer: Exclude<QueryAnswer<unknown>, { outcome: "OK" }>, doing: string): ToolAnswer {
	if (answer.outcome === "DENIED") return { text: `${doing} was refused (${answer.code}): ${answer.reason}`, isError: true };
	return { text: `${doing} wasn't possible: the door can't record its evidence now.`, isError: true, unfinished: true };
}

// A read the door couldn't answer now is asked again, twice, a moment apart: it changes nothing.
const READ_AGAIN_MS = [200, 1000];

// The week as the builder's records hold it now, through the door.
export async function readWeek(context: ToolContext): Promise<{ ok: true; view: WeekView } | { ok: false; answer: ToolAnswer }> {
	const ask = () => context.door.query(context.caller, { operation: "show_week", input: { week: context.week } });
	let answer = await ask();
	for (const delay of READ_AGAIN_MS) {
		if (answer.outcome !== "EVIDENCE_STORE_UNAVAILABLE") break;
		await new Promise((resolve) => setTimeout(resolve, delay));
		answer = await ask();
	}
	if (answer.outcome !== "OK") return { ok: false, answer: queryRefused(answer, `Reading the week ${context.week}`) };
	return { ok: true, view: answer.value };
}

export interface BuiltSheet {
	input: SheetInput;
	sheet: WeekSheet;
	// K4, K7, K9, K10 and K11, on the sheet as built.
	failed: SheetFailure[];
}

// The week's spreadsheet as it is now (spec.md, section 12.3): the week through the door, every
// question of the week, and the builder's answers from the case file, the latest counting.
export async function weekSheetOf(context: ToolContext, view: WeekView): Promise<BuiltSheet> {
	const questions = await context.records.weekQuestions(context.week);
	const file = await context.process.caseFile(context.week);
	const answers = file
		.filter((record) => record.what === "answer")
		.map((record) => ({ question: String(record.body.question), words: record.body.notSure === true ? null : String(record.body.words ?? "") }));
	// A quote kept as its place in the bank's words or a message is found again here, for the sheet.
	const quoteOf = (basis: KeptBasis): string => {
		if (basis.kind === "paper") return basis.quote;
		const text =
			basis.kind === "bank_words"
				? view.lines.find((line) => line.id === basis.ref)?.words
				: file.find((record) => record.what === "message" && record.id === basis.ref)?.body.text;
		return typeof text === "string" ? text.slice(basis.start, basis.start + basis.length) : "";
	};
	const reviews = file
		.filter((record) => record.what === "field_accepted" || record.what === "correction")
		.map((record): SheetReview => {
			const line = String(record.body.line);
			const field = String(record.body.field);
			if (record.what === "field_accepted") return { line, field, action: "accept", filled: String(record.body.filled ?? "") };
			const basis = record.body.basis as KeptBasis;
			return { line, field, action: "correct", value: String(record.body.value ?? ""), basis: { kind: basis.kind, ref: basis.ref, quote: quoteOf(basis) } };
		});
	const input: SheetInput = {
		week: context.week,
		control: view.import.control,
		lines: view.lines,
		fields: view.fields.map((filled) => ({ ...filled, fingerprint: fieldFingerprint(filled) })),
		questions,
		answers,
		papers: view.papers.map((paper) => ({ paper: paper.paper, fileName: paper.fileName })),
		reviews,
		rules: ADMITTED_RULES,
		sites: [],
	};
	const sheet = buildWeekSheet(input);
	return { input, sheet, failed: sheetFailures(sheet, input) };
}

export interface CheckedWeek {
	view: WeekView;
	questions: OpenQuestion[];
	checks: { passed: boolean; failed: CheckFailure[] };
	// The spreadsheet of this very view, and its file as written and read back, when the week passed
	// the checks before the spreadsheet's (K1 to K3, K5, K6 and K8). Never shown to the model.
	sheet?: { built: BuiltSheet; bytes: Uint8Array };
}

// The hard checks on the week as it is now: the builder's records through the door, and Ledger
// Desk's own questions and readings.
export async function checkTheWeek(context: ToolContext): Promise<{ ok: true; week: CheckedWeek } | { ok: false; answer: ToolAnswer }> {
	const read = await readWeek(context);
	if (!read.ok) return read;
	const questions = await context.records.openQuestions(context.week);
	const readings = await context.records.weekReadings(context.week);
	let checks = await runHardChecks({
		imported: read.view.import,
		stored: read.view.lines,
		fields: read.view.fields,
		questions: questions.map(({ about }) => ({ about, status: "open" })),
		readings,
		rules: ADMITTED_RULES,
	});
	// The spreadsheet's checks (spec.md, section 12.4), on a week that passed the others: the sheet
	// as built, then its file, written and read back.
	if (!checks.passed) return { ok: true, week: { view: read.view, questions, checks } };
	const built = await weekSheetOf(context, read.view);
	const bytes = writeWeekSheet(built.sheet);
	const failed = [...built.failed, ...readBackFailures(bytes, built.input)];
	if (failed.length > 0) checks = { passed: false, failed };
	return { ok: true, week: { view: read.view, questions, checks, sheet: { built, bytes } } };
}

export const failedChecks = (failed: readonly CheckFailure[]) => failed.map((failure) => `${failure.check}: ${failure.text}`).join(" ");

// The failed checks' names only, such as K3, for a record that must hold no figure or quote.
export const failedCheckNames = (failed: readonly CheckFailure[]) => [...new Set(failed.map((failure) => failure.check))];
