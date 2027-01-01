// The eval's door (step 16, instruction 5): how npm run eval asks the two workers the golden
// questions, through a local dev server on my Mac. It stays shut unless that dev server opens it
// (EVAL_DOOR=open, which only eval/run.ts and evals/tool-selection.ts set). Open, it still answers only
// requests made to this computer, never a web page's, and asks only the made-up builder. The customer
// door, with sign-in, is step 20's.
import { createModels } from "@earendil-works/pi-ai/models";
import { createAI } from "agents/models/pi-ai";
import { exports } from "cloudflare:workers";
import { z } from "zod";
import type { Answer } from "./core";
import { connectorInput, INSTRUCTIONS } from "./mcp";
import { recordedPi } from "./recorded";
import { CONNECTOR_TOOLS } from "./tools";
import { Meter, type ModelUsage } from "./usage";

const LOCAL_HOSTS = new Set(["127.0.0.1", "localhost", "[::1]"]);

// One golden question for one worker, in a conversation of the made-up builder.
const Question = z.strictObject({
	worker: z.enum(["pi", "sdk"]),
	conversation: z
		.string()
		.regex(/^demo-builder\/[\w.-]{1,100}$/, 'The conversation must be "demo-builder/<name>": the eval asks only the made-up builder.'),
	question: z
		.string()
		.max(2000)
		.refine((question) => question.trim() !== "", "The question is empty."),
	operationId: z.string().min(1).max(200),
});

// One request a customer might type, for the connector's tool list (step 21, instruction 6): which tool
// does the model pick? `before` is what the AI app said just before, and `today` fixes the date.
const Choice = z.strictObject({
	request: z.string().min(1).max(2000),
	before: z.string().min(1).max(2000).optional(),
	today: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

// A response if the request is the eval's, or undefined, for the Worker's usual "Not found".
export async function evalDoor(request: Request, env: Env): Promise<Response | undefined> {
	if (env.EVAL_DOOR !== "open") return undefined;
	const url = new URL(request.url);
	if (!LOCAL_HOSTS.has(url.hostname)) return undefined;
	if (!["/eval/health", "/eval/ask", "/eval/choose"].includes(url.pathname)) return undefined;
	// A browser names the page a request comes from. The eval asks from Node, which names none, so a
	// web page open while the eval runs can't spend model money through the door.
	if (request.headers.has("origin")) return new Response("The eval's door takes no request from a web page.", { status: 403 });
	// The health check names the models, and whether they are the live ones or the recorded test
	// answers, so npm run eval can check them before it asks anything.
	if (url.pathname === "/eval/health") return Response.json({ modelMode: env.MODEL_MODE, piModel: env.PI_MODEL, sdkModel: env.SDK_MODEL });
	if (request.method !== "POST") return new Response("Ask with POST.", { status: 405, headers: { allow: "POST" } });
	if (!(request.headers.get("content-type") ?? "").startsWith("application/json")) {
		return new Response("Send the question as JSON.", { status: 415 });
	}
	let body: unknown;
	try {
		body = await request.json();
	} catch {
		return new Response("The body isn't JSON.", { status: 400 });
	}
	if (url.pathname === "/eval/choose") {
		const asked = Choice.safeParse(body);
		if (!asked.success) return new Response(z.prettifyError(asked.error), { status: 400 });
		return choose(asked.data, env);
	}
	const parsed = Question.safeParse(body);
	if (!parsed.success) return new Response(z.prettifyError(parsed.error), { status: 400 });
	const { worker, conversation, question, operationId } = parsed.data;
	if (worker === "pi") {
		const desk = exports.PiWorker.getByName(conversation);
		return answered(await desk.ask(question, operationId), await desk.usage(operationId));
	}
	const desk = exports.SdkWorker.getByName(conversation);
	return answered(await desk.ask(question, operationId), await desk.usage(operationId));
}

// One model call with the tools and instructions the connector serves. No tool runs and no record is
// read: only the choice comes back.
async function choose({ request, before, today }: z.infer<typeof Choice>, env: Env): Promise<Response> {
	const models = createModels();
	const ai = env.MODEL_MODE === "recorded" ? undefined : createAI({ binding: env.AI });
	models.setProvider(ai === undefined ? recordedPi.provider : ai.provider);
	const model = ai === undefined ? recordedPi.getModel() : ai(env.PI_MODEL);
	const timestamp = Date.now();
	const nothing = { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 };
	const earlier =
		before === undefined
			? []
			: [
					{ role: "user" as const, content: "Let's go through my open questions.", timestamp },
					{
						role: "assistant" as const,
						content: [{ type: "text" as const, text: before }],
						api: model.api,
						provider: model.provider,
						model: model.id,
						usage: { ...nothing, totalTokens: 0, cost: { ...nothing, total: 0 } },
						stopReason: "stop" as const,
						timestamp,
					},
				];
	const reply = await models.complete(model, {
		systemPrompt: `You are a helpful assistant in a chat app. Today is ${today}. The user has connected Ledger Desk, whose instructions are: ${INSTRUCTIONS}`,
		tools: CONNECTOR_TOOLS.map((tool) => {
			const { $schema: _schema, ...parameters } = z.toJSONSchema(connectorInput(tool), { io: "input" }) as Record<string, unknown>;
			return { name: tool.name, description: tool.description, parameters };
		}),
		messages: [...earlier, { role: "user" as const, content: request, timestamp }],
	});
	if (reply.stopReason === "error" || reply.stopReason === "aborted") {
		return new Response(`The model gave no answer: ${reply.errorMessage ?? reply.stopReason}`, { status: 502 });
	}
	const meter = new Meter();
	meter.recordReply(reply);
	return Response.json({
		calls: reply.content.flatMap((part) => (part.type === "toolCall" ? [{ tool: part.name, input: part.arguments }] : [])),
		text: reply.content.flatMap((part) => (part.type === "text" ? [part.text] : [])).join(""),
		usage: meter.usage(),
	});
}

function answered(answer: Answer, usage: ModelUsage): Response {
	return Response.json({ answer, usage });
}
