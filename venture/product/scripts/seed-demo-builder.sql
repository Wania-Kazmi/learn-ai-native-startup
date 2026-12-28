-- The fixed test company, demo-builder (spec.md, section 2): a made-up house builder with three
-- sites. From step 20, its made-up people can sign in (the last part below). Not a real firm, person
-- or payment.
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

-- From step 20 (spec.md, sections 13.2 and 13.5): the made-up builder and our made-up reviewer can sign
-- in, and a made-up founder too, with a code sent to a made-up address under .test, which no one can own. The local dev server
-- prints such a code only when EMAIL_MODE is "log" (src/email.ts), as npm run worker:jobs and npm run
-- week:run start it, so they can click an approval as our reviewer (jobs/reviewer.ts). Both made-up
-- companies are companies to sign in to, and all three people are members of both, with the principals
-- they already have: their rows in members name them, then Better Auth's member rows are added, which
-- the database copies into members (migration 0004). So this needs migrations/0004_customer_door.sql
-- applied first. Not real people.
begin;

insert into auth."user" (id, name, email, "emailVerified", "createdAt", "updatedAt") values
	('made-up-builder-demo', 'Made-up builder', 'builder@demo-builder.test', true, now(), now()),
	('made-up-reviewer-demo', 'Made-up reviewer', 'reviewer@demo-builder.test', true, now(), now()),
	('made-up-founder-demo', 'Made-up founder', 'founder@demo-builder.test', true, now(), now())
on conflict (email) do nothing;

set local app.company_id = 'demo-builder';
insert into auth.organization (id, name, slug, "createdAt") values ('demo-builder', 'Made-up builder (demo)', 'demo-builder', now())
on conflict (id) do nothing;
update members set user_id = u.id from auth."user" u
	where members.company = 'demo-builder' and members.user_id is null
	and ((members.principal = 'builder:demo' and u.email = 'builder@demo-builder.test') or (members.principal = 'reviewer:demo' and u.email = 'reviewer@demo-builder.test')
		or (members.principal = 'founder:demo' and u.email = 'founder@demo-builder.test'));
insert into auth.member (id, "organizationId", "userId", role, "createdAt")
	select 'made-up-member-' || m.company || '-' || m.role, m.company, m.user_id, m.role, now()
	from members m where m.company = 'demo-builder' and m.principal in ('builder:demo', 'reviewer:demo', 'founder:demo') and m.user_id is not null
on conflict ("organizationId", "userId") do nothing;

set local app.company_id = 'demo-process';
insert into auth.organization (id, name, slug, "createdAt") values ('demo-process', 'Made-up builder (process run)', 'demo-process', now())
on conflict (id) do nothing;
update members set user_id = u.id from auth."user" u
	where members.company = 'demo-process' and members.user_id is null
	and ((members.principal = 'builder:demo' and u.email = 'builder@demo-builder.test') or (members.principal = 'reviewer:demo' and u.email = 'reviewer@demo-builder.test')
		or (members.principal = 'founder:demo' and u.email = 'founder@demo-builder.test'));
insert into auth.member (id, "organizationId", "userId", role, "createdAt")
	select 'made-up-member-' || m.company || '-' || m.role, m.company, m.user_id, m.role, now()
	from members m where m.company = 'demo-process' and m.principal in ('builder:demo', 'reviewer:demo', 'founder:demo') and m.user_id is not null
on conflict ("organizationId", "userId") do nothing;

commit;
