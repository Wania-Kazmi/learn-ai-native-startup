// What Ledger Desk tells people by itself (docs/long-work.md, under the same title; spec.md, section
// 16): the four moments I chose on 1 January, each told only to people of the same company who asked for it, with
// nothing of the week's records in it. My co-founder's draft of 2 January 2027, written before the code (step 23,
// instruction 3), mine to read and keep. Made-up companies and people; no request leaves this computer.
import { introspectWorkflowInstance } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { afterEach, describe, expect, it, vi } from "vitest";
import ledgerDesk from "../../src/index";
import { askForTokens, connect, connectApp, madeUpApp, MCP_URL } from "../helpers/connect";
import { asOwner, PRINCIPALS, seedCompany, setMemberActive, setRelease } from "../helpers/db";
import { STATE_WORDS } from "../../src/process/ids";
import { loadFake } from "../helpers/fake";
import { callModern, modern, NOTHING, startWithYes } from "../helpers/modern";
import { carry, cleanUp, cleanUpDue, closePlaces, consume, elsewhere, keptFor, keptText, madeUpPlace, madeUpSecret, messageOf, noticeRows, type Place, subscribe } from "../helpers/notices";
import { coordinator, FEED, PROCESS_RELEASE, processIdOf, processRow, seedFeed, weekChecks, weekProcess } from "../helpers/process";
import { by, invited, memberSignedIn, ORIGIN } from "../helpers/sign-in";
import { until } from "../helpers/wait";
import { LINES, WEEK, WEEK_FILE, weekCsv } from "../helpers/week";
import { DAY, LONG, review, script, tokenOf, waitingApproval } from "../helpers/worker";
import { changeRole, CHECKED_TWICE, connected, invitedAgain, QUESTIONS, readyCompany } from "./ready";

const loadHolds = async () => (await import("../../src/testing/holds")).testHolds;
const MINUTE = 60 * 1000;
const OUTAGE = new Error("The database can't be reached (a test's error).");

// Notices as the week's process leaves them in the outbox, made up here so a test needs no check.
const made = (company: string, name: string, more: Record<string, unknown> = {}, run = 1) => ({
	id: `notice:${processIdOf(company, WEEK, run)}:${name}`,
	week: WEEK,
	payload: { name, at: Date.now(), ...more },
});
const answersNeeded = (company: string, run = 1) => made(company, "week.answers_needed", { questions: 6, until: Date.now() + 2 * DAY }, run);
const readyForReview = (company: string, run = 1) => made(company, "week.ready_for_review", { until: Date.now() + DAY, person: PRINCIPALS.reviewer }, run);

const at = (place: Place) => place.notices().map(({ name, data }) => ({ name, data }));

// An app that may renew its connection by itself: Claude asks to, and a known AI app may whether it asks or not
// (src/auth.ts). One from connected() may not.
const CALLBACK = "https://ai-app.example.test/callback";
const RENEWS = "ledger-desk offline_access";

const stopTelling = (token: string, name: string, place: Place) => modern(token, "events/unsubscribe", { name, arguments: {}, delivery: { mode: "webhook", url: place.url } });

afterEach(async () => {
	vi.useRealTimers();
	closePlaces();
	(await loadHolds()).reset();
	(await loadFake()).reset();
});

describe("who may ask to be told", () => {
	it("lists for each role only what it may be told, and nothing for a viewer or for me", async () => {
		const company = await seedCompany();
		for (const [role, names] of [
			["builder", ["week.answers_needed", "week.sent_back", "week.stopped"]],
			["reviewer", ["week.ready_for_review", "week.stopped"]],
			["viewer", []],
			["founder", []],
		] as const) {
			const { token } = await connected(company, role);
			const listed = await modern<{ resultType: string; events: { name: string; description: string; delivery: string[]; inputSchema: object; payloadSchema: { properties: object } }[] }>(token, "events/list");
			expect(listed.result?.events.map(({ name }) => name).sort(), role).toEqual([...names]);
			for (const event of listed.result?.events ?? []) {
				// Only to an address the app gives: nobody asks again and again for news.
				expect(event.delivery, event.name).toEqual(["webhook"]);
				expect(event.description.length, event.name).toBeGreaterThan(20);
				expect(event.inputSchema, event.name).toMatchObject({ type: "object", additionalProperties: false });
				for (const key of Object.keys(event.payloadSchema.properties)) expect(["week", "summary", "questions", "until", "next"], event.name).toContain(key);
			}
			// What a role may not be told, it can't ask for either.
			const place = madeUpPlace();
			for (const name of ["week.answers_needed", "week.ready_for_review", "week.sent_back", "week.stopped"]) {
				const asked = await subscribe(token, name, place);
				if ((names as readonly string[]).includes(name)) expect(asked.result?.id, `${role}: ${name}`).toEqual(expect.any(String));
				else expect(asked.error, `${role}: ${name}`).toMatchObject({ code: -32024 });
			}
			expect(place.proofs).toHaveLength(names.length);
		}
	}, LONG);

	it("has the app's address prove itself first, and keeps nothing for one that doesn't", async () => {
		const company = await seedCompany();
		const { token } = await connected(company);
		const place = madeUpPlace();
		const given = await subscribe(token, "week.answers_needed", place);
		expect(given.result).toEqual(expect.objectContaining({ resultType: "complete", id: expect.any(String), refreshBefore: expect.stringMatching(/^\d{4}-\d\d-\d\dT[\d:.]+Z$/), cursor: null, truncated: false }));
		const [proof] = place.proofs;
		if (proof === undefined) throw new Error("The address was never asked to prove itself.");
		expect(proof.holds).toEqual({ type: "verification", challenge: expect.stringMatching(/^.{20,}$/) });
		expect(proof.subscription).toBe(given.result?.id);
		expect(proof.id).toMatch(/^msg_/);
		expect(await place.signed(proof)).toBe(true);

		for (const proves of ["wrongly", "never"] as const) {
			const other = madeUpPlace();
			other.proves = proves;
			const refused = await subscribe(token, "week.sent_back", other);
			expect(refused.error, proves).toMatchObject({ code: -32027, data: { reason: expect.any(String) } });
			await carry(company, made(company, "week.sent_back"));
			expect(other.got, proves).toEqual([]);
		}
	}, LONG);

	it("refuses an address that isn't a public https one, a secret that is no secret, and a question it doesn't know, without a request to anyone", async () => {
		const company = await seedCompany();
		const { token } = await connected(company);
		const place = madeUpPlace();
		for (const url of [
			place.url.replace("https:", "http:"),
			"https://localhost/hook",
			"https://localhost./hook",
			"https://127.0.0.1/hook",
			"https://2130706433/hook",
			"https://0x7f.1/hook",
			"https://10.0.0.5/hook",
			"https://[::1]/hook",
			"https://[::ffff:10.0.0.5]/hook",
			"https://hooks/hook",
			"https://books.internal/hook",
			"https://printer.local/hook",
			"https://someone:secret@hooks.example.com/hook",
			"https://hooks.example.com:8443/hook",
			`${ORIGIN}/events/bank-feed/${company}/bank-1`,
			"ftp://hooks.example.com/hook",
			"hooks.example.com/hook",
			`https://hooks.example.com/${"x".repeat(2100)}`,
		]) {
			expect((await subscribe(token, "week.sent_back", { url, secret: place.secret })).error, url.slice(0, 80)).toMatchObject({ code: -32602 });
		}
		for (const secret of ["", "a plain secret", "whsec_", `whsec_${btoa("sixteen bytes ok")}`, `whsec_${btoa("x".repeat(65))}`, "whsec_!!!!"]) {
			expect((await subscribe(token, "week.sent_back", { url: place.url, secret })).error, secret).toMatchObject({ code: -32602 });
		}
		expect((await subscribe(token, "week.nothing", place)).error).toMatchObject({ code: -32023 });
		// No tool, and no event, takes a company, a person or a week here.
		for (const given of [{ company }, { week: WEEK }]) expect((await subscribe(token, "week.sent_back", place, { arguments: given })).error).toMatchObject({ code: -32602 });
		expect((await modern(token, "events/subscribe", { name: "week.sent_back", arguments: {}, delivery: { mode: "poll" }, cursor: null })).error).toBeDefined();
		expect((await modern(token, "events/poll", { name: "week.sent_back", arguments: {}, cursor: null })).error).toMatchObject({ code: -32601 });
		expect(place.proofs).toEqual([]);
		expect(elsewhere).toEqual([]);
	}, LONG);

	it("asks at most ten addresses a minute to prove themselves for one person, and says to wait", async () => {
		const company = await seedCompany();
		const { token } = await connected(company);
		for (let n = 1; n <= 10; n++) expect((await subscribe(token, "week.sent_back", madeUpPlace())).error, String(n)).toBeUndefined();
		const one = madeUpPlace();
		expect((await subscribe(token, "week.sent_back", one)).error).toMatchObject({ code: -32025, message: expect.stringMatching(/Try again in a minute/), data: { max: 10 } });
		expect(one.proofs).toEqual([]);
		vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 61 * 1000 });
		expect((await subscribe(token, "week.sent_back", one)).error).toBeUndefined();
	}, LONG);

	it("keeps at most twenty wishes for one person, and says that one must end first", async () => {
		const company = await seedCompany();
		const { person, token } = await connected(company);
		const colleague = await connect(await invited(person, "builder"));
		const places = Array.from({ length: 20 }, () => madeUpPlace());
		const began = Date.now();
		vi.useFakeTimers({ toFake: ["Date"], now: began });
		for (const [n, place] of places.entries()) {
			// Ten addresses a minute.
			vi.setSystemTime(began + Math.floor(n / 10) * 61 * 1000);
			expect((await subscribe(token, "week.sent_back", place)).error, String(n)).toBeUndefined();
		}
		vi.setSystemTime(began + 2 * 61 * 1000);
		const one = madeUpPlace();
		const refused = await subscribe(token, "week.sent_back", one);
		// Waiting wouldn't help here, so it doesn't say so.
		expect(refused.error).toMatchObject({ code: -32025, message: expect.stringMatching(/End one first/), data: { limit: "subscriptions", max: 20 } });
		expect(refused.error?.message).not.toMatch(/minute/);
		expect(one.proofs).toEqual([]);
		// One they have can still be renewed, a colleague has room of their own, and ending one makes room.
		const [first = one] = places;
		expect((await subscribe(token, "week.sent_back", first)).error).toBeUndefined();
		expect((await subscribe(colleague, "week.sent_back", madeUpPlace())).error).toBeUndefined();
		expect((await stopTelling(token, "week.sent_back", first)).error).toBeUndefined();
		expect((await subscribe(token, "week.sent_back", one)).error).toBeUndefined();
	}, LONG);
});

describe("what arrives", () => {
	it(
		"tells the right person at each moment of a real week, once, signed, with nothing of its records",
		async () => {
			const company = await readyCompany();
			const builder = await connected(company);
			const reviewer = await connected(company, "reviewer");
			const other = await connected(await readyCompany());
			const [forBuilder, forReviewer, forOther] = [madeUpPlace(), madeUpPlace(), madeUpPlace()];
			for (const name of ["week.answers_needed", "week.sent_back", "week.stopped"]) {
				expect((await subscribe(builder.token, name, forBuilder)).error, name).toBeUndefined();
				expect((await subscribe(other.token, name, forOther)).error, name).toBeUndefined();
			}
			for (const name of ["week.ready_for_review", "week.stopped"]) expect((await subscribe(reviewer.token, name, forReviewer)).error, name).toBeUndefined();

			script(CHECKED_TWICE);
			await using check = await introspectWorkflowInstance(weekChecks(), processIdOf(company));
			await check.modify(async (m) => {
				await m.forceEventTimeout({ name: "wait for the builder's answers" });
			});
			await weekProcess(company).sentEverything(PRINCIPALS.builder, "op-sent");
			const approval = await waitingApproval(weekProcess(company));
			expect((await review(tokenOf(approval.link), "approve")).status).toBe(200);
			await check.waitForStatus("complete");
			expect(await check.getOutput()).toMatchObject({ state: "sent-back" });

			const rows = await noticeRows(company);
			expect(rows.map(({ payload }) => payload.name)).toEqual(["week.answers_needed", "week.ready_for_review", "week.sent_back"]);
			for (const row of rows) await carry(company, row);

			// Each one word for word, with the time the week's own record gives: two days from when its wait began.
			const waitBegan = await asOwner(async (client) => Number((await client.query("select (extract(epoch from answers_awaited_at) * 1000)::float8 as at from processes where company = $1 and week = $2", [company, WEEK])).rows[0]?.at));
			expect(at(forBuilder)).toEqual([
				{
					name: "week.answers_needed",
					data: {
						week: WEEK,
						summary: `${QUESTIONS} questions about week ${WEEK} wait for your answers.`,
						questions: QUESTIONS,
						until: new Date(Math.round(waitBegan) + 2 * DAY).toISOString(),
						next: "They need the builder's own answers, in an AI app with Ledger Desk or on Ledger Desk's page. After that time the check goes on with what it has.",
					},
				},
				{ name: "week.sent_back", data: { week: WEEK, summary: `Week ${WEEK} was checked, approved and sent back. Its spreadsheet is ready.`, next: "The spreadsheet can be downloaded on Ledger Desk's page." } },
			]);
			expect(at(forReviewer)).toEqual([
				{
					name: "week.ready_for_review",
					data: { week: WEEK, summary: `Week ${WEEK} is checked and waits for your decision.`, until: new Date(approval.expiresAt).toISOString(), next: "It is approved or rejected on Ledger Desk's review page, signed in. No AI app can do that." },
				},
			]);
			expect(forOther.got).toEqual([]);

			for (const place of [forBuilder, forReviewer]) {
				for (const post of place.got) {
					expect(await place.signed(post)).toBe(true);
					expect(Math.abs(post.timestamp * 1000 - Date.now())).toBeLessThan(5 * MINUTE);
					// Each says which notice it is, so an app that gets one twice can tell.
					expect(post.holds).toMatchObject({ eventId: post.id, timestamp: expect.stringMatching(/Z$/), cursor: null });
					expect(Object.keys(post.holds).sort()).toEqual(["cursor", "data", "eventId", "name", "timestamp"]);
					// No payment, amount, payee, bank word, question, file, person or company.
					for (const line of LINES) for (const kept of [line.words, line.amount]) expect(post.body).not.toContain(kept);
					for (const kept of [company, WEEK_FILE, tokenOf(approval.link), ...Object.values(PRINCIPALS), "@example.test"]) expect(post.body).not.toContain(kept);
				}
			}
		},
		LONG,
	);

	it(
		"goes by itself from the week's check to the person's app",
		async () => {
			const company = await readyCompany();
			const { token } = await connected(company);
			const place = madeUpPlace();
			expect((await subscribe(token, "week.answers_needed", place)).error).toBeUndefined();
			script([{ call: "check_week" }, { say: "Checked. The questions wait for the builder." }]);
			await using _check = await introspectWorkflowInstance(weekChecks(), processIdOf(company));
			const job = String((await startWithYes(token)).structuredContent?.job);
			await until(() => place.got.length > 0, "the notice at the person's app", 40_000);
			// The notice and the job give the builder the same time to answer by.
			const { answerBy } = (await callModern(token, "get_job_status", { job })).structuredContent as { answerBy?: string };
			expect(answerBy).toMatch(/^\d{4}-\d\d-\d\dT/);
			expect(at(place)).toEqual([{ name: "week.answers_needed", data: expect.objectContaining({ week: WEEK, questions: QUESTIONS, until: answerBy }) }]);
			expect(await noticeRows(company)).toEqual([expect.objectContaining({ sent: true })]);
		},
		60_000,
	);

	it("says how a check ended in the words the week's status uses, and never that nothing went back when nobody knows", async () => {
		const company = await seedCompany();
		const builder = await connected(company);
		const reviewer = await connected(company, "reviewer");
		const [one, two] = [madeUpPlace(), madeUpPlace()];
		await subscribe(builder.token, "week.stopped", one);
		await subscribe(reviewer.token, "week.stopped", two);
		const states = ["rejected", "review-expired", "blocked", "changed", "stopped", "over-budget", "outcome-unknown", "failed"];
		for (const [index, state] of states.entries()) await carry(company, made(company, "week.stopped", { state }, index + 1));
		expect(at(one)).toEqual(
			states.map((state) => ({ name: "week.stopped", data: { week: WEEK, summary: `Week ${WEEK}: ${STATE_WORDS[state as keyof typeof STATE_WORDS]}`, next: expect.stringMatching(/^A person at Ledger Desk must look/) } })),
		);
		expect(at(two)).toEqual(at(one));
		// Nor in what an app is told of this kind of news before any arrives.
		const listed = await modern<{ events: { name: string; description: string }[] }>(builder.token, "events/list");
		const described = listed.result?.events.find(({ name }) => name === "week.stopped")?.description ?? "";
		const unknown = JSON.stringify(at(one)[states.indexOf("outcome-unknown")]);
		for (const words of [described, unknown]) {
			expect(words).toMatch(/isn't known/);
			expect(words).not.toMatch(/nothing went back/i);
		}
	}, LONG);

	it("tells of a review only the reviewer who was asked", async () => {
		const company = await seedCompany();
		const asked = await connected(company, "reviewer");
		const founder = await connected(company, "founder");
		const another = await connect(await invited(founder.person, "reviewer"));
		const [theirs, nobodys] = [madeUpPlace(), madeUpPlace()];
		expect((await subscribe(asked.token, "week.ready_for_review", theirs)).error).toBeUndefined();
		expect((await subscribe(another, "week.ready_for_review", nobodys)).error).toBeUndefined();
		await carry(company, readyForReview(company));
		expect(theirs.got).toHaveLength(1);
		expect(nobodys.got).toEqual([]);
	}, LONG);
});

describe("when a person may no longer be told", () => {
	it("tells nobody who was removed or given another role, and forgets that they asked", async () => {
		for (const [what, change, back] of [
			["removed", (company: string) => setMemberActive(company, PRINCIPALS.builder, false), (company: string) => setMemberActive(company, PRINCIPALS.builder, true)],
			["made a viewer", (company: string) => changeRole(company, PRINCIPALS.builder, "viewer"), (company: string) => changeRole(company, PRINCIPALS.builder, "builder")],
		] as const) {
			const company = await seedCompany();
			const { token } = await connected(company);
			const place = madeUpPlace();
			await subscribe(token, "week.answers_needed", place);
			await carry(company, answersNeeded(company, 1));
			expect(place.got, what).toHaveLength(1);
			await change(company);
			const gone = await carry(company, answersNeeded(company, 2));
			expect(place.got, what).toHaveLength(1);
			expect(gone.result.retryMessages, what).toEqual([]);
			// A place in the company given back later doesn't bring the old wish back.
			await back(company);
			await carry(company, answersNeeded(company, 3));
			expect(place.got, what).toHaveLength(1);
		}
	}, LONG);

	it("has someone who left and was invited again ask anew, though nothing was told in between", async () => {
		const company = await seedCompany();
		const founder = await memberSignedIn(company, PRINCIPALS.founder, "founder");
		const person = await memberSignedIn(company, PRINCIPALS.builder, "builder");
		const places = [madeUpPlace(), madeUpPlace()] as const;
		// Whether or not the app could renew its connection.
		const tokens = [(await connectApp(person, await madeUpApp(), CALLBACK, RENEWS)).access_token, await connect(person)];
		for (const [n, place] of places.entries()) expect((await subscribe(tokens[n] ?? "", "week.answers_needed", place)).error).toBeUndefined();
		expect((await by(founder, "/api/v1/members/remove", { body: { email: person.email } })).status).toBe(200);
		const again = await invitedAgain(founder, person, "builder");
		await carry(company, answersNeeded(company, 1));
		for (const place of places) expect(place.got).toEqual([]);
		// Asked for again through a new connection, they are told.
		expect((await subscribe(await connect(again), "week.answers_needed", places[0])).error).toBeUndefined();
		await carry(company, answersNeeded(company, 2));
		expect(places.map(({ got }) => got.length)).toEqual([1, 0]);
	}, LONG);

	it("tells nothing more through an app the person disconnected, and still does after it only renewed its token", async () => {
		const company = await seedCompany();
		const person = await memberSignedIn(company, PRINCIPALS.builder, "builder");
		const app = await madeUpApp();
		const tokens = await connectApp(person, app, CALLBACK, RENEWS);
		const place = madeUpPlace();
		expect((await subscribe(tokens.access_token, "week.answers_needed", place)).error).toBeUndefined();
		const renewed = await askForTokens(new URLSearchParams({ grant_type: "refresh_token", refresh_token: String(tokens.refresh_token), client_id: app, resource: MCP_URL }), person.ip);
		expect(renewed.status).toBe(200);
		const { refresh_token: latest } = (await renewed.json()) as { refresh_token: string };
		await carry(company, answersNeeded(company, 1));
		expect(place.got).toHaveLength(1);

		const form = new URLSearchParams({ token: latest, token_type_hint: "refresh_token", client_id: app });
		const IncomingRequest = Request<unknown, IncomingRequestCfProperties>;
		const ended = await ledgerDesk.fetch(new IncomingRequest(`${ORIGIN}/api/auth/oauth2/revoke`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded", "cf-connecting-ip": person.ip }, body: form.toString() }), env);
		expect(ended.status).toBe(200);
		await carry(company, answersNeeded(company, 2));
		expect(place.got).toHaveLength(1);
	}, LONG);

	it("tells an app that can't renew its token nothing more once that token's hour is over, however late in it the app asked", async () => {
		const company = await seedCompany();
		const { token } = await connected(company);
		const place = madeUpPlace();
		const made = Date.now();
		vi.useFakeTimers({ toFake: ["Date"], now: made + 50 * MINUTE });
		await subscribe(token, "week.answers_needed", place);
		await carry(company, answersNeeded(company, 1));
		expect(place.got).toHaveLength(1);
		vi.setSystemTime(made + 61 * MINUTE);
		await carry(company, answersNeeded(company, 2));
		expect(place.got).toHaveLength(1);
	}, LONG);

	// Corrected on 2 January 2027: my first draft had an app that can't renew its connection promised a whole day,
	// though that connection ends within the hour.
	it("ends a wish after a day at most, sooner if the app asks for less, with the connection if it can't be renewed, and never by itself goes on", async () => {
		const company = await seedCompany();
		const { person, token } = await connected(company);
		const renewing = (await connectApp(person, await madeUpApp(), CALLBACK, RENEWS)).access_token;
		const ends = async (from: string, ttlMs: number | null | undefined) => {
			const asked = Date.now();
			const given = await subscribe(from, "week.sent_back", madeUpPlace(), ttlMs === undefined ? {} : { ttlMs });
			return Math.round((Date.parse(given.result?.refreshBefore ?? "") - asked) / MINUTE);
		};
		for (const [from, most] of [
			[renewing, 24 * 60],
			[token, 60],
		] as const) {
			for (const long of [undefined, 30 * DAY]) expect(await ends(from, long), String(long)).toBe(most);
			expect(await ends(from, 30 * MINUTE)).toBe(30);
			expect(await ends(from, 1)).toBe(5);
		}
		expect(await ends(renewing, null)).toBe(24 * 60);

		const place = madeUpPlace();
		// This test's tenth new address in a minute, the most one person may have, so that it was kept is checked.
		expect((await subscribe(token, "week.answers_needed", place, { ttlMs: 10 * MINUTE })).result?.id).toEqual(expect.any(String));
		vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 11 * MINUTE });
		await carry(company, answersNeeded(company));
		expect(place.got).toEqual([]);
	}, LONG);

	it("deletes an ask once it has ended, with the app's address and secret, and forgets the count of its proofs", async () => {
		const company = await seedCompany();
		const { token } = await connected(company);
		const place = madeUpPlace();
		const asked = Date.now();
		const given = await subscribe(token, "week.answers_needed", place, { ttlMs: 10 * MINUTE });
		expect(given.result?.id).toEqual(expect.any(String));
		const kinds = async () => (await keptFor(company)).map((key) => key.split(":")[0]).sort();
		expect(await kinds()).toEqual(["proofs", "wish"]);
		// The first clean-up is due when the count of proofs is over, a minute after the ask. It leaves the ask where it is.
		expect(Math.abs(((await cleanUpDue(company)) ?? 0) - (asked + MINUTE))).toBeLessThan(5_000);
		vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 2 * MINUTE });
		await cleanUp(company);
		expect(await kinds()).toEqual(["wish"]);
		// The next one is due at the ask's own end, and no later.
		expect(await cleanUpDue(company)).toBe(Date.parse(given.result?.refreshBefore ?? ""));
		vi.setSystemTime(Date.now() + 9 * MINUTE);
		expect(await cleanUp(company)).toBe(true);
		expect(await keptFor(company)).toEqual([]);
		// Nothing is left to clean up, so the object isn't woken again.
		expect(await cleanUpDue(company)).toBeNull();
		expect(await cleanUp(company)).toBe(false);
	}, LONG);

	it("is one wish however often the app renews it, asks for a new proof only for a new secret, and then signs with both for a while", async () => {
		const company = await seedCompany();
		const { token } = await connected(company);
		const place = madeUpPlace();
		const first = await subscribe(token, "week.answers_needed", place, { ttlMs: 10 * MINUTE });
		const again = await subscribe(token, "week.answers_needed", place);
		expect(again.result?.id).toBe(first.result?.id);
		expect(Date.parse(again.result?.refreshBefore ?? "")).toBeGreaterThan(Date.parse(first.result?.refreshBefore ?? ""));
		expect(place.proofs).toHaveLength(1);
		await carry(company, answersNeeded(company, 1));
		expect(place.got).toHaveLength(1);

		const old = place.secret;
		place.secret = madeUpSecret();
		expect((await subscribe(token, "week.answers_needed", place)).result?.id).toBe(first.result?.id);
		expect(place.proofs).toHaveLength(2);
		await carry(company, answersNeeded(company, 2));
		const post = place.got[1];
		if (post === undefined) throw new Error("The second notice didn't arrive.");
		expect([await place.signed(post), await place.signed(post, old)]).toEqual([true, true]);
		expect(await keptText(company)).toContain(old);

		// Ten minutes on, a notice carries the new secret's signature only, and a renewal keeps the old secret no longer.
		vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 11 * MINUTE });
		await carry(company, answersNeeded(company, 3));
		const later = place.got[2];
		if (later === undefined) throw new Error("The third notice didn't arrive.");
		expect([await place.signed(later), await place.signed(later, old)]).toEqual([true, false]);
		expect((await subscribe(token, "week.answers_needed", place)).result?.id).toBe(first.result?.id);
		expect(place.proofs).toHaveLength(2);
		const kept = await keptText(company);
		expect(kept).toContain(place.secret);
		expect(kept).not.toContain(old);
	}, LONG);

	it("stops when the person asks, twice as well as once, and never for someone else's asking", async () => {
		const company = await seedCompany();
		const { person, token } = await connected(company);
		const colleague = await connect(await invited(person, "builder"));
		const place = madeUpPlace();
		await subscribe(token, "week.answers_needed", place);
		expect((await stopTelling(colleague, "week.answers_needed", place)).error).toBeUndefined();
		await carry(company, answersNeeded(company, 1));
		expect(place.got).toHaveLength(1);
		for (let n = 0; n < 2; n++) expect((await stopTelling(token, "week.answers_needed", place)).error).toBeUndefined();
		await carry(company, answersNeeded(company, 2));
		expect(place.got).toHaveLength(1);
	}, LONG);

	it("works the same for an app that doesn't say it knows Events, as ChatGPT's older draft doesn't", async () => {
		const company = await seedCompany();
		const { token } = await connected(company);
		const place = madeUpPlace();
		expect((await subscribe(token, "week.answers_needed", place, {}, NOTHING)).error).toBeUndefined();
		await carry(company, answersNeeded(company));
		expect(place.got).toHaveLength(1);
	}, LONG);
});

describe("when the app's address has trouble", () => {
	it("tries again later with the same notice, signed anew, and gives up after five tries", async () => {
		const company = await seedCompany();
		const { token } = await connected(company);
		const place = madeUpPlace();
		await subscribe(token, "week.answers_needed", place);
		place.answers = 503;
		const first = await carry(company, answersNeeded(company));
		expect(first.result.retryMessages).toHaveLength(1);
		expect(first.result.explicitAcks).toEqual([]);
		vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + MINUTE });
		place.answers = 200;
		const second = await consume(first.deliveries, 2);
		expect(second.result.explicitAcks).toHaveLength(1);
		expect(place.got.map(({ id }) => id)).toEqual([place.got[0]?.id, place.got[0]?.id]);
		expect(place.got[1]?.body).toBe(place.got[0]?.body);
		expect(place.got[1]?.timestamp).toBeGreaterThan(place.got[0]?.timestamp ?? 0);
		for (const post of place.got) expect(await place.signed(post)).toBe(true);

		place.answers = 500;
		expect((await consume(first.deliveries, 4)).result.retryMessages).toHaveLength(1);
		const last = await consume(first.deliveries, 5);
		expect(last.result.retryMessages).toEqual([]);
		expect(last.result.explicitAcks).toHaveLength(1);
		// About a quarter of an hour in all: neither given up in seconds, nor news that comes hours late.
		const { deliverNotices, pauseAfter } = await import("../../src/long-work/deliver");
		const pauses = [1, 2, 3, 4].map(pauseAfter);
		expect(pauses).toEqual([...pauses].sort((a, b) => a - b));
		expect(pauses[0]).toBeGreaterThanOrEqual(5);
		const inAll = pauses.reduce((all, one) => all + one, 0);
		expect(inAll).toBeGreaterThanOrEqual(10 * 60);
		expect(inAll).toBeLessThanOrEqual(15 * 60);
		// And that is what the Queue is told at each try. (The test runtime doesn't report it, so a made-up message does.)
		const told: unknown[] = [];
		const messageAt = (attempts: number) => ({ id: "made-up", timestamp: new Date(), attempts, body: first.deliveries[0], ack: () => void told.push("no more"), retry: (how: unknown) => void told.push(how) }) as unknown as Message<unknown>;
		for (const attempts of [1, 2, 3, 4, 5]) await deliverNotices([messageAt(attempts)], env);
		expect(told).toEqual([...pauses.map((delaySeconds) => ({ delaySeconds })), "no more"]);
	}, LONG);

	it("never follows an address to another one, and stops at once where the app says it is gone", async () => {
		const company = await seedCompany();
		const { token } = await connected(company);
		const place = madeUpPlace();
		await subscribe(token, "week.answers_needed", place);
		place.answers = 302;
		const moved = await carry(company, answersNeeded(company, 1));
		expect(moved.result.retryMessages).toHaveLength(1);
		expect(place.got[0]?.redirect).toBe("manual");
		expect(elsewhere).toEqual([]);
		place.answers = 413;
		const tooLarge = await carry(company, answersNeeded(company, 2));
		expect(tooLarge.result.retryMessages).toEqual([]);
		place.answers = 410;
		const gone = await carry(company, answersNeeded(company, 3));
		expect(gone.result.retryMessages).toEqual([]);
		place.answers = 200;
		await carry(company, answersNeeded(company, 4));
		expect(place.got).toHaveLength(3);
	}, LONG);
});

describe("between the week and the Queue", () => {
	it(
		"sends a notice that couldn't be queued with the next hourly check, holds up nothing for it, and reports nothing",
		async () => {
			const company = await readyCompany();
			const holds = await loadHolds();
			await using check = await introspectWorkflowInstance(weekChecks(), processIdOf(company));
			await check.modify(async (m) => {
				await m.disableRetryDelays();
				await m.mockStepError({ name: "check the week" }, OUTAGE);
			});
			const queueing = holds.arm("notice:queue");
			await weekProcess(company).sentEverything(PRINCIPALS.builder, "op-sent");
			await until(() => queueing.reached(), "the notice on its way to the Queue", 20_000);
			queueing.fail();
			await check.waitForStatus("complete");
			expect(await processRow(company)).toMatchObject({ state: "failed" });
			expect(await noticeRows(company)).toEqual([expect.objectContaining({ sent: false, payload: expect.objectContaining({ name: "week.stopped", state: "failed" }) })]);

			// Still not queued at the next hour: the week stays on the hourly check's list, though it ended.
			const still = holds.arm("notice:queue");
			const hour = weekProcess(company).hourly(Date.now());
			await until(() => still.reached(), "the hourly check at the same notice", 20_000);
			still.fail();
			expect((await hour).report).toEqual([]);
			expect(await coordinator().tracked()).toContainEqual({ company, week: WEEK });

			expect((await weekProcess(company).hourly(Date.now())).report).toEqual([]);
			expect(await noticeRows(company)).toEqual([expect.objectContaining({ sent: true })]);
			await weekProcess(company).hourly(Date.now());
			expect(await coordinator().tracked()).not.toContainEqual({ company, week: WEEK });
		},
		LONG,
	);

	it(
		"tells once of a moment whose step is tried again after its notice was written",
		async () => {
			const company = await readyCompany();
			const { token } = await connected(company, "reviewer");
			const place = madeUpPlace();
			expect((await subscribe(token, "week.ready_for_review", place)).error).toBeUndefined();
			script(CHECKED_TWICE);
			const asked = (await loadHolds()).arm("process:asked");
			await using check = await introspectWorkflowInstance(weekChecks(), processIdOf(company));
			await check.modify(async (m) => {
				await m.disableRetryDelays();
				await m.forceEventTimeout({ name: "wait for the builder's answers" });
				await m.forceEventTimeout({ name: "wait for our reviewer" });
			});
			await weekProcess(company).sentEverything(PRINCIPALS.builder, "op-sent");
			await until(() => asked.reached(), "our reviewer asked, with its step still running", 20_000);
			asked.fail();
			await check.waitForStatus("complete");
			const rows = (await noticeRows(company)).filter(({ payload }) => payload.name === "week.ready_for_review");
			expect(rows).toEqual([expect.objectContaining({ sent: true })]);
			for (const row of [...rows, ...rows]) await carry(company, row);
			// Brought twice, it is still one notice to the app, which knows it by its ID.
			expect(at(place)).toHaveLength(1);
		},
		LONG,
	);

	it("leaves the bank's events as they were: one batch may hold both, and a message it doesn't know is dropped", async () => {
		const company = await seedCompany();
		await setRelease(company, PROCESS_RELEASE);
		await seedFeed(company);
		const { token } = await connected(company);
		const place = madeUpPlace();
		await subscribe(token, "week.answers_needed", place);
		const bank = { v: 1, source: "bank-feed", company, feed: FEED, eventId: "made-up-event", type: "export.ready", week: WEEK, fileName: WEEK_FILE, csv: weekCsv, receivedAt: Date.now() };
		const { result, queued } = await consume([await messageOf(company, answersNeeded(company)), bank, { v: 1, source: "made-up" }, "not a message"]);
		expect(result.explicitAcks).toHaveLength(4);
		expect(await processRow(company)).toMatchObject({ export_in: true });
		expect(queued).toHaveLength(1);
		// No secret of the app's ever goes on the Queue, and no address.
		expect(JSON.stringify(queued)).not.toContain(place.secret);
		expect(JSON.stringify(queued)).not.toContain(place.url);
		await consume(queued);
		expect(place.got).toHaveLength(1);
	}, LONG);

	it("keeps the app's address and secret out of the logs", async () => {
		const company = await seedCompany();
		const { token } = await connected(company);
		const lines: string[] = [];
		const spies = (["log", "error", "warn"] as const).map((level) => vi.spyOn(console, level).mockImplementation((...args) => void lines.push(args.map(String).join(" "))));
		const place = madeUpPlace();
		try {
			await subscribe(token, "week.answers_needed", place);
			await carry(company, answersNeeded(company, 2));
			place.answers = 500;
			const { deliveries } = await carry(company, answersNeeded(company));
			await consume(deliveries, 5);
			place.answers = 410;
			await consume(deliveries, 2);
		} finally {
			for (const spy of spies) spy.mockRestore();
		}
		const all = lines.join("\n");
		expect(all).toContain("events/subscribe");
		// One that arrived is logged too, so I can see online that it did: by the ID it carries, which shows nothing of
		// whose it is, and the address's host.
		const arrived = lines.flatMap((line) => (line.startsWith("{") ? [JSON.parse(line) as Record<string, unknown>] : [])).filter((line) => line.event === "notice");
		expect(arrived).toEqual([{ event: "notice", id: place.got[0]?.id, outcome: "delivered", host: new URL(place.url).host, status: 200, ms: expect.any(Number) }]);
		expect(String(arrived[0]?.id)).not.toContain(company);
		for (const kept of [place.secret, new URL(place.url).pathname, token]) expect(all).not.toContain(kept);
	}, LONG);
});
