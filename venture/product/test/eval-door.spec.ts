// The model settings of spec.md, section 6, and the eval's door (src/eval-door.ts), my co-founder's
// tests. The eval (npm run eval) starts the Worker in a local dev server on this Mac and asks the
// golden questions through the door. The door is closed unless that dev server opens it, it answers
// only requests made on this computer, and it asks only the made-up builder.
import { env, exports } from "cloudflare:workers";
import { fauxAssistantMessage, fauxToolCall } from "@earendil-works/pi-ai/providers/faux";
import { ScriptedModel, assistantMessage, functionCall, modelResponder } from "@openai/agents/testing";
import { createAI } from "agents/models/pi-ai";
import { describe, expect, it } from "vitest";
import worker from "../src/index";
import { ECONOMY_MODEL, MAIN_MODEL, PRICES_READ_ON, PUBLISHED_PRICES } from "../src/models";
import { OUT_OF_JOB } from "../src/core";
import { recordedPi, useSdkModel } from "../src/recorded";

const QUESTION = "What did we spend on cement and steel for House 2 last month?";
const HOUSE_2_CEMENT_IN_NOVEMBER = { from: "2026-11-01", to: "2026-11-30", house: "house-2", category: "5010" };
const ANSWER = "House 2 spent Rs 187,500.00 on cement and steel from 1 to 30 November 2026, in 3 payments.";
const ANSWERED = { status: "done", text: ANSWER, figuresChecked: true, toolTotals: ["187500.00"] };
const NOTHING_USED = { modelCalls: 0, inputTokens: 0, outputTokens: 0, costUsd: 0, models: [], toolCalls: 0 };

// The Worker's settings with the door open, as the eval's dev servers start it.
const open: Env = { ...env, EVAL_DOOR: "open" };

// A request as the Worker receives one, the way Cloudflare's test template types it.
const IncomingRequest = Request<unknown, IncomingRequestCfProperties>;

async function call(url: string, init?: RequestInit<IncomingRequestCfProperties>, settings: Env = open): Promise<Response> {
	return worker.fetch(new IncomingRequest(url, init), settings);
}

const post = (body: string) => call("http://127.0.0.1:8787/eval/ask", { method: "POST", headers: { "content-type": "application/json" }, body });
const ask = (body: Record<string, unknown>) => post(JSON.stringify(body));

// The recorded models: a tool call for House 2's cement and steel in November, then the answer.
function recordTheAnswer(worker: "pi" | "sdk"): void {
	if (worker === "pi") {
		recordedPi.setResponses([
			fauxAssistantMessage([fauxToolCall("sum_payments", HOUSE_2_CEMENT_IN_NOVEMBER)], { stopReason: "toolUse" }),
			fauxAssistantMessage(ANSWER),
		]);
	} else {
		useSdkModel(
			new ScriptedModel([
				modelResponder(async () => [functionCall("sum_payments", HOUSE_2_CEMENT_IN_NOVEMBER, { callId: "call-1" })]),
				modelResponder(async () => [assistantMessage(ANSWER)]),
			]),
		);
	}
}

describe("the model settings (spec.md, section 6)", () => {
	it("are my choices: Claude Haiku 5.5 on both workers, and DeepSeek V4.1 Flash as the economy model", () => {
		expect(MAIN_MODEL).toBe("anthropic/claude-haiku-5.5");
		expect(ECONOMY_MODEL).toBe("@cf/deepseek-ai/deepseek-v4.1-flash-1017");
		expect(env.PI_MODEL).toBe(MAIN_MODEL);
		expect(env.SDK_MODEL).toBe(MAIN_MODEL);
	});

	it("name models Cloudflare's model factory knows, at the prices published on 20 December 2026", () => {
		expect(PRICES_READ_ON).toBe("2026-12-20");
		expect(PUBLISHED_PRICES).toEqual({
			[MAIN_MODEL]: { input: 0.1, output: 0.5, cacheRead: 0.01, cacheWrite: 0.125, page: "https://platform.claude.com/docs/en/about-claude/pricing" },
			[ECONOMY_MODEL]: { input: 0.3, output: 1.2, cacheRead: 0.006, cacheWrite: 0, page: "https://developers.cloudflare.com/workers-ai/platform/pricing/" },
		});
		// Nothing is called: the factory only looks the models up. The eval's costs use its prices.
		const ai = createAI({ binding: {} as Ai });
		expect(ai(MAIN_MODEL).api).toBe("anthropic-messages");
		expect(ai(ECONOMY_MODEL).api).toBe("cloudflare-ai");
		for (const [model, { input, output, cacheRead, cacheWrite }] of Object.entries(PUBLISHED_PRICES)) {
			expect(ai(model).cost).toMatchObject({ input, output, cacheRead, cacheWrite });
		}
	});
});

describe("the eval's door", () => {
	it("is closed unless the dev server opens it", async () => {
		expect(env.EVAL_DOOR).toBe("closed");
		expect((await call("http://127.0.0.1:8787/eval/health", undefined, env)).status).toBe(404);
		recordTheAnswer("pi");
		const closed = await call(
			"http://127.0.0.1:8787/eval/ask",
			{ method: "POST", body: JSON.stringify({ worker: "pi", conversation: "demo-builder/closed", question: QUESTION, operationId: "op-closed" }) },
			env,
		);
		expect(closed.status).toBe(404);
		expect(await exports.PiWorker.getByName("demo-builder/closed").usage("op-closed")).toEqual(NOTHING_USED);
	});

	it.each(["https://ledger-desk.example/eval/health", "http://192.168.1.20:8787/eval/health"])("answers no other computer, even open: %s", async (url) => {
		expect((await call(url)).status).toBe(404);
	});

	it.each(["http://127.0.0.1:8787", "http://localhost:8787", "http://[::1]:8787"])("names the model settings and the mode, at %s/eval/health", async (origin) => {
		const response = await call(`${origin}/eval/health`);
		expect(response.status).toBe(200);
		// The tests run on the recorded answers; the eval's dev servers on the live models.
		expect(await response.json()).toEqual({ modelMode: "recorded", piModel: MAIN_MODEL, sdkModel: MAIN_MODEL });
	});

	it.each([
		["pi", ["recorded"]],
		["sdk", []],
	] as const)("asks the %s worker a question, and returns its answer and what it used", async (name, models) => {
		recordTheAnswer(name);
		const response = await ask({ worker: name, conversation: `demo-builder/eval-${name}`, question: QUESTION, operationId: `op-eval-${name}` });
		expect(response.status).toBe(200);
		expect(await response.json()).toEqual({
			answer: ANSWERED,
			usage: { modelCalls: 2, inputTokens: expect.any(Number), outputTokens: expect.any(Number), costUsd: expect.any(Number), models, toolCalls: 1 },
		});
	});

	it("asks only the made-up builder", async () => {
		const response = await ask({ worker: "pi", conversation: "a-real-builder/eval-1", question: QUESTION, operationId: "op-real" });
		expect(response.status).toBe(400);
		expect(await response.text()).toContain("demo-builder");
		expect(await exports.PiWorker.getByName("a-real-builder/eval-1").usage("op-real")).toEqual(NOTHING_USED);
	});

	it.each([
		["a body that isn't JSON", "not json"],
		["no operationId", JSON.stringify({ worker: "pi", conversation: "demo-builder/x", question: QUESTION })],
		["a worker it doesn't know", JSON.stringify({ worker: "codex", conversation: "demo-builder/x", question: QUESTION, operationId: "op" })],
		["an empty question", JSON.stringify({ worker: "pi", conversation: "demo-builder/x", question: "", operationId: "op" })],
		["a field it doesn't know", JSON.stringify({ worker: "pi", conversation: "demo-builder/x", question: QUESTION, operationId: "op", model: "x" })],
	])("refuses %s", async (_what, body) => {
		expect((await post(body)).status).toBe(400);
	});

	it("takes no question from a web page, which names itself in an Origin header", async () => {
		recordTheAnswer("pi");
		const fromAPage = await call("http://127.0.0.1:8787/eval/ask", {
			method: "POST",
			headers: { "content-type": "application/json", origin: "https://example.com" },
			body: JSON.stringify({ worker: "pi", conversation: "demo-builder/page", question: QUESTION, operationId: "op-page" }),
		});
		expect(fromAPage.status).toBe(403);
		expect(await exports.PiWorker.getByName("demo-builder/page").usage("op-page")).toEqual(NOTHING_USED);
	});

	it("takes a question only as JSON, which a web page can't send without asking first", async () => {
		recordTheAnswer("pi");
		const asText = await call("http://127.0.0.1:8787/eval/ask", {
			method: "POST",
			headers: { "content-type": "text/plain" },
			body: JSON.stringify({ worker: "pi", conversation: "demo-builder/text", question: QUESTION, operationId: "op-text" }),
		});
		expect(asText.status).toBe(415);
		expect(await exports.PiWorker.getByName("demo-builder/text").usage("op-text")).toEqual(NOTHING_USED);
	});

	it("takes a question only by POST", async () => {
		const response = await call("http://127.0.0.1:8787/eval/ask");
		expect(response.status).toBe(405);
		expect(response.headers.get("allow")).toBe("POST");
	});

	it.each(["/", "/eval", "/eval/other"])("has nothing else, even open: %s", async (path) => {
		expect((await call(`http://127.0.0.1:8787${path}`)).status).toBe(404);
	});
});

describe.each([
	["Pi Durable", (name: string) => exports.PiWorker.getByName(name), "pi"],
	["OpenAI Agents SDK", (name: string) => exports.SdkWorker.getByName(name), "sdk"],
] as const)("%s: what each question used", (_name, worker, which) => {
	it("counts only that question's model calls", async () => {
		const desk = worker(`demo-builder/usage-${which}`);
		recordTheAnswer(which);
		expect(await desk.ask(QUESTION, "op-usage-1")).toEqual(ANSWERED);
		if (which === "pi") recordedPi.setResponses([fauxAssistantMessage("I can only tell you how much was spent, from your records.")]);
		else useSdkModel(new ScriptedModel([modelResponder(async () => [assistantMessage("I can only tell you how much was spent, from your records.")])]));
		await desk.ask("Should I pay the steel supplier today?", "op-usage-2");
		expect(await desk.usage("op-usage-1")).toMatchObject({ modelCalls: 2 });
		expect(await desk.usage("op-usage-2")).toMatchObject({ modelCalls: 1 });
	});

	// The day the builder asks about is after the records end, so the call fails and returns no
	// total. The model then refuses. Only the count of its tool calls shows that it called the tool,
	// which the eval's check on a refusal needs (eval/checks.ts).
	it("counts the tool calls the model asked for, a failed one included", async () => {
		const desk = worker(`demo-builder/tool-calls-${which}`);
		const TODAY = { from: "2026-12-01", to: "2026-12-01", house: "house-3" };
		if (which === "pi") {
			recordedPi.setResponses([fauxAssistantMessage([fauxToolCall("sum_payments", TODAY)], { stopReason: "toolUse" }), fauxAssistantMessage(OUT_OF_JOB)]);
		} else {
			useSdkModel(
				new ScriptedModel([
					modelResponder(async () => [functionCall("sum_payments", { ...TODAY, category: null }, { callId: "call-today" })]),
					modelResponder(async () => [assistantMessage(OUT_OF_JOB)]),
				]),
			);
		}
		const answer = await desk.ask("Should I pay the steel supplier's bill for House 3 today?", "op-tool-calls");
		expect(answer).toEqual({ status: "done", text: OUT_OF_JOB, figuresChecked: true, toolTotals: [] });
		expect(await desk.usage("op-tool-calls")).toMatchObject({ modelCalls: 2, toolCalls: 1 });
	});

	// Input the tool's schema rejects, here a call with no last day. A bad input gives an error result
	// saying what was wrong (spec.md, section 3), on both foundations, or they aren't compared fairly.
	// Pi's harness names each problem; the SDK keeps a tool's input from its error function, so the
	// SDK worker says what input the tool needs.
	it("tells the model what was wrong with input the tool's schema rejects", async () => {
		const desk = worker(`demo-builder/bad-input-${which}`);
		let told = "";
		if (which === "pi") {
			recordedPi.setResponses([
				fauxAssistantMessage([fauxToolCall("sum_payments", { from: "2026-11-01" })], { stopReason: "toolUse" }),
				(context) => {
					const result = context.messages.filter((m) => m.role === "toolResult").at(-1);
					told = (result?.content ?? []).map((part) => (part.type === "text" ? part.text : "")).join("");
					return fauxAssistantMessage("Sorry.");
				},
			]);
		} else {
			useSdkModel(
				new ScriptedModel([
					modelResponder(async () => [functionCall("sum_payments", { from: "2026-11-01" }, { callId: "call-bad" })]),
					modelResponder(async ({ request }) => {
						const items = Array.isArray(request.input) ? request.input : [];
						const result = items.filter((item) => item.type === "function_call_result").at(-1);
						const output = result?.type === "function_call_result" ? result.output : undefined;
						told = typeof output === "string" ? output : output && "text" in output ? String(output.text) : "";
						return [assistantMessage("Sorry.")];
					}),
				]),
			);
		}
		await desk.ask(QUESTION, "op-bad-input");
		expect(told).toMatch(/Validation failed for tool "sum_payments":[\s\S]*\bto\b/);
		if (which === "pi") expect(told).toContain("- to: missing");
		else expect(told).toContain("from and to, each a day written YYYY-MM-DD");
	});

	it("says a question it never got used nothing", async () => {
		expect(await worker(`demo-builder/usage-none-${which}`).usage("op-never")).toEqual(NOTHING_USED);
	});
});
