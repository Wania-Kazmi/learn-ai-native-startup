// What long work needs of MCP itself (docs/long-work.md; spec.md, section 16): what a person's AI app says it can
// do, and how the methods beyond tools are served (./tasks.ts, ./events.ts). My co-founder's draft of 2 January
// 2027.
//
// - An app says with each request what it can do. It is never sent more than that: one that says nothing gets an
//   ordinary answer, or a code (./confirm.ts).
// - An app of an older protocol can say none of it, so it always gets those.
import { CLIENT_CAPABILITIES_META_KEY, CLIENT_INFO_META_KEY, type ServerContext } from "@modelcontextprotocol/server";

// The two extensions, by the names MCP gives them.
export const TASKS = "io.modelcontextprotocol/tasks";
export const EVENTS = "io.modelcontextprotocol/events";

export interface App {
	// It follows a job by itself.
	readonly tasks: boolean;
	// It can put a question to the person, with a box to tick, and ask them to open a page. The last is only logged:
	// every app gets a link in the answer itself (src/tools/for-people.ts).
	readonly form: boolean;
	readonly link: boolean;
}

export type Fields = Readonly<Record<string, unknown>>;
export const isFields = (given: unknown): given is Fields => typeof given === "object" && given !== null && !Array.isArray(given);

const saidIn = (ctx: ServerContext, key: string): Fields => {
	const said = (ctx.mcpReq.envelope as Fields | undefined)?.[key];
	return isFields(said) ? said : {};
};

export function appOf(ctx: ServerContext): App {
	const { extensions, elicitation } = saidIn(ctx, CLIENT_CAPABILITIES_META_KEY);
	const asks = isFields(elicitation) ? elicitation : undefined;
	return {
		tasks: isFields(extensions) && Object.hasOwn(extensions, TASKS),
		// An app that only says it can ask means a form, as MCP has it.
		form: asks !== undefined && (asks.form !== undefined || asks.url === undefined),
		link: asks?.url !== undefined,
	};
}

// The app's own name for itself, for the log: a few plain characters of whatever it sent.
export function appName(ctx: ServerContext): string {
	const { name } = saidIn(ctx, CLIENT_INFO_META_KEY);
	return (typeof name === "string" ? name.replace(/[^A-Za-z0-9 ._/-]/g, "").slice(0, 40) : "") || "unknown";
}

// Serves one of MCP's own methods beyond tools (src/mcp.ts): each call is logged as a tool's is, and a failure's own
// words never leave. What the work refuses, it throws as a ProtocolError.
export type Serve = (method: string, work: (params: Fields, app: App) => Promise<Fields>) => void;
