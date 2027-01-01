// The hourly schedule itself (spec.md, sections 11.7 and 13.2): the Worker's own scheduled handler, as
// the Cron Trigger calls it, for every week the coordinator tracks. My co-founder's checks of 31
// December 2026, from the review of steps 0 to 21: until then the tests called the week's part and the
// counts' part by themselves. Made-up companies and addresses.
import { createScheduledController } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { afterEach, describe, expect, it, vi } from "vitest";
import { giveFixedCheck } from "../src/fixed-check";
import ledgerDesk from "../src/index";
import { Coordinator } from "../src/process/coordinator";
import { recordedPi } from "../src/recorded";
import { asOwner, PRINCIPALS, seedCompany, setRelease, workerOutcomes } from "../test/helpers/db";
import { loadFake } from "../test/helpers/fake";
import { coordinator, PROCESS_RELEASE, processIdOf, processRow, weekProcess } from "../test/helpers/process";
import { until } from "../test/helpers/wait";
import { WEEK, WEEK_FILE, weekCsv } from "../test/helpers/week";

afterEach(async () => {
	vi.restoreAllMocks();
	recordedPi.setResponses([]);
	(await loadFake().catch(() => undefined))?.reset();
	await coordinator()
		.resume(PRINCIPALS.founder)
		.catch(() => undefined);
});

// A week whose export is in and whose builder said they've sent everything, while the stop switch was
// on: ready, and not started.
async function readyWeek(): Promise<string> {
	const company = await seedCompany();
	await setRelease(company, PROCESS_RELEASE);
	expect(await weekProcess(company).importWeek(PRINCIPALS.builder, weekCsv, WEEK_FILE, "op-import")).toMatchObject({ status: "imported", week: WEEK });
	expect(await weekProcess(company).sentEverything(PRINCIPALS.builder, "op-sent")).toMatchObject({ status: "recorded", start: { status: "waiting" } });
	return company;
}

const everyHour = () => ledgerDesk.scheduled(createScheduledController({ scheduledTime: new Date(), cron: "0 * * * *" }), env);

describe("the hourly schedule", () => {
	it("starts each builder's ready week, though another's visit fails, and deletes the sign-in's old counts", async () => {
		await coordinator().stop(PRINCIPALS.founder, "a test of the hourly schedule");
		const [first, second] = [await readyWeek(), await readyWeek()];
		// An object that can't tell which week it holds fails every visit. Its name puts it first in the
		// coordinator's list, before the two ready weeks.
		await (coordinator() as unknown as { track(company: string, week: string): Promise<void> }).track("a-broken-company", "not-a-week");
		const warned = vi.spyOn(console, "warn").mockImplementation(() => undefined);
		const [old, fresh] = [`an-old-client-${crypto.randomUUID()}`, `a-new-client-${crypto.randomUUID()}`];
		await asOwner((client) => client.query(`insert into auth."addressLimit" (key, count, "endsAt") values ($1, 1, $2), ($3, 1, $4)`, [old, Date.now() - 1000, fresh, Date.now() + 60_000]));

		// The switch is still on: nothing starts.
		await everyHour();
		for (const company of [first, second]) expect(await processRow(company)).toMatchObject({ run: 0, state: "waiting" });

		await coordinator().resume(PRINCIPALS.founder);
		// Two checks run side by side, so each answer comes from its own conversation, not from a list.
		giveFixedCheck(recordedPi);
		await everyHour();
		for (const company of [first, second]) {
			await until(async () => (await workerOutcomes(company)).length === 1, "the week's first check");
			expect(await processRow(company)).toMatchObject({ run: 1, id: processIdOf(company), state: "started" });
		}
		// Both hours said so in the Worker's logs, for a person.
		const said = warned.mock.calls.map((words) => words.join(" "));
		expect(said).toEqual([1, 2].map(() => expect.stringContaining("a-broken-company not-a-week: the hourly check couldn't visit the week")));
		const left = await asOwner(async (client) => (await client.query(`select key from auth."addressLimit" where key = any($1)`, [[old, fresh]])).rows.map((row) => (row as { key: string }).key));
		expect(left).toEqual([fresh]);
	}, 60_000);

	it("deletes the old counts even when the list of weeks can't be read, and still fails, so the platform shows it", async () => {
		const old = `an-old-client-${crypto.randomUUID()}`;
		vi.spyOn(Coordinator.prototype, "tracked").mockImplementation(() => {
			throw new Error("the made-up coordinator can't be reached");
		});
		// The deletion waits for this lock, long after the list has failed.
		let ended = "still deleting";
		await asOwner(async (client) => {
			// Every sign-in deletes old counts too, and another test's may come first: so the old count is
			// written again until this test holds its lock.
			for (let held = false; !held; ) {
				await client.query(`insert into auth."addressLimit" (key, count, "endsAt") values ($1, 1, $2) on conflict (key) do nothing`, [old, Date.now() - 1000]);
				await client.query("begin");
				held = (await client.query(`select 1 from auth."addressLimit" where key = $1 for update`, [old])).rows.length === 1;
				if (!held) await client.query("rollback");
			}
			const hour = everyHour().then(
				() => (ended = "done"),
				(error: unknown) => (ended = `failed: ${error instanceof Error ? error.message : String(error)}`),
			);
			await new Promise((resolve) => setTimeout(resolve, 500));
			expect(ended).toBe("still deleting");
			await client.query("commit");
			await hour;
		});
		expect(ended).toBe("failed: the made-up coordinator can't be reached");
		const left = await asOwner(async (client) => (await client.query(`select key from auth."addressLimit" where key = $1`, [old])).rows);
		expect(left).toEqual([]);
	});
});
