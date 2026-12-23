// Ledger Desk's Worker. In step 16 it held the spending desk built twice, on Pi Durable and on the
// OpenAI Agents SDK; from step 18 it holds the worker for one checked week (src/week-worker.ts). Its
// only public route is our reviewer's click on an approval link (src/review.ts), which a signed
// token guards; the customer door, with sign-in, comes in step 20. The eval's door answers only in
// the local dev servers that npm run eval starts (src/eval-door.ts).
import { evalDoor } from "./eval-door";
import { review } from "./review";

export { PiWorker } from "./pi-worker";
export { SdkWorker } from "./sdk-worker";
export { WeekWorker } from "./week-worker";

export default {
	async fetch(request, env): Promise<Response> {
		if (new URL(request.url).pathname === "/review") return review(request, env);
		return (await evalDoor(request, env)) ?? new Response("Not found", { status: 404 });
	},
} satisfies ExportedHandler<Env>;
