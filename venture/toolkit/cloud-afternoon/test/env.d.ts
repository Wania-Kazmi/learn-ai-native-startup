// Test-only: the owner role's connection string, from .dev.vars, for the wall tests.
// The Worker itself never reads it, and it is never deployed.
declare namespace Cloudflare {
	interface Env {
		OWNER_DATABASE_URL: string;
	}
}
