// The week's process (spec.md, sections 11.1 and 11.2): its ID, its states, and when a week is
// ready to start. My co-founder's draft of 24 December 2026.
import { isIsoWeek, isoWeekDays } from "../week/dates";

// What a week's process may be (spec.md, section 11.1). "waiting" means no process has started.
export type ProcessState =
	| "waiting"
	| "starting"
	| "started"
	| "sent-back"
	| "rejected"
	| "review-expired"
	| "blocked"
	| "changed"
	| "stopped"
	| "over-budget"
	| "outcome-unknown"
	| "failed";

// How a process may end. A week that ended never starts again by itself: a second run is a person's
// choice (spec.md, section 11.7).
export const ENDED: readonly ProcessState[] = [
	"sent-back",
	"rejected",
	"review-expired",
	"blocked",
	"changed",
	"stopped",
	"over-budget",
	"outcome-unknown",
	"failed",
];

// Where a week stands, in the same words wherever a person reads it: in their AI app (src/tools/for-people.ts)
// and in a notice (src/long-work/notices.ts).
export const STATE_WORDS: Readonly<Record<ProcessState, string>> = {
	waiting: "Waiting for the builder's bank export, or for them to say everything is sent.",
	// Its start is recorded, and its Workflow isn't made yet: a moment, or until the next hourly check.
	starting: "The check is about to start.",
	started: "Being checked. A reviewer approves it before anything goes back.",
	"sent-back": "Checked, approved and sent back.",
	rejected: "Not approved, so nothing went back.",
	// Also of a week approved in time that its check reached too late (src/process/week-check.ts).
	"review-expired": "Not approved and sent back within 24 hours, so nothing went back. A person must look at it.",
	blocked: "Stopped on something a person must look at.",
	changed: "Changed during its check, so the check stopped. A person must look at it.",
	stopped: "The check was stopped. Nothing went back.",
	"over-budget": "The check stopped because the day's budget ran out. A person must start it again.",
	"outcome-unknown": "How the last step ended isn't known yet. A person must settle it.",
	failed: "The check failed. A person must look at it.",
};

// Why a check ended, when it was somebody's place in the company: the reason the case file keeps
// (src/process/week-check.ts), and the same in words for the company's people, which name nobody. Any other
// reason is for Ledger Desk to look at.
export const GONE = { starter: "who started it may no longer send a week", reviewer: "reviewer no longer active", noReviewer: "no active reviewer" } as const;
const WHY_WORDS: ReadonlyMap<unknown, string> = new Map<unknown, string>([
	[GONE.starter, "The builder who started this check is no longer a builder here."],
	[GONE.reviewer, "The reviewer who was asked is no longer a reviewer here."],
	[GONE.noReviewer, "The company has no reviewer in Ledger Desk."],
]);
export const whyOf = (reason: unknown): string | undefined => WHY_WORDS.get(reason);

// Where a week stands, with why its check ended where there are words for it.
export const stateWords = (state: ProcessState, why?: string): string => (why === undefined ? STATE_WORDS[state] : `${STATE_WORDS[state]} ${why}`);

// How long a week's process waits for the builder's answers (spec.md, section 11.1).
export const ANSWERS_WAIT = "2 days";
export const ANSWERS_WAIT_MS = 2 * 24 * 60 * 60 * 1000;

// Until when it waits for them, or undefined when it doesn't wait now: it never began to, the last missing
// answer came in, or its time is over. A question the next check asks then isn't waited for.
export function answersAwaitedUntil({ state, answersAwaitedAt, answersIn }: { state: ProcessState; answersAwaitedAt: number | null; answersIn: boolean }, now: number): number | undefined {
	if (answersAwaitedAt === null || answersIn || (state !== "starting" && state !== "started")) return undefined;
	const until = answersAwaitedAt + ANSWERS_WAIT_MS;
	return until > now ? until : undefined;
}

// From step 20 (spec.md, section 13.7): "refused" when the role of who asked may not start a week.
export type Start =
	| { status: "started"; process: string }
	| { status: "waiting"; reason: string }
	| { status: "already"; process: string; state: ProcessState }
	| { status: "refused"; reason: string };

// The tools a release must not offer the model when a week's process runs it: the process asks our
// reviewer and sends the week back itself, after its own checks (spec.md, section 11.4).
export const PROCESS_ONLY_TOOLS: readonly string[] = ["request_approval", "send_back_week"];

// A company's ID, as Ledger Desk makes them: letters, digits and "-", so a process ID made from it
// keeps to what a Workflow ID allows.
const COMPANY = /^[A-Za-z0-9-]{1,40}$/;

// What a week's Workflow is given. From step 23 (spec.md, section 16), also who started it, by their place in
// the company, and the request that did, so the process can look at that place again before each step that
// counts. Neither is there when nobody did, as at the fallback time, or for a week that began before step 23.
export interface WeekCheckParams {
	company: string;
	week: string;
	run: number;
	startedBy?: string;
	request?: string;
}

// Who or what a start names: an ID of Ledger Desk's own, never a person's words.
export const isStartId = (value: unknown): value is string => typeof value === "string" && value.length > 0 && value.length <= 300;

// The process's ID (spec.md, section 11.1): company_<company>_check_<week>_r<run>. A Workflow ID
// allows only letters, digits, "-" and "_", and at most 100 of them, so the colons of the week's
// object name can't be used.
export function processIdOf(company: string, week: string, run: number): string {
	return `company_${company}_check_${week}_r${run}`;
}

// Whether the parameters a Workflow was given are a week's, and name the ID it runs under: the
// company, the week and the run come from the ID's own maker, never from anything else.
export function paramsProblem(params: unknown, instanceId: string): string | undefined {
	const given = params as Partial<WeekCheckParams> | null | undefined;
	if (typeof given !== "object" || given === null) return "it was given no parameters";
	const { company, week, run } = given;
	if (typeof company !== "string" || !COMPANY.test(company)) return "its company isn't one Ledger Desk makes";
	if (typeof week !== "string" || !isIsoWeek(week)) return "its week isn't an ISO week";
	if (typeof run !== "number" || !Number.isInteger(run) || run < 1 || run > 99) return "its run isn't a whole number from 1 to 99";
	if (Object.keys(given).some((key) => !["company", "week", "run", "startedBy", "request"].includes(key))) return "it was given more than its company, week and run, and who started it";
	if (given.startedBy !== undefined && !isStartId(given.startedBy)) return "who started it isn't one of Ledger Desk's IDs";
	if (given.request !== undefined && !isStartId(given.request)) return "the request that started it isn't one of Ledger Desk's IDs";
	if (processIdOf(company, week, run) !== instanceId) return `its ID, ${instanceId}, doesn't name the company, week and run it was given`;
	return undefined;
}

// The fallback start (spec.md, section 11.2): 06:00 on the Monday after the week ends, in the
// builder's own time, kept as minutes east of UTC. Without an offset, there is none.
export function fallbackAt(week: string, utcOffsetMinutes: number | null): number | undefined {
	if (utcOffsetMinutes === null) return undefined;
	const days = isoWeekDays(week);
	if (days === undefined) return undefined;
	const [year, month, day] = days.last.split("-").map(Number) as [number, number, number];
	return Date.UTC(year, month - 1, day + 1, 6, 0) - utcOffsetMinutes * 60_000;
}
