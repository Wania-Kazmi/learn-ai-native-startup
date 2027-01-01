// The agent loop, written by hand. Each turn: send the conversation to the
// model; if it asks for a tool, run the tool and send back the result. Stop when
// the model answers, refuses or is cut off at MAX_TOKENS, or when a cap that this
// code enforces (TURN_CAP or DOLLAR_CAP) is reached.
import type Anthropic from "@anthropic-ai/sdk";
import { priceOf } from "./prices.ts";
import { lookupCategories, lookupCategoriesTool } from "./tool.ts";

// Short names for types from the SDK (Anthropic's code library for calling the
// API). They are the beta versions: a beta feature is one Anthropic is still
// testing, switched on by name in each request. It uses one when it runs on
// Claude Opus 5.5 or Claude Sonnet 5.5: server-side fallback (see runWorker).
// Claude Haiku 5.5, its model since step 6, takes none, so then it sends no beta.
export type Message = Anthropic.Beta.Messages.BetaMessage;
export type MessageParam = Anthropic.Beta.Messages.BetaMessageParam;
export type CreateParams = Anthropic.Beta.Messages.MessageCreateParamsNonStreaming;
export type ToolUseBlock = Anthropic.Beta.Messages.BetaToolUseBlock;
export type ToolResultBlockParam = Anthropic.Beta.Messages.BetaToolResultBlockParam;

// The model the worker uses unless runWorker is told another one. Claude Haiku 5.5,
// my choice after step 6's eval (decision log, 2026-12-10): 16/20 against Opus's
// 17/20, at about 1/39 of the cost. The eval still runs both, to keep comparing.
// Step 2's recorded run was made with Claude Opus 5.5, so its replay tests ask for that model.
export const MODEL = "claude-haiku-5-5";

// Models that accept server-side fallback (see runWorker). Claude Haiku 5.5 doesn't:
// a declined Haiku call simply ends the run as "refused".
const FALLBACK_MODELS = new Set(["claude-opus-5-5", "claude-sonnet-5-5"]);

export const TURN_CAP = 5; // never more than five model calls in one run
export const DOLLAR_CAP = 0.05; // no new call once a run has cost more than five cents
// The most one answer may write, thinking included (thinking: notes the model
// writes for itself before it answers, paid for as output tokens). It also limits
// the output part of a call's cost: 2,000 output tokens cost $0.001 on Claude Haiku
// 5.5 (the worker's model), $0.04 on Claude Opus 5.5 (still compared in the eval),
// or $0.05 on an Opus fallback model. Input tokens cost extra, and when a fallback
// ran, costOf counts every model it tried.
const MAX_TOKENS = 2000;

// The system prompt: standing instructions sent with every call, ahead of the
// conversation. It gives the worker its job and its rules. Its tokens are paid
// for on every call.
// Since 11 December 2026 it may answer NONE or ASK besides a code (my choice, decision
// log, 2026-12-11), and it ends with one fixed line that the eval's checker reads
// (eval/category.ts).
export const SYSTEM =
  "You are a bookkeeping assistant for a small business. Call lookupCategories to get the business's " +
  "categories, then suggest one category for the bank line, using only a category the tool returned, " +
  "and say why in one or two short sentences. If you can tell what the payment was but no category in " +
  "the list fits it, answer NONE. If the bank line alone can't tell you what the payment was, so only " +
  "the owner could say, answer ASK. End your answer with one last line in exactly this form, with " +
  "nothing after it: Category: followed by the code you chose, or NONE, or ASK.";

// The loop gets the model through this function, so a test can pass in saved
// answers instead of calling the API: no key, no network, no cost.
export type CallModel = (params: CreateParams) => Promise<Message>;

// Why the whole run ended, in this worker's words. Not the API's stop_reason
// (why one call ended), which the trace keeps as stopReason.
export type RunStopReason = "answered" | "turn cap" | "dollar cap" | "refused" | "cut off at max_tokens";

export type TraceEntry = {
  call: number;
  model: string; // the model that answered: a fallback model if the model asked for declined (Opus 5.5 and Sonnet 5.5 only)
  // The answering model's tokens only. If a fallback ran, costUsd also counts the
  // attempt that declined, so it is more than these two counts would cost.
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
  ms: number; // how long the call took, in milliseconds
  stopReason: string | null; // the API's stop_reason for this call, such as "tool_use" or "end_turn"
  toolRequested: string | null; // the first tool the model asked for in this call (it may ask for more), or null
};

export type RunResult = {
  answer: string;
  stoppedBecause: RunStopReason;
  totalCostUsd: number;
  // Every tool request the loop handled (ran, or answered with an error result).
  // A request stopped by a cap or a stop reason is not here.
  toolCalls: { name: string; input: unknown }[];
  trace: TraceEntry[];
};

// What one call cost, from the token counts the API reports. When a fallback
// ran, usage.iterations lists every attempt, and the top-level
// usage covers only the last one, so this adds up the attempts. It never makes up
// a price: a model missing from PRICES (in prices.ts) is an error, so the dollar cap can't be fooled.
// (This worker uses no prompt caching, a cheaper rate for reusing a saved prompt,
// so it has no cache tokens to price.)
export function costOf(response: Message): number {
  // If the API lists no attempts, the whole call was one attempt, by the model that answered.
  const attempts = response.usage.iterations?.length
    ? response.usage.iterations
    : [{ model: response.model, input_tokens: response.usage.input_tokens, output_tokens: response.usage.output_tokens }];
  let total = 0;
  for (const attempt of attempts) {
    // Not every kind of attempt names its model (the field can be missing or
    // null): price those as the model that answered. After a fallback, that may
    // price a declined attempt at the fallback model's higher rate: a little too
    // much, which is the safe side for a cap.
    const model = ("model" in attempt && attempt.model) || response.model;
    total += priceOf(model, attempt.input_tokens, attempt.output_tokens); // prices.ts, with the date they were read
  }
  return total;
}

// Runs one tool the model asked for. An unknown tool or a bad input goes back
// to the model as an error result, so the loop never crashes on it.
function runTool(block: ToolUseBlock): ToolResultBlockParam {
  // The SDK doesn't say what a tool's input holds, so "as" tells TypeScript to treat it as
  // an object that may have a businessId of any type. The next line checks that it is text.
  const input = block.input as { businessId?: unknown };
  if (block.name !== lookupCategoriesTool.name || typeof input.businessId !== "string") {
    return { type: "tool_result", tool_use_id: block.id, content: `Unknown tool or bad input: ${block.name}`, is_error: true };
  }
  return { type: "tool_result", tool_use_id: block.id, content: lookupCategories({ businessId: input.businessId }) };
}

export async function runWorker(task: string, callModel: CallModel, model: string = MODEL): Promise<RunResult> {
  // The API remembers nothing between calls, so each call resends the whole conversation.
  // Each message has a role: "assistant" for what the model wrote, and "user" for what
  // this code adds (the task now, the tool results later).
  const messages: MessageParam[] = [{ role: "user", content: task }];
  const trace: TraceEntry[] = [];
  const toolCalls: { name: string; input: unknown }[] = [];
  let totalCostUsd = 0;
  // Builds the result when the run stops. It reads totalCostUsd at that moment, so
  // the total is up to date; answer stays "" unless the model answered.
  const done = (stoppedBecause: RunStopReason, answer = ""): RunResult => ({ answer, stoppedBecause, totalCostUsd, toolCalls, trace });

  for (let call = 1; call <= TURN_CAP; call++) {
    const started = performance.now();
    const response = await callModel({
      model,
      max_tokens: MAX_TOKENS,
      system: SYSTEM,
      tools: [lookupCategoriesTool],
      output_config: { effort: "low" }, // a simple look-up-and-pick job: low effort means less thinking, fewer tokens
      // If the model declines for safety reasons, the API reruns the same request
      // on another Claude model inside this call. Without it, a decline ends the run.
      // Only models in FALLBACK_MODELS accept it.
      ...(FALLBACK_MODELS.has(model) ? { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const } : {}),
      messages,
    });
    const costUsd = costOf(response);
    totalCostUsd += costUsd;
    // A response's content is a list of blocks, such as text, thinking or a tool request
    // ("tool_use"). Keep only the tool requests ("b is ToolUseBlock" tells TypeScript
    // that they are all tool requests).
    const toolUses = response.content.filter((b): b is ToolUseBlock => b.type === "tool_use");
    trace.push({
      call,
      model: response.model,
      inputTokens: response.usage.input_tokens,
      outputTokens: response.usage.output_tokens,
      costUsd,
      ms: Math.round(performance.now() - started),
      stopReason: response.stop_reason,
      toolRequested: toolUses[0]?.name ?? null,
    });

    // Read why the model stopped before using anything it wrote. These two come
    // first, so a refused or cut-off answer is never reported as "answered".
    // A refusal means the model declined and no fallback model answered. Claude Haiku
    // 5.5 has no fallback, so its decline ends the run here. For Opus 5.5 or Sonnet 5.5
    // it means every model declined, the fallback model was busy, or this kind of
    // decline is never retried on another model.
    if (response.stop_reason === "refusal") return done("refused");
    if (response.stop_reason === "max_tokens") return done("cut off at max_tokens"); // its text or tool request may be incomplete
    if (response.stop_reason !== "tool_use") {
      // Any other stop reason, normally end_turn (the model finished), counts as an
      // answer. Keep only the text blocks (not thinking) and join them.
      const answer = response.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("\n");
      return done("answered", answer);
    }
    // The model wants a tool. Don't spend more if the run already costs too much.
    if (totalCostUsd > DOLLAR_CAP) return done("dollar cap");
    // On the last allowed call, no call is left to send a result back, so don't run
    // the tool: leave the loop, which ends the run with "turn cap".
    if (call === TURN_CAP) break;

    // Send back the model's whole turn (its thinking blocks too: the API needs
    // them), then one result for each tool it asked for. This worker doesn't stream, so
    // after a fallback the turn holds only the answering model's own blocks: the API leaves
    // out what the model that declined had started. A streaming worker would have to leave
    // that out itself (Anthropic's docs, "Server-side fallback responses", read 31 December 2026).
    messages.push({ role: "assistant", content: response.content });
    const results = toolUses.map((block) => {
      toolCalls.push({ name: block.name, input: block.input });
      return runTool(block);
    });
    messages.push({ role: "user", content: results });
  }
  return done("turn cap");
}
