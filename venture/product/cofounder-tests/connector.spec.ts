// My co-founder's tests for the connector's sign-in and edges (spec.md, section 14; 29 December 2026),
// beside my ten in test/mcp/. Made-up people and companies. Claude's document is made up here: no test
// reaches the network.
import { env } from "cloudflare:workers";
import { afterEach, describe, expect, it, vi } from "vitest";
import ledgerDesk from "../src/index";
import { asOwner, PRINCIPALS, seedCompany } from "../test/helpers/db";
import { ask, askForTokens, call, connect, connectApp, madeUpApp, MCP_URL, post } from "../test/helpers/connect";
import { by, companyInAuth, memberSignedIn, mergeCookies, ORIGIN, send } from "../test/helpers/sign-in";
import { base64Of, LINES, paperBytes, WEEK } from "../test/helpers/week";
import { importTheWeek, LONG, script, tokenOf } from "../test/helpers/worker";
import { weekWaitingForReview } from "../test/tenant/records";

const CLAUDE = "https://claude.ai/oauth/made-up-document";
const CLAUDE_BACK = "https://claude.ai/api/mcp/auth_callback";

afterEach(() => {
	vi.unstubAllGlobals();
	vi.useRealTimers();
});

// Answers the AI apps' documents in place of the network, and notes each address asked for.
function theirDocuments(answerWith: (address: string) => Response): string[] {
	const asked: string[] = [];
	const real = globalThis.fetch;
	vi.stubGlobal("fetch", (input: RequestInfo | URL, init?: RequestInit) => {
		const address = input instanceof Request ? input.url : String(input);
		if (new URL(address).hostname === "localhost" || new URL(address).hostname === "127.0.0.1") return real(input, init);
		asked.push(address);
		return Promise.resolve().then(() => answerWith(address));
	});
	return asked;
}
const claudesDocument = () =>
	Response.json({ client_id: CLAUDE, client_name: "Claude", client_uri: "https://claude.ai", redirect_uris: [CLAUDE_BACK], grant_types: ["authorization_code", "refresh_token"], response_types: ["code"], token_endpoint_auth_method: "none" });

const asking = (app: string, redirect: string, more: Record<string, string> = {}) =>
	`/api/auth/oauth2/authorize?${new URLSearchParams({ response_type: "code", client_id: app, redirect_uri: redirect, scope: "ledger-desk", state: "made-up", code_challenge: "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM", code_challenge_method: "S256", resource: MCP_URL, ...more })}`;

describe("connecting an AI app", () => {
	it("tells an AI app how to sign a person in, and offers no way to register itself", async () => {
		const resource = (await (await send("/.well-known/oauth-protected-resource/mcp")).json()) as Record<string, unknown>;
		expect(resource).toMatchObject({ resource: MCP_URL, authorization_servers: [`${ORIGIN}/api/auth`] });
		const service = (await (await send("/.well-known/oauth-authorization-server/api/auth")).json()) as Record<string, unknown>;
		expect(service).toMatchObject({ issuer: `${ORIGIN}/api/auth`, client_id_metadata_document_supported: true, code_challenge_methods_supported: ["S256"] });
		expect(service.token_endpoint_auth_methods_supported).toContain("none");
		expect(service.scopes_supported).toEqual(["ledger-desk", "offline_access"]);
		expect(service).not.toHaveProperty("registration_endpoint");
		expect((await send("/api/auth/oauth2/register", { body: { redirect_uris: ["https://evil.example.test/"] } })).status).toBe(404);
		expect((await send("/api/auth/token")).status).toBe(404);
	}, LONG);

	it(
		"connects Claude by the document at its own address, and renews the token once",
		async () => {
			const a = await seedCompany();
			const person = await memberSignedIn(a, PRINCIPALS.builder, "builder");
			const asked = theirDocuments(claudesDocument);
			const tokens = await connectApp(person, CLAUDE, CLAUDE_BACK, "ledger-desk offline_access");
			// Its own address and no other, however often it is read.
			expect([...new Set(asked)]).toEqual([CLAUDE]);
			expect(tokens.expires_in).toBe(3600);
			expect((await post(tokens.access_token, "tools/list")).status).toBe(200);
			const renew = (token: string) => askForTokens(new URLSearchParams({ grant_type: "refresh_token", refresh_token: token, client_id: CLAUDE, resource: MCP_URL }), person.ip);
			const renewed = await renew(String(tokens.refresh_token));
			expect(renewed.status, await renewed.clone().text()).toBe(200);
			const next = (await renewed.json()) as { access_token: string; refresh_token: string };
			expect(next.refresh_token).not.toBe(tokens.refresh_token);
			// Still the same company, and the person's place in it is read again.
			expect((await call(next.access_token, "list_weeks")).isError ?? false).toBe(false);
			// Claude's own address down for a while, or not reachable at all, doesn't disconnect anyone.
			let last = next.refresh_token;
			for (const down of [() => new Response("busy", { status: 503 }), () => Promise.reject(new TypeError("Network connection lost."))]) {
				theirDocuments(down as () => Response);
				const again = await renew(last);
				expect(again.status, await again.clone().text()).toBe(200);
				last = ((await again.json()) as { refresh_token: string }).refresh_token;
			}
		},
		LONG,
	);

	it.each(["https://evil.example.test/oauth/client", "https://claude.ai.evil.example.test/oauth/x", "https://claude.ai/share/made-up", "http://claude.ai/oauth/x", "https://claude.ai:8443/oauth/x"])("never reads another address: %s", async (address) => {
		const a = await seedCompany();
		const person = await memberSignedIn(a, PRINCIPALS.builder, "builder");
		const asked = theirDocuments(claudesDocument);
		const response = await by(person, asking(address, CLAUDE_BACK));
		expect(asked).toEqual([]);
		expect(response.headers.get("location") ?? "").not.toContain("sig=");
	});

	it("never follows a redirect from an AI app's address", async () => {
		const a = await seedCompany();
		const person = await memberSignedIn(a, PRINCIPALS.builder, "builder");
		const moved = `${CLAUDE}-moved`;
		const asked = theirDocuments(() => new Response(null, { status: 302, headers: { location: "https://evil.example.test/" } }));
		const response = await by(person, asking(moved, CLAUDE_BACK));
		expect(asked.every((address) => address === moved)).toBe(true);
		expect(response.headers.get("location") ?? "").not.toContain("sig=");
	});

	it(
		"asks the person every time, even after a yes, and even when the app asks for no question",
		async () => {
			const a = await seedCompany();
			const person = await memberSignedIn(a, PRINCIPALS.builder, "builder");
			const app = await madeUpApp();
			const back = "https://ai-app.example.test/callback";
			await connectApp(person, app, back);
			for (const more of [{}, { prompt: "none" }, { prompt: "login" }, { max_age: "0" }]) {
				const location = new URL((await by(person, asking(app, back, more))).headers.get("location") ?? "", ORIGIN);
				expect(location.pathname).toBe("/app/connect");
				expect(location.searchParams.has("code")).toBe(false);
			}
		},
		LONG,
	);

	it(
		"agrees only for the company the page showed",
		async () => {
			const a = await seedCompany();
			const person = await memberSignedIn(a, PRINCIPALS.builder, "builder");
			const back = "https://ai-app.example.test/callback";
			const page = new URL((await by(person, asking(await madeUpApp(), back))).headers.get("location") ?? "", ORIGIN);
			const { page: word } = (await (await by(person, "/api/v1/me")).json()) as { page: string };
			const yes = { accept: true, oauth_query: page.search.slice(1) };
			expect((await by(person, "/api/auth/oauth2/consent", { body: yes })).status).toBe(409);
			// Another tab opens the person's other company.
			const b = await seedCompany();
			await companyInAuth(b);
			await asOwner(async (client) => {
				const { rows } = await client.query('select "userId" from auth.member where "organizationId" = $1', [a]);
				const user = rows[0]?.userId;
				await client.query("insert into members (company, principal, role, active, user_id) values ($1, 'builder:both', 'builder', true, $2)", [b, user]);
				await client.query('insert into auth.member ("id", "organizationId", "userId", "role", "createdAt") values ($1, $2, $3, $4, now())', [crypto.randomUUID(), b, user, "builder"]);
			});
			const picked = await by(person, "/api/auth/organization/set-active", { body: { organizationId: b } });
			expect(picked.status, await picked.clone().text()).toBe(200);
			const moved = { ...person, cookie: mergeCookies(person.cookie, picked) };
			expect((await by(moved, "/api/auth/oauth2/consent", { body: yes, headers: { "x-ledger-desk-page": word } })).status).toBe(409);
		},
		LONG,
	);

	it("refuses a page of another site, and a session in place of a token", async () => {
		const a = await seedCompany();
		const person = await memberSignedIn(a, PRINCIPALS.builder, "builder");
		const token = await connect(person);
		const body = JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: {} });
		const from = (headers: Record<string, string>) => ledgerDesk.fetch(new Request<unknown, IncomingRequestCfProperties>(MCP_URL, { method: "POST", body, headers: { "content-type": "application/json", accept: "application/json, text/event-stream", host: new URL(ORIGIN).host, ...headers } }), env);
		expect((await from({ authorization: `Bearer ${token}`, origin: "https://evil.example.test" })).status).toBe(403);
		expect((await from({ cookie: person.cookie })).status).toBe(401);
	});
});

describe("the connector's edges", () => {
	it(
		"spend by one supplier covers only that supplier, and says when there is none",
		async () => {
			const a = await seedCompany();
			await importTheWeek(a);
			const token = await connect(await memberSignedIn(a, PRINCIPALS.builder, "builder"));
			const line = LINES.find((one) => one.direction === "out");
			if (line === undefined) throw new Error("The made-up week has no payment out.");
			expect((await call(token, "get_week_status", { week: WEEK })).structuredContent).toMatchObject({ exportIn: true, stands: "The bank export is in. Waiting for the builder to say everything is sent." });
			const one = await call(token, "ask_books", { week: WEEK, by: "supplier", supplier: line.words.toLowerCase() });
			const same = LINES.filter((other) => other.direction === "out" && other.words.toLowerCase().includes(line.words.toLowerCase()));
			expect(((one.structuredContent?.groups ?? []) as { lines: string[] }[]).flatMap(({ lines }) => lines).sort()).toEqual(same.map(({ id }) => id).sort());
			const none = await call(token, "ask_books", { week: WEEK, by: "supplier", supplier: "no such words" });
			expect(none.structuredContent).toMatchObject({ total: "0.00", groups: [] });
		},
		LONG,
	);

	it(
		"a receipt link can't approve a week, an approval link can't add a receipt, and a removed builder's link stops",
		async () => {
			const a = await seedCompany();
			await importTheWeek(a);
			const token = await connect(await memberSignedIn(a, PRINCIPALS.builder, "builder"));
			const link = tokenOf(String((await call(token, "get_receipt_upload_link", { week: WEEK })).structuredContent?.link));
			const { signLink, verifyLink } = await import("../src/approval-link");
			expect(await verifyLink(env.APPROVAL_SECRET, link, Date.now())).toEqual({ ok: false, reason: "invalid" });
			const approval = await signLink(env.APPROVAL_SECRET, { purpose: "review_week", company: a, week: WEEK, approval: "made-up", reviewer: PRINCIPALS.reviewer, expires: Date.now() + 60_000 });
			const file = { fileName: "receipt.jpg", base64: base64Of(paperBytes("jpeg", "a-late-receipt")) };
			expect((await send("/api/v1/receipts", { body: { token: approval, ...file } })).status).toBe(403);
			await asOwner((client) => client.query("update members set active = false where company = $1 and principal = $2", [a, PRINCIPALS.builder]));
			const late = await send("/api/v1/receipts", { body: { token: link, ...file } });
			expect(((await late.json()) as { status: string }).status).toBe("refused");
		},
		LONG,
	);

	it(
		"a refused answer for a mistyped week makes no week",
		async () => {
			const a = await seedCompany();
			const token = await connect(await memberSignedIn(a, PRINCIPALS.builder, "builder"));
			expect((await call(token, "record_answer", { week: "2062-W51", question: "field:L01:site", notSure: true })).isError).toBe(true);
			expect((await call(token, "list_weeks")).structuredContent).toEqual({ weeks: [] });
			expect((await call(token, "get_week_status", { week: "2062-W51" })).isError).toBe(true);
		},
		LONG,
	);

	it(
		"each open question says what to ask, at most 30 are listed, and a viewer sees no bank line in them",
		async () => {
			const a = await seedCompany();
			const worker = await importTheWeek(a);
			script([{ call: "check_week" }, { say: "Checked." }]);
			await worker.start("Check this week.", `op-check-${a}`);
			type Listed = { open: number; questions: { id: string; asks: string; payment?: unknown }[] };
			const builder = await connect(await memberSignedIn(a, PRINCIPALS.builder, "builder"));
			const mine = (await call(builder, "list_open_questions", { week: WEEK })).structuredContent as unknown as Listed;
			expect(mine.questions).toHaveLength(Math.min(30, mine.open));
			expect(mine.questions.some(({ payment }) => payment !== undefined)).toBe(true);
			expect(mine.questions.find(({ id }) => id.endsWith(":category"))?.asks).toBe("What kind of cost is it?");
			await asOwner((client) => client.query("insert into members (company, principal, role, active) values ($1, 'viewer:made-up', 'viewer', true)", [a]));
			const viewer = await connect(await memberSignedIn(a, "viewer:made-up", "viewer"));
			const theirs = (await call(viewer, "list_open_questions", { week: WEEK })).structuredContent as unknown as Listed;
			expect(theirs.open).toBe(mine.open);
			expect(theirs.questions.every(({ payment }) => payment === undefined)).toBe(true);
		},
		LONG,
	);

	it(
		"while a review waits, the next step is the reviewer's, and the builder has nothing to do",
		async () => {
			const a = await seedCompany();
			await weekWaitingForReview(a);
			const next = async (role: "builder" | "reviewer") => String((await call(await connect(await memberSignedIn(a, PRINCIPALS[role], role)), "get_week_status", { week: WEEK })).structuredContent?.next);
			expect(await next("reviewer")).toContain("get_review_link");
			expect(await next("builder")).toContain("Our reviewer is looking at it");
		},
		LONG,
	);

	it(
		"the same receipt sent again under another name is found, not refused",
		async () => {
			const a = await seedCompany();
			await importTheWeek(a);
			const token = await connect(await memberSignedIn(a, PRINCIPALS.builder, "builder"));
			const link = tokenOf(String((await call(token, "get_receipt_upload_link", { week: WEEK })).structuredContent?.link));
			const base64 = base64Of(paperBytes("jpeg", "sent-twice"));
			const sent = async (fileName: string) => (await (await send("/api/v1/receipts", { body: { token: link, fileName, base64 } })).json()) as { status: string; duplicateOf?: unknown };
			const first = await sent("cement.jpg");
			expect(first.status).toBe("added");
			expect((await sent("cement.jpg")).status).toBe("added");
			const renamed = await sent("cement (1).jpg");
			expect(renamed.status).toBe("added");
			expect(renamed.duplicateOf).toBeTruthy();
		},
		LONG,
	);

	it(
		"a failure while listing reports never shows its own words",
		async () => {
			const a = await seedCompany();
			const token = await connect(await memberSignedIn(a, PRINCIPALS.builder, "builder"));
			const records = await import("../src/process/records");
			vi.spyOn(records, "processRecords").mockImplementation(() => ({ weeks: () => Promise.reject(new Error("permission denied for table processes")) }) as never);
			const reply = await ask(token, "resources/list");
			vi.restoreAllMocks();
			expect(reply.error?.message).toMatch(/Something went wrong at Ledger Desk/);
			expect(JSON.stringify(reply)).not.toContain("permission denied");
		},
		LONG,
	);
});
