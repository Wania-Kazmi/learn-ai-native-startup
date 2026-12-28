// The tests' way through the customer door (spec.md, section 13): made-up people, each signed in
// with a made-up code sent to a made-up address, through Better Auth's own routes, as a person's
// page does. My co-founder's draft of 26 December 2026, added beside review() in ./worker.ts with my
// yes that day.
//
// - Every address ends in .test, a name reserved for tests: no email ever leaves this machine. The
//   codes go to the tests' own mailbox (src/email.ts, EMAIL_MODE=test).
// - Each person has their own made-up client address, from the documentation range 2001:db8::/32,
//   so the limits on codes (3 a minute, by client) count each person apart.
// - People are made as ledger_owner, the tests' own role, exactly as my script makes them: a user,
//   then, for a person who picks a company in their session, Better Auth's member row, which the
//   database copies into members (migration 0004).
import { env } from "cloudflare:workers";
import { testMailbox } from "../../src/email";
import ledgerDesk from "../../src/index";
import { asOwner } from "./db";

// Ledger Desk's own address in the tests (AUTH_BASE_URL in vitest.config.mts).
export const ORIGIN = "http://localhost";

const IncomingRequest = Request<unknown, IncomingRequestCfProperties>;

// A made-up client address: each person's own, in the documentation range.
export function madeUpIp(): string {
	const hex = crypto.randomUUID().replaceAll("-", "");
	return `2001:db8:${hex.slice(0, 4)}:${hex.slice(4, 8)}::1`;
}

export interface Send {
	method?: string;
	// Sent as JSON.
	body?: unknown;
	cookie?: string;
	ip?: string;
	headers?: Record<string, string>;
	// Ledger Desk's own origin unless a test says otherwise; null sends none.
	origin?: string | null;
}

// One request through the Worker, as a person's page sends it.
export function send(path: string, request: Send = {}): Promise<Response> {
	const headers = new Headers(request.headers);
	if (request.body !== undefined) headers.set("content-type", "application/json");
	if (request.cookie !== undefined) headers.set("cookie", request.cookie);
	if (request.origin !== null) headers.set("origin", request.origin ?? ORIGIN);
	headers.set("cf-connecting-ip", request.ip ?? madeUpIp());
	const method = request.method ?? (request.body === undefined ? "GET" : "POST");
	const body = request.body === undefined ? null : JSON.stringify(request.body);
	return ledgerDesk.fetch(new IncomingRequest(`${ORIGIN}${path}`, { method, headers, body }), env);
}

// The session cookie a response set, as a browser would send it back.
export function cookieOf(response: Response): string {
	const pairs = response.headers
		.getSetCookie()
		.map((line) => line.split(";")[0] ?? "")
		.filter((pair) => pair.includes("session_token="));
	if (pairs.length === 0) throw new Error(`No session cookie was set (${response.status}).`);
	return pairs.join("; ");
}

// Signs in with a code sent to the address: asks for the code, reads it in the tests' mailbox, and
// signs in with it. The session's cookie.
export async function signIn(email: string, ip: string = madeUpIp()): Promise<string> {
	const asked = await send("/api/auth/email-otp/send-verification-otp", { body: { email, type: "sign-in" }, ip });
	if (!asked.ok) throw new Error(`No code was sent to ${email}: ${asked.status} ${await asked.text()}`);
	const code = testMailbox.lastCode(email);
	if (code === undefined) throw new Error(`No code reached ${email}.`);
	const signedIn = await send("/api/auth/sign-in/email-otp", { body: { email, otp: code }, ip });
	if (!signedIn.ok) throw new Error(`${email} couldn't sign in: ${signedIn.status} ${await signedIn.text()}`);
	return cookieOf(signedIn);
}

// A company as Better Auth knows it: an organization whose ID is the company's own (spec.md,
// section 13.2). Its settings must exist first.
export async function companyInAuth(company: string): Promise<void> {
	await asOwner((client) =>
		client.query(`insert into auth.organization (id, name, slug, "createdAt") values ($1, $2, $1, now()) on conflict (id) do nothing`, [
			company,
			`Made-up builder ${company}`,
		]),
	);
}

// A made-up address for a principal of a company, unique to both.
const part = (text: string) => text.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-").replaceAll(/^-+|-+$/g, "").slice(0, 30) || "x";
export const addressOf = (company: string, principal: string) => `${part(principal)}.${part(company)}@example.test`;

// A made-up person: a Better Auth user, with their address already checked. Their ID.
export async function madeUpUser(email: string): Promise<string> {
	return asOwner(async (client) => {
		const result = await client.query(
			`insert into auth."user" (id, name, email, "emailVerified", "createdAt", "updatedAt") values ($1, '', $2, true, now(), now())
			 on conflict (email) do update set "updatedAt" = excluded."updatedAt" returning id`,
			[crypto.randomUUID().replaceAll("-", ""), email.toLowerCase()],
		);
		return (result.rows[0] as { id: string }).id;
	});
}

export interface Person {
	company: string;
	principal: string;
	email: string;
	userId: string;
	ip: string;
	cookie: string;
}

// One of a company's members (./db.ts's seeded ones, or another made the same way), given a
// sign-in: their row in members names the user. They can open a link that names the company, but
// can't pick the company in their session: Better Auth doesn't know them as a member.
export async function signInAs(company: string, principal: string): Promise<Person> {
	const email = addressOf(company, principal);
	const userId = await linkMadeUpPerson(company, principal, email);
	const ip = madeUpIp();
	return { company, principal, email, userId, ip, cookie: await signIn(email, ip) };
}

// A made-up person for one of a company's members, as my demo seed makes one: a user with this address,
// whom the member's row in members names. Not signed in. Their ID.
export async function linkMadeUpPerson(company: string, principal: string, email: string): Promise<string> {
	const userId = await madeUpUser(email);
	await asOwner((client) => client.query("update members set user_id = $3 where company = $1 and principal = $2", [company, principal, userId]));
	return userId;
}

// A member as Better Auth knows them too, signed in, with the company picked in their session: their
// row in members names the user, then Better Auth's member row is added, which the database copies
// into members (migration 0004).
export async function memberSignedIn(company: string, principal: string, role: "builder" | "viewer" | "reviewer" | "founder"): Promise<Person> {
	await companyInAuth(company);
	const person = await signInAs(company, principal);
	await asOwner((client) =>
		client.query(`insert into auth.member (id, "organizationId", "userId", role, "createdAt") values ($1, $2, $3, $4, now())`, [
			crypto.randomUUID().replaceAll("-", ""),
			company,
			person.userId,
			role,
		]),
	);
	const picked = await send("/api/auth/organization/set-active", { body: { organizationId: company }, cookie: person.cookie, ip: person.ip });
	if (!picked.ok) throw new Error(`${person.email} couldn't pick ${company}: ${picked.status} ${await picked.text()}`);
	return { ...person, cookie: mergeCookies(person.cookie, picked) };
}

// The cookie after a response that may have set it again.
export function mergeCookies(cookie: string, response: Response): string {
	try {
		return cookieOf(response);
	} catch {
		return cookie;
	}
}

// A request as a signed-in person.
export function by(person: Person, path: string, request: Omit<Send, "cookie" | "ip"> = {}): Promise<Response> {
	return send(path, { ...request, cookie: person.cookie, ip: person.ip });
}

// A new person, invited by a member through the page, signed in with their code, and member once
// they accept: with the company picked in their session, as accepting does.
export async function invited(inviter: Person, role: "builder" | "viewer" | "reviewer"): Promise<Person> {
	const email = `${role}-${crypto.randomUUID().slice(0, 8)}.${part(inviter.company)}@example.test`;
	const sent = await by(inviter, "/api/v1/invitations", { body: { email, role } });
	if (sent.status !== 200) throw new Error(`${inviter.email} couldn't invite ${email}: ${sent.status} ${await sent.text()}`);
	const invitation = testMailbox.lastInvitation(email);
	if (invitation === undefined) throw new Error(`No invitation reached ${email}.`);
	const ip = madeUpIp();
	const cookie = await signIn(email, ip);
	const accepted = await send("/api/auth/organization/accept-invitation", { body: { invitationId: invitation }, cookie, ip });
	if (!accepted.ok) throw new Error(`${email} couldn't accept: ${accepted.status} ${await accepted.text()}`);
	const userId = await asOwner(async (client) => {
		const result = await client.query(`select id from auth."user" where email = $1`, [email]);
		return (result.rows[0] as { id: string }).id;
	});
	return { company: inviter.company, principal: `user:${userId}`, email, userId, ip, cookie: mergeCookies(cookie, accepted) };
}
