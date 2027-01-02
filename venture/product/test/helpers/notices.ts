// The tests' made-up place for notices (step 23, docs/long-work.md): the address an AI app gives Ledger Desk, which
// proves itself when it is asked and keeps every notice that arrives. fetch is replaced for it, so no request leaves
// this computer. My co-founder's draft of 2 January 2027.
import { createExecutionContext, createMessageBatch, getQueueResult, type QueueResult, runDurableObjectAlarm, runInDurableObject } from "cloudflare:test";
import { exports } from "cloudflare:workers";
import { vi } from "vitest";
import ledgerDesk from "../../src/index";
import { asOwner } from "./db";
import { type Answer, type Can, EVERYTHING, modern } from "./modern";
import { keptQueue, QUEUE } from "./process";

const bytesOf = (text: string) => new TextEncoder().encode(text);
const base64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));

// A secret as an AI app makes one, for its place to know Ledger Desk's posts by.
export const madeUpSecret = () => `whsec_${base64(crypto.getRandomValues(new Uint8Array(32)))}`;

// The standard signature of one post (Standard Webhooks, which MCP Events uses).
async function signatureWith(secret: string, id: string, timestamp: string, body: string): Promise<string> {
	const key = await crypto.subtle.importKey("raw", Uint8Array.from(atob(secret.slice("whsec_".length)), (char) => char.charCodeAt(0)), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
	return `v1,${base64(new Uint8Array(await crypto.subtle.sign("HMAC", key, bytesOf(`${id}.${timestamp}.${body}`))))}`;
}

// One post that arrived.
export interface Post {
	id: string;
	timestamp: number;
	subscription: string | null;
	signatures: string[];
	body: string;
	holds: Record<string, unknown>;
	redirect: string | undefined;
}

export class Place {
	readonly url = `https://hooks.example.com/made-up/${crypto.randomUUID()}`;
	secret = madeUpSecret();
	// What it does when it is asked to prove itself, and what it answers to a notice.
	proves: "rightly" | "wrongly" | "never" = "rightly";
	answers = 200;
	readonly proofs: Post[] = [];
	readonly got: Post[] = [];

	// Whether a post was signed with a secret of this place, its own unless the test names another.
	async signed(post: Post, secret: string = this.secret): Promise<boolean> {
		return post.signatures.includes(await signatureWith(secret, post.id, String(post.timestamp), post.body));
	}

	// The notices, each once: the Queue may carry one twice.
	notices(): Record<string, unknown>[] {
		const each = new Map(this.got.map((post) => [String(post.holds.eventId), post.holds]));
		return [...each.values()];
	}
}

const places = new Map<string, Place>();
// Every other address the code tried to reach.
export const elsewhere: string[] = [];

async function arrives(request: Request): Promise<Response> {
	const place = places.get(request.url);
	if (place === undefined) {
		elsewhere.push(request.url);
		return new Response("nobody is here", { status: 404 });
	}
	const body = await request.text();
	const post: Post = {
		id: request.headers.get("webhook-id") ?? "",
		timestamp: Number(request.headers.get("webhook-timestamp")),
		subscription: request.headers.get("x-mcp-subscription-id"),
		signatures: (request.headers.get("webhook-signature") ?? "").split(" "),
		body,
		holds: JSON.parse(body) as Record<string, unknown>,
		redirect: request.redirect,
	};
	if (post.holds.type !== "verification") {
		place.got.push(post);
		return new Response(null, { status: place.answers, ...(place.answers >= 300 && place.answers < 400 ? { headers: { location: "https://elsewhere.example.com/" } } : {}) });
	}
	place.proofs.push(post);
	if (place.proves === "never") return new Response("no", { status: 500 });
	return Response.json({ challenge: place.proves === "rightly" ? post.holds.challenge : "another word" });
}

// A new place, which answers from now until closePlaces().
export function madeUpPlace(): Place {
	if (places.size === 0) {
		const real = globalThis.fetch;
		vi.stubGlobal("fetch", (input: RequestInfo | URL, init?: RequestInit) => {
			const request = new Request(input, init);
			const { hostname } = new URL(request.url);
			return hostname === "localhost" || hostname === "127.0.0.1" ? real(input, init) : arrives(request);
		});
	}
	const place = new Place();
	places.set(place.url, place);
	return place;
}

export function closePlaces(): void {
	places.clear();
	elsewhere.length = 0;
	vi.unstubAllGlobals();
}

export interface Subscribed {
	resultType?: string;
	id: string;
	refreshBefore: string;
	cursor: null;
	truncated: boolean;
}

// A person's AI app asks to be told of one kind of moment, at a place.
export function subscribe(token: string, name: string, place: Pick<Place, "url" | "secret">, more: Record<string, unknown> = {}, can: Can = EVERYTHING): Promise<Answer<Subscribed>> {
	return modern<Subscribed>(token, "events/subscribe", { name, arguments: {}, delivery: { mode: "webhook", url: place.url, secret: place.secret }, cursor: null, ...more }, can);
}

// A company's own object that keeps who asked to be told (src/long-work/subscribers.ts): the names of everything it
// keeps, and its clean-up, run now instead of at its time. Whether a clean-up was due.
function subscribersOf(company: string): DurableObjectStub {
	const namespace = (exports as unknown as { Subscribers?: DurableObjectNamespace }).Subscribers;
	if (!namespace) throw new Error("The Worker exports no Subscribers yet.");
	return namespace.getByName(`org:${company}:subscribers`);
}
export const keptFor = (company: string): Promise<string[]> => runInDurableObject(subscribersOf(company), async (_object, state) => [...state.storage.kv.list()].map(([key]) => key));
// Everything it keeps, as one text, to look for what must not be there any more.
export const keptText = (company: string): Promise<string> => runInDurableObject(subscribersOf(company), async (_object, state) => JSON.stringify([...state.storage.kv.list()]));
export const cleanUp = (company: string): Promise<boolean> => runDurableObjectAlarm(subscribersOf(company));
// When its next clean-up is due, or null when none is.
export const cleanUpDue = (company: string): Promise<number | null> => runInDurableObject(subscribersOf(company), async (_object, state) => state.storage.getAlarm());

// A company's notices as the outbox holds them, oldest first.
export interface NoticeRow {
	id: string;
	week: string;
	sent: boolean;
	payload: Record<string, unknown>;
}
export async function noticeRows(company: string): Promise<NoticeRow[]> {
	return asOwner(async (client) => {
		const result = await client.query("select id, week, sent_at is not null as sent, payload from outbox where company = $1 and kind = 'notice' order by created_at, id", [company]);
		return result.rows as NoticeRow[];
	});
}

// The Worker's own consumer, given these messages as the Queue gives them, with a queue that only keeps what is
// put on it.
export async function consume(bodies: unknown[], attempts = 1): Promise<{ result: QueueResult; queued: unknown[] }> {
	const { env, sent } = keptQueue();
	const batch = createMessageBatch(
		QUEUE,
		bodies.map((body) => ({ id: crypto.randomUUID(), timestamp: Date.now(), attempts, body })),
	);
	const context = createExecutionContext();
	await (ledgerDesk as unknown as { queue: (batch: MessageBatch, env: Env, context: ExecutionContext) => Promise<void> }).queue(batch, env, context);
	return { result: await getQueueResult(batch, context), queued: sent };
}

// A notice's message, as the week's object puts it on the Queue.
export async function messageOf(company: string, row: Pick<NoticeRow, "id" | "week" | "payload">): Promise<unknown> {
	const { queuedNotice } = await import("../../src/long-work/notices");
	return queuedNotice(company, { id: row.id, week: row.week, payload: row.payload });
}

// One notice, carried by hand from the Queue to everyone who asked for it. How each of those went.
export async function carry(company: string, row: Pick<NoticeRow, "id" | "week" | "payload">, attempts = 1): Promise<{ deliveries: unknown[]; result: QueueResult }> {
	const { queued } = await consume([await messageOf(company, row)]);
	const { result } = await consume(queued, attempts);
	return { deliveries: queued, result };
}
