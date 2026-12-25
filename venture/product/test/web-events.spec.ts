// The bank's signed feed (spec.md, sections 11.5 and 11.10; book lesson 34.3): a made-up bank posts
// a week's export to its own address. The endpoint checks the signature in constant time, puts the
// event on the Queue with its event ID and answers at once; the consumer accepts each event once.
// My co-founder's draft of 24 December 2026, written before the code (step 19, instruction 3), mine
// to read and keep.
//
// A Queue delivers each message at least once, so the tests deliver the same message more than
// once. They replace the Worker's queue with one that only keeps what is sent to it (keptQueue), so
// nothing reaches the consumer unless a test delivers it.
import { afterEach, describe, expect, it } from "vitest";
import { decisions, seedCompany, setMemberActive } from "./helpers/db";
import { loadFake } from "./helpers/fake";
import {
	deliver,
	eventsSeen,
	FEED,
	type FeedEvent,
	feedKey,
	feedPrincipal,
	feedRequest,
	keptQueue,
	postEvent,
	processRow,
	seedFeed,
	signatureOf,
} from "./helpers/process";
import { until } from "./helpers/wait";
import { WEEK, WEEK_FILE, weekCsv } from "./helpers/week";

const loadHolds = async () => (await import("../src/testing/holds")).testHolds;

afterEach(async () => {
	(await loadFake().catch(() => undefined))?.reset();
	(await loadHolds().catch(() => undefined))?.reset();
});

const REFUSED = "This event's signature isn't valid.";

const eventOf = (changes: Partial<FeedEvent> = {}): FeedEvent => ({
	eventId: `evt-${crypto.randomUUID()}`,
	type: "export.ready",
	week: WEEK,
	fileName: WEEK_FILE,
	csv: weekCsv,
	...changes,
});

async function feedCompany(): Promise<string> {
	const company = await seedCompany();
	await seedFeed(company);
	return company;
}

// The bank's post, signed with the feed's own key, and what the endpoint queued for it.
async function postSigned(company: string, event: FeedEvent | Record<string, unknown>): Promise<{ response: Response; queued: unknown[] }> {
	const body = JSON.stringify(event);
	const kept = keptQueue();
	const response = await postEvent(feedRequest(company, FEED, body, await signatureOf(body, await feedKey(company))), kept.env);
	return { response, queued: kept.sent };
}

describe("the endpoint (spec.md, section 11.5)", () => {
	it("a signed event is queued once, with its event ID and the company of its key, and answered at once", async () => {
		const company = await feedCompany();
		const event = eventOf();
		const { response, queued } = await postSigned(company, event);
		expect(response.status).toBe(202);
		expect(await response.json()).toEqual({ eventId: event.eventId });
		expect(queued).toEqual([expect.objectContaining({ source: "bank-feed", company, feed: FEED, eventId: event.eventId, week: WEEK })]);
		// The endpoint did no slow work: nothing was seen or imported yet.
		expect(await eventsSeen(company)).toEqual([]);
		expect((await loadFake()).writes(company, "import_week")).toBe(0);
	});

	it("an event with a bad signature is refused, however it is bad, and nothing is queued", async () => {
		const company = await feedCompany();
		const other = await feedCompany();
		const event = eventOf();
		const body = JSON.stringify(event);
		const key = await feedKey(company);
		const good = await signatureOf(body, key);
		const tries: { what: string; request: Request }[] = [
			{ what: "no signature", request: feedRequest(company, FEED, body) },
			{ what: "a signature in another form", request: feedRequest(company, FEED, body, good.replace("sha256=", "")) },
			{ what: "a signature that isn't hex", request: feedRequest(company, FEED, body, `sha256=${"z".repeat(64)}`) },
			{ what: "a signature one character short", request: feedRequest(company, FEED, body, good.slice(0, -1)) },
			{ what: "a key made with another secret", request: feedRequest(company, FEED, body, await signatureOf(body, await feedKey(company, FEED, "another-secret"))) },
			{ what: "a body changed after signing", request: feedRequest(company, FEED, body.replace(event.eventId, "evt-changed"), good) },
			{ what: "another company's address", request: feedRequest(other, FEED, body, good) },
			{ what: "another feed's address", request: feedRequest(company, "bank-2", body, good) },
		];
		for (const { what, request } of tries) {
			const kept = keptQueue();
			const response = await postEvent(request, kept.env);
			expect(response.status, what).toBe(401);
			// The same words, whatever was wrong, so a forger learns nothing from them.
			expect(await response.text(), what).toBe(REFUSED);
			expect(kept.sent, what).toEqual([]);
		}
		expect(await eventsSeen(company)).toEqual([]);
		expect(await eventsSeen(other)).toEqual([]);
		expect((await loadFake()).writes(company, "import_week")).toBe(0);
	});

	it("a signed body that isn't an event is refused, and nothing is queued", async () => {
		const company = await feedCompany();
		for (const body of [{ ...eventOf(), company: "co-somebody-else" }, { ...eventOf(), type: "export.deleted" }, { eventId: "evt-1" }]) {
			const { response, queued } = await postSigned(company, body);
			expect(response.status, JSON.stringify(Object.keys(body))).toBe(400);
			expect(queued).toEqual([]);
		}
	});
});

describe("the consumer (spec.md, section 11.5; book lesson 34.3)", () => {
	it("the same web event delivered twice is accepted once", async () => {
		const company = await feedCompany();
		const { queued } = await postSigned(company, eventOf());
		const [message] = queued;

		const first = await deliver([message]);
		const second = await deliver([message], 2);
		// Both deliveries are acknowledged, so the Queue stops sending it.
		for (const result of [first, second]) {
			expect(result.retryMessages).toEqual([]);
			expect(result.explicitAcks).toHaveLength(1);
		}
		// The same message twice in one batch, as a Queue may also send it.
		const third = await deliver([message, message], 3);
		expect(third.retryMessages).toEqual([]);

		expect((await loadFake()).writes(company, "import_week")).toBe(1);
		// One record of the bank's event (the week's own outbox events are recorded beside it).
		expect((await eventsSeen(company)).filter((event) => event.source === "bank-feed")).toEqual([
			expect.objectContaining({ event_id: (message as { eventId: string }).eventId, state: "done" }),
		]);
		expect(await processRow(company)).toMatchObject({ export_in: true, run: 0, state: "waiting" });
	});

	// Added during instruction 4, with the code, for the rest of the cases my spec's section 11.11 lists.
	it("a crash after the import and before the event is marked done imports once", async () => {
		const company = await feedCompany();
		const { queued } = await postSigned(company, eventOf());
		const [message] = queued;
		const holds = await loadHolds();
		const hold = holds.arm("event:imported");
		// The consumer imports the export, then stops before it marks the event done, as a crash would
		// stop it: its message is never acknowledged.
		void deliver([message]).catch(() => undefined);
		await until(() => hold.reached(), "the import");
		holds.reset();
		// So the Queue delivers it again.
		const again = await deliver([message], 2);
		expect(again.retryMessages).toEqual([]);
		expect(again.explicitAcks).toHaveLength(1);
		expect((await loadFake()).writes(company, "import_week")).toBe(1);
		expect((await eventsSeen(company)).filter((event) => event.source === "bank-feed")).toEqual([
			expect.objectContaining({ event_id: (message as { eventId: string }).eventId, state: "done" }),
		]);
	});

	it("an inactive feed's event is refused, recorded, and not tried again", async () => {
		const company = await feedCompany();
		await setMemberActive(company, feedPrincipal(FEED), false);
		const { response, queued } = await postSigned(company, eventOf());
		// The endpoint takes it: whether the feed is still an active member is the door's to check.
		expect(response.status).toBe(202);
		const result = await deliver(queued);
		expect(result.retryMessages).toEqual([]);
		expect(result.explicitAcks).toHaveLength(1);
		expect((await loadFake()).writes(company, "import_week")).toBe(0);
		expect((await eventsSeen(company)).filter((event) => event.source === "bank-feed")).toEqual([expect.objectContaining({ state: "refused" })]);
		expect(await processRow(company)).toBeUndefined();
		expect((await decisions(company)).filter((decision) => decision.operation === "import_week")).toEqual([
			expect.objectContaining({ principal: feedPrincipal(FEED), outcome: "DENY" }),
		]);
	});
});

describe("the walls between companies (spec.md, section 11.10)", () => {
	it("one company's key can't send an event for another company's week", async () => {
		const first = await feedCompany();
		const second = await feedCompany();
		const body = JSON.stringify(eventOf());
		const kept = keptQueue();
		// The first company's key, on the second company's address.
		const response = await postEvent(feedRequest(second, FEED, body, await signatureOf(body, await feedKey(first))), kept.env);
		expect(response.status).toBe(401);
		expect(kept.sent).toEqual([]);
		expect(await processRow(second)).toBeUndefined();
	});

	it("an event changes only the week of the company its key belongs to", async () => {
		const first = await feedCompany();
		const second = await feedCompany();
		const { queued } = await postSigned(first, eventOf());
		await deliver(queued);
		expect((await loadFake()).writes(first, "import_week")).toBe(1);
		expect((await loadFake()).writes(second, "import_week")).toBe(0);
		expect(await processRow(first)).toMatchObject({ export_in: true });
		expect(await processRow(second)).toBeUndefined();
		expect(await eventsSeen(second)).toEqual([]);
		// The feed acted as itself, never as the builder.
		expect((await decisions(first)).filter((decision) => decision.operation === "import_week")).toEqual([
			expect.objectContaining({ principal: `feed:${FEED}`, outcome: "ALLOW" }),
		]);
	});
});
