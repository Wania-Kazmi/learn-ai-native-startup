-- The fixed test company, demo-builder (spec.md, section 2): a made-up house builder with three
-- sites, until sign-in comes in step 20. Not a real firm, person or payment.
--
-- For Neon's dev branch only, never production: it isn't in migrations/, so neither the tests nor
-- another branch ever gets it. I apply it myself, as the owner role, after
-- migrations/0001_week_worker.sql, as I apply the migrations. Applied twice, it changes nothing.
--
-- Its settings and who may do what, as the spec's table says: written by me, never by the app, which
-- may only read them. Every principal is a role, never a person's name.
--
-- Forced row-level security binds the tables' owner too, unless it is a superuser, as Neon's owner
-- role isn't: so this transaction is set to the company, as the Worker sets its own.
begin;
set local app.company_id = 'demo-builder';

insert into company_settings (company, adapter, currency) values ('demo-builder', 'native-neon', 'PKR')
on conflict (company) do nothing;

insert into members (company, principal, role, active) values
	('demo-builder', 'builder:demo', 'builder', true),
	('demo-builder', 'agent:week-worker', 'worker', true),
	('demo-builder', 'reviewer:demo', 'reviewer', true),
	('demo-builder', 'founder:demo', 'founder', true)
on conflict (company, principal) do nothing;

commit;

-- From step 19 (instruction 5): demo-process, the made-up company of one week's process run for real
-- (npm run week:run), so the run never changes demo-builder's weeks or release. The same made-up
-- builder, worker, reviewer and founder, on week-worker.v2, the release the week's process runs,
-- which migrations/0002_week_process.sql adds: so this needs 0002 applied first. No fallback time:
-- its week starts only when the builder says everything is in. Not a real firm, person or payment.
begin;
set local app.company_id = 'demo-process';

insert into company_settings (company, adapter, currency, release) values ('demo-process', 'native-neon', 'PKR', 'week-worker.v2')
on conflict (company) do nothing;

insert into members (company, principal, role, active) values
	('demo-process', 'builder:demo', 'builder', true),
	('demo-process', 'agent:week-worker', 'worker', true),
	('demo-process', 'reviewer:demo', 'reviewer', true),
	('demo-process', 'founder:demo', 'founder', true)
on conflict (company, principal) do nothing;

commit;
