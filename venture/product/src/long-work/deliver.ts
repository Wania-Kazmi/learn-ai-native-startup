// Takes each notice to the people who asked for it (docs/long-work.md; spec.md, section 16): the Queue's
// consumer for notices, the proof an address gives first, and the signature on every post. My co-founder's
// draft of 2 January 2027.
//
// - One message for each notice becomes one for each wish (./subscribers.ts), so one app's trouble holds up
//   nobody else.
// - Just before a notice goes out, the person's place in the company is read again: an active member, with a
//   role it is for, whose app is still connected. If not, nothing is sent, and the wish is forgotten.
// - A post is signed as Standard Webhooks says, which MCP's Events use (Beta). It goes to one address only: a
//   redirect is never followed.
// - An address that fails is tried five times in about a quarter of an hour. Then the notice is dropped, and the
//   log says so: the week's status shows the same. The dead-letter queue stays for the bank's events.
// - A log line says an address's host, and never more of it, a secret or what a notice holds.
import { exports } from "cloudflare:workers";
import { createHmac, randomBytes } from "node:crypto";
import { inCompany, type RecordsEnv } from "../ledger/records";
import { jsonOf, readAtMost } from "../read-body";
import { NEAR_THE_DATABASE } from "../where";
import { mayBeTold, occurrenceOf, type QueuedDelivery, QueuedNews } from "./notices";
import { sameText } from "./seal";
import { type KeptWish, type Subscribers, subscribersName, type Wish } from "./subscribers";

const SECOND = 1000;
// How long an address has to answer, and how much of its answer to a proof is read.
const ANSWER_WITHIN_MS = 10 * SECOND;
const MOST_ANSWER_BYTES = 4 * 1024;
// How many messages one call to the Queue may carry.
const MOST_AT_ONCE = 100;
// How many messages are dealt with side by side. Cloudflare keeps six connections open at once for one batch,
// and each message needs one: with more, a slow address would use up the time of the ones behind it.
const SIDE_BY_SIDE = 5;

const TRIES = 5;
const PAUSES = [30, 120, 300, 300] as const;
// How many seconds to wait after a try that failed: the first, the second and so on.
export const pauseAfter = (attempt: number): number => PAUSES[Math.min(Math.max(attempt, 1), PAUSES.length) - 1] ?? 300;

// A company's subscribers, each of whose answers comes over the wire.
type SubscribersStub = { [Method in "begin" | "keep" | "wanting" | "wish" | "forget"]: (...given: Parameters<Subscribers[Method]>) => Promise<Awaited<ReturnType<Subscribers[Method]>>> };
export const subscribersOf = (company: string) => exports.Subscribers.getByName(subscribersName(company), NEAR_THE_DATABASE) as unknown as SubscribersStub;

// A person's place in the company now, and whether their app can still renew its connection to it. Undefined
// for someone who isn't an active member.
export interface Standing {
	principal: string;
	role: string;
	joinedAt: number;
	renews: boolean;
}
export async function standingOf(env: RecordsEnv, company: string, { user, app }: Pick<Wish, "user" | "app">): Promise<Standing | undefined> {
	const [row] = await inCompany(env, company, (query) =>
		query(
			`select m.principal, m.role, (extract(epoch from a."createdAt") * 1000)::float8 as joined,
			   exists (select 1 from auth."oauthRefreshToken" t where t."userId" = m.user_id and t."referenceId" = m.company and t."clientId" = $3
			     and t.revoked is null and t."expiresAt" > to_timestamp($4::float8 / 1000)) as renews
			 from members m join auth.member a on a."organizationId" = m.company and a."userId" = m.user_id
			 where m.company = $1 and m.user_id = $2 and m.active`,
			[company, user, app, Date.now()],
		),
	);
	return row === undefined ? undefined : { principal: String(row.principal), role: String(row.role), joinedAt: Number(row.joined), renews: row.renews === true };
}

// Whether a person may still be told what they asked for. Someone who left and came back must ask again. An app
// that could renew its connection must still be able to; for one that couldn't, the wish itself ends with its
// connection (./events.ts).
function mayStillBeTold(wish: KeptWish, standing: Standing | undefined): standing is Standing {
	if (standing === undefined || !mayBeTold(standing.role, wish.name) || wish.askedAt < standing.joinedAt) return false;
	return !wish.renews || standing.renews;
}

// One post to an address a person's AI app gave, signed with each of these secrets.
async function post(url: string, wish: string, id: string, secrets: readonly string[], body: string): Promise<Response> {
	const timestamp = String(Math.floor(Date.now() / SECOND));
	const signatures = secrets.map((secret) => `v1,${createHmac("sha256", Buffer.from(secret.slice("whsec_".length), "base64")).update(`${id}.${timestamp}.${body}`).digest("base64")}`);
	return fetch(url, {
		method: "POST",
		headers: {
			"content-type": "application/json",
			"user-agent": "LedgerDesk/1",
			"webhook-id": id,
			"webhook-timestamp": timestamp,
			"webhook-signature": signatures.join(" "),
			"x-mcp-subscription-id": wish,
		},
		body,
		redirect: "manual",
		signal: AbortSignal.timeout(ANSWER_WITHIN_MS),
	});
}

const timedOut = (error: unknown) => (error as { name?: unknown } | null)?.name === "TimeoutError";
const letGo = (response: Response) => response.body?.cancel().catch(() => undefined);

// Has an address prove that it wants these posts, before anything is kept for it: it must give back a word
// that only it was sent. Undefined when it does, or what went wrong, in the words MCP's Events give.
export async function unproved({ id, url, secret }: Pick<Wish, "id" | "url" | "secret">): Promise<string | undefined> {
	const challenge = randomBytes(32).toString("base64url");
	try {
		const answer = await post(url, id, `msg_verification_${randomBytes(16).toString("hex")}`, [secret], JSON.stringify({ type: "verification", challenge }));
		if (!answer.ok) {
			await letGo(answer);
			if (answer.status >= 500) return "http_5xx";
			return answer.status >= 400 ? "http_4xx" : "challenge_failed";
		}
		const read = await readAtMost(answer, MOST_ANSWER_BYTES, ANSWER_WITHIN_MS);
		if (!read.ok) return read.why === "too-slow" ? "timeout" : "challenge_failed";
		const given = (jsonOf(read.body) as { challenge?: unknown } | null | undefined)?.challenge;
		return typeof given === "string" && sameText(given, challenge) ? undefined : "challenge_failed";
	} catch (error) {
		return timedOut(error) ? "timeout" : "connection_refused";
	}
}

// The Queue's consumer for notices. Each message is dealt with for itself, and none of them fails the batch.
export async function deliverNotices(messages: readonly Message<unknown>[], env: Env): Promise<void> {
	for (let at = 0; at < messages.length; at += SIDE_BY_SIDE) await Promise.all(messages.slice(at, at + SIDE_BY_SIDE).map((message) => dealWith(message, env)));
}

async function dealWith(message: Message<unknown>, env: Env): Promise<void> {
	const parsed = QueuedNews.safeParse(message.body);
	if (!parsed.success) {
		console.error("The events queue held a notice Ledger Desk didn't write, so it was dropped.");
		message.ack();
		return;
	}
	const news = parsed.data;
	let trouble: string | undefined;
	try {
		trouble = news.source === "notice" ? await shareOut(news, env) : await deliver(news, env);
	} catch (error) {
		// The kind of error only: its words could hold an address.
		trouble = `it failed (${error instanceof Error ? error.name : "unknown"})`;
	}
	if (trouble === undefined) {
		message.ack();
		return;
	}
	const last = message.attempts >= TRIES;
	console.error(`The notice ${news.event} wasn't delivered: ${trouble}. Try ${message.attempts} of ${TRIES}${last ? ", so it is dropped" : ""}.`);
	if (last) message.ack();
	else message.retry({ delaySeconds: pauseAfter(message.attempts) });
}

// One message for each wish to be told of this.
async function shareOut(news: Extract<QueuedNews, { source: "notice" }>, env: Env): Promise<undefined> {
	const wishes = await subscribersOf(news.company).wanting(news.notice.name);
	for (let at = 0; at < wishes.length; at += MOST_AT_ONCE) {
		await env.EVENTS.sendBatch(wishes.slice(at, at + MOST_AT_ONCE).map((wish): { body: QueuedDelivery } => ({ body: { ...news, source: "notice-delivery", wish } })));
	}
	return undefined;
}

// Takes a notice to one address. Undefined when there is nothing more to do, or what went wrong.
async function deliver(news: QueuedDelivery, env: Env): Promise<string | undefined> {
	const { company, event, notice } = news;
	const subscribers = subscribersOf(company);
	const wish = await subscribers.wish(news.wish);
	if (wish === undefined) return undefined;
	const standing = await standingOf(env, company, wish);
	if (!mayStillBeTold(wish, standing)) {
		await subscribers.forget(wish.id, wish.askedAt);
		return undefined;
	}
	// A review is news only for the reviewer who was asked.
	if (notice.name === "week.ready_for_review" && notice.person !== standing.principal) return undefined;

	const startedAt = Date.now();
	const { hostname } = new URL(wish.url);
	const secrets = [wish.secret, ...(wish.before !== undefined && wish.before.until > Date.now() ? [wish.before.secret] : [])];
	let status: number;
	try {
		const answer = await post(wish.url, wish.id, event, secrets, occurrenceOf(news));
		await letGo(answer);
		if (answer.ok) {
			// So I can see that it arrived: its ID and the address's host, as for one that didn't.
			console.log(JSON.stringify({ event: "notice", id: event, outcome: "delivered", host: hostname, status: answer.status, ms: Date.now() - startedAt }));
			return undefined;
		}
		status = answer.status;
	} catch (error) {
		return `${hostname} ${timedOut(error) ? "didn't answer in time" : "couldn't be reached"}`;
	}
	// 410: the address is gone for good. 413: this notice will never fit.
	if (status === 410) await subscribers.forget(wish.id, wish.askedAt);
	if (status === 410 || status === 413) {
		console.error(`The notice ${event} wasn't delivered: ${hostname} answered ${status}, so it isn't tried again.`);
		return undefined;
	}
	return `${hostname} answered ${status}`;
}
