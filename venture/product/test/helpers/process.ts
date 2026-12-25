// The tests' way to a week's process (spec.md, section 11): the week's Workflow, its record in Neon,
// the outbox, the events seen, the coordinator, and the bank's signed feed. My co-founder's draft of
// 24 December 2026, written before the code (step 19, instruction 3), mine to read and keep.
//
// Like the other helpers, it uses recorded model answers only and made-up companies, so the tests
// need no key and no network.
import { createExecutionContext, createMessageBatch, getQueueResult, type QueueResult } from "cloudflare:test";
import { env, exports } from "cloudflare:workers";
import { until } from "./wait";
import { asOwner, PRINCIPALS } from "./db";
import { WEEK } from "./week";
import { type WeekWorker, weekWorker } from "./worker";
import ledgerDesk from "../../src/index";

// The release the week's process runs: the model is offered neither request_approval nor
// send_back_week (spec.md, section 11.4).
export const PROCESS_RELEASE = "week-worker.v2";

// The process's ID (spec.md, section 11.1): company_<company>_check_<week>_r<run>, with no colons,
// because a Workflow ID allows only letters, digits, "-" and "_".
export const processIdOf = (company: string, week: string = WEEK, run = 1) => `company_${company}_check_${week}_r${run}`;

// What a week's process may end as (spec.md, section 11.1).
export type ProcessState =
	| "waiting"
	| "starting"
	| "started"
	| "sent-back"
	| "rejected"
	| "review-expired"
	| "blocked"
	| "changed"
	| "stopped"
	| "over-budget"
	| "outcome-unknown"
	| "failed";

export type Start =
	| { status: "started"; process: string }
	| { status: "waiting"; reason: string }
	| { status: "already"; process: string; state: ProcessState };

// The week's object, with what step 19 adds to it.
export interface WeekProcess extends WeekWorker {
	// The builder's "I've sent everything", on their signed link (from step 20; until then, whoever
	// calls the object names the builder, and the door's members say whether they are one).
	sentEverything(principal: string, operationId: string): Promise<{ status: "recorded"; start: Start } | { status: "refused"; reason: string }>;
	// The hourly check's work for this week (spec.md, section 11.7).
	hourly(now: number): Promise<{ sent: number; start: Start; report: string[] }>;
	// What the conversation was told about its process, oldest first (spec.md, section 11.1).
	told(): Promise<{ process: string; state: ProcessState; words: string }[]>;
	// A message someone sent about the week, kept in its case file as reported data (spec.md,
	// section 11.9). Added with the case file's tests, during step 19's instruction 4.
	message(principal: string, text: string, operationId: string): Promise<{ status: "recorded"; record: string } | { status: "refused"; reason: string }>;
	// The builder's answer to one of the week's open questions (spec.md, section 12.1). Added with the
	// answers' tests, in step 19.
	answer(
		principal: string,
		input: { question: string; words?: string; notSure?: true },
		operationId: string,
	): Promise<{ status: "recorded"; question: string; open: number; wakes: boolean } | { status: "refused" | "failed"; reason: string }>;
	// Our reviewer's review of one field (spec.md, section 12.2). Added with the reviews' tests.
	review(
		principal: string,
		input: { line: string; field: "what_for" | "site" | "category"; action: "accept" | "correct"; value?: string; basis?: { kind: "bank_words" | "paper" | "message"; ref: string; quote: string } },
		operationId: string,
	): Promise<{ status: "recorded"; record: string; supersedes: string | null; applied: false } | { status: "refused" | "failed"; reason: string }>;
}

export function weekProcess(company: string, week: string = WEEK): WeekProcess {
	return weekWorker(company, week) as WeekProcess;
}

// The test-only binding to the week's Workflow, for the test plugin's introspection: Workflows on
// ctx.exports can't be introspected without one (vitest.config.mts).
export function weekChecks(): Workflow {
	const binding = (env as unknown as { WEEK_CHECK?: Workflow }).WEEK_CHECK;
	if (!binding) throw new Error("The tests have no WEEK_CHECK binding yet: the week's Workflow isn't built.");
	return binding;
}

// The week's process record in Neon (spec.md, section 11.2).
export interface ProcessRow {
	run: number;
	id: string | null;
	state: ProcessState;
	export_in: boolean;
	sent_everything: boolean;
}

export async function processRow(company: string, week: string = WEEK): Promise<ProcessRow | undefined> {
	return asOwner(async (client) => {
		const result = await client.query(
			`select run, id, state, export_in_at is not null as export_in, sent_everything_at is not null as sent_everything
			 from processes where company = $1 and week = $2`,
			[company, week],
		);
		return result.rows[0] as ProcessRow | undefined;
	});
}

export async function untilProcess(company: string, states: ProcessState[], week: string = WEEK): Promise<ProcessRow> {
	let row: ProcessRow | undefined;
	await until(
		async () => {
			row = await processRow(company, week);
			return row !== undefined && states.includes(row.state);
		},
		`the process of ${company} in state ${states.join(" or ")}`,
		20_000,
	);
	return row as ProcessRow;
}

export async function outboxRows(company: string): Promise<{ id: string; kind: string; week: string; sent: boolean }[]> {
	return asOwner(async (client) => {
		const result = await client.query("select id, kind, week, sent_at is not null as sent from outbox where company = $1 order by created_at, id", [
			company,
		]);
		return result.rows as { id: string; kind: string; week: string; sent: boolean }[];
	});
}

export async function eventsSeen(company: string): Promise<{ source: string; event_id: string; state: string }[]> {
	return asOwner(async (client) => {
		const result = await client.query("select source, event_id, state from events_seen where company = $1 order by seen_at, event_id", [company]);
		return result.rows as { source: string; event_id: string; state: string }[];
	});
}

// The coordinator of the week's worker (spec.md, section 11.8): one object per worker.
export interface Coordinator {
	stop(by: string, reason: string): Promise<{ stopped: boolean; refused?: string }>;
	resume(by: string): Promise<{ stopped: boolean; refused?: string }>;
	stopped(): Promise<{ stopped: boolean; by?: string; reason?: string }>;
	reserve(holder: string, estimateUsd: number, now: number): Promise<{ ok: true; day: string } | { ok: false; reason: string; day: string }>;
	settle(holder: string, day: string, costUsd: number): Promise<void>;
	spent(day: string): Promise<{ reservedUsd: number; spentUsd: number; capUsd: number }>;
	lock(company: string, week: string, holder: string, ttlMs: number, now: number): Promise<{ ok: true } | { ok: false; heldBy: string; until: number }>;
	unlock(company: string, week: string, holder: string): Promise<void>;
	tracked(): Promise<{ company: string; week: string }[]>;
	flips(): Promise<{ stopped: boolean; by?: string; reason?: string; at?: number }[]>;
}

export const COORDINATOR_NAME = "worker:agent:week-worker";

export function coordinator(): Coordinator {
	const namespace = (exports as unknown as { Coordinator?: DurableObjectNamespace }).Coordinator;
	if (!namespace) throw new Error("The Worker exports no Coordinator yet.");
	return namespace.getByName(COORDINATOR_NAME) as unknown as Coordinator;
}

// The bank's signed feed (spec.md, section 11.5). The feed is its own member of the company, with
// the role "feed", allowed only to import the week's export.
export const FEED = "bank-1";
export const feedPrincipal = (feed: string = FEED) => `feed:${feed}`;

export async function seedFeed(company: string, feed: string = FEED, active = true): Promise<void> {
	await asOwner((client) =>
		client.query(
			"insert into members (company, principal, role, active) values ($1, $2, 'feed', $3) on conflict (company, principal) do update set role = 'feed', active = excluded.active",
			[company, feedPrincipal(feed), active],
		),
	);
}

const FEED_SECRET = (env as unknown as { FEED_SECRET: string }).FEED_SECRET;
const bytes = (text: string) => new TextEncoder().encode(text);
const hex = (buffer: ArrayBuffer) => [...new Uint8Array(buffer)].map((byte) => byte.toString(16).padStart(2, "0")).join("");

async function hmac(key: ArrayBuffer | Uint8Array, data: string): Promise<ArrayBuffer> {
	const imported = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
	return crypto.subtle.sign("HMAC", imported, bytes(data));
}

// A feed's key: the HMAC-SHA256 of "bank-feed:<company>:<feed>" under the Worker's FEED_SECRET. A
// test may sign with another secret, as a forger would.
export async function feedKey(company: string, feed: string = FEED, secret: string = FEED_SECRET): Promise<ArrayBuffer> {
	return hmac(bytes(secret), `bank-feed:${company}:${feed}`);
}

export async function signatureOf(body: string, key: ArrayBuffer): Promise<string> {
	return `sha256=${hex(await hmac(key, body))}`;
}

export interface FeedEvent {
	eventId: string;
	type: "export.ready";
	week: string;
	fileName: string;
	csv: string;
}

const IncomingRequest = Request<unknown, IncomingRequestCfProperties>;

// What the bank posts: the body as sent, and the signature header, if any.
export function feedRequest(company: string, feed: string, body: string, signature?: string): Request {
	const headers: Record<string, string> = { "content-type": "application/json" };
	if (signature !== undefined) headers["x-ledger-signature"] = signature;
	return new IncomingRequest(`http://localhost/events/bank-feed/${company}/${feed}`, { method: "POST", headers, body });
}

// The Worker's queue, replaced by one that only keeps what is sent to it, so a test sees what the
// endpoint queued and decides when, and how often, the consumer gets it.
export function keptQueue(): { env: Env; sent: unknown[] } {
	const sent: unknown[] = [];
	const queue = {
		send: async (body: unknown) => {
			sent.push(structuredClone(body));
		},
		sendBatch: async (messages: Iterable<{ body: unknown }>) => {
			for (const message of messages) sent.push(structuredClone(message.body));
		},
	};
	return { env: { ...(env as unknown as Env), EVENTS: queue } as unknown as Env, sent };
}

export async function postEvent(request: Request, withEnv: Env): Promise<Response> {
	return ledgerDesk.fetch(request as Request<unknown, IncomingRequestCfProperties>, withEnv);
}

export const QUEUE = "ledger-desk-events-staging";

// One delivery of a batch to the Worker's consumer, as the Queue would make it: each message with
// its own delivery ID, and how many times it was tried.
export async function deliver(bodies: unknown[], attempts = 1): Promise<QueueResult> {
	const batch = createMessageBatch(
		QUEUE,
		bodies.map((body) => ({ id: crypto.randomUUID(), timestamp: Date.now(), attempts, body })),
	);
	const context = createExecutionContext();
	await (ledgerDesk as unknown as { queue: (batch: MessageBatch, env: Env, context: ExecutionContext) => Promise<void> }).queue(
		batch,
		env as unknown as Env,
		context,
	);
	return getQueueResult(batch, context);
}

export const BUILDER = PRINCIPALS.builder;
