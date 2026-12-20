// The same spending desk on the OpenAI Agents SDK, in a Durable Object, from the same spec and the
// same core (step 16, instruction 4). It adds no durability of its own: the SDK saves nothing by
// itself, and this code saves nothing either. Everything lives in the object's memory, so a crash or
// an eviction loses the question being answered, the answers so far and the conversation.
import { DurableObject } from "cloudflare:workers";
import { Agent, MaxTurnsExceededError, run, setTracingDisabled, tool, user, type AgentInputItem } from "@openai/agents";
import { z } from "zod";
import * as core from "./core";
import { recordedSdkModel } from "./recorded";

// The SDK would otherwise try to send each run's trace to OpenAI's servers.
setTracingDisabled(true);

export class SdkWorker extends DurableObject<Env> {
	// The company comes from this object's name, never from the model or a tool's input. An object
	// whose name has no company refuses every call.
	readonly company = core.companyOf(this.ctx.id.name);
	readonly recorded = this.env.MODEL_MODE === "recorded";

	// In memory only: each question's answer by operationId, the conversation so far, and the end of
	// the queue of questions, which are answered one after another, as on Pi.
	readonly #answers = new Map<string, Promise<core.Answer>>();
	#history: AgentInputItem[] = [];
	#queue: Promise<unknown> = Promise.resolve();

	// Asks a question and waits for its answer (spec.md, section 5). Asking again with the same
	// operationId gives the first answer, for as long as this object stays in memory.
	async ask(question: string, operationId: string): Promise<core.Answer> {
		const company = this.company;
		if (company === undefined) throw new Error(core.NO_COMPANY);
		let answer = this.#answers.get(operationId);
		if (!answer) {
			answer = this.#queue.then(() => this.#answer(company, question));
			// One question's failure never stops the next.
			this.#queue = answer.catch(() => {});
			this.#answers.set(operationId, answer);
		}
		return answer;
	}

	// Waits for a question's answer, without asking it again.
	async result(operationId: string): Promise<core.Answer> {
		if (this.company === undefined) throw new Error(core.NO_COMPANY);
		return (await this.#answers.get(operationId)) ?? { status: "unknown" };
	}

	async #answer(company: string, question: string): Promise<core.Answer> {
		// Only the tests have a model so far. How the live ones are reached is decided before the
		// first paid run (spec.md, section 6). Until then a live question ends unanswered, with Pi's
		// reason for the same case, and costs nothing.
		if (!this.recorded) return { status: "unanswered", reason: "no_model" };
		const toolTotals: string[] = [];
		const sumPayments = tool({
			name: "sum_payments",
			description: core.TOOL_DESCRIPTION,
			// The SDK's strict schema makes the model send every input, so it sends null for all houses
			// or categories. A house or category left out is taken as all too (spec.md, section 3).
			parameters: z.object({
				from: z.string().describe(core.INPUT_WORDS.from),
				to: z.string().describe(core.INPUT_WORDS.to),
				house: z.string().nullish().describe(core.INPUT_WORDS.house),
				category: z.string().nullish().describe(core.INPUT_WORDS.category),
			}),
			execute: async (args) => {
				const result = core.sumPayments(company, args);
				// This question's totals, for the check on figures (spec.md, section 4).
				toolTotals.push(result.total);
				return JSON.stringify(result);
			},
			// The model gets what was wrong with its input, as on Pi, and nothing of any other error.
			errorFunction: (_context, error) => core.toolErrorMessage(error),
		});
		try {
			const agent = new Agent({
				name: "Spending desk",
				instructions: core.instructionsFor(company),
				tools: [sumPayments],
				model: recordedSdkModel(),
			});
			const result = await run(agent, [...this.#history, user(question)], {
				maxTurns: core.MAX_TOOL_ROUNDS,
				// A tool name the model gets wrong gives it an error result, and it goes on, as on Pi.
				toolNotFoundBehavior: "return_error_to_model",
			});
			// The conversation goes on from here. A question that fails leaves nothing in it, unlike on
			// Pi, which keeps what the model asked for and what the tool returned.
			this.#history = result.history;
			return core.finish(String(result.finalOutput ?? ""), toolTotals);
		} catch (error) {
			// Pi's reason words for the same endings, so the two workers can be compared. The error's own
			// words may name the model service, a request or a key, so they go to the log, for me, and
			// never to the builder.
			if (error instanceof MaxTurnsExceededError) return { status: "unanswered", reason: "turn_limit" };
			console.error("The SDK run failed:", error);
			return { status: "unanswered", reason: "model_error" };
		}
	}
}
