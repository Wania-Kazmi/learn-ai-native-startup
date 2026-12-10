// Step 5: makes the two roles the wall needs and writes their connection strings into .dev.vars.
// Run it with `npm run db:roles`, after `neon init` (or `npx neon@latest env pull`) wrote .env.local.
//
// .env.local holds Neon's admin connection: DATABASE_URL, the role neondb_owner. That role skips
// row-level security, so it is used here only to make the two roles (migrations/0000_roles.sql),
// and never by the Worker or the tests:
//   toolkit_owner   owns the notes table. Used on this Mac only, for migrations and the wall tests.
//   toolkit_worker  the Worker's role. It can only read notes, and the wall always applies to it.
// Both passwords are made here at random and never printed. cf dev (through Wrangler) and the
// tests read .dev.vars and, while .dev.vars exists, ignore .env.local, so neither the Worker nor
// the tests see Neon's admin connection. The wall test on the Worker's role would catch it.
//
// .dev.vars is never overwritten by accident: to give both roles new passwords and rewrite it,
// run `npm run db:roles -- --replace`.
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";

const DEV_VARS = new URL("../.dev.vars", import.meta.url);
const ROLES_SQL = new URL("../migrations/0000_roles.sql", import.meta.url);
const replace = process.argv.includes("--replace");

// Hides anything that looks like a connection string or a password before printing.
function hideSecrets(text) {
	return String(text)
		.replace(/postgres(?:ql)?:\/\/\S+/gi, "<connection string hidden>")
		.replace(/npg_\S+/g, "<password hidden>");
}

// The admin connection string with another role's name and password in it.
function connectionString(adminUrl, role, password) {
	const url = new URL(adminUrl);
	url.username = role;
	url.password = password;
	return url.toString();
}

async function main() {
	// Neon writes two strings for its admin role: DATABASE_URL through the pooler, for app traffic,
	// and DATABASE_URL_UNPOOLED, direct, which Neon recommends for schema changes. The roles are made
	// over the direct one, toolkit_owner (migrations) gets a direct string, and the Worker's role
	// gets a pooled one.
	const pooledUrl = process.env.DATABASE_URL;
	const adminUrl = process.env.DATABASE_URL_UNPOOLED;
	if (!pooledUrl || !adminUrl) {
		throw new Error(
			"DATABASE_URL or DATABASE_URL_UNPOOLED is missing from .env.local. Run `npx neon@latest env pull` first.",
		);
	}
	if (existsSync(DEV_VARS) && !replace) {
		console.error(
			".dev.vars already exists, so nothing was changed. To give both roles new passwords " +
				"and rewrite it, run: npm run db:roles -- --replace",
		);
		process.exitCode = 1;
		return;
	}

	const admin = neon(adminUrl);
	const [me] = await admin`
		select current_user as role, rolcreaterole from pg_roles where rolname = current_user`;
	console.log(`Neon's admin connection (.env.local) connects as ${me.role}.`);
	if (me.role.startsWith("toolkit_") || !me.rolcreaterole) {
		console.error("Stopped: .env.local must hold Neon's admin connection, a role that can create roles.");
		process.exitCode = 1;
		return;
	}

	const passwords = {
		toolkit_owner: randomBytes(32).toString("base64url"),
		toolkit_worker: randomBytes(32).toString("base64url"),
	};
	const rolesSql = readFileSync(ROLES_SQL, "utf8").trim().replace(/;$/, "");
	await admin.transaction([
		admin`select set_config('toolkit.owner_password', ${passwords.toolkit_owner}, true)`,
		admin`select set_config('toolkit.worker_password', ${passwords.toolkit_worker}, true)`,
		admin.query(rolesSql),
	]);
	console.log("Made toolkit_owner and toolkit_worker with SQL (or gave them new passwords).");

	const workerUrl = connectionString(pooledUrl, "toolkit_worker", passwords.toolkit_worker);
	const ownerUrl = connectionString(adminUrl, "toolkit_owner", passwords.toolkit_owner);
	const file = [
		"# Written by `npm run db:roles`. Git-ignored: never commit it, open it in a chat or paste it anywhere.",
		"# The Worker's role, toolkit_worker: it can only read notes, and row-level security always applies.",
		`DATABASE_URL=${workerUrl}`,
		"# The table owner's role, toolkit_owner: for migrations and the wall tests on this Mac. Never deployed.",
		`OWNER_DATABASE_URL=${ownerUrl}`,
		"",
	].join("\n");
	writeFileSync(DEV_VARS, file, { mode: 0o600 });
	console.log("Wrote .dev.vars: DATABASE_URL (toolkit_worker) and OWNER_DATABASE_URL (toolkit_owner).");

	// Prove each new connection works, and that neither role can skip row-level security.
	for (const [name, url] of [
		["DATABASE_URL", workerUrl],
		["OWNER_DATABASE_URL", ownerUrl],
	]) {
		const sql = neon(url);
		const [row] = await sql`
			select current_user as role, rolbypassrls or rolsuper as skips_rls
			from pg_roles where rolname = current_user`;
		console.log(`${name} connects as ${row.role}. Can skip row-level security: ${row.skips_rls}.`);
	}
}

try {
	await main();
} catch (error) {
	console.error(`Failed: ${hideSecrets(error?.code ? `${error.code} ${error.message}` : error?.message ?? error)}`);
	process.exitCode = 1;
}
