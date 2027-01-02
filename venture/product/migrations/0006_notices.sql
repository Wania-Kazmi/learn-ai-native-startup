-- Ledger Desk, step 23: what Ledger Desk tells people by itself (spec.md, section 16). My co-founder's draft
-- of 2 January 2027, mine to read before I apply it to the Neon dev branch. Applied in name order, as the
-- table owner, once per database, as 0001 to 0005 are.
--
-- - The outbox takes one more kind of row, `notice`: a week's questions wait for the builder, a week waits
--   for our reviewer, a week went back, or its check stopped. Each is written in the same transaction as
--   the change it tells of, as every other row is.
-- - It goes before the code that writes such rows: without it, a week's process fails at the step that
--   begins to wait for the builder's answers.
-- - Nothing else changes: no row, no grant and no policy. The outbox's forced row-level security (0002)
--   covers the new rows as it does the others, and who asked to be told is kept outside Neon, in an object
--   of each company's own (src/long-work/subscribers.ts).

begin;

alter table outbox drop constraint outbox_kind_check;
alter table outbox add constraint outbox_kind_check
	check (kind in ('export-imported', 'sent-everything', 'process-recorded', 'answers-done', 'week-review', 'notice'));

commit;
