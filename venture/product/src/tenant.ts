// The tenant module (spec.md, section 13.3): once per request, who is asking, the company they picked
// in their session, and their row in `members`, read again in a transaction set to that company. It is
// the only place a request's company comes from. My co-founder's draft of 26 December 2026.
//
// - No session: 401. No company picked: 409, or 403 for a person who belongs to no company. Not an
//   active member of the company picked: 403. Both 403s say only "Ask for an invitation."
// - The company never comes from a path, a query, a header, a body, a paper, a message or the model: a
//   header whose name mentions a company, a tenant or an organization is refused (400).
// - A request that changes something must come from Ledger Desk's own page (its Origin, or else its
//   Referer), as Better Auth's own routes require (403).
import { isAPIError } from "better-auth/api";
import { type AuthEnv, AuthNotSetUp, authSettings, withAuth } from "./auth";
import { inCompany } from "./ledger/records";
import { PEOPLE_ROLES, type PersonRole } from "./roles";
import { sha256Hex } from "./week/canonical";

export interface Tenant {
	userId: string;
	email: string;
	company: string;
	principal: string;
	role: PersonRole;
	// The Set-Cookie lines Better Auth wrote while it read the session (it renews a session once a
	// day), for the answer to carry.
	cookies: string[];
	// The word an open page shows to say whom and which company it was opened for (pageOf).
	page: string;
}

export type Admission = { ok: true; tenant: Tenant } | { ok: false; response: Response };

export const ASK_FOR_INVITATION = "Ask for an invitation.";
const NAMES_A_COMPANY = /company|tenant|organi[sz]ation/i;
// The header a page sends its word in, and the word itself: worked out from the session's person and
// company. It only confirms, and never chooses, the company: a request whose word isn't the session's
// is refused, so a page left open on one company can't send into another, picked since in another tab.
const PAGE_HEADER = "x-ledger-desk-page";
const pageOf = (userId: string, company: string) => sha256Hex(`${userId} ${company}`).slice(0, 32);
const READS = new Set(["GET", "HEAD"]);

// An answer in words, as JSON, that no cache keeps, with any cookies to carry.
export function answer(status: number, body: unknown, cookies: string[] = []): Response {
	const headers = new Headers({ "content-type": "application/json", "cache-control": "no-store" });
	for (const cookie of cookies) headers.append("set-cookie", cookie);
	return new Response(JSON.stringify(body), { status, headers });
}

const refused = (status: number, error: string, cookies: string[] = []): Admission => ({ ok: false, response: answer(status, { error }, cookies) });

// Whether a request that changes something came from Ledger Desk's own page.
export function fromOurPage(request: Request, env: AuthEnv): boolean {
	const ours = authSettings(env).baseURL;
	const origin = request.headers.get("origin");
	if (origin !== null) return origin === ours;
	const referer = request.headers.get("referer");
	if (referer === null) return false;
	try {
		return new URL(referer).origin === ours;
	} catch {
		return false;
	}
}

// A person's row in a company, read again in that company's own transaction: active, with a person's
// role. The review page uses it too, for the company its link names.
export async function memberOf(env: AuthEnv, company: string, userId: string): Promise<{ principal: string; role: PersonRole } | undefined> {
	const rows = await inCompany(env, company, (query) => query("select principal, role from members where company = $1 and user_id = $2 and active", [company, userId]));
	const row = rows[0] as { principal: string; role: string } | undefined;
	if (row === undefined || !(PEOPLE_ROLES as readonly string[]).includes(row.role)) return undefined;
	return { principal: row.principal, role: row.role as PersonRole };
}

// The signed-in person, whatever company they picked, with the cookies to carry: for the review page,
// whose company comes from its signed link.
export async function signedIn(request: Request, env: AuthEnv, ctx?: ExecutionContext): Promise<{ userId: string; cookies: string[] } | undefined> {
	return withAuth(env, ctx, async (auth) => {
		const { headers, response: found } = await auth.api.getSession({ headers: request.headers, query: { disableCookieCache: true }, returnHeaders: true });
		return found === null ? undefined : { userId: found.user.id, cookies: headers.getSetCookie() };
	});
}

export async function admit(request: Request, env: AuthEnv, ctx?: ExecutionContext): Promise<Admission> {
	for (const name of request.headers.keys()) {
		if (NAMES_A_COMPANY.test(name)) return refused(400, "A request never names a company: it comes from your sign-in.");
	}
	try {
		if (!READS.has(request.method) && !fromOurPage(request, env)) return refused(403, "This request didn't come from Ledger Desk's own page.");
		return await withAuth(env, ctx, async (auth): Promise<Admission> => {
			const { headers, response: found } = await auth.api.getSession({ headers: request.headers, query: { disableCookieCache: true }, returnHeaders: true });
			const cookies = headers.getSetCookie();
			if (found === null) return refused(401, "Sign in first.", cookies);
			const company = found.session.activeOrganizationId;
			if (typeof company !== "string" || company === "") {
				const companies = await auth.api.listOrganizations({ headers: request.headers });
				return companies.length === 0 ? refused(403, ASK_FOR_INVITATION, cookies) : refused(409, "Pick a company first.", cookies);
			}
			const member = await memberOf(env, company, found.user.id);
			if (member === undefined) return refused(403, ASK_FOR_INVITATION, cookies);
			const page = pageOf(found.user.id, company);
			const said = request.headers.get(PAGE_HEADER);
			if (said !== null && said !== page) return refused(409, "Your sign-in now opens another company, so nothing was sent. Reload this page.", cookies);
			return { ok: true, tenant: { userId: found.user.id, email: found.user.email, company, principal: member.principal, role: member.role, cookies, page } };
		});
	} catch (error) {
		if (error instanceof AuthNotSetUp) {
			console.error(`Sign-in isn't set up: ${error.message}`);
			return refused(503, "Sign-in isn't set up here yet.");
		}
		if (isAPIError(error)) return refused(error.statusCode, error.body?.message ?? "Sign-in refused this request.");
		throw error;
	}
}
