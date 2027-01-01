// The models the workers use, my choices of 20 December 2026 (docs/spending-desk-spec.md, section 6,
// and the decision log). Plain values, so the Worker's settings, the tests and the eval all read the same ones.
//
// Both are reached through the Worker's AI binding: Workers AI runs the economy model, and AI
// Gateway passes the main model to Anthropic. Cloudflare bills both from the prepaid credits of
// Unified Billing, so no model key is in the Worker.

// Claude Haiku 5.5, through AI Gateway. The id is Cloudflare's catalog id, with a dot.
export const MAIN_MODEL = "anthropic/claude-haiku-5.5";

// DeepSeek V4.1 Flash, on Workers AI. It costs more per token than the main model.
export const ECONOMY_MODEL = "@cf/deepseek-ai/deepseek-v4.1-flash-1017";

// The published prices, in US dollars per million tokens, read on PRICES_READ_ON from each page.
// The eval's costs are the measured tokens at the prices in pi-ai's catalog, and a test checks that
// the catalog's prices are these. Haiku 5.5's prices are for prompts of up to 100,000 tokens: above
// that, it costs five times as much. Unified Billing adds a 5% fee when I buy credits, which no
// cost here includes.
export const PRICES_READ_ON = "2026-12-20";

export const PUBLISHED_PRICES: Readonly<Record<string, Price>> = {
	[MAIN_MODEL]: {
		input: 0.1,
		output: 0.5,
		cacheRead: 0.01,
		cacheWrite: 0.125,
		page: "https://platform.claude.com/docs/en/about-claude/pricing",
	},
	[ECONOMY_MODEL]: {
		input: 0.3,
		output: 1.2,
		cacheRead: 0.006,
		cacheWrite: 0,
		page: "https://developers.cloudflare.com/workers-ai/platform/pricing/",
	},
};

export type Price = { input: number; output: number; cacheRead: number; cacheWrite: number; page: string };
