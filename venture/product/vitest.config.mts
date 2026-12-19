import { cloudflareTest } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";

// The tests run the Worker as cloudflare.config.ts describes it, in the Workers runtime, with two
// changes:
// - the workers use the test models in src/recorded.ts, with the answers each test writes into
//   them (MODEL_MODE=recorded);
// - no binding reaches Cloudflare (remoteBindings: false).
// So the tests need no sign-in, no key and no network, and they cost nothing.
export default defineConfig({
	plugins: [
		cloudflareTest({
			config: true,
			remoteBindings: false,
			miniflare: {
				bindings: { MODEL_MODE: "recorded" },
			},
		}),
	],
});
