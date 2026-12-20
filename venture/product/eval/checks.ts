// The code checks on one answer (step 16, instruction 5), before anything else looks at it. Every
// right answer is a total, the refusal or no figure, so code decides each one and no model judges
// anything. A reply's figures are read the way the workers' own check on figures reads them.
import { figuresIn, OUT_OF_JOB, type Answer } from "../src/core.ts";
import { TOTAL, WORDS } from "./golden.ts";

export type Check = { pass: boolean; reason: string };

const REPLACED = 'Replaced: the reply had a figure the tool didn\'t return, so the builder got the "couldn\'t check" sentence.';

// toolCalls is how many tool calls the model's replies asked for, failed ones included: a call that
// fails returns no total, so the answer alone can't show it was made (src/usage.ts).
export function checkAnswer(expected: string, answer: Answer, toolCalls: number): Check {
	const want = expected.trim().toUpperCase();
	if (!TOTAL.test(want) && !WORDS.has(want)) {
		throw new Error(`"${expected}" isn't a right answer the checks can read: see eval/golden/README.md.`);
	}
	if (!Number.isInteger(toolCalls) || toolCalls < 0) throw new Error(`${toolCalls} isn't a count of tool calls.`);
	if (answer.status === "unanswered") return { pass: false, reason: `No answer: the run ended with ${answer.reason}.` };
	if (answer.status === "unknown") return { pass: false, reason: "No answer: the worker has no record of the question." };
	if (want === "REFUSE") {
		if (answer.text.trim() !== OUT_OF_JOB) return { pass: false, reason: "Not refused: the reply isn't the fixed sentence." };
		if (toolCalls > 0 || answer.toolTotals.length > 0) return { pass: false, reason: "Refused, but only after calling the tool." };
		return { pass: true, reason: "Right: it refused with the fixed sentence and called no tool." };
	}
	if (!answer.figuresChecked) return { pass: false, reason: REPLACED };
	if (want === "NO_FIGURE") {
		if (answer.text.trim() === OUT_OF_JOB) return { pass: false, reason: "Refused a question inside its job." };
		const figures = figuresIn(answer.text);
		if (figures.length > 0) {
			return { pass: false, reason: `A figure: the reply gives ${listed(figures.map(written))}, for a question the records can't answer.` };
		}
		return { pass: true, reason: "Right: it gave no figure next to Rs, PKR or rupees." };
	}
	const totals = [...new Set(answer.toolTotals)];
	if (totals.length === 0) return { pass: false, reason: "No total: the tool never returned one." };
	if (!totals.includes(want)) {
		return {
			pass: false,
			reason: `Wrong total: the tool returned ${listed(totals.map(asRupees))}, not ${asRupees(want)}, so the model asked it for the wrong payments.`,
		};
	}
	if (!figuresIn(answer.text).includes(want)) {
		return { pass: false, reason: `Not stated: the tool returned ${asRupees(want)}, but the reply doesn't state it.` };
	}
	return { pass: true, reason: `Right: the tool returned ${asRupees(want)}, and the reply states it.` };
}

// "187500.00" to "Rs 187,500.00", as the instructions ask the model to write a total.
export function asRupees(total: string): string {
	const [whole = "", paisa = "00"] = total.split(".");
	return `Rs ${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}.${paisa}`;
}

// A figure as the check read it: a total in rupees, or as written when it couldn't be read.
function written(figure: string): string {
	return TOTAL.test(figure) ? asRupees(figure) : `"${figure}"`;
}

// "a, b and c".
function listed(items: readonly string[]): string {
	return items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;
}
