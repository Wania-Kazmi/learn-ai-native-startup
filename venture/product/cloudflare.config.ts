// Ledger Desk's Worker, from step 16 on. cf and the tests read only this file.
import { bindings, defineConfig, exports, triggers } from "cf/config";
// Imported rather than named by path, so TypeScript knows what the Worker exports. The import
// attribute tells cf this is the Worker's code, not code to run while it reads this file.
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };
import { MAIN_MODEL } from "./src/models.ts";

// Staging (30 December 2026): the online test version, for connecting Claude and ChatGPT with made-up
// data. Only `cf deploy --mode staging` uses it, and I say yes to each deploy. Its address holds my
// account's workers.dev name, so it isn't written here: LEDGER_DESK_URL gives it on the command line.
// Without the address, nobody can sign in.
const STAGING_URL = process.env.LEDGER_DESK_URL ?? "";

export default defineConfig(({ mode }) => {
	const staging = mode === "staging";
	return {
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
			// The customer door, with sign-in, comes first (step 20). From step 21, staging has one.
			workersDev: staging,
			previewUrls: false,
			observability: {
				enabled: true,
			},
			env: {
				// Which models the workers use. "live" means the real ones. The tests (vitest.config.mts) and
				// `npm run week:run` (jobs/week-run.ts, unless given --live) set "recorded", so the workers
				// use the test models in src/recorded.ts.
				// Staging runs the recorded ones too, so nothing online can spend model money.
				MODEL_MODE: bindings.text<"live" | "recorded">(staging ? "recorded" : "live"),
				// The AI binding, for live runs only: through it the workers reach Workers AI and, through AI
				// Gateway, other vendors' models, billed by Cloudflare from my prepaid credits (Unified
				// Billing: docs/spending-desk-spec.md, section 6, and spec.md, section 7). Every call through it
				// reaches Cloudflare and can cost money, so each live run is asked for first. The tests never
				// use it.
				AI: bindings.ai(),
				// Each worker's model setting (src/models.ts). Moving a worker to another model changes this
				// and nothing else: the eval starts a dev server with PI_MODEL set to the economy model.
				PI_MODEL: bindings.text<string>(MAIN_MODEL),
				SDK_MODEL: bindings.text<string>(MAIN_MODEL),
				// The eval's door (src/eval-door.ts): shut, except in the local dev servers that npm run eval
				// starts with it open.
				EVAL_DOOR: bindings.text<"open" | "closed">("closed"),
				// The cost run's door (src/jobs-door.ts, step 18): shut, except in the local dev server that
				// npm run worker:jobs starts with it open.
				JOBS_DOOR: bindings.text<"open" | "closed">("closed"),
				// From step 18 (spec.md, section 6). The Worker's connection to Neon, as ledger_app, the role
				// that owns no table and can't bypass row-level security. It must be Neon's direct connection,
				// not the "-pooler" one: the door holds a lock on its connection from a command's claim to its
				// outcome. A secret: I set it myself with cf workers secrets update, never in a file.
				DATABASE_URL: bindings.secret(),
				// The key that signs our reviewer's approval links. A secret, set the same way.
				APPROVAL_SECRET: bindings.secret(),
				// Only the tests say "yes": outside them, a company set to the in-memory `fake` adapter is
				// refused.
				ALLOW_FAKE_ADAPTER: bindings.text<"yes" | "no">("no"),
				// From step 19: what the worker's model runs may spend in one UTC day, in US dollars, as the
				// coordinator counts it (src/process/coordinator.ts; spec.md, section 11.8: mine to confirm).
				MODEL_BUDGET_USD_PER_DAY: bindings.text<string>("1.00"),
				// From step 19 (spec.md, section 11.5): the key the bank feeds' own keys are made from. A secret,
				// set the same way as the others.
				FEED_SECRET: bindings.secret(),
				// From step 20 (spec.md, section 13.2): the key that signs the session cookies. At least 32
				// characters, or nothing answers. A secret, set the same way as the others.
				BETTER_AUTH_SECRET: bindings.secret(),
				// The page's own address: the session cookie, the Origin check and the links in invitations are
				// tied to it. No public address exists yet (workersDev is off), so it is the local dev server's,
				// and it changes when the Worker gets one.
				AUTH_BASE_URL: bindings.text<string>(staging && STAGING_URL !== "" ? STAGING_URL : "http://localhost:8787"),
				// Where sign-in codes and invitations go (spec.md, section 13.2): "off" sends nothing, so nobody
				// can sign in; "resend" sends them through Resend, my choice of 30 December 2026.
				EMAIL_MODE: bindings.text<"off" | "test" | "log" | "resend">(staging && STAGING_URL !== "" ? "resend" : "off"),
				// Who the emails are from. This is Resend's own test sender, which reaches only the address my
				// Resend account was opened with. It changes when I own a domain.
				EMAIL_FROM: bindings.text<string>("Ledger Desk <onboarding@resend.dev>"),
				// Resend's key, allowed to send and nothing else. A secret, set the same way as the others.
				RESEND_API_KEY: bindings.secret(),
				// The Queue the bank feed's endpoint puts each event on, for the consumer below. Making it
				// waits for my yes, as the bucket does.
				EVENTS: bindings.queue({ name: "ledger-desk-events-staging" }),
				// The papers' files, under org:<company>/papers/<sha256>. Nothing is deployed in step 18, so
				// the bucket isn't made yet: making it waits for my yes.
				PAPERS: bindings.r2({ name: "ledger-desk-papers-staging" }),
			},
			// Step 16's two workers: one object per conversation, named "<company>/<conversation>", whose
			// part before the first "/" is the company (docs/spending-desk-spec.md, section 3). The week's
			// worker is named otherwise, below.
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
				// From step 18: the worker for one checked week (src/week-worker.ts), one object per week,
				// named "company:<company>:conversation:<week>" (my choice of 22 December 2026).
				WeekWorker: exports.durableObject({
					storage: "sqlite",
				}),
				// From step 19: the coordinator of the week's worker (src/process/coordinator.ts), one object
				// per worker, named "worker:agent:week-worker": its budget, its locks and its stop switch.
				Coordinator: exports.durableObject({
					storage: "sqlite",
				}),
				// From step 22: a person's half-finished answers (src/review-draft.ts), one object for each person
				// in each company, named "org:<company>:user:<user>".
				ReviewDraft: exports.durableObject({
					storage: "sqlite",
				}),
				// From step 19: the week's process (src/process/week-check.ts), one Workflow per checked week,
				// started by the week's worker with a stable ID (spec.md, section 11.1).
				WeekCheck: exports.workflow({ name: "week-check" }),
			},
			// From step 19 (spec.md, sections 11.5 and 11.7): the bank feed's events, each tried five times,
			// a minute apart, then kept on a dead-letter queue for a person; and the hourly check.
			triggers: [
				triggers.queue({ name: "ledger-desk-events-staging", maxBatchSize: 10, maxBatchTimeout: 5, maxRetries: 5, retryDelay: 60, deadLetterQueue: "ledger-desk-events-staging-dlq" }),
				triggers.scheduled({ schedule: "0 * * * *" }),
			],
		},
	};
});
