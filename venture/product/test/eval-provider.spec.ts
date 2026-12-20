// The eval's provider (eval/provider.ts), which Promptfoo calls to ask each golden question through
// the eval's door, and its assertion (eval/assert-answer.ts): my co-founder's tests. Here a stand-in
// for fetch answers in place of the dev server: no server, no model, no cost.
import { afterEach, describe, expect, it, vi } from "vitest";
import assertAnswer from "../eval/assert-answer";
import EvalDoorProvider from "../eval/provider";
import { OUT_OF_JOB } from "../src/core";

const DOOR = "http://127.0.0.1:8787";
const QUESTION = "How much went on cement and steel for House 3 last month?";
const ANSWER = { status: "done", text: "House 3 spent Rs 1,000.00 on cement and steel.", figuresChecked: true, toolTotals: ["1000.00"] };
const USAGE = { modelCalls: 2, inputTokens: 1500, outputTokens: 80, costUsd: 0.00019, models: ["anthropic/claude-haiku-5.5"], toolCalls: 1 };
const REFUSAL = { status: "done", text: OUT_OF_JOB, figuresChecked: true, toolTotals: [] };

// Node's fetch gives up on a reply's headers after five minutes, with this error.
const tookTooLong = () =>
	new TypeError("fetch failed", { cause: Object.assign(new Error("Headers Timeout Error"), { code: "UND_ERR_HEADERS_TIMEOUT" }) });

const provider = (send: typeof fetch, worker = "pi") => new EvalDoorProvider({ config: { worker, baseUrl: DOOR } }, send);
const ask = (door: EvalDoorProvider) => door.callApi(QUESTION, { vars: { case_id: "q01" } } as never);
const bodyOf = (send: ReturnType<typeof vi.fn<typeof fetch>>, call: number) => String(send.mock.calls[call]?.[1]?.body);

afterEach(() => {
	vi.unstubAllEnvs();
});

describe("the eval's provider", () => {
	it.each([
		["no address", { worker: "pi" }, /127\.0\.0\.1/],
		["a deployed Worker", { worker: "pi", baseUrl: "https://ledger-desk.example.workers.dev" }, /127\.0\.0\.1/],
		["another name for this computer", { worker: "pi", baseUrl: "http://localhost:8787" }, /127\.0\.0\.1/],
		["a worker it doesn't know", { worker: "codex", baseUrl: DOOR }, /"pi" or "sdk"/],
	])("refuses %s: it asks only a dev server on this computer, of the Pi or the SDK worker", (_what, config, words) => {
		expect(() => new EvalDoorProvider({ config })).toThrow(words);
	});

	it("asks nothing without the run's ID, which npm run eval sets", async () => {
		vi.stubEnv("EVAL_RUN_ID", "");
		const send = vi.fn<typeof fetch>();
		expect(await ask(provider(send))).toEqual({ error: expect.stringMatching(/EVAL_RUN_ID/) });
		expect(send).not.toHaveBeenCalled();
	});

	it("asks one question in a new conversation of the made-up builder, and gives Promptfoo the answer, its cost and its tokens", async () => {
		vi.stubEnv("EVAL_RUN_ID", "run-1");
		const send = vi.fn<typeof fetch>(async () => Response.json({ answer: ANSWER, usage: USAGE }));
		const reply = await ask(provider(send, "sdk"));
		expect(send).toHaveBeenCalledTimes(1);
		expect(send.mock.calls[0]?.[0]).toBe(`${DOOR}/eval/ask`);
		expect(send.mock.calls[0]?.[1]).toMatchObject({ method: "POST", headers: { "content-type": "application/json" } });
		expect(JSON.parse(bodyOf(send, 0))).toEqual({
			worker: "sdk",
			conversation: "demo-builder/eval-run-1-q01",
			question: QUESTION,
			operationId: "eval-run-1-q01",
		});
		expect(reply).toEqual({
			output: ANSWER.text,
			cost: USAGE.costUsd,
			tokenUsage: { prompt: 1500, completion: 80, total: 1580, numRequests: 2 },
			metadata: { answer: ANSWER, usage: USAGE },
		});
	});

	// A question already asked keeps its answer under its operationId, on both workers, so asking
	// again waits for that answer instead of running the question twice.
	it("asks again, with the same request, when the dev server took longer than fetch waits", async () => {
		vi.stubEnv("EVAL_RUN_ID", "run-1");
		const send = vi
			.fn<typeof fetch>()
			.mockRejectedValueOnce(tookTooLong())
			.mockResolvedValueOnce(Response.json({ answer: ANSWER, usage: USAGE }));
		expect(await ask(provider(send))).toMatchObject({ output: ANSWER.text, metadata: { answer: ANSWER } });
		expect(send).toHaveBeenCalledTimes(2);
		expect(bodyOf(send, 1)).toBe(bodyOf(send, 0));
	});

	it("gives up after four waits of five minutes each", async () => {
		vi.stubEnv("EVAL_RUN_ID", "run-1");
		const send = vi.fn<typeof fetch>(async () => {
			throw tookTooLong();
		});
		expect(await ask(provider(send))).toEqual({ error: expect.stringMatching(/didn't answer within 20 minutes/) });
		expect(send).toHaveBeenCalledTimes(4);
	});

	it("doesn't ask again when nothing answers at the door", async () => {
		vi.stubEnv("EVAL_RUN_ID", "run-1");
		const send = vi.fn<typeof fetch>(async () => {
			throw new TypeError("fetch failed", { cause: Object.assign(new Error("connect ECONNREFUSED"), { code: "ECONNREFUSED" }) });
		});
		expect(await ask(provider(send))).toEqual({ error: expect.stringMatching(/didn't answer/) });
		expect(send).toHaveBeenCalledTimes(1);
	});

	// The report is committed, and an error page can name folders on this computer.
	it("copies no error page of the dev server into the report", async () => {
		vi.stubEnv("EVAL_RUN_ID", "run-1");
		const send = vi.fn<typeof fetch>(async () => new Response("Error: failed at /home/dev/ledger-desk/src/index.ts:12:5", { status: 500 }));
		const reply = await ask(provider(send));
		expect(reply).toEqual({ error: "The eval's door answered 500. The dev server's log has the details." });
	});

	it("passes on the door's own words, on one line, for a request it refused", async () => {
		vi.stubEnv("EVAL_RUN_ID", "run-1");
		const send = vi.fn<typeof fetch>(async () => new Response("Ask only the made-up builder:\n demo-builder/<name>.", { status: 400 }));
		expect(await ask(provider(send))).toEqual({ error: "The eval's door answered 400: Ask only the made-up builder: demo-builder/<name>." });
	});
});

describe("the eval's assertion", () => {
	const result = (metadata: unknown, expected = "REFUSE") => ({ vars: { expected }, metadata }) as never;

	it("checks the answer with the count of the question's tool calls the door sent", () => {
		expect(assertAnswer("", result({ answer: REFUSAL, usage: { ...USAGE, toolCalls: 0 } }))).toEqual({
			pass: true,
			score: 1,
			reason: "Right: it refused with the fixed sentence and called no tool.",
		});
		expect(assertAnswer("", result({ answer: REFUSAL, usage: { ...USAGE, toolCalls: 1 } }))).toEqual({
			pass: false,
			score: 0,
			reason: "Refused, but only after calling the tool.",
		});
	});

	it.each([
		["no answer", undefined, "No answer came back from the eval's door."],
		["no count of the tool calls", { answer: REFUSAL, usage: { modelCalls: 1 } }, "No count of the tool calls came back from the eval's door."],
	])("fails a result with %s", (_what, metadata, reason) => {
		expect(assertAnswer("", result(metadata))).toEqual({ pass: false, score: 0, reason });
	});
});
