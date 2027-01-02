// Ledger Desk's Worker, from step 16 on. cf and the tests read only this file.
import { bindings, defineConfig, exports, triggers } from "cf/config";
// Imported rather than named by path, so TypeScript knows what the Worker exports. The import
// attribute tells cf this is the Worker's code, not code to run while it reads this file.
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };
import { MAIN_MODEL } from "./src/models.ts";
import { DATABASE_REGION } from "./src/where.ts";

// Staging (30 December 2026): the online test version, for connecting Claude and ChatGPT with made-up
// data. Only `cf deploy --mode staging` uses it, and I say yes to each deploy. Its address holds my
// account's workers.dev name, so it isn't written here: LEDGER_DESK_URL gives it on the command line.
const STAGING_URL = process.env.LEDGER_DESK_URL ?? "";
const isAddress = (text: string) => URL.canParse(text) && text === new URL(text).origin && text.startsWith("https://");

export default defineConfig(({ mode }) => {
	const staging = mode === "staging";
	// Nothing is built or uploaded for the online version without its address and its mode together, and
	// this computer's own settings are never uploaded: nobody could sign in to what that put online.
	if (staging ? !isAddress(STAGING_URL) : STAGING_URL !== "" || process.argv[2] === "deploy") {
		throw new Error("The online test version needs both: LEDGER_DESK_URL, its address (https:// and its name, nothing after it), and --mode staging.");
	}
	// The Workflow, the Queue and the papers' bucket have names of their own on this computer too, so nothing
	// built from its settings can take over the online version's.
	const place = staging ? "staging" : "local";
	return {
		// No accountId here: my fork is public. A cf command that reaches Cloudflare is pinned with
		// CLOUDFLARE_ACCOUNT_ID=<account id> in front of it instead.
		worker: {
			// The only Worker online so far: the test version (step 21). There is no production Worker yet. The
			// one on this computer has another name, so nothing built from its settings, by whatever command,
			// can take the online one's place. A cf command that reaches the online one names it:
			// --worker ledger-desk-staging.
			name: staging ? "ledger-desk-staging" : "ledger-desk-local",
			// The installed Workers runtime's own date (workerd 1.20261216), which is no later than
			// today in UTC: Cloudflare refuses a later date.
			// From 2026-08-04 on, the date alone turns on Node's APIs, such as AsyncLocalStorage, which
			// agents and @openai/agents use, so the old compatibility flag for them isn't needed.
			compatibilityDate: "2026-12-16",
			entrypoint,
			// A public address only for staging (step 21), behind the customer door's sign-in (step 20).
			// Nothing there can spend model money: it runs the recorded models.
			workersDev: staging,
			previewUrls: false,
			// Online, its pages, its sign-in and its connector run next to the database (src/where.ts). The
			// objects and the Workflows don't follow this: each is asked for near it where it is made.
			...(staging ? { placement: { region: DATABASE_REGION } } : {}),
			observability: {
				enabled: true,
			},
			env: {
				// Which models the workers use. "live" means the real ones. The tests (vitest.config.mts) and
				// `npm run week:run` (jobs/week-run.ts, unless given --live) set "recorded", so the workers
				// use the test models in src/recorded.ts.
				// Staging runs the recorded ones too, so nothing online can spend model money.
				MODEL_MODE: bindings.text<"live" | "recorded">(staging ? "recorded" : "live"),
				// "yes" wherever the recorded models run with no test to give their answers: on staging, and on
				// my Mac with npm run dev:pages and dev:email. The week's check then takes one fixed step
				// (src/fixed-check.ts), so a made-up week gets its questions, for free.
				RECORDED_CHECK: bindings.text<"yes" | "no">(staging ? "yes" : "no"),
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
				// The evals' door (src/eval-door.ts): shut, except in the local dev servers that npm run eval
				// and npm run eval:tools start with it open.
				EVAL_DOOR: bindings.text<"open" | "closed">("closed"),
				// The runners' door (src/jobs-door.ts, step 18): shut, except in the local dev servers that
				// npm run worker:jobs and npm run week:run start with it open.
				JOBS_DOOR: bindings.text<"open" | "closed">("closed"),
				// From step 18 (spec.md, section 6). The Worker's connection to Neon, as ledger_app, the role
				// that owns no table and can't bypass row-level security. It must be Neon's direct connection,
				// not the "-pooler" one: the door holds a lock on its connection from a command's claim to its
				// outcome. A secret: I set it myself with cf workers secrets update, never in a file, and name
				// the online Worker in that command (--worker ledger-desk-staging). Staging uses the same role
				// on the same branch as my Mac, and npm run db:roles gives that role a new password: after it,
				// I set staging's secret again, or nothing online can reach its records.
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
				// tied to it. The local dev server's, except on staging, whose address LEDGER_DESK_URL gives.
				AUTH_BASE_URL: bindings.text<string>(staging ? STAGING_URL : "http://localhost:8787"),
				// Where sign-in codes and invitations go (spec.md, section 13.2): "off" sends nothing, so nobody
				// can sign in; "resend" sends them through Resend, my choice of 30 December 2026.
				EMAIL_MODE: bindings.text<"off" | "test" | "log" | "resend">(staging ? "resend" : "off"),
				// Who the emails are from. This is Resend's own test sender, which reaches only the address my
				// Resend account was opened with. It changes when I own a domain.
				EMAIL_FROM: bindings.text<string>("Ledger Desk <onboarding@resend.dev>"),
				// Resend's key, allowed to send and nothing else. A secret, set the same way as the others.
				RESEND_API_KEY: bindings.secret(),
				// The Queue the bank feed's endpoint puts each event on, for the consumer below. Made with my
				// yes on 30 December 2026 (step 21), as the bucket was. From step 23 the week's worker puts Ledger
				// Desk's own notices on it too (spec.md, section 16), so they need no Queue of their own.
				EVENTS: bindings.queue({ name: `ledger-desk-events-${place}` }),
				// The papers' files, under org:<company>/papers/<sha256>.
				PAPERS: bindings.r2({ name: `ledger-desk-papers-${place}` }),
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
				// From step 23: who asked to be told of what, and where (src/long-work/subscribers.ts), one object
				// for each company, named "org:<company>:subscribers".
				Subscribers: exports.durableObject({
					storage: "sqlite",
				}),
				// From step 19: the week's process (src/process/week-check.ts), one Workflow per checked week,
				// started by the week's worker with a stable ID (spec.md, section 11.1).
				WeekCheck: exports.workflow({ name: staging ? "week-check" : "week-check-local" }),
			},
			// From step 19 (spec.md, sections 11.5 and 11.7): the bank feed's events, each delivered, then
			// tried up to five more times, a minute apart, then kept on a dead-letter queue for a person; and
			// the hourly check. A notice (step 23) is tried five times in all, with pauses of its own, and never
			// reaches that queue.
			triggers: [
				triggers.queue({ name: `ledger-desk-events-${place}`, maxBatchSize: 10, maxBatchTimeout: 5, maxRetries: 5, retryDelay: 60, deadLetterQueue: `ledger-desk-events-${place}-dlq` }),
				triggers.scheduled({ schedule: "0 * * * *" }),
			],
		},
	};
});
