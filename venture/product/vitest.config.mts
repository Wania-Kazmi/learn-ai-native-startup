import { fileURLToPath } from "node:url";
import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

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
//   made from the tests' own made-up lock, never Ledger Desk's KSoR.
// So the tests need no sign-in, no key and no network, and they cost nothing.
export default defineConfig({
	test: {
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
				},
				r2Buckets: ["PAPERS"],
				// From step 19: a test-only binding to the week's Workflow, so the tests can look into its
				// instances (test/helpers/process.ts). The Worker itself reaches it through its exports.
				workflows: { WEEK_CHECK: { name: "week-check", className: "WeekCheck" } },
			},
		})),
	],
});
