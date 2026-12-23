// Ledger Desk's own records, outside the door (spec.md, section 6; my choice of 22 December 2026):
// the readings, the questions and our reviewer's approvals, and the worker's record (its
// assignments, steps and outcomes) and releases. They stay in my Neon whatever adapter keeps the
// builder's records. The builder's records are never read or written here: only the door does that.
//
// Every call opens one connection, sets the company for its one transaction, so forced row-level
// security admits only that company's rows, and ends the connection, even after an error. The app
// role may only read and add the worker's record and the readings; it may change an approval's
// decision, and a question's status and what answered it, and nothing else.
import { Client } from "@neondatabase/serverless";
import type { RuleRef } from "../rules/engine";
import type { PlannedQuestion, QuestionAbout } from "../week/check";
import type { Reading } from "../week/reading";

export interface RecordsEnv {
	readonly DATABASE_URL: string;
}

type Row = Record<string, unknown>;
type Query = (sql: string, params?: unknown[]) => Promise<Row[]>;

export interface OpenQuestion {
	id: string;
	about: QuestionAbout;
	reason: string;
}

export interface KeptReading {
	week: string;
	paper: string;
	reading: Reading;
}

export type ApprovalStatus = "waiting" | "approved" | "rejected" | "expired";

export interface ApprovalRecord {
	id: string;
	week: string;
	reviewer: string;
	status: ApprovalStatus;
	reason: string | null;
	decidedBy: string | null;
	fingerprint: string;
	// When it expires, in milliseconds, by the Worker's clock.
	expiresAt: number;
	release: string | null;
}

export interface Release {
	id: string;
	model: string;
	prompt: string;
	promptSha256: string;
	tools: string[];
}

export type Claim = "claimed" | "used" | "expired" | "refused";

const APPROVAL_COLUMNS =
	"id, week, reviewer, status, reason, decided_by, fingerprint, round(extract(epoch from expires_at) * 1000)::bigint::text as expires_ms, release";

function approvalOf(row: Row): ApprovalRecord {
	return {
		id: row.id as string,
		week: row.week as string,
		reviewer: row.reviewer as string,
		status: row.status as ApprovalStatus,
		reason: (row.reason as string | null) ?? null,
		decidedBy: (row.decided_by as string | null) ?? null,
		fingerprint: row.fingerprint as string,
		expiresAt: Number(row.expires_ms),
		release: (row.release as string | null) ?? null,
	};
}

export function ledgerRecords(env: RecordsEnv, company: string) {
	async function inCompany<T>(work: (query: Query) => Promise<T>): Promise<T> {
		const client = new Client(env.DATABASE_URL);
		await client.connect();
		try {
			await client.query("begin");
			try {
				await client.query("select set_config('app.company_id', $1, true)", [company]);
				const result = await work(async (sql, params = []) => (await client.query(sql, params)).rows as Row[]);
				await client.query("commit");
				return result;
			} catch (error) {
				await client.query("rollback").catch(() => undefined);
				throw error;
			}
		} finally {
			await client.end().catch(() => undefined);
		}
	}

	const insertQuestions = async (query: Query, week: string, questions: readonly PlannedQuestion[]) => {
		for (const question of questions) {
			await query(
				`insert into questions (company, week, id, about, reason, rule) values ($1, $2, $3, $4::jsonb, $5, $6::jsonb)
				 on conflict (company, week, id) do nothing`,
				[company, week, question.id, JSON.stringify(question.about), question.reason, question.rule ? JSON.stringify(question.rule) : null],
			);
		}
	};

	return {
		company,

		// The week's open questions, each with its reason, in the order they were asked.
		openQuestions(week: string): Promise<OpenQuestion[]> {
			return inCompany(async (query) =>
				(await query("select id, about, reason from questions where company = $1 and week = $2 and status = 'open' order by asked_at, id", [company, week])).map(
					(row) => ({ id: row.id as string, about: row.about as QuestionAbout, reason: row.reason as string }),
				),
			);
		},

		// Asks each question once: one already asked, by its ID, is left as it is.
		askQuestions(week: string, questions: readonly PlannedQuestion[]): Promise<void> {
			if (questions.length === 0) return Promise.resolve();
			return inCompany((query) => insertQuestions(query, week, questions));
		},

		// Closes each open question an admitted rule now answers, with that rule and when (spec.md,
		// section 4; my decision of 23 December 2026). Only an open question changes: one already
		// answered keeps what answered it. Says how many of these questions a rule has answered, in
		// this call or an earlier one, so a rerun after a crash says the same as the first try.
		answerWithRules(week: string, answers: readonly { id: string; rule: RuleRef }[]): Promise<number> {
			if (answers.length === 0) return Promise.resolve(0);
			const rows = answers.map((answer) => ({
				id: answer.id,
				answered_by: { kind: "rule", doc: answer.rule.doc, version: answer.rule.version, row: answer.rule.row },
			}));
			return inCompany(async (query) => {
				await query(
					`update questions q set status = 'answered', answered_by = a.answered_by, answered_at = clock_timestamp()
					 from jsonb_to_recordset($3::jsonb) as a(id text, answered_by jsonb)
					 where q.company = $1 and q.week = $2 and q.id = a.id and q.status = 'open'`,
					[company, week, JSON.stringify(rows)],
				);
				const [counted] = await query(
					`select count(*)::int as answered from questions
					 where company = $1 and week = $2 and id = any($3::text[]) and status = 'answered' and answered_by ->> 'kind' = 'rule'`,
					[company, week, answers.map((answer) => answer.id)],
				);
				return Number(counted?.answered ?? 0);
			});
		},

		// The week's readings, by paper.
		weekReadings(week: string): Promise<KeptReading[]> {
			return inCompany(async (query) =>
				(await query("select week, paper, reading from readings where company = $1 and week = $2 order by paper", [company, week])).map((row) => ({
					week: row.week as string,
					paper: row.paper as string,
					reading: row.reading as Reading,
				})),
			);
		},

		// Every reading of the company, in every week, oldest first: the earlier receipts a new one may
		// repeat. Another company's are never here.
		companyReadings(): Promise<KeptReading[]> {
			return inCompany(async (query) =>
				(await query("select week, paper, reading from readings where company = $1 order by read_at, week, paper", [company])).map((row) => ({
					week: row.week as string,
					paper: row.paper as string,
					reading: row.reading as Reading,
				})),
			);
		},

		// A paper's reading and the questions it raises, together: a reading is never kept without
		// its questions, and a paper read once is never read again.
		recordReading(
			week: string,
			paper: { paper: string; sha256: string; mediaType: string },
			reading: Reading,
			questions: readonly PlannedQuestion[],
		): Promise<void> {
			return inCompany(async (query) => {
				const added = await query(
					`insert into readings (company, week, paper, sha256, media_type, reading) values ($1, $2, $3, $4, $5, $6::jsonb)
					 on conflict (company, week, paper) do nothing returning paper`,
					[company, week, paper.paper, paper.sha256, paper.mediaType, JSON.stringify(reading)],
				);
				// A paper already has its reading: its questions came with that one, never with another.
				if (added.length === 0) return;
				await insertQuestions(query, week, questions);
			});
		},

		// The company's currency, from its settings: a bank export's lines are in it.
		currency(): Promise<string | undefined> {
			return inCompany(async (query) => {
				const [row] = await query("select currency from company_settings where company = $1", [company]);
				return row?.currency as string | undefined;
			});
		},

		// The company's reviewer, from its members: an active member with the role, never the caller's say.
		activeReviewer(): Promise<string | undefined> {
			return inCompany(async (query) => {
				const [row] = await query("select principal from members where company = $1 and role = 'reviewer' and active order by principal limit 1", [company]);
				return row?.principal as string | undefined;
			});
		},

		// Records an approval that waits for our reviewer. The same ID again records nothing more.
		recordApproval(approval: { id: string; week: string; reviewer: string; fingerprint: string; expiresAt: number; release: string | null }): Promise<void> {
			return inCompany(async (query) => {
				await query(
					`insert into approvals (company, id, week, reviewer, status, fingerprint, expires_at, release)
					 values ($1, $2, $3, $4, 'waiting', $5, to_timestamp($6::double precision / 1000), $7)
					 on conflict (company, id) do nothing`,
					[company, approval.id, approval.week, approval.reviewer, approval.fingerprint, approval.expiresAt, approval.release],
				);
			});
		},

		approval(id: string): Promise<ApprovalRecord | undefined> {
			return inCompany(async (query) => {
				const [row] = await query(`select ${APPROVAL_COLUMNS} from approvals where company = $1 and id = $2`, [company, id]);
				return row ? approvalOf(row) : undefined;
			});
		},

		weekApprovals(week: string): Promise<ApprovalRecord[]> {
			return inCompany(async (query) =>
				(await query(`select ${APPROVAL_COLUMNS} from approvals where company = $1 and week = $2 order by requested_at, id`, [company, week])).map(approvalOf),
			);
		},

		// Our reviewer's click, claimed once in the database before the worker is woken (spec.md,
		// section 5). It counts only for the approval the link names, of the week and reviewer it names,
		// while that reviewer is still an active reviewer of the company, before it expires by the
		// Worker's clock. A second click, even at the same moment, finds it used.
		claimApproval(link: { id: string; week: string; reviewer: string; expires: number }, decision: "approve" | "reject", reason: string | null, now: number): Promise<Claim> {
			return inCompany(async (query) => {
				const claimed = await query(
					`update approvals a set status = $5, reason = $6, decided_by = a.reviewer, decided_at = to_timestamp($7::double precision / 1000)
					 where a.company = $1 and a.id = $2 and a.week = $3 and a.reviewer = $4 and a.status = 'waiting'
					 and a.expires_at > to_timestamp($7::double precision / 1000)
					 and round(extract(epoch from a.expires_at) * 1000)::bigint = $8::bigint
					 and exists (select 1 from members m where m.company = a.company and m.principal = a.reviewer and m.role = 'reviewer' and m.active)
					 returning a.id`,
					[company, link.id, link.week, link.reviewer, decision === "approve" ? "approved" : "rejected", reason, now, link.expires],
				);
				if (claimed.length > 0) return "claimed";
				const [row] = await query(
					`select status, week, reviewer, expires_at <= to_timestamp($3::double precision / 1000) as past from approvals where company = $1 and id = $2`,
					[company, link.id, now],
				);
				if (!row || row.week !== link.week || row.reviewer !== link.reviewer) return "refused";
				if (row.status === "approved" || row.status === "rejected") return "used";
				if (row.status === "expired" || row.past === true) return "expired";
				// Waiting and in time: the reviewer is no longer an active reviewer of the company.
				return "refused";
			});
		},

		// No answer in 24 hours, by the Worker's clock: the approval is recorded as expired, and the week
		// gets an open question for a person. An approval our reviewer already answered stays answered.
		expireApproval(id: string, now: number, question: PlannedQuestion): Promise<ApprovalRecord | undefined> {
			return inCompany(async (query) => {
				const expired = await query(
					`update approvals set status = 'expired' where company = $1 and id = $2 and status = 'waiting'
					 and expires_at <= to_timestamp($3::double precision / 1000) returning week`,
					[company, id, now],
				);
				if (expired.length > 0) await insertQuestions(query, expired[0]!.week as string, [question]);
				const [row] = await query(`select ${APPROVAL_COLUMNS} from approvals where company = $1 and id = $2`, [company, id]);
				return row ? approvalOf(row) : undefined;
			});
		},

		// The release a conversation started on, kept to its end (spec.md, section 7). The first call
		// records it, from the company's settings at that moment.
		assign(week: string, conversation: string): Promise<string | undefined> {
			return inCompany(async (query) => {
				await query(
					`insert into assignments (company, week, conversation, release)
					 select company, $2, $3, release from company_settings where company = $1
					 on conflict (company, conversation) do nothing`,
					[company, week, conversation],
				);
				const [row] = await query("select release from assignments where company = $1 and conversation = $2", [company, conversation]);
				return row?.release as string | undefined;
			});
		},

		release(id: string): Promise<Release | undefined> {
			return inCompany(async (query) => {
				const [row] = await query("select id, model, prompt, prompt_sha256, tools from releases where id = $1", [id]);
				return row
					? { id: row.id as string, model: row.model as string, prompt: row.prompt as string, promptSha256: row.prompt_sha256 as string, tools: row.tools as string[] }
					: undefined;
			});
		},

		// One tool call of a run: added once, never changed.
		recordStep(step: { week: string; run: string; callId: string; tool: string; status: "ok" | "error" }): Promise<void> {
			return inCompany(async (query) => {
				await query(
					`insert into worker_steps (company, week, run, call_id, tool, status) values ($1, $2, $3, $4, $5, $6)
					 on conflict (company, week, run, call_id) do nothing`,
					[company, step.week, step.run, step.callId, step.tool, step.status],
				);
			});
		},

		// How a run ended: added once, never changed.
		recordOutcome(outcome: { week: string; run: string; outcome: "done" | "stopped" | "failed"; text: string | null; release: string }): Promise<void> {
			return inCompany(async (query) => {
				await query(
					`insert into worker_outcomes (company, week, run, outcome, text, release) values ($1, $2, $3, $4, $5, $6)
					 on conflict (company, week, run) do nothing`,
					[company, outcome.week, outcome.run, outcome.outcome, outcome.text, outcome.release],
				);
			});
		},
	};
}

export type LedgerRecords = ReturnType<typeof ledgerRecords>;
