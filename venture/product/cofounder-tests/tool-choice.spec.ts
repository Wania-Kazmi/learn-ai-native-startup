// The tool-choice eval's door (step 21, instruction 6), my co-founder's tests, on a recorded model: it
// offers the model what the connector serves, runs nothing, and stays shut unless opened.
import { fauxAssistantMessage, fauxToolCall } from "@earendil-works/pi-ai/providers/faux";
import { env } from "cloudflare:workers";
import { expect, it } from "vitest";
import cases from "../evals/tool-selection.jsonl?raw";
import worker from "../src/index";
import { recordedPi } from "../src/recorded";
import { CONNECTOR_TOOLS } from "../src/tools";
import { LONG } from "../test/helpers/worker";

const IncomingRequest = Request<unknown, IncomingRequestCfProperties>;

function choose(body: unknown, door: "open" | "closed" = "open"): Promise<Response> {
	const request = new IncomingRequest("http://127.0.0.1:8789/eval/choose", {
		method: "POST",
		headers: { "content-type": "application/json" },
		body: JSON.stringify(body),
	});
	return worker.fetch(request, { ...env, EVAL_DOOR: door });
}

it(
	"gives back the model's choice, and runs no tool",
	async () => {
		let offered = "";
		recordedPi.setResponses([
			(context) => {
				offered = JSON.stringify(context);
				return fauxAssistantMessage([fauxToolCall("get_week_status", { week: "2026-W51" })], { stopReason: "toolUse" });
			},
		]);
		const response = await choose({ request: "Where is my week?", before: "Which one?", today: "2026-12-29" });
		expect(response.status).toBe(200);
		expect(await response.json()).toMatchObject({ calls: [{ tool: "get_week_status", input: { week: "2026-W51" } }], text: "", usage: { modelCalls: 1 } });
		for (const { name } of CONNECTOR_TOOLS) expect(offered).toContain(name);
		expect(offered).toContain("written like 2026-W51");
	},
	LONG,
);

it("is shut unless the eval opens it, and refuses a field it doesn't know", async () => {
	expect((await choose({ request: "Hello", today: "2026-12-29" }, "closed")).status).toBe(404);
	expect((await choose({ request: "Hello", today: "2026-12-29", company: "x" })).status).toBe(400);
});

it("asks step 21's twenty requests and step 23's three: three need no tool, two are ambiguous, and every tool is expected somewhere", () => {
	const all = cases
		.trim()
		.split("\n")
		.map((line) => JSON.parse(line) as { kind: string; expect: string[] });
	expect(all).toHaveLength(20 + 3);
	expect(all.filter(({ kind }) => kind === "no tool").map((one) => one.expect)).toEqual([[], [], []]);
	expect(all.filter(({ kind }) => kind === "ambiguous")).toHaveLength(2);
	expect(new Set(all.flatMap((one) => one.expect))).toEqual(new Set(CONNECTOR_TOOLS.map(({ name }) => name)));
});
