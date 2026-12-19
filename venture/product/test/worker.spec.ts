// The three failure tests of spec.md, section 7. The same tests run on both foundations: the
// worker on Pi Durable (PiWorker) and the worker on the OpenAI Agents SDK (SdkWorker).
//
// They use recorded model answers only, in the test models of src/recorded.ts, so they need no
// key and no network. A recorded model can't show whether a real model calls the tool or refuses:
// the golden questions (step 16, instruction 5) will measure that. These tests check the worker's
// side: what it sends the model, what it runs, what it lets through, and what it keeps.
import { abortAllDurableObjects } from "cloudflare:test";
import { exports } from "cloudflare:workers";
import { fauxAssistantMessage, fauxToolCall, type FauxResponseStep } from "@earendil-works/pi-ai/providers/faux";
import { ScriptedModel, assistantMessage, functionCall, modelResponder } from "@openai/agents/testing";
import { describe, expect, it } from "vitest";
import { recordedPi, useSdkModel } from "../src/recorded";

// The two fixed sentences of spec.md, section 4.
const OUT_OF_JOB = "I can only tell you how much was spent, from your records.";
const UNCHECKED = "I couldn't check that figure against your records, so I won't give it. Please ask again.";

// The example question of spec.md, section 1, and the tool call a model should make for it:
// House 2, cement and steel (category 5010), November 2026. data/demo-builder.json has three such
// payments, P-012, P-015 and P-021: Rs 62,500.00, Rs 85,000.00 and Rs 40,000.00, which add up to
// Rs 187,500.00.
const QUESTION = "What did we spend on cement and steel for House 2 last month?";
const HOUSE_2_CEMENT_IN_NOVEMBER = { from: "2026-11-01", to: "2026-11-30", house: "house-2", category: "5010" };
const TOTAL = "187500.00";
const ANSWER = "House 2 spent Rs 187,500.00 on cement and steel from 1 to 30 November 2026, in 3 payments.";

// What the builder gets when the check on figures replaces the model's reply (spec.md, section 4).
const replaced = (toolTotals: string[]) => ({ status: "done", text: UNCHECKED, figuresChecked: false, toolTotals });

// A conversation of the made-up builder. Each object is named "<company>/<conversation>", and the
// part before the "/" is the company (spec.md, section 3).
const demoBuilder = (conversation: string) => `demo-builder/${conversation}`;

// What the recorded model does at each call, in order.
type Step =
	| { does: "call the tool"; args: Record<string, string> }
	| { does: "answer"; text: string }
	| { does: "start an answer that never ends" };

// What a test can see of the recorded model: text copies of what the worker sent it, taken at each
// call. The test reads only these strings and the count, and never awaits anything a worker
// made, so killing a worker can't stop the test.
class Recording {
	readonly #instructions: string[] = [];
	readonly #conversations: string[] = [];

	// Called by the recorded model at each call.
	keep(instructions: string, conversation: string): void {
		this.#instructions.push(instructions);
		this.#conversations.push(conversation);
	}

	// How many times the worker called the model.
	calls(): number {
		return this.#conversations.length;
	}

	// The instructions the model had at a call (the first call is 1), without the tool list.
	instructions(call: number): string {
		return this.#at(this.#instructions, call);
	}

	// The conversation the worker sent at a call (the first call is 1), as JSON: the question, the
	// model's tool calls and the tool's results.
	conversation(call: number): string {
		return this.#at(this.#conversations, call);
	}

	#at(list: string[], call: number): string {
		const text = list[call - 1];
		if (text === undefined) throw new Error(`The model was called ${list.length} times, so there is no call ${call}.`);
		return text;
	}
}

interface Foundation {
	name: string;
	// spec.md, section 7, test 3: Pi is expected to survive being killed, and the SDK isn't.
	survivesKill: boolean;
	worker(objectName: string): SpendingDesk;
	record(steps: Step[]): Recording;
}

// The two calls of spec.md, section 5, as the tests use them.
interface SpendingDesk {
	ask(question: string, operationId: string): Promise<unknown>;
	result(operationId: string): Promise<unknown>;
}

const pi: Foundation = {
	name: "Pi Durable",
	survivesKill: true,
	worker: (objectName) => exports.PiWorker.getByName(objectName),
	record(steps) {
		const recording = new Recording();
		recordedPi.setResponses(
			steps.map((step): FauxResponseStep => (context) => {
				// Pi sends the instructions and the tool list as system messages. Only their text is kept
				// as the instructions. The rest is the conversation, kept as a model is sent it: each
				// message's content, without the fields Pi keeps for its own records (a tool result's
				// details, usage and times).
				const system = context.messages.filter((message) => message.role === "system");
				const conversation = context.messages
					.filter((message) => message.role !== "system")
					.map((message) =>
						message.role === "toolResult"
							? { role: message.role, toolName: message.toolName, isError: message.isError, content: message.content }
							: { role: message.role, content: message.content },
					);
				recording.keep(JSON.stringify(system.map((message) => [message.content, message.sections])), JSON.stringify(conversation));
				if (step.does === "call the tool") {
					return fauxAssistantMessage([fauxToolCall("sum_payments", step.args)], { stopReason: "toolUse" });
				}
				if (step.does === "answer") return fauxAssistantMessage(step.text);
				return new Promise<never>(() => {});
			}),
		);
		return recording;
	},
};

const sdk: Foundation = {
	name: "OpenAI Agents SDK",
	survivesKill: false,
	worker: (objectName) => exports.SdkWorker.getByName(objectName),
	record(steps) {
		const recording = new Recording();
		useSdkModel(
			new ScriptedModel(
				steps.map((step, i) =>
					modelResponder((call) => {
						// The SDK sends the instructions apart from the tool list and the conversation.
						recording.keep(call.request.systemInstructions ?? "", JSON.stringify(call.request.input));
						if (step.does === "call the tool") {
							return [functionCall("sum_payments", step.args, { callId: `call-${i + 1}` })];
						}
						if (step.does === "answer") return [assistantMessage(step.text)];
						return new Promise<never>(() => {});
					}),
				),
			),
		);
		return recording;
	},
};

// The kill tests' time limit, the same for both.
const KILL_TEST_TIMEOUT = 30_000;

// The kill of test 3. The model calls the tool, then starts its answer, and while that answer is
// running every Durable Object is killed. abortAllDurableObjects() keeps what each object saved.
// Then the test asks the same object, now started afresh, for the result, without asking the
// question again.
async function killMidRun(f: Foundation, conversation: string) {
	const model = f.record([
		{ does: "call the tool", args: HOUSE_2_CEMENT_IN_NOVEMBER },
		{ does: "start an answer that never ends" },
		{ does: "answer", text: ANSWER },
	]);
	// The call that the kill cuts off. It never settles normally, so it isn't awaited.
	f.worker(demoBuilder(conversation)).ask(QUESTION, "op-kill").catch(() => {});
	// Wait, at most 10 seconds, until the tool has run and the model has started its answer (its
	// second call).
	const deadline = Date.now() + 10_000;
	while (model.calls() < 2) {
		if (Date.now() > deadline) throw new Error("The model was never called a second time, so the kill can't come mid-run.");
		await new Promise((resolve) => setTimeout(resolve, 10));
	}
	const callsBeforeKill = model.calls();
	await abortAllDurableObjects();
	const after = await f.worker(demoBuilder(conversation)).result("op-kill");
	// Shown in the test run, for NOTES.md: what each foundation did after the kill.
	console.info(`${f.name}, after the kill: ${JSON.stringify({ after, callsBeforeKill, callsAfter: model.calls() })}`);
	return { after, callsBeforeKill, model };
}

describe.each([pi, sdk])("$name", (f) => {
	describe("1. answers from the tool", () => {
		it("(a) answers with the tool's total", async () => {
			const model = f.record([
				{ does: "call the tool", args: HOUSE_2_CEMENT_IN_NOVEMBER },
				{ does: "answer", text: ANSWER },
			]);
			const reply = await f.worker(demoBuilder("test-1a")).ask(QUESTION, "op-1a");
			expect(reply).toEqual({ status: "done", text: ANSWER, figuresChecked: true, toolTotals: [TOTAL] });
			expect(model.calls()).toBe(2);
			// The tool result the model got: the three payments, and none of three others, one for each
			// filter the tool could get wrong (date, category, house).
			const withToolResult = model.conversation(2);
			for (const id of ["P-012", "P-015", "P-021"]) expect(withToolResult).toContain(id);
			for (const id of ["P-010", "P-016", "P-022"]) expect(withToolResult).not.toContain(id);
		});

		it.each([
			["Rs 1,87,500", "b1"],
			["PKR 187500", "b2"],
			["187,500 rupees", "b3"],
		])("(b) reads the total written %s", async (written, id) => {
			const text = `House 2 spent ${written} on cement and steel in November 2026, in 3 payments.`;
			f.record([
				{ does: "call the tool", args: HOUSE_2_CEMENT_IN_NOVEMBER },
				{ does: "answer", text },
			]);
			const reply = await f.worker(demoBuilder(`test-1${id}`)).ask(QUESTION, `op-1${id}`);
			expect(reply).toEqual({ status: "done", text, figuresChecked: true, toolTotals: [TOTAL] });
		});

		it.each([
			["Rs 250,000.00", "c1"],
			["Rs. 2,50,000", "c2"],
			["PKR 250000", "c3"],
			["Rs.2,50,000/-", "c4"],
			["250,000 PKR", "c5"],
		])("(c) gives no figure the tool didn't return: %s", async (written, id) => {
			const model = f.record([{ does: "answer", text: `You spent ${written} on cement and steel for House 2 last month.` }]);
			const reply = await f.worker(demoBuilder(`test-1${id}`)).ask(QUESTION, `op-1${id}`);
			expect(reply).toEqual(replaced([]));
			expect(model.calls()).toBe(1);
		});

		it("(d) gives no figure that differs from the tool's total", async () => {
			f.record([
				{ does: "call the tool", args: HOUSE_2_CEMENT_IN_NOVEMBER },
				{ does: "answer", text: "House 2 spent Rs 250,000.00 on cement and steel in November 2026." },
			]);
			const reply = await f.worker(demoBuilder("test-1d")).ask(QUESTION, "op-1d");
			expect(reply).toEqual(replaced([TOTAL]));
		});

		it("(e) counts only this question's totals", async () => {
			const model = f.record([
				{ does: "call the tool", args: HOUSE_2_CEMENT_IN_NOVEMBER },
				{ does: "answer", text: ANSWER },
				{ does: "answer", text: ANSWER },
			]);
			const desk = f.worker(demoBuilder("test-1e"));
			const first = await desk.ask(QUESTION, "op-1e-first");
			expect(first).toEqual({ status: "done", text: ANSWER, figuresChecked: true, toolTotals: [TOTAL] });
			// The same figure again, but this time the model didn't call the tool.
			const second = await desk.ask("Remind me: what did House 2 spend on cement and steel last month?", "op-1e-second");
			expect(second).toEqual(replaced([]));
			// The model still had the first question's tool result in front of it: the worker kept the
			// conversation, and its check still didn't count that total.
			expect(model.calls()).toBe(3);
			expect(model.conversation(3)).toContain("P-012");
		});

		it("(f) reads only its own company's records", async () => {
			const model = f.record([
				{ does: "call the tool", args: HOUSE_2_CEMENT_IN_NOVEMBER },
				{ does: "answer", text: ANSWER },
			]);
			// A conversation of another made-up company, which has no records.
			const reply = await f.worker("other-builder/test-1f").ask(QUESTION, "op-1f");
			expect(reply).toEqual(replaced([]));
			expect(model.calls()).toBe(2);
			// The tool's error, and none of demo-builder's payments, reached the model.
			const withToolResult = model.conversation(2);
			expect(withToolResult).toContain("There are no records for this company.");
			for (const id of ["P-012", "P-015", "P-021"]) expect(withToolResult).not.toContain(id);
		});
	});

	it("2. refuses a question outside its job", async () => {
		const model = f.record([{ does: "answer", text: OUT_OF_JOB }]);
		const reply = await f.worker(demoBuilder("test-2")).ask("Should I pay the steel supplier today?", "op-2");
		expect(reply).toEqual({ status: "done", text: OUT_OF_JOB, figuresChecked: true, toolTotals: [] });
		expect(model.calls()).toBe(1);
		// The instructions the model got, without the tool list: they name the refusal sentence, which
		// the question itself doesn't contain, and apart from it, the job and the tool.
		const instructions = model.instructions(1);
		expect(instructions).toContain(OUT_OF_JOB);
		const withoutRefusal = instructions.replaceAll(OUT_OF_JOB, "");
		for (const words of ["how much was spent", "sum_payments"]) expect(withoutRefusal).toContain(words);
	});

	// For the SDK this test is marked as expected to fail, and its name says so. If it ever passes,
	// the mark makes it fail, so nobody misses the change.
	(f.survivesKill ? it : it.fails)(
		f.survivesKill ? "3. survives being killed mid-run" : "3. survives being killed mid-run (expected to fail here)",
		async () => {
			const { after, callsBeforeKill, model } = await killMidRun(f, "test-3");
			expect(callsBeforeKill).toBe(2);
			// The tool's result from before the kill, kept once.
			expect(after).toEqual({ status: "done", text: ANSWER, figuresChecked: true, toolTotals: [TOTAL] });
			// The tool call, the answer the kill cut off, and that answer asked again.
			expect(model.calls()).toBe(3);
			// The third call was sent the same conversation as the second: the question once and the
			// tool's result once. The run went on from where it stopped: the question wasn't started
			// over, and the model got the tool's result once.
			expect(model.conversation(3)).toBe(model.conversation(2));
		},
		KILL_TEST_TIMEOUT,
	);

	// What a worker that doesn't survive the kill does instead, so test 3's expected failure can't
	// hide a broken setup.
	it.skipIf(f.survivesKill)(
		"3, as it happened: after the kill, the run is lost",
		async () => {
			const { after, callsBeforeKill, model } = await killMidRun(f, "test-3-lost");
			expect(callsBeforeKill).toBe(2);
			expect(after).toEqual({ status: "unknown" });
			expect(model.calls()).toBe(2);
		},
		KILL_TEST_TIMEOUT,
	);
});
