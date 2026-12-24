// My co-founder's tests of the cost run's meter and its sums (src/model-calls.ts, jobs/summary.ts,
// step 18, instruction 5), not part of my spec's tests in test/: what each model call used, its two
// cost estimates, and the US$3 cap that stops the run.
import type { AssistantMessage } from "@earendil-works/pi-ai";
import { describe, expect, it } from "vitest";
import { callOf, callWithoutReply, type ModelCall } from "../../src/model-calls";
import { MAIN_MODEL } from "../../src/models";
import {
	cappedUsd,
	type JobRecord,
	mayStartAnother,
	MOST_PER_JOB_USD,
	publishedCostUsd,
	spendingOf,
	stopAfter,
	summarize,
	totalsOf,
	weekKind,
} from "../summary";

function reply(changes: Partial<AssistantMessage> = {}, tokens: Partial<AssistantMessage["usage"]> = {}): AssistantMessage {
	return {
		role: "assistant",
		content: [
			{ type: "text", text: "Reading the papers." },
			{ type: "toolCall", id: "call-1", name: "read_papers", arguments: {} },
		],
		api: "anthropic-messages",
		provider: "cloudflare-ai-gateway",
		model: MAIN_MODEL,
		usage: {
			input: 1200,
			output: 300,
			cacheRead: 4000,
			cacheWrite: 800,
			totalTokens: 6300,
			cost: { input: 0.00012, output: 0.00015, cacheRead: 0.00004, cacheWrite: 0.0001, total: 0.00041 },
			...tokens,
		},
		stopReason: "toolUse",
		timestamp: 1_000,
		...changes,
	};
}

const call = (changes: Partial<ModelCall> = {}): ModelCall => ({ ...callOf(reply(), "worker", "run-2025-W01"), ...changes });

function job(index: number, calls: ModelCall[], outcome: JobRecord["outcome"] = "done"): JobRecord {
	return {
		index,
		week: `2025-W${String(index + 1).padStart(2, "0")}`,
		torn: false,
		decision: "approve",
		startedAt: "2026-12-24T00:00:00.000Z",
		seconds: 60,
		outcome,
		resumed: false,
		problem: null,
		text: null,
		approvals: [],
		clicks: [],
		calls,
	};
}

describe("the meter", () => {
	it("keeps what one model call used, as the service reported it, and the tools it asked for", () => {
		expect(callOf(reply({ responseModel: "claude-haiku-5-5", durationMs: 900 }), "worker", "run-2025-W01")).toEqual({
			kind: "worker",
			run: "run-2025-W01",
			model: MAIN_MODEL,
			responseModel: "claude-haiku-5-5",
			stopReason: "toolUse",
			errorMessage: null,
			input: 1200,
			output: 300,
			cacheRead: 4000,
			cacheWrite: 800,
			reasoning: null,
			costUsd: 0.00041,
			costFromProvider: false,
			timestamp: 1_000,
			durationMs: 900,
			toolCalls: ["read_papers"],
			reading: null,
		});
		expect(callOf(reply({ stopReason: "error", errorMessage: "overloaded" }, { reasoning: 40, cost: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0, total: 0.5, totalFromProvider: true } }), "reader", null)).toMatchObject({
			kind: "reader",
			run: null,
			stopReason: "error",
			errorMessage: "overloaded",
			reasoning: 40,
			costUsd: 0.5,
			costFromProvider: true,
		});
	});

	it("keeps a call that threw before any reply, as one that used nothing it could see", () => {
		const threw = callWithoutReply("reader", MAIN_MODEL, 5_000, new Error("The connection closed."));
		expect(threw).toMatchObject({ kind: "reader", stopReason: "no_reply", errorMessage: "The connection closed.", input: 0, output: 0, costUsd: 0, reading: false });
		expect(callWithoutReply("worker", MAIN_MODEL, 5_000, "no").reading).toBeNull();
	});
});

describe("the cost estimates", () => {
	it("price a call at Haiku 5.5's published prices, five times as much for a prompt over 100,000 tokens", () => {
		const million = { input: 1_000_000, output: 0, cacheRead: 0, cacheWrite: 0 };
		// 1,000,000 input tokens is a long prompt: five times US$0.10.
		expect(publishedCostUsd(call(million))).toBeCloseTo(0.5, 10);
		expect(publishedCostUsd(call({ input: 100_000, output: 0, cacheRead: 0, cacheWrite: 0 }))).toBeCloseTo(0.01, 10);
		expect(publishedCostUsd(call({ input: 99_000, output: 0, cacheRead: 1_001, cacheWrite: 0 }))).toBeCloseTo((99_000 * 0.1 + 1_001 * 0.01) * 5 / 1_000_000, 12);
		expect(publishedCostUsd(call({ input: 1000, output: 1000, cacheRead: 1000, cacheWrite: 1000 }))).toBeCloseTo((0.1 + 0.5 + 0.01 + 0.125) / 1000, 12);
		// A model with no published price here, such as the tests' recorded one, costs nothing.
		expect(publishedCostUsd(call({ model: "recorded" }))).toBe(0);
	});

	it("add up the calls, and count the failed ones, the replies that weren't readings and the long prompts", () => {
		const totals = totalsOf([
			call(),
			call({ stopReason: "error" }),
			call({ kind: "reader", stopReason: "no_reply", reading: false, input: 0, output: 0, cacheRead: 0, cacheWrite: 0, costUsd: 0 }),
			call({ kind: "reader", reading: true }),
			call({ input: 120_000 }),
		]);
		expect(totals).toMatchObject({ calls: 5, failed: 2, notReadings: 1, longPrompts: 1, input: 1200 * 3 + 120_000, output: 1200, cacheRead: 16_000, cacheWrite: 3200 });
		expect(totals.catalogUsd).toBeCloseTo(0.00041 * 4, 12);
	});

	it("count the larger estimate, with Unified Billing's 5% fee, for the cap", () => {
		const cheapCatalog = call({ costUsd: 0 });
		expect(cappedUsd([cheapCatalog])).toBeCloseTo(publishedCostUsd(cheapCatalog) * 1.05, 12);
		const dearCatalog = call({ costUsd: 1 });
		expect(cappedUsd([dearCatalog])).toBeCloseTo(1.05, 12);
	});
});

describe("the cap", () => {
	it("starts another job only if, costing the most one job may (or the dearest so far, if dearer), it stays inside US$3", () => {
		expect(spendingOf([])).toEqual({ spentUsd: 0, nextJobUsd: MOST_PER_JOB_USD });
		expect(mayStartAnother({ spentUsd: 2.7, nextJobUsd: 0.3 })).toBe(true);
		expect(mayStartAnother({ spentUsd: 2.71, nextJobUsd: 0.3 })).toBe(false);
		expect(mayStartAnother({ spentUsd: 0.5, nextJobUsd: 0.3 }, 0.75)).toBe(false);
		const records = [job(0, [call({ costUsd: 0.02 })]), job(1, [call({ costUsd: 0.04 })])];
		expect(spendingOf(records).spentUsd).toBeCloseTo(0.06 * 1.05, 12);
		// Cheap jobs so far don't shrink what the cap keeps for the next one.
		expect(spendingOf(records).nextJobUsd).toBe(MOST_PER_JOB_USD);
		expect(spendingOf([...records, job(2, [call({ costUsd: 0.4 })])]).nextJobUsd).toBeCloseTo(0.4 * 1.05, 12);
	});

	it("stops the run after a job that cost more than US$0.30, after a call that reported no tokens, and after two jobs in a row that didn't finish", () => {
		// US$0.28 is US$0.294 with the fee, inside the most; US$0.30 is US$0.315.
		expect(stopAfter(job(0, [call({ costUsd: 0.28 })]), [])).toBeNull();
		expect(stopAfter(job(0, [call({ costUsd: 0.3 })]), [])).toMatch(/more than the US\$0\.30/);
		expect(stopAfter(job(0, [call({ input: 0, cacheRead: 0, cacheWrite: 0 })]), [])).toMatch(/reported no tokens/);
		// A call that failed before any reply used nothing it could report: that alone doesn't stop the run.
		expect(stopAfter(job(0, [call(), call({ stopReason: "no_reply", input: 0, cacheRead: 0, cacheWrite: 0 })]), [])).toBeNull();
		expect(stopAfter(job(1, [call()], "failed"), [job(0, [call()])])).toBeNull();
		expect(stopAfter(job(1, [call()], "failed"), [job(0, [call()], "not_finished")])).toMatch(/job 0 not_finished, job 1 failed/);
		expect(stopAfter(job(0, [call()], "refused"), [])).toBeNull();
		// A run the runner had to stop: a person looks before any other job.
		expect(stopAfter({ ...job(0, [call()], "not_finished"), problem: "The runner stopped the run: it was still going after 15 minutes." }, [])).toBe(
			"Job 0 didn't finish. The runner stopped the run: it was still going after 15 minutes.",
		);
	});
});

describe("the summary", () => {
	it("splits the worker's turns from the paper reader's calls, and gives each job's cost", () => {
		const records = [
			job(0, [call({ costUsd: 0.01 }), call({ kind: "reader", costUsd: 0.002 })]),
			job(1, [call({ costUsd: 0.03 })]),
			job(2, [call({ costUsd: 0.02 })]),
		];
		const summary = summarize(records);
		expect(summary.jobs).toBe(3);
		expect(summary.ended).toBe(3);
		expect(summary.worker.calls).toBe(3);
		expect(summary.reader.calls).toBe(1);
		expect(summary.all.calls).toBe(4);
		const costs = records.map((record) => cappedUsd(record.calls));
		expect(summary.perJobUsd.median).toBeCloseTo(costs[2] ?? 0, 12);
		expect(summary.perJobUsd.min).toBeCloseTo(Math.min(...costs), 12);
		expect(summary.perJobUsd.max).toBeCloseTo(Math.max(...costs), 12);
		expect(summary.perJobUsd.mean).toBeCloseTo(costs.reduce((sum, cost) => sum + cost, 0) / 3, 12);
		expect(summarize([]).perJobUsd).toEqual({ mean: 0, min: 0, max: 0, median: 0 });
	});

	it("gives each job's cost only for the jobs whose run ended by itself, and counts every call", () => {
		const ran = job(0, [call({ costUsd: 0.01 })]);
		const failed = job(1, [call({ costUsd: 0.03 })], "failed");
		// Nothing ran: no cost of a job's work.
		const refused = job(2, [], "refused");
		// Stopped by the runner: not a whole job's work.
		const stopped = job(3, [call({ costUsd: 0.25 })], "not_finished");
		const summary = summarize([ran, failed, refused, stopped]);
		expect(summary).toMatchObject({ jobs: 4, ended: 2 });
		expect(summary.all.calls).toBe(3);
		expect(summary.perJobUsd.min).toBeCloseTo(cappedUsd(ran.calls), 12);
		expect(summary.perJobUsd.max).toBeCloseTo(cappedUsd(failed.calls), 12);
		expect(summary.perJobUsd.mean).toBeCloseTo((cappedUsd(ran.calls) + cappedUsd(failed.calls)) / 2, 12);
	});

	it("names each job's kind of week", () => {
		expect(weekKind({ torn: true, decision: "approve" })).toBe("torn receipt");
		expect(weekKind({ torn: false, decision: "reject" })).toBe("rejected");
		expect(weekKind({ torn: false, decision: "approve" })).toBe("clear");
	});
});
