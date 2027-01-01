// One connection to Neon. A connection can drop after its work is done, as Neon's does when it closes.
// The driver reports that as an event, which is an uncaught error in the log when nothing listens, though
// no request failed. A drop in the middle of a query still fails that query, as before.
import { Client } from "@neondatabase/serverless";

export function connectionTo(databaseUrl: string): Client {
	const client = new Client(databaseUrl);
	client.on("error", () => undefined);
	return client;
}

// Ends a connection, waiting for it a second at most. After a drop, the driver's own end() waits for an
// event that already came and went, so it never returns (@neondatabase/serverless 1.2.2), and whatever
// used the connection would wait for ever. Every connection is ended here (cofounder-tests/connection.spec.ts).
const END_WITHIN_MS = 1_000;

export async function endConnection(client: Client): Promise<void> {
	let timer: ReturnType<typeof setTimeout> | undefined;
	const longEnough = new Promise<void>((resolve) => {
		timer = setTimeout(resolve, END_WITHIN_MS);
	});
	await Promise.race([client.end().catch(() => undefined), longEnough]);
	clearTimeout(timer);
}
