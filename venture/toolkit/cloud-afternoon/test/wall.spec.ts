// The wall between companies, tested against the real Neon database.
// They need .dev.vars with DATABASE_URL (toolkit_worker) and OWNER_DATABASE_URL (toolkit_owner),
// and the table made by `npm run db:migrate`. They never print either connection string.
//
// The three wall tests run twice: as the Worker's role, which doesn't own the table, and as
// the owner role, which does. FORCE ROW LEVEL SECURITY only matters for the owner, so when it
// is removed (`npm run db:unforce`) the owner's runs fail and the Worker's still pass.
import { env } from "cloudflare:workers";
import { neon } from "@neondatabase/serverless";
import { describe, expect, it } from "vitest";
import { readNotes } from "../src/notes";

// Fails with a clear message when .dev.vars is missing, instead of an error from the driver.
// These tests never skip quietly: a wall test that can't run must say so.
function required(name: "DATABASE_URL" | "OWNER_DATABASE_URL"): string {
	const value = env[name];
	if (!value) {
		throw new Error(
			`${name} is missing from .dev.vars. Before step 5's clean-up, run npm run db:roles (see .dev.vars.example). ` +
				"After the clean-up, the Neon project is deleted on purpose, so these tests can't run any more: " +
				"the wall's evidence is the last run recorded in step-05-the-cloud-in-an-afternoon/NOTES.md.",
		);
	}
	return value;
}

const ROLES = [
	{ who: "the Worker's role, toolkit_worker", url: () => required("DATABASE_URL") },
	{ who: "the owner role, toolkit_owner", url: () => required("OWNER_DATABASE_URL") },
];

describe.each(ROLES)("as $who", ({ url }) => {
	it("company A sees only company A's rows", async () => {
		expect(await readNotes(url(), "shop-a")).toEqual([
			{ company_id: "shop-a", body: "Bought paper bags" },
			{ company_id: "shop-a", body: "Paid the electricity bill" },
		]);
	});

	it("company A asking for company B's rows gets nothing", async () => {
		expect(await readNotes(url(), "shop-a", "shop-b")).toEqual([]);
	});

	it("no company set sees nothing, not everything", async () => {
		expect(await readNotes(url(), null)).toEqual([]);
	});
});

describe("the database is set up as the wall needs", () => {
	it("neither role can skip row-level security", async () => {
		for (const { url } of ROLES) {
			const sql = neon(url());
			const [me] = await sql`select current_user as role, rolbypassrls, rolsuper from pg_roles where rolname = current_user`;
			expect({ role: me.role, rolbypassrls: me.rolbypassrls, rolsuper: me.rolsuper }).toEqual({
				role: me.role,
				rolbypassrls: false,
				rolsuper: false,
			});
		}
	});

	it("the owner role owns notes, and the Worker's role doesn't", async () => {
		const sql = neon(required("DATABASE_URL"));
		const [row] = await sql`
			select current_user as worker, pg_get_userbyid(c.relowner) as owner
			from pg_class c join pg_namespace n on n.oid = c.relnamespace
			where n.nspname = 'public' and c.relname = 'notes'`;
		expect(row).toEqual({ worker: "toolkit_worker", owner: "toolkit_owner" });
	});

	it("row-level security is on and forced on notes", async () => {
		const sql = neon(required("DATABASE_URL"));
		const [row] = await sql`
			select c.relrowsecurity, c.relforcerowsecurity
			from pg_class c join pg_namespace n on n.oid = c.relnamespace
			where n.nspname = 'public' and c.relname = 'notes'`;
		expect(row).toEqual({ relrowsecurity: true, relforcerowsecurity: true });
	});

	it("the Worker's role can't add a row, even for its own company", async () => {
		const sql = neon(required("DATABASE_URL"));
		await expect(
			sql.transaction([
				sql`select set_config('app.company_id', 'shop-a', true)`,
				sql`insert into notes (company_id, body) values ('shop-a', 'should never be saved')`,
			]),
		).rejects.toThrow(/permission denied/);
	});

	// The "no company set" test usually runs on a connection where app.company_id was set before,
	// so it checks the empty string more often than NULL. Pinning the policy's exact text means a
	// change that let either one through would fail here, and so would a second policy on notes.
	it("the only policy on notes is exactly the one in 0001_notes.sql", async () => {
		const sql = neon(required("DATABASE_URL"));
		const policies = await sql`
			select policyname, permissive, array_to_string(roles, ',') as roles, cmd, qual, with_check
			from pg_policies where schemaname = 'public' and tablename = 'notes'`;
		const rule = "(company_id = current_setting('app.company_id'::text, true))";
		expect(policies).toEqual([
			{ policyname: "notes_by_company", permissive: "PERMISSIVE", roles: "public", cmd: "ALL", qual: rule, with_check: rule },
		]);
	});

	// Row-level security doesn't cover TRUNCATE, so a stray grant could empty every shop's rows
	// with all the other tests still passing. A role membership could hand over the owner's rights.
	it("the Worker's role can only read notes: no other rights, no schema rights, no memberships", async () => {
		const sql = neon(required("DATABASE_URL"));
		const [row] = await sql`
			select has_table_privilege('notes', 'SELECT') as can_read,
			       has_table_privilege('notes', 'INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER') as more_than_read,
			       has_schema_privilege('public', 'CREATE') as can_create_in_public,
			       (select count(*)::int from pg_auth_members m join pg_roles r on r.oid = m.member
			        where r.rolname = current_user) as memberships`;
		expect(row).toEqual({ can_read: true, more_than_read: false, can_create_in_public: false, memberships: 0 });
	});
});
