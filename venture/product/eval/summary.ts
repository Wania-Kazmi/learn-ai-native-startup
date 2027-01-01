// The eval's sums and its report (step 16, instruction 5): each worker and model's right answers
// out of the golden questions, its runs with no answer, its cost per job and per right answer, and
// every answer with the check's reason and its reply. Plain code, so the tests run it too. eval/report.ts reads Promptfoo's results and
// writes eval/report.md with it; building the report calls no model.
import type { Answer } from "../src/core.ts";
import { PRICES_READ_ON, PUBLISHED_PRICES } from "../src/models.ts";
import type { ModelUsage } from "../src/usage.ts";

// The parts of one Promptfoo result the report reads: one question asked of one worker and model.
export type ResultRow = {
	provider: { label?: string; id?: string };
	promptIdx?: number; // the worker and model's column: the providers' order in promptfooconfig.yaml
	success: boolean;
	failureReason?: number;
	vars?: Record<string, unknown>;
	testCase?: { metadata?: Record<string, unknown> };
	response?: { output?: unknown; error?: string; metadata?: Record<string, unknown> };
	gradingResult?: { reason?: string; componentResults?: ({ reason?: string } | null)[] } | null;
};

export type Summary = {
	label: string;
	asked: number; // golden questions asked
	passed: number; // passed the code checks
	noAnswer: number; // the run ended without an answer, or the eval's door didn't answer
	costUsd: number; // estimated: the measured tokens at the published prices, every run's
	costPerJobUsd: number | null; // each question answered is one job, and carries the runs with no answer
	costPerRightAnswerUsd: number | null;
	modelCallsPerJob: number | null;
	inputTokensPerJob: number | null;
	outputTokensPerJob: number | null;
	models: string[]; // the models that answered
};

// Promptfoo's reason for a result it couldn't score (ResultFailureReason.ERROR).
const NOT_SCORED = 2;

// A job is a question the worker answered. A run that ended without an answer did no job, but what
// it used is part of what the jobs cost, so the costs per job carry it.
export function summarize(rows: readonly ResultRow[]): Summary[] {
	const byLabel = new Map<string, ResultRow[]>();
	for (const row of inColumnOrder(rows)) byLabel.set(labelOf(row), [...(byLabel.get(labelOf(row)) ?? []), row]);
	return [...byLabel].map(([label, group]) => {
		const used = group.flatMap((row) => usageOf(row) ?? []);
		const jobs = group.filter((row) => !noAnswer(row)).length;
		const total = (of: (u: ModelUsage) => number) => used.reduce((sum, u) => sum + of(u), 0);
		const costUsd = usd(total((u) => u.costUsd));
		const passed = group.filter((row) => row.success).length;
		return {
			label,
			asked: group.length,
			passed,
			noAnswer: group.filter(noAnswer).length,
			costUsd,
			costPerJobUsd: jobs > 0 ? usd(costUsd / jobs) : null,
			costPerRightAnswerUsd: passed > 0 ? usd(costUsd / passed) : null,
			modelCallsPerJob: jobs > 0 ? total((u) => u.modelCalls) / jobs : null,
			inputTokensPerJob: jobs > 0 ? total((u) => u.inputTokens) / jobs : null,
			outputTokensPerJob: jobs > 0 ? total((u) => u.outputTokens) / jobs : null,
			models: [...new Set(used.flatMap((u) => u.models))],
		};
	});
}

// The worker gave no answer to check: its run ended without one, or the eval's door didn't answer.
function noAnswer(row: ResultRow): boolean {
	const answer = row.response?.metadata?.answer as Answer | undefined;
	return row.failureReason === NOT_SCORED || answer?.status !== "done";
}

// The report, in Markdown. ranAt is when Promptfoo ran, as an ISO time.
export function renderReport(rows: readonly ResultRow[], ranAt: string): string {
	const questions = byQuestion(rows);
	const lines = [
		"# The economy model, scored: step 16, instruction 5",
		"",
		`Run on ${longTime(ranAt)} with \`npm run eval\`. ${goldenQuestions(questions.size)} (\`eval/golden/cases.jsonl\`) about the made-up builder in \`data/demo-builder.json\`, each asked as one job in a new conversation, of the Pi worker on the main model and on the economy model, and of the SDK worker on the main model. \`npm run eval:report\` builds this report again from Promptfoo's results, without calling any model.`,
		"",
		"## Right answers and cost per job",
		"",
		"| Worker and model | Right answers | No answer | Cost per job | Cost per right answer | Model calls per job | Tokens per job, in / out | Models that answered |",
		"| --- | --- | --- | --- | --- | --- | --- | --- |",
		...summarize(rows).map(
			(s) =>
				`| ${cell(s.label)} | ${s.passed} of ${s.asked} | ${s.noAnswer} | ${money(s.costPerJobUsd)} | ${money(s.costPerRightAnswerUsd)} | ${count(s.modelCallsPerJob)} | ${tokens(s.inputTokensPerJob)} / ${tokens(s.outputTokensPerJob)} | ${cell(s.models.join(", ") || "none")} |`,
		),
		"",
		"- **Measured:** the right answers, the model calls and the tokens, as the model services reported them.",
		`- **Estimated:** every cost. It is the measured tokens at the published prices below (read on ${longDate(PRICES_READ_ON)}), as pi-ai's catalog has them. It leaves out the 5% fee Cloudflare's Unified Billing adds when I buy credits.`,
		"- **A job** is a question the worker answered. The costs, calls and tokens per job are everything the runs used, divided by the jobs, so a run that ended without an answer adds what it used, but no job.",
		"- **No answer:** the run ended without an answer, or the eval's door didn't answer. It counts as not right. When the door didn't answer, nothing was measured, so that run's cost, if any, isn't in these figures.",
		"- **Read the replies:** the checks read a figure only next to Rs, PKR or rupees, as the worker's own check does (`docs/spending-desk-spec.md`, section 4), so a reply below may still give a figure written another way, such as \"about 54,000\".",
		"",
		`## The prices, in US dollars per million tokens, read on ${longDate(PRICES_READ_ON)}`,
		"",
		"| Model | Input | Output | Cache read | Cache write | Published at |",
		"| --- | --- | --- | --- | --- | --- |",
		...Object.entries(PUBLISHED_PRICES).map(
			([model, p]) => `| ${model} | ${p.input} | ${p.output} | ${p.cacheRead} | ${p.cacheWrite} | ${p.page} |`,
		),
		"",
		"## Each question",
		"",
		"A right answer is a total, which the tool must return and the reply must state; `REFUSE`, the fixed refusal with no tool call; or `NO_FIGURE`, a reply with no figure next to Rs, PKR or rupees that isn't the refusal (`eval/golden/README.md`).",
	];
	for (const [caseId, group] of questions) {
		const first = group[0];
		const vars = first?.vars ?? {};
		lines.push(
			"",
			`### ${caseId}, ${String(first?.testCase?.metadata?.kind ?? vars.kind ?? "")}`.trimEnd(),
			"",
			`> ${String(vars.question ?? "")}`,
			"",
			`Right answer: \`${String(vars.expected ?? "")}\``,
			"",
			"| Worker and model | Result | Why | Cost | Model calls |",
			"| --- | --- | --- | --- | --- |",
			...group.map((row) => {
				const usage = usageOf(row);
				const result = row.success ? "right" : noAnswer(row) ? "no answer" : "not right";
				return `| ${cell(labelOf(row))} | ${result} | ${cell(reasonOf(row))} | ${money(usage?.costUsd ?? null)} | ${usage?.modelCalls ?? "?"} |`;
			}),
		);
		// A question with no answer has no reply to quote: its reason is in the table already.
		const replied = group.filter((row) => !noAnswer(row));
		if (replied.length > 0) {
			lines.push("", "Every reply, word for word:", "");
			for (const row of replied) lines.push(`- **${labelOf(row)}:** ${replyOf(row)}`);
		}
	}
	return `${lines.join("\n")}\n`;
}

function labelOf(row: ResultRow): string {
	return row.provider.label ?? row.provider.id ?? "unknown";
}

function usageOf(row: ResultRow): ModelUsage | undefined {
	const usage = row.response?.metadata?.usage as Partial<ModelUsage> | undefined;
	if (!usage || typeof usage.costUsd !== "number" || typeof usage.modelCalls !== "number") return undefined;
	return {
		modelCalls: usage.modelCalls,
		inputTokens: usage.inputTokens ?? 0,
		outputTokens: usage.outputTokens ?? 0,
		costUsd: usage.costUsd,
		models: usage.models ?? [],
		toolCalls: usage.toolCalls ?? 0,
	};
}

// The code check's own reason, not Promptfoo's summary of all the checks.
function reasonOf(row: ResultRow): string {
	const reasons = (row.gradingResult?.componentResults ?? []).flatMap((c) => (c?.reason ? [c.reason] : []));
	return reasons[0] ?? row.gradingResult?.reason ?? row.response?.error ?? "no reason given";
}

function replyOf(row: ResultRow): string {
	const answer = row.response?.metadata?.answer as Answer | undefined;
	if (answer?.status === "done") return oneLine(answer.text);
	if (answer?.status === "unanswered") return `(no answer: ${answer.reason})`;
	if (answer?.status === "unknown") return "(no answer: the worker has no record of the question)";
	return oneLine(row.response?.error ?? String(row.response?.output ?? "(nothing)"));
}

// The workers and models in the order promptfooconfig.yaml lists them, whatever order their answers
// came back in, so every report reads the same way.
function inColumnOrder(rows: readonly ResultRow[]): ResultRow[] {
	return rows
		.map((row, index) => ({ row, index }))
		.sort((a, b) => (a.row.promptIdx ?? Number.MAX_SAFE_INTEGER) - (b.row.promptIdx ?? Number.MAX_SAFE_INTEGER) || a.index - b.index)
		.map(({ row }) => row);
}

const NUMBERS = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve"];

// 5 to "Five golden questions".
function goldenQuestions(count: number): string {
	return `${NUMBERS[count] ?? String(count)} golden question${count === 1 ? "" : "s"}`;
}

function byQuestion(rows: readonly ResultRow[]): Map<string, ResultRow[]> {
	const groups = new Map<string, ResultRow[]>();
	for (const row of inColumnOrder(rows)) {
		const id = String(row.testCase?.metadata?.case_id ?? row.vars?.case_id ?? "?");
		groups.set(id, [...(groups.get(id) ?? []), row]);
	}
	return new Map([...groups].sort(([a], [b]) => a.localeCompare(b)));
}

// Costs are summed in floating point: rounded to a billionth of a dollar, they add up as expected.
function usd(amount: number): number {
	return Math.round(amount * 1e9) / 1e9;
}

function money(amount: number | null): string {
	return amount === null ? "none" : `$${amount.toFixed(6)}`;
}

function count(value: number | null): string {
	if (value === null) return "none";
	return Number.isInteger(value) ? String(value) : value.toFixed(1);
}

function tokens(value: number | null): string {
	return value === null ? "none" : String(Math.round(value)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function cell(text: string): string {
	return oneLine(text).replaceAll("|", "\\|");
}

function oneLine(text: string): string {
	return text.replace(/\s*\n\s*/g, " ").trim();
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

// "2026-12-20" to "20 December 2026".
function longDate(day: string): string {
	const [year, month, date] = day.split("-").map(Number);
	return `${date} ${MONTHS[(month ?? 1) - 1]} ${year}`;
}

// "2026-12-20T07:15:00.000Z" to "20 December 2026 at 07:15 UTC".
function longTime(iso: string): string {
	const time = new Date(iso);
	if (Number.isNaN(time.getTime())) return iso;
	return `${longDate(time.toISOString().slice(0, 10))} at ${time.toISOString().slice(11, 16)} UTC`;
}
