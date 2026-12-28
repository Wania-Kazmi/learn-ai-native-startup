// Who gets in, who stays out, and which company an open page belongs to (spec.md, sections 13.2 to
// 13.4 and 13.8, tests 8 and 9). My co-founder's draft of 28 December 2026: each test comes from a
// problem the end-of-step review found, and failed before the code was fixed.
import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { testMailbox } from "../../src/email";
import { deleteOldCounts } from "../../src/limits";
import { asOwner, decisions, PRINCIPALS, seedCompany } from "../helpers/db";
import { by, companyInAuth, invited, madeUpIp, memberSignedIn, type Person, send, signIn } from "../helpers/sign-in";
import { WEEK, WEEK_FILE, weekCsv } from "../helpers/week";
import { importTheWeek, LONG } from "../helpers/worker";
import { caseRecords, weekWaitingForReview } from "./records";

const INVITATIONS = "/api/v1/invitations";
const REMOVE = "/api/v1/members/remove";
const ACCEPT = "/api/auth/organization/accept-invitation";

const newAddress = (who: string) => `${who}-${crypto.randomUUID().slice(0, 8)}@example.test`;

async function invite(inviter: Person, email: string, role: string): Promise<string> {
	const sent = await by(inviter, INVITATIONS, { body: { email, role } });
	expect(sent.status, await sent.clone().text()).toBe(200);
	return testMailbox.lastInvitation(email) ?? "";
}

// The statuses of the invitations to an address.
const invitationsTo = (email: string) =>
	asOwner(async (client) => (await client.query("select status from auth.invitation where email = $1", [email])).rows.map((row) => (row as { status: string }).status));

const activeMembers = (company: string) =>
	asOwner(async (client) => Number((await client.query("select count(*) as n from members where company = $1 and active and user_id is not null", [company])).rows[0]?.n));

describe("invitations, removals and the open page (spec.md, section 13.8)", () => {
	it(
		"8a. a removed builder can't come back through an invitation they sent before",
		async () => {
			const a = await seedCompany();
			await importTheWeek(a);
			const builder = await memberSignedIn(a, PRINCIPALS.builder, "builder");
			const staff = await invited(builder, "builder");
			const second = newAddress("second-address");
			const invitation = await invite(staff, second, "builder");
			// They are signed in with the second address before they are removed.
			const ip = madeUpIp();
			const cookie = await signIn(second, ip);

			expect((await by(builder, REMOVE, { body: { email: staff.email } })).status).toBe(200);
			expect(await invitationsTo(second)).toEqual(["canceled"]);
			expect((await send(ACCEPT, { body: { invitationId: invitation }, cookie, ip })).ok).toBe(false);
			expect((await send(`/api/v1/weeks/${WEEK}`, { cookie, ip })).status).toBe(403);
			expect(await activeMembers(a)).toBe(1);

			// One whose inviter is made inactive in the members table itself, as my script would, is refused
			// too: the invitation still waits, but its inviter may no longer invite.
			const other = await invited(builder, "builder");
			const third = newAddress("third-address");
			const late = await invite(other, third, "viewer");
			await asOwner((client) => client.query("update members set active = false where company = $1 and user_id = $2", [a, other.userId]));
			const thirdIp = madeUpIp();
			const thirdCookie = await signIn(third, thirdIp);
			expect((await send(ACCEPT, { body: { invitationId: late }, cookie: thirdCookie, ip: thirdIp })).status).toBe(403);
			expect(await activeMembers(a)).toBe(1);
		},
		LONG,
	);

	it("8b. a waiting invitation can be withdrawn, by who may remove that role, and then invites nobody", async () => {
		const a = await seedCompany();
		await companyInAuth(a);
		const builder = await memberSignedIn(a, PRINCIPALS.builder, "builder");
		const wrong = newAddress("wrong-address");
		const invitation = await invite(builder, wrong, "builder");
		const ip = madeUpIp();
		const cookie = await signIn(wrong, ip);
		expect((await by(builder, REMOVE, { body: { email: wrong } })).status).toBe(200);
		expect(await invitationsTo(wrong)).toEqual(["canceled"]);
		expect((await send(ACCEPT, { body: { invitationId: invitation }, cookie, ip })).ok).toBe(false);

		// Only I withdraw our reviewer's invitation, and nobody withdraws another company's.
		const founder = await memberSignedIn(a, PRINCIPALS.founder, "founder");
		const reviewer = newAddress("our-reviewer");
		await invite(founder, reviewer, "reviewer");
		expect((await by(builder, REMOVE, { body: { email: reviewer } })).status).toBe(403);
		const b = await seedCompany();
		const builderB = await memberSignedIn(b, PRINCIPALS.builder, "builder");
		expect((await by(builderB, REMOVE, { body: { email: reviewer } })).status).toBe(404);
		expect(await invitationsTo(reviewer)).toEqual(["pending"]);
		expect((await by(founder, REMOVE, { body: { email: reviewer } })).status).toBe(200);
		expect(await invitationsTo(reviewer)).toEqual(["canceled"]);
	});

	it("8c. a builder can't invite a reviewer or a founder", async () => {
		const a = await seedCompany();
		const builder = await memberSignedIn(a, PRINCIPALS.builder, "builder");
		const email = newAddress("not-a-reviewer");
		expect((await by(builder, INVITATIONS, { body: { email, role: "reviewer" } })).status).toBe(403);
		expect((await by(builder, INVITATIONS, { body: { email, role: "founder" } })).status).toBe(400);
		expect((await by(builder, INVITATIONS, { body: { email, role: "viewer,reviewer" } })).status).toBe(400);
		expect(await invitationsTo(email)).toEqual([]);
	});

	it("8d. picking a company takes its ID only, so nobody can try builders' names", async () => {
		const a = await seedCompany();
		const b = await seedCompany();
		await companyInAuth(b);
		const builder = await memberSignedIn(a, PRINCIPALS.builder, "builder");
		for (const organizationSlug of [b, "no-such-builder"]) {
			expect((await by(builder, "/api/auth/organization/set-active", { body: { organizationSlug } })).status, organizationSlug).toBe(400);
		}
	});

	it("8e. codes and tries are limited for each address too, whatever client asks", async () => {
		const a = await seedCompany();
		const builder = await memberSignedIn(a, PRINCIPALS.builder, "builder");
		const code = (email: string) => send("/api/auth/email-otp/send-verification-otp", { body: { email, type: "sign-in" }, ip: madeUpIp() });
		const attempt = (email: string) => send("/api/auth/sign-in/email-otp", { body: { email, otp: "000000" }, ip: madeUpIp() });
		// The same answers for an address with an account and one without: nobody learns who has one. The
		// builder asked for one code already, to sign in.
		for (const [email, codes] of [
			[builder.email, 4],
			[newAddress("nobody"), 5],
		] as const) {
			const sent: number[] = [];
			for (let i = 0; i < codes + 1; i++) sent.push((await code(email)).status);
			expect(sent, email).toEqual([...Array<number>(codes).fill(200), 429]);
			const tried: number[] = [];
			for (let i = 0; i < 11; i++) tried.push((await attempt(email)).status);
			expect(tried.slice(0, 10), email).not.toContain(429);
			expect(tried[10], email).toBe(429);
		}
		// Another person isn't held back, and no address is kept in the counts.
		const other = newAddress("another-person");
		expect((await code(other)).status).toBe(200);
		const keys = await asOwner(async (client) => (await client.query(`select key from auth."addressLimit"`)).rows.map((row) => String((row as { key: string }).key)));
		expect(keys.length).toBeGreaterThan(0);
		expect(keys.filter((key) => key.includes("@"))).toEqual([]);
	});

	it("8f. old counts of a client's address are deleted, not kept for good", async () => {
		const ip = madeUpIp();
		const ask = () => send("/api/auth/email-otp/send-verification-otp", { body: { email: newAddress("returning"), type: "sign-in" }, ip });
		expect((await ask()).status).toBe(200);
		const old = `an-old-client-${crypto.randomUUID()}`;
		const longAgo = Date.now() - 3 * 24 * 60 * 60 * 1000;
		await asOwner(async (client) => {
			await client.query(`insert into auth."rateLimit" (id, key, count, "lastRequest") values ($1, $1, 1, $2)`, [old, longAgo]);
			await client.query(`insert into auth."addressLimit" (key, count, "endsAt") values ($1, 1, $2)`, [old, longAgo]);
			// The same client comes back after its minute has passed.
			await client.query(`update auth."rateLimit" set "lastRequest" = $1 where key <> $2 and "lastRequest" > $1`, [Date.now() - 2 * 60 * 1000, old]);
		});
		expect((await ask()).status).toBe(200);
		const left = await asOwner(async (client) => [
			...(await client.query(`select key from auth."rateLimit" where key = $1`, [old])).rows,
			...(await client.query(`select key from auth."addressLimit" where key = $1`, [old])).rows,
		]);
		expect(left).toEqual([]);
	});

	it(
		"9. a page opened for company A sends nothing into company B, once its person picks B in another tab",
		async () => {
			const a = await seedCompany();
			const b = await seedCompany();
			const builder = await memberSignedIn(a, PRINCIPALS.builder, "builder");
			await companyInAuth(b);
			await asOwner((client) =>
				client.query(`insert into auth.member (id, "organizationId", "userId", role, "createdAt") values ($1, $2, $3, 'builder', now())`, [crypto.randomUUID(), b, builder.userId]),
			);
			const { page } = (await (await by(builder, "/api/v1/me")).json()) as { page: string };
			expect(page).toMatch(/^[0-9a-f]{32}$/);
			const headers = { "x-ledger-desk-page": page };
			expect((await by(builder, `/api/v1/weeks/${WEEK}`, { headers })).status).toBe(200);

			// In another tab, the same session picks B. The first tab still shows A.
			expect((await by(builder, "/api/auth/organization/set-active", { body: { organizationId: b } })).status).toBe(200);
			const chat = await by(builder, `/api/v1/weeks/${WEEK}/chat`, { headers, body: { messageId: "msg-stale-page-1", text: "This is A's." } });
			expect(chat.status).toBe(409);
			expect((await by(builder, `/api/v1/weeks/${WEEK}/export`, { headers, body: { requestId: "req-stale-page", fileName: WEEK_FILE, csv: weekCsv } })).status).toBe(409);
			expect((await by(builder, `/api/v1/weeks/${WEEK}/spreadsheet`, { headers })).status).toBe(409);
			expect(await caseRecords(b)).toEqual([]);
			expect(await decisions(b)).toEqual([]);
			// The page's word only confirms: it can't choose a company.
			expect((await by(builder, "/api/v1/me", { headers: { "x-ledger-desk-page": "made-up" } })).status).toBe(409);
		},
		LONG,
	);

	it("10. a builder is never shown the release, the stop switch or its reason, when a week can't start yet", async () => {
		const a = await seedCompany();
		await importTheWeek(a);
		const builder = await memberSignedIn(a, PRINCIPALS.builder, "builder");
		const sent = await by(builder, `/api/v1/weeks/${WEEK}/sent-everything`, { body: { requestId: "req-sent-0001" } });
		expect(sent.status).toBe(200);
		expect(await sent.json()).toEqual({ status: "recorded", start: { status: "waiting" } });
	});

	// Tests 8g to 8j and 11 come from the second round of the review, the same day.
	it("8g. a removed member can't come back through a second invitation sent to them", async () => {
		const a = await seedCompany();
		const builder = await memberSignedIn(a, PRINCIPALS.builder, "builder");
		const staff = await invited(builder, "viewer");
		// The second of two made at once: Better Auth allows it, so it is made here as it would be.
		const second = crypto.randomUUID();
		await asOwner((client) =>
			client.query(`insert into auth.invitation (id, "organizationId", email, role, status, "expiresAt", "inviterId") values ($1, $2, $3, 'viewer', 'pending', now() + interval '1 day', $4)`, [
				second,
				a,
				staff.email,
				builder.userId,
			]),
		);
		expect((await by(builder, REMOVE, { body: { email: staff.email } })).status).toBe(200);
		expect((await by(staff, ACCEPT, { body: { invitationId: second } })).ok).toBe(false);
		expect(await activeMembers(a)).toBe(1);
	});

	it("8h. an invitation withdrawn as it is accepted never says it was withdrawn", async () => {
		const a = await seedCompany();
		const builder = await memberSignedIn(a, PRINCIPALS.builder, "builder");
		for (let i = 0; i < 3; i++) {
			const email = newAddress("racing");
			const invitation = await invite(builder, email, "viewer");
			const ip = madeUpIp();
			const cookie = await signIn(email, ip);
			const before = await activeMembers(a);
			const [withdrawn, accepted] = await Promise.all([by(builder, REMOVE, { body: { email } }), send(ACCEPT, { body: { invitationId: invitation }, cookie, ip })]);
			const said = (await withdrawn.json()) as { withdrawn?: string; removed?: string };
			const joined = (await activeMembers(a)) > before;
			// Whoever was first: a person who joined was never reported as withdrawn or removed.
			if (joined) expect(said.withdrawn ?? said.removed).toBeUndefined();
			else expect(said.withdrawn ?? said.removed ?? (accepted.ok ? undefined : "refused")).toBeDefined();
		}
	});

	it("8i. one address gets five invitations a day at most, however often they are withdrawn", async () => {
		const a = await seedCompany();
		const builder = await memberSignedIn(a, PRINCIPALS.builder, "builder");
		const email = newAddress("flooded");
		for (let i = 0; i < 5; i++) {
			await invite(builder, email, "viewer");
			expect((await by(builder, REMOVE, { body: { email } })).status).toBe(200);
		}
		expect((await by(builder, INVITATIONS, { body: { email, role: "viewer" } })).status).toBe(429);
		expect(testMailbox.sentTo(email)).toHaveLength(5);
		// Another company's builder still can: neither its limit nor its answer shows what A did.
		const b = await seedCompany();
		await invite(await memberSignedIn(b, PRINCIPALS.builder, "builder"), email, "viewer");
	});

	it("8k. an invitation refused, such as for someone already invited, doesn't count towards the limit", async () => {
		const a = await seedCompany();
		const builder = await memberSignedIn(a, PRINCIPALS.builder, "builder");
		const email = newAddress("twice");
		await invite(builder, email, "viewer");
		for (let i = 0; i < 5; i++) expect((await by(builder, INVITATIONS, { body: { email, role: "viewer" } })).ok).toBe(false);
		expect((await by(builder, REMOVE, { body: { email } })).status).toBe(200);
		await invite(builder, email, "builder");
	});

	it("8j. the hourly check deletes old counts, even when nobody signs in", async () => {
		const old = `an-old-client-${crypto.randomUUID()}`;
		const fresh = `a-new-client-${crypto.randomUUID()}`;
		await asOwner(async (client) => {
			await client.query(`insert into auth."rateLimit" (id, key, count, "lastRequest") values ($1, $1, 1, $2), ($3, $3, 1, $4)`, [old, Date.now() - 2 * 60 * 60 * 1000, fresh, Date.now()]);
			await client.query(`insert into auth."addressLimit" (key, count, "endsAt") values ($1, 1, $2), ($3, 1, $4)`, [old, Date.now() - 1000, fresh, Date.now() + 60_000]);
		});
		await deleteOldCounts(env, Date.now());
		const left = await asOwner(async (client) =>
			(await client.query(`select key from auth."rateLimit" where key = any($1) union all select key from auth."addressLimit" where key = any($1)`, [[old, fresh]])).rows.map((row) => (row as { key: string }).key),
		);
		expect(left).toEqual([fresh, fresh]);
	});

	it(
		"11. once the week's check is done, the chat says so, and doesn't promise that a check will read a message",
		async () => {
			const a = await seedCompany();
			await importTheWeek(a);
			const builder = await memberSignedIn(a, PRINCIPALS.builder, "builder");
			const chat = (messageId: string) => by(builder, `/api/v1/weeks/${WEEK}/chat`, { body: { messageId, text: "The cement was for house 2." } });
			expect(((await (await chat("msg-before-check")).json()) as { reply: string }).reply).toMatch(/If another check of this week starts/);
			await weekWaitingForReview(a);
			const after = ((await (await chat("msg-after-check")).json()) as { reply: string }).reply;
			expect(after).toMatch(/kept with the week's records/);
			expect(after).toMatch(/checks are over/);
			expect(after).not.toMatch(/another check/);
		},
		LONG,
	);
});
