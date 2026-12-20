// The spending desk on Pi Durable, in a Durable Object (step 16, instruction 4). One object per
// conversation, named "<company>/<conversation>" (spec.md, sections 3 and 5). Pi saves the
// conversation as it goes, in the object's own storage, so a question cut off by a crash or an
// eviction goes on from where it stopped.
import { DurableObject } from "cloudflare:workers";
import { createModels } from "@earendil-works/pi-ai/models";
import { type EntryId, type EntryRecord, createRegistry, defineExtension, defineTool, Harness, section } from "@earendil-works/pi-durable";
import { obj, opt, str } from "@earendil-works/pi-schema";
import { PiHarness, type PiSession } from "agents/harness/pi";
import { Lifecycle } from "agents/lifecycle";
import { type AI, createAI } from "agents/models/pi-ai";
import * as core from "./core";
import { recordedPi } from "./recorded";
import { Meter, type ModelUsage } from "./usage";

// Each question goes into Pi's transcript as an entry of this kind, holding its operationId, so the
// tool's results can be told apart by question. The model still sees the question as a user message.
const QUESTION = "ledger.question";

// The one tool and the instructions, as a Pi extension, for one company.
function spendingDesk(company: string) {
	const sumPayments = defineTool({
		name: "sum_payments",
		description: core.TOOL_DESCRIPTION,
		// A house or category left out means all. Some models send null instead, which the tool also
		// takes as all (spec.md, section 3).
		parameters: obj({
			from: str({ description: core.INPUT_WORDS.from }),
			to: str({ description: core.INPUT_WORDS.to }),
			house: opt(str({ description: core.INPUT_WORDS.house })),
			category: opt(str({ description: core.INPUT_WORDS.category })),
		}),
		// It only reads, so after a crash Pi may run it again (spec.md, section 3).
		replay: "safe",
		async execute(args) {
			try {
				const result = core.sumPayments(company, args);
				// The model reads the output. The worker reads the total from details, which the model
				// never sees (spec.md, section 4).
				return { output: [{ type: "text", text: JSON.stringify(result) }], details: result };
			} catch (error) {
				return { output: [{ type: "text", text: core.toolErrorMessage(error) }], isError: true };
			}
		},
	});
	// Untagged, so the model gets the instructions word for word as on the SDK worker, not wrapped in
	// <job> tags (spec.md, section 5).
	const job = section("job", () => core.instructionsFor(company), { tag: false });
	return defineExtension({ name: "spending-desk", tools: [sumPayments], sections: [job] });
}

export class PiWorker extends DurableObject<Env> {
	// The company comes from this object's name, never from the model or a tool's input. An object
	// whose name has no company gets no tool, and refuses every call.
	readonly company = core.companyOf(this.ctx.id.name);
	// Pi's registry, made for this object alone: nothing about a conversation lives at module scope.
	readonly registry = createRegistry();
	readonly recorded = this.env.MODEL_MODE === "recorded";
	#ai: AI | undefined;

	readonly harness = new PiHarness({
		harness: ({ storage, context, instrument }) => {
			const models = createModels();
			// Live, the model is reached through Cloudflare (spec.md, section 6); in the tests, it is
			// the test model with the recorded answers.
			models.setProvider(this.recorded ? recordedPi.provider : this.ai.provider);
			return Harness.open(
				storage,
				instrument({
					models,
					registry: this.registry,
					// A question queued behind one that failed gets its own run, as on the SDK worker.
					// Pi's default, "keep", would leave it waiting until the next question came.
					settings: { afterFailedRun: "continue" },
				}),
				context,
			);
		},
		defaults: {
			// The model setting, PI_MODEL: moving the worker to another model changes it and nothing else.
			model: this.recorded ? recordedPi.getModel() : this.ai(this.env.PI_MODEL),
			maxTurns: core.MAX_TOOL_ROUNDS,
		},
	});

	// Cloudflare's models, through the Worker's AI binding: Workers AI runs its own models, and AI
	// Gateway passes the others to their vendors. Made for this object alone, and only when live.
	get ai(): AI {
		this.#ai ??= createAI({ binding: this.env.AI });
		return this.#ai;
	}

	// Wakes Pi after a crash or an eviction, so the cut-off question goes on without being asked again.
	readonly lifecycle = Lifecycle.install(this).use(this.harness);

	constructor(ctx: DurableObjectState, env: Env) {
		super(ctx, env);
		if (this.company !== undefined) this.registry.install(spendingDesk(this.company));
	}

	// Asks a question and waits for its answer (spec.md, section 5). Pi keeps one submission per
	// operationId, so asking again with the same ID gives the first answer.
	async ask(question: string, operationId: string): Promise<core.Answer> {
		if (this.company === undefined) throw new Error(core.NO_COMPANY);
		await this.harness.submit(question, { operationId, entry: { kind: QUESTION, data: { operationId } } });
		return this.result(operationId);
	}

	// Waits for a question's answer, without asking it again.
	async result(operationId: string): Promise<core.Answer> {
		if (this.company === undefined) throw new Error(core.NO_COMPANY);
		// Pi knows the question if it is still queued or running, or if its entry is in the transcript.
		const session = this.harness.session();
		const known =
			(await this.harness.pending()).some((op) => op.operationId === operationId) ||
			(await wholeTranscript(session)).some((entry) => entry.kind === QUESTION && questionOf(entry) === operationId);
		if (!known) return { status: "unknown" };
		const settled = await this.harness.wait(operationId);
		if (settled.status !== "done") return { status: "unanswered", reason: settled.reason ?? "no reason given" };
		return core.finish(settled.text ?? "", totalsFor(operationId, await wholeTranscript(session)));
	}

	// What a question used of the model, for the cost per job (step 16, instruction 5): the replies
	// Pi kept in the transcript for it, from before a crash too. A question it never got used nothing.
	async usage(operationId: string): Promise<ModelUsage> {
		if (this.company === undefined) throw new Error(core.NO_COMPANY);
		return usageFor(operationId, await wholeTranscript(this.harness.session()));
	}
}

// How many transcript entries are read from Pi's storage at a time.
const PAGE = 200;

// The whole transcript, oldest first. messages() gives only what the model sees now: a reset or a
// compaction hides the older entries from the model, but Pi keeps them in storage, and a question
// asked before them still has its answer and its totals.
async function wholeTranscript(session: PiSession): Promise<EntryRecord[]> {
	const entries: EntryRecord[] = [];
	for (;;) {
		const last = entries.at(-1);
		const page = await session.entries({ order: "ascending", ...(last ? { minEntryId: (last.id + 1) as EntryId } : {}) }, PAGE);
		entries.push(...page.items);
		if (page.items.length < PAGE) return entries;
	}
}

// The totals the tool returned for one question: its results between that question's entry and the
// next question's. Results from before a crash count, since Pi kept them.
function totalsFor(operationId: string, transcript: readonly EntryRecord[]): string[] {
	const totals: string[] = [];
	let current: string | undefined;
	for (const entry of transcript) {
		if (entry.kind === QUESTION) current = questionOf(entry);
		if (current !== operationId) continue;
		for (const message of entry.model ?? []) {
			if (message.role === "toolResult" && message.toolName === "sum_payments" && !message.isError) {
				const total = (message.details as { total?: unknown } | undefined)?.total;
				if (typeof total === "string") totals.push(total);
			}
		}
	}
	return totals;
}

// The model's replies to one question, between its entry and the next question's, added up.
function usageFor(operationId: string, transcript: readonly EntryRecord[]): ModelUsage {
	const meter = new Meter();
	let current: string | undefined;
	for (const entry of transcript) {
		if (entry.kind === QUESTION) current = questionOf(entry);
		if (current !== operationId) continue;
		for (const message of entry.model ?? []) if (message.role === "assistant") meter.recordReply(message);
	}
	return meter.usage();
}

function questionOf(entry: EntryRecord): string | undefined {
	const operationId = (entry.data as { operationId?: unknown } | undefined)?.operationId;
	return typeof operationId === "string" ? operationId : undefined;
}
