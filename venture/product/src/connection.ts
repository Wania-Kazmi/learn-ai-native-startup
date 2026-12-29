// One connection to Neon. A connection can drop after its work is done, as Neon's does when it closes.
// The driver reports that as an event, which is an uncaught error in the log when nothing listens, though
// no request failed. A drop in the middle of a query still fails that query, as before.
import { Client } from "@neondatabase/serverless";

export function connectionTo(databaseUrl: string): Client {
	const client = new Client(databaseUrl);
	client.on("error", () => undefined);
	return client;
}
