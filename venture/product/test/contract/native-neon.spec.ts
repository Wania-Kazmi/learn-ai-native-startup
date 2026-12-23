// The port's contract on the `native-neon` adapter: the builder's records in Neon, with forced
// row-level security, and papers' files in R2 (spec.md, section 6). In the tests, Neon is the
// throwaway Postgres of test/setup/postgres.ts and R2 is a local bucket.
import { env } from "cloudflare:workers";
import { contractSuite } from "./suite";

contractSuite("native-neon", async () => {
	const { createNativeNeonAdapter } = await import("../../src/dsor/adapters/native-neon");
	return createNativeNeonAdapter(env);
});
