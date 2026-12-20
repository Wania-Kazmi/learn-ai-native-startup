// Ledger Desk's Worker. In step 16 it holds the spending desk built twice, on Pi Durable and on the
// OpenAI Agents SDK, which only the tests reach. It has no public door: the customer door, with
// sign-in, comes in step 20.
export { PiWorker } from "./pi-worker";
export { SdkWorker } from "./sdk-worker";

export default {
	async fetch(): Promise<Response> {
		return new Response("Not found", { status: 404 });
	},
} satisfies ExportedHandler<Env>;
