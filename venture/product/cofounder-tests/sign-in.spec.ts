// The sign-in's own edges (spec.md, sections 13.2 and 13.5): my co-founder's checks of 31 December
// 2026, from the review of steps 0 to 21, beside the tests in test/tenant/. Made-up people, each at a
// made-up client address; every email address ends in .test.
import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import ledgerDesk from "../src/index";
import { PRINCIPALS, seedCompany } from "../test/helpers/db";
import { madeUpIp, memberSignedIn, ORIGIN, send } from "../test/helpers/sign-in";

const IncomingRequest = Request<unknown, IncomingRequestCfProperties>;
const newAddress = (who: string) => `${who}.${crypto.randomUUID().slice(0, 8)}@example.test`;

describe("the limits on codes", () => {
	const code = async (email: string, ip: string) => (await send("/api/auth/email-otp/send-verification-otp", { body: { email, type: "sign-in" }, ip })).status;
	const attempt = async (email: string, ip: string) => (await send("/api/auth/sign-in/email-otp", { body: { email, otp: "000000" }, ip })).status;
	// An office behind one internet address: three colleagues ask within a minute, which is all one
	// client address may.
	const busyOffice = async (ask: (email: string, ip: string) => Promise<number>) => {
		const ip = madeUpIp();
		for (const who of ["one", "two", "three"]) expect(await ask(newAddress(who), ip)).not.toBe(429);
		return ip;
	};

	it("a code asked for while the client address is held back doesn't count against the person's own limit", async () => {
		const office = await busyOffice(code);
		const late = newAddress("late");
		for (let i = 0; i < 5; i++) expect(await code(late, office)).toBe(429);
		const sent: number[] = [];
		for (let i = 0; i < 6; i++) sent.push(await code(late, madeUpIp()));
		expect(sent).toEqual([200, 200, 200, 200, 200, 429]);
	});

	it("nor does a try at a code, and it gives nobody one more guess", async () => {
		const office = await busyOffice(attempt);
		const late = newAddress("late");
		for (let i = 0; i < 10; i++) expect(await attempt(late, office)).toBe(429);
		const tried: number[] = [];
		for (let i = 0; i < 11; i++) tried.push(await attempt(late, madeUpIp()));
		expect(tried.slice(0, 10)).not.toContain(429);
		expect(tried[10]).toBe(429);
	});
});

describe("a request anyone can send, signed in or not", () => {
	const big = "x".repeat(40 * 1024);
	const post = async (path: string, body: BodyInit, type: string) =>
		(await ledgerDesk.fetch(new IncomingRequest(`${ORIGIN}${path}`, { method: "POST", headers: { origin: ORIGIN, "content-type": type, "cf-connecting-ip": madeUpIp() }, body }), env)).status;

	it.each([
		["/api/auth/email-otp/send-verification-otp", JSON.stringify({ email: "a@example.test", type: "sign-in", more: big }), "application/json"],
		["/api/auth/sign-in/email-otp", JSON.stringify({ email: "a@example.test", otp: "000000", more: big }), "application/json"],
		["/api/auth/sign-out", JSON.stringify({ more: big }), "application/json"],
		["/api/auth/oauth2/consent", JSON.stringify({ accept: true, oauth_query: big }), "application/json"],
		["/api/auth/oauth2/token", `grant_type=refresh_token&refresh_token=${big}`, "application/x-www-form-urlencoded"],
		["/api/auth/oauth2/revoke", `token=${big}`, "application/x-www-form-urlencoded"],
		["/review", JSON.stringify({ token: "made-up", decision: "approve", reason: big }), "application/json"],
		["/review/week", JSON.stringify({ token: "made-up", more: big }), "application/json"],
	])("%s reads no more than it can need", async (path, body, type) => {
		expect(await post(path, body, type)).toBe(413);
	});

	it("a request as long as any real one is still read", async () => {
		const builder = await memberSignedIn(await seedCompany(), PRINCIPALS.builder, "builder");
		// Read, and refused for what it holds: no such request to connect was made.
		const consent = await send("/api/auth/oauth2/consent", { body: { accept: false, oauth_query: "x".repeat(8000) }, cookie: builder.cookie, ip: builder.ip });
		expect(consent.status).not.toBe(413);
		const review = await send("/review", { body: { token: "t".repeat(4096), decision: "reject", reason: "\u0627".repeat(2000) }, cookie: builder.cookie, ip: builder.ip });
		expect(review.status).toBe(403);
		expect(await review.text()).toBe("This link isn't valid.");
	});

	it("a body that isn't what the address takes is refused, as before", async () => {
		expect(await post("/api/auth/sign-in/email-otp", "not JSON", "application/json")).toBe(400);
		expect(await post("/review", "not JSON", "application/json")).toBe(400);
		expect(await post("/review/week", "not JSON", "application/json")).toBe(400);
	});
});
