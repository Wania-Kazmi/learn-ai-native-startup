// The coordinator of the week's worker (spec.md, section 11.8; book lesson 34.7): its budget, its
// locks, its stop switch and the weeks it tracks. My co-founder's draft of 24 December 2026, mine to
// read and keep.
//
// The coordinator is one object for the whole worker, so each test uses its own day, holders and
// companies, and a test that flips the switch flips it back.
import { afterEach, describe, expect, it } from "vitest";
import { PRINCIPALS } from "./helpers/db";
import { coordinator } from "./helpers/process";

afterEach(async () => {
	await coordinator().resume(PRINCIPALS.founder);
});

// A moment on a day no other test uses.
const dayOf = (day: number) => Date.UTC(2027, 0, day, 12);

describe("the budget (spec.md, section 11.8)", () => {
	it("a run reserves before it runs, and settles what it cost after it", async () => {
		const now = dayOf(1);
		const { capUsd } = await coordinator().spent("2027-01-01");
		expect(capUsd).toBe(1);
		expect(await coordinator().reserve("run-a", 0.15, now)).toEqual({ ok: true, day: "2027-01-01" });
		expect(await coordinator().spent("2027-01-01")).toMatchObject({ reservedUsd: 0.15, spentUsd: 0 });
		await coordinator().settle("run-a", "2027-01-01", 0.02);
		expect(await coordinator().spent("2027-01-01")).toMatchObject({ reservedUsd: 0, spentUsd: 0.02 });
		// Settled twice, it counts once.
		await coordinator().settle("run-a", "2027-01-01", 0.02);
		expect(await coordinator().spent("2027-01-01")).toMatchObject({ reservedUsd: 0, spentUsd: 0.02 });
	});

	it("a step tried again reserves once", async () => {
		const now = dayOf(2);
		await coordinator().reserve("run-b", 0.15, now);
		await coordinator().reserve("run-b", 0.15, now);
		expect(await coordinator().spent("2027-01-02")).toMatchObject({ reservedUsd: 0.15 });
	});

	it("the day's cap holds, even when many runs reserve at once", async () => {
		const now = dayOf(3);
		const answers = await Promise.all(Array.from({ length: 20 }, (_, at) => coordinator().reserve(`run-c-${at}`, 0.15, now)));
		// US$1.00 holds six runs of US$0.15, and not a seventh.
		expect(answers.filter((answer) => answer.ok)).toHaveLength(6);
		expect(answers.find((answer) => !answer.ok)).toMatchObject({ ok: false, reason: expect.stringContaining("2027-01-03") });
		expect((await coordinator().spent("2027-01-03")).reservedUsd).toBeCloseTo(0.9);
		// A new day has its own budget.
		expect(await coordinator().reserve("run-c-next", 0.15, dayOf(4))).toMatchObject({ ok: true, day: "2027-01-04" });
	});
});

describe("the locks (spec.md, section 11.8)", () => {
	it("one holder at a time for a company's week, until it frees it or its time is up", async () => {
		const now = dayOf(5);
		const company = `co-${crypto.randomUUID().slice(0, 8)}`;
		expect(await coordinator().lock(company, "2026-W51", "step-1", 60_000, now)).toEqual({ ok: true });
		expect(await coordinator().lock(company, "2026-W51", "step-2", 60_000, now + 1)).toEqual({ ok: false, heldBy: "step-1", until: now + 60_000 });
		// Another week of the same company, and the same week of another company, are their own.
		expect(await coordinator().lock(company, "2026-W52", "step-2", 60_000, now)).toEqual({ ok: true });
		expect(await coordinator().lock(`${company}-other`, "2026-W51", "step-2", 60_000, now)).toEqual({ ok: true });
		// Only its holder frees it.
		await coordinator().unlock(company, "2026-W51", "step-2");
		expect(await coordinator().lock(company, "2026-W51", "step-2", 60_000, now + 2)).toMatchObject({ ok: false, heldBy: "step-1" });
		await coordinator().unlock(company, "2026-W51", "step-1");
		expect(await coordinator().lock(company, "2026-W51", "step-2", 60_000, now + 3)).toEqual({ ok: true });
		// A holder that crashed frees it when its time is up.
		expect(await coordinator().lock(company, "2026-W51", "step-3", 60_000, now + 60_004)).toEqual({ ok: true });
	});
});

describe("the stop switch (spec.md, section 11.8)", () => {
	it("is off until the founder flips it, and keeps who flipped it and why", async () => {
		expect(await coordinator().stopped()).toMatchObject({ stopped: false });
		expect(await coordinator().stop(PRINCIPALS.builder, "a builder tries")).toMatchObject({ stopped: false, refused: expect.stringContaining("only the founder") });
		expect(await coordinator().stop(PRINCIPALS.reviewer, "our reviewer tries")).toMatchObject({ stopped: false });
		expect(await coordinator().stopped()).toMatchObject({ stopped: false });
		expect(await coordinator().stop(PRINCIPALS.founder, "a test")).toEqual({ stopped: true });
		expect(await coordinator().stopped()).toMatchObject({ stopped: true, by: PRINCIPALS.founder, reason: "a test" });
		expect(await coordinator().resume(PRINCIPALS.founder)).toEqual({ stopped: false });
		expect(await coordinator().stopped()).toMatchObject({ stopped: false, by: PRINCIPALS.founder });
	});

	// Added after the end-of-step review of 25 December 2026: each flip is kept, not only the last.
	it("keeps every flip, oldest first, with who, why and when, and a refused flip adds none", async () => {
		const before = (await coordinator().flips()).length;
		const from = Date.now();
		expect(await coordinator().stop(PRINCIPALS.builder, "a builder tries")).toMatchObject({ refused: expect.any(String) });
		expect(await coordinator().stop(PRINCIPALS.founder, "a test: stop")).toEqual({ stopped: true });
		expect(await coordinator().stop(PRINCIPALS.reviewer, "our reviewer tries")).toMatchObject({ refused: expect.any(String) });
		expect(await coordinator().resume(PRINCIPALS.founder)).toEqual({ stopped: false });
		const flips = (await coordinator().flips()).slice(before);
		expect(flips).toEqual([
			{ stopped: true, by: PRINCIPALS.founder, reason: "a test: stop", at: expect.any(Number) },
			{ stopped: false, by: PRINCIPALS.founder, reason: "resumed", at: expect.any(Number) },
		]);
		expect(flips[0]?.at).toBeGreaterThanOrEqual(from);
		expect(flips[1]?.at).toBeGreaterThanOrEqual(flips[0]?.at ?? 0);
	});
});

describe("the weeks it tracks (spec.md, section 11.8)", () => {
	it("each week once, until it is let go", async () => {
		const company = `co-${crypto.randomUUID().slice(0, 8)}`;
		const stub = coordinator() as unknown as {
			track(company: string, week: string): Promise<void>;
			untrack(company: string, week: string): Promise<void>;
		};
		await stub.track(company, "2026-W51");
		await stub.track(company, "2026-W51");
		await stub.track(company, "2026-W52");
		expect((await coordinator().tracked()).filter((week) => week.company === company)).toEqual([
			{ company, week: "2026-W51" },
			{ company, week: "2026-W52" },
		]);
		await stub.untrack(company, "2026-W51");
		expect((await coordinator().tracked()).filter((week) => week.company === company)).toEqual([{ company, week: "2026-W52" }]);
	});
});
