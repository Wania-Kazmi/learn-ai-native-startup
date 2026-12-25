-- Ledger Desk, step 19: the week's process and its case file (spec.md, section 11). My co-founder's
-- draft of 24 December 2026, mine to read before I apply it to the Neon dev branch. Applied in name
-- order, as the table owner, once per database, as 0001 is.
--
-- - As in 0001, every new table that holds a company's rows has a `company` column, forced
--   row-level security and the one policy that admits only the company the connection is set to.
-- - The case file (`matters`, `case_records`) may only be read and added to. A record's type and
--   origin are worked out by the database from what the record is, so no writer can set them.
-- - Nothing here changes a company's rows, so nothing here sets a company.

begin;

-- The release the week's process runs (spec.md, section 11.4): the instructions in
-- prompts/week-worker.v2.md (its SHA-256, in lowercase hex, of the file's bytes) and four tools. The
-- model is offered neither request_approval nor send_back_week: our reviewer's approval and the
-- send-back belong to the process. Every company still starts on week-worker.v1 until I move it.
insert into releases (id, model, prompt, prompt_sha256, tools) values (
	'week-worker.v2',
	'anthropic/claude-haiku-5.5',
	'prompts/week-worker.v2.md',
	'eb5fad2b5e33843c110b51b8ae5e7229327f309f1fd4f6134ea83d26ba22e069',
	array['show_case_file', 'show_week', 'read_papers', 'check_week']
);

-- The builder's own time, as minutes east of UTC, for the fallback start (spec.md, section 11.2). A
-- company with none has no fallback: its weeks start only when the builder says so.
alter table company_settings add column utc_offset_minutes integer check (utc_offset_minutes between -720 and 840);

-- The bank's feed is its own member of the company, allowed only to import (spec.md, section 11.5).
alter table members drop constraint members_role_check;
alter table members add constraint members_role_check check (role in ('builder', 'worker', 'reviewer', 'founder', 'feed'));

-- The process that asked for an approval, when a process asked (spec.md, section 11.4). A
-- conversation on week-worker.v1 asks for its own, with none.
alter table approvals add column process text;

-- One record per company and week: whether the week is ready, and its process (spec.md, sections
-- 11.1 and 11.2). It is the lasting guard: a process's Workflow is kept only for a while, its record
-- for good. Run 0 means no process has run. A second run is a person's choice.
create table processes (
	company text not null references company_settings (company),
	week text not null check (week ~ '^[0-9]{4}-W[0-9]{2}$'),
	export_in_at timestamptz,
	sent_everything_at timestamptz,
	sent_everything_by text,
	run integer not null default 0 check (run >= 0),
	id text,
	state text not null default 'waiting' check (
		state in ('waiting', 'starting', 'started', 'sent-back', 'rejected', 'review-expired', 'blocked', 'changed', 'stopped', 'over-budget', 'outcome-unknown', 'failed')
	),
	state_at timestamptz not null default clock_timestamp(),
	-- When the process began to wait for the builder's answers, after its first check (spec.md,
	-- section 11.3). Only an answer after it can wake the process.
	answers_awaited_at timestamptz,
	primary key (company, week),
	unique (company, id),
	check ((run = 0) = (id is null)),
	check (answers_awaited_at is null or run > 0),
	check ((run = 0) = (state = 'waiting')),
	check ((sent_everything_at is null) = (sent_everything_by is null))
);

-- The outbox (spec.md, section 11.6; book lesson 34.5): each change that starts or wakes a week
-- writes its event here, in the change's own transaction. The event's ID comes from what changed, so
-- writing it again writes nothing. It is marked sent once it was acted on.
create table outbox (
	company text not null,
	id text not null,
	kind text not null check (kind in ('export-imported', 'sent-everything', 'process-recorded', 'answers-done', 'week-review')),
	week text not null,
	payload jsonb not null default '{}'::jsonb,
	created_at timestamptz not null default clock_timestamp(),
	sent_at timestamptz,
	primary key (company, id)
);

-- Each event accepted once (spec.md, sections 11.5 and 11.6; book lesson 34.3): the bank feed's
-- events and the outbox's, each recorded by its ID before it is acted on.
create table events_seen (
	company text not null,
	source text not null check (source in ('bank-feed', 'outbox')),
	event_id text not null,
	week text,
	state text not null default 'received' check (state in ('received', 'done', 'refused')),
	detail text,
	seen_at timestamptz not null default clock_timestamp(),
	done_at timestamptz,
	primary key (company, source, event_id),
	check ((state = 'received') = (done_at is null))
);

-- The case file (spec.md, section 11.9; the SSoR design): one matter per checked week, and the
-- records of how it got where it is.
create table matters (
	company text not null references company_settings (company),
	id text not null,
	kind text not null default 'checked-week' check (kind = 'checked-week'),
	week text not null check (week ~ '^[0-9]{4}-W[0-9]{2}$'),
	opened_at timestamptz not null default clock_timestamp(),
	-- Its ID names its week, so the primary key keeps one matter per week. No second unique key: an
	-- insert's "on conflict" covers only one, so two first records of a week at once would collide
	-- on the other.
	primary key (company, id),
	check (id = 'week:' || week)
);

-- Each record is an episode (something that happened), a claim (something said to be so) or a
-- decision (recorded before its action), with two times: when it was so, and when it was recorded.
-- Its type and origin come from what it is, worked out here, never from the writer:
--   observed   Ledger Desk saw it happen itself, or the door recorded it;
--   reported   someone told Ledger Desk: the builder, or what they sent;
--   confirmed  our reviewer, who has the authority, said so;
--   inferred   a model worked it out: a paper's reading.
-- A correction is a new record that names the one it supersedes, of the same matter. The builder's
-- records and the door's evidence are named by ID in `evidence`, never copied in. A record's ID is
-- its matter's own: each week's file has its own (paper IDs, for one, start again at P01 each week).
create table case_records (
	company text not null,
	matter text not null,
	seq bigint generated always as identity,
	id text not null,
	what text not null,
	type text not null generated always as (
		case what
			when 'export_imported' then 'episode'
			when 'paper_added' then 'episode'
			when 'reading_made' then 'claim'
			when 'week_checked' then 'episode'
			when 'message' then 'episode'
			when 'sent_everything' then 'episode'
			when 'answer' then 'claim'
			when 'approval_requested' then 'episode'
			when 'review_decided' then 'decision'
			when 'correction' then 'claim'
			when 'field_accepted' then 'claim'
			when 'decision_send_back' then 'decision'
			when 'sent_back' then 'episode'
			when 'sheet_written' then 'episode'
			when 'process_started' then 'episode'
			when 'process_ended' then 'episode'
		end
	) stored,
	origin text not null generated always as (
		case what
			when 'export_imported' then 'observed'
			when 'paper_added' then 'observed'
			when 'reading_made' then 'inferred'
			when 'week_checked' then 'observed'
			when 'message' then 'reported'
			when 'sent_everything' then 'reported'
			when 'answer' then 'reported'
			when 'approval_requested' then 'observed'
			when 'review_decided' then 'confirmed'
			when 'correction' then 'confirmed'
			when 'field_accepted' then 'confirmed'
			when 'decision_send_back' then 'observed'
			when 'sent_back' then 'observed'
			when 'sheet_written' then 'observed'
			when 'process_started' then 'observed'
			when 'process_ended' then 'observed'
		end
	) stored,
	body jsonb not null default '{}'::jsonb,
	occurred_at timestamptz not null,
	recorded_at timestamptz not null default clock_timestamp(),
	by text not null,
	supersedes text,
	relied_on jsonb not null default '[]'::jsonb check (jsonb_typeof(relied_on) = 'array'),
	evidence jsonb not null default '[]'::jsonb check (jsonb_typeof(evidence) = 'array'),
	primary key (company, matter, id),
	foreign key (company, matter) references matters (company, id),
	foreign key (company, matter, supersedes) references case_records (company, matter, id),
	check (supersedes is null or supersedes <> id)
);

-- Forced row-level security on each new table, with the one policy of 0001.
do $$
declare
	t text;
begin
	foreach t in array array['processes', 'outbox', 'events_seen', 'matters', 'case_records'] loop
		execute format('alter table %I enable row level security', t);
		execute format('alter table %I force row level security', t);
		execute format(
			'create policy %I on %I using (company = nullif(current_setting(''app.company_id'', true), '''')) with check (company = nullif(current_setting(''app.company_id'', true), ''''))',
			t || '_own_company', t
		);
	end loop;
end $$;

-- What the app may do with them. The case file may only be read and added to. Of a process record,
-- only when its week was ready, its run, its ID, its state and when it began to wait for answers may
-- change (never its company or week);
-- of an outbox row, only when it was sent; of an event seen, only how it ended.
-- The case file only grows (spec.md, section 11.9): the app adds a matter and its records, and never
-- changes or deletes one. It names no time of recording, no sequence and no origin: recorded_at and
-- opened_at are the database's own clock, and seq, type and origin are the server's.
grant select on matters, case_records to ledger_app;
grant insert (company, id, week) on matters to ledger_app;
grant insert (company, matter, id, what, body, occurred_at, by, supersedes, relied_on, evidence) on case_records to ledger_app;
grant select, insert on processes, outbox, events_seen to ledger_app;
grant update (export_in_at, sent_everything_at, sent_everything_by, run, id, state, state_at, answers_awaited_at) on processes to ledger_app;
grant update (sent_at) on outbox to ledger_app;
grant update (state, detail, done_at) on events_seen to ledger_app;

commit;
