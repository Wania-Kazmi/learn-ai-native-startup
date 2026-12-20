// The eval's provider for Promptfoo (promptfooconfig.yaml): asks one golden question of one worker
// through the eval's door of a local dev server that npm run eval started, and gives Promptfoo the
// answer, what it cost and its tokens. Each question goes into a new conversation of the made-up
// builder, so no question sees another's.
import type { ApiProvider, CallApiContextParams, ProviderOptions, ProviderResponse } from "promptfoo";
import type { Answer } from "../src/core.ts";
import type { ModelUsage } from "../src/usage.ts";

type DoorConfig = { baseUrl?: string; worker?: string };

// Node's fetch waits five minutes for a reply's headers. A job can take longer, for example while Pi
// waits to try a failed model call again, so the provider waits up to four times.
const WAITS = 4;

export default class EvalDoorProvider implements ApiProvider {
	readonly #id: string;
	readonly #baseUrl: string;
	readonly #worker: "pi" | "sdk";
	readonly #send: typeof fetch;
	// A question costs money once asked: Promptfoo must never ask it again by itself.
	readonly handlesOwnRetries = true;

	// Promptfoo gives only the options. The tests also give a stand-in for fetch.
	constructor(options: ProviderOptions = {}, send: typeof fetch = (input, init) => fetch(input, init)) {
		const config = (options.config ?? {}) as DoorConfig;
		if (config.worker !== "pi" && config.worker !== "sdk") throw new Error('The provider\'s config needs worker: "pi" or "sdk".');
		// Only a dev server on this computer: never a deployed Worker.
		if (!config.baseUrl?.startsWith("http://127.0.0.1:")) {
			throw new Error("The provider asks only a dev server on this computer, at http://127.0.0.1:<port>.");
		}
		this.#baseUrl = config.baseUrl;
		this.#worker = config.worker;
		this.#send = send;
		this.#id = options.id ?? `eval-door:${config.worker}`;
	}

	id(): string {
		return this.#id;
	}

	async callApi(prompt: string, context?: CallApiContextParams): Promise<ProviderResponse> {
		const run = process.env.EVAL_RUN_ID;
		if (!run) return { error: "EVAL_RUN_ID isn't set: run the eval with npm run eval." };
		const caseId = String(context?.vars?.case_id ?? "");
		const question = {
			worker: this.#worker,
			conversation: `demo-builder/eval-${run}-${caseId}`,
			question: prompt,
			operationId: `eval-${run}-${caseId}`,
		};
		const request = { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(question) };
		let response: Response | undefined;
		for (let wait = 1; !response; wait += 1) {
			try {
				response = await this.#send(`${this.#baseUrl}/eval/ask`, request);
			} catch (error) {
				// The same request again is safe: a question asked keeps its answer under its operationId,
				// on both workers, so asking again waits for that answer and never runs the question twice.
				if (tookTooLong(error) && wait < WAITS) continue;
				if (tookTooLong(error)) return { error: `The eval's door at ${this.#baseUrl} didn't answer within ${WAITS * 5} minutes.` };
				return { error: `The eval's door at ${this.#baseUrl} didn't answer: ${error instanceof Error ? error.message : String(error)}` };
			}
		}
		// The report is committed, and a dev server's error page can name folders on this computer,
		// so only the door's own words for a request it refused are passed on.
		if (response.status >= 500) return { error: `The eval's door answered ${response.status}. The dev server's log has the details.` };
		if (!response.ok) return { error: `The eval's door answered ${response.status}: ${oneLine(await response.text())}` };
		const { answer, usage } = (await response.json()) as { answer: Answer; usage: ModelUsage };
		return {
			output: answer.status === "done" ? answer.text : `(no answer: ${answer.status === "unanswered" ? answer.reason : "unknown"})`,
			cost: usage.costUsd,
			tokenUsage: {
				prompt: usage.inputTokens,
				completion: usage.outputTokens,
				total: usage.inputTokens + usage.outputTokens,
				numRequests: usage.modelCalls,
			},
			metadata: { answer, usage },
		};
	}
}

// Node's fetch gave up waiting for the reply's headers.
function tookTooLong(error: unknown): boolean {
	return (error as { cause?: { code?: unknown } } | undefined)?.cause?.code === "UND_ERR_HEADERS_TIMEOUT";
}

// Text on one line, cut to 200 characters.
function oneLine(text: string): string {
	return text.replace(/\s+/g, " ").trim().slice(0, 200);
}
