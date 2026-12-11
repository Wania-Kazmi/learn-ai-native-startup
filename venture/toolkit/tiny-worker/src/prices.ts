// What each model costs, in US dollars per million tokens, from Claude's price list:
// https://platform.claude.com/docs/en/about-claude/pricing
// Read on 2026-12-10. Prices change: read the page again before relying on them.
// This worker uses no prompt caching and no Batch API, so only these two prices apply.
export const PRICES_READ_ON = "2026-12-10";

type Price = { input: number; output: number };

export const PRICES: Record<string, Price> = {
  "claude-opus-5-5": { input: 4, output: 20 }, // step 2's model, still compared in the step 6 eval
  "claude-fable-5-2": { input: 8, output: 40 }, // the step 6 judge, which grades the worker's reasons
  "claude-opus-5": { input: 5, output: 25 }, // where a declined Opus 5.5 call may fall back to
  "claude-opus-4-8": { input: 5, output: 25 }, // the same
  "claude-sonnet-5-5": { input: 2, output: 10 },
  "claude-sonnet-5": { input: 2, output: 10 }, // where a declined Sonnet 5.5 call may fall back to
  "claude-haiku-5-5": { input: 0.1, output: 0.5 }, // the worker's model since step 6 (decision log, 2026-12-10)
};

// Claude Haiku 5.5 costs more when one call's prompt is over 100,000 tokens: the
// whole call is then priced at these rates. This worker's prompts are about a
// thousand tokens, but the price is still worked out right if one ever grows.
const LONG_PROMPT_TOKENS = 100_000;
const LONG_PROMPT_PRICES: Record<string, Price> = {
  "claude-haiku-5-5": { input: 0.5, output: 2.5 },
};

// The price of one call to one model. It never makes up a price: a model missing
// from PRICES is an error, so a cost or a cap can't be fooled.
export function priceOf(model: string, inputTokens: number, outputTokens: number): number {
  const price = (inputTokens > LONG_PROMPT_TOKENS && LONG_PROMPT_PRICES[model]) || PRICES[model];
  if (!price) throw new Error(`No price for model ${model}: add it to PRICES first`);
  return (inputTokens * price.input + outputTokens * price.output) / 1_000_000;
}
