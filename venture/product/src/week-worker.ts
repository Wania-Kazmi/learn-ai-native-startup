// The worker for one checked week (spec.md, sections 1, 4, 5 and 7; book lessons 33.3 and 33.5): one
// Durable Object per checked week, named "company:<company>:conversation:<week>" (my choice of 22
// December 2026), running Pi Durable. Pi keeps the conversation, the waiting tool call and every key
// a tool kept with api.memo() in this object's own storage, so a crash or an eviction goes on from
// where it stopped, and a tool that waits for our reviewer holds no process.
//
// - The company and the week come from the object's name, never from a tool's input, a message, a
//   paper or the model. Until step 20, the caller of an upload is named by whoever calls the object;
//   the door checks that principal's role in the company's members every time.
// - The model is offered five tools (src/tools/), each run with replay "safe": every side effect sits
//   behind a key kept with api.memo() before the door call.
// - A conversation keeps the release it started on (spec.md, section 7): recorded in `assignments` at
//   its first message, with the release's model, its instructions (checked against the release's
//   SHA-256) and its tools, kept here to its end.
// - The worker's record: a step for each tool call (an afterTool hook), and an outcome for each run,
//   recorded when its result is asked for.
// - What each model call used (step 18, instruction 5): the worker's turns are in Pi's transcript,
//   and the paper reader's calls are kept here as they happen, for usage(). The cost run can stop a
//   run that runs too long or costs too much (stop()).
import type { Context } from "@earendil-works/chord/context";
import { DurableObject } from "cloudflare:workers";
import { createModels } from "@earendil-works/pi-ai/models";
import {
	createRegistry,
	defineExtension,
	defineSignal,
	defineTool,
	type EntryRecord,
	Harness,
	type HookApi,
	hook,
	LiveDoc,
	section,
	type SignalResult,
	type TaskId,
	type ToolExecutionApi,
	type ToolExecutionResult,
	type ToolHookCall,
	type ToolPark,
	type ToolRegistration,
	ToolTask,
} from "@earendil-works/pi-durable";
import { obj, oneOf } from "@earendil-works/pi-schema";
import { PiHarness, ROOT_SESSION } from "agents/harness/pi";
import { Lifecycle } from "agents/lifecycle";
import { type AI, createAI } from "agents/models/pi-ai";
import { z } from "zod";
import { signLink } from "./approval-link";
import { createDoor, type Door } from "./dsor/door";
import PROMPTS from "./generated/prompts.json";
import { type LedgerRecords, ledgerRecords } from "./ledger/records";
import { callOf, callWithoutReply, type ModelCall } from "./model-calls";
import { recordedPi, recordedReader } from "./recorded";
import { holdAt } from "./testing/holds";
import { addPaper, importWeek, TOOLS } from "./tools";
import { failureWords } from "./tools/failure";
import { wholeTranscript } from "./transcript";
import { isWait, type ToolContext, type ToolDefinition } from "./tools/types";
import { sha256Hex } from "./week/canonical";
import { isIsoWeek } from "./week/dates";
import type { PaperMediaType } from "./week/media";
import { parseReaderAnswer } from "./week/reading";

// At most 12 tool rounds a run (spec.md, section 7).
export const MAX_TOOL_ROUNDS = 12;

// Who the worker is, in every company's members.
export const WORKER_PRINCIPAL = "agent:week-worker";

// The reader's instructions (spec.md, section 4): my co-founder's draft, mine to check with the
// fifty jobs.
const READER_PROMPT_FILE = "prompts/paper-reader.v1.md";

// Each message goes into Pi's transcript as an entry of this kind, holding its operation ID, so a
// tool call's step can name the run it belongs to.
const MESSAGE = "ledger.message";

// This object's own keys, in its storage beside Pi's.
const RELEASE_KEY = "ledger:release";
const APPROVAL_TASK = "ledger:approval-task:";
const UPLOAD_KEPT = "ledger:upload:";
const WEEK_KEPT = "ledger:week:";
// Each call of the paper reader, under its time, so they list in the order they were made.
const READER_CALL = "ledger:reader-call:";

const NAME = /^company:([^:]+):conversation:([^:]+)$/;

// The name of a week's object, and the company and week it names.
export const weekObjectName = (company: string, week: string) => `company:${company}:conversation:${week}`;

export function weekOfName(name: string | undefined): { company: string; week: string } | undefined {
	const match = name === undefined ? null : NAME.exec(name);
	const company = match?.[1];
	const week = match?.[2];
	if (company === undefined || week === undefined || !isIsoWeek(week)) return undefined;
	return { company, week };
}

// Our reviewer's click, delivered to the waiting request_approval once the review page has claimed
// it in the approval's record (src/review.ts). The record, not this signal, says what was decided.
const Review = defineSignal({ name: "ledger.review", version: 1, schema: obj({ decision: oneOf(["approve", "reject"]) }) });

// The release a conversation started on, kept to its end.
interface KeptRelease {
	id: string;
	model: string;
	prompt: string;
	text: string;
	tools: string[];
}

export interface WeekApproval {
	id: string;
	week: string;
	reviewer: string;
	status: "waiting" | "approved" | "rejected" | "expired";
	expiresAt: number;
	// The signed link, for me: the model never sees it.
	link: string;
}

export type Upload = { status: string; [detail: string]: unknown };

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

function base64Of(bytes: Uint8Array): string {
	let binary = "";
	for (let at = 0; at < bytes.length; at += 0x8000) binary += String.fromCharCode(...bytes.subarray(at, at + 0x8000));
	return btoa(binary);
}

const text = (words: string, isError = false): ToolExecutionResult => ({ output: [{ type: "text", text: words }], ...(isError ? { isError: true } : {}) });

// The operation ID that a message's entry holds: the run its replies belong to.
function runOf(entry: EntryRecord): string | null {
	const operationId = (entry.data as { operationId?: unknown } | undefined)?.operationId;
	return typeof operationId === "string" ? operationId : null;
}

export class WeekWorker extends DurableObject<Env> {
	readonly #week = weekOfName(this.ctx.id.name);
	// Pi's registry, made for this object alone: nothing about a conversation lives at module scope.
	readonly registry = createRegistry();
	readonly recorded = this.env.MODEL_MODE === "recorded";
	readonly door: Door = createDoor(this.env);
	#ai: AI | undefined;
	#records: LedgerRecords | undefined;
	#piTools: ToolRegistration[] = [];

	readonly harness = new PiHarness({
		harness: ({ storage, context, instrument }) => {
			const models = createModels();
			// Live, the models are reached through Cloudflare (spec.md, section 7); in the tests, the
			// worker's model is the test model with the recorded answers.
			models.setProvider(this.recorded ? recordedPi.provider : this.ai.provider);
			return Harness.open(
				storage,
				instrument({
					models,
					registry: this.registry,
					// A message queued behind a run that failed gets its own run, and a round's tool calls run
					// one at a time, in the order the model asked: two calls on the same week never run at once.
					settings: { afterFailedRun: "continue", toolExecution: "sequential" },
				}),
				context,
			);
		},
		// The model comes from the conversation's release, set when the conversation starts.
		defaults: { maxTurns: MAX_TOOL_ROUNDS },
	});

	// Wakes Pi after a crash or an eviction, and when a waiting call's deadline comes.
	readonly lifecycle = Lifecycle.install(this).use(this.harness);

	constructor(ctx: DurableObjectState, env: Env) {
		super(ctx, env);
		if (this.#week === undefined) return;
		this.#piTools = TOOLS.filter((tool) => tool.offeredToModel).map((tool) => this.#piTool(tool));
		const instructions = section("release", () => this.#kept()?.text, { tag: false });
		const steps = hook(ToolTask, { afterTool: (call, result, api, context) => this.#recordStep(call, result, api, context) });
		const lastRounds = hook(ToolTask, { beforeTool: (call, api, context) => this.#tooLateInTheRun(call, api, context) });
		this.registry.install(defineExtension({ name: "week-worker", tools: this.#piTools, sections: [instructions], hooks: [steps, lastRounds] }));
		// After a restart, the conversation's model is routed again.
		const kept = this.#kept();
		if (kept !== undefined && !this.recorded) this.ai(kept.model);
	}

	// Cloudflare's models, through the Worker's AI binding. Made for this object alone, and only live.
	get ai(): AI {
		this.#ai ??= createAI({ binding: this.env.AI });
		return this.#ai;
	}

	get records(): LedgerRecords {
		this.#records ??= ledgerRecords(this.env, this.#parts().company);
		return this.#records;
	}

	#parts(): { company: string; week: string } {
		if (this.#week === undefined) throw new Error("This object's name gives no company and week, so it does nothing.");
		return this.#week;
	}

	#kept(): KeptRelease | undefined {
		return this.ctx.storage.kv.get<KeptRelease>(RELEASE_KEY);
	}

	// Kept for the whole week, in this object's storage, across tool calls and crashes.
	async #remember<T>(name: string, make: () => T | Promise<T>): Promise<T> {
		const key = WEEK_KEPT + name;
		const stored = this.ctx.storage.kv.get<T>(key);
		if (stored !== undefined) return stored;
		const value = await make();
		this.ctx.storage.kv.put(key, value);
		return value;
	}

	// The builder's uploads (spec.md, section 1), on the builder's behalf, outside the model's run.
	// The same operation ID again gets the first answer, and is recorded once.
	importWeek(principal: string, csv: string, fileName: string, operationId: string): Promise<Upload> {
		return this.#upload(importWeek, { csv, fileName }, principal, operationId);
	}

	addPaper(principal: string, bytes: Uint8Array, fileName: string, operationId: string): Promise<Upload> {
		return this.#upload(addPaper, { fileBase64: base64Of(bytes), fileName }, principal, operationId);
	}

	async #upload<Input>(tool: ToolDefinition<Input>, input: unknown, principal: string, operationId: string): Promise<Upload> {
		const { company, week } = this.#parts();
		const parsed = tool.input.safeParse(input);
		if (!parsed.success) return { status: "refused", reason: z.prettifyError(parsed.error) };
		const kept = `${UPLOAD_KEPT}${operationId}:`;
		const context: ToolContext = {
			caller: { company, principal },
			week,
			door: this.door,
			records: this.records,
			readPaper: () => Promise.reject(new Error("An upload reads no paper.")),
			remember: (name, make) => this.#remember(name, make),
			keep: async (name, make) => {
				const stored = this.ctx.storage.kv.get(kept + name);
				if (stored !== undefined) return stored as Awaited<ReturnType<typeof make>>;
				const value = await make();
				this.ctx.storage.kv.put(kept + name, value);
				return value;
			},
			now: () => Date.now(),
			hold: holdAt,
			answer: () => Promise.resolve(undefined),
		};
		try {
			const answer = await tool.run(parsed.data, context);
			if (isWait(answer)) return { status: "failed", reason: `${tool.name} can't wait.` };
			return (answer.data as Upload | undefined) ?? { status: answer.isError ? "refused" : "done", reason: answer.text };
		} catch (error) {
			return { status: "failed", reason: failureWords(tool.name, error) };
		}
	}

	// A message to the worker. It returns once Pi has the message: result() waits for the run. The
	// same operation ID again is refused as already accepted, and nothing runs.
	async start(text: string, operationId: string): Promise<{ accepted: boolean }> {
		this.#parts();
		const release = await this.#release();
		const model = this.recorded ? recordedPi.getModel() : this.ai(release.model);
		await this.harness.root({
			agent: {
				model: { provider: model.provider, modelId: model.id },
				tools: this.#piTools.filter((tool) => release.tools.includes(tool.name)),
			},
		});
		const receipt = await this.harness.submit(text, { operationId, entry: { kind: MESSAGE, data: { operationId } } });
		return { accepted: receipt.accepted };
	}

	// The conversation's release: the one it started on, or, at its first message, the company's
	// release now, recorded in `assignments`.
	async #release(): Promise<KeptRelease> {
		const kept = this.#kept();
		if (kept !== undefined) return kept;
		const id = await this.records.assign(this.#parts().week, this.ctx.id.name ?? "");
		if (id === undefined) throw new Error("This company has no settings, so the worker has no release.");
		const release = await this.records.release(id);
		if (release === undefined) throw new Error(`The release ${id} doesn't exist.`);
		const instructions = (PROMPTS as Record<string, string | undefined>)[release.prompt];
		if (instructions === undefined || `${sha256Hex(instructions)}` !== release.promptSha256) {
			throw new Error(`The release ${id} names ${release.prompt}, but the Worker's copy of that file isn't the one it names.`);
		}
		const fresh: KeptRelease = { id: release.id, model: release.model, prompt: release.prompt, text: instructions, tools: release.tools };
		this.ctx.storage.kv.put(RELEASE_KEY, fresh);
		return fresh;
	}

	// How a run ended: done, stopped at the limit of tool rounds, or failed. Recorded once.
	async result(operationId: string): Promise<{ status: string; text?: string }> {
		const { week } = this.#parts();
		const release = this.#kept();
		// No message ever started here, so Pi has nothing to wait for.
		if (release === undefined || !(await this.#started())) return { status: "unknown" };
		const settled = await this.harness.wait(operationId);
		if (settled.status !== "done" && settled.reason === "not_found") return { status: "unknown" };
		const ended =
			settled.status === "done"
				? { outcome: "done" as const, text: settled.text ?? "" }
				: settled.reason === "turn_limit"
					? { outcome: "stopped" as const, text: await this.#stoppedWords(week) }
					: { outcome: "failed" as const, text: `The run ended without an answer (${settled.reason ?? "no reason given"}).` };
		await this.records.recordOutcome({ week, run: operationId, outcome: ended.outcome, text: ended.text, release: release.id });
		return { status: ended.outcome, text: ended.text };
	}

	// What a run stopped at its limit of tool rounds says. A week may go back before the last round, so
	// the words say whether it has, read through the door; if the week can't be read now, they don't.
	async #stoppedWords(week: string): Promise<string> {
		const stopped = `Stopped after ${MAX_TOOL_ROUNDS} tool rounds, the most one run may take, before the worker finished.`;
		const seen = await this.door
			.query({ company: this.#parts().company, principal: WORKER_PRINCIPAL }, { operation: "show_week", input: { week } })
			.catch(() => undefined);
		if (seen?.outcome === "OK" && seen.value.sentBack) return `${stopped} The week ${week} has already gone back to the builder, and nothing more goes back.`;
		return `${stopped} A person should look at the week.`;
	}

	// The approvals this week's worker asked for, each with its signed link, for me (spec.md,
	// section 5). How a link reaches our reviewer waits for step 20.
	async approvals(): Promise<WeekApproval[]> {
		const { company, week } = this.#parts();
		const rows = await this.records.weekApprovals(week);
		return Promise.all(
			rows.map(async (row) => {
				const token = await signLink(this.env.APPROVAL_SECRET, {
					purpose: "review_week",
					company,
					week: row.week,
					approval: row.id,
					reviewer: row.reviewer,
					expires: row.expiresAt,
				});
				return { id: row.id, week: row.week, reviewer: row.reviewer, status: row.status, expiresAt: row.expiresAt, link: `/review?token=${encodeURIComponent(token)}` };
			}),
		);
	}

	// Our reviewer's click, already claimed in the approval's record by the review page: wakes the
	// request_approval call that waits on it, which reads the record itself.
	async reviewed(approval: string, decision: "approve" | "reject"): Promise<SignalResult | "unknown"> {
		this.#parts();
		const taskId = this.ctx.storage.kv.get<TaskId>(`${APPROVAL_TASK}${approval}`);
		if (taskId === undefined) return "unknown";
		return this.harness.signal(taskId, Review, `review:${approval}`, { decision });
	}

	// Whether a run is still going: queued, running, or parked while it waits for our reviewer. It
	// waits for nothing, unlike result(). No message ever started here, so nothing runs.
	async running(operationId: string): Promise<boolean> {
		this.#parts();
		if (this.#kept() === undefined) return false;
		return (await this.harness.pending()).some((operation) => operation.operationId === operationId);
	}

	// What every model call of this week used, oldest first (step 18, instruction 5): the paper
	// reader's calls, kept as they were made, and the worker's turns, from every reply Pi kept in the
	// transcript, failed and aborted ones too, each with the run it belongs to.
	async usage(): Promise<ModelCall[]> {
		this.#parts();
		const calls: ModelCall[] = [...this.ctx.storage.kv.list<ModelCall>({ prefix: READER_CALL })].map(([, call]) => call);
		if (await this.#started()) {
			let run: string | null = null;
			for (const entry of await wholeTranscript(this.harness.session())) {
				if (entry.kind === MESSAGE) run = runOf(entry);
				for (const message of entry.model ?? []) if (message.role === "assistant") calls.push(callOf(message, "worker", run));
			}
		}
		return calls.sort((a, b) => a.timestamp - b.timestamp);
	}

	// The model reads a paper through a separate call with its own instructions, never through the
	// worker's conversation (spec.md, section 4).
	async #readPaper(bytes: Uint8Array, mediaType: PaperMediaType): Promise<string> {
		const instructions = (PROMPTS as Record<string, string | undefined>)[READER_PROMPT_FILE];
		if (instructions === undefined) throw new Error(`The reader's instructions, ${READER_PROMPT_FILE}, are missing.`);
		const models = createModels();
		models.setProvider(this.recorded ? recordedReader.provider : this.ai.provider);
		const model = this.recorded ? recordedReader.getModel() : this.ai(this.#kept()?.model ?? "");
		const started = Date.now();
		let response: Awaited<ReturnType<typeof models.complete>>;
		try {
			response = await models.complete(model, {
				systemPrompt: instructions,
				messages: [
					{
						role: "user",
						content: [
							{ type: "text", text: "Read this paper." },
							{ type: "image", data: base64Of(bytes), mimeType: mediaType },
						],
						timestamp: started,
					},
				],
			});
		} catch (error) {
			this.#keepReaderCall(callWithoutReply("reader", model.id, started, error));
			throw error;
		}
		// Kept before anything else, failed replies too: each call counts in the cost, whatever it said.
		const failed = response.stopReason === "error" || response.stopReason === "aborted";
		const text = response.content.flatMap((block) => (block.type === "text" ? [block.text] : [])).join("");
		this.#keepReaderCall({ ...callOf(response, "reader", null), reading: !failed && parseReaderAnswer(text).ok });
		if (failed) throw new Error(`The reader couldn't read the paper: ${response.errorMessage ?? response.stopReason}`);
		return text;
	}

	// Stops a run that is going, or withdraws it while it waits its turn (step 18, instruction 5: the
	// cost run stops a job that runs too long or costs too much). Whether there was one to stop. A
	// tool call under way when it stops runs on until it returns: read_papers doesn't stop between
	// papers.
	async stop(operationId: string): Promise<boolean> {
		this.#parts();
		if (!(await this.#started())) return false;
		return this.harness.abort({ operationId });
	}

	// Whether this week's conversation exists: start() makes it, with its release's model and tools.
	// Asking doesn't make it (sessions.list(), in node_modules/agents/docs/harnesses/pi.md), unlike
	// reading its transcript or waiting on a run, which would make it from the defaults alone, with no
	// model: its first message would then end unanswered.
	async #started(): Promise<boolean> {
		if (this.#kept() === undefined) return false;
		return (await this.harness.sessions.list()).some((session) => session.id === ROOT_SESSION);
	}

	#keepReaderCall(call: ModelCall): void {
		this.ctx.storage.kv.put(`${READER_CALL}${String(call.timestamp).padStart(15, "0")}:${crypto.randomUUID()}`, call);
	}

	// One of src/tools/ as a Pi tool: the JSON Schema of its Zod input, which Pi checks before it runs
	// (so a key it doesn't name, such as a company, is an error result), then the input checked again
	// by Zod, and the tool run with this conversation's context.
	#piTool(tool: ToolDefinition<unknown>): ToolRegistration {
		const { $schema: _schema, ...parameters } = z.toJSONSchema(tool.input) as Record<string, unknown>;
		return defineTool({
			name: tool.name,
			description: tool.description,
			parameters,
			replay: "safe",
			execute: async (args, api, context): Promise<ToolExecutionResult | ToolPark> => {
				const parsed = tool.input.safeParse(args);
				if (!parsed.success) return text(`${tool.name} takes no such input: ${z.prettifyError(parsed.error)}`, true);
				try {
					const answer = await tool.run(parsed.data, this.#toolContext(api, context));
					if (isWait(answer)) return { kind: "sleep", signals: [Review.key(answer.wait.key)], until: answer.wait.until };
					return text(answer.text, answer.isError === true);
				} catch (error) {
					return text(failureWords(tool.name, error), true);
				}
			},
		});
	}

	#toolContext(api: ToolExecutionApi, context: Context): ToolContext {
		const { company, week } = this.#parts();
		const release = this.#kept()?.id;
		return {
			caller: { company, principal: WORKER_PRINCIPAL },
			week,
			...(release === undefined ? {} : { release }),
			door: this.door,
			records: this.records,
			readPaper: (bytes, mediaType) => this.#readPaper(bytes, mediaType),
			remember: (name, make) => this.#remember(name, make),
			keep: async (name, make) => {
				const stored = await api.memo(name, context);
				if (stored !== undefined) return stored as Awaited<ReturnType<typeof make>>;
				return (await api.memo(name, (await make()) as never, context)) as Awaited<ReturnType<typeof make>>;
			},
			now: () => api.now(),
			hold: holdAt,
			answer: async (key) => {
				const state = await api.readSignal(Review, key, context);
				if (state === undefined) return undefined;
				return state.kind === "value" ? { kind: "value", value: state.value } : { kind: "expired" };
			},
			waitsFor: (approval) => this.ctx.storage.kv.put(`${APPROVAL_TASK}${approval}`, api.taskId),
		};
	}

	// Nothing goes back in a run's last tool round (spec.md, section 7). Pi still runs the tools of the
	// round that reaches the limit, then ends the run (its README, "Turn limits"), and counts the round
	// before its tools run, so in that round the run's turns already equal the limit. There,
	// send_back_week is blocked. request_approval is blocked from the round before: an approval given
	// then could be used only in the last round, where nothing goes back, so our reviewer would be asked
	// for nothing. The model reads why. A week sent back in an earlier round stays sent back, even when
	// the run then reaches its limit; result() says so. A throw here blocks the call too.
	async #tooLateInTheRun(call: ToolHookCall, api: HookApi, context: Context): Promise<{ block: string } | undefined> {
		const from = call.name === "send_back_week" ? MAX_TOOL_ROUNDS : call.name === "request_approval" ? MAX_TOOL_ROUNDS - 1 : undefined;
		if (from === undefined) return undefined;
		const live = await api.snapshot(LiveDoc, api.conversationId, context);
		const round = live?.run?.turns ?? 0;
		if (round < from) return undefined;
		if (call.name === "send_back_week") {
			return { block: `This is tool round ${round}, the last one a run may take, so the week isn't sent back in it. A person should look at the week.` };
		}
		return {
			block: `This is tool round ${round} of ${MAX_TOOL_ROUNDS}: after our reviewer's answer, the week couldn't go back in this run, so they aren't asked now. A person should look at the week.`,
		};
	}

	// Each tool call is a step of the worker's record, ok or error, named by the run's message
	// (spec.md, section 7). The hook runs on every result, the Harness's own error results included.
	async #recordStep(call: ToolHookCall, result: ToolExecutionResult, api: HookApi, context: Context): Promise<undefined> {
		try {
			const live = await api.snapshot(LiveDoc, api.conversationId, context);
			const first = live?.run?.first;
			const entry: EntryRecord | undefined = first === undefined ? undefined : await api.entry(first, context);
			const operationId = entry?.kind === MESSAGE ? (entry.data as { operationId?: unknown } | undefined)?.operationId : undefined;
			const run = typeof operationId === "string" ? operationId : `task:${live?.run?.taskId ?? api.taskId}`;
			const step = { week: this.#parts().week, run, callId: call.id, tool: call.name, status: result.isError === true ? ("error" as const) : ("ok" as const) };
			// A brief database error doesn't lose the step: it is tried three times.
			for (const pause of [0, 200, 1000]) {
				if (pause > 0) await new Promise((resolve) => setTimeout(resolve, pause));
				try {
					await this.records.recordStep(step);
					return undefined;
				} catch (error) {
					if (pause === 1000) throw error;
				}
			}
		} catch (error) {
			console.error(`The worker's step for ${call.name} couldn't be recorded: ${message(error)}`);
		}
		return undefined;
	}
}
