// How each worker handles a conversation, beyond the three failure tests of worker.spec.ts:
// questions queued behind one another, the turn limit, a filter left out, the same question ID
// twice, an ID it never saw, a question asked again after a kill, a model that keeps failing, a tool
// name the model gets wrong, a busy model service, another company's conversation, and an object
// whose name has no company. Then what only Pi does, and what both must share: the same instructions and the same
// words for the tool. Written by my co-founder from spec.md, sections 3 and 5: the first five
// before the worker code, the rest after the code review of 20 December 2026, each before its fix.
// The same tests run on both foundations, with recorded model answers.
import { abortAllDurableObjects, runInDurableObject } from "cloudflare:test";
import { exports } from "cloudflare:workers";
import { fauxAssistantMessage, fauxToolCall, type FauxResponseStep } from "@earendil-works/pi-ai/providers/faux";
import { getSystemMessageText } from "@earendil-works/pi-ai/utils/text";
import { ScriptedModel, assistantMessage, functionCall, modelResponder } from "@openai/agents/testing";
import { describe, expect, it } from "vitest";
import { MAX_TOOL_ROUNDS } from "../src/core";
import { recordedPi, useSdkModel } from "../src/recorded";

const OUT_OF_JOB = "I can only tell you how much was spent, from your records.";
const UNCHECKED = "I couldn't check that figure against your records, so I won't give it. Please ask again.";
const QUESTION = "What did we spend on cement and steel for House 2 last month?";
const OUTSIDE_THE_JOB = "Should I pay the steel supplier today?";
const HOUSE_2_CEMENT_IN_NOVEMBER = { from: "2026-11-01", to: "2026-11-30", house: "house-2", category: "5010" };
const ANSWER = "House 2 spent Rs 187,500.00 on cement and steel from 1 to 30 November 2026, in 3 payments.";
const ANSWERED = { status: "done", text: ANSWER, figuresChecked: true, toolTotals: ["187500.00"] };
const REFUSED = { status: "done", text: OUT_OF_JOB, figuresChecked: true, toolTotals: [] };
// What a failing model service might say. None of it may reach the builder.
const FAILURE = "The model service refused the request (request 42, key ending 7f3a).";
// What a busy one might say. A service that is overloaded may answer if asked again.
const BUSY = "The model service is overloaded. Try again later.";

const demoBuilder = (conversation: string) => `demo-builder/${conversation}`;

type Step =
	| { does: "call the tool"; name?: string; args?: Record<string, string | null> }
	| { does: "answer"; text: string }
	| { does: "fail" }
	| { does: "be busy" }
	| { does: "start an answer that never ends" };
const callTheTool: Step = { does: "call the tool" };

// What the model was sent at one call: its instructions, as the model gets them, and the words that
// describe the tool and each of its inputs.
type ToolWords = { name: string; description: string; inputs: Record<string, string | undefined> };
type Sent = { instructions: string; tool: ToolWords | undefined };
type ToolDefinition = { name: string; description?: string; parameters?: { properties?: Record<string, { description?: string }> } };

function wordsOf(tool: ToolDefinition | undefined): ToolWords | undefined {
	if (!tool) return undefined;
	const properties = tool.parameters?.properties ?? {};
	return {
		name: tool.name,
		description: tool.description ?? "",
		inputs: Object.fromEntries(Object.entries(properties).map(([input, schema]) => [input, schema.description])),
	};
}

interface Recorded {
	calls(): number;
	// What the model was sent at a call (the first call is 1).
	sent(call: number): Sent;
}

function recording(): Recorded & { keep(sent: Sent): void } {
	const kept: Sent[] = [];
	return {
		keep: (sent) => void kept.push(sent),
		calls: () => kept.length,
		sent(call) {
			const sent = kept[call - 1];
			if (!sent) throw new Error(`The model has no call ${call}: it was called ${kept.length} times.`);
			return sent;
		},
	};
}

// Holds the recorded model's first call until the test opens it, so a second call can be made while
// the first question is still being answered. The model only reads this flag: the test never waits
// on a promise a worker made.
type Gate = { open: boolean };

async function until(condition: () => boolean): Promise<void> {
	const deadline = Date.now() + 5_000;
	while (!condition()) {
		if (Date.now() > deadline) throw new Error("Waited 5 seconds for the recorded model.");
		await new Promise((resolve) => setTimeout(resolve, 5));
	}
}

// Long enough for a call to the worker to be saved, far longer than it takes.
const aMoment = () => new Promise((resolve) => setTimeout(resolve, 300));

interface Foundation {
	name: string;
	survivesKill: boolean;
	// Whether it asks a busy model service again, after a wait.
	retriesBusyModel: boolean;
	worker(objectName: string): {
		ask(question: string, operationId: string): Promise<unknown>;
		result(operationId: string): Promise<unknown>;
	};
	// Queues the recorded model's answers, in order, and keeps what it was sent at each call. With a
	// gate, the first call waits until the gate is open.
	record(steps: Step[], gate?: Gate): Recorded;
}

const pi: Foundation = {
	name: "Pi Durable",
	survivesKill: true,
	retriesBusyModel: true,
	worker: (objectName) => exports.PiWorker.getByName(objectName),
	record(steps, gate) {
		const model = recording();
		recordedPi.setResponses(
			steps.map((step, i): FauxResponseStep => async (context) => {
				// Pi sends the instructions and the tool list in a system message.
				const system = context.messages.find((message): message is Extract<typeof message, { role: "system" }> => message.role === "system");
				const tool = system?.toolsAdded?.find((added) => added.name === "sum_payments") as ToolDefinition | undefined;
				model.keep({ instructions: system ? getSystemMessageText(system) : "", tool: wordsOf(tool) });
				if (i === 0 && gate) await until(() => gate.open);
				switch (step.does) {
					case "call the tool":
						return fauxAssistantMessage([fauxToolCall(step.name ?? "sum_payments", step.args ?? HOUSE_2_CEMENT_IN_NOVEMBER)], {
							stopReason: "toolUse",
						});
					case "answer":
						return fauxAssistantMessage(step.text);
					case "fail":
						throw new Error(FAILURE);
					case "be busy":
						throw new Error(BUSY);
					default:
						return new Promise<never>(() => {});
				}
			}),
		);
		return model;
	},
};

const sdk: Foundation = {
	name: "OpenAI Agents SDK",
	survivesKill: false,
	retriesBusyModel: false,
	worker: (objectName) => exports.SdkWorker.getByName(objectName),
	record(steps, gate) {
		const model = recording();
		useSdkModel(
			new ScriptedModel(
				steps.map((step, i) =>
					modelResponder(async (call) => {
						// The SDK sends the instructions apart from the tool list.
						const tools = call.request.tools as unknown as ToolDefinition[];
						model.keep({ instructions: call.request.systemInstructions ?? "", tool: wordsOf(tools.find((t) => t.name === "sum_payments")) });
						if (i === 0 && gate) await until(() => gate.open);
						switch (step.does) {
							case "call the tool":
								return [functionCall(step.name ?? "sum_payments", step.args ?? HOUSE_2_CEMENT_IN_NOVEMBER, { callId: `call-${i + 1}` })];
							case "answer":
								return [assistantMessage(step.text)];
							case "fail":
								throw new Error(FAILURE);
							case "be busy":
								throw new Error(BUSY);
							default:
								return new Promise<never>(() => {});
						}
					}),
				),
			),
		);
		return model;
	},
};

// Makes a second call while the first call's first model call is held, then lets the first go on.
async function whileBusy<A, B>(model: Recorded, gate: Gate, first: () => Promise<A>, second: () => Promise<B>): Promise<[A, B]> {
	const firstAnswer = first();
	await until(() => model.calls() === 1);
	const secondAnswer = second();
	await aMoment();
	gate.open = true;
	return [await firstAnswer, await secondAnswer];
}

describe.each([pi, sdk])("$name", (f) => {
	it("answers questions one after another, in the order they came", async () => {
		const gate = { open: false };
		const model = f.record([callTheTool, { does: "answer", text: ANSWER }, { does: "answer", text: OUT_OF_JOB }], gate);
		const desk = f.worker(demoBuilder("queue"));
		const [first, second] = await whileBusy(
			model,
			gate,
			() => desk.ask(QUESTION, "op-queue-1"),
			() => desk.ask(OUTSIDE_THE_JOB, "op-queue-2"),
		);
		expect(first).toEqual(ANSWERED);
		expect(second).toEqual(REFUSED);
		expect(model.calls()).toBe(3);
	});

	it(`stops a question after ${MAX_TOOL_ROUNDS} tool rounds, and still answers the one queued behind it`, async () => {
		const gate = { open: false };
		const model = f.record([...Array.from({ length: MAX_TOOL_ROUNDS }, () => callTheTool), { does: "answer", text: OUT_OF_JOB }], gate);
		const desk = f.worker(demoBuilder("turn-limit"));
		const [first, second] = await whileBusy(
			model,
			gate,
			() => desk.ask(QUESTION, "op-limit-1"),
			() => desk.ask(OUTSIDE_THE_JOB, "op-limit-2"),
		);
		expect(first).toEqual({ status: "unanswered", reason: "turn_limit" });
		expect(second).toEqual(REFUSED);
		expect(model.calls()).toBe(MAX_TOOL_ROUNDS + 1);
	});

	// spec.md, section 3: a house or category left out means all of them. A model may also send null.
	it.each([
		["the category left out", "category-left-out", { from: "2026-11-01", to: "2026-11-30", house: "house-2" }, "346500.00", "Rs 346,500.00"],
		["the house null", "house-null", { from: "2026-11-01", to: "2026-11-30", house: null, category: "5010" }, "308500.00", "Rs 308,500.00"],
		["both left out", "both-left-out", { from: "2026-11-12", to: "2026-11-12" }, "157000.00", "Rs 157,000.00"],
	])("adds up every house or category when the model sends %s", async (_case, conversation, args, total, written) => {
		const text = `That came to ${written}.`;
		const model = f.record([{ does: "call the tool", args }, { does: "answer", text }]);
		const reply = await f.worker(demoBuilder(conversation)).ask("How much did we spend?", "op-filter");
		expect(reply).toEqual({ status: "done", text, figuresChecked: true, toolTotals: [total] });
		expect(model.calls()).toBe(2);
	});

	it("answers the same question ID once, however often it is sent", async () => {
		const model = f.record([callTheTool, { does: "answer", text: ANSWER }]);
		const desk = f.worker(demoBuilder("same-id"));
		expect(await desk.ask(QUESTION, "op-same")).toEqual(ANSWERED);
		expect(await desk.ask("A different question with the same ID", "op-same")).toEqual(ANSWERED);
		expect(await desk.result("op-same")).toEqual(ANSWERED);
		expect(model.calls()).toBe(2);
	});

	it("answers the same question ID once, even when it is sent again before the answer", async () => {
		const gate = { open: false };
		const model = f.record([callTheTool, { does: "answer", text: ANSWER }], gate);
		const desk = f.worker(demoBuilder("same-id-busy"));
		const [first, [again, waited]] = await whileBusy(
			model,
			gate,
			() => desk.ask(QUESTION, "op-busy"),
			() => Promise.all([desk.ask("A different question with the same ID", "op-busy"), desk.result("op-busy")]),
		);
		expect(first).toEqual(ANSWERED);
		expect(again).toEqual(ANSWERED);
		expect(waited).toEqual(ANSWERED);
		expect(model.calls()).toBe(2);
	});

	it("says it doesn't know a question ID it was never sent", async () => {
		expect(await f.worker(demoBuilder("never-asked")).result("op-never")).toEqual({ status: "unknown" });
	});

	// Pi keeps the question across a kill, so asking again with its ID gets the answer, from where the
	// run stopped. The SDK worker lost it, so it starts the question over: this time the recorded model
	// gives the figure without calling the tool, and the check replaces it.
	it(
		f.survivesKill
			? "after a kill, gives the same question ID its answer, from where it stopped"
			: "after a kill, starts the same question ID over, as it happened",
		async () => {
			const model = f.record([callTheTool, { does: "start an answer that never ends" }, { does: "answer", text: ANSWER }]);
			// The call that the kill cuts off. It never settles normally, so it isn't awaited.
			f.worker(demoBuilder("kill-again")).ask(QUESTION, "op-kill-again").catch(() => {});
			await until(() => model.calls() === 2);
			await abortAllDurableObjects();
			const again = await f.worker(demoBuilder("kill-again")).ask(QUESTION, "op-kill-again");
			expect(again).toEqual(f.survivesKill ? ANSWERED : { status: "done", text: UNCHECKED, figuresChecked: false, toolTotals: [] });
			expect(model.calls()).toBe(3);
		},
		30_000,
	);

	// The same reason word on both, and none of the failure's own words, which may name the service,
	// a request or a key.
	it("ends a question whose model fails with the reason model_error", async () => {
		const model = f.record([{ does: "fail" }]);
		const reply = await f.worker(demoBuilder("model-fails")).ask(QUESTION, "op-fails");
		expect(reply).toEqual({ status: "unanswered", reason: "model_error" });
		expect(model.calls()).toBe(1);
	});

	// Pi asks a busy model service again, after a wait, up to three times by default. The SDK asks
	// again only when it is told to, and this worker doesn't tell it: a difference of settings, which
	// the comparison must not count against the SDK.
	it(
		f.retriesBusyModel ? "asks a busy model service again, and answers" : "gives up on a busy model service, as it happened",
		async () => {
			const model = f.record([{ does: "be busy" }, callTheTool, { does: "answer", text: ANSWER }]);
			const reply = await f.worker(demoBuilder("busy-model")).ask(QUESTION, "op-busy-model");
			expect(reply).toEqual(f.retriesBusyModel ? ANSWERED : { status: "unanswered", reason: "model_error" });
			expect(model.calls()).toBe(f.retriesBusyModel ? 3 : 1);
		},
		30_000,
	);

	it("tells the model when it calls a tool that doesn't exist, and goes on", async () => {
		const model = f.record([{ does: "call the tool", name: "sum_payment" }, callTheTool, { does: "answer", text: ANSWER }]);
		expect(await f.worker(demoBuilder("wrong-tool")).ask(QUESTION, "op-wrong-tool")).toEqual(ANSWERED);
		expect(model.calls()).toBe(3);
	});

	it("tells another company's conversation nothing of demo-builder's records", async () => {
		const model = f.record([{ does: "answer", text: OUT_OF_JOB }]);
		expect(await f.worker("other-builder/instructions").ask(OUTSIDE_THE_JOB, "op-other")).toEqual(REFUSED);
		const { instructions, tool } = model.sent(1);
		expect(instructions).toContain("sum_payments");
		const words = JSON.stringify({ instructions, tool });
		for (const detail of ["house-1", "House 1", "1 October 2026", "30 November 2026", "Materials: cement and steel"]) {
			expect(words).not.toContain(detail);
		}
	});

	it("refuses a conversation whose name has no company", async () => {
		const model = f.record([{ does: "answer", text: OUT_OF_JOB }]);
		const refused = await f
			.worker("no-company")
			.ask(OUTSIDE_THE_JOB, "op-no-company")
			.then(
				() => undefined,
				(error: unknown) => error,
			);
		expect(refused).toBeInstanceOf(Error);
		expect((refused as Error).message).toBe('A conversation\'s name must be "<company>/<conversation>".');
		expect(model.calls()).toBe(0);
	});
});

describe("Pi Durable only", () => {
	// Pi can start a conversation's context afresh (a reset) or summarize its older part (a
	// compaction). Either way the older entries stay in storage, and a question asked before still has
	// its answer and its total.
	it("still finds a question and its total after the conversation is reset", async () => {
		const model = pi.record([callTheTool, { does: "answer", text: ANSWER }]);
		const desk = exports.PiWorker.getByName(demoBuilder("reset"));
		expect(await desk.ask(QUESTION, "op-reset")).toEqual(ANSWERED);
		await runInDurableObject(desk, async (worker) => {
			await worker.harness.session().reset();
		});
		expect(await desk.result("op-reset")).toEqual(ANSWERED);
		expect(await desk.ask(QUESTION, "op-reset")).toEqual(ANSWERED);
		expect(model.calls()).toBe(2);
	});

	// The worker reads Pi's transcript a page at a time. A question on a later page is still found,
	// with its total counted once.
	it("finds every question and its total in a long conversation", async () => {
		const questions = 60;
		const model = pi.record(Array.from({ length: questions }, (): Step[] => [callTheTool, { does: "answer", text: ANSWER }]).flat());
		const desk = exports.PiWorker.getByName(demoBuilder("long"));
		for (let i = 1; i <= questions; i++) expect(await desk.ask(QUESTION, `op-long-${i}`)).toEqual(ANSWERED);
		for (let i = 1; i <= questions; i++) expect(await desk.result(`op-long-${i}`)).toEqual(ANSWERED);
		expect(model.calls()).toBe(2 * questions);
	}, 60_000);
});

describe("Both foundations", () => {
	// spec.md, section 5: they share the same instructions. So the model gets the same text on both,
	// and the same words for the tool and each of its inputs.
	it("send the model the same instructions, and the same words for the tool", async () => {
		const onPi = pi.record([{ does: "answer", text: OUT_OF_JOB }]);
		expect(await pi.worker(demoBuilder("same-words")).ask(OUTSIDE_THE_JOB, "op-words")).toEqual(REFUSED);
		const onSdk = sdk.record([{ does: "answer", text: OUT_OF_JOB }]);
		expect(await sdk.worker(demoBuilder("same-words")).ask(OUTSIDE_THE_JOB, "op-words")).toEqual(REFUSED);
		expect(onPi.sent(1).instructions).toContain("sum_payments");
		expect(onSdk.sent(1).instructions).toBe(onPi.sent(1).instructions);
		expect(Object.keys(onPi.sent(1).tool?.inputs ?? {})).toEqual(["from", "to", "house", "category"]);
		expect(onSdk.sent(1).tool).toEqual(onPi.sent(1).tool);
	});
});
