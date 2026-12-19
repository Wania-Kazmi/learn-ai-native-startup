// The two test models, into which each test writes its recorded model answers, so the tests need
// no key and no network, and cost nothing.
//
// The workers use these models only when their Worker runs with MODEL_MODE=recorded, which only
// vitest.config.mts sets. A test queues the answers the model gives, in order, with each
// foundation's own test model:
// - Pi Durable: recordedPi.setResponses([...]), pi-ai's test provider (fauxProvider);
// - the OpenAI Agents SDK: useSdkModel(new ScriptedModel([...])), the SDK's test model.
// The tests and the workers share this module, because they run in the same Workers isolate.
import { fauxProvider } from "@earendil-works/pi-ai/providers/faux";
import type { ScriptedModel } from "@openai/agents/testing";

export const recordedPi = fauxProvider({ provider: "recorded", models: [{ id: "recorded" }] });

let sdkModel: ScriptedModel | undefined;

export function useSdkModel(model: ScriptedModel): void {
	sdkModel = model;
}

export function recordedSdkModel(): ScriptedModel {
	if (!sdkModel) throw new Error("No recorded answers: the test must call useSdkModel() first.");
	return sdkModel;
}
