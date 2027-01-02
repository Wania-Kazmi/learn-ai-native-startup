// The week's process in Neon (spec.md, sections 11.1, 11.2, 11.6 and 11.9): its record in
// `processes`, the outbox, the events seen, and the week's case file (`matters` and
// `case_records`). My co-founder's draft of 24 December 2026.
//
// - Like Ledger Desk's other records (src/ledger/records.ts), every call is one transaction of one
//   company, so forced row-level security admits only that company's rows.
// - Each change that starts or wakes a week writes its outbox event in the same transaction as the
//   change: the export in, "I've sent everything", a process recorded, and the last open question
//   answered (`answers-done`). Our reviewer's click writes its own (`week-review`), in
//   src/ledger/records.ts. The event's ID comes from what changed, so the same change again writes
//   no second event.
// - From step 23 (spec.md, section 16), three changes also write a notice for the people who asked to be
//   told: the process begins to wait for the builder's answers, asks our reviewer (src/ledger/records.ts), or ends.
// - The case file only grows. A record is added once, by its ID within its week's matter; a
//   correction is a new record that names the one it supersedes. Its type and origin are worked out
//   by the database from what the record is (migrations/0002_week_process.sql, and 0003 for the
//   worker's decision to fill fields), so no caller sets them.
import { inCompany, type Query, type RecordsEnv } from "../ledger/records";
import { noticeEvent } from "../long-work/moments";
import { ROLE_TABLE } from "../roles";
import { ANSWERS_WAIT_MS, answersAwaitedUntil, isStartId, type ProcessState, whyOf } from "./ids";

type Row = Record<string, unknown>;

export interface ProcessRecord {
	week: string;
	exportInAt: number | null;
	// When everything was first said to be sent. Until the check starts, it counts only while someone who said
	// it may still say it (stillSaid, below).
	sentEverythingAt: number | null;
	sentEverythingBy: string | null;
	run: number;
	id: string | null;
	state: ProcessState;
	stateAt: number;
	// When the process began to wait for the builder's answers, after its first check, if it has.
	answersAwaitedAt: number | null;
	// Whether the last missing answer came in, which ends that wait before its two days.
	answersIn: boolean;
	// Only when the worker's run for the first check ended without making the check.
	made?: false;
	// Why it ended, where there are words for it (whyOf in ./ids.ts).
	why?: string;
}

export type OutboxKind = "export-imported" | "sent-everything" | "process-recorded" | "answers-done" | "week-review" | "notice";

export interface OutboxEvent {
	id: string;
	kind: OutboxKind;
	week: string;
	payload: Record<string, unknown>;
}

export type EventSource = "bank-feed" | "outbox";
export type EventState = "received" | "done" | "refused";

// What a case record may be (spec.md, section 11.9).
export type CaseWhat =
	| "export_imported"
	| "paper_added"
	| "reading_made"
	| "week_checked"
	| "message"
	| "sent_everything"
	| "answer"
	| "approval_requested"
	| "review_decided"
	| "correction"
	| "field_accepted"
	| "decision_record_fields"
	| "decision_send_back"
	| "sent_back"
	| "sheet_written"
	| "process_started"
	| "process_ended";

export interface CaseRecordDraft {
	id: string;
	what: CaseWhat;
	body?: Record<string, unknown>;
	// When it was so, by the Worker's clock. When it was recorded is the database's.
	occurredAt: number;
	by: string;
	supersedes?: string;
	// The KSoR documents and versions a decision relied on.
	reliedOn?: readonly unknown[];
	// What it rests on, by ID: the door's operations, the builder's records, an approval.
	evidence?: readonly unknown[];
}

export interface CaseRecord {
	seq: number;
	id: string;
	what: CaseWhat;
	type: "episode" | "claim" | "decision";
	origin: "observed" | "reported" | "confirmed" | "inferred";
	body: Record<string, unknown>;
	occurredAt: number;
	recordedAt: number;
	by: string;
	supersedes: string | null;
	reliedOn: unknown[];
	evidence: unknown[];
}

// A review as the week's object hands it over: an acceptance names the field's fingerprint; a
// correction, our reviewer's value and its basis.
export type ReviewInput =
	| { action: "accept"; filled: string }
	| {
			action: "correct";
			value: string;
			basis:
				| { kind: "bank_words"; ref: string; start: number; length: number }
				| { kind: "message"; ref: string; quote: string }
				| { kind: "paper"; ref: string; quote: string };
	  };

// A basis as the case file keeps it (spec.md, section 12.2): a quote from the bank's words or a
// message is kept as its place in them, never copied; a paper's quote as our reviewer typed it.
export type KeptBasis = { kind: "bank_words" | "message"; ref: string; start: number; length: number } | { kind: "paper"; ref: string; quote: string };

export type ReviewRecorded = { status: "recorded"; record: string; supersedes: string | null } | { status: "refused"; reason: string };

// `answered`: refused only because the question has an answer already, which each caller can say how to change.
export type AnswerRecorded = { status: "recorded"; open: number; wakes: boolean } | { status: "refused"; reason: string; answered?: true };

// Who records what Ledger Desk itself saw happen: the process's start and end, and an export found
// through the door.
export const LEDGER_DESK = "ledger-desk";

export const matterIdOf = (week: string) => `week:${week}`;

const millis = (column: string) => `round(extract(epoch from ${column}) * 1000)::bigint::text`;
// For a query whose process has this name: whether "I've sent everything" still counts (spec.md, section 11.2).
// Until the week's check starts, only while someone who said it may still say it: a check never starts on the
// word of someone who left. One that started stands on it as it was.
const MAY_SAY = ROLE_TABLE.sent_everything.map((role) => `'${role}'`).join(", ");
// Someone who left and was invited again says it anew, as their AI apps ask them anew (src/mcp.ts): a word counts
// only if it was given since its sayer last joined the company. That is when their sign-in's row for the company
// (a) was made; a member with no sign-in has none, and their word counts.
const SAYER = `members m left join auth.member a on a."organizationId" = m.company and a."userId" = m.user_id`;
const sinceJoined = (at: string) => `(a."createdAt" is null or ${at} >= a."createdAt")`;
const stillSaid = (process: string) => `(${process}.run > 0 or exists (
	   select 1 from ${SAYER} where m.company = ${process}.company and m.active and m.role in (${MAY_SAY})
	     and ((m.principal = ${process}.sent_everything_by and ${sinceJoined(`${process}.sent_everything_at`)})
	       or exists (select 1 from case_records c where c.company = m.company and c.matter = 'week:' || ${process}.week and c.what = 'sent_everything' and c.by = m.principal and ${sinceJoined("c.occurred_at")}))))`;
// Whether the worker's run for the first check ended without making it, as the week's case file keeps it.
const firstNotMade = (process: string) => `exists (select 1 from case_records f where f.company = ${process}.company and f.matter = 'week:' || ${process}.week and f.id = 'week-checked:' || ${process}.id || '.check-1' and f.body ->> 'made' = 'false')`;
// And why it ended, as the week's case file keeps it.
const endedWhy = (process: string) => `(select e.body ->> 'question' from case_records e where e.company = ${process}.company and e.matter = 'week:' || ${process}.week and e.id = 'process-ended:' || ${process}.id)`;
const PROCESS_COLUMNS = `week, ${millis("export_in_at")} as export_in_ms, ${millis(`case when ${stillSaid("processes")} then processes.sent_everything_at end`)} as sent_everything_ms,
	   case when ${stillSaid("processes")} then processes.sent_everything_by end as sent_everything_by, ${endedWhy("processes")} as ended_why, run, id, state, ${millis("state_at")} as state_ms, ${millis("answers_awaited_at")} as answers_awaited_ms, exists (select 1 from outbox o where o.company = processes.company and o.id = 'answers-done:' || processes.id) as answers_in, ${firstNotMade("processes")} as not_made`;
// seq is read as text, so a bigint is never rounded; the case file is ordered by the column itself,
// case_records.seq, because "order by seq" would sort the text ("10" before "9").
const CASE_COLUMNS = `seq::text, id, what, type, origin, body, ${millis("occurred_at")} as occurred_ms, ${millis("recorded_at")} as recorded_ms, by, supersedes, relied_on, evidence`;
const AT = "to_timestamp($ms::double precision / 1000)";

const timeOf = (value: unknown) => (value === null || value === undefined ? null : Number(value));
const atParam = (index: number) => AT.replace("$ms", `$${index}`);

const whyIn = (row: Row): { why?: string } => {
	const why = whyOf(row.ended_why);
	return why === undefined ? {} : { why };
};
const notMadeIn = (row: Row): { made?: false } => (row.not_made === true ? { made: false } : {});

function processOf(row: Row): ProcessRecord {
	return {
		week: row.week as string,
		exportInAt: timeOf(row.export_in_ms),
		sentEverythingAt: timeOf(row.sent_everything_ms),
		sentEverythingBy: (row.sent_everything_by as string | null) ?? null,
		run: Number(row.run),
		id: (row.id as string | null) ?? null,
		state: row.state as ProcessState,
		stateAt: Number(row.state_ms),
		answersAwaitedAt: timeOf(row.answers_awaited_ms),
		answersIn: row.answers_in === true,
		...notMadeIn(row),
		...whyIn(row),
	};
}

function caseRecordOf(row: Row): CaseRecord {
	return {
		seq: Number(row.seq),
		id: row.id as string,
		what: row.what as CaseWhat,
		type: row.type as CaseRecord["type"],
		origin: row.origin as CaseRecord["origin"],
		body: (row.body as Record<string, unknown>) ?? {},
		occurredAt: Number(row.occurred_ms),
		recordedAt: Number(row.recorded_ms),
		by: row.by as string,
		supersedes: (row.supersedes as string | null) ?? null,
		reliedOn: (row.relied_on as unknown[]) ?? [],
		evidence: (row.evidence as unknown[]) ?? [],
	};
}

// A case record, with its matter opened first if it isn't yet. Added once, by its ID within the matter.
async function addCaseRecord(query: Query, company: string, week: string, record: CaseRecordDraft): Promise<void> {
	await query("insert into matters (company, id, week) values ($1, $2, $3) on conflict (company, id) do nothing", [company, matterIdOf(week), week]);
	await query(
		`insert into case_records (company, matter, id, what, body, occurred_at, by, supersedes, relied_on, evidence)
		 values ($1, $2, $3, $4, $5::jsonb, ${atParam(6)}, $7, $8, $9::jsonb, $10::jsonb)
		 on conflict (company, matter, id) do nothing`,
		[
			company,
			matterIdOf(week),
			record.id,
			record.what,
			JSON.stringify(record.body ?? {}),
			record.occurredAt,
			record.by,
			record.supersedes ?? null,
			JSON.stringify(record.reliedOn ?? []),
			JSON.stringify(record.evidence ?? []),
		],
	);
}

// How many open questions of the builder's the week has with no answer yet (spec.md, section 12.1).
async function unanswered(query: Query, company: string, week: string): Promise<number> {
	const [left] = await query(
		`select count(*)::int as left from questions q
		 where q.company = $1 and q.week = $2 and q.status = 'open' and q.about ->> 'kind' <> 'week'
		   and not exists (select 1 from case_records r where r.company = q.company and r.matter = $3 and r.what = 'answer' and r.body ->> 'question' = q.id)`,
		[company, week, matterIdOf(week)],
	);
	return Number(left?.left ?? 0);
}

async function addOutboxEvent(query: Query, company: string, event: OutboxEvent): Promise<void> {
	await query(
		"insert into outbox (company, id, kind, week, payload) values ($1, $2, $3, $4, $5::jsonb) on conflict (company, id) do nothing",
		[company, event.id, event.kind, event.week, JSON.stringify(event.payload)],
	);
}

export type ReviewStatus = "waiting" | "approved" | "rejected" | "expired";

// How a week's check is getting on, for whoever started it or asks (spec.md, section 16): the first check,
// whose result a chat waits for, and how far the week came since.
export interface JobRecord {
	week: string;
	state: ProcessState;
	stateAt: number;
	// When its start was recorded.
	startedAt: number;
	// How the worker's run for the first check ended: "done", or what kept it from finishing.
	outcome?: string;
	outcomeAt?: number;
	// Only when that run ended without making the check.
	made?: false;
	openQuestions: number;
	answersAwaitedAt: number | null;
	answersIn: boolean;
	review?: ReviewStatus;
	// Why it ended, where there are words for it.
	why?: string;
}

// One of a company's weeks, as a list shows it.
export interface ListedWeek {
	week: string;
	state: ProcessState;
	exportIn: boolean;
	sentEverything: boolean;
	// Its latest approval, as it stands now: on step 18's release, only this tells how its review went.
	review?: ReviewStatus;
	// Why its check ended, where there are words for it.
	why?: string;
	// Whether its process waits for the builder's answers now.
	waits: boolean;
	// Only when the worker's run for the first check ended without making the check.
	made?: false;
	openQuestions: number;
}

// How the case file's record of an "I've sent everything" is named, before its operation's ID.
const SENT_EVERYTHING = "sent-everything:";

// The week's latest approval as it stands at a time, for a query whose process is p.
const reviewAt = (now: number) => `(select case when a.status = 'waiting' and a.expires_at <= ${atParam(now)} then 'expired' else a.status end
					    from approvals a where a.company = p.company and a.week = p.week order by a.requested_at desc, a.id desc limit 1) as review`;

export function processRecords(env: RecordsEnv, company: string) {
	const transaction = <T>(work: (query: Query) => Promise<T>): Promise<T> => inCompany(env, company, work);
	// The week's record, made the first time anything happens to the week.
	const ensure = (query: Query, week: string) =>
		query("insert into processes (company, week) values ($1, $2) on conflict (company, week) do nothing", [company, week]);
	const read = async (query: Query, week: string) => {
		const [row] = await query(`select ${PROCESS_COLUMNS} from processes where company = $1 and week = $2`, [company, week]);
		return row ? processOf(row) : undefined;
	};

	return {
		company,

		// The company's weeks, newest first, with how many questions still wait for the builder.
		weeks(most: number): Promise<ListedWeek[]> {
			return transaction(async (query) => {
				const rows = await query(
					`select p.week, p.state, p.export_in_at is not null as export_in, p.sent_everything_at is not null and ${stillSaid("p")} as sent_everything,
					   ${millis("p.answers_awaited_at")} as answers_awaited_ms, exists (select 1 from outbox o where o.company = p.company and o.id = 'answers-done:' || p.id) as answers_in,
					   ${firstNotMade("p")} as not_made, ${endedWhy("p")} as ended_why, ${reviewAt(3)}
					 from processes p where p.company = $1 order by p.week desc limit $2`,
					[company, most, Date.now()],
				);
				const weeks: ListedWeek[] = [];
				for (const row of rows) {
					const week = String(row.week);
					const state = row.state as ProcessState;
					const waits = answersAwaitedUntil({ state, answersAwaitedAt: timeOf(row.answers_awaited_ms), answersIn: row.answers_in === true }, Date.now()) !== undefined;
					weeks.push({ week, state, exportIn: row.export_in === true, sentEverything: row.sent_everything === true, ...(row.review == null ? {} : { review: row.review as ReviewStatus }), ...whyIn(row), waits, ...notMadeIn(row), openQuestions: await unanswered(query, company, week) });
				}
				return weeks;
			});
		},

		process(week: string): Promise<ProcessRecord | undefined> {
			return transaction((query) => read(query, week));
		},

		// How one process's check is getting on, or the one of a week, or undefined when this company has no
		// such process, or the week's hasn't started.
		job(of: { process: string } | { week: string }): Promise<(JobRecord & { process: string }) | undefined> {
			return transaction(async (query) => {
				const [row] = await query(
					`select p.id, p.week, p.state, ${millis("p.state_at")} as state_ms, ${millis("p.answers_awaited_at")} as answers_awaited_ms,
					   exists (select 1 from outbox o where o.company = p.company and o.id = 'answers-done:' || p.id) as answers_in,
					   ${millis("s.created_at")} as started_ms, c.body ->> 'outcome' as outcome, c.body ->> 'made' as made, ${millis("c.recorded_at")} as outcome_ms,
					   ${endedWhy("p")} as ended_why, ${reviewAt(3)}
					 from processes p
					 join outbox s on s.company = p.company and s.id = 'process:' || p.id
					 left join case_records c on c.company = p.company and c.matter = 'week:' || p.week and c.id = 'week-checked:' || p.id || '.check-1'
					 where p.company = $1 and ${"week" in of ? "p.week" : "p.id"} = $2`,
					[company, "week" in of ? of.week : of.process, Date.now()],
				);
				if (row === undefined) return undefined;
				const week = String(row.week);
				return {
					process: String(row.id),
					week,
					state: row.state as ProcessState,
					stateAt: Number(row.state_ms),
					startedAt: Number(row.started_ms),
					...(row.outcome == null ? {} : { outcome: String(row.outcome), outcomeAt: Number(row.outcome_ms) }),
					...(row.made === "false" ? { made: false as const } : {}),
					openQuestions: await unanswered(query, company, week),
					answersAwaitedAt: timeOf(row.answers_awaited_ms),
					answersIn: row.answers_in === true,
					...(row.review == null ? {} : { review: row.review as ReviewStatus }),
					...whyIn(row),
				};
			});
		},

		// The week's export is in (spec.md, section 11.2): the record says so, with its outbox event and
		// its case record, all together. Safe to repeat: the first time is the one kept.
		//
		// Either the import said so, under its operation ID, or Ledger Desk found the export through the
		// door later, when its record didn't say so (a crash between the two, or a week imported before
		// step 19): then the case record says it was found, by Ledger Desk, when it was found, and names
		// the import by its fingerprint, because the import's own time and decision are the door's.
		exportIn(
			week: string,
			done: { at: number; body: Record<string, unknown> } & ({ by: string; operationId: string } | { foundByDoor: { importFingerprint: string } }),
		): Promise<void> {
			const by = "foundByDoor" in done ? LEDGER_DESK : done.by;
			return transaction(async (query) => {
				await ensure(query, week);
				const marked = await query(
					`update processes set export_in_at = ${atParam(3)} where company = $1 and week = $2 and export_in_at is null returning week`,
					[company, week, done.at],
				);
				// Found only if nothing recorded the export first: the import's own record can commit
				// between the look that found none and this one, which the row's lock settles.
				if ("foundByDoor" in done && marked.length === 0) return;
				await addOutboxEvent(query, company, { id: `export:${week}`, kind: "export-imported", week, payload: { by } });
				await addCaseRecord(query, company, week, {
					id: "foundByDoor" in done ? "export-found:door" : `export-imported:${done.operationId}`,
					what: "export_imported",
					body: "foundByDoor" in done ? { ...done.body, found: "through the door, after the import" } : done.body,
					occurredAt: done.at,
					by,
					evidence:
						"foundByDoor" in done
							? [{ doorOperation: "show_week", week, importFingerprint: done.foundByDoor.importFingerprint }]
							: [{ doorOperation: "import_week", operationId: done.operationId }],
				});
			});
		},

		// The builder said they've sent everything (spec.md, section 11.2). The first time is the one
		// that counts for the start; each time is in the case file, as the builder reported it.
		sentEverything(week: string, said: { at: number; by: string; operationId: string }): Promise<void> {
			return transaction(async (query) => {
				await ensure(query, week);
				await query(
					`update processes set sent_everything_at = ${atParam(3)}, sent_everything_by = $4
					 where company = $1 and week = $2 and sent_everything_at is null`,
					[company, week, said.at, said.by],
				);
				await addOutboxEvent(query, company, { id: `sent-everything:${week}`, kind: "sent-everything", week, payload: { by: said.by } });
				await addCaseRecord(query, company, week, { id: `${SENT_EVERYTHING}${said.operationId}`, what: "sent_everything", occurredAt: said.at, by: said.by });
			});
		},

		// The start, claimed once (spec.md, section 11.2; book lesson 34.5): a week with no process yet
		// gets its run and its ID, and the outbox event that starts its Workflow, together. Whether
		// this call claimed it.
		//
		// From step 23 the event also names whose word the check starts on, and the request that gave it: the
		// last "I've sent everything" of someone who may still say it or, should they leave in this very moment,
		// the last of all, so the process finds them gone. Nobody is named for a check that starts by itself, at
		// the fallback time.
		claimStart(week: string, process: { id: string; run: number; at: number; onTheirWord: boolean }): Promise<boolean> {
			return transaction(async (query) => {
				const claimed = await query(
					`update processes set run = $3, id = $4, state = 'starting', state_at = ${atParam(5)}
					 where company = $1 and week = $2 and run = 0 and state = 'waiting' returning id`,
					[company, week, process.run, process.id, process.at],
				);
				if (claimed.length === 0) return false;
				const [said] = process.onTheirWord
					? await query(
							`select c.id, c.by from case_records c left join ${SAYER} on m.company = c.company and m.principal = c.by
							 where c.company = $1 and c.matter = $2 and c.what = 'sent_everything'
							 order by coalesce(m.active and m.role = any($3::text[]) and ${sinceJoined("c.occurred_at")}, false) desc, c.seq desc limit 1`,
							[company, matterIdOf(week), ROLE_TABLE.sent_everything],
						)
					: [];
				const request = String(said?.id ?? "").slice(SENT_EVERYTHING.length);
				await addOutboxEvent(query, company, {
					id: `process:${process.id}`,
					kind: "process-recorded",
					week,
					payload: { process: process.id, run: process.run, ...(said === undefined ? {} : { startedBy: String(said.by) }), ...(isStartId(request) ? { request } : {}) },
				});
				return true;
			});
		},

		// The Workflow exists, so its start is recorded. Only a record that is still starting changes.
		markStarted(week: string, id: string, at: number): Promise<void> {
			return transaction(async (query) => {
				const started = await query(
					`update processes set state = 'started', state_at = ${atParam(4)} where company = $1 and week = $2 and id = $3 and state = 'starting' returning id`,
					[company, week, id, at],
				);
				if (started.length > 0) {
					await addCaseRecord(query, company, week, { id: `process-started:${id}`, what: "process_started", body: { process: id }, occurredAt: at, by: LEDGER_DESK });
				}
			});
		},

		// How the process ended (spec.md, section 11.1), recorded once: a process that already ended
		// keeps how it ended. Gives the state it has now.
		endProcess(week: string, id: string, state: ProcessState, at: number, body: Record<string, unknown>): Promise<ProcessState | undefined> {
			return transaction(async (query) => {
				const ended = await query(
					`update processes set state = $4, state_at = ${atParam(5)}
					 where company = $1 and week = $2 and id = $3 and state in ('starting', 'started') returning state`,
					[company, week, id, state, at],
				);
				if (ended.length > 0) {
					await addCaseRecord(query, company, week, { id: `process-ended:${id}`, what: "process_ended", body: { process: id, state, ...body }, occurredAt: at, by: LEDGER_DESK });
					await addOutboxEvent(query, company, noticeEvent(id, week, state === "sent-back" ? { name: "week.sent_back", at } : { name: "week.stopped", at, state }));
				}
				return (await read(query, week))?.state;
			});
		},

		// The week's events not yet sent, oldest first.
		unsentOutbox(week: string): Promise<OutboxEvent[]> {
			return transaction(async (query) =>
				(await query("select id, kind, week, payload from outbox where company = $1 and week = $2 and sent_at is null order by created_at, id", [company, week])).map(
					(row) => ({ id: row.id as string, kind: row.kind as OutboxKind, week: row.week as string, payload: (row.payload as Record<string, unknown>) ?? {} }),
				),
			);
		},

		addOutboxEvent(event: OutboxEvent): Promise<void> {
			return transaction((query) => addOutboxEvent(query, company, event));
		},

		markSent(id: string, at: number): Promise<void> {
			return transaction(async (query) => {
				await query(`update outbox set sent_at = ${atParam(3)} where company = $1 and id = $2 and sent_at is null`, [company, id, at]);
			});
		},

		// An event is recorded as seen by its ID before it is acted on (spec.md, sections 11.5 and
		// 11.6; book lesson 34.3): the first delivery records it, and every delivery learns whether it
		// was already dealt with.
		seeEvent(source: EventSource, eventId: string, week: string | null): Promise<EventState> {
			return transaction(async (query) => {
				await query("insert into events_seen (company, source, event_id, week) values ($1, $2, $3, $4) on conflict (company, source, event_id) do nothing", [
					company,
					source,
					eventId,
					week,
				]);
				const [row] = await query("select state from events_seen where company = $1 and source = $2 and event_id = $3", [company, source, eventId]);
				return row?.state as EventState;
			});
		},

		eventState(source: EventSource, eventId: string): Promise<EventState | undefined> {
			return transaction(async (query) => {
				const [row] = await query("select state from events_seen where company = $1 and source = $2 and event_id = $3", [company, source, eventId]);
				return row?.state as EventState | undefined;
			});
		},

		// How an event was dealt with, recorded once.
		eventDone(source: EventSource, eventId: string, state: "done" | "refused", detail: string | null, at: number): Promise<void> {
			return transaction(async (query) => {
				await query(
					`update events_seen set state = $4, detail = $5, done_at = ${atParam(6)}
					 where company = $1 and source = $2 and event_id = $3 and state = 'received'`,
					[company, source, eventId, state, detail, at],
				);
			});
		},

		addCaseRecord(week: string, record: CaseRecordDraft): Promise<void> {
			return transaction((query) => addCaseRecord(query, company, week, record));
		},

		// The week's case file, in the order it was recorded.
		caseFile(week: string): Promise<CaseRecord[]> {
			return transaction(async (query) =>
				(await query(`select ${CASE_COLUMNS} from case_records where company = $1 and matter = $2 order by case_records.seq`, [company, matterIdOf(week)])).map(caseRecordOf),
			);
		},

		// The process begins to wait for the builder's answers, after its first check (spec.md, section
		// 11.3): recorded once, under the same lock as each answer, so an answer is either before it,
		// and counted here, or after it, and sees the process waiting. Gives how many of the builder's
		// open questions still have no answer: none, and the process doesn't wait, so no wait is recorded.
		awaitAnswers(week: string, id: string, at: number): Promise<number> {
			return transaction(async (query) => {
				const [row] = await query(`select ${PROCESS_COLUMNS} from processes where company = $1 and week = $2 for update`, [company, week]);
				const process = row ? processOf(row) : undefined;
				if (process?.id !== id || (process.state !== "starting" && process.state !== "started")) {
					throw new Error(`The week ${week} has no process ${id} under way.`);
				}
				const missing = await unanswered(query, company, week);
				if (missing > 0) {
					const begun = await query(
						`update processes set answers_awaited_at = ${atParam(4)} where company = $1 and week = $2 and id = $3 and answers_awaited_at is null returning id`,
						[company, week, id, at],
					);
					if (begun.length > 0) await addOutboxEvent(query, company, noticeEvent(id, week, { name: "week.answers_needed", at, questions: missing, until: at + ANSWERS_WAIT_MS }));
				}
				return missing;
			});
		},

		// The builder's answer to one of the week's open questions (spec.md, section 12.1), in the case
		// file as the builder reported it. No answer fills a field in this step. When it leaves no open
		// question of the builder's without an answer, and the week's process has begun to wait for the
		// builder's answers and hasn't ended, the outbox gets the event that wakes the process, in the
		// same transaction. Answers to one week are taken one at a time, so the last one always sees
		// every other. An answer before the process waits wakes nothing: the process counts it when it
		// begins to wait. One after the two-day wait is over writes the event too, which then wakes
		// nothing (spec.md, section 12.1).
		//
		// `unlessAnswered` keeps an old page's answer from going on top of a newer one. It is checked
		// under the same lock, so of two answers at the same moment one is kept and the other refused.
		recordAnswer(week: string, answer: { question: string; words: string | null; at: number; by: string; key: string; unlessAnswered: boolean }): Promise<AnswerRecorded> {
			return transaction(async (query) => {
				const [member] = await query("select role from members where company = $1 and principal = $2 and active", [company, answer.by]);
				if (member?.role !== "builder") return { status: "refused", reason: "Only the company's builder answers its questions." };
				const theQuestion = () => query("select status, about ->> 'kind' as kind from questions where company = $1 and week = $2 and id = $3", [company, week, answer.question]);
				const [asked] = await theQuestion();
				if (asked === undefined || asked.kind === "week") return { status: "refused", reason: "This isn't one of this week's questions for the builder." };
				// Only now the week's own row, so a refused answer for a mistyped week makes no week. The
				// question's status is read again under the row's lock.
				await ensure(query, week);
				const [row] = await query(`select ${PROCESS_COLUMNS} from processes where company = $1 and week = $2 for update`, [company, week]);
				const [question = asked] = await theQuestion();
				if (question.status !== "open") return { status: "refused", reason: "This question is already settled." };
				const id = `answer:${answer.key}`;
				if (answer.unlessAnswered) {
					const given = await query(
						"select id, body ->> 'words' as words from case_records where company = $1 and matter = $2 and what = 'answer' and body ->> 'question' = $3 order by seq",
						[company, matterIdOf(week), answer.question],
					);
					const last = given.at(-1);
					if (last !== undefined && !given.some((one) => one.id === id)) {
						return { status: "refused", answered: true, reason: `This question already has an answer: “${last.words == null ? "I'm not sure" : String(last.words)}”.` };
					}
				}
				await addCaseRecord(query, company, week, {
					id,
					what: "answer",
					body: answer.words === null ? { question: answer.question, notSure: true } : { question: answer.question, words: answer.words },
					occurredAt: answer.at,
					by: answer.by,
				});
				const open = await unanswered(query, company, week);
				const process = row ? processOf(row) : undefined;
				const waiting = process?.id != null && (process.state === "starting" || process.state === "started") && process.answersAwaitedAt !== null;
				if (open === 0 && waiting) {
					await addOutboxEvent(query, company, { id: `answers-done:${process.id}`, kind: "answers-done", week, payload: { process: process.id } });
				}
				return { status: "recorded", open, wakes: open === 0 && waiting };
			});
		},

		// Our reviewer's review of one field (spec.md, section 12.2): an acceptance of its value, or a
		// correction with its basis, in the case file as our reviewer confirmed it. Each supersedes the
		// last review of the same field. Nothing is applied in this step: a review fills or changes a
		// field only as an admitted rule says, and none does.
		recordReview(week: string, review: { line: string; field: string; at: number; by: string; key: string } & ReviewInput): Promise<ReviewRecorded> {
			return transaction(async (query) => {
				const [member] = await query("select role from members where company = $1 and principal = $2 and active", [company, review.by]);
				if (member?.role !== "reviewer") return { status: "refused", reason: "Only the company's reviewer reviews its fields." };
				const matter = matterIdOf(week);
				let body: Record<string, unknown>;
				if (review.action === "accept") body = { line: review.line, field: review.field, filled: review.filled };
				else {
					let basis: KeptBasis;
					if (review.basis.kind === "message") {
						const [sent] = await query("select body ->> 'text' as text from case_records where company = $1 and matter = $2 and id = $3 and what = 'message'", [
							company,
							matter,
							review.basis.ref,
						]);
						if (sent === undefined) return { status: "refused", reason: `${review.basis.ref} isn't a message about this week.` };
						const start = String(sent.text).indexOf(review.basis.quote);
						if (start < 0) return { status: "refused", reason: "The quote isn't in that message." };
						basis = { kind: "message", ref: review.basis.ref, start, length: review.basis.quote.length };
					} else basis = review.basis;
					body = { line: review.line, field: review.field, value: review.value, basis };
				}
				const id = `review:${review.key}`;
				const [last] = await query(
					`select id from case_records where company = $1 and matter = $2 and what in ('field_accepted', 'correction')
					   and body ->> 'line' = $3 and body ->> 'field' = $4 and id <> $5 order by seq desc limit 1`,
					[company, matter, review.line, review.field, id],
				);
				await addCaseRecord(query, company, week, {
					id,
					what: review.action === "accept" ? "field_accepted" : "correction",
					body,
					occurredAt: review.at,
					by: review.by,
					...(last === undefined ? {} : { supersedes: String(last.id) }),
				});
				// The record as kept: a replay of an earlier review gets the answer its first call got.
				const [kept] = await query("select supersedes from case_records where company = $1 and matter = $2 and id = $3", [company, matter, id]);
				return { status: "recorded", record: id, supersedes: kept?.supersedes == null ? null : String(kept.supersedes) };
			});
		},

		// Who a principal is in the company: their role, if they are an active member.
		activeRole(principal: string): Promise<string | undefined> {
			return transaction(async (query) => {
				const [row] = await query("select role from members where company = $1 and principal = $2 and active", [company, principal]);
				return row?.role as string | undefined;
			});
		},

		// What decides a start, from the company's settings: its release now, with the release's tools,
		// and the builder's own time as minutes east of UTC, if it is on record.
		startSettings(): Promise<{ release: string; tools: string[]; utcOffsetMinutes: number | null } | undefined> {
			return transaction(async (query) => {
				const [row] = await query(
					`select s.release, r.tools, s.utc_offset_minutes from company_settings s join releases r on r.id = s.release where s.company = $1`,
					[company],
				);
				if (!row) return undefined;
				return { release: row.release as string, tools: row.tools as string[], utcOffsetMinutes: timeOf(row.utc_offset_minutes) };
			});
		},
	};
}

export type ProcessRecords = ReturnType<typeof processRecords>;
