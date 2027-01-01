import { fileURLToPath } from "node:url";
import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { configDefaults, defineConfig } from "vitest/config";

// The tests run the Worker as cloudflare.config.ts describes it, in the Workers runtime, with these
// changes:
// - the workers use the test models in src/recorded.ts, with the answers each test writes into
//   them (MODEL_MODE=recorded);
// - no binding reaches Cloudflare (remoteBindings: false);
// - from step 18, the Worker's database is a throwaway Postgres on this machine, started before the
//   tests and removed after (test/setup/postgres.ts), reached through Neon's driver and a local
//   proxy (test/setup/neon-local.ts); papers go to a local R2 bucket; the approval links are signed
//   with a made-up secret; only here may a company's records be kept by the in-memory `fake`
//   adapter (spec.md, section 6);
// - the Worker's admitted rules are the tests' made-up ones (test/fixtures/admitted-rules.json),
//   made from the tests' own made-up lock, never Ledger Desk's KSoR;
// - from step 20, made-up people sign in with made-up codes sent to made-up .test addresses, which
//   the tests read from their own mailbox (EMAIL_MODE=test, src/email.ts), and the session cookies
//   are signed with a made-up secret.
// So the tests need no real sign-in, no key and no network, and they cost nothing.

// The screens' own tests run in a simulated browser: vitest.screens.config.mts.
const RUN_ELSEWHERE = [...configDefaults.exclude, "test/screens/**/*.tsx", "cofounder-tests/screens/**"];

// This file moves its clock a day ahead, then signs our reviewer in (its test 5), and the sign-in
// library then deletes every code that looks a day old. In one database for all, those were the fresh
// codes of the files running beside it, and one of them failed now and then with "Invalid OTP". So it
// has a throwaway Postgres of its own: each project below starts one.
const MOVES_ITS_CLOCK = ["test/week-worker.spec.ts"];

// What the tests run with: a throwaway Postgres and a Workers runtime of its own for each group of
// files. show/vitest.config.mts uses it too.
export const setup = (name: string, files: { include?: string[]; exclude?: string[] }) => ({
	test: {
		name,
		...files,
		// The first test in a file loads all it needs, which can take over Vitest's usual 5 seconds when
		// every file starts at once.
		testTimeout: 30_000,
		globalSetup: ["./test/setup/postgres.ts"],
		setupFiles: ["./test/setup/neon-local.ts"],
	},
	resolve: {
		alias: [
			{
				find: "../generated/admitted-rules.json",
				replacement: fileURLToPath(new URL("./test/fixtures/admitted-rules.json", import.meta.url)),
			},
		],
	},
	plugins: [
		cloudflareTest(({ inject }) => ({
			config: true,
			remoteBindings: false,
			miniflare: {
				bindings: {
					MODEL_MODE: "recorded",
					DATABASE_URL: inject("appDatabaseUrl"),
					TEST_OWNER_DATABASE_URL: inject("ownerDatabaseUrl"),
					APPROVAL_SECRET: "made-up-approval-secret-for-the-tests-only",
					// From step 19: the made-up secret the bank feeds' keys are made from (spec.md, section 11.5).
					FEED_SECRET: "made-up-feed-secret-for-the-tests-only",
					ALLOW_FAKE_ADAPTER: "yes",
					// From step 20 (spec.md, section 13.2): the made-up session secret, the page's made-up
					// address, and the tests' own mailbox.
					BETTER_AUTH_SECRET: "made-up-session-secret-for-the-tests-only",
					AUTH_BASE_URL: "http://localhost",
					EMAIL_MODE: "test",
				},
				r2Buckets: ["PAPERS"],
				// From step 19: a test-only binding to the week's Workflow, so the tests can look into its
				// instances (test/helpers/process.ts). The Worker itself reaches it through its exports.
				workflows: { WEEK_CHECK: { name: "week-check-local", className: "WeekCheck" } },
			},
		})),
	],
});

export default defineConfig({
	test: {
		projects: [
			setup("tests", { exclude: [...RUN_ELSEWHERE, ...MOVES_ITS_CLOCK] }),
			setup("moves its clock", { include: MOVES_ITS_CLOCK }),
		],
	},
});
