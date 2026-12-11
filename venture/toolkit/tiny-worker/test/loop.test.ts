// Tests that replay saved model answers: no key, no network, no cost.
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  DOLLAR_CAP,
  costOf,
  runWorker,
  type CallModel,
  type CreateParams,
  type Message,
  type ToolResultBlockParam,
  type ToolUseBlock,
} from "../src/loop.ts";
import { TASK } from "../src/task.ts";

// Plays back saved responses in order instead of calling the API,
// and keeps a copy of every request the loop sent.
function replay(file: string) {
  const url = new URL(`../fixtures/${file}`, import.meta.url);
  if (!existsSync(url)) {
    const howToGetIt =
      file === "recorded-run.json"
        ? "it is step 2's recorded run (Claude Opus 5.5), and npm run worker no longer writes it: restore it from Git"
        : "it is a handmade file that comes with this project: put it back";
    throw new Error(`fixtures/${file} is missing: ${howToGetIt}`);
  }
  const { responses } = JSON.parse(readFileSync(url, "utf8")) as { responses: Message[] };
  const requests: CreateParams[] = [];
  const callModel: CallModel = async (params) => {
    requests.push(structuredClone(params));
    const next = responses[requests.length - 1];
    if (!next) throw new Error("The loop called the model more times than the fixture has answers");
    return next;
  };
  return { callModel, requests, responses };
}

describe("a real run, replayed from fixtures/recorded-run.json", () => {
  // The recording was made with Claude Opus 5.5, so it replays with that model,
  // whatever the worker's default is now.
  const RECORDED_MODEL = "claude-opus-5-5";

  it("asks for the tool once, with the business ID from the task", async () => {
    const { callModel } = replay("recorded-run.json");
    const result = await runWorker(TASK, callModel, RECORDED_MODEL);
    expect(result.toolCalls).toEqual([{ name: "lookupCategories", input: { businessId: "demo-builder" } }]);
  });

  it("stops because the model answered, and the answer names the cement category", async () => {
    const { callModel } = replay("recorded-run.json");
    const result = await runWorker(TASK, callModel, RECORDED_MODEL);
    expect(result.stoppedBecause).toBe("answered");
    expect(result.answer).toMatch(/5010|cement and steel/i);
  });

  it("sends the tool's result back to the model, matched to its request", async () => {
    const { callModel, requests, responses } = replay("recorded-run.json");
    await runWorker(TASK, callModel, RECORDED_MODEL);
    const toolUse = responses[0]!.content.find((b): b is ToolUseBlock => b.type === "tool_use")!;
    const lastMessage = requests[1]!.messages.at(-1)!;
    expect(lastMessage.role).toBe("user");
    const [result] = lastMessage.content as ToolResultBlockParam[];
    expect(result!.type).toBe("tool_result");
    expect(result!.tool_use_id).toBe(toolUse.id);
    expect(String(result!.content)).toContain("Materials: cement and steel");
  });

  it("traces every call with its tokens, cost, stop reason and tool, and stays under the dollar cap", async () => {
    const { callModel, responses } = replay("recorded-run.json");
    const result = await runWorker(TASK, callModel, RECORDED_MODEL);
    expect(result.trace).toHaveLength(responses.length);
    result.trace.forEach((entry, i) => {
      expect(entry.inputTokens).toBe(responses[i]!.usage.input_tokens);
      expect(entry.outputTokens).toBe(responses[i]!.usage.output_tokens);
      expect(entry.costUsd).toBeCloseTo(costOf(responses[i]!), 10);
      expect(entry.stopReason).toBe(responses[i]!.stop_reason);
    });
    // Call 1 asked for the tool; call 2 answered with no tool.
    expect(result.trace.map((entry) => entry.toolRequested)).toEqual(["lookupCategories", null]);
    const sum = result.trace.reduce((total, entry) => total + entry.costUsd, 0);
    expect(result.totalCostUsd).toBeCloseTo(sum, 10);
    expect(result.totalCostUsd).toBeLessThan(DOLLAR_CAP);
  });

  it("asks for a fallback model on every call, in case the model declines", async () => {
    const { callModel, requests } = replay("recorded-run.json");
    await runWorker(TASK, callModel, RECORDED_MODEL);
    for (const request of requests) {
      expect(request.fallbacks).toBe("default");
      expect(request.betas).toContain("server-side-fallback-2026-07-01");
    }
  });

  it("sends no fallback for Claude Haiku 5.5, which doesn't accept one", async () => {
    const { callModel, requests } = replay("recorded-run.json");
    await runWorker(TASK, callModel, "claude-haiku-5-5");
    for (const request of requests) {
      expect(request.model).toBe("claude-haiku-5-5");
      expect(request.fallbacks).toBeUndefined();
      expect(request.betas ?? []).not.toContain("server-side-fallback-2026-07-01");
    }
  });
});

describe("the caps the code enforces", () => {
  it("stops a model that keeps asking for the tool at the turn cap, after five calls", async () => {
    const { callModel, requests } = replay("handmade-keeps-asking.json");
    const result = await runWorker(TASK, callModel);
    expect(result.stoppedBecause).toBe("turn cap");
    expect(requests).toHaveLength(5);
    // The fifth request never runs: no call is left to send its result back.
    expect(result.toolCalls).toHaveLength(4);
  });

  it("stops asking for more once the run has cost more than five cents", async () => {
    const { callModel, requests } = replay("handmade-expensive.json");
    const result = await runWorker(TASK, callModel);
    expect(result.stoppedBecause).toBe("dollar cap");
    expect(requests).toHaveLength(1);
    expect(result.toolCalls).toHaveLength(0);
  });

  it("adds up the whole run's cost, not just one call's", async () => {
    // Each call costs $0.02, under the cap on its own. The total passes it on call 3.
    const { callModel, requests } = replay("handmade-adds-up.json");
    const result = await runWorker(TASK, callModel);
    expect(result.stoppedBecause).toBe("dollar cap");
    expect(requests).toHaveLength(3);
    expect(result.toolCalls).toHaveLength(2);
  });
});

describe("stop reasons that must never run a tool", () => {
  // One refusal comes before the model writes anything; the other comes partway
  // through a tool request, which must never run.
  it.each(["handmade-refusal.json", "handmade-refusal-mid-tool.json"])("a refusal ends the run, and no tool runs (%s)", async (file) => {
    const { callModel } = replay(file);
    const result = await runWorker(TASK, callModel);
    expect(result.stoppedBecause).toBe("refused");
    expect(result.toolCalls).toHaveLength(0);
  });

  it("an answer cut off at max_tokens ends the run, and no tool runs", async () => {
    const { callModel } = replay("handmade-cut-off.json");
    const result = await runWorker(TASK, callModel);
    expect(result.stoppedBecause).toBe("cut off at max_tokens");
    expect(result.toolCalls).toHaveLength(0);
  });
});

describe("costOf", () => {
  // Builds only the parts of a response that costOf reads.
  const message = (model: string, usage: object) => ({ model, usage }) as unknown as Message;

  it("prices a call from its token counts", () => {
    expect(costOf(message("claude-opus-5-5", { input_tokens: 1_000_000, output_tokens: 0 }))).toBeCloseTo(4, 10);
    expect(costOf(message("claude-opus-5-5", { input_tokens: 0, output_tokens: 1_000_000 }))).toBeCloseTo(20, 10);
    expect(costOf(message("claude-opus-5-5", { input_tokens: 2_000, output_tokens: 500 }))).toBeCloseTo(0.018, 10);
  });

  it("adds up every attempt when a fallback model answered, each at its own model's price", () => {
    const fellBack = message("claude-opus-5", {
      input_tokens: 600,
      output_tokens: 100,
      iterations: [
        { type: "message", model: "claude-opus-5-5", input_tokens: 500, output_tokens: 0 },
        { type: "fallback_message", model: "claude-opus-5", input_tokens: 600, output_tokens: 100 },
      ],
    });
    // 500 × $4 + 600 × $5 + 100 × $25, per million tokens
    expect(costOf(fellBack)).toBeCloseTo(0.0075, 10);
  });

  it("refuses to guess the price of a model it doesn't know", () => {
    expect(() => costOf(message("some-other-model", { input_tokens: 10, output_tokens: 10 }))).toThrow(/No price/);
  });
});
