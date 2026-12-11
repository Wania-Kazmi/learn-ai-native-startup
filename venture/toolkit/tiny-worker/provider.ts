// The tiny worker as a Promptfoo provider. Promptfoo hands it one task (the prompt
// in promptfooconfig.yaml, filled in with a case's bank line), and it runs the very
// same worker as "npm run worker": the same loop, tool, caps and prices, on the model
// named in its config.
//
// Promptfoo loads ANTHROPIC_API_KEY from .env, as "npm run worker" does. If your
// terminal already has ANTHROPIC_API_KEY set, that key wins over the one in .env,
// so keep the key only in .env. This code never prints the key.
import Anthropic from "@anthropic-ai/sdk";
import type { ApiProvider, CallApiContextParams, ProviderOptions, ProviderResponse } from "promptfoo";
import { costOf, MODEL, runWorker, type Message, type RunResult } from "./src/loop.ts";

type WorkerConfig = { model?: string };

// What Promptfoo keeps for one case: the answer to check, what it cost, its
// tokens, and why the run stopped (the category check fails any run that didn't answer).
export function toProviderResponse(result: RunResult, model: string): ProviderResponse {
  const prompt = result.trace.reduce((sum, call) => sum + call.inputTokens, 0);
  const completion = result.trace.reduce((sum, call) => sum + call.outputTokens, 0);
  return {
    output: result.stoppedBecause === "answered" ? result.answer : `(no answer: the worker stopped because of ${result.stoppedBecause})`,
    cost: result.totalCostUsd, // from src/prices.ts, every attempt included, as the dollar cap counts it
    tokenUsage: { prompt, completion, total: prompt + completion, numRequests: result.trace.length },
    metadata: {
      model, // the model asked for
      answeredBy: [...new Set(result.trace.map((call) => call.model))], // differs if a fallback model answered
      stoppedBecause: result.stoppedBecause,
      calls: result.trace.length,
    },
  };
}

// The SDK throws a different kind of error for each problem: name the most specific first.
function describe(error: unknown): string {
  if (error instanceof Anthropic.AuthenticationError) return "The key was refused: check ANTHROPIC_API_KEY in .env.";
  if (error instanceof Anthropic.RateLimitError) return "Rate limited: wait a minute and run the eval again.";
  if (error instanceof Anthropic.APIConnectionError) return "Could not reach the API: check your internet connection.";
  if (error instanceof Anthropic.APIError) return `The API returned an error: ${error.message}`;
  if (error instanceof Error) return error.message; // for example, a model missing from src/prices.ts
  return String(error);
}

export default class TinyWorkerProvider implements ApiProvider {
  readonly model: string;
  private readonly providerId: string;
  // The SDK already retries a failed call. Promptfoo must not rerun a whole worker
  // run on top of that: the calls before the failure were already paid for.
  readonly handlesOwnRetries = true;

  constructor(options: ProviderOptions<WorkerConfig> = {}) {
    this.model = options.config?.model ?? MODEL;
    this.providerId = options.id ?? `tiny-worker:${this.model}`;
  }

  id(): string {
    return this.providerId;
  }

  async callApi(prompt: string, _context?: CallApiContextParams): Promise<ProviderResponse> {
    // Without a key, the SDK would quietly use any other sign-in saved on this
    // computer, which may bill a workspace without the academy's spending limit.
    if (!process.env.ANTHROPIC_API_KEY) {
      return { error: "ANTHROPIC_API_KEY is not set: run the eval from the tiny-worker folder with npm run eval, which reads .env." };
    }
    const client = new Anthropic();
    const responses: Message[] = [];
    try {
      const result = await runWorker(
        prompt,
        async (params) => {
          const response = await client.beta.messages.create(params);
          responses.push(response);
          return response;
        },
        this.model,
      );
      return toProviderResponse(result, this.model);
    } catch (error) {
      // Calls that worked before the error were still paid for: count them.
      return { error: describe(error), cost: responses.reduce((sum, r) => sum + costOf(r), 0) };
    }
  }
}
