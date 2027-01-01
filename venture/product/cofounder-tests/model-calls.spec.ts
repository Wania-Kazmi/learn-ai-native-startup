// When a run of the week's check is made again without being counted (spec.md, section 11.1): only when the
// model never answered in it, and it cost nothing. My co-founder's tests, from the second look of 31 December
// 2026.
import { describe, expect, it } from "vitest";
import { callWithoutReply, cameToNothing, type ModelCall } from "../src/model-calls";

const call = (more: Partial<ModelCall>): ModelCall => ({ ...callWithoutReply("worker", "a-made-up-model", 0, "refused"), run: "check-1", ...more });

describe("a run that came to nothing", () => {
	it("is one in which every call failed, and none cost anything", () => {
		expect(cameToNothing([call({ stopReason: "error" }), call({ stopReason: "aborted" }), call({})], "check-1")).toBe(true);
		expect(cameToNothing([], "check-1")).toBe(true);
	});

	it("isn't one in which the model answered at least once", () => {
		expect(cameToNothing([call({ stopReason: "toolUse" }), call({ stopReason: "error" })], "check-1")).toBe(false);
	});

	it("isn't one whose failed call was charged for", () => {
		expect(cameToNothing([call({ stopReason: "error", costUsd: 0.01 })], "check-1")).toBe(false);
	});

	it("looks at no other run's calls", () => {
		expect(cameToNothing([call({ stopReason: "stop", run: "check-1.2" }), call({ stopReason: "error" })], "check-1")).toBe(true);
	});
});
