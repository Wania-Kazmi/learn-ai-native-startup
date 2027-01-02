// How a week's check is getting on, as a job a chat can follow (docs/long-work.md; spec.md, section 16). The
// same answer serves MCP's Tasks (./tasks.ts) and the get_job_status tool (src/tools/long-work.ts). My
// co-founder's draft of 2 January 2027, from my choice of 1 January: the job is done when the check is done,
// and the builder's answers and our reviewer's decision come after it.
//
// - It is read from the week's own records each time, never from the Workflow: an ended Workflow is soon
//   forgotten, and the records stay.
// - The questions are counted when it is asked, and the words follow whoever asks: only a builder is told
//   that questions wait for them.
// - A check that couldn't finish is done too, and says so. It is never told as a checked week, nor is a run of the
//   worker that ended without making the check.
// - Nothing says that a check has started before its Workflow is made, or that it takes a few minutes once it took
//   longer.
import { answersAwaitedUntil, ENDED, stateWords } from "../process/ids";
import type { JobRecord } from "../process/records";
import { may, type PersonRole } from "../roles";

export interface Job {
	// The ID the chat follows it by (handleOf in ./seal.ts).
	readonly handle: string;
	readonly week: string;
	readonly status: "working" | "completed";
	// Only while its start is recorded and its Workflow isn't made yet.
	readonly begun?: false;
	// Once it is done: whether the week was checked, and the questions with no answer yet.
	readonly checked?: boolean;
	readonly openQuestions?: number;
	readonly answerBy?: string;
	// Where it stands, in words, and what can be done next.
	readonly stands: string;
	readonly next: string;
	readonly startedAt: string;
	readonly updatedAt: string;
}

const SECOND = 1000;
const MINUTE = 60 * SECOND;
// A check is done within a few minutes. One that isn't by now is being tried again, or waits for the next day.
const USUAL_MS = 10 * MINUTE;

const iso = (time: number) => new Date(time).toISOString();

export function jobFrom(record: JobRecord, handle: string, role: PersonRole, now: number): Job {
	const { week, state, startedAt, outcome, outcomeAt, openQuestions, review, why } = record;
	const over = ENDED.includes(state);
	const about = { handle, week, startedAt: iso(startedAt) };
	const until = answersAwaitedUntil(record, now);
	// It waits for answers, or is about to: its last step and the wait are a moment apart.
	const waits = !over && review === undefined && (until !== undefined || record.answersAwaitedAt === null);
	// Whether the week was really checked. The worker may end its run without making the check, or without being
	// able to: then the process makes it before our reviewer is asked, so once they are, it was.
	const made = outcome === "done" && (record.made !== false || review !== undefined);
	const builder = may(role, "record_answer");
	const questions = `${openQuestions === 1 ? "1 question waits" : `${openQuestions} questions wait`} for ${builder ? "you" : "the builder"}.`;
	const answerBy = until === undefined ? {} : { answerBy: iso(until) };

	// Under way: the worker's run isn't over, or ended without the check and nobody is waited for, so the process
	// makes it now.
	if (!over && (outcome === undefined || (!made && outcome === "done" && waits && openQuestions === 0))) {
		// When its Workflow was made, or, until it is, when its start was recorded.
		const since = Math.max(startedAt, record.stateAt);
		const working = { ...about, status: "working", updatedAt: iso(since) } as const;
		if (state === "starting") return { ...working, begun: false, stands: `The check of ${week} is about to start.`, next: "Nothing to do now: it starts by itself, usually within the hour." };
		if (now - since <= USUAL_MS) return { ...working, stands: `Ledger Desk is checking ${week}.`, next: "Nothing to do now: it usually takes a few minutes." };
		return { ...working, stands: `Ledger Desk is still checking ${week}.`, next: "Nothing to do now: it takes longer than usual, but it goes on by itself. It may not be done today." };
	}
	// The same moment however often it is asked for, whatever the week did since.
	const done = { ...about, status: "completed", updatedAt: iso(Math.max(startedAt, outcomeAt ?? record.stateAt)) } as const;
	if (!made) {
		const unchecked = { ...done, checked: false } as const;
		// A receipt's questions can wait though the check wasn't made.
		if (outcome === "done" && waits) {
			return { ...unchecked, openQuestions, ...answerBy, stands: `Not checked yet. ${questions}`, next: builder ? "Go through them: use list_open_questions. Ledger Desk then checks the week." : "Only the builder can answer them. Ledger Desk then checks the week." };
		}
		if (outcome === "done" && !over) return { ...unchecked, stands: "Not checked yet.", next: "The week has moved on since: use get_week_status to see where it stands." };
		return { ...unchecked, stands: over ? stateWords(state, why) : "The check couldn't be finished. A person must look at it.", next: "Ask Ledger Desk about this week. Its check doesn't start again by itself." };
	}
	const checked = { ...done, checked: true, openQuestions } as const;
	if (waits && openQuestions > 0) {
		return { ...checked, ...answerBy, stands: `Checked. ${questions}`, next: builder ? "Go through them: use list_open_questions. After two days the check goes on with the answers it has." : "Only the builder can answer them." };
	}
	if (waits) return { ...checked, stands: "Checked. No question waits for an answer.", next: "Our reviewer gets the week next." };
	return { ...checked, stands: "Checked.", next: "The week has moved on since: use get_week_status to see where it stands." };
}

// How long an AI app should wait before it asks again, counted from when the check began. Above half a minute
// Claude may bring a result late, and a check may be tried again for an hour or more, so that is the longest for
// as long. After it, only the next day's budget takes longer. Each time an app asks wakes the database, whose free
// hours are counted.
export function askAgainAfterMs(job: Job, now: number): number {
	const age = now - Date.parse(job.updatedAt);
	if (age < 2 * MINUTE) return 10 * SECOND;
	return age < 90 * MINUTE ? 30 * SECOND : 10 * MINUTE;
}
