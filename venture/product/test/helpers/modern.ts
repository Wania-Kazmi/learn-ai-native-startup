// The tests' way into the connector as an AI app of the newest protocol speaks (revision 2026-07-28; step 23,
// docs/long-work.md): every request says its own revision, which app it is and what that app can do.
// ./connect.ts speaks the older way, which says none of it. My co-founder's draft of 2 January 2027.
import { env } from "cloudflare:workers";
import ledgerDesk from "../../src/index";
import { MCP_URL, type ToolResult, wordsOf } from "./connect";
import { ORIGIN } from "./sign-in";
import { WEEK } from "./week";

const IncomingRequest = Request<unknown, IncomingRequestCfProperties>;
const REVISION = "2026-07-28";

// The two extensions step 23 uses, by the names MCP gives them.
export const TASKS = "io.modelcontextprotocol/tasks";
export const EVENTS = "io.modelcontextprotocol/events";

// What a made-up app says it can do, with each request.
export interface Can {
	extensions?: Record<string, object>;
	elicitation?: { form?: object; url?: object };
}
export const EVERYTHING: Can = { extensions: { [TASKS]: {}, [EVENTS]: {} }, elicitation: { form: {}, url: {} } };
export const NOTHING: Can = {};

export interface Answer<T> {
	status: number;
	result?: T;
	error?: { code: number; message: string; data?: unknown };
}

// One message, as such an app sends it. The name its header repeats is the tool's, the event's or the job's.
export async function modern<T>(token: string, method: string, params: Record<string, unknown> = {}, can: Can = EVERYTHING): Promise<Answer<T>> {
	const headers = new Headers({
		"content-type": "application/json",
		accept: "application/json, text/event-stream",
		host: new URL(ORIGIN).host,
		authorization: `Bearer ${token}`,
		"mcp-protocol-version": REVISION,
		"mcp-method": method,
	});
	const name = params.name ?? params.taskId;
	if (typeof name === "string") headers.set("mcp-name", name);
	const _meta = {
		"io.modelcontextprotocol/protocolVersion": REVISION,
		"io.modelcontextprotocol/clientInfo": { name: "made-up-ai-app", version: "1.0.0" },
		"io.modelcontextprotocol/clientCapabilities": can,
	};
	const body = JSON.stringify({ jsonrpc: "2.0", id: 1, method, params: { ...params, _meta } });
	const response = await ledgerDesk.fetch(new IncomingRequest(MCP_URL, { method: "POST", headers, body }), env);
	const text = await response.text();
	const data = text.startsWith("{") ? text : (text.split("\n").find((line) => line.startsWith("data:"))?.slice(5) ?? "{}");
	const { result, error } = JSON.parse(data) as { result?: T; error?: Answer<T>["error"] };
	return { status: response.status, ...(result === undefined ? {} : { result }), ...(error === undefined ? {} : { error }) };
}

// What a tool asks the person, through the app.
export interface Asked {
	method: string;
	params: {
		mode?: string;
		message: string;
		url?: string;
		requestedSchema?: { properties: Record<string, { type: string; title?: string; default?: unknown }>; required?: string[] };
	};
}

export interface ModernResult extends ToolResult {
	resultType?: string;
	// A question, and the seal the app sends back with the person's answer.
	inputRequests?: Record<string, Asked>;
	requestState?: string;
	// A job to follow.
	taskId?: string;
	status?: string;
	statusMessage?: string;
	createdAt?: string;
	lastUpdatedAt?: string;
	ttlMs?: number | null;
	pollIntervalMs?: number;
}

// What the app sends the second time: the seal as it came, and what the person did.
export interface Second {
	requestState?: string | undefined;
	inputResponses?: Record<string, { action: string; content?: Record<string, unknown> }>;
}

export async function callModern(token: string, name: string, args: Record<string, unknown> = {}, can: Can = EVERYTHING, second: Second = {}): Promise<ModernResult> {
	const answer = await modern<ModernResult>(token, "tools/call", { name, arguments: args, ...second }, can);
	// A refusal comes as the tool's own error or as the protocol's: a test reads both the same way.
	if (answer.result === undefined) return { content: [{ type: "text", text: answer.error?.message ?? "" }], isError: true };
	return answer.result;
}

// The one question a tool asked.
export function questionOf(asked: ModernResult): { key: string; asks: Asked } {
	const all = Object.entries(asked.inputRequests ?? {});
	const [first] = all;
	if (asked.resultType !== "input_required" || first === undefined || all.length > 1) throw new Error(`The tool didn't ask one question: ${JSON.stringify(asked)}`);
	return { key: first[0], asks: first[1] };
}

// What the person did with it: accepted it with every box ticked, or with none, or declined it, or closed it.
export function theyDid(asked: ModernResult, action: "accept" | "decline" | "cancel" = "accept", ticked = true): Second {
	const { key, asks } = questionOf(asked);
	const boxes = Object.keys(asks.params.requestedSchema?.properties ?? {});
	const content = Object.fromEntries(boxes.map((box) => [box, ticked]));
	return { requestState: asked.requestState, inputResponses: { [key]: { action, ...(action === "accept" ? { content } : {}) } } };
}

// A builder asks for a week's check and says yes: the two calls an app makes that can ask. What came back.
export async function startWithYes(token: string, week: string = WEEK, can: Can = EVERYTHING): Promise<ModernResult> {
	const asked = await callModern(token, "start_week_check", { week }, can);
	return callModern(token, "start_week_check", { week }, can, theyDid(asked));
}

// The code a tool gives back where the app can't ask, for the second of its two calls.
export function codeIn(asked: ToolResult): string {
	const code = asked.structuredContent?.confirmation;
	if (typeof code !== "string") throw new Error(`The tool gave no code: ${wordsOf(asked)}`);
	return code;
}

export interface Task {
	resultType?: string;
	taskId: string;
	status: string;
	statusMessage?: string;
	createdAt: string;
	lastUpdatedAt: string;
	ttlMs: number | null;
	pollIntervalMs?: number;
	result?: ToolResult & { resultType?: string };
}

export const jobAsked = (token: string, taskId: string, can: Can = EVERYTHING) => modern<Task>(token, "tasks/get", { taskId }, can);
