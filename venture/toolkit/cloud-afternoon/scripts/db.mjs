// Step 5's database helper. It runs on this Mac with Node, never in the Worker:
//   npm run db:check     which role each connection string uses, and how the table is set up
//   npm run db:migrate   create the notes table as toolkit_owner, with the rule that company_id
//                        can't be empty, then add the made-up rows
//   npm run db:unforce   remove FORCE ROW LEVEL SECURITY, only to watch the tests fail
//   npm run db:force     put FORCE ROW LEVEL SECURITY back
// Each one reads DATABASE_URL (toolkit_worker) and OWNER_DATABASE_URL (toolkit_owner) from
// .dev.vars, through `node --env-file=.dev.vars`, and never prints either of them.
import { readFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";

const OWNER_ROLE = "toolkit_owner";
const WORKER_ROLE = "toolkit_worker";

// Made-up rows for two made-up shops. No real business, person or amount.
const MADE_UP_ROWS = {
	"shop-a": ["Bought paper bags", "Paid the electricity bill"],
	"shop-b": ["Bought price labels", "Paid for the delivery van's fuel"],
};

function connect(name) {
	const url = process.env[name];
	if (!url) {
		throw new Error(`${name} is missing. Put it in .dev.vars (see .dev.vars.example).`);
	}
	return neon(url);
}

// Hides anything that looks like a connection string or a Neon password before printing.
function hideSecrets(text) {
	return String(text)
		.replace(/postgres(?:ql)?:\/\/\S+/gi, "<connection string hidden>")
		.replace(/npg_\S+/g, "<password hidden>");
}

async function whoAmI(sql) {
	const [row] = await sql`
		select current_user as role, r.rolbypassrls or r.rolsuper as skips_rls
		from pg_roles r where r.rolname = current_user`;
	return row;
}

async function notesTable(sql) {
	const [row] = await sql`
		select pg_get_userbyid(c.relowner) as owner,
		       c.relrowsecurity as rls_on,
		       c.relforcerowsecurity as rls_forced
		from pg_class c join pg_namespace n on n.oid = c.relnamespace
		where n.nspname = 'public' and c.relname = 'notes'`;
	return row ?? null;
}

// Connects with both strings and refuses to go on unless each is the role it should be.
async function checkedRoles() {
	const owner = connect("OWNER_DATABASE_URL");
	const worker = connect("DATABASE_URL");
	const o = await whoAmI(owner);
	const w = await whoAmI(worker);
	console.log(`OWNER_DATABASE_URL connects as ${o.role}. Can skip row-level security: ${o.skips_rls}.`);
	console.log(`DATABASE_URL connects as ${w.role}. Can skip row-level security: ${w.skips_rls}.`);
	const problems = [];
	if (o.role !== OWNER_ROLE) problems.push(`OWNER_DATABASE_URL must use ${OWNER_ROLE}, not ${o.role}.`);
	if (w.role !== WORKER_ROLE) problems.push(`DATABASE_URL must use ${WORKER_ROLE}, not ${w.role}.`);
	if (o.skips_rls) problems.push(`${o.role} can skip row-level security, so it can't own the table.`);
	if (w.skips_rls) problems.push(`${w.role} can skip row-level security, so the Worker can't use it.`);
	return { owner, worker, problems };
}

async function check() {
	const { owner, problems } = await checkedRoles();
	const table = await notesTable(owner);
	console.log(
		table
			? `notes: owned by ${table.owner}. Row-level security on: ${table.rls_on}. Forced: ${table.rls_forced}.`
			: "notes: not created yet. Run npm run db:migrate.",
	);
	if (problems.length) {
		for (const problem of problems) console.error(`Problem: ${problem}`);
		process.exitCode = 1;
	}
}

async function migrate() {
	const { owner, problems } = await checkedRoles();
	if (problems.length) {
		for (const problem of problems) console.error(`Stopped: ${problem}`);
		process.exitCode = 1;
		return;
	}
	if (await notesTable(owner)) {
		console.log("The notes table already exists, so it was left as it is.");
	} else {
		const file = readFileSync(new URL("../migrations/0001_notes.sql", import.meta.url), "utf8");
		const statements = file
			.split(";")
			.map((part) => part.replace(/^\s*--.*$/gm, "").trim())
			.filter(Boolean);
		await owner.transaction(statements.map((statement) => owner.query(statement)));
		console.log(`Created notes, with row-level security forced (${statements.length} statements).`);
		// A table made here gets the empty-company rule too (11 December 2026), so a rebuilt
		// table never lacks it. The file is one statement; it is sent whole, without its last
		// semicolon, as npm run db:no-empty-company sends it.
		const rule = readFileSync(new URL("../migrations/0002_company_id_not_empty.sql", import.meta.url), "utf8");
		await owner.query(rule.trim().replace(/;$/, ""));
		console.log("Added the rule that company_id can't be empty.");
	}

	// One transaction per shop, with that shop set, so every row passes the policy's WITH CHECK.
	// A row that is already there isn't added again, so this can run twice safely.
	for (const [company, bodies] of Object.entries(MADE_UP_ROWS)) {
		await owner.transaction([
			owner`select set_config('app.company_id', ${company}, true)`,
			...bodies.map(
				(body) => owner`
					insert into notes (company_id, body)
					select ${company}, ${body}
					where not exists (select 1 from notes where company_id = ${company} and body = ${body})`,
			),
		]);
		console.log(`Made sure ${company} has its ${bodies.length} made-up rows.`);
	}
	await check();
}

async function setForce(on) {
	const { owner, problems } = await checkedRoles();
	if (problems.length) {
		for (const problem of problems) console.error(`Stopped: ${problem}`);
		process.exitCode = 1;
		return;
	}
	await owner.query(`alter table notes ${on ? "" : "no "}force row level security`);
	await check();
}

const commands = {
	check,
	migrate,
	force: () => setForce(true),
	unforce: () => setForce(false),
};

const command = commands[process.argv[2]];
if (!command) {
	console.error(`Use one of: ${Object.keys(commands).join(", ")}`);
	process.exit(1);
}
try {
	await command();
} catch (error) {
	console.error(`Failed: ${hideSecrets(error?.code ? `${error.code} ${error.message}` : error?.message ?? error)}`);
	process.exitCode = 1;
}
