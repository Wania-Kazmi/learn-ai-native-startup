// The same spending desk on the OpenAI Agents SDK, in a Durable Object, from the same spec
// (docs/spending-desk-spec.md, called spec.md in this file's comments) and the same core (step 16,
// instruction 4). It adds no durability of its own: the SDK saves nothing by
// itself, and this code saves nothing either. Everything lives in the object's memory, so a crash or
// an eviction loses the question being answered, the answers so far and the conversation.
import { DurableObject } from "cloudflare:workers";
import { createModels } from "@earendil-works/pi-ai/models";
import { Agent, MaxTurnsExceededError, ModelBehaviorError, run, setTracingDisabled, tool, user, type AgentInputItem, type Model } from "@openai/agents";
import { createAI } from "agents/models/pi-ai";
import { z } from "zod";
import * as core from "./core";
import { recordedSdkModel } from "./recorded";
import { MeteredModel, PiAiModel } from "./sdk-model";
import { Meter, type ModelUsage } from "./usage";

// The SDK would otherwise try to send each run's trace to OpenAI's servers.
setTracingDisabled(true);

export class SdkWorker extends DurableObject<Env> {
	// The company comes from this object's name, never from the model or a tool's input. An object
	// whose name has no company refuses every call.
	readonly company = core.companyOf(this.ctx.id.name);
	readonly recorded = this.env.MODEL_MODE === "recorded";

	// In memory only: each question's answer and what it used of the model, by operationId, the
	// conversation so far, and the end of the queue of questions, which are answered one after
	// another, as on Pi.
	readonly #answers = new Map<string, Promise<core.Answer>>();
	readonly #usage = new Map<string, Meter>();
	#history: AgentInputItem[] = [];
	#queue: Promise<unknown> = Promise.resolve();
	#live: PiAiModel | undefined;

	// Asks a question and waits for its answer (spec.md, section 5). Asking again with the same
	// operationId gives the first answer, for as long as this object stays in memory.
	async ask(question: string, operationId: string): Promise<core.Answer> {
		const company = this.company;
		if (company === undefined) throw new Error(core.NO_COMPANY);
		let answer = this.#answers.get(operationId);
		if (!answer) {
			answer = this.#queue.then(() => this.#answer(company, question, operationId));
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

	// What a question used of the model, for the cost per job (step 16, instruction 5), for as long
	// as this object stays in memory. A question it never got used nothing.
	async usage(operationId: string): Promise<ModelUsage> {
		if (this.company === undefined) throw new Error(core.NO_COMPANY);
		return (this.#usage.get(operationId) ?? new Meter()).usage();
	}

	// The model setting, SDK_MODEL, reached through Cloudflare the way the Pi worker reaches its model:
	// through pi-ai, by the bridge in src/sdk-model.ts (spec.md, section 6).
	#liveModel(): PiAiModel {
		if (!this.#live) {
			const ai = createAI({ binding: this.env.AI });
			const models = createModels();
			models.setProvider(ai.provider);
			this.#live = new PiAiModel({
				model: ai(this.env.SDK_MODEL),
				complete: (model, context, options) => models.completeSimple(model, context, options),
				sessionId: this.ctx.id.toString(),
			});
		}
		return this.#live;
	}

	async #answer(company: string, question: string, operationId: string): Promise<core.Answer> {
		const meter = new Meter();
		this.#usage.set(operationId, meter);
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
			// Input the schema rejects gets the message below. Input that isn't JSON never reaches this
			// function: the SDK itself tells the model to try again with valid JSON.
			errorFunction: (_context, error) => (isInvalidInput(error) ? invalidInputMessage() : core.toolErrorMessage(error)),
		});
		try {
			// The test model in the tests, the model setting live. The meter counts every call either way.
			const model: Model = new MeteredModel(this.recorded ? recordedSdkModel() : this.#liveModel(), meter);
			const agent = new Agent({
				name: "Spending desk",
				instructions: core.instructionsFor(company),
				tools: [sumPayments],
				model,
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

// The SDK's error for a tool's input that its schema rejected. The SDK names it
// InvalidToolInputError, but doesn't export it.
function isInvalidInput(error: unknown): boolean {
	return error instanceof ModelBehaviorError && error.name === "InvalidToolInputError";
}

// Pi's harness names each problem and repeats what the model sent. The SDK keeps a tool's input from
// its error function by default (OPENAI_AGENTS_DONT_LOG_TOOL_DATA), which this code doesn't change,
// so the model is told instead what input the tool needs.
const INVALID_INPUT =
	'Validation failed for tool "sum_payments": its input must be a JSON object with from and to, ' +
	"each a day written YYYY-MM-DD; house and category may each be text, null or left out.";

function invalidInputMessage(): string {
	return INVALID_INPUT;
}
