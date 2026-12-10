// The one secret this Worker reads. Its value is never in Git: it lives in .dev.vars on this
// Mac and in the deployed Worker's secrets (the founder's pinned command in wrangler.jsonc).
// `wrangler types` can't see a secret that isn't in .dev.vars yet, so it is declared here,
// on both names the generated worker-configuration.d.ts uses for the Worker's env.
interface Env {
	DATABASE_URL: string;
}

declare namespace Cloudflare {
	interface Env {
		DATABASE_URL: string;
	}
}
