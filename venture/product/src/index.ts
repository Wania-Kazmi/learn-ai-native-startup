// Ledger Desk's Worker. In step 16 it held the spending desk built twice, on Pi Durable and on the
// OpenAI Agents SDK; from step 18 it holds the worker for one checked week (src/week-worker.ts). The
// evals' door answers only in the local dev servers that npm run eval and npm run eval:tools start
// (src/eval-door.ts), and the runners' door only in those that npm run worker:jobs and npm run week:run
// start (src/jobs-door.ts).
//
// From step 19 (spec.md, section 11): the week's process. The bank's signed feed posts to
// /events/bank-feed/<company>/<feed> and its events reach the Queue's consumer (src/process/feed.ts);
// the hourly Cron Trigger runs the hourly check (src/process/hourly.ts); and the week's Workflow,
// WeekCheck, and the worker's coordinator are exported here.
//
// From step 20 (spec.md, section 13): the customer door. Sign-in and companies under /api/auth
// (src/auth.ts), the page's small API under /api/v1 (src/api.ts), each request admitted by the
// tenant module (src/tenant.ts), or by its signed link for a receipt sent through one, and our
// reviewer's click at /review, from the link's own reviewer, signed in (src/review.ts). The builder's
// page is /app, and opening /review answers our reviewer's page (src/pages/pages.ts): both are the same
// files for everyone, with no data in them. Their code, with Better Auth, loads only when a request
// reaches one of them: the week's worker, its Workflow, the bank's feed and the hourly check never need
// it, and start sooner without it.
//
// From step 21 (spec.md, section 14): the connector inside Claude and ChatGPT at /mcp (src/mcp.ts), and
// the public addresses where an AI app learns how to sign a person in (src/auth.ts).
//
// From step 23 (spec.md, section 16): the same Queue also carries Ledger Desk's own notices, to the people
// whose AI app asked to be told (src/long-work/deliver.ts). Who asked is kept in Subscribers.
import { API_BASE, APP_PATH, AUTH_BASE_PATH, DISCOVERY_PATHS, MCP_PATH } from "./door-paths";
import { evalDoor } from "./eval-door";
import { jobsDoor } from "./jobs-door";
import { isNews } from "./long-work/notices";
import { feedConsumer, feedEndpoint, isFeedAddress } from "./process/feed";
import { hourlyCheck } from "./process/hourly";
import { deleteOldCounts } from "./limits";

export { PiWorker } from "./pi-worker";
export { ReviewDraft } from "./review-draft";
export { SdkWorker } from "./sdk-worker";
export { Coordinator } from "./process/coordinator";
export { Subscribers } from "./long-work/subscribers";
export { WeekCheck } from "./process/week-check";
export { WeekWorker } from "./week-worker";

const under = (pathname: string, base: string) => pathname === base || pathname.startsWith(`${base}/`);

export default {
	// The request's context is optional, as the tests call fetch without one: then sign-in's connections
	// are closed before the answer rather than after it (src/auth.ts).
	async fetch(request, env, ctx?: ExecutionContext): Promise<Response> {
		const { pathname } = new URL(request.url);
		if (under(pathname, AUTH_BASE_PATH)) return (await import("./auth")).authRoute(request, env, ctx);
		if (DISCOVERY_PATHS.includes(pathname)) return (await import("./auth")).discoveryRoute(request, env, ctx);
		if (pathname === MCP_PATH) return (await import("./mcp")).mcpRoute(request, env, ctx);
		if (under(pathname, API_BASE)) return (await import("./api")).apiRoute(request, env, ctx);
		// From step 22 (docs/screens.md): the week the link names, for its own reviewer to read.
		if (pathname === "/review/week") return (await import("./review")).reviewWeek(request, env, ctx);
		if (pathname === "/review") {
			// Opening the page decides nothing; a decision is a POST, from the link's own reviewer, signed in.
			if (request.method === "GET" || request.method === "HEAD") return (await import("./pages/pages")).reviewPage(request);
			return (await import("./review")).review(request, env, ctx);
		}
		if (under(pathname, APP_PATH)) return (await import("./pages/pages")).appRoute(request);
		if (isFeedAddress(pathname)) return feedEndpoint(request, env);
		return (await evalDoor(request, env)) ?? (await jobsDoor(request, env)) ?? new Response("Not found", { status: 404 });
	},
	async queue(batch, env): Promise<void> {
		// Side by side: trouble with a person's AI app never holds up the bank's events, nor the other way
		// round. What either couldn't deal with, it gives back to the Queue message by message.
		const news = batch.messages.filter(({ body }) => isNews(body));
		const events = batch.messages.filter((one) => !news.includes(one));
		const parts = await Promise.allSettled([
			feedConsumer({ messages: events }, env),
			news.length === 0 ? undefined : import("./long-work/deliver").then(({ deliverNotices }) => deliverNotices(news, env)),
		]);
		// A part that failed as a whole left messages that nobody answered for: the Queue brings those again.
		const failed = parts.find((part) => part.status === "rejected");
		if (failed !== undefined) throw failed.reason;
	},
	async scheduled(controller, env): Promise<void> {
		// The weeks, and the sign-in's old counts, one of which holds an IP address (spec.md, section 13.2).
		// Side by side, and each waited for whatever the other does, so neither a failure nor a long list of
		// weeks keeps the other from being done. A list that can't be read still fails the hour.
		const counts = deleteOldCounts(env, Date.now()).catch((error) => console.error(`The sign-in's old counts couldn't be deleted: ${error instanceof Error ? error.message : String(error)}`));
		const [weeks] = await Promise.allSettled([hourlyCheck(controller.scheduledTime), counts]);
		if (weeks.status === "rejected") throw weeks.reason;
	},
} satisfies ExportedHandler<Env>;
