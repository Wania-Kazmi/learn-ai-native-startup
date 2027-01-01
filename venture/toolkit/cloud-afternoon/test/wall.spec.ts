// The wall between companies, tested against the real Neon database.
// They need .dev.vars with DATABASE_URL (toolkit_worker) and OWNER_DATABASE_URL (toolkit_owner),
// and the table made by `npm run db:migrate`. They never print either connection string.
//
// The three wall tests run twice: as the Worker's role, which doesn't own the table, and as
// the owner role, which does. FORCE ROW LEVEL SECURITY only matters for the owner, so when it
// is removed (`npm run db:unforce`) the owner's runs fail and the Worker's still pass.
//
// Added by my co-founder on 11 December 2026, from the review of steps 0 to 6
// (venture/docs/review-steps-00-06.md), at the end of this file:
// - three tests that call the Worker's /rows route itself, end to end;
// - four writes across the wall, tried as each role. Each must be refused or change nothing,
//   and each one is always undone, so no test changes the made-up rows, even without FORCE;
// - a test that an empty company_id is refused, by the rule in migrations/0002_company_id_not_empty.sql.
//   I added the rule with `npm run db:no-empty-company` on 11 December 2026; until then this test
//   was skipped. Since then a missing rule fails it.
import { env, exports } from "cloudflare:workers";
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
	// When the driver can't read an address, its error prints the whole of it, password included. So
	// it is read here first, the way the driver reads it (its scheme, then the rest as a web address),
	// and an address that can't be read is named by its setting only (added 31 December 2026).
	const scheme = URL.canParse(value) ? new URL(value).protocol : "";
	if (!/^postgres(ql)?:$/.test(scheme) || !URL.canParse(`http:${value.slice(scheme.length)}`)) {
		throw new Error(`${name} in .dev.vars isn't a database address the driver can read. It should start with postgresql://. Its value isn't shown.`);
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
		// Through tryWrite, like every write in this file (11 December 2026): even if a wrong grant
		// let the insert through, the row would be undone, never saved.
		const insert = "insert into notes (company_id, body) values ('shop-a', 'should never be saved')";
		expect(await tryWrite(required("DATABASE_URL"), "shop-a", insert)).toMatch(NO_RIGHT_TO_WRITE);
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

// ---------------------------------------------------------------------------------------------
// Everything below was added by my co-founder on 11 December 2026.

// The /rows route itself, end to end. The test calls the Worker the way a browser would, and the
// Worker reads Neon with its own role, DATABASE_URL from .dev.vars. The checks /rows makes before
// it touches the database (no company, a bad company) are in index.spec.ts.
const BASE = "https://toolkit.test";

async function getRows(company: string, askFor?: string): Promise<{ status: number; body: unknown }> {
	required("DATABASE_URL"); // a clear message when .dev.vars is missing, as in the tests above
	const query = askFor === undefined ? "" : `?company=${askFor}`;
	const response = await exports.default.fetch(
		new Request(`${BASE}/rows${query}`, { headers: { "x-company-id": company } }),
	);
	return { status: response.status, body: await response.json() };
}

describe("/rows, end to end, against Neon", () => {
	it("as shop A, returns only shop A's rows", async () => {
		expect(await getRows("shop-a")).toEqual({
			status: 200,
			body: {
				company: "shop-a",
				asked_for: null,
				rows: [
					{ company_id: "shop-a", body: "Bought paper bags" },
					{ company_id: "shop-a", body: "Paid the electricity bill" },
				],
			},
		});
	});

	it("as shop B, returns only shop B's rows, so the header decides whose rows come back", async () => {
		expect(await getRows("shop-b")).toEqual({
			status: 200,
			body: {
				company: "shop-b",
				asked_for: null,
				rows: [
					{ company_id: "shop-b", body: "Bought price labels" },
					{ company_id: "shop-b", body: "Paid for the delivery van's fuel" },
				],
			},
		});
	});

	it("as shop A, asking for shop B's rows returns none", async () => {
		expect(await getRows("shop-a", "shop-b")).toEqual({
			status: 200,
			body: { company: "shop-a", asked_for: "shop-b", rows: [] },
		});
	});
});

// Writing across the wall. Each write runs with shop A set for the transaction, as every query
// in the product will, and tries to reach shop B's rows.
//
// tryWrite runs the write inside a DO block that always ends with an error, so the transaction
// is rolled back whatever happened. These tests never change the made-up rows, even while FORCE
// is removed (npm run db:unforce). It answers with the database's message: a refusal, or, when
// the write went through, how many rows it changed before it was undone.
async function tryWrite(url: string, company: string, write: string): Promise<string> {
	const sql = neon(url);
	try {
		await sql.transaction([
			sql`select set_config('app.company_id', ${company}, true)`,
			sql.query(`do $$
				declare rows_changed int;
				begin
					${write};
					get diagnostics rows_changed = row_count;
					raise exception 'changed % rows, then undone on purpose', rows_changed;
				end $$`),
		]);
	} catch (error) {
		return (error as Error).message;
	}
	throw new Error("The write was saved. tryWrite should always undo it.");
}

// The Worker's role may only read, so the database refuses every write outright.
const NO_RIGHT_TO_WRITE = /permission denied for table notes/;
// The owner may write, so the policy is what stops it. WITH CHECK refuses a new or changed row
// for another company.
const REFUSED_BY_POLICY = /new row violates row-level security policy/;
// USING hides shop B's rows from shop A, so a change or a delete finds no row to touch.
const NOTHING_CHANGED = /changed 0 rows, then undone on purpose/;

const WRITES = [
	{
		what: "add a row for shop B",
		write: "insert into notes (company_id, body) values ('shop-b', 'written by shop A')",
		asOwner: REFUSED_BY_POLICY,
	},
	{
		what: "change shop B's rows",
		write: "update notes set body = 'changed by shop A' where company_id = 'shop-b'",
		asOwner: NOTHING_CHANGED,
	},
	{
		what: "move its own rows to shop B",
		write: "update notes set company_id = 'shop-b' where company_id = 'shop-a'",
		asOwner: REFUSED_BY_POLICY,
	},
	{
		what: "delete shop B's rows",
		write: "delete from notes where company_id = 'shop-b'",
		asOwner: NOTHING_CHANGED,
	},
];

describe("writing across the wall, as the Worker's role, toolkit_worker", () => {
	for (const { what, write } of WRITES) {
		it(`shop A can't ${what}`, async () => {
			expect(await tryWrite(required("DATABASE_URL"), "shop-a", write)).toMatch(NO_RIGHT_TO_WRITE);
		});
	}
});

// When FORCE is removed, these four fail, because the policy no longer holds for the owner,
// and the Worker's four still pass. Nothing is saved either way.
describe("writing across the wall, as the owner role, toolkit_owner", () => {
	for (const { what, write, asOwner } of WRITES) {
		it(`shop A can't ${what}`, async () => {
			expect(await tryWrite(required("OWNER_DATABASE_URL"), "shop-a", write)).toMatch(asOwner);
		});
	}
});

// The rule in migrations/0002_company_id_not_empty.sql. It changes the live database, so I added it
// myself, with npm run db:no-empty-company, on 11 December 2026. Until then this test was skipped.
// Now a missing rule fails it, with this message. Without .dev.vars it fails like the tests above.
const RULE_MISSING =
	"notes doesn't refuse an empty company_id: the rule notes_company_id_not_empty is missing. " +
	"Add it with npm run db:no-empty-company (npm run db:migrate adds it to a table it creates).";

describe("an empty company_id is ruled out", () => {
	it("the owner role can't add a row whose company_id is empty or only spaces", async () => {
		const sql = neon(required("DATABASE_URL"));
		const rules = await sql`
			select conname from pg_constraint
			where conrelid = 'public.notes'::regclass and conname = 'notes_company_id_not_empty'`;
		expect(rules.length, RULE_MISSING).toBe(1);
		for (const blank of ["", "   "]) {
			// The blank company is also the one set for the transaction, so the policy lets the row
			// through, and the rule is what must refuse it.
			const answer = await tryWrite(
				required("OWNER_DATABASE_URL"),
				blank,
				"insert into notes (company_id, body) values (current_setting('app.company_id'), 'a row with no company')",
			);
			expect(answer, `company_id ${JSON.stringify(blank)}`).toMatch(
				/violates check constraint "notes_company_id_not_empty"/,
			);
		}
	});
});
