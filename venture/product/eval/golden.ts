// The golden questions' file, eval/golden/cases.jsonl, in the style of step 6's golden set: one
// question per line, with its kind, a note on what it needs from the records, and the right answer.
// I write every right answer myself (golden/README.md), and the eval refuses to run while any is
// missing. Plain code with no file access, so the tests run it too.

export type GoldenCase = {
	id: string;
	kind: "common" | "awkward" | "costly";
	question: string; // what the builder asks, word for word; the worker gets only this
	about: string; // what the question needs from the records, for whoever writes the right answer
	expected: string; // a total such as 12345.00, REFUSE or NO_FIGURE, written by me
	unsure?: boolean; // true when I wasn't sure of my answer: my accountant checks these first
};

const KINDS = new Set(["common", "awkward", "costly"]);

// A total in rupees, as the tool returns it: digits, a point and two digits, with no leading zero.
export const TOTAL = /^(?:0|[1-9]\d*)\.\d{2}$/;
// Refuse with the fixed sentence, or give no figure next to Rs, PKR or rupees.
export const WORDS = new Set(["REFUSE", "NO_FIGURE"]);

const FILE = "eval/golden/cases.jsonl";

// Reads and checks every line. A broken line stops the eval with its line number, instead of
// quietly measuring the wrong thing.
export function parseCases(text: string): GoldenCase[] {
	const cases: GoldenCase[] = [];
	const ids = new Set<string>();
	text.split("\n").forEach((line, i) => {
		if (line.trim() === "") return;
		const where = `${FILE} line ${i + 1}`;
		let parsed: unknown;
		try {
			parsed = JSON.parse(line);
		} catch {
			throw new Error(`${where} isn't valid JSON`);
		}
		if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) throw new Error(`${where} isn't a JSON object`);
		const c = parsed as Record<string, unknown>;
		if (typeof c.id !== "string" || c.id === "") throw new Error(`${where} has no id`);
		if (ids.has(c.id)) throw new Error(`${where}: id ${c.id} is used twice`);
		ids.add(c.id);
		if (typeof c.kind !== "string" || !KINDS.has(c.kind)) throw new Error(`${where}: kind must be common, awkward or costly`);
		if (typeof c.question !== "string" || c.question.trim() === "") throw new Error(`${where} has no question`);
		if (typeof c.about !== "string") throw new Error(`${where}: about must be text`);
		if (typeof c.expected !== "string") throw new Error(`${where}: expected must be text`);
		if (c.unsure !== undefined && typeof c.unsure !== "boolean") throw new Error(`${where}: unsure must be true or false`);
		const expected = c.expected.trim().toUpperCase();
		if (expected !== "" && !TOTAL.test(expected) && !WORDS.has(expected)) {
			throw new Error(`${where}: expected "${c.expected}" isn't a total such as 12345.00, REFUSE or NO_FIGURE (see eval/golden/README.md)`);
		}
		cases.push({
			id: c.id,
			kind: c.kind as GoldenCase["kind"],
			question: c.question,
			about: c.about,
			expected,
			...(c.unsure === undefined ? {} : { unsure: c.unsure }),
		});
	});
	return cases;
}

// The questions whose right answer I haven't written yet.
export function unanswered(cases: readonly GoldenCase[]): string[] {
	return cases.filter((c) => c.expected === "").map((c) => c.id);
}

// What Promptfoo needs for one question: the values for the prompt and the checks, a name, and
// labels it can group by.
export type PromptfooTest = {
	description: string;
	vars: { case_id: string; question: string; expected: string };
	metadata: { case_id: string; kind: string };
};

export function toTests(cases: readonly GoldenCase[]): PromptfooTest[] {
	const missing = unanswered(cases);
	if (missing.length > 0) {
		throw new Error(
			`${missing.length} golden question(s) have no right answer yet: ${missing.join(", ")}. ` +
				`I write every right answer in ${FILE} before the eval runs (eval/golden/README.md).`,
		);
	}
	return cases.map((c) => ({
		description: `${c.id} (${c.kind}): ${c.question}`,
		vars: { case_id: c.id, question: c.question, expected: c.expected },
		metadata: { case_id: c.id, kind: c.kind },
	}));
}
