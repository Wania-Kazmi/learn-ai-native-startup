// The bank's signed feed (spec.md, section 11.5; book lesson 34.3): a made-up bank posts a week's
// export to its own address, POST /events/bank-feed/<company>/<feed>. My co-founder's draft of 24
// December 2026.
//
// - The endpoint does no slow work. It reads the body only up to 64 KB and for at most 10 seconds,
//   then checks the signature, in constant time,
//   against the feed's own key, made from the company and the feed in the address, then the body's
//   shape. It puts the event on the Queue with its event ID and answers 202 at once.
// - Every signature problem gets the same words, so a forger learns nothing from them.
// - The company comes from the key that verified the signature (the address it was made for), never
//   from the event: a body that names a company is refused.
// - The consumer records each event's ID as seen before it acts, and drops one already dealt with. It
//   imports the export through the week's worker, as the feed's own member of the company (the role
//   "feed", which may only import), then has the week start if it's ready.
import { exports } from "cloudflare:workers";
import { z } from "zod";
import { holdAt } from "../testing/holds";
import { isIsoWeek } from "../week/dates";
import { weekObjectName } from "../week-worker";
import { processRecords } from "./records";

// The largest event body the endpoint reads: a week's export for one account fits well inside it.
const MAX_BYTES = 64 * 1024;
// The longest the endpoint waits for a body: a bank's server sends its event at once, so a body that
// trickles in is refused, not held open.
const READ_DEADLINE_MS = 10_000;
const REFUSED = "This event's signature isn't valid.";
const ADDRESS = /^\/events\/bank-feed\/([A-Za-z0-9-]{1,40})\/([A-Za-z0-9-]{1,40})$/;
const SIGNATURE = /^sha256=([0-9a-f]{64})$/;

const FeedEvent = z.strictObject({
	eventId: z.string().regex(/^[A-Za-z0-9._:-]{1,100}$/),
	type: z.literal("export.ready"),
	week: z.string().refine(isIsoWeek, "an ISO week, such as 2026-W51"),
	fileName: z.string().min(1).max(200),
	csv: z.string().min(1),
});

// What the endpoint puts on the Queue: the event, with the company and feed its key was made for.
export const QueuedEvent = z.strictObject({
	v: z.literal(1),
	source: z.literal("bank-feed"),
	company: z.string().regex(/^[A-Za-z0-9-]{1,40}$/),
	feed: z.string().regex(/^[A-Za-z0-9-]{1,40}$/),
	eventId: FeedEvent.shape.eventId,
	type: FeedEvent.shape.type,
	week: FeedEvent.shape.week,
	fileName: FeedEvent.shape.fileName,
	csv: FeedEvent.shape.csv,
	receivedAt: z.number(),
});
export type QueuedEvent = z.infer<typeof QueuedEvent>;

const answer = (status: number, words: string) => new Response(words, { status, headers: { "content-type": "text/plain; charset=utf-8" } });

const bytesOf = (text: string) => new TextEncoder().encode(text);

function hexBytes(hex: string): Uint8Array {
	const bytes = new Uint8Array(hex.length / 2);
	for (let at = 0; at < bytes.length; at++) bytes[at] = Number.parseInt(hex.slice(at * 2, at * 2 + 2), 16);
	return bytes;
}

// A feed's key: HMAC-SHA256 of "bank-feed:<company>:<feed>" under the Worker's FEED_SECRET, so each
// feed of each company has its own, and none is kept anywhere.
async function feedKey(secret: string, company: string, feed: string): Promise<CryptoKey> {
	const root = await crypto.subtle.importKey("raw", bytesOf(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
	const derived = await crypto.subtle.sign("HMAC", root, bytesOf(`bank-feed:${company}:${feed}`));
	return crypto.subtle.importKey("raw", derived, { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
}

// Whether the body was signed with this feed's key. WebCrypto's verify compares in constant time.
async function signed(secret: string | undefined, company: string, feed: string, body: Uint8Array, header: string | null): Promise<boolean> {
	if (!secret) {
		console.error("The bank feed has no FEED_SECRET, so no event can be verified.");
		return false;
	}
	const match = SIGNATURE.exec(header ?? "");
	if (match?.[1] === undefined) return false;
	return crypto.subtle.verify("HMAC", await feedKey(secret, company, feed), hexBytes(match[1]), body);
}

export const isFeedAddress = (pathname: string) => pathname.startsWith("/events/bank-feed/");

export type ReadBody = { ok: true; body: Uint8Array } | { ok: false; why: "too-large" | "too-slow" };

// The body's bytes, read piece by piece, refused as soon as they pass the limit or the deadline
// passes: a body sent without its length (in chunks) can't make the endpoint read more than the
// limit, a body that trickles in can't hold it open, and nothing of a refused body is checked or kept.
export async function readAtMost(request: Request, limit: number, deadlineMs: number): Promise<ReadBody> {
	if (request.body === null) return { ok: true, body: new Uint8Array(0) };
	const reader = request.body.getReader();
	const parts: Uint8Array[] = [];
	let size = 0;
	let timer: ReturnType<typeof setTimeout> | undefined;
	const late = new Promise<"late">((resolve) => {
		timer = setTimeout(() => resolve("late"), deadlineMs);
	});
	try {
		for (;;) {
			const next = await Promise.race([reader.read(), late]);
			if (next === "late") {
				await reader.cancel().catch(() => undefined);
				return { ok: false, why: "too-slow" };
			}
			if (next.done) break;
			size += next.value.byteLength;
			if (size > limit) {
				await reader.cancel().catch(() => undefined);
				return { ok: false, why: "too-large" };
			}
			parts.push(next.value);
		}
	} finally {
		clearTimeout(timer);
	}
	const body = new Uint8Array(size);
	let at = 0;
	for (const part of parts) {
		body.set(part, at);
		at += part.byteLength;
	}
	return { ok: true, body };
}

export async function feedEndpoint(request: Request, env: Env): Promise<Response> {
	if (request.method !== "POST") return answer(405, "Send the event with POST.");
	const address = ADDRESS.exec(new URL(request.url).pathname);
	const company = address?.[1];
	const feed = address?.[2];
	if (company === undefined || feed === undefined) return answer(404, "Not found");
	if (Number(request.headers.get("content-length") ?? "0") > MAX_BYTES) return answer(413, "The event is larger than 64 KB.");
	const read = await readAtMost(request, MAX_BYTES, READ_DEADLINE_MS);
	if (!read.ok) return read.why === "too-large" ? answer(413, "The event is larger than 64 KB.") : answer(408, "The event's body didn't arrive within 10 seconds.");
	const body = read.body;
	if (!(await signed(env.FEED_SECRET, company, feed, body, request.headers.get("x-ledger-signature")))) return answer(401, REFUSED);
	let parsed: unknown;
	try {
		parsed = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(body));
	} catch {
		return answer(400, "The event's body isn't JSON.");
	}
	const event = FeedEvent.safeParse(parsed);
	if (!event.success) return answer(400, "The event isn't one this feed sends: export.ready, with its event ID, week, file name and export, and nothing else.");
	const queued: QueuedEvent = { v: 1, source: "bank-feed", company, feed, ...event.data, receivedAt: Date.now() };
	await env.EVENTS.send(queued);
	return Response.json({ eventId: event.data.eventId }, { status: 202 });
}

interface FeedWorker {
	importWeek(principal: string, csv: string, fileName: string, operationId: string): Promise<{ status: string; reason?: unknown }>;
	tryStart(by: string): Promise<unknown>;
}

// The Queue's consumer. A message is acknowledged once its event was dealt with, now or before; one
// that failed is tried again by the Queue. The same event twice in one batch is dealt with once.
export async function feedConsumer(batch: MessageBatch<unknown>, env: Env): Promise<void> {
	const handled = new Set<string>();
	for (const message of batch.messages) {
		const parsed = QueuedEvent.safeParse(message.body);
		if (!parsed.success) {
			console.error(`The events queue held a message that isn't a bank feed's event: ${z.prettifyError(parsed.error)}`);
			message.ack();
			continue;
		}
		const event = parsed.data;
		const key = JSON.stringify([event.company, event.eventId]);
		if (handled.has(key)) {
			message.ack();
			continue;
		}
		handled.add(key);
		try {
			await acceptOnce(env, event);
			message.ack();
		} catch (error) {
			console.error(`The bank feed's event ${event.eventId} wasn't dealt with, so the Queue tries it again: ${error instanceof Error ? error.message : String(error)}`);
			message.retry();
		}
	}
}

async function acceptOnce(env: Env, event: QueuedEvent): Promise<void> {
	const records = processRecords(env, event.company);
	if ((await records.seeEvent("bank-feed", event.eventId, event.week)) !== "received") return;
	const worker = exports.WeekWorker.getByName(weekObjectName(event.company, event.week)) as unknown as FeedWorker;
	// The feed acts as its own member, by its principal, for the import and the start (spec.md, sections
	// 11.5 and 13.7).
	const feed = `feed:${event.feed}`;
	const imported = await worker.importWeek(feed, event.csv, event.fileName, `event:${event.eventId}`);
	if (imported.status === "refused") {
		await records.eventDone("bank-feed", event.eventId, "refused", String(imported.reason ?? "refused"), Date.now());
		return;
	}
	if (imported.status === "unknown") {
		// The door can't say whether the import happened: nothing tries it blindly again, and a person
		// settles it. The event stays received, and the message is acknowledged.
		console.error(`The bank feed's event ${event.eventId}: whether its export was imported can't be known yet (OUTCOME_UNKNOWN). A person must settle it.`);
		return;
	}
	if (imported.status !== "imported") throw new Error(`its export wasn't imported (${imported.status}): ${String(imported.reason ?? "")}`);
	await holdAt("event:imported");
	await worker.tryStart(feed);
	await records.eventDone("bank-feed", event.eventId, "done", null, Date.now());
}
