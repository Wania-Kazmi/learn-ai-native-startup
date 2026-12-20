// Ledger Desk's Worker, from step 16 on. cf and the tests read only this file.
import { bindings, defineConfig, exports } from "cf/config";
// Imported rather than named by path, so TypeScript knows what the Worker exports. The import
// attribute tells cf this is the Worker's code, not code to run while it reads this file.
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };
import { MAIN_MODEL } from "./src/models.ts";

export default defineConfig({
	// No accountId here: my fork is public. A cf command that reaches Cloudflare is pinned with
	// CLOUDFLARE_ACCOUNT_ID=<account id> in front of it instead.
	worker: {
		// Nothing is deployed in step 16. When something is, staging comes first.
		name: "ledger-desk-staging",
		// The installed Workers runtime's own date (workerd 1.20261216), which is no later than
		// today in UTC: Cloudflare refuses a later date.
		compatibilityDate: "2026-12-16",
		// agents and @openai/agents use Node's APIs, such as AsyncLocalStorage.
		compatibilityFlags: ["nodejs_compat"],
		entrypoint,
		// No public address yet. Anyone who found one could run the workers and spend model money.
		// The customer door, with sign-in, comes first (step 20).
		workersDev: false,
		previewUrls: false,
		observability: {
			enabled: true,
		},
		env: {
			// Which models the workers use. "live" means the real ones. Only the tests set "recorded"
			// (vitest.config.mts), so the workers use the test models in src/recorded.ts.
			MODEL_MODE: bindings.text<"live" | "recorded">("live"),
			// The AI binding, for live runs only: through it the workers reach Workers AI and, through AI
			// Gateway, other vendors' models, billed by Cloudflare from my prepaid credits (Unified
			// Billing, spec.md, section 6). Every call through it reaches Cloudflare and can cost money,
			// so each live run is asked for first. The tests never use it.
			AI: bindings.ai(),
			// Each worker's model setting (src/models.ts). Moving a worker to another model changes this
			// and nothing else: the eval starts a dev server with PI_MODEL set to the economy model.
			PI_MODEL: bindings.text<string>(MAIN_MODEL),
			SDK_MODEL: bindings.text<string>(MAIN_MODEL),
			// The eval's door (src/eval-door.ts): shut, except in the local dev servers that npm run eval
			// starts with it open.
			EVAL_DOOR: bindings.text<"open" | "closed">("closed"),
		},
		// One object per conversation, named "<company>/<conversation>": the part before the first "/"
		// is the company (spec.md, section 3).
		// SQLite storage, the only kind the Workers Free plan allows. Never change it: an object's
		// storage kind can't change once it exists.
		exports: {
			// The worker on Pi Durable (src/pi-worker.ts).
			PiWorker: exports.durableObject({
				storage: "sqlite",
			}),
			// The same worker on the OpenAI Agents SDK (src/sdk-worker.ts), with no durability of its own.
			SdkWorker: exports.durableObject({
				storage: "sqlite",
			}),
		},
	},
});
