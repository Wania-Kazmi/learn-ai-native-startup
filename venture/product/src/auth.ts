// Sign-in and companies (spec.md, section 13.2): Better Auth 1.7.32 with its email code plugin and its
// organization plugin, its tables in their own schema, `auth` (migrations/0004_customer_door.sql). My
// co-founder's draft of 26 December 2026, from my choices that day: a 6-digit code sent by email, no
// passwords, invitations by email, and the roles founder, builder, reviewer and viewer.
//
// - One Better Auth for each request, with its own pool of Neon connections, ended once the request
//   and its background work are done: a Worker can't share a connection between requests.
// - Nothing is left to Better Auth's defaults that the Workers runtime would weaken: the secret is
//   checked here (a missing one would silently become Better Auth's public default), and rate limits
//   and the Origin check are switched on by name (Better Auth turns them on only when NODE_ENV is
//   "production", which a Worker doesn't set).
// - Only the routes in AUTH_ROUTES answer. Every other answers 404, so nobody makes a company, reads
//   another member's email, or sets a password through Better Auth.
//
// From step 21 (spec.md, section 14), it also lets a person connect an AI app to one company. Better
// Auth's `mcp` plugin is the sign-in service Claude and ChatGPT talk to: they send the person to
// /app/connect, the person agrees for the company picked in their session, and the app gets a token
// that names that person, that company and the connector, and lasts an hour.
// - An AI app is known by its own address (a Client ID Metadata Document), and only Claude's and
//   ChatGPT's are read. No app can register itself.
// - The person is asked every time an app connects, even if they agreed before.
import { cimd } from "@better-auth/cimd";
import { mcp } from "@better-auth/mcp";
import { Pool } from "@neondatabase/serverless";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { createAccessControl } from "better-auth/plugins/access";
import { emailOTP } from "better-auth/plugins/email-otp";
import { jwt } from "better-auth/plugins/jwt";
import { organization } from "better-auth/plugins/organization";
import { PostgresDialect, type PostgresPool } from "kysely";
import { z } from "zod";
import { AUTH_BASE_PATH, CONNECT_PAGE, MCP_PATH } from "./door-paths";
import { type EmailEnv, sendEmail } from "./email";
import { inCompany } from "./ledger/records";
import { addressLimitFor, deleteOld, takeBack, withinAddressLimit } from "./limits";
import { PAGE_HEADER, pageOf } from "./page-word";
import { jsonOf, readAtMost } from "./read-body";
import { may, PEOPLE_ROLES } from "./roles";

export interface AuthEnv extends EmailEnv {
	readonly DATABASE_URL: string;
	readonly BETTER_AUTH_SECRET?: string;
	readonly AUTH_BASE_URL?: string;
}

const MIN_SECRET_LENGTH = 32;
const CODE_SECONDS = 5 * 60;
const INVITATION_SECONDS = 48 * 60 * 60;

// What each role may do through Better Auth itself: a builder and I invite and remove people; our
// reviewer and a viewer do neither. Which roles each may invite or remove is checked before Better
// Auth is asked, from the one table (src/roles.ts), by the routes in src/api.ts.
const ac = createAccessControl({ invitation: ["create", "cancel"], member: ["delete"] } as const);
const ROLES = {
	founder: ac.newRole({ invitation: ["create", "cancel"], member: ["delete"] }),
	builder: ac.newRole({ invitation: ["create", "cancel"], member: ["delete"] }),
	reviewer: ac.newRole({}),
	viewer: ac.newRole({}),
};

// The roles an invitation may give: never a founder, whom only my script makes. Better Auth would
// also accept its own "owner", "admin" and "member", so they are refused by name below.
export const INVITABLE_ROLES = ["builder", "viewer", "reviewer"] as const;
export type InvitableRole = (typeof INVITABLE_ROLES)[number];

// Settings that are missing or too weak: nothing answers, rather than answering unsafely.
export class AuthNotSetUp extends Error {}

export interface AuthSettings {
	secret: string;
	// The page's origin, such as https://ledger-desk.example: no path.
	baseURL: string;
}

export function authSettings(env: AuthEnv): AuthSettings {
	const secret = env.BETTER_AUTH_SECRET ?? "";
	if (secret.length < MIN_SECRET_LENGTH) throw new AuthNotSetUp(`BETTER_AUTH_SECRET must be at least ${MIN_SECRET_LENGTH} characters.`);
	let url: URL;
	try {
		url = new URL(env.AUTH_BASE_URL ?? "");
	} catch {
		throw new AuthNotSetUp("AUTH_BASE_URL must be the page's own address, such as http://localhost:8787.");
	}
	if (url.protocol !== "https:" && url.protocol !== "http:") throw new AuthNotSetUp("AUTH_BASE_URL must start with https:// or http://.");
	// Better Auth's connector sign-in takes plain http only on this computer.
	if (url.protocol === "http:" && !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)) throw new AuthNotSetUp("AUTH_BASE_URL must start with https:// anywhere but on this computer.");
	if (!env.DATABASE_URL) throw new AuthNotSetUp("DATABASE_URL is missing.");
	return { secret, baseURL: url.origin };
}

// The connector's own address: what a token is for.
export const connectorAddress = (settings: AuthSettings) => `${settings.baseURL}${MCP_PATH}`;
// Who issues the tokens.
export const issuerOf = (settings: AuthSettings) => `${settings.baseURL}${AUTH_BASE_PATH}`;

// What an app may ask for: to use the connector, and to stay connected (a refresh token, which
// ends once the app hasn't used it for 30 days: each renewal starts another 30).
export const CONNECTOR_SCOPE = "ledger-desk";
const STAYS_CONNECTED = "offline_access";
const SCOPES = [CONNECTOR_SCOPE, STAYS_CONNECTED];
const TOKEN_SECONDS = 60 * 60;
// Said on the page where the person agrees (src/pages/connect-js.ts).
const CONNECTION_SECONDS = 30 * 24 * 60 * 60;

// The AI apps that may connect, by the address of the document that says who they are, as their own
// documentation gives it (checked 29 December 2026). Any other address is refused before it is read, so
// nobody can have this Worker fetch an address of their choosing.
const AI_APPS: Readonly<Record<string, string>> = { "claude.ai": "/oauth/", "chatgpt.com": "/oauth/" };
export function isKnownAiApp(address: string): boolean {
	try {
		const url = new URL(address);
		const path = Object.hasOwn(AI_APPS, url.host) ? AI_APPS[url.host] : undefined;
		return url.protocol === "https:" && path !== undefined && url.pathname.startsWith(path);
	} catch {
		return false;
	}
}

// Reads an AI app's document, or its public keys. Better Auth asks for a transport that pins the
// address it looked up, which a Worker's fetch can't do; instead, only the hosts above are ever asked,
// over HTTPS, and a redirect is never followed.
async function readAiApp(input: string | URL | Request, init?: RequestInit): Promise<Response> {
	const address = input instanceof Request ? input.url : String(input);
	const url = new URL(address);
	if (url.protocol !== "https:" || !Object.hasOwn(AI_APPS, url.host)) throw new Error("Only Claude's and ChatGPT's own addresses are read.");
	try {
		return await fetch(address, { ...init, redirect: "manual" });
	} catch (error) {
		// Says that the app couldn't be reached, in the code Better Auth knows, so what was last read of it
		// is used for a while. Its own time limit it recognises by itself.
		if (init?.signal?.aborted) throw error;
		throw Object.assign(new Error("The AI app's address couldn't be reached."), { code: "ECONNRESET" });
	}
}

// Whether a person is an active member of a company, with a person's role.
async function belongsTo(env: AuthEnv, userId: string, company: string): Promise<boolean> {
	const rows = await inCompany(env, company, (query) => query("select role from members where company = $1 and user_id = $2 and active", [company, userId]));
	return (PEOPLE_ROLES as readonly string[]).includes(String((rows[0] as { role?: string } | undefined)?.role));
}

// The company a person agrees for: the one picked in their session, where they are an active member with
// a person's role. Without one, nothing is agreed.
async function companyAgreedFor(env: AuthEnv, userId: string, company: unknown): Promise<string> {
	if (typeof company === "string" && company !== "" && (await belongsTo(env, userId, company))) return company;
	throw new APIError("FORBIDDEN", { message: "Pick a company you belong to first.", code: "NO_COMPANY_PICKED" });
}

type Background = ((promise: Promise<unknown>) => void) | undefined;

// Whether an address may be sent a sign-in code: it belongs to a person already, or an invitation to
// it is still waiting.
async function mayGetCode(pool: Pool, email: string): Promise<boolean> {
	const { rows } = await pool.query(
		`select exists (select 1 from auth."user" where email = $1)
		     or exists (select 1 from auth.invitation where email = $1 and status = 'pending' and "expiresAt" > now()) as may`,
		[email.toLowerCase()],
	);
	return (rows[0] as { may?: boolean } | undefined)?.may === true;
}

// Whether an invitation to an address is still waiting: the only way a new person is made.
async function invitationWaiting(pool: Pool, email: string): Promise<boolean> {
	const { rows } = await pool.query(`select exists (select 1 from auth.invitation where email = $1 and status = 'pending' and "expiresAt" > now()) as waiting`, [
		email.toLowerCase(),
	]);
	return (rows[0] as { waiting?: boolean } | undefined)?.waiting === true;
}

// Whether whoever sent an invitation may still send it: an active member of that company, whose role
// may invite that role. Better Auth itself doesn't ask this when an invitation is accepted.
async function inviterStillMay(env: AuthEnv, invitation: { organizationId: string; inviterId: string; role?: string | null }): Promise<boolean> {
	const rows = await inCompany(env, invitation.organizationId, (query) =>
		query("select role from members where company = $1 and user_id = $2 and active", [invitation.organizationId, invitation.inviterId]),
	);
	const role = (rows[0] as { role?: string } | undefined)?.role;
	return may(role, invitation.role === "reviewer" ? "invite_reviewer" : "invite_staff");
}

function makeAuth(env: AuthEnv, settings: AuthSettings, pool: Pool, background: Background) {
	return betterAuth({
		appName: "Ledger Desk",
		baseURL: settings.baseURL,
		basePath: AUTH_BASE_PATH,
		secret: settings.secret,
		// Kysely's Postgres dialect is written for node-postgres's pool, which Neon's Pool copies. Their
		// types differ only in the pool's Client, whose connect() resolves to nothing in Neon's: Kysely
		// uses that Client only to cancel an aborted query, awaiting its connect() without reading it.
		database: { dialect: new PostgresDialect({ pool: pool as unknown as PostgresPool }), type: "postgres", schemaName: "auth", transaction: true },
		// A session ends after 7 days without use: a day after it was last renewed, using it gives it 7
		// more. It keeps no browser name and no IP address (databaseHooks below).
		session: { expiresIn: 7 * 24 * 60 * 60 },
		// Codes are limited per client address and route, 3 a minute, counted in Neon so every isolate
		// counts the same. The client's address is the one Cloudflare gives.
		rateLimit: { enabled: true, storage: "database" },
		telemetry: { enabled: false },
		// Where a person lands when an AI app's request can't be read.
		onAPIError: { errorURL: `${settings.baseURL}${CONNECT_PAGE}` },
		advanced: {
			ipAddress: { ipAddressHeaders: ["cf-connecting-ip"] },
			disableOriginCheck: false,
			disableCSRFCheck: false,
			...(background === undefined ? {} : { backgroundTasks: { handler: background } }),
		},
		databaseHooks: {
			user: {
				create: {
					// Nobody signs up: a new person is made only from an invitation still waiting.
					async before(user) {
						if (!(await invitationWaiting(pool, user.email))) {
							throw new APIError("FORBIDDEN", { message: "Ask for an invitation: Ledger Desk is by invitation only.", code: "INVITATION_REQUIRED" });
						}
					},
				},
			},
			session: {
				create: {
					async before() {
						return { data: { ipAddress: "", userAgent: "" } };
					},
				},
			},
		},
		plugins: [
			emailOTP({
				otpLength: 6,
				expiresIn: CODE_SECONDS,
				allowedAttempts: 3,
				storeOTP: "hashed",
				// A new address gets a code only with an invitation waiting (mayGetCode), and becomes a person
				// only then (the hook above).
				disableSignUp: false,
				async sendVerificationOTP({ email, otp, type }) {
					if (type !== "sign-in") return;
					if (!(await mayGetCode(pool, email))) return;
					await sendEmail(env, { kind: "code", to: email, code: otp });
				},
			}),
			organization({
				ac,
				roles: ROLES,
				allowUserToCreateOrganization: false,
				creatorRole: "founder",
				disableOrganizationDeletion: true,
				invitationExpiresIn: INVITATION_SECONDS,
				organizationHooks: {
					async beforeCreateInvitation({ invitation }) {
						const roles = String(invitation.role ?? "")
							.split(",")
							.map((role) => role.trim());
						if (roles.length !== 1 || !(INVITABLE_ROLES as readonly string[]).includes(roles[0] ?? "")) {
							throw new APIError("BAD_REQUEST", { message: "An invitation is for one role: builder, viewer or reviewer.", code: "ROLE_NOT_INVITABLE" });
						}
					},
					async beforeAcceptInvitation({ invitation, user }) {
						if (!(await inviterStillMay(env, invitation))) {
							throw new APIError("FORBIDDEN", { message: "This invitation no longer works. Ask for a new one.", code: "INVITER_MAY_NOT_INVITE" });
						}
						// Someone coming back starts anew: an AI app they connected before they were removed
						// must ask them again. If this fails, so does joining.
						await pool.query(`delete from auth."oauthRefreshToken" where "userId" = $1 and "referenceId" = $2`, [user.id, invitation.organizationId]);
					},
				},
				async sendInvitationEmail({ id, role, email, organization: company }) {
					const link = `${settings.baseURL}/app?invitation=${encodeURIComponent(id)}`;
					await sendEmail(env, { kind: "invitation", to: email, invitation: id, company: company.id, role, link });
				},
			}),
			// Signs the access tokens. Its own /token route, which would give any session a token, is off.
			jwt({ disableSettingJwtHeader: true, disabledPaths: ["/token"], jwt: { issuer: issuerOf(settings) } }),
			mcp({
				loginPage: CONNECT_PAGE,
				consentPage: CONNECT_PAGE,
				resource: connectorAddress(settings),
				resourceSeedScope: "process",
				scopes: SCOPES,
				grantTypes: ["authorization_code", "refresh_token"],
				accessTokenExpiresIn: TOKEN_SECONDS,
				refreshTokenExpiresIn: CONNECTION_SECONDS,
				// An AI app asks from its own servers, for every company at once, so its address must not run
				// out for all of them. What protects a code or token is that nobody can guess it.
				rateLimit: { token: { window: 60, max: 600 }, revoke: { window: 60, max: 600 } },
				postLogin: {
					page: CONNECT_PAGE,
					// The page itself has the person pick a company before they can agree.
					shouldRedirect: () => false,
					consentReferenceId: ({ user, session }) => companyAgreedFor(env, user.id, session.activeOrganizationId),
				},
				// The company the person agreed for goes in the token, and never changes in it. Their place in
				// it is read again, so a person removed since gets no new token, in the OAuth words that tell the
				// app its connection is over (RFC 6749, section 5.2). A database that can't be read is no such
				// refusal: it fails, and the app may try again.
				async customAccessTokenClaims({ user, referenceId }) {
					if (referenceId === undefined || !user || !(await belongsTo(env, user.id, referenceId))) {
						throw new APIError("BAD_REQUEST", { error: "invalid_grant", error_description: "This person isn't an active member of the company this connection was made for." });
					}
					return { company: referenceId };
				},
			}),
			cimd({ fetchClientMetadataResource: readAiApp, metadataProfile: "mcp-2026-07-28", isMetadataDocumentUrlAllowed: isKnownAiApp, metadataStaleIfError: "24h" }),
		],
	});
}

export type LedgerAuth = ReturnType<typeof makeAuth>;

// Runs work with a Better Auth of its own, then ends its connections: after the answer, with the
// request's context, or before it, without one (as in the tests, so every email is in the mailbox when
// the answer comes).
export async function withAuth<T>(env: AuthEnv, ctx: ExecutionContext | undefined, work: (auth: LedgerAuth, pool: Pool) => Promise<T>): Promise<T> {
	const settings = authSettings(env);
	const pool = new Pool({ connectionString: env.DATABASE_URL });
	// As in src/connection.ts: a connection that drops while idle fails no request.
	pool.on("error", () => undefined);
	const pending: Promise<unknown>[] = [];
	const background: Background = ctx === undefined ? undefined : (promise) => void pending.push(promise);
	try {
		return await work(makeAuth(env, settings, pool, background), pool);
	} finally {
		const close = Promise.allSettled(pending)
			.then(() => pool.end())
			.catch(() => undefined);
		if (ctx === undefined) await close;
		else ctx.waitUntil(close);
	}
}

// The only Better Auth routes that answer, under /api/auth, with their method.
export const AUTH_ROUTES: Readonly<Record<string, "GET" | "POST">> = {
	"/email-otp/send-verification-otp": "POST",
	"/sign-in/email-otp": "POST",
	"/sign-out": "POST",
	"/organization/list": "GET",
	"/organization/set-active": "POST",
	"/organization/list-user-invitations": "GET",
	"/organization/accept-invitation": "POST",
	"/organization/reject-invitation": "POST",
	// From step 21: what an AI app and the page that asks the person need, and nothing else. No route
	// registers an app, lists tokens or lists apps.
	"/oauth2/authorize": "GET",
	"/oauth2/consent": "POST",
	"/oauth2/token": "POST",
	"/oauth2/revoke": "POST",
	"/oauth2/public-client": "GET",
	"/jwks": "GET",
};

// The bodies of the routes that take one, read strictly: a sign-in code only, no other field a new
// person could be made with, and a company by its ID only. By a name, Better Auth would answer
// differently for a company that exists, so anyone signed in could learn who my customers are.
const Email = z.email().max(254);
const BODIES: Readonly<Record<string, z.ZodType>> = {
	"/email-otp/send-verification-otp": z.strictObject({ email: Email, type: z.literal("sign-in") }),
	"/sign-in/email-otp": z.strictObject({ email: Email, otp: z.string().regex(/^\d{6}$/) }),
	"/organization/set-active": z.strictObject({ organizationId: z.string().min(1).max(100) }),
	"/organization/accept-invitation": z.strictObject({ invitationId: z.string().min(1).max(100) }),
	"/organization/reject-invitation": z.strictObject({ invitationId: z.string().min(1).max(100) }),
	"/oauth2/consent": z.strictObject({ accept: z.boolean(), oauth_query: z.string().min(1).max(8000) }),
};

// Anyone can post to these routes, so no more is read than the longest of them can need: a request to
// connect, which the consent sends back.
const MOST_BODY_BYTES = 32 * 1024;
const BODY_DEADLINE_MS = 10_000;

const words = (status: number, text: string) => new Response(JSON.stringify({ error: text }), { status, headers: { "content-type": "application/json" } });

// An app's request to connect always asks the person, so nobody is connected to a company they didn't
// see on the page, even if they agreed to this app before. An app's wish for a fresh sign-in is left
// out: the page always says who is signed in and offers to sign out.
//
// A known AI app is also let stay connected, whether it asks to or not. Claude asks for it. ChatGPT doesn't,
// though its own document says that it can renew, so it was cut off after an hour and the person had to connect it
// again (seen online, 2 January 2027). MCP has a server name only the connector's own scope to an app, and leaves
// it to the sign-in service to give more. The page tells the person how long a connection lasts.
function askEveryTime(request: Request): Request {
	const url = new URL(request.url);
	url.searchParams.set("prompt", "consent");
	url.searchParams.delete("max_age");
	const scopes = (url.searchParams.get("scope") ?? "").split(" ");
	if (isKnownAiApp(url.searchParams.get("client_id") ?? "") && scopes.includes(CONNECTOR_SCOPE) && !scopes.includes(STAYS_CONNECTED)) {
		url.searchParams.set("scope", [...scopes, STAYS_CONNECTED].join(" "));
	}
	return new Request(url, request);
}

// A person agrees only for the company their page showed: the page's word must be the session's (the
// company could have been changed since, in another tab).
async function agreedOnTheirPage(auth: LedgerAuth, request: Request): Promise<Response | undefined> {
	const found = await auth.api.getSession({ headers: request.headers, query: { disableCookieCache: true } });
	if (found === null) return words(401, "Sign in first.");
	const company = found.session.activeOrganizationId;
	if (typeof company !== "string" || company === "") return words(409, "Pick a company first.");
	if (request.headers.get(PAGE_HEADER) !== pageOf(found.user.id, company)) return words(409, "Your sign-in now opens another company, so nothing was agreed. Reload this page.");
	return undefined;
}

// The public addresses where an AI app learns how to sign a person in.
export async function discoveryRoute(request: Request, env: AuthEnv, ctx?: ExecutionContext): Promise<Response> {
	if (request.method !== "GET" && request.method !== "HEAD") return new Response(null, { status: 405, headers: { allow: "GET, HEAD" } });
	return whenSetUp(() => withAuth(env, ctx, (auth) => auth.handler(request)));
}

async function whenSetUp(work: () => Promise<Response>): Promise<Response> {
	try {
		return await work();
	} catch (error) {
		if (!(error instanceof AuthNotSetUp)) throw error;
		console.error(`Sign-in isn't set up: ${error.message}`);
		return words(503, "Sign-in isn't set up here yet.");
	}
}

export async function authRoute(sent: Request, env: AuthEnv, ctx?: ExecutionContext): Promise<Response> {
	const path = new URL(sent.url).pathname.slice(AUTH_BASE_PATH.length).replace(/\/+$/, "");
	const method = AUTH_ROUTES[path];
	if (method === undefined) return words(404, "Not found.");
	if (sent.method !== method) return new Response(null, { status: 405, headers: { allow: method } });
	let request = sent;
	let asked: unknown;
	if (method === "POST") {
		const read = await readAtMost(sent, MOST_BODY_BYTES, BODY_DEADLINE_MS);
		if (!read.ok) return read.why === "too-large" ? words(413, "That request is too large.") : words(408, "That request took too long to arrive. Try again.");
		asked = jsonOf(read.body);
		// Better Auth reads the same bytes from a request of its own.
		request = new Request(sent.url, { method, headers: sent.headers, body: read.body.byteLength === 0 ? null : read.body });
	}
	const body = BODIES[path];
	let email: string | undefined;
	let agrees = false;
	if (body !== undefined) {
		const parsed = body.safeParse(asked);
		if (!parsed.success) return words(400, "That request can't be read.");
		email = (parsed.data as { email?: string }).email;
		agrees = path === "/oauth2/consent" && (parsed.data as { accept?: boolean }).accept === true;
	}
	return whenSetUp(() =>
		withAuth(env, ctx, async (auth, pool) => {
			await deleteOld(pool, Date.now());
			if (path === "/oauth2/authorize") return auth.handler(askEveryTime(request));
			if (agrees) {
				const refused = await agreedOnTheirPage(auth, request);
				if (refused !== undefined) return refused;
			}
			const limit = email === undefined ? undefined : addressLimitFor(authSettings(env).secret, path, email);
			if (limit === undefined) return auth.handler(request);
			if (!(await withinAddressLimit(pool, limit))) return words(429, "Too many tries for this address. Wait a while, then try again.");
			const response = await auth.handler(request);
			// Signed in: their earlier wrong tries no longer count.
			if (path === "/sign-in/email-otp" && response.ok) await pool.query(`delete from auth."addressLimit" where key = $1`, [limit.key]);
			// Held back by the client's own limit before any code was sent or looked at: it doesn't count here.
			if (response.status === 429) await takeBack(pool, limit);
			return response;
		}),
	);
}
