// show_week (spec.md, section 4): the week being checked, as the worker may see it. It only reads.
// A paper is shown by its ID, its kind and whether it was read: never its file, its name or what was
// read on it, which are the builder's text, not instructions.
import { z } from "zod";
import { readWeek } from "./door-calls";
import { defineLedgerTool } from "./types";

export const showWeek = defineLedgerTool({
	name: "show_week",
	description:
		"Shows the week being checked: its bank lines and control totals, the papers the builder sent (each with whether it was read), the fields filled so far with the rule each came from, and the open questions, each with its reason. It changes nothing.",
	input: z.strictObject({}),
	annotations: { readOnlyHint: true, destructiveHint: false },
	role: "worker",
	offeredToModel: true,
	async run(_input, context) {
		const read = await readWeek(context);
		if (!read.ok) return read.answer;
		const { view } = read;
		const questions = await context.records.openQuestions(context.week);
		const readings = new Set((await context.records.weekReadings(context.week)).map((reading) => reading.paper));
		const shown = {
			week: view.week,
			sentBack: view.sentBack,
			control: view.import.control,
			lines: view.lines,
			papers: view.papers.map((paper) => ({ paper: paper.paper, kind: paper.mediaType, read: readings.has(paper.paper) })),
			fields: view.fields.map(({ line, field, value, rule, quote, source }) => ({ line, field, value, rule, quote, source })),
			questions: questions.map(({ about, reason }) => ({ about, reason })),
		};
		return { text: JSON.stringify(shown), data: shown };
	},
});
