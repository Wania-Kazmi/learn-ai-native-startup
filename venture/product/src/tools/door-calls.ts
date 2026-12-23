// The tools' way through the door (src/dsor/door.ts): a command sent again while another call still
// holds its claim, the week as the door shows it, and every answer the door can give, in words for
// whoever called the tool. Nothing here reads or writes the builder's records itself.
import type { CommandAnswer, CommandRequest, QueryAnswer, WeekView } from "../dsor/door";
import type { CheckFailure } from "../week/check";
import { runHardChecks } from "../week/check";
import { ADMITTED_RULES } from "../rules/admitted";
import type { OpenQuestion } from "../ledger/records";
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
			return { text: `${doing} is still running in another call. Nothing new was done.`, isError: true };
		case "EVIDENCE_STORE_UNAVAILABLE":
			return { text: `${doing} wasn't done: the door can't record its evidence now.`, isError: true };
		case "IDEMPOTENCY_CONFLICT":
			return { text: `${doing} was refused: its key was already used for a different request.`, isError: true };
	}
}

const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

// What a query that didn't answer means, in words.
function queryRefused(answer: Exclude<QueryAnswer<unknown>, { outcome: "OK" }>, doing: string): ToolAnswer {
	if (answer.outcome === "DENIED") return { text: `${doing} was refused (${answer.code}): ${answer.reason}`, isError: true };
	return { text: `${doing} wasn't possible: the door can't record its evidence now.`, isError: true };
}

// The week as the builder's records hold it now, through the door.
export async function readWeek(context: ToolContext): Promise<{ ok: true; view: WeekView } | { ok: false; answer: ToolAnswer }> {
	const answer = await context.door.query(context.caller, { operation: "show_week", input: { week: context.week } });
	if (answer.outcome !== "OK") return { ok: false, answer: queryRefused(answer, `Reading the week ${context.week}`) };
	return { ok: true, view: answer.value };
}

export interface CheckedWeek {
	view: WeekView;
	questions: OpenQuestion[];
	checks: { passed: boolean; failed: CheckFailure[] };
}

// The hard checks on the week as it is now: the builder's records through the door, and Ledger
// Desk's own questions and readings.
export async function checkTheWeek(context: ToolContext): Promise<{ ok: true; week: CheckedWeek } | { ok: false; answer: ToolAnswer }> {
	const read = await readWeek(context);
	if (!read.ok) return read;
	const questions = await context.records.openQuestions(context.week);
	const readings = await context.records.weekReadings(context.week);
	const checks = await runHardChecks({
		imported: read.view.import,
		stored: read.view.lines,
		fields: read.view.fields,
		questions: questions.map(({ about }) => ({ about, status: "open" })),
		readings,
		rules: ADMITTED_RULES,
	});
	return { ok: true, week: { view: read.view, questions, checks } };
}

export const failedChecks = (failed: readonly CheckFailure[]) => failed.map((failure) => `${failure.check}: ${failure.text}`).join(" ");
