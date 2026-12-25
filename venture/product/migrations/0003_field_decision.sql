-- Ledger Desk, step 19: the worker's decision to fill a week's fields, in its case file (spec.md,
-- section 11.9). My co-founder's draft of 25 December 2026, written after the end-of-step review,
-- mine to read before I apply it to the Neon dev branch. Applied in name order, as the table owner,
-- once per database, as 0001 and 0002 are.
--
-- - `check_week` fills a bank line's fields through the door from the admitted rules. That is the
--   worker acting on the builder's records, so its decision is recorded in the case file before the
--   door is asked, with the KSoR documents and versions it relied on (step 19's README: a decision
--   is written before the worker acts). 0002 knew no such record, so its type and origin were null,
--   and the database would refuse it.
-- - 0002 is already applied on the dev branch, and a migration never changes once applied, so this
--   one gives the two generated columns their new expressions. The same kinds as 0002, in the same
--   order, and one more: `decision_record_fields`, a decision Ledger Desk saw itself make.
-- - `set expression` needs Postgres 17 or later. It rewrites the table's rows, which keeps every
--   record as it was: only the new kind's type and origin are new.
-- - Nothing here changes a company's rows, so nothing here sets a company.

begin;

alter table case_records alter column "type" set expression as (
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
		when 'decision_record_fields' then 'decision'
		when 'decision_send_back' then 'decision'
		when 'sent_back' then 'episode'
		when 'sheet_written' then 'episode'
		when 'process_started' then 'episode'
		when 'process_ended' then 'episode'
	end
);

alter table case_records alter column origin set expression as (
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
		when 'decision_record_fields' then 'observed'
		when 'decision_send_back' then 'observed'
		when 'sent_back' then 'observed'
		when 'sheet_written' then 'observed'
		when 'process_started' then 'observed'
		when 'process_ended' then 'observed'
	end
);

commit;
