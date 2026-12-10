// Step 5's practice Worker, for the Cloudflare CLI (cf). Only made-up data ever goes through it,
// and everything it creates is deleted at the end of the step (CLEANUP.md).
// Made from wrangler.jsonc by `npx cf migrate` (cf 1.0.0) on 10 December 2026. cf and the tests
// read only this file.
import { bindings, defineConfig, exports } from "cf/config";
// Imported rather than named by path, so TypeScript knows what the Worker exports: that is what
// types ctx.exports.CompanyCounter in src/index.ts. The import attribute tells cf this is the
// Worker's code, not code to run while it reads this file.
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
	// No accountId here: my fork is public. Every cf command that reaches Cloudflare is pinned
	// with CLOUDFLARE_ACCOUNT_ID=<account id> in front of it instead, which also wins over this file.
	worker: {
		name: "ledger-desk-toolkit",
		// Today's date in UTC when the project was made: Cloudflare refuses a date later than today in UTC.
		compatibilityDate: "2026-12-09",
		entrypoint,
		// The Worker gets one public address, <name>.<subdomain>.workers.dev, for the step's checks.
		// Preview addresses for each version are turned off, so there is only one address to delete.
		workersDev: true,
		previewUrls: false,
		observability: {
			enabled: true,
		},
		env: {
			// The Worker's own role, toolkit_worker, which can only read, under row-level security.
			// Declared here by name only. Its value is in .dev.vars on this Mac (git-ignored). A deployed
			// Worker gets it from the founder, in their own terminal, from this folder (not yet run with
			// cf: step 5's Worker was deployed and deleted with Wrangler). It never shows the value, and it
			// can only pick up the DATABASE_URL line:
			//   grep -m1 '^DATABASE_URL=' .dev.vars | cut -d= -f2- | CLOUDFLARE_ACCOUNT_ID=<account id> npx cf workers secrets update DATABASE_URL --worker ledger-desk-toolkit --type secret_text
			// Never use the --text option (it puts the value in the shell's history), and never pass
			// .dev.vars to --secrets-file: it also holds OWNER_DATABASE_URL.
			// OWNER_DATABASE_URL, the table owner's role, is never declared here, so it's never deployed.
			// Only the wall tests use it, on this Mac: vitest.config.mts hands it to them.
			DATABASE_URL: bindings.secret(),
		},
		// One counter object per company, reached in src/index.ts as ctx.exports.CompanyCounter. The
		// object's name ("company:<company>") picks the company. No env binding is needed for a
		// Worker's own class: Cloudflare's docs say to use ctx.exports, which is typed.
		// SQLite storage, the only kind the Workers Free plan allows. Never change it: an object's
		// storage kind can't change once it exists.
		exports: {
			CompanyCounter: exports.durableObject({
				storage: "sqlite",
			}),
		},
	},
});
