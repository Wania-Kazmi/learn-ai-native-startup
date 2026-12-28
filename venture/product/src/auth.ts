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
import { Pool } from "@neondatabase/serverless";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { createAccessControl } from "better-auth/plugins/access";
import { emailOTP } from "better-auth/plugins/email-otp";
import { organization } from "better-auth/plugins/organization";
import { PostgresDialect, type PostgresPool } from "kysely";
import { z } from "zod";
import { AUTH_BASE_PATH } from "./door-paths";
import { type EmailEnv, sendEmail } from "./email";
import { inCompany } from "./ledger/records";
import { addressLimitFor, deleteOld, withinAddressLimit } from "./limits";
import { may } from "./roles";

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
	if (!env.DATABASE_URL) throw new AuthNotSetUp("DATABASE_URL is missing.");
	return { secret, baseURL: url.origin };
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
		// A session lasts 7 days; it keeps no browser name and no IP address (databaseHooks below).
		session: { expiresIn: 7 * 24 * 60 * 60 },
		// Codes are limited per client address and route, 3 a minute, counted in Neon so every isolate
		// counts the same. The client's address is the one Cloudflare gives.
		rateLimit: { enabled: true, storage: "database" },
		telemetry: { enabled: false },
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
					async beforeAcceptInvitation({ invitation }) {
						if (!(await inviterStillMay(env, invitation))) {
							throw new APIError("FORBIDDEN", { message: "This invitation no longer works. Ask for a new one.", code: "INVITER_MAY_NOT_INVITE" });
						}
					},
				},
				async sendInvitationEmail({ id, role, email, organization: company }) {
					const link = `${settings.baseURL}/app?invitation=${encodeURIComponent(id)}`;
					await sendEmail(env, { kind: "invitation", to: email, invitation: id, company: company.id, role, link });
				},
			}),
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
};

const words = (status: number, text: string) => new Response(JSON.stringify({ error: text }), { status, headers: { "content-type": "application/json" } });

export async function authRoute(request: Request, env: AuthEnv, ctx?: ExecutionContext): Promise<Response> {
	const path = new URL(request.url).pathname.slice(AUTH_BASE_PATH.length).replace(/\/+$/, "");
	const method = AUTH_ROUTES[path];
	if (method === undefined) return words(404, "Not found.");
	if (request.method !== method) return new Response(null, { status: 405, headers: { allow: method } });
	const body = BODIES[path];
	let email: string | undefined;
	if (body !== undefined) {
		const parsed = body.safeParse(await request.clone().json().catch(() => undefined));
		if (!parsed.success) return words(400, "That request can't be read.");
		email = (parsed.data as { email?: string }).email;
	}
	try {
		return await withAuth(env, ctx, async (auth, pool) => {
			await deleteOld(pool, Date.now());
			const limit = email === undefined ? undefined : addressLimitFor(authSettings(env).secret, path, email);
			if (limit === undefined) return auth.handler(request);
			if (!(await withinAddressLimit(pool, limit))) return words(429, "Too many tries for this address. Wait a while, then try again.");
			const response = await auth.handler(request);
			// Signed in: their earlier wrong tries no longer count.
			if (path === "/sign-in/email-otp" && response.ok) await pool.query(`delete from auth."addressLimit" where key = $1`, [limit.key]);
			return response;
		});
	} catch (error) {
		if (error instanceof AuthNotSetUp) {
			console.error(`Sign-in isn't set up: ${error.message}`);
			return words(503, "Sign-in isn't set up here yet.");
		}
		throw error;
	}
}
