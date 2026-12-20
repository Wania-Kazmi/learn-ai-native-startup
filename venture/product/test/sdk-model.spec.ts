// The bridge from the OpenAI Agents SDK to Cloudflare's models (src/sdk-model.ts), my co-founder's
// tests. Live, the bridge sends each of the SDK's model calls through pi-ai, the same code the Pi
// worker's calls go through, so both workers send the model the same kind of request. Here pi-ai's
// test provider stands in for the model: no key, no network, no cost.
import type { AssistantMessage, Message, SystemMessage } from "@earendil-works/pi-ai";
import { calculateCost, createModels } from "@earendil-works/pi-ai/models";
import { fauxAssistantMessage, fauxProvider, fauxToolCall, type FauxResponseStep } from "@earendil-works/pi-ai/providers/faux";
import { getSystemMessageText } from "@earendil-works/pi-ai/utils/text";
import { Agent, run, setTracingDisabled, tool, user, type AgentInputItem, type Model, type ModelRequest, type ModelResponse } from "@openai/agents";
import { ScriptedModel, assistantMessage, functionCall, modelResponder } from "@openai/agents/testing";
import { exports } from "cloudflare:workers";
import { beforeEach, describe, expect, it } from "vitest";
import { z } from "zod";
import { recordedPi } from "../src/recorded";
import { Meter, MeteredModel, PiAiModel } from "../src/sdk-model";

setTracingDisabled(true);

// A test model with prices, so its calls cost something.
const faux = fauxProvider({
	provider: "bridge-test",
	models: [{ id: "priced", cost: { input: 3, output: 15, cacheRead: 0.3, cacheWrite: 3.75 } }],
});
const models = createModels();
models.setProvider(faux.provider);

const QUESTION = "What did House 2 spend on cement and steel last month?";
const ANSWER = "House 2 spent Rs 187,500.00 on cement and steel in November 2026.";
const TOOL_OUTPUT = JSON.stringify({ total: "187500.00", payments: 3 });
// Claude's thinking comes with a signature, and Claude checks that it comes back unchanged.
const THINKING = { type: "thinking", thinking: "House 2, cement and steel, November.", thinkingSignature: "signature-1" } as const;

// What the model was sent at each call, and the tool's inputs.
let sent: Message[][] = [];
let toolInputs: unknown[] = [];

beforeEach(() => {
	sent = [];
	toolInputs = [];
});

// Queues the model's replies, and keeps what it was sent at each call.
function script(...replies: AssistantMessage[]): void {
	faux.setResponses(
		replies.map((reply): FauxResponseStep => (context) => {
			sent.push(structuredClone(context.messages));
			return reply;
		}),
	);
}

const callTheTool = () =>
	fauxAssistantMessage([THINKING, fauxToolCall("sum_payments", { house: "house-2" }, { id: "call-1" })], { stopReason: "toolUse" });

function bridge(): PiAiModel {
	return new PiAiModel({
		model: faux.getModel(),
		complete: async (model, context, options) => {
			const reply = await models.completeSimple(model, context, options);
			// A real provider prices each reply at the model's catalog prices with pi-ai's calculateCost.
			// The test provider leaves the cost at zero, so the test prices its replies the same way.
			const usage = { ...reply.usage, cost: { ...reply.usage.cost } };
			calculateCost(model, usage);
			return { ...reply, usage };
		},
		sessionId: "conversation-1",
	});
}

function deskOn(model: Model) {
	const sumPayments = tool({
		name: "sum_payments",
		description: "Adds up the builder's spending.",
		parameters: z.object({ house: z.string() }),
		execute: async (input) => {
			toolInputs.push(input);
			return TOOL_OUTPUT;
		},
	});
	return new Agent({ name: "Spending desk", instructions: "Answer from the tool.", tools: [sumPayments], model });
}

// The model's own message, as the bridge got it, from what the bridge gave the SDK.
function received(response: ModelResponse | undefined): AssistantMessage {
	const data = response?.output[0]?.providerData as { piMessage?: AssistantMessage } | undefined;
	if (!data?.piMessage) throw new Error("The bridge's output carries no message.");
	return data.piMessage;
}

const sum = (messages: AssistantMessage[], of: (m: AssistantMessage) => number) => messages.reduce((total, m) => total + of(m), 0);

describe("the bridge from the SDK to Cloudflare's models", () => {
	it("sends the SDK's instructions and tool list in one system message, as Pi does, then the question", async () => {
		script(fauxAssistantMessage(ANSWER));
		const result = await run(deskOn(bridge()), [user(QUESTION)]);
		expect(result.finalOutput).toBe(ANSWER);
		const [system, question, ...rest] = sent[0] ?? [];
		expect(rest).toEqual([]);
		expect(system?.role).toBe("system");
		expect(getSystemMessageText(system as SystemMessage)).toBe("Answer from the tool.");
		const tools = (system as SystemMessage).toolsAdded ?? [];
		expect(tools.map((t) => [t.name, t.description])).toEqual([["sum_payments", "Adds up the builder's spending."]]);
		expect(tools[0]?.parameters).toMatchObject({ type: "object", properties: { house: { type: "string" } } });
		expect(question).toMatchObject({ role: "user", content: QUESTION });
	});

	it("runs the tool the model asks for, then sends back the model's own message exactly, thinking and signature included", async () => {
		script(callTheTool(), fauxAssistantMessage(ANSWER));
		const result = await run(deskOn(bridge()), [user(QUESTION)]);
		expect(result.finalOutput).toBe(ANSWER);
		expect(toolInputs).toEqual([{ house: "house-2" }]);
		const first = received(result.rawResponses[0]);
		expect(first.content[0]).toEqual(THINKING);
		const [, , replayed, toolResult, ...rest] = sent[1] ?? [];
		expect(rest).toEqual([]);
		expect(replayed).toEqual(first);
		expect(toolResult).toMatchObject({
			role: "toolResult",
			toolCallId: "call-1",
			toolName: "sum_payments",
			isError: false,
			content: [{ type: "text", text: TOOL_OUTPUT }],
		});
	});

	it("sends a later question the whole conversation so far, in order, each of the model's messages exactly", async () => {
		script(callTheTool(), fauxAssistantMessage(ANSWER), fauxAssistantMessage("Nothing else was spent."));
		const model = bridge();
		const first = await run(deskOn(model), [user(QUESTION)]);
		await run(deskOn(model), [...first.history, user("Anything else?")]);
		const messages = sent[2] ?? [];
		expect(messages.map((m) => m.role)).toEqual(["system", "user", "assistant", "toolResult", "assistant", "user"]);
		expect(messages[2]).toEqual(received(first.rawResponses[0]));
		expect(messages[4]).toEqual(received(first.rawResponses[1]));
		expect(messages[5]).toMatchObject({ role: "user", content: "Anything else?" });
	});

	it.each([
		["a failed call", fauxAssistantMessage("", { stopReason: "error", errorMessage: "The model service is overloaded." }), /overloaded/],
		["an aborted call", fauxAssistantMessage("", { stopReason: "aborted" }), /aborted/],
	])("ends the run on %s, with the error's words for the log", async (_what, reply, words) => {
		script(reply);
		await expect(run(deskOn(bridge()), [user(QUESTION)])).rejects.toThrow(words);
	});

	it("carries only text from a builder", async () => {
		script(fauxAssistantMessage(ANSWER));
		const picture: AgentInputItem = { role: "user", content: [{ type: "input_image", image: "https://example.com/receipt.png" }] };
		await expect(run(deskOn(bridge()), [picture])).rejects.toThrow(/text only/);
		expect(sent).toEqual([]);
	});

	it("never sends the model a reply of its own that didn't come back whole from the bridge", async () => {
		script(fauxAssistantMessage(ANSWER));
		// Rebuilt from its items, a reply would lose its thinking's signature, which Claude checks.
		const madeUp: AgentInputItem = { type: "message", role: "assistant", status: "completed", content: [{ type: "output_text", text: "Made up." }] };
		await expect(run(deskOn(bridge()), [user(QUESTION), madeUp, user("And?")])).rejects.toThrow(/didn't come from the bridge/);
		expect(sent).toEqual([]);
	});

	// Pi answers with a reply that asks for no tool, whatever text it has. The SDK would otherwise
	// keep only a reply's last text, and ask the model again, and pay again, after a reply with none.
	// Pi also answers with a reply cut off at its length limit, and never runs that reply's tool
	// calls: cut short, their input may be wrong.
	it.each([
		["an empty reply", () => fauxAssistantMessage([])],
		["a reply in two parts", () => fauxAssistantMessage([{ type: "text", text: "House 2 spent a lot " }, { type: "text", text: "on cement and steel." }])],
		["a reply with only thinking", () => fauxAssistantMessage([THINKING])],
		[
			"a reply cut off at its length limit, after a tool call",
			() => fauxAssistantMessage([{ type: "text", text: "Let me add up House 2." }, fauxToolCall("sum_payments", { house: "house-2" }, { id: "call-cut" })], { stopReason: "length" }),
		],
	])("ends the run with the Pi worker's answer to %s, after one model call", async (what, reply) => {
		recordedPi.setResponses([reply()]);
		const pi = await exports.PiWorker.getByName(`demo-builder/as-pi-${what.replaceAll(" ", "-").replaceAll(",", "")}`).ask(QUESTION, "op-as-pi");
		expect(pi.status).toBe("done");
		script(reply());
		const result = await run(deskOn(bridge()), [user(QUESTION)]);
		expect(result.finalOutput).toBe(pi.status === "done" ? pi.text : "Pi gave no answer");
		expect(sent).toHaveLength(1);
		expect(toolInputs).toEqual([]);
	});

	// pi-ai gives a tool call whose arguments it couldn't read, garbled or cut short, empty arguments
	// and the reason (argumentsError), and Pi never runs it: it tells the model what was wrong. Passed
	// on to the SDK as "{}", the call would run, with no input, on any tool whose input may be empty.
	// Input that isn't JSON never reaches the tool's error function: the SDK answers it itself.
	it("never runs a tool call whose arguments couldn't be read, and the model is told", async () => {
		const unread = { type: "toolCall", id: "call-1", name: "list_houses", arguments: {}, argumentsError: "Unexpected end of JSON input" } as const;
		script(fauxAssistantMessage([unread], { stopReason: "toolUse" }), fauxAssistantMessage(ANSWER));
		const listHouses = tool({
			name: "list_houses",
			description: "Lists the builder's houses.",
			parameters: z.object({}),
			execute: async (input) => {
				toolInputs.push(input);
				return "house-1, house-2, house-3";
			},
			errorFunction: (_context, error) => `Not run: ${error instanceof Error ? error.message : "an error"}`,
		});
		const desk = new Agent({ name: "Spending desk", instructions: "Answer from the tool.", tools: [listHouses], model: bridge() });
		const result = await run(desk, [user(QUESTION)]);
		expect(toolInputs).toEqual([]);
		expect(sent[1]?.find((message) => message.role === "toolResult")).toMatchObject({
			toolCallId: "call-1",
			content: [{ type: "text", text: "An error occurred while parsing tool arguments. Please try again with valid JSON." }],
		});
		expect(result.finalOutput).toBe(ANSWER);
	});

	it("doesn't stream: the SDK worker asks for whole replies", async () => {
		const stream = bridge().getStreamedResponse({} as ModelRequest)[Symbol.asyncIterator]();
		await expect(stream.next()).rejects.toThrow("The bridge doesn't stream.");
	});
});

describe("the meter, for the memo's cost per job", () => {
	it("adds up each call's tokens and cost, at the model's prices", async () => {
		script(callTheTool(), fauxAssistantMessage(ANSWER));
		const meter = new Meter();
		const result = await run(deskOn(new MeteredModel(bridge(), meter)), [user(QUESTION)]);
		const messages = result.rawResponses.map(received);
		expect(meter.usage()).toEqual({
			modelCalls: 2,
			inputTokens: sum(messages, (m) => m.usage.input + m.usage.cacheRead + m.usage.cacheWrite),
			outputTokens: sum(messages, (m) => m.usage.output),
			costUsd: sum(messages, (m) => m.usage.cost.total),
			models: ["priced"],
			toolCalls: 1,
		});
		expect(meter.usage().costUsd).toBeGreaterThan(0);
	});

	// No worker runs the tool calls in a failed reply, so they aren't counted as calls the model made.
	it("counts a failed call and what it cost, but not the tool calls in it", async () => {
		const failed: AssistantMessage = {
			...fauxAssistantMessage([fauxToolCall("sum_payments", { house: "house-2" }, { id: "call-1" })], {
				stopReason: "error",
				errorMessage: "The model service is overloaded.",
			}),
			usage: {
				input: 1200,
				output: 30,
				cacheRead: 0,
				cacheWrite: 0,
				totalTokens: 1230,
				cost: { input: 0.0036, output: 0.00045, cacheRead: 0, cacheWrite: 0, total: 0.00405 },
			},
		};
		const meter = new Meter();
		const failing = new PiAiModel({ model: faux.getModel(), complete: async () => failed, sessionId: "conversation-1" });
		await expect(run(deskOn(new MeteredModel(failing, meter)), [user(QUESTION)])).rejects.toThrow(/overloaded/);
		expect(meter.usage()).toEqual({ modelCalls: 1, inputTokens: 1200, outputTokens: 30, costUsd: 0.00405, models: [failed.model], toolCalls: 0 });
	});

	it("counts no call for a request the bridge refused before sending it", async () => {
		const meter = new Meter();
		const picture: AgentInputItem = { role: "user", content: [{ type: "input_image", image: "https://example.com/receipt.png" }] };
		await expect(run(deskOn(new MeteredModel(bridge(), meter)), [picture])).rejects.toThrow(/text only/);
		expect(meter.usage()).toEqual({ modelCalls: 0, inputTokens: 0, outputTokens: 0, costUsd: 0, models: [], toolCalls: 0 });
	});

	it("counts the SDK's own test model's calls too, so the tests can check the eval's numbers", async () => {
		const meter = new Meter();
		const scripted = new ScriptedModel([
			modelResponder(async () => [functionCall("sum_payments", { house: "house-2" }, { callId: "call-1" })]),
			modelResponder(async () => [assistantMessage(ANSWER)]),
		]);
		const result = await run(deskOn(new MeteredModel(scripted, meter)), [user(QUESTION)]);
		const tokens = (of: "inputTokens" | "outputTokens") => result.rawResponses.reduce((total, r) => total + r.usage[of], 0);
		expect(meter.usage()).toEqual({
			modelCalls: 2,
			inputTokens: tokens("inputTokens"),
			outputTokens: tokens("outputTokens"),
			costUsd: 0,
			models: [],
			toolCalls: 1,
		});
	});
});
