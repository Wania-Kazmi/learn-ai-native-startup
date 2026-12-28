-- Ledger Desk, step 20: the customer door (spec.md, section 13.2). My co-founder's draft of 26
-- December 2026, mine to read before I apply it to the Neon dev branch. Applied in name order, as the
-- table owner, once per database, as 0001 to 0003 are.
--
-- - Better Auth's tables, in a schema of their own, `auth`, so `public` still holds only company
--   tables and the releases (test/door/audit.spec.ts). Their columns are the ones Better Auth 1.7.32
--   writes, with the types its own migrator gives them on Postgres (text, boolean, integer, bigint,
--   timestamptz). Better Auth makes every ID itself, in code.
-- - They have no row-level security: a person, a session and a code belong to no one company, and
--   Better Auth's code and a few queries of Ledger Desk's own (src/auth.ts, src/api.ts,
--   src/limits.ts) read and write them. So any query there about one company must filter by the
--   tenant module's company itself: the database doesn't. Who may do what is still in `members`,
--   under forced row-level security.
-- - Each Better Auth organization is a company: its ID is the company's, which must be in
--   `company_settings` first. The page never makes one (spec.md, section 13.2).
-- - `members` stays the one record of who may do what. A trigger copies each member Better Auth adds,
--   changes or removes into `members`, in the same transaction, set to that company. The app still
--   can't write `members` itself.
-- - On Neon, ledger_owner may make the `auth` schema only once `npm run db:roles` has given it the
--   right to make schemas in the database: run db:roles again before this migration.

begin;

create schema auth;

-- A person: an address, checked by a code sent to it.
create table auth."user" (
	"id" text not null primary key,
	"name" text not null,
	"email" text not null unique,
	"emailVerified" boolean not null,
	"image" text,
	"createdAt" timestamptz default current_timestamp not null,
	"updatedAt" timestamptz default current_timestamp not null
);

-- A signed-in session: its token is in the person's cookie, signed. It keeps no browser name and no IP
-- address (src/auth.ts blanks both), and the company the person picked.
create table auth.session (
	"id" text not null primary key,
	"expiresAt" timestamptz not null,
	"token" text not null unique,
	"createdAt" timestamptz default current_timestamp not null,
	"updatedAt" timestamptz not null,
	"ipAddress" text,
	"userAgent" text,
	"userId" text not null references auth."user" ("id") on delete cascade,
	"activeOrganizationId" text
);
create index session_user_idx on auth.session ("userId");

-- A way to sign in other than a code. Ledger Desk keeps none (no passwords), but Better Auth reads it.
create table auth.account (
	"id" text not null primary key,
	"accountId" text not null,
	"providerId" text not null,
	"userId" text not null references auth."user" ("id") on delete cascade,
	"accessToken" text,
	"refreshToken" text,
	"idToken" text,
	"accessTokenExpiresAt" timestamptz,
	"refreshTokenExpiresAt" timestamptz,
	"scope" text,
	"password" text,
	"createdAt" timestamptz default current_timestamp not null,
	"updatedAt" timestamptz not null
);
create index account_user_idx on auth.account ("userId");

-- A code waiting to be used, stored hashed, with the tries left.
create table auth.verification (
	"id" text not null primary key,
	"identifier" text not null,
	"value" text not null,
	"expiresAt" timestamptz not null,
	"createdAt" timestamptz default current_timestamp not null,
	"updatedAt" timestamptz default current_timestamp not null
);
create index verification_identifier_idx on auth.verification ("identifier");

-- The limits on codes and sign-ins, counted per client address and route, so every Worker isolate
-- counts the same.
create table auth."rateLimit" (
	"id" text not null primary key,
	"key" text not null unique,
	"count" integer not null,
	"lastRequest" bigint not null
);

-- The limits on codes and tries for one email address, whatever clients ask (src/auth.ts). The key is
-- a keyed hash, never the address. Ledger Desk's own: Better Auth doesn't read it.
create table auth."addressLimit" (
	"key" text not null primary key,
	"count" integer not null,
	"endsAt" bigint not null
);

-- A company, as Better Auth knows it.
create table auth.organization (
	"id" text not null primary key references public.company_settings (company),
	"name" text not null,
	"slug" text not null unique,
	"logo" text,
	"createdAt" timestamptz not null,
	"metadata" text
);

-- A person's place in a company, with their role. Copied into members by the trigger below.
create table auth.member (
	"id" text not null primary key,
	"organizationId" text not null references auth.organization ("id") on delete cascade,
	"userId" text not null references auth."user" ("id") on delete cascade,
	"role" text not null,
	"createdAt" timestamptz not null,
	unique ("organizationId", "userId")
);
create index member_user_idx on auth.member ("userId");

-- An invitation to a company, sent by email, waiting for 48 hours.
create table auth.invitation (
	"id" text not null primary key,
	"organizationId" text not null references auth.organization ("id") on delete cascade,
	"email" text not null,
	"role" text,
	"status" text not null,
	"expiresAt" timestamptz not null,
	"createdAt" timestamptz default current_timestamp not null,
	"inviterId" text not null references auth."user" ("id") on delete cascade
);
create index invitation_organization_idx on auth.invitation ("organizationId");
create index invitation_email_idx on auth.invitation ("email");

-- members: the signed-in person behind a principal, and the new role `viewer`, who only reads. A person
-- holds a person's role only, and once in each company.
alter table members add column user_id text;
create unique index members_one_place_per_person on members (company, user_id) where user_id is not null;
alter table members drop constraint members_role_check;
alter table members add constraint members_role_check check (role in ('builder', 'worker', 'reviewer', 'founder', 'feed', 'viewer'));
alter table members add constraint members_person_role check (user_id is null or role in ('founder', 'builder', 'reviewer', 'viewer'));

-- The copy of each Better Auth member into members (spec.md, section 13.2). It runs as the table owner,
-- with the company of the row it copies set for the copy only, then set back as it was:
-- - a role other than builder, viewer, reviewer or founder is refused (a list of roles too);
-- - a founder is made, changed or removed only by my own script, which signs in as ledger_owner;
-- - a member never moves to another company or person;
-- - a new member's row is made active with the role, or made again if they were removed; a person
--   new to the company gets the principal `user:<their ID>`;
-- - a removal makes the row inactive: it is never deleted, since the door's decisions name it;
-- - a removal also cancels the company's waiting invitations that person sent, or that were sent to
--   them, so they can't come back, or bring anyone in, through one.
create function auth.mirror_member() returns trigger
	language plpgsql
	security definer
	set search_path = pg_catalog, pg_temp
as $$
declare
	kept text := current_setting('app.company_id', true);
begin
	if tg_op = 'UPDATE' and (new."organizationId" is distinct from old."organizationId" or new."userId" is distinct from old."userId") then
		raise exception 'A member never moves to another company or person.' using errcode = 'check_violation';
	end if;
	if tg_op in ('INSERT', 'UPDATE') and new.role not in ('builder', 'viewer', 'reviewer', 'founder') then
		raise exception 'A member''s role is builder, viewer, reviewer or founder, never %.', new.role using errcode = 'check_violation';
	end if;
	if session_user <> 'ledger_owner'
		and ((tg_op in ('INSERT', 'UPDATE') and new.role = 'founder') or (tg_op in ('UPDATE', 'DELETE') and old.role = 'founder')) then
		raise exception 'Only the founder''s own script makes, changes or removes a founder.' using errcode = 'insufficient_privilege';
	end if;

	if tg_op = 'DELETE' then
		perform set_config('app.company_id', old."organizationId", true);
		update public.members set active = false where company = old."organizationId" and user_id = old."userId";
		update auth.invitation set "status" = 'canceled' where "organizationId" = old."organizationId" and "status" = 'pending'
			and ("inviterId" = old."userId" or "email" = (select u."email" from auth."user" u where u."id" = old."userId"));
	else
		perform set_config('app.company_id', new."organizationId", true);
		if tg_op = 'INSERT' then
			update public.members set role = new.role, active = true where company = new."organizationId" and user_id = new."userId";
			if not found then
				insert into public.members (company, principal, role, active, user_id)
				values (new."organizationId", 'user:' || new."userId", new.role, true, new."userId");
			end if;
		else
			update public.members set role = new.role where company = new."organizationId" and user_id = new."userId";
		end if;
	end if;
	perform set_config('app.company_id', coalesce(kept, ''), true);
	return null;
end;
$$;
revoke all on function auth.mirror_member() from public;

create trigger member_to_members after insert or update or delete on auth.member for each row execute function auth.mirror_member();

-- What the app (ledger_app) may do with Better Auth's tables: only what the routes src/auth.ts answers
-- need. Nothing makes, renames or deletes a company through it. An update may change only the columns
-- Better Auth 1.7.32 changes on those routes, read from its installed code:
-- - a session: its expiry when it is renewed, and the company picked in it;
-- - a person: that their address is checked, when a code signs them in;
-- - a sign-in code: its value, expiry and creation time, when the same code is sent again;
-- - a rate limit: its count and its last request, deleted once old, since its key holds an IP address;
-- - an address's limit: its count and its end, deleted once over;
-- - an invitation: whether it is waiting, accepted, rejected or cancelled.
-- A wrong code is counted by taking its record and putting it back, so it needs no update.
grant usage on schema auth to ledger_app;
grant select, insert on auth."user" to ledger_app;
grant update ("emailVerified", "updatedAt") on auth."user" to ledger_app;
grant select, insert, delete on auth.session to ledger_app;
grant update ("expiresAt", "updatedAt", "activeOrganizationId") on auth.session to ledger_app;
grant select, delete on auth.account to ledger_app;
grant select, insert, delete on auth.verification to ledger_app;
grant update ("value", "expiresAt", "createdAt", "updatedAt") on auth.verification to ledger_app;
grant select, insert, delete on auth."rateLimit" to ledger_app;
grant update ("count", "lastRequest") on auth."rateLimit" to ledger_app;
grant select, insert, delete on auth."addressLimit" to ledger_app;
grant update ("count", "endsAt") on auth."addressLimit" to ledger_app;
grant select on auth.organization to ledger_app;
grant select, insert, delete on auth.member to ledger_app;
grant select, insert on auth.invitation to ledger_app;
grant update ("status") on auth.invitation to ledger_app;

commit;
