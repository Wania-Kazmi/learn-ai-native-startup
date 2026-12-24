// What the made-up jobs' model calls used and cost (step 18, instruction 5), added up for the cost
// report (docs/cost-report.md), and the spending cap that stops the run (my choice of 23 December
// 2026: US$3). Web APIs only: the tests run it in the Workers runtime, and npm run worker:jobs in
// Node.
//
// Two estimates of each call's cost, in US dollars, both from the tokens the service reported:
// - catalog: pi-ai's, at the prices in its catalog (ModelCall.costUsd);
// - published: this file's, at the prices read from Anthropic's page (src/models.ts), five times as
//   much for a prompt over 100,000 tokens, as that page says.
// The cap counts the larger of the two, plus Unified Billing's 5% fee, so it stops early rather than
// late. Neither is Cloudflare's bill: its dashboard shows what was spent.
import type { ModelCall } from "../src/model-calls.ts";
import { PUBLISHED_PRICES } from "../src/models.ts";
import type { Decision } from "./made-up.ts";

// The fee Unified Billing adds when I buy credits (src/models.ts).
export const UNIFIED_BILLING_FEE = 0.05;
// Haiku 5.5's published prices are for prompts of up to 100,000 tokens; above that, it costs five
// times as much (src/models.ts). The same factor is assumed for the cache's prices.
export const LONG_PROMPT_TOKENS = 100_000;
export const LONG_PROMPT_FACTOR = 5;
// My cap for the whole run (the decision log, 23 December 2026), and two stops of my co-founder's:
// one job that costs more than this stops the run, as do this many jobs in a row that didn't end
// done (refused, stopped at the round limit, failed, unknown or not finished).
export const CAP_USD = 3;
export const MOST_PER_JOB_USD = 0.3;
export const FAILURES_IN_A_ROW = 2;

export type Outcome = "done" | "stopped" | "failed" | "unknown" | "refused" | "not_finished";

// One job as the runner kept it, in results/jobs.jsonl: no link and no token.
export interface JobRecord {
	index: number;
	week: string;
	torn: boolean;
	decision: Decision;
	startedAt: string;
	seconds: number;
	// How the worker's run ended (worker_outcomes), or "refused" when an upload was refused and
	// nothing ran, or "not_finished" when the runner stopped the run: still going at the runner's time
	// limit, or costing more than one job may.
	outcome: Outcome;
	// Whether its run was started by an npm run worker:jobs that stopped before the job was measured.
	// A model call under way at that stop, if any, isn't counted: the run made it again when it went
	// on, and only that second call is kept.
	resumed: boolean;
	// What went wrong, in the runner's words, when something did.
	problem: string | null;
	// The worker's last words.
	text: string | null;
	// Each approval the worker asked for, and each of our made-up reviewer's clicks.
	approvals: { status: string }[];
	clicks: { decision: Decision; status: number; answer: string }[];
	calls: ModelCall[];
}

export interface Totals {
	calls: number;
	// Calls that ended in an error, were stopped, or had no reply.
	failed: number;
	// Reader calls whose reply wasn't a reading.
	notReadings: number;
	input: number;
	output: number;
	cacheRead: number;
	cacheWrite: number;
	reasoning: number;
	// Calls whose prompt passed 100,000 tokens.
	longPrompts: number;
	catalogUsd: number;
	publishedUsd: number;
}

const prompt = (call: ModelCall) => call.input + call.cacheRead + call.cacheWrite;
const failed = (call: ModelCall) => call.stopReason === "error" || call.stopReason === "aborted" || call.stopReason === "no_reply";

export function publishedCostUsd(call: ModelCall): number {
	const price = PUBLISHED_PRICES[call.model];
	if (price === undefined) return 0;
	const factor = prompt(call) > LONG_PROMPT_TOKENS ? LONG_PROMPT_FACTOR : 1;
	const usd = call.input * price.input + call.output * price.output + call.cacheRead * price.cacheRead + call.cacheWrite * price.cacheWrite;
	return (usd * factor) / 1_000_000;
}

export function totalsOf(calls: readonly ModelCall[]): Totals {
	const totals: Totals = {
		calls: 0,
		failed: 0,
		notReadings: 0,
		input: 0,
		output: 0,
		cacheRead: 0,
		cacheWrite: 0,
		reasoning: 0,
		longPrompts: 0,
		catalogUsd: 0,
		publishedUsd: 0,
	};
	for (const call of calls) {
		totals.calls += 1;
		if (failed(call)) totals.failed += 1;
		if (call.reading === false) totals.notReadings += 1;
		totals.input += call.input;
		totals.output += call.output;
		totals.cacheRead += call.cacheRead;
		totals.cacheWrite += call.cacheWrite;
		totals.reasoning += call.reasoning ?? 0;
		if (prompt(call) > LONG_PROMPT_TOKENS) totals.longPrompts += 1;
		totals.catalogUsd += call.costUsd;
		totals.publishedUsd += publishedCostUsd(call);
	}
	return totals;
}

// What the cap counts for some calls: the larger estimate, with the fee.
export function cappedUsd(calls: readonly ModelCall[]): number {
	const totals = totalsOf(calls);
	return Math.max(totals.catalogUsd, totals.publishedUsd) * (1 + UNIFIED_BILLING_FEE);
}

export interface Spending {
	// What the jobs run so far cost, as the cap counts it.
	spentUsd: number;
	// What the cap keeps for the next job: the most one job may cost, or the dearest job so far if one
	// cost more.
	nextJobUsd: number;
}

export function spendingOf(records: readonly JobRecord[]): Spending {
	const costs = records.map((record) => cappedUsd(record.calls));
	return { spentUsd: costs.reduce((sum, cost) => sum + cost, 0), nextJobUsd: Math.max(MOST_PER_JOB_USD, ...costs) };
}

// Another job may start only if, costing as much as the cap keeps for it, it stays inside the cap.
export function mayStartAnother(spending: Spending, capUsd: number = CAP_USD): boolean {
	return spending.spentUsd + spending.nextJobUsd <= capUsd;
}

// Why the run must stop after this job, or null to go on.
export function stopAfter(record: JobRecord, before: readonly JobRecord[]): string | null {
	const cost = cappedUsd(record.calls);
	if (cost > MOST_PER_JOB_USD) {
		return `Job ${record.index} cost US$${cost.toFixed(4)}, more than the US$${MOST_PER_JOB_USD.toFixed(2)} one job may cost.`;
	}
	// A run the runner had to stop: something in it went wrong, so a person looks before any other job.
	if (record.outcome === "not_finished") return `Job ${record.index} didn't finish. ${record.problem ?? ""}`.trim();
	// A call that was answered but reported no prompt tokens means the usage isn't being reported,
	// so the cap can't see what is spent.
	if (record.calls.some((call) => !failed(call) && prompt(call) === 0)) {
		return `Job ${record.index} had a model call that reported no tokens, so what the calls cost can't be measured.`;
	}
	const last = [...before, record].slice(-FAILURES_IN_A_ROW);
	if (last.length === FAILURES_IN_A_ROW && last.every((job) => job.outcome !== "done")) {
		return `The last ${FAILURES_IN_A_ROW} jobs didn't finish their run: ${last.map((job) => `job ${job.index} ${job.outcome}`).join(", ")}.`;
	}
	return null;
}

export interface KindSummary {
	jobs: number;
	// The jobs whose run ended by itself: not one refused, which ran nothing, nor one the runner stopped.
	ended: number;
	worker: Totals;
	reader: Totals;
	all: Totals;
	// Per job whose run ended by itself, as the cap counts it (the larger estimate, with the fee).
	perJobUsd: { mean: number; min: number; max: number; median: number };
}

export const endedByItself = (record: Pick<JobRecord, "outcome">) => record.outcome !== "refused" && record.outcome !== "not_finished";

export function summarize(records: readonly JobRecord[]): KindSummary {
	const calls = records.flatMap((record) => record.calls);
	const ended = records.filter(endedByItself);
	const costs = ended.map((record) => cappedUsd(record.calls)).sort((a, b) => a - b);
	const middle = Math.floor(costs.length / 2);
	const median = costs.length === 0 ? 0 : costs.length % 2 === 1 ? (costs[middle] ?? 0) : ((costs[middle - 1] ?? 0) + (costs[middle] ?? 0)) / 2;
	return {
		jobs: records.length,
		ended: ended.length,
		worker: totalsOf(calls.filter((call) => call.kind === "worker")),
		reader: totalsOf(calls.filter((call) => call.kind === "reader")),
		all: totalsOf(calls),
		perJobUsd: {
			mean: costs.length === 0 ? 0 : costs.reduce((sum, cost) => sum + cost, 0) / costs.length,
			min: costs[0] ?? 0,
			max: costs.at(-1) ?? 0,
			median,
		},
	};
}

// The kind of week a job was, for the report's breakdown.
export function weekKind(record: Pick<JobRecord, "torn" | "decision">): "torn receipt" | "rejected" | "clear" {
	if (record.torn) return "torn receipt";
	return record.decision === "reject" ? "rejected" : "clear";
}
