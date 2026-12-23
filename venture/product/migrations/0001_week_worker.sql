-- Ledger Desk, step 18: the records of the worker for one checked week (spec.md, sections 3, 5, 6
-- and 7). Applied in name order, as the table owner, once per database: by the tests to their
-- throwaway Postgres (test/setup/postgres.ts), and by me to the Neon dev branch.
--
-- - No role is made here. ledger_app, the role the Worker connects as, is made by me on Neon, outside
--   the migrations: it owns no table, isn't a superuser and can't bypass row-level security. This
--   file only grants to it.
-- - Every table that holds a company's rows has a `company` column, forced row-level security, and
--   one policy that admits only the company the connection is set to (app.company_id). With no
--   company set, no row is admitted. `releases` is the only table every company shares.
-- - Times that decide anything (an approval's expiry) are written from the Worker's own clock, as
--   parameters. The defaults below only stamp when a row was written, for ordering.

begin;

-- The worker's releases, the same for every company (spec.md, section 7). Only a migration adds or
-- changes one: the app may only read them. A shipped release is never changed; a change is a new row
-- and a new instructions file.
create table releases (
	id text primary key,
	model text not null,
	prompt text not null,
	prompt_sha256 text not null,
	tools text[] not null,
	created_at timestamptz not null default clock_timestamp()
);

-- The first release: Claude Haiku 5.5 through AI Gateway, the instructions in
-- prompts/week-worker.v1.md (its SHA-256, in lowercase hex, of the file's bytes), and the five tools
-- the model is offered. The builder's uploads are never offered to the model.
insert into releases (id, model, prompt, prompt_sha256, tools) values (
	'week-worker.v1',
	'anthropic/claude-haiku-5.5',
	'prompts/week-worker.v1.md',
	'b8f6be7d8a6a37afa133a2342b5a87c7f4d914daf7103b37fd93c03238caa501',
	array['show_week', 'read_papers', 'check_week', 'request_approval', 'send_back_week']
);

-- Each company's settings: which adapter keeps its records, its currency, and the release its new
-- conversations start on. Only I change them, by migration, until step 20.
create table company_settings (
	company text primary key,
	adapter text not null check (adapter in ('native-neon', 'fake')),
	currency text not null check (currency ~ '^[A-Z]{3}$'),
	release text not null default 'week-worker.v1' references releases (id)
);

-- Who may do what (spec.md, section 3): each member's role, checked again in the database at every
-- command. Only I change them, by migration, until step 20.
create table members (
	company text not null references company_settings (company),
	principal text not null,
	role text not null check (role in ('builder', 'worker', 'reviewer', 'founder')),
	active boolean not null default true,
	primary key (company, principal)
);

-- The door's evidence (spec.md, section 6; DSoR specification v1.4.0, sections 21 to 23). The app may
-- only read and add rows: it can never change, delete or empty them.

-- The idempotency claims: one per company, caller, operation and key, with the payload's hash
-- (DSOR-IDM-01b).
create table door_claims (
	company text not null,
	principal text not null,
	operation text not null,
	idem_key text not null,
	request_hash text not null,
	at timestamptz not null default clock_timestamp(),
	primary key (company, principal, operation, idem_key)
);

-- Every decision, recorded before any answer, a refusal included (DSOR-EXE-02). A reconciliation's
-- decision has the operation "reconcile" and the key of the action it reconciles.
create table door_decisions (
	id uuid primary key default gen_random_uuid(),
	company text not null,
	idem_key text not null,
	operation text not null,
	principal text not null,
	role text,
	outcome text not null check (outcome in ('ALLOW', 'DENY', 'REQUIRE_APPROVAL')),
	code text,
	reason text,
	rules jsonb not null default '[]',
	relied_on jsonb,
	request_hash text,
	at timestamptz not null default clock_timestamp()
);
create index door_decisions_claim on door_decisions (company, principal, operation, idem_key);

-- An intent before every side effect (DSOR-EXE-03a): the decision it acts on, and the key passed to
-- the builder's records (DSOR-IDM-03).
create table door_intents (
	company text not null,
	idem_key text not null,
	operation text not null,
	principal text not null,
	decision_id uuid not null,
	downstream_key text not null,
	request_hash text not null,
	at timestamptz not null default clock_timestamp()
);
create index door_intents_claim on door_intents (company, principal, operation, idem_key);

-- The outcome of each attempt: COMMITTED, FAILED or OUTCOME_UNKNOWN, never success or failure when it
-- can't be known (DSOR-EXE-04b). The newest row of a claim is its status.
create table door_outcomes (
	company text not null,
	idem_key text not null,
	operation text not null,
	principal text not null,
	status text not null check (status in ('COMMITTED', 'FAILED', 'OUTCOME_UNKNOWN')),
	detail jsonb not null default '{}',
	at timestamptz not null default clock_timestamp()
);
create index door_outcomes_claim on door_outcomes (company, principal, operation, idem_key);

-- The builder's records, as the native-neon adapter keeps them (spec.md, section 6). Only the door
-- writes them, through the adapter, and only by adding rows: a field recorded again is a new row that
-- takes the place of the earlier one, and a week sent back is a row of its own.

-- What was kept of each imported week: its file's name, its fingerprint and control totals, and its
-- balances.
create table builder_weeks (
	company text not null,
	week text not null check (week ~ '^\d{4}-W\d{2}$'),
	file_name text not null,
	fingerprint text not null,
	control jsonb not null,
	opening text,
	closing text,
	imported_at timestamptz not null default clock_timestamp(),
	primary key (company, week)
);

-- Each bank line exactly as imported, in bank order. Money is an exact decimal with its currency.
create table builder_bank_lines (
	company text not null,
	week text not null,
	line text not null check (line ~ '^L\d{2,}$'),
	position integer not null check (position > 0),
	day text not null check (day ~ '^\d{4}-\d{2}-\d{2}$'),
	words text not null,
	direction text not null check (direction in ('in', 'out')),
	amount numeric(18, 2) not null check (amount > 0),
	currency text not null check (currency ~ '^[A-Z]{3}$'),
	primary key (company, week, line),
	foreign key (company, week) references builder_weeks (company, week)
);

-- Each paper: its kind and hash, worked out from its bytes, and where its file is kept in R2. The same
-- file twice in one week is kept once.
create table builder_papers (
	company text not null,
	week text not null,
	paper text not null check (paper ~ '^P\d{2,}$'),
	position integer not null check (position > 0),
	file_name text not null,
	media_type text not null check (media_type in ('image/jpeg', 'image/png', 'image/gif', 'image/webp', 'application/pdf')),
	sha256 text not null check (sha256 ~ '^[0-9a-f]{64}$'),
	size integer not null check (size > 0 and size <= 5242880),
	r2_key text not null,
	added_at timestamptz not null default clock_timestamp(),
	primary key (company, week, paper),
	unique (company, week, sha256),
	foreign key (company, week) references builder_weeks (company, week)
);

-- The fields of each line, each with its rule's document, version and row, and its quote. The newest
-- row of a line's field (the highest seq) is the field.
create table builder_fields (
	seq bigint generated always as identity primary key,
	company text not null,
	week text not null,
	line text not null,
	field text not null check (field in ('what_for', 'site', 'category')),
	value text not null,
	rule jsonb not null,
	quote text not null,
	source text not null,
	write_key text not null,
	recorded_at timestamptz not null default clock_timestamp(),
	foreign key (company, week, line) references builder_bank_lines (company, week, line)
);
create index builder_fields_line on builder_fields (company, week, line, field, seq);

-- A week sent back to the builder, once, on our reviewer's approval of this very week.
create table builder_sent_back (
	company text not null,
	week text not null,
	approval text not null,
	fingerprint text not null,
	write_key text not null,
	sent_at timestamptz not null default clock_timestamp(),
	primary key (company, week),
	foreign key (company, week) references builder_weeks (company, week)
);

-- Every write applied, by its key, with its answer: the same key gives the first answer and writes
-- nothing more, and a reconciliation looks a write up by its key.
create table builder_writes (
	company text not null,
	operation text not null check (operation in ('import_week', 'add_paper', 'record_fields', 'send_back_week')),
	write_key text not null,
	answer jsonb not null,
	at timestamptz not null default clock_timestamp(),
	primary key (company, operation, write_key)
);

-- Ledger Desk's own records, outside the door (my choice of 22 December 2026).

-- Our reviewer's approvals (spec.md, section 5). Expiry is judged by the Worker's own clock: the
-- Worker passes its time to every query that compares with expires_at.
create table approvals (
	company text not null,
	id text not null,
	week text not null,
	reviewer text not null,
	status text not null check (status in ('waiting', 'approved', 'rejected', 'expired')),
	reason text,
	decided_by text,
	decided_at timestamptz,
	fingerprint text not null,
	expires_at timestamptz not null,
	release text references releases (id),
	requested_at timestamptz not null default clock_timestamp(),
	primary key (company, id)
);

-- The questions a week waits on, each with its subject (`about`) and its reason. One row per subject:
-- the same question is never asked twice.
create table questions (
	company text not null,
	week text not null,
	id text not null,
	about jsonb not null,
	reason text not null,
	rule jsonb,
	status text not null default 'open' check (status in ('open', 'answered')),
	-- What answered it, and when. In this step, only an admitted rule that now fills the question's
	-- field: {"kind": "rule", "doc", "version", "row"} (spec.md, section 4). An open question has
	-- neither, and an answered one has both.
	answered_by jsonb,
	answered_at timestamptz,
	asked_at timestamptz not null default clock_timestamp(),
	primary key (company, week, id),
	check (
		(status = 'open' and answered_by is null and answered_at is null)
		or (status = 'answered' and answered_by is not null and answered_at is not null)
	)
);

-- What the reader read on each paper: data, never instructions. A paper is read once.
create table readings (
	company text not null,
	week text not null,
	paper text not null,
	sha256 text not null,
	media_type text not null,
	reading jsonb not null,
	read_at timestamptz not null default clock_timestamp(),
	primary key (company, week, paper)
);

-- The worker's record (spec.md, section 7). The app may only read and add rows.

-- Each conversation and the release it started on, which it keeps to its end.
create table assignments (
	company text not null,
	week text not null,
	conversation text not null,
	release text not null references releases (id),
	started_at timestamptz not null default clock_timestamp(),
	primary key (company, conversation)
);

-- Each tool call of a run.
create table worker_steps (
	company text not null,
	week text not null,
	run text not null,
	call_id text not null,
	tool text not null,
	status text not null check (status in ('ok', 'error')),
	at timestamptz not null default clock_timestamp(),
	primary key (company, week, run, call_id)
);

-- How each run ended, and its release.
create table worker_outcomes (
	company text not null,
	week text not null,
	run text not null,
	outcome text not null check (outcome in ('done', 'stopped', 'failed')),
	text text,
	release text not null references releases (id),
	at timestamptz not null default clock_timestamp(),
	primary key (company, week, run)
);

-- Forced row-level security on every table that holds a company's rows, with one policy: only the
-- company the connection is set to. With no company set, current_setting(..., true) is null or empty,
-- and nullif makes both null, so no row is admitted and none can be added.
do $$
declare
	t text;
begin
	foreach t in array array[
		'company_settings', 'members',
		'door_claims', 'door_decisions', 'door_intents', 'door_outcomes',
		'builder_weeks', 'builder_bank_lines', 'builder_papers', 'builder_fields', 'builder_sent_back', 'builder_writes',
		'approvals', 'questions', 'readings',
		'assignments', 'worker_steps', 'worker_outcomes'
	] loop
		execute format('alter table %I enable row level security', t);
		execute format('alter table %I force row level security', t);
		execute format(
			'create policy %I on %I using (company = nullif(current_setting(''app.company_id'', true), '''')) with check (company = nullif(current_setting(''app.company_id'', true), ''''))',
			t || '_own_company', t
		);
	end loop;
end $$;

-- What the app (ledger_app) may do. Nothing is granted to it beyond these.
grant usage on schema public to ledger_app;
-- Only read: the releases, who may do what, and each company's settings.
grant select on releases, company_settings, members to ledger_app;
-- Only read and add: the door's evidence and the worker's record (DSOR-AUD-04a).
grant select, insert on door_claims, door_decisions, door_intents, door_outcomes to ledger_app;
grant select, insert on assignments, worker_steps, worker_outcomes to ledger_app;
-- The builder's records, through the native-neon adapter: only read and add.
grant select, insert on builder_weeks, builder_bank_lines, builder_papers, builder_fields, builder_sent_back, builder_writes to ledger_app;
-- Ledger Desk's own records: a reading is only added. Of an approval, only its decision may change
-- (never its week, reviewer, fingerprint or expiry, which the door checks), and of a question, only
-- its status and what answered it, and when (never what it asks about, or why).
grant select, insert on readings, approvals, questions to ledger_app;
grant update (status, reason, decided_by, decided_at) on approvals to ledger_app;
grant update (status, answered_by, answered_at) on questions to ledger_app;

commit;
