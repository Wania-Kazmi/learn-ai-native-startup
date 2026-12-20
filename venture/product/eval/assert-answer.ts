// The code checks, as Promptfoo's assertion (promptfooconfig.yaml): the worker's answer comes in
// the provider's metadata, whole, so the checks see its status, its text and the tool's totals, with
// what the question used, which counts its tool calls.
import type { AssertionValueFunctionContext, GradingResult } from "promptfoo";
import type { Answer } from "../src/core.ts";
import type { ModelUsage } from "../src/usage.ts";
import { checkAnswer } from "./checks.ts";

export default function assertAnswer(_output: string, context: AssertionValueFunctionContext): GradingResult {
	const metadata = context.metadata as { answer?: Answer; usage?: Partial<ModelUsage> } | undefined;
	const answer = metadata?.answer;
	if (!answer) return { pass: false, score: 0, reason: "No answer came back from the eval's door." };
	const toolCalls = metadata.usage?.toolCalls;
	if (typeof toolCalls !== "number") return { pass: false, score: 0, reason: "No count of the tool calls came back from the eval's door." };
	const check = checkAnswer(String(context.vars.expected ?? ""), answer, toolCalls);
	return { pass: check.pass, score: check.pass ? 1 : 0, reason: check.reason };
}
