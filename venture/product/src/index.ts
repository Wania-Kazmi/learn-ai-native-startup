// Ledger Desk's Worker. In step 16 it held the spending desk built twice, on Pi Durable and on the
// OpenAI Agents SDK; from step 18 it holds the worker for one checked week (src/week-worker.ts). Its
// only public route is our reviewer's click on an approval link (src/review.ts), which a signed
// token guards; the customer door, with sign-in, comes in step 20. The eval's door answers only in
// the local dev servers that npm run eval starts (src/eval-door.ts), and the cost run's door only in
// the one that npm run worker:jobs starts (src/jobs-door.ts).
//
// From step 19 (spec.md, section 11): the week's process. The bank's signed feed posts to
// /events/bank-feed/<company>/<feed> and its events reach the Queue's consumer (src/process/feed.ts);
// the hourly Cron Trigger runs the hourly check (src/process/hourly.ts); and the week's Workflow,
// WeekCheck, and the worker's coordinator are exported here.
import { evalDoor } from "./eval-door";
import { jobsDoor } from "./jobs-door";
import { feedConsumer, feedEndpoint, isFeedAddress } from "./process/feed";
import { hourlyCheck } from "./process/hourly";
import { review } from "./review";

export { PiWorker } from "./pi-worker";
export { SdkWorker } from "./sdk-worker";
export { Coordinator } from "./process/coordinator";
export { WeekCheck } from "./process/week-check";
export { WeekWorker } from "./week-worker";

export default {
	async fetch(request, env): Promise<Response> {
		const { pathname } = new URL(request.url);
		if (pathname === "/review") return review(request, env);
		if (isFeedAddress(pathname)) return feedEndpoint(request, env);
		return (await evalDoor(request, env)) ?? (await jobsDoor(request, env)) ?? new Response("Not found", { status: 404 });
	},
	async queue(batch, env): Promise<void> {
		await feedConsumer(batch, env);
	},
	async scheduled(controller): Promise<void> {
		await hourlyCheck(controller.scheduledTime);
	},
} satisfies ExportedHandler<Env>;
