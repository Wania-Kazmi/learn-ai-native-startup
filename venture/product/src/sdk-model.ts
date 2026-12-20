// The bridge from the OpenAI Agents SDK to Cloudflare's models (step 16, instruction 5), my
// co-founder's choice within my answer (decision log, 20 December 2026). The SDK asks a Model for
// each of the model's replies. PiAiModel answers by sending the request through pi-ai, the code the
// Pi worker's calls go through, so both workers send the model the same kind of request: the
// instructions and the tool list in one system message, then the conversation, with each of the
// model's own replies sent back exactly as it came, thinking and its signature included. No new
// package: the SDK's own Model interface on one side, pi-ai on the other.
import type {
	Api,
	AssistantMessage,
	Context,
	Message,
	Model as PiModel,
	SimpleStreamOptions,
	Tool,
	ToolCall,
	ToolResultMessage,
} from "@earendil-works/pi-ai";
import {
	Usage,
	type AgentInputItem,
	type AgentOutputItem,
	type FunctionCallResultItem,
	type Model,
	type ModelRequest,
	type ModelResponse,
	type SerializedTool,
	type StreamEvent,
} from "@openai/agents";
import type { Meter } from "./usage";

export { Meter } from "./usage";

// How the bridge asks for one reply: pi-ai's completeSimple, live through the Cloudflare provider.
export type Complete = (model: PiModel<Api>, context: Context, options: SimpleStreamOptions) => Promise<AssistantMessage>;

// What every item the bridge gives the SDK carries: the model's whole reply, and an ID for that
// reply, so it goes back to the model once, exactly as it came.
type Carried = { piMessage: AssistantMessage; piReplyId: string };

// A call the model service answered with an error, or that was aborted. It holds the reply, which
// has what the call used, so the meter still counts it.
export class ModelCallError extends Error {
	readonly reply: AssistantMessage;

	constructor(reply: AssistantMessage) {
		super(reply.stopReason === "aborted" ? "The model call was aborted." : `The model call failed: ${reply.errorMessage ?? "no reason given"}`);
		this.name = "ModelCallError";
		this.reply = reply;
	}
}

// A request the bridge refused before calling the model, so it cost nothing.
export class NotSent extends Error {
	constructor(message: string) {
		super(message);
		this.name = "NotSent";
	}
}

export class PiAiModel implements Model {
	readonly #model: PiModel<Api>;
	readonly #complete: Complete;
	readonly #sessionId: string;

	constructor(options: { model: PiModel<Api>; complete: Complete; sessionId: string }) {
		this.#model = options.model;
		this.#complete = options.complete;
		this.#sessionId = options.sessionId;
	}

	async getResponse(request: ModelRequest): Promise<ModelResponse> {
		const context = toContext(request);
		// No reasoning level, as on the Pi worker, which sets none: each model thinks as it does by
		// default.
		const reply = await this.#complete(this.#model, context, {
			sessionId: this.#sessionId,
			...(request.signal ? { signal: request.signal } : {}),
		});
		// Pi takes these three as replies, and everything else as a failed call.
		if (reply.stopReason !== "stop" && reply.stopReason !== "toolUse" && reply.stopReason !== "length") {
			throw new ModelCallError(reply);
		}
		return toResponse(reply);
	}

	// The SDK worker asks for whole replies only, with run(), never streamed: this refuses before
	// any event.
	async *getStreamedResponse(_request: ModelRequest): AsyncIterable<StreamEvent> {
		throw new NotSent("The bridge doesn't stream.");
	}
}

// Counts every call a model makes, and what it used, for the cost per job. It wraps any Model: the
// bridge live, and the SDK's own test model in the tests.
export class MeteredModel implements Model {
	readonly #inner: Model;
	readonly #meter: Meter;

	constructor(inner: Model, meter: Meter) {
		this.#inner = inner;
		this.#meter = meter;
	}

	async getResponse(request: ModelRequest): Promise<ModelResponse> {
		let response: ModelResponse;
		try {
			response = await this.#inner.getResponse(request);
		} catch (error) {
			if (error instanceof ModelCallError) this.#meter.recordReply(error.reply);
			else if (!(error instanceof NotSent)) this.#meter.record({ inputTokens: 0, outputTokens: 0, costUsd: 0 });
			throw error;
		}
		const reply = (response.providerData as Partial<Carried> | undefined)?.piMessage;
		if (reply) this.#meter.recordReply(reply);
		// A model that isn't the bridge reports tokens and tool calls, but no cost and no model.
		else {
			this.#meter.record({
				inputTokens: response.usage.inputTokens,
				outputTokens: response.usage.outputTokens,
				costUsd: 0,
				toolCalls: response.output.filter((item) => item.type === "function_call").length,
			});
		}
		return response;
	}

	getStreamedResponse(request: ModelRequest): AsyncIterable<StreamEvent> {
		return this.#inner.getStreamedResponse(request);
	}
}

// The SDK's request as pi-ai's context: one system message with the instructions and the tools, as
// Pi sends them, then the conversation in order.
function toContext(request: ModelRequest): Context {
	if (request.handoffs.length > 0) throw new NotSent("The bridge carries no handoffs.");
	const timestamp = Date.now();
	const tools = request.tools.map(toPiTool);
	const messages: Message[] = [
		{ role: "system", content: request.systemInstructions ?? "", ...(tools.length > 0 ? { toolsAdded: tools } : {}), timestamp },
	];
	const items: AgentInputItem[] = typeof request.input === "string" ? [{ role: "user", content: request.input }] : request.input;
	const sent = new Set<string>();
	for (const item of items) {
		const carried = carriedBy(item);
		if (carried) {
			// A reply split into several items goes back once, whole.
			if (!sent.has(carried.piReplyId)) messages.push(carried.piMessage);
			sent.add(carried.piReplyId);
		} else if ("role" in item && item.role === "user") {
			messages.push({ role: "user", content: userText(item.content), timestamp });
		} else if ("role" in item && item.role === "system") {
			messages.push({ role: "system", content: item.content, timestamp });
		} else if (item.type === "function_call_result") {
			messages.push(toolResult(item, timestamp));
		} else if (("role" in item && item.role === "assistant") || item.type === "function_call" || item.type === "reasoning") {
			// Rebuilt from its items, a reply would lose its thinking's signature, and Claude checks it.
			throw new NotSent("The bridge sends back only the model's own replies, whole, and this one didn't come from the bridge.");
		} else {
			throw new NotSent(`The bridge doesn't carry ${item.type ?? "this kind of"} items.`);
		}
	}
	return { messages };
}

function toPiTool(tool: SerializedTool): Tool {
	if (tool.type !== "function") throw new NotSent(`The bridge carries function tools only, not ${tool.type}.`);
	return { name: tool.name, description: tool.description, parameters: tool.parameters };
}

function carriedBy(item: AgentInputItem): Carried | undefined {
	const data = (item as { providerData?: Partial<Carried> }).providerData;
	return data?.piMessage && typeof data.piReplyId === "string" ? { piMessage: data.piMessage, piReplyId: data.piReplyId } : undefined;
}

// A builder's message, as text. Pictures and files aren't carried yet.
function userText(content: Extract<AgentInputItem, { role: "user" }>["content"]): string {
	if (typeof content === "string") return content;
	return content
		.map((part) => {
			if (part.type !== "input_text") throw new NotSent("The bridge carries text only from a builder.");
			return part.text;
		})
		.join("");
}

// What a tool returned, as the model reads it. The SDK marks no result as an error, so none is.
function toolResult(item: FunctionCallResultItem, timestamp: number): ToolResultMessage {
	return {
		role: "toolResult",
		toolCallId: item.callId,
		toolName: item.name,
		content: [{ type: "text", text: outputText(item.output) }],
		isError: false,
		timestamp,
	};
}

function outputText(output: FunctionCallResultItem["output"]): string {
	if (typeof output === "string") return output;
	const parts: unknown[] = Array.isArray(output) ? output : [output];
	return parts
		.map((part) => {
			const text = (part as { type?: unknown; text?: unknown }).text;
			return typeof text === "string" ? text : JSON.stringify(part);
		})
		.join("");
}

// The model's reply as the SDK's items: thinking as reasoning, a tool call as a function call, and
// all its text as one message, in one piece, which the SDK takes whole as the answer, as Pi takes
// it. Each item carries the whole reply, to be sent back exactly. As on Pi, a reply cut off at its
// length limit is an answer, and its tool calls never run: cut short, their input may be wrong.
// Sent back with the next question, its calls get results from pi-ai, as calls that never ran.
function toResponse(reply: AssistantMessage): ModelResponse {
	const providerData: Carried = { piMessage: reply, piReplyId: crypto.randomUUID() };
	const text = reply.content.flatMap((part) => (part.type === "text" ? [part.text] : [])).join("");
	const message: AgentOutputItem = { type: "message", role: "assistant", status: "completed", content: [{ type: "output_text", text }], providerData };
	const cutOff = reply.stopReason === "length";
	const output: AgentOutputItem[] = [];
	for (const part of reply.content) {
		if (part.type === "thinking") {
			output.push({ type: "reasoning", content: [{ type: "input_text", text: part.thinking }], providerData });
		} else if (part.type === "toolCall") {
			if (!cutOff) output.push({ type: "function_call", callId: part.id, name: part.name, arguments: toolInput(part), status: "completed", providerData });
		} else if (part.type === "text" && !output.includes(message)) {
			output.push(message);
		}
	}
	// A reply with no text and no tool call is still the model's answer, an empty one, as on Pi, so
	// the SDK doesn't ask the model again, and pay again, for another.
	if (!output.some((item) => item.type === "message" || item.type === "function_call")) output.push(message);
	const used = reply.usage;
	return {
		usage: new Usage({
			requests: 1,
			inputTokens: used.input + used.cacheRead + used.cacheWrite,
			outputTokens: used.output,
			totalTokens: used.totalTokens,
		}),
		output,
		...(reply.responseId !== undefined ? { responseId: reply.responseId } : {}),
		providerData,
	};
}

// A tool call's input, as the SDK reads it. pi-ai gives a call whose arguments it couldn't read,
// garbled or cut short, empty arguments and the reason (argumentsError), and Pi never runs it. Here
// it goes on as text that isn't JSON, so the SDK never runs it either, and the tool's error
// function tells the model. As "{}", it would run with no input, on a tool whose input may be empty.
function toolInput(call: ToolCall): string {
	return call.argumentsError === undefined ? JSON.stringify(call.arguments) : "";
}
