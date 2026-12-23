// The tests' own way into the throwaway Postgres (test/setup/postgres.ts). The Worker never uses
// this file.
//
// - asOwner: as ledger_owner, the tests' role, which row-level security doesn't stop. Used to put
//   made-up companies in and to look at what the code wrote.
// - asApp: as ledger_app, the Worker's own role, with one company set for one transaction, exactly
//   as the Worker connects. Used to prove what the Worker's role can and can't do.
//
// The tables the tests read or fill here, which the migrations must make (spec.md, sections 3, 5, 6
// and 7). A table may have more columns than are named here, but each must have a default or allow
// an empty value, because the tests insert only the columns named.
// - company_settings (company text primary key, adapter text, currency text, release text default
//   'week-worker.v1')
// - members (company text, principal text, role text, active boolean, primary key (company, principal))
// - door_decisions (id, company, idem_key, operation, principal, role, outcome, code, reason,
//   rules jsonb, relied_on jsonb, at): outcome is ALLOW, DENY or REQUIRE_APPROVAL. A reconciliation's
//   decision has the operation "reconcile" and the key of the action it reconciles.
// - door_intents (company, idem_key, operation, decision_id, at)
// - door_outcomes (company, idem_key, operation, status, detail, at): status is COMMITTED, FAILED
//   or OUTCOME_UNKNOWN
// - the native-neon adapter's tables for the builder's records, each named builder_<something>
// - approvals (company, id, week, reviewer, status, reason, decided_by, decided_at timestamptz,
//   fingerprint, expires_at timestamptz, release): status is waiting, approved, rejected or expired
// - questions (company, week, about jsonb, status, ...): about is { kind: "field", line, field },
//   { kind: "paper", paper, part }, { kind: "duplicate", paper, earlier: { week, paper } } or
//   { kind: "week", reason }; status is open or answered
// - readings (company, week, paper, ...)
// - the worker's record: releases (id text primary key, model, prompt, prompt_sha256, tools text[],
//   created_at), the same for every company; assignments (company, week, conversation, release,
//   started_at); worker_steps (company, week, run, call_id, tool, status, at); worker_outcomes
//   (company, week, run, outcome, text, release, at)
// Every table that holds a company's rows has a `company` column and forced row-level security on
// the setting app.company_id (test/door/audit.spec.ts checks them all). releases is the only table
// every company shares.
import { env } from "cloudflare:workers";
import { Client } from "@neondatabase/serverless";
import { expect } from "vitest";

type TestEnv = { DATABASE_URL: string; TEST_OWNER_DATABASE_URL: string };
const urls = env as unknown as TestEnv;

async function withClient<T>(url: string, fn: (client: Client) => Promise<T>): Promise<T> {
	const client = new Client(url);
	await client.connect();
	try {
		return await fn(client);
	} finally {
		await client.end();
	}
}

export function asOwner<T>(fn: (client: Client) => Promise<T>): Promise<T> {
	return withClient(urls.TEST_OWNER_DATABASE_URL, fn);
}

// As the Worker's role, in one transaction, with the company set as the Worker sets it. Without a
// company, nothing is set. The transaction is rolled back, so nothing a test tries here stays.
export function asApp<T>(company: string | undefined, fn: (client: Client) => Promise<T>): Promise<T> {
	return withClient(urls.DATABASE_URL, async (client) => {
		await client.query("begin");
		try {
			if (company !== undefined) await client.query("select set_config('app.company_id', $1, true)", [company]);
			return await fn(client);
		} finally {
			await client.query("rollback");
		}
	});
}

// The principals of every made-up test company, by role (spec.md, section 3).
export const PRINCIPALS = {
	builder: "builder:b1",
	worker: "agent:week-worker",
	reviewer: "reviewer:r1",
	founder: "founder:f1",
} as const;

export type Role = keyof typeof PRINCIPALS;

export interface SeedOptions {
	adapter?: "native-neon" | "fake";
	currency?: string;
	// Extra members, or the default ones made inactive.
	members?: { principal: string; role: Role; active?: boolean }[];
}

// A new made-up company, with its settings and its four members, under a name no other test uses.
export async function seedCompany(options: SeedOptions = {}): Promise<string> {
	const company = `co-${crypto.randomUUID().slice(0, 8)}`;
	await seedNamedCompany(company, options);
	return company;
}

export async function seedNamedCompany(company: string, options: SeedOptions = {}): Promise<void> {
	const members = [
		...(Object.entries(PRINCIPALS) as [Role, string][]).map(([role, principal]) => ({ principal, role, active: true })),
		...(options.members ?? []).map((member) => ({ active: true, ...member })),
	];
	await asOwner(async (client) => {
		await client.query("insert into company_settings (company, adapter, currency) values ($1, $2, $3)", [
			company,
			options.adapter ?? "fake",
			options.currency ?? "PKR",
		]);
		for (const member of members) {
			await client.query(
				"insert into members (company, principal, role, active) values ($1, $2, $3, $4) on conflict (company, principal) do update set role = excluded.role, active = excluded.active",
				[company, member.principal, member.role, member.active],
			);
		}
	});
}

export async function setMemberActive(company: string, principal: string, active: boolean): Promise<void> {
	await asOwner((client) => client.query("update members set active = $3 where company = $1 and principal = $2", [company, principal, active]));
}

export interface DecisionRow {
	id: string;
	idem_key: string;
	operation: string;
	principal: string;
	outcome: string;
	code: string | null;
	rules: unknown;
	relied_on: unknown;
}

export async function decisions(company: string, key?: string): Promise<DecisionRow[]> {
	return asOwner(async (client) => {
		const result = await client.query(
			"select id::text, idem_key, operation, principal, outcome, code, rules, relied_on from door_decisions where company = $1 and ($2::text is null or idem_key = $2) order by at, idem_key",
			[company, key ?? null],
		);
		return result.rows as DecisionRow[];
	});
}

export async function intents(company: string, key?: string): Promise<{ operation: string }[]> {
	return asOwner(async (client) => {
		const result = await client.query("select operation from door_intents where company = $1 and ($2::text is null or idem_key = $2) order by at", [
			company,
			key ?? null,
		]);
		return result.rows as { operation: string }[];
	});
}

export async function outcomes(company: string, key: string): Promise<{ status: string }[]> {
	return asOwner(async (client) => {
		const result = await client.query("select status from door_outcomes where company = $1 and idem_key = $2 order by at", [company, key]);
		return result.rows as { status: string }[];
	});
}

export interface ApprovalRow {
	id: string;
	week: string;
	reviewer: string;
	status: string;
	reason: string | null;
	decided_by: string | null;
}

export async function approvals(company: string): Promise<ApprovalRow[]> {
	return asOwner(async (client) => {
		const result = await client.query(
			"select id, week, reviewer, status, reason, decided_by from approvals where company = $1 order by expires_at",
			[company],
		);
		return result.rows as ApprovalRow[];
	});
}

// An approval put in as it would be after our reviewer's click, for the door's own tests, which
// run without the worker. Times are in milliseconds, as the Worker's clock gives them.
export interface SeededApproval {
	id: string;
	week: string;
	reviewer: string;
	status: "waiting" | "approved" | "rejected" | "expired";
	decided_by: string | null;
	decided_at: number | null;
	fingerprint: string;
	expires_at: number;
}

export async function seedApproval(company: string, approval: SeededApproval): Promise<void> {
	await asOwner((client) =>
		client.query(
			`insert into approvals (company, id, week, reviewer, status, decided_by, decided_at, fingerprint, expires_at)
			 values ($1, $2, $3, $4, $5, $6, to_timestamp($7::double precision / 1000), $8, to_timestamp($9::double precision / 1000))`,
			[
				company,
				approval.id,
				approval.week,
				approval.reviewer,
				approval.status,
				approval.decided_by,
				approval.decided_at,
				approval.fingerprint,
				approval.expires_at,
			],
		),
	);
}

export type QuestionAbout =
	| { kind: "field"; line: string; field: string }
	| { kind: "paper"; paper: string; part: string }
	| { kind: "duplicate"; paper: string; earlier: { week: string; paper: string } }
	| { kind: "week"; reason: string };

export interface QuestionRow {
	week: string;
	about: QuestionAbout;
	status: string;
}

// Ledger Desk's own questions for a company (spec.md, section 6), outside the door.
export async function questions(company: string): Promise<QuestionRow[]> {
	return asOwner(async (client) => {
		const result = await client.query("select week, about, status from questions where company = $1 order by week, about::text", [company]);
		return result.rows as QuestionRow[];
	});
}

// The worker's record (spec.md, sections 6 and 7).
export async function assignments(company: string): Promise<{ week: string; conversation: string; release: string }[]> {
	return asOwner(async (client) => {
		const result = await client.query("select week, conversation, release from assignments where company = $1 order by started_at", [company]);
		return result.rows as { week: string; conversation: string; release: string }[];
	});
}

export async function workerSteps(company: string): Promise<{ week: string; run: string; call_id: string; tool: string; status: string }[]> {
	return asOwner(async (client) => {
		const result = await client.query("select week, run, call_id, tool, status from worker_steps where company = $1 order by at, call_id", [company]);
		return result.rows as { week: string; run: string; call_id: string; tool: string; status: string }[];
	});
}

export async function workerOutcomes(company: string): Promise<{ week: string; run: string; outcome: string; text: string | null; release: string }[]> {
	return asOwner(async (client) => {
		const result = await client.query("select week, run, outcome, text, release from worker_outcomes where company = $1 order by at", [company]);
		return result.rows as { week: string; run: string; outcome: string; text: string | null; release: string }[];
	});
}

export async function releaseRow(id: string): Promise<{ id: string; model: string; prompt: string; prompt_sha256: string; tools: string[] } | undefined> {
	return asOwner(async (client) => {
		const result = await client.query("select id, model, prompt, prompt_sha256, tools from releases where id = $1", [id]);
		return result.rows[0] as { id: string; model: string; prompt: string; prompt_sha256: string; tools: string[] } | undefined;
	});
}

// A release, as I would add one by migration: the app may only read releases.
export async function addRelease(release: { id: string; model: string; prompt: string; prompt_sha256: string; tools: string[] }): Promise<void> {
	await asOwner((client) =>
		client.query("insert into releases (id, model, prompt, prompt_sha256, tools) values ($1, $2, $3, $4, $5) on conflict (id) do nothing", [
			release.id,
			release.model,
			release.prompt,
			release.prompt_sha256,
			release.tools,
		]),
	);
}

export async function setRelease(company: string, release: string): Promise<void> {
	await asOwner((client) => client.query("update company_settings set release = $2 where company = $1", [company, release]));
}

// Every table in the public schema.
export async function publicTables(): Promise<string[]> {
	return asOwner(async (client) => {
		const result = await client.query(
			`select c.relname as name from pg_class c join pg_namespace n on n.oid = c.relnamespace
			 where n.nspname = 'public' and c.relkind in ('r', 'p') order by c.relname`,
		);
		return (result.rows as { name: string }[]).map((row) => row.name);
	});
}

// Every table that holds a company's rows: those with a "company" column.
export async function companyTables(): Promise<string[]> {
	return asOwner(async (client) => {
		const result = await client.query(
			`select c.relname as name from pg_class c join pg_namespace n on n.oid = c.relnamespace
			 where n.nspname = 'public' and c.relkind in ('r', 'p')
			 and exists (select 1 from pg_attribute a where a.attrelid = c.oid and a.attname = 'company' and not a.attisdropped)
			 order by c.relname`,
		);
		return (result.rows as { name: string }[]).map((row) => row.name);
	});
}

// The tables every company shares, with no company column: only the worker's releases.
export const SHARED_TABLES = ["releases"];

// The tables a full week may leave without a row of its company. None: after one full week, every
// table that holds a company's rows has one of its rows, so the walls between companies can be seen
// to hold in each. A table added here needs my reason, written beside it.
export const ONLY_SOMETIMES_WRITTEN: string[] = [];

async function countOf(run: Promise<{ rows: unknown[] }>): Promise<number> {
	return ((await run).rows[0] as { n: number }).n;
}

// After a full week of one company: every table that holds a company's rows has one of its rows; the
// company, acting for itself, sees all of them; another company, and no company, see none
// (DSOR-TEN-02b, in the database itself).
export async function expectTenantWalls(company: string): Promise<void> {
	const other = await seedCompany();
	for (const table of await companyTables()) {
		const sql = `select count(*)::int as n from ${table} where company = $1`;
		const own = await countOf(asOwner((client) => client.query(sql, [company])));
		if (!ONLY_SOMETIMES_WRITTEN.includes(table)) expect(own, `${table}: a row of the company after a full week`).toBeGreaterThan(0);
		expect(await countOf(asApp(company, (client) => client.query(sql, [company]))), `${table}: seen by the company itself`).toBe(own);
		expect(await countOf(asApp(other, (client) => client.query(sql, [company]))), `${table}: seen by another company`).toBe(0);
		expect(await countOf(asApp(undefined, (client) => client.query(`select count(*)::int as n from ${table}`))), `${table}: seen with no company`).toBe(0);
	}
}
