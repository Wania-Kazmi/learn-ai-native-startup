// Vitest's global setup (spec.md, section 6, my choice of 22 December 2026): a throwaway Postgres on
// my Mac for the tests, started before them and removed after. It runs in Node, never in the Worker.
//
// - The database is made from scratch each run, so a test never sees another run's rows.
// - `ledger_owner` makes the tables: it is the superuser of this throwaway database only. The tests
//   use it to put made-up companies in and to look at what the code wrote.
// - `ledger_app` is the role the Worker connects as, made with SQL as on Neon: it owns no table and
//   can't bypass row-level security, so forced row-level security applies to it.
// - `ledger_app` is made here, before the migrations, as I make it on Neon myself: the migrations
//   never make a role, they only grant to it.
// - Every file in migrations/, in name order, is applied as `ledger_owner`, as I will apply them to
//   the Neon dev branch. Before the migrations exist, the database has no tables, and the tests
//   that need one fail.
// - Then, for the tests only, in a schema of its own (`test_only`): a trigger that refuses every
//   decision of a company whose name starts "no-decisions-", and every intent of one whose name
//   starts "no-intents-", so the tests can see what the door does when it can't record its
//   evidence (test/door/pipeline.spec.ts). It is never in migrations/, so it never reaches Neon.
//
// Postgres comes from Homebrew (`brew install postgresql@17`). Set PG_BIN to its bin folder if it
// lives somewhere else.
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import net from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { TestProject } from "vitest/node";
import { startWsProxy, type WsProxy } from "./ws-proxy";

declare module "vitest" {
	export interface ProvidedContext {
		/** The Worker's own connection: role ledger_app. */
		appDatabaseUrl: string;
		/** The tests' connection, to put made-up companies in and look at what was written. */
		ownerDatabaseUrl: string;
		/** host:port of the WebSocket proxy Neon's driver goes through in the tests. */
		wsProxy: string;
	}
}

// The tests' own failure, added after the migrations, for tables that exist by then.
const TEST_ONLY = `
create schema test_only;
grant usage on schema test_only to ledger_app;
create function test_only.refuse_marked_companies() returns trigger language plpgsql as $$
begin
	if tg_table_name = 'door_decisions' and new.company like 'no-decisions-%' then
		raise exception 'made up for the tests: no decision may be recorded for %', new.company;
	end if;
	if tg_table_name = 'door_intents' and new.company like 'no-intents-%' then
		raise exception 'made up for the tests: no intent may be recorded for %', new.company;
	end if;
	return new;
end $$;
do $$
begin
	if to_regclass('public.door_decisions') is not null then
		create trigger test_only_refuse_marked before insert on public.door_decisions
			for each row execute function test_only.refuse_marked_companies();
	end if;
	if to_regclass('public.door_intents') is not null then
		create trigger test_only_refuse_marked before insert on public.door_intents
			for each row execute function test_only.refuse_marked_companies();
	end if;
end $$;
`;

const BIN_FOLDERS = [process.env.PG_BIN, "/opt/homebrew/opt/postgresql@17/bin", "/opt/homebrew/bin", "/usr/local/bin"];
const DATABASE = "ledger_test";
const MIGRATIONS = fileURLToPath(new URL("../../migrations/", import.meta.url).href);

function postgresBin(): string {
	for (const folder of BIN_FOLDERS) {
		if (folder && existsSync(join(folder, "initdb")) && existsSync(join(folder, "pg_ctl"))) return folder;
	}
	throw new Error("The tests need Postgres 17 on this machine: brew install postgresql@17, or set PG_BIN to its bin folder.");
}

function freePort(): Promise<number> {
	return new Promise((resolve, reject) => {
		const server = net.createServer();
		server.listen(0, "127.0.0.1", () => {
			const address = server.address();
			server.close(() => (typeof address === "object" && address ? resolve(address.port) : reject(new Error("No free port"))));
		});
	});
}

function run(bin: string, command: string, args: string[]): void {
	try {
		execFileSync(join(bin, command), args, { stdio: ["ignore", "ignore", "pipe"] });
	} catch (error) {
		const stderr = (error as { stderr?: Buffer }).stderr?.toString() ?? "";
		throw new Error(`${command} failed: ${stderr.trim() || String(error)}`);
	}
}

export default async function setup(project: TestProject): Promise<() => Promise<void>> {
	const bin = postgresBin();
	const folder = mkdtempSync(join(tmpdir(), "ledger-desk-pg-"));
	const data = join(folder, "data");
	const port = await freePort();
	let started = false;
	const stop = () => {
		try {
			if (started) run(bin, "pg_ctl", ["-D", data, "-m", "immediate", "-w", "stop"]);
		} finally {
			rmSync(folder, { recursive: true, force: true });
		}
	};
	try {
		run(bin, "initdb", ["-D", data, "-U", "ledger_owner", "--auth=trust", "-E", "UTF8", "--no-locale"]);
		run(bin, "pg_ctl", [
			"-D",
			data,
			"-o",
			`-p ${port} -c listen_addresses=127.0.0.1 -c unix_socket_directories=`,
			"-w",
			"-l",
			join(folder, "postgres.log"),
			"start",
		]);
		started = true;
		const psql = (database: string, ...args: string[]) =>
			run(bin, "psql", ["-h", "127.0.0.1", "-p", String(port), "-U", "ledger_owner", "-d", database, "-v", "ON_ERROR_STOP=1", ...args]);
		psql("postgres", "-c", "create role ledger_app login");
		psql("postgres", "-c", `create database ${DATABASE} owner ledger_owner`);
		const migrations = existsSync(MIGRATIONS) ? readdirSync(MIGRATIONS).filter((name) => name.endsWith(".sql")).sort() : [];
		for (const name of migrations) psql(DATABASE, "-f", join(MIGRATIONS, name));
		psql(DATABASE, "-c", TEST_ONLY);
	} catch (error) {
		stop();
		throw error;
	}
	let proxy: WsProxy;
	try {
		proxy = await startWsProxy(await freePort(), port);
	} catch (error) {
		stop();
		throw error;
	}
	const proxyPort = proxy.port;
	project.provide("appDatabaseUrl", `postgresql://ledger_app@127.0.0.1:${port}/${DATABASE}`);
	project.provide("ownerDatabaseUrl", `postgresql://ledger_owner@127.0.0.1:${port}/${DATABASE}`);
	project.provide("wsProxy", `127.0.0.1:${proxyPort}`);
	return async () => {
		try {
			await proxy.close();
		} finally {
			stop();
		}
	};
}
