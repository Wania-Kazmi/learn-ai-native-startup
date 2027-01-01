// Ledger Desk's database on Neon's dev branch (step 18; spec.md, section 6). Four npm scripts, which
// I (the founder) run on my Mac, never the Worker or the tests:
//
//   npm run db:roles      makes ledger_owner and ledger_app with SQL, each with a password made here
//                         at random, and writes their connection strings into the git-ignored files.
//   npm run db:migrate    applies migrations/*.sql in name order, as ledger_owner, each file once,
//                         with its record in the file's own transaction.
//   npm run db:seed-demo  applies scripts/seed-demo-builder.sql, as ledger_owner (the dev branch only):
//                         demo-builder and, from step 19, demo-process.
//   npm run db:check      checks, as ledger_app, that the walls hold. Nothing it writes is kept.
//
// The roles are made with SQL, as in step 5, because neondb_owner, and every role made in Neon's
// Console or by its CLI or API, can skip row-level security even when it is forced.
//   ledger_owner  owns the tables. Only db:migrate and db:seed-demo use it, on this Mac; never deployed.
//                 Forced row-level security binds it too: a migration that changes a company's rows
//                 must first set the company, as the seed does. The tests apply the migrations as a
//                 superuser, which skips row-level security, so they can't show that.
//   ledger_app    the Worker's role. It owns no table, and row-level security always applies to it.
//
// No secret is ever printed: the passwords are sent as settings of one transaction, so no
// statement's text holds them, and every error is printed as its code and message only, with
// anything that looks like a connection string or a password hidden.
//
// Where each connection is kept (git-ignored files, which nobody opens in a chat or pastes anywhere):
//   .env.local  NEON_ADMIN_DATABASE_URL: Neon's admin role (neondb_owner), for db:roles only.
//               OWNER_DATABASE_URL: ledger_owner, for db:migrate and db:seed-demo only.
//               Wrangler and cf dev ignore this file while .dev.vars exists, so the Worker never
//               sees either.
//   .dev.vars   DATABASE_URL: ledger_app, the direct connection (not the pooled one, whose host has
//               "-pooler"): the door holds each command's claim with a lock on its own connection.
//               APPROVAL_SECRET: signs our reviewer's links; made here once, if it isn't there yet.
//               BETTER_AUTH_SECRET (from step 20): signs the session cookies; made here once too.
//
// db:roles finds Neon's admin connection in .env.local (NEON_ADMIN_DATABASE_URL, or
// DATABASE_URL_UNPOOLED, which `npx neon@latest env pull` writes there), or else in .dev.vars,
// where step 16 put the dev branch's DATABASE_URL. It moves that one out of .dev.vars into
// .env.local, so the Worker's own file holds only the Worker's role. Run again, it gives both roles
// new passwords and leaves APPROVAL_SECRET and BETTER_AUTH_SECRET as they are.
//
// Each command can be run again, and all but db:roles change nothing the second time: db:migrate skips
// what it applied, db:seed-demo changes nothing, and db:check keeps nothing. db:roles gives new
// passwords each time and writes them down on this Mac only. The online test version (staging) uses
// ledger_app on this same branch, with a secret of its own, so after db:roles it can't reach its
// records until I set that secret again (it says so as soon as the new passwords count).
import { createHash, randomBytes } from "node:crypto";
import { chmodSync, existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { Client } from "@neondatabase/serverless";

const ROOT = new URL("../", import.meta.url);
const ENV_LOCAL = new URL(".env.local", ROOT);
const DEV_VARS = new URL(".dev.vars", ROOT);
const MIGRATIONS = new URL("migrations/", ROOT);
const SEED = new URL("scripts/seed-demo-builder.sql", ROOT);

const OWNER = "ledger_owner";
const APP = "ledger_app";
// Neon's admin pieces that may sit in .dev.vars after a pull into it. The Worker needs none of them.
const ADMIN_KEYS = /^(DATABASE_URL_UNPOOLED|PG[A-Z_]*|POSTGRES_[A-Z_]*)$/;

const secrets: string[] = [];

// Hides anything that looks like a connection string or a password before it is printed.
function hide(text: unknown): string {
	let out = String(text)
		.replace(/postgres(?:ql)?:\/\/\S+/gi, "<connection string hidden>")
		.replace(/npg_\S+/g, "<password hidden>");
	for (const secret of secrets) out = out.split(secret).join("<secret hidden>");
	return out;
}

// An error as its code and message, with secrets hidden. A connection that fails before Postgres
// answers (a WebSocket error) has no message, so it is named instead.
function describe(error: unknown): string {
	const code = (error as { code?: unknown } | null)?.code;
	const message = (error as { message?: unknown } | null)?.message;
	const text =
		typeof message === "string" && message !== ""
			? message
			: `the database couldn't be reached (${(error as object | null)?.constructor?.name ?? typeof error}, with no message)`;
	return hide(code ? `${String(code)} ${text}` : text);
}

function fail(message: string): never {
	throw new Error(message);
}

// --- The git-ignored files, read and changed line by line --------------------------------------

interface EnvFile {
	lines: string[];
	values: Map<string, string>;
	// How many lines set each key.
	counts: Map<string, number>;
}

const KEY_LINE = /^\s*(?:export\s+)?([\w.-]+)\s*=\s*(.*)$/;

// Read as Wrangler reads .dev.vars (with dotenv), so this script sees what the Worker sees: a later
// line with the same key wins, a value in quotes is taken whole, and an unquoted value ends where a
// "#" starts a comment.
function readEnv(file: URL): EnvFile {
	const lines = existsSync(file) ? readFileSync(file, "utf8").split(/\r?\n/) : [];
	const values = new Map<string, string>();
	const counts = new Map<string, number>();
	for (const line of lines) {
		const match = KEY_LINE.exec(line);
		if (!match) continue;
		const [, key = "", raw = ""] = match;
		const quoted = /^(['"`])(.*)\1\s*(?:#.*)?$/.exec(raw);
		values.set(key, quoted ? (quoted[2] ?? "") : (raw.split("#")[0] ?? "").trim());
		counts.set(key, (counts.get(key) ?? 0) + 1);
	}
	return { lines, values, counts };
}

// Sets some keys and removes others, keeping every other line as it was, and the file readable by
// me only. Says which keys it set and removed: names only, never a value.
function writeEnv(file: URL, header: string[], set: Record<string, string>, remove: (key: string) => boolean = () => false): string[] {
	const { lines } = readEnv(file);
	const done = new Set<string>();
	const removed: string[] = [];
	const out: string[] = [];
	for (const line of lines) {
		const key = KEY_LINE.exec(line)?.[1];
		if (key !== undefined && key in set) {
			if (!done.has(key)) out.push(`${key}=${set[key]}`);
			done.add(key);
		} else if (key !== undefined && remove(key)) {
			removed.push(key);
		} else {
			out.push(line);
		}
	}
	while (out.length > 0 && out[out.length - 1] === "") out.pop();
	if (lines.length === 0) out.push(...header);
	for (const [key, value] of Object.entries(set)) if (!done.has(key)) out.push(`${key}=${value}`);
	writeFileSync(file, `${out.join("\n")}\n`, { mode: 0o600 });
	chmodSync(file, 0o600);
	return removed;
}

// --- Connections ------------------------------------------------------------------------------

// The direct connection of a Neon connection string: its host without "-pooler".
function direct(url: string): string {
	const parsed = new URL(url);
	parsed.hostname = parsed.hostname.replace(/^([^.]+)-pooler\./, "$1.");
	return parsed.toString();
}

function as(url: string, role: string, password: string): string {
	const parsed = new URL(url);
	parsed.username = role;
	parsed.password = password;
	return parsed.toString();
}

async function connect(url: string): Promise<Client> {
	const client = new Client(url);
	// A connection that drops also fails the statement that is running, which reports it, with its
	// secrets hidden. Without this listener, the drop would stop the script with a raw stack trace.
	client.on("error", () => undefined);
	await client.connect();
	return client;
}

async function withClient<T>(url: string, work: (client: Client) => Promise<T>): Promise<T> {
	const client = await connect(url);
	try {
		return await work(client);
	} finally {
		await client.end();
	}
}

// --- npm run db:roles --------------------------------------------------------------------------

async function adminConnection(): Promise<string> {
	const local = readEnv(ENV_LOCAL).values;
	const vars = readEnv(DEV_VARS).values;
	const sources: [string, string | undefined][] = [
		[".env.local NEON_ADMIN_DATABASE_URL", local.get("NEON_ADMIN_DATABASE_URL")],
		[".env.local DATABASE_URL_UNPOOLED", local.get("DATABASE_URL_UNPOOLED")],
		[".dev.vars DATABASE_URL_UNPOOLED", vars.get("DATABASE_URL_UNPOOLED")],
		[".dev.vars DATABASE_URL", vars.get("DATABASE_URL")],
	];
	const tried: string[] = [];
	for (const [source, value] of sources) {
		if (!value) continue;
		const url = direct(value);
		try {
			const row = await withClient(url, async (client) => {
				const { rows } = await client.query<{ role: string; createrole: boolean }>(
					"select current_user as role, rolcreaterole as createrole from pg_roles where rolname = current_user",
				);
				return rows[0];
			});
			if (row !== undefined && row.createrole && row.role !== OWNER && row.role !== APP) {
				console.log(`Neon's admin connection: ${source}.`);
				return url;
			}
			tried.push(`${source} connects as ${row?.role}, which can't make roles`);
		} catch (error) {
			tried.push(`${source}: ${describe(error)}`);
		}
	}
	return fail(
		`No connection that can make roles was found${tried.length > 0 ? ` (${tried.join("; ")})` : ""}. In this folder, run ` +
			"`npx neon@latest env pull` (it writes Neon's admin connection for the dev branch into .env.local), then run npm run db:roles again.",
	);
}

const ROLES_SQL = `DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_roles WHERE rolname = '${OWNER}') THEN
    EXECUTE format('ALTER ROLE ${OWNER} LOGIN NOBYPASSRLS PASSWORD %L', current_setting('ledger.owner_password'));
  ELSE
    EXECUTE format('CREATE ROLE ${OWNER} LOGIN NOBYPASSRLS PASSWORD %L', current_setting('ledger.owner_password'));
  END IF;
  IF EXISTS (SELECT FROM pg_roles WHERE rolname = '${APP}') THEN
    EXECUTE format('ALTER ROLE ${APP} LOGIN NOBYPASSRLS PASSWORD %L', current_setting('ledger.app_password'));
  ELSE
    EXECUTE format('CREATE ROLE ${APP} LOGIN NOBYPASSRLS PASSWORD %L', current_setting('ledger.app_password'));
  END IF;
END $$`;

async function roles(): Promise<void> {
	const admin = await adminConnection();
	const passwords = { owner: randomBytes(32).toString("base64url"), app: randomBytes(32).toString("base64url") };
	secrets.push(passwords.owner, passwords.app);
	const owner = as(admin, OWNER, passwords.owner);
	const app = as(admin, APP, passwords.app);
	await withClient(admin, async (client) => {
		const { rows } = await client.query<{ role: string }>("select current_user as role");
		console.log(`Neon's admin connection connects as ${rows[0]?.role}.`);
		await client.query("begin");
		try {
			await client.query("select set_config('ledger.owner_password', $1, true)", [passwords.owner]);
			await client.query("select set_config('ledger.app_password', $1, true)", [passwords.app]);
			await client.query(ROLES_SQL);
			// The owner may make the tables in public; the app may not. The record of which migrations
			// ran is kept apart, in ledger_meta, which the app can't see.
			await client.query(`grant create on schema public to ${OWNER}`);
			// From step 20: the owner may make a schema in this database, for Better Auth's own tables,
			// `auth` (migrations/0004_customer_door.sql). The app may not.
			await client.query(`DO $$ BEGIN EXECUTE format('GRANT CREATE ON DATABASE %I TO ${OWNER}', current_database()); END $$`);
			await client.query("create schema if not exists ledger_meta");
			await client.query(`grant usage, create on schema ledger_meta to ${OWNER}`);
			await client.query("commit");
		} catch (error) {
			await client.query("rollback").catch(() => undefined);
			throw error;
		}
		// The new passwords count from the commit: they are written down at once, before anything
		// else (ending this connection, the time limit, Ctrl-C) can stop the script.
		console.log(`Made ${OWNER} and ${APP} with SQL (or gave them new passwords).`);
		writeConnections(admin, owner, app);
		// Said at once too, so that a check below that fails can't hide it.
		console.log(
			`Now the online test version (staging) can't reach its records: it uses ${APP} too, with the old password. ` +
				"Set its DATABASE_URL again, to the new value in .dev.vars, in a separate Terminal window. This asks for the value: " +
				"CLOUDFLARE_ACCOUNT_ID=<account id> npx cf workers secrets update DATABASE_URL --worker ledger-desk-staging --type secret_text",
		);
	});

	for (const [name, url] of [
		["OWNER_DATABASE_URL", owner],
		["DATABASE_URL", app],
	] as const) {
		const row = await withClient(url, async (client) => {
			const { rows } = await client.query<{ role: string; skips: boolean }>(
				"select current_user as role, rolbypassrls or rolsuper as skips from pg_roles where rolname = current_user",
			);
			return rows[0];
		});
		console.log(`${name} connects as ${row?.role}. Can skip row-level security: ${row?.skips}.`);
	}
}

function writeConnections(admin: string, owner: string, app: string): void {
	writeEnv(
		ENV_LOCAL,
		[
			"# Git-ignored: never commit it, open it in a chat or paste it anywhere. Wrangler and cf dev",
			"# ignore it while .dev.vars exists, so the Worker never sees these.",
		],
		{ NEON_ADMIN_DATABASE_URL: admin, OWNER_DATABASE_URL: owner },
	);
	console.log(`Wrote .env.local: NEON_ADMIN_DATABASE_URL (Neon's admin role) and OWNER_DATABASE_URL (${OWNER}).`);

	// The secrets made here once each, if they aren't there yet: APPROVAL_SECRET (step 18) signs our
	// reviewer's links, and BETTER_AUTH_SECRET (step 20) signs the session cookies.
	const kept = readEnv(DEV_VARS).values;
	const made: Record<string, string> = {};
	for (const name of ["APPROVAL_SECRET", "BETTER_AUTH_SECRET"]) {
		if (kept.get(name)) continue;
		made[name] = randomBytes(32).toString("base64url");
		secrets.push(made[name]);
	}
	const removed = writeEnv(
		DEV_VARS,
		["# Git-ignored: never commit it, open it in a chat or paste it anywhere. The names are in .dev.vars.example."],
		{ DATABASE_URL: app, ...made },
		(key) => ADMIN_KEYS.test(key),
	);
	const newNames = Object.keys(made);
	console.log(
		`Wrote .dev.vars: DATABASE_URL (${APP}, direct)` +
			(newNames.length > 0 ? `, and a new ${newNames.join(" and a new ")}.` : ", and kept APPROVAL_SECRET and BETTER_AUTH_SECRET as they were.") +
			(removed.length > 0 ? ` Removed from it, because the Worker needs none of Neon's admin keys: ${removed.join(", ")}.` : ""),
	);
}

// --- npm run db:migrate and npm run db:seed-demo -----------------------------------------------

function ownerConnection(): string {
	const url = readEnv(ENV_LOCAL).values.get("OWNER_DATABASE_URL");
	return url ? url : fail("OWNER_DATABASE_URL is missing from .env.local. Run npm run db:roles first.");
}

// A migration is one transaction, from its begin; to its commit;. Its record is put inside that
// transaction, just before the commit, so the file and its record are applied together or not at
// all: a run stopped halfway can always be run again.
function withRecord(file: string, text: string, sha256: string): string {
	if (!/^\d{4}_[a-z0-9_]+\.sql$/.test(file)) fail(`${file}: a migration's name is four digits, an underscore and lowercase words, such as 0001_week_worker.sql.`);
	const lines = text.split("\n");
	const code = lines.map((line) => line.trim().toLowerCase()).filter((line) => line !== "" && !line.startsWith("--"));
	let commit = lines.length - 1;
	while (commit >= 0 && lines[commit]?.trim().toLowerCase() !== "commit;") commit--;
	if (code[0] !== "begin;" || code[code.length - 1] !== "commit;" || commit < 0) {
		fail(`${file} must start with begin; and end with commit;, so that it applies whole, with its record.`);
	}
	lines.splice(commit, 0, `insert into ledger_meta.applied_migrations (file, sha256) values ('${file}', '${sha256}');`);
	return lines.join("\n");
}

async function migrate(): Promise<void> {
	const files = readdirSync(MIGRATIONS)
		.filter((name) => name.endsWith(".sql"))
		.sort();
	await withClient(ownerConnection(), async (client) => {
		await client.query(
			"create table if not exists ledger_meta.applied_migrations (file text primary key, sha256 text not null, applied_at timestamptz not null default now())",
		);
		for (const file of files) {
			const text = readFileSync(new URL(file, MIGRATIONS), "utf8");
			const sha256 = createHash("sha256").update(text).digest("hex");
			const { rows } = await client.query<{ sha256: string }>("select sha256 from ledger_meta.applied_migrations where file = $1", [file]);
			const applied = rows[0];
			if (applied !== undefined) {
				if (applied.sha256 !== sha256) fail(`${file} changed after it was applied. Write a new migration instead.`);
				console.log(`${file}: already applied.`);
				continue;
			}
			await client.query(withRecord(file, text, sha256));
			console.log(`${file}: applied.`);
		}
	});
}

async function seedDemo(): Promise<void> {
	await withClient(ownerConnection(), async (client) => {
		await client.query(readFileSync(SEED, "utf8"));
		// demo-process, from step 19, for npm run week:run.
		for (const company of ["demo-builder", "demo-process"]) {
			await client.query("begin");
			try {
				await client.query("select set_config('app.company_id', $1, true)", [company]);
				const { rows } = await client.query<{ members: number }>("select count(*)::int as members from members");
				console.log(`${company} (made-up): its settings and ${rows[0]?.members} members are in. Run again, it changes nothing.`);
			} finally {
				await client.query("rollback");
			}
		}
	});
}

// --- npm run db:check --------------------------------------------------------------------------

async function check(): Promise<void> {
	const vars = readEnv(DEV_VARS);
	const url = vars.values.get("DATABASE_URL") || fail("DATABASE_URL is missing from .dev.vars. Run npm run db:roles first.");
	let failed = 0;
	const result = (ok: boolean, what: string) => {
		if (!ok) failed++;
		console.log(`${ok ? "PASS" : "FAIL"}  ${what}`);
	};
	// The Worker uses the last DATABASE_URL line, and so does every check below.
	const lines = vars.counts.get("DATABASE_URL") ?? 0;
	result(lines === 1, `.dev.vars has one DATABASE_URL line (it has ${lines}; the Worker uses the last)`);
	// Runs `work` as one company in a transaction that is always rolled back, so nothing stays.
	const asCompany = async <T>(client: Client, company: string, work: () => Promise<T>): Promise<T> => {
		await client.query("begin");
		try {
			await client.query("select set_config('app.company_id', $1, true)", [company]);
			return await work();
		} finally {
			await client.query("rollback");
		}
	};
	// The Postgres error code of a statement that must fail, or "none" if it ran.
	const codeOf = async (client: Client, company: string, sql: string, params: unknown[] = []) =>
		asCompany(client, company, async () => {
			try {
				await client.query(sql, params);
				return "none";
			} catch (error) {
				return String((error as { code?: unknown }).code ?? "unknown");
			}
		});
	const other = "co-wall-check"; // made up: no such company exists

	await withClient(url, async (client) => {
		const count = async (table: string) => Number((await client.query<{ n: number }>(`select count(*)::int as n from ${table}`)).rows[0]?.n);
		const { rows: me } = await client.query<{ role: string; superuser: boolean; bypassrls: boolean; owned: number }>(
			"select current_user as role, rolsuper as superuser, rolbypassrls as bypassrls, (select count(*)::int from pg_tables where tableowner = current_user) as owned from pg_roles where rolname = current_user",
		);
		result(me[0]?.role === APP, `DATABASE_URL connects as ${APP} (it connects as ${me[0]?.role})`);
		result(me[0]?.superuser === false && me[0]?.bypassrls === false, `${APP} isn't a superuser and can't skip row-level security`);
		result(me[0]?.owned === 0, `${APP} owns no table`);

		const { rows: tables } = await client.query<{ name: string; rls: boolean; forced: boolean; company: boolean }>(
			`select c.relname as name, c.relrowsecurity as rls, c.relforcerowsecurity as forced,
			        exists (select from information_schema.columns k where k.table_schema = 'public' and k.table_name = c.relname and k.column_name = 'company') as company
			 from pg_class c join pg_namespace n on n.oid = c.relnamespace
			 where n.nspname = 'public' and c.relkind = 'r' order by c.relname`,
		);
		// Every table the migrations make must be there before anything else is checked.
		const made = readdirSync(MIGRATIONS)
			.filter((name) => name.endsWith(".sql"))
			.flatMap((name) => [...readFileSync(new URL(name, MIGRATIONS), "utf8").matchAll(/^create table (?:if not exists )?((?:[a-z_]+\.)?"?[a-z_]+"?)/gim)].map((match) => (match[1] ?? "").replaceAll('"', "")));
		// The sign-in tables are in a schema of their own, auth (migration 0004).
		const { rows: signIn } = await client.query<{ name: string }>("select 'auth.' || c.relname as name from pg_class c join pg_namespace n on n.oid = c.relnamespace where n.nspname = 'auth' and c.relkind = 'r'");
		const missing = made.filter((name) => ![...tables, ...signIn].some((table) => table.name === name));
		result(missing.length === 0, `the dev branch has every table the migrations make (${made.length - missing.length} of ${made.length})`);
		if (missing.length > 0) fail("Stopped: run npm run db:migrate, then npm run db:seed-demo, then this check again.");
		const companyTables = tables.filter((table) => table.name !== "releases");
		result(
			companyTables.length > 0 && companyTables.every((table) => table.company && table.rls && table.forced),
			`every table but releases has a company column and forced row-level security${companyTables
				.filter((table) => !(table.company && table.rls && table.forced))
				.map((table) => ` (not ${table.name})`)
				.join("")}`,
		);
		result(!(await client.query<{ usage: boolean }>("select has_schema_privilege('ledger_meta', 'usage') as usage")).rows[0]?.usage, `${APP} can't see ledger_meta`);
		result((await client.query<{ id: string }>("select id from releases")).rows.some((row) => row.id === "week-worker.v1"), "the worker's first release is there");

		result((await count("members")) === 0 && (await count("company_settings")) === 0, "with no company set, it sees no company's rows");
		const demo = await asCompany(client, "demo-builder", async () => ({
			// The four seeded ones: people invited while trying the pages may have joined them.
			members: Number((await client.query<{ n: number }>("select count(*)::int as n from members where principal in ('builder:demo', 'agent:week-worker', 'reviewer:demo', 'founder:demo')")).rows[0]?.n),
			settings: (await client.query<{ adapter: string; currency: string }>("select adapter, currency from company_settings")).rows,
		}));
		result(demo.members === 4, `as demo-builder, it sees its 4 seeded members (it sees ${demo.members})`);
		result(demo.settings.length === 1 && demo.settings[0]?.adapter === "native-neon" && demo.settings[0]?.currency === "PKR", "as demo-builder, it sees its settings: native-neon, PKR");
		const seenByOther = await asCompany(client, other, async () => (await count("members")) + (await count("company_settings")));
		result(seenByOther === 0, "as another company, it sees none of demo-builder's rows");
		const crossWrite = await codeOf(
			client,
			"demo-builder",
			"insert into door_claims (company, principal, operation, idem_key, request_hash) values ($1, 'agent:week-worker', 'wall_check', 'wall-check', 'none')",
			[other],
		);
		result(crossWrite === "42501", `as demo-builder, it can't write a row of another company (refused: ${crossWrite}; rolled back)`);
		const changeMembers = await codeOf(client, "demo-builder", "update members set active = false");
		result(changeMembers === "42501", `it can't change who may do what (refused: ${changeMembers}; rolled back)`);
	});
	if (failed > 0) fail(`${failed} check(s) failed. If demo-builder has no members, run npm run db:seed-demo first.`);
	console.log("Every check passed. Nothing was kept: each write was refused or rolled back.");
}

const commands: Record<string, () => Promise<void>> = { roles, migrate, "seed-demo": seedDemo, check };
const command = commands[process.argv[2] ?? ""];
// A database that never answers stops the script after a minute, instead of leaving it hanging.
setTimeout(() => {
	console.error("Stopped after 60 seconds: the database stopped answering. Run the same command again.");
	process.exit(1);
}, 60_000).unref();
try {
	if (!command) fail(`Say which: ${Object.keys(commands).join(", ")}.`);
	await command();
} catch (error) {
	console.error(`Failed: ${describe(error)}`);
	process.exitCode = 1;
}
// Every connection is ended by now; a socket left open must not keep the script running.
process.exit(process.exitCode ?? 0);
