// The tests' way into the connector (spec.md, section 14): a made-up AI app that a made-up person
// connects to Ledger Desk, as Claude or ChatGPT does. It sends the person to the sign-in service, the
// person agrees, and the app gets a token for the company picked in their session. My co-founder's
// draft of 29 December 2026.
import { env } from "cloudflare:workers";
import ledgerDesk from "../../src/index";
import { asOwner } from "./db";
import { by, ORIGIN, type Person } from "./sign-in";

const IncomingRequest = Request<unknown, IncomingRequestCfProperties>;
export const MCP_URL = `${ORIGIN}/mcp`;
const REDIRECT = "https://ai-app.example.test/callback";

const base64url = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");

// A made-up AI app, known to the sign-in service: public, so it holds no secret.
export async function madeUpApp(): Promise<string> {
	const id = `made-up-app-${crypto.randomUUID()}`;
	await asOwner(async (client) => {
		await client.query(
			`insert into auth."oauthClient" ("id", "clientId", "name", "redirectUris", "tokenEndpointAuthMethod", "applicationType", "grantTypes", "responseTypes", "requirePKCE", "createdAt", "updatedAt")
			 values ($1, $1, 'Made-up AI app', $2, 'none', 'web', $3, $4, true, now(), now())`,
			[id, JSON.stringify([REDIRECT]), JSON.stringify(["authorization_code", "refresh_token"]), JSON.stringify(["code"])],
		);
	});
	// A real app is linked to the connector's address when Ledger Desk first reads its document. The
	// first public address read makes the address's own row.
	await ledgerDesk.fetch(new IncomingRequest(`${ORIGIN}/.well-known/oauth-protected-resource/mcp`), env);
	await asOwner((client) => client.query('insert into auth."oauthClientResource" ("id", "clientId", "resourceId", "createdAt") values ($1, $2, $3, now())', [crypto.randomUUID(), id, MCP_URL]));
	return id;
}

export interface Tokens {
	access_token: string;
	refresh_token?: string;
	expires_in: number;
}

// The person connects the app and agrees. The access token the app gets.
export const connect = async (person: Person): Promise<string> => (await connectApp(person, await madeUpApp(), REDIRECT)).access_token;

export async function connectApp(person: Person, app: string, redirect: string, scope = "ledger-desk"): Promise<Tokens> {
	const verifier = base64url(crypto.getRandomValues(new Uint8Array(32)));
	const challenge = base64url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))));
	const query = new URLSearchParams({
		response_type: "code",
		client_id: app,
		redirect_uri: redirect,
		scope,
		state: "made-up-state",
		code_challenge: challenge,
		code_challenge_method: "S256",
		resource: MCP_URL,
	});
	const asked = await by(person, `/api/auth/oauth2/authorize?${query}`);
	const page = asked.headers.get("location");
	if (page === null) throw new Error(`The app wasn't sent to the page that asks the person: ${asked.status} ${await asked.text()}`);
	const refused = new URL(page, ORIGIN).searchParams.get("error");
	if (refused !== null) throw new Error(`The app's request was refused: ${page}`);
	// The page shows the person the company picked in their session, and sends its word with their yes.
	const { page: word } = (await (await by(person, "/api/v1/me")).json()) as { page: string };
	const agreed = await by(person, "/api/auth/oauth2/consent", { body: { accept: true, oauth_query: new URL(page, ORIGIN).search.slice(1) }, headers: { "x-ledger-desk-page": word } });
	if (!agreed.ok) throw new Error(`The person couldn't agree: ${agreed.status} ${await agreed.text()}`);
	const code = new URL(((await agreed.json()) as { url: string }).url, ORIGIN).searchParams.get("code");
	if (code === null) throw new Error("Agreeing gave the app no code.");
	const form = new URLSearchParams({ grant_type: "authorization_code", code, client_id: app, redirect_uri: redirect, code_verifier: verifier, resource: MCP_URL });
	const given = await askForTokens(form, person.ip);
	if (!given.ok) throw new Error(`The app got no token: ${given.status} ${await given.text()}`);
	return (await given.json()) as Tokens;
}

// The app's own request to the sign-in service, as a form.
export function askForTokens(form: URLSearchParams, ip: string): Promise<Response> {
	return ledgerDesk.fetch(
		new IncomingRequest(`${ORIGIN}/api/auth/oauth2/token`, { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded", "cf-connecting-ip": ip }, body: form.toString() }),
		env,
	);
}

// One message to the connector, as an AI app sends it. No Origin: an AI app's server sends none.
export function post(token: string | undefined, method: string, params: Record<string, unknown> = {}): Promise<Response> {
	const headers = new Headers({ "content-type": "application/json", accept: "application/json, text/event-stream", host: new URL(ORIGIN).host });
	if (token !== undefined) headers.set("authorization", `Bearer ${token}`);
	return ledgerDesk.fetch(new IncomingRequest(MCP_URL, { method: "POST", headers, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }) }), env);
}

interface Reply<T> {
	result?: T;
	error?: { code: number; message: string };
}

// The connector's reply, whether it came as JSON or as one event of a stream.
export async function ask<T>(token: string, method: string, params: Record<string, unknown> = {}): Promise<Reply<T>> {
	const response = await post(token, method, params);
	const text = await response.text();
	if (!response.ok) throw new Error(`The connector answered ${response.status}: ${text}`);
	const data = text.startsWith("{") ? text : (text.split("\n").find((line) => line.startsWith("data:"))?.slice(5) ?? "");
	return JSON.parse(data) as Reply<T>;
}

export interface ToolResult {
	content: { type: string; text?: string }[];
	structuredContent?: Record<string, unknown>;
	isError?: boolean;
}

export interface ListedTool {
	name: string;
	description: string;
	inputSchema: { properties?: Record<string, unknown>; additionalProperties?: unknown };
	outputSchema?: unknown;
	annotations?: { readOnlyHint?: boolean; destructiveHint?: boolean };
	_meta?: { ui?: { resourceUri?: string; visibility?: string[] } };
}

export async function call(token: string, name: string, args: Record<string, unknown> = {}): Promise<ToolResult> {
	const reply = await ask<ToolResult>(token, "tools/call", { name, arguments: args });
	// A refusal comes as the tool's own error or as the protocol's: a test reads both the same way.
	if (reply.result === undefined) return { content: [{ type: "text", text: reply.error?.message ?? "" }], isError: true };
	return reply.result;
}

export const wordsOf = (result: ToolResult) => result.content.map((part) => part.text ?? "").join("\n");
