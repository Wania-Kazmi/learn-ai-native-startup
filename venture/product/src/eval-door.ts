// The eval's door (step 16, instruction 5): how npm run eval asks the two workers the golden
// questions, through a local dev server on my Mac. It stays shut unless that dev server opens it
// (EVAL_DOOR=open, which only eval/run.ts sets). Open, it still answers only requests made to this
// computer, never a web page's, and asks only the made-up builder. The customer door, with sign-in,
// is step 20's.
import { exports } from "cloudflare:workers";
import { z } from "zod";
import type { Answer } from "./core";
import type { ModelUsage } from "./usage";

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

// A response if the request is the eval's, or undefined, for the Worker's usual "Not found".
export async function evalDoor(request: Request, env: Env): Promise<Response | undefined> {
	if (env.EVAL_DOOR !== "open") return undefined;
	const url = new URL(request.url);
	if (!LOCAL_HOSTS.has(url.hostname)) return undefined;
	if (url.pathname !== "/eval/health" && url.pathname !== "/eval/ask") return undefined;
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

function answered(answer: Answer, usage: ModelUsage): Response {
	return Response.json({ answer, usage });
}
