import { defineConfig } from "vitest/config";

// The screens' own tests (step 22): React in a simulated browser, not in the Workers runtime. Every
// other test runs with vitest.config.mts. No network and no key here either.
export default defineConfig({
	test: { environment: "jsdom", include: ["test/screens/**/*.spec.tsx", "cofounder-tests/screens/**/*.spec.tsx"], testTimeout: 20_000 },
});
