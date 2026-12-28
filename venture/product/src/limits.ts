// The limits for one email address, whatever clients ask (spec.md, section 13.2), beside Better Auth's
// own for each client: many clients together can't guess at one person's codes, or fill anyone's
// mailbox. Every address is counted the same, with an account or without, so a limit tells nobody who
// has one. My co-founder's draft of 28 December 2026.
import { createHmac } from "node:crypto";
import { Client } from "@neondatabase/serverless";

const MINUTE = 60 * 1000;
const LIMITS = {
	"/email-otp/send-verification-otp": { most: 5, milliseconds: 15 * MINUTE },
	"/sign-in/email-otp": { most: 10, milliseconds: 60 * MINUTE },
	// Ledger Desk's own route, by the company and the address invited.
	invitation: { most: 5, milliseconds: 24 * 60 * MINUTE },
} as const;

// Better Auth's longest window is a minute: an hour later, a client's count is of no use.
const CLIENT_COUNT_KEPT = 60 * MINUTE;

interface Queries {
	query(sql: string, params: unknown[]): Promise<{ rows: unknown[] }>;
}

export interface AddressLimit {
	// The route and a keyed hash of the address, never the address itself.
	key: string;
	most: number;
	milliseconds: number;
}

export function addressLimitFor(secret: string, route: string, subject: string): AddressLimit | undefined {
	if (!Object.hasOwn(LIMITS, route)) return undefined;
	const limit = LIMITS[route as keyof typeof LIMITS];
	return { key: `${route}:${createHmac("sha256", secret).update(subject.toLowerCase()).digest("hex")}`, ...limit };
}

// Counts one more request for an address, in one statement, and says whether it is within the limit.
export async function withinAddressLimit(database: Queries, limit: AddressLimit): Promise<boolean> {
	const now = Date.now();
	const { rows } = await database.query(
		`insert into auth."addressLimit" as kept (key, count, "endsAt") values ($1, 1, $2)
		 on conflict (key) do update set
		   count = case when kept."endsAt" <= $3 then 1 else kept.count + 1 end,
		   "endsAt" = case when kept."endsAt" <= $3 then excluded."endsAt" else kept."endsAt" end
		 returning count`,
		[limit.key, now + limit.milliseconds, now],
	);
	return Number((rows[0] as { count: number }).count) <= limit.most;
}

// Uncounts a request that came to nothing.
export async function takeBack(database: Queries, limit: AddressLimit): Promise<void> {
	await database.query(`update auth."addressLimit" set count = greatest(count - 1, 0) where key = $1`, [limit.key]);
}

// Deletes the counts that are over: an address's once its time has ended, and a client's, whose key
// holds its IP address, an hour after its last request.
export async function deleteOld(database: Queries, now: number): Promise<void> {
	await database.query(`delete from auth."addressLimit" where "endsAt" <= $1`, [now]);
	await database.query(`delete from auth."rateLimit" where "lastRequest" < $1`, [now - CLIENT_COUNT_KEPT]);
}

// The same, from the hourly check, so an address isn't kept only because nobody signs in.
export async function deleteOldCounts(env: { readonly DATABASE_URL: string }, now: number): Promise<void> {
	const client = new Client(env.DATABASE_URL);
	await client.connect();
	try {
		await deleteOld(client, now);
	} finally {
		await client.end().catch(() => undefined);
	}
}
