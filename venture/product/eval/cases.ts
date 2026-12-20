// Promptfoo's test cases (tests: file://eval/cases.ts in promptfooconfig.yaml), from my golden
// questions. It refuses to run while any right answer is missing.
import { readFileSync } from "node:fs";
import { parseCases, toTests, type PromptfooTest } from "./golden.ts";

export default function loadTests(): PromptfooTest[] {
	return toTests(parseCases(readFileSync(new URL("./golden/cases.jsonl", import.meta.url), "utf8")));
}
