import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseEnv } from "node:util";
import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

// The tests run the Worker as cloudflare.config.ts describes it, with the secret it declares,
// DATABASE_URL (the Worker's own role), taken from .dev.vars.
//
// The wall tests also connect as the table's owner, OWNER_DATABASE_URL. That connection is for this
// Mac only, so cloudflare.config.ts never declares it and a deployed Worker never gets it. The tests
// get it here instead, straight from .dev.vars, when that file exists. Nothing here prints it.
const devVarsPath = fileURLToPath(new URL("./.dev.vars", import.meta.url));
const devVars = existsSync(devVarsPath) ? parseEnv(readFileSync(devVarsPath, "utf8")) : {};
const ownerUrl = devVars.OWNER_DATABASE_URL;

export default defineConfig({
	plugins: [
		cloudflareTest({
			config: true,
			miniflare: ownerUrl ? { bindings: { OWNER_DATABASE_URL: ownerUrl } } : undefined,
		}),
	],
});
