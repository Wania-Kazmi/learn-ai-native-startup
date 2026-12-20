// Ledger Desk's Worker. In step 16 it holds the spending desk built twice, on Pi Durable and on the
// OpenAI Agents SDK. It has no public door: the customer door, with sign-in, comes in step 20. The
// eval's door answers only in the local dev servers that npm run eval starts (src/eval-door.ts).
import { evalDoor } from "./eval-door";

export { PiWorker } from "./pi-worker";
export { SdkWorker } from "./sdk-worker";

export default {
	async fetch(request, env): Promise<Response> {
		return (await evalDoor(request, env)) ?? new Response("Not found", { status: 404 });
	},
} satisfies ExportedHandler<Env>;
