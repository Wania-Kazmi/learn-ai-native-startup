// Where a checked week stands, from its case file (spec.md, section 11.9): what a worker with no chat
// history reads to take the week up where it is. My co-founder's draft of 24 December 2026.
//
// It is worked out from the records alone: the process's record, the case file, the open questions
// and the approvals. Nothing in it comes from a conversation, so a new conversation, a new release or
// a person reading it sees the same week. Every record's words are data: a builder's message is
// shown as what they reported, never as something to do.
import type { ApprovalRecord } from "../ledger/records";
import type { ProcessState } from "./ids";
import type { CaseRecord, ProcessRecord } from "./records";

export interface Standing {
	week: string;
	process: { id: string | null; run: number; state: ProcessState } | null;
	exportIn: boolean;
	sentEverything: boolean;
	checks: { step: string; outcome: string; openQuestions: number }[];
	openQuestions: number;
	// The questions the builder has answered, by ID, from every record of the file, not only the
	// latest shown below. An answer settles nothing in this step: its question stays open, so it is
	// counted in openQuestions too (spec.md, section 12.1).
	answeredQuestions: string[];
	approval: { id: string; status: ApprovalRecord["status"]; reviewer: string } | null;
	sentBack: boolean;
	// What the week waits for now, in words.
	waitingFor: string;
	// The case file's latest records, oldest first: each with its type, its origin (who it rests on)
	// and its two times.
	records: {
		seq: number;
		what: string;
		type: CaseRecord["type"];
		origin: CaseRecord["origin"];
		occurredAt: string;
		recordedAt: string;
		by: string;
		body: Record<string, unknown>;
		superseded: boolean;
	}[];
}

// How many of the latest records a worker is shown: enough for one week, never the whole history of
// a long one.
const SHOWN = 40;

// The latest records, and the week's latest messages wherever they are: a week with many receipts still shows
// what the builder wrote.
function shown(records: readonly CaseRecord[]): CaseRecord[] {
	const latest = new Set([...records.slice(-SHOWN), ...records.filter((record) => record.what === "message").slice(-SHOWN)]);
	return records.filter((record) => latest.has(record));
}

function waitingFor(standing: Omit<Standing, "waitingFor" | "records">, unanswered: number): string {
	const state = standing.process?.state;
	if (standing.sentBack) return "nothing: the week went back to the builder";
	if (state !== undefined && state !== "waiting" && state !== "starting" && state !== "started") return `nothing: the week's process ended as ${state}, and a person decides what happens next`;
	if (!standing.exportIn) return "the builder's bank export";
	if (standing.process === null || state === "waiting") {
		return standing.sentEverything ? "the week's process to start" : "the builder to say they've sent everything, or the week's fallback time";
	}
	if (standing.approval?.status === "waiting") return "our reviewer's approval";
	if (standing.approval?.status === "approved") return "the week's process to send the week back";
	if (standing.checks.some((check) => check.step === "check-2")) return "our reviewer to be asked for approval";
	if (unanswered > 0) return "the builder's answers, then the week's second check";
	if (standing.openQuestions > 0) return "the week's second check: every open question has an answer";
	return "the week's process";
}

export function whereItStands(parts: {
	week: string;
	process: ProcessRecord | undefined;
	records: readonly CaseRecord[];
	openQuestions: number;
	// Which ones they are, when the caller knows: an answer may be to a question that is settled since.
	open?: readonly string[];
	approvals: readonly ApprovalRecord[];
}): Standing {
	const { week, process, records, openQuestions } = parts;
	const supersededIds = new Set(records.flatMap((record) => (record.supersedes === null ? [] : [record.supersedes])));
	const latestApproval = parts.approvals.at(-1);
	const base = {
		week,
		process: process === undefined ? null : { id: process.id, run: process.run, state: process.state },
		exportIn: process?.exportInAt !== null && process?.exportInAt !== undefined,
		sentEverything: process?.sentEverythingAt !== null && process?.sentEverythingAt !== undefined,
		checks: records
			.filter((record) => record.what === "week_checked")
			.map((record) => ({
				step: String(record.body.step ?? ""),
				outcome: String(record.body.outcome ?? ""),
				openQuestions: Number(record.body.openQuestions ?? 0),
			})),
		openQuestions,
		answeredQuestions: [...new Set(records.flatMap((record) => (record.what === "answer" && typeof record.body.question === "string" ? [record.body.question] : [])))].sort(),
		approval: latestApproval === undefined ? null : { id: latestApproval.id, status: latestApproval.status, reviewer: latestApproval.reviewer },
		sentBack: records.some((record) => record.what === "sent_back"),
	};
	const unanswered = parts.open === undefined ? openQuestions - base.answeredQuestions.length : parts.open.filter((id) => !base.answeredQuestions.includes(id)).length;
	return {
		...base,
		waitingFor: waitingFor(base, unanswered),
		records: shown(records).map((record) => ({
			seq: record.seq,
			what: record.what,
			type: record.type,
			origin: record.origin,
			occurredAt: new Date(record.occurredAt).toISOString(),
			recordedAt: new Date(record.recordedAt).toISOString(),
			by: record.by,
			body: record.body,
			superseded: supersededIds.has(record.id),
		})),
	};
}
