// What one question used of the model: its calls, its tokens and what they cost, and the tool
// calls its replies asked for (step 16, instruction 5). Both workers count in this one way, so their
// cost per job compares fairly.
import type { AssistantMessage } from "@earendil-works/pi-ai";

export type ModelUsage = {
	modelCalls: number;
	// Input tokens include those read from and written to the prompt cache.
	inputTokens: number;
	outputTokens: number;
	// The measured tokens at the prices in pi-ai's catalog, in US dollars: an estimate of the bill.
	costUsd: number;
	// The models that answered, in the order they first did.
	models: string[];
	// The tool calls in the model's replies, failed ones included, since a call that fails returns no
	// total: the eval's check on a refusal needs to know the tool was called (eval/checks.ts). A
	// failed reply's calls don't count: no worker runs them.
	toolCalls: number;
};

export class Meter {
	#calls = 0;
	#inputTokens = 0;
	#outputTokens = 0;
	#costUsd = 0;
	#toolCalls = 0;
	readonly #models: string[] = [];

	// One model call.
	record(call: { inputTokens: number; outputTokens: number; costUsd: number; model?: string | undefined; toolCalls?: number }): void {
		this.#calls += 1;
		this.#inputTokens += call.inputTokens;
		this.#outputTokens += call.outputTokens;
		this.#costUsd += call.costUsd;
		this.#toolCalls += call.toolCalls ?? 0;
		if (call.model !== undefined && !this.#models.includes(call.model)) this.#models.push(call.model);
	}

	// One call made through pi-ai, whose reply holds the call's tokens and cost.
	recordReply(reply: AssistantMessage): void {
		const used = reply.usage;
		this.record({
			inputTokens: used.input + used.cacheRead + used.cacheWrite,
			outputTokens: used.output,
			costUsd: used.cost.total,
			model: reply.model,
			toolCalls: failed(reply) ? 0 : reply.content.filter((part) => part.type === "toolCall").length,
		});
	}

	usage(): ModelUsage {
		return {
			modelCalls: this.#calls,
			inputTokens: this.#inputTokens,
			outputTokens: this.#outputTokens,
			costUsd: this.#costUsd,
			models: [...this.#models],
			toolCalls: this.#toolCalls,
		};
	}
}

// A reply the model service ended with an error, or that was aborted.
function failed(reply: AssistantMessage): boolean {
	return reply.stopReason === "error" || reply.stopReason === "aborted";
}
