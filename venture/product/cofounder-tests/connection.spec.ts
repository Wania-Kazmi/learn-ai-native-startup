// A connection to the database that drops in the middle of a call. My co-founder's tests, 31 December 2026.
//
// Neon can end a connection at any moment, such as when it restarts. The call must then end, with an
// error or an unknown outcome: a call that waits for ever would hold a week's object, a queue's message or
// a person's page until the platform gives up.
import { env } from "cloudflare:workers";
import { beforeAll, describe, expect, it } from "vitest";
import { inCompany } from "../src/ledger/records";
import { asOwner, PRINCIPALS, seedCompany } from "../test/helpers/db";
import { importFingerprint } from "../test/helpers/fingerprint";
import { CONTROL, IMPORTED_LINES, WEEK, WEEK_FILE } from "../test/helpers/week";

const bindings = env as unknown as { DATABASE_URL: string };

// How a call ended, or that it hadn't after three seconds.
async function ending(call: Promise<unknown>): Promise<unknown> {
	let timer: ReturnType<typeof setTimeout> | undefined;
	const waiting = new Promise<string>((resolve) => {
		timer = setTimeout(() => resolve("still waiting after 3 seconds"), 3000);
	});
	const ended = call.catch((error: unknown) => `failed: ${error instanceof Error ? error.message : String(error)}`);
	const how = await Promise.race([ended, waiting]);
	clearTimeout(timer);
	return how;
}

const drop = (pid: unknown) => asOwner((client) => client.query("select pg_terminate_backend($1)", [pid]));

// The database ends its own connection when a bank line is written for a company in test_only.drops.
beforeAll(async () => {
	await asOwner((client) =>
		client.query(`
			create table if not exists test_only.drops (company text primary key);
			create or replace function test_only.drop_the_connection() returns trigger language plpgsql security definer as $$
			begin
				if exists (select 1 from test_only.drops where company = new.company) then perform pg_terminate_backend(pg_backend_pid()); end if;
				return new;
			end $$;
			drop trigger if exists test_only_drops on public.builder_bank_lines;
			create trigger test_only_drops before insert on public.builder_bank_lines for each row execute function test_only.drop_the_connection();
		`),
	);
});

const bankLines = (company: string) => asOwner(async (client) => (await client.query("select 1 from builder_bank_lines where company = $1", [company])).rows.length);

describe("A database connection that drops in the middle of a call", () => {
	it("ends a call on Ledger Desk's own records with an error, not a wait without end", async () => {
		const company = await seedCompany();
		const call = inCompany(bindings, company, async (query) => {
			const [row] = await query("select pg_backend_pid() as pid");
			await drop(row?.pid);
			await query("select 1");
			return "answered";
		});
		expect(await ending(call)).toMatch(/^failed/);
	});

	it("ends a command at the door with an unknown outcome, and the same command again writes the week once", async () => {
		const company = await seedCompany({ adapter: "native-neon" });
		await asOwner((client) => client.query("insert into test_only.drops (company) values ($1)", [company]));
		const door = (await import("../src/dsor/door")).createDoor(env as never);
		const command = {
			operation: "import_week",
			key: "import-1",
			input: { week: WEEK, fileName: WEEK_FILE, lines: IMPORTED_LINES, control: CONTROL, opening: "1000000.00", closing: "1155960.00", fingerprint: await importFingerprint(IMPORTED_LINES) },
		};
		const caller = { company, principal: PRINCIPALS.builder };
		expect(await ending(door.command(caller, command))).toMatchObject({ outcome: "OUTCOME_UNKNOWN" });
		expect(await bankLines(company)).toBe(0);

		await asOwner((client) => client.query("delete from test_only.drops where company = $1", [company]));
		expect(await ending(door.command(caller, command))).toMatchObject({ outcome: "COMMITTED" });
		expect(await bankLines(company)).toBe(IMPORTED_LINES.length);
	});
});
