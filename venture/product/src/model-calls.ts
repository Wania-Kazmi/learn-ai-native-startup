// What each model call of a week's worker used (step 18, instruction 5: the cost per job), as the
// model service reported it. The worker's own turns are in Pi's transcript; the paper reader's calls
// are kept by the worker as they happen (src/week-worker.ts). Nothing is added up here: jobs/summary.ts
// adds the calls up for the cost report (docs/cost-report.md), so every token stays visible.
//
// The cost is pi-ai's estimate: the measured tokens at the prices in its catalog, in US dollars. It
// leaves out Unified Billing's 5% fee. costFromProvider says when the service gave the billed cost.
import type { AssistantMessage } from "@earendil-works/pi-ai";

export interface ModelCall {
	// The worker's own turn, or the paper reader's separate call.
	kind: "worker" | "reader";
	// For a worker's turn: the operation ID of the message that started its run.
	run: string | null;
	model: string;
	// The model the service says answered, when it says.
	responseModel: string | null;
	// "stop", "toolUse", "length", "error" or "aborted", as pi-ai reports it; "no_reply" when the call
	// threw before any reply.
	stopReason: string;
	errorMessage: string | null;
	input: number;
	output: number;
	cacheRead: number;
	cacheWrite: number;
	// Thinking tokens, part of output, when the service reports them.
	reasoning: number | null;
	costUsd: number;
	costFromProvider: boolean;
	timestamp: number;
	durationMs: number | null;
	// For a worker's turn: the tools it asked for.
	toolCalls: string[];
	// For a reader's call: whether its reply was a reading, the seven parts as JSON. A reply that
	// wasn't is paid for all the same, and its paper becomes questions. Null for a worker's turn.
	reading: boolean | null;
}

export function callOf(reply: AssistantMessage, kind: ModelCall["kind"], run: string | null): ModelCall {
	const used = reply.usage;
	return {
		kind,
		run,
		model: reply.model,
		responseModel: reply.responseModel ?? null,
		stopReason: reply.stopReason,
		errorMessage: reply.errorMessage ?? null,
		input: used.input,
		output: used.output,
		cacheRead: used.cacheRead,
		cacheWrite: used.cacheWrite,
		reasoning: used.reasoning ?? null,
		costUsd: used.cost.total,
		costFromProvider: used.cost.totalFromProvider === true,
		timestamp: reply.timestamp,
		durationMs: reply.durationMs ?? null,
		toolCalls: reply.content.flatMap((part) => (part.type === "toolCall" ? [part.name] : [])),
		reading: null,
	};
}

// Whether a run did nothing: the model never answered in it, and no call of it was charged for.
export function cameToNothing(calls: readonly ModelCall[], run: string): boolean {
	const FAILED = ["error", "aborted", "no_reply"];
	return calls.every((call) => call.run !== run || (FAILED.includes(call.stopReason) && call.costUsd === 0));
}

// A call that threw before the service replied: whatever it used, the service didn't say.
export function callWithoutReply(kind: ModelCall["kind"], model: string, timestamp: number, error: unknown): ModelCall {
	return {
		kind,
		run: null,
		model,
		responseModel: null,
		stopReason: "no_reply",
		errorMessage: error instanceof Error ? error.message : String(error),
		input: 0,
		output: 0,
		cacheRead: 0,
		cacheWrite: 0,
		reasoning: null,
		costUsd: 0,
		costFromProvider: false,
		timestamp,
		durationMs: Date.now() - timestamp,
		toolCalls: [],
		reading: kind === "reader" ? false : null,
	};
}
