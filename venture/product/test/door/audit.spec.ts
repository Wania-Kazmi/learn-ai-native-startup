// The door's evidence, the worker's record and the tenant walls, in the database itself (spec.md,
// sections 6, 7 and 8.2). The app connects as ledger_app, which owns no table and can't bypass
// row-level security. These tests ask the database, not the code, so a forgotten filter in the code
// can't hide a gap. Test 6 of test/week-worker.spec.ts checks the walls again with real rows in
// every table, after a full week.
import { describe, expect, it } from "vitest";
import { asApp, asOwner, companyTables, publicTables, seedCompany, SHARED_TABLES } from "../helpers/db";

const EVIDENCE = ["door_decisions", "door_intents", "door_outcomes"];
// The worker's record, kept as it happened: the app only adds to it (spec.md, section 7).
const WORKER_RECORD = ["assignments", "worker_steps", "worker_outcomes"];
// What the app may only read: who may do what, each company's settings, and the releases, which only
// a migration changes.
const ONLY_READ = ["members", "company_settings", "releases"];

async function privilegesOf(table: string) {
	return asOwner(async (client) => {
		const result = await client.query(
			`select has_table_privilege('ledger_app', $1, 'SELECT') as select,
			 has_table_privilege('ledger_app', $1, 'INSERT') as insert,
			 has_table_privilege('ledger_app', $1, 'UPDATE') as update,
			 has_table_privilege('ledger_app', $1, 'DELETE') as delete,
			 has_table_privilege('ledger_app', $1, 'TRUNCATE') as truncate`,
			[`public.${table}`],
		);
		return result.rows[0] as Record<"select" | "insert" | "update" | "delete" | "truncate", boolean>;
	});
}

describe("the door's evidence and the worker's record (spec.md, sections 6 and 7)", () => {
	it.each([...EVIDENCE, ...WORKER_RECORD])("DSOR-AUD-04a: the app may read and add rows of %s, and never change, delete or empty them", async (table) => {
		expect(await privilegesOf(table)).toEqual({ select: true, insert: true, update: false, delete: false, truncate: false });
		const company = await seedCompany();
		await expect(asApp(company, (client) => client.query(`update ${table} set company = company`))).rejects.toThrow(/permission denied/);
		await expect(asApp(company, (client) => client.query(`delete from ${table}`))).rejects.toThrow(/permission denied/);
		await expect(asApp(company, (client) => client.query(`truncate ${table}`))).rejects.toThrow(/permission denied/);
	});
});

describe("who may do what, each company's settings and the releases (spec.md, sections 6 and 7)", () => {
	it.each(ONLY_READ)("the app may only read %s", async (table) => {
		expect(await privilegesOf(table)).toEqual({ select: true, insert: false, update: false, delete: false, truncate: false });
	});

	it("the app can't change who may do what, a company's settings or a release: only I do, by migration, until step 20", async () => {
		const company = await seedCompany();
		const attempts = [
			"insert into members (company, principal, role, active) values ($1, 'founder:someone', 'founder', true)",
			"update members set active = true where company = $1",
			"delete from members where company = $1",
			"truncate members",
			"insert into company_settings (company, adapter, currency) values ($1 || '-copy', 'native-neon', 'PKR')",
			"update company_settings set adapter = 'native-neon' where company = $1",
			"delete from company_settings where company = $1",
			"truncate company_settings",
			"insert into releases (id, model, prompt, prompt_sha256, tools) values ('week-worker.v9', 'a model', 'a prompt', 'made-up', '{}')",
			"update releases set model = 'another model'",
			"delete from releases",
			"truncate releases",
		];
		for (const sql of attempts) {
			await expect(asApp(company, (client) => client.query(sql, sql.includes("$1") ? [company] : [])), sql).rejects.toThrow(/permission denied/);
		}
	});

	it("every company starts on the worker's first release, which the app can read", async () => {
		const company = await seedCompany();
		const seen = await asApp(company, async (client) => {
			const settings = await client.query("select release from company_settings where company = $1", [company]);
			const releases = await client.query("select id from releases where id = 'week-worker.v1'");
			return { release: (settings.rows[0] as { release?: string } | undefined)?.release, releases: releases.rows.length };
		});
		expect(seen).toEqual({ release: "week-worker.v1", releases: 1 });
	});
});

describe("tenant walls in every table (spec.md, section 6)", () => {
	it("every table holds one company's rows, except the releases every company shares", async () => {
		const all = await publicTables();
		const withCompany = await companyTables();
		expect(all.filter((table) => !withCompany.includes(table)).sort()).toEqual([...SHARED_TABLES].sort());
		expect(withCompany).toEqual(
			expect.arrayContaining(["company_settings", "members", ...EVIDENCE, ...WORKER_RECORD, "approvals", "questions", "readings"]),
		);
	});

	it("every table that holds a company's rows has forced row-level security, and every policy admits only the company the transaction is set to", async () => {
		const tables = await companyTables();
		// First, that the check can see what it guards: the tables every company's rows live in.
		expect(tables).toEqual(expect.arrayContaining([...EVIDENCE, ...WORKER_RECORD, "members", "company_settings"]));
		const rows = await asOwner(async (client) => {
			const result = await client.query(
				`select c.relname as name, c.relrowsecurity as enabled, c.relforcerowsecurity as forced
				 from pg_class c join pg_namespace n on n.oid = c.relnamespace
				 where n.nspname = 'public' and c.relname = any($1::text[]) order by c.relname`,
				[tables],
			);
			return result.rows as { name: string; enabled: boolean; forced: boolean }[];
		});
		const policies = await asOwner(async (client) => {
			const result = await client.query("select tablename, policyname, qual, with_check from pg_policies where schemaname = 'public'");
			return result.rows as { tablename: string; policyname: string; qual: string | null; with_check: string | null }[];
		});
		expect(rows.map((row) => row.name)).toEqual([...tables].sort());
		for (const row of rows) {
			expect(row, row.name).toMatchObject({ enabled: true, forced: true });
			const own = policies.filter((policy) => policy.tablename === row.name);
			expect(own.length, row.name).toBeGreaterThan(0);
			for (const policy of own) {
				const expressions = [policy.qual, policy.with_check].filter((expression): expression is string => expression !== null);
				expect(expressions.length, `${row.name}: ${policy.policyname}`).toBeGreaterThan(0);
				for (const expression of expressions) {
					expect(expression, `${row.name}: ${policy.policyname}`).toMatch(/\bcompany\b/);
					expect(expression, `${row.name}: ${policy.policyname}`).toMatch(/current_setting\('app\.company_id'/);
				}
			}
		}
	});

	it("the app's role owns no table, isn't a superuser and can't bypass row-level security", async () => {
		const role = await asOwner(async (client) => {
			const result = await client.query(
				`select rolsuper, rolbypassrls,
				 (select count(*)::int from pg_tables where tableowner = 'ledger_app') as owned
				 from pg_roles where rolname = 'ledger_app'`,
			);
			return result.rows[0] as { rolsuper: boolean; rolbypassrls: boolean; owned: number } | undefined;
		});
		expect(role).toEqual({ rolsuper: false, rolbypassrls: false, owned: 0 });
		// And the door's evidence exists for it to add to: this test needs the tables too.
		expect(await privilegesOf("door_decisions")).toMatchObject({ insert: true, update: false });
	});

	it("DSOR-TEN-02b: the app sees none of a company's rows while it acts for another company, or for none", async () => {
		const company = await seedCompany();
		const other = await seedCompany();
		for (const table of await companyTables()) {
			const seenByOther = await asApp(other, (client) => client.query(`select count(*)::int as n from ${table} where company = $1`, [company]));
			const seenByNone = await asApp(undefined, (client) => client.query(`select count(*)::int as n from ${table}`));
			expect((seenByOther.rows[0] as { n: number }).n, table).toBe(0);
			expect((seenByNone.rows[0] as { n: number }).n, table).toBe(0);
		}
		// And acting for itself, the company sees its own settings: the queries above can see rows.
		const own = await asApp(company, (client) => client.query("select count(*)::int as n from company_settings"));
		expect((own.rows[0] as { n: number }).n).toBe(1);
	});
});
