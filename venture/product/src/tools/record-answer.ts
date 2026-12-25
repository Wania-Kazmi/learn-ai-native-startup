// The builder's answer to one of the week's open questions (spec.md, section 12.1). For the builder,
// never offered to the model. The answer is kept in the case file as the builder reported it, once
// for each operation ID. In this step no answer fills a field: an answer fills one only as an
// admitted rule says, and none is admitted. When it was the last open question without an answer,
// the week's process is woken, if it still waits for the builder's answers (spec.md, section 12.1).
import { z } from "zod";
import { defineLedgerTool } from "./types";
import { uploadRefused } from "./uploads";

export const MAX_ANSWER_CHARACTERS = 500;

export const recordAnswer = defineLedgerTool({
	name: "record_answer",
	description:
		"Records the builder's answer to one of the week's open questions, in their own words, or that they're not sure. It fills no field by itself: an admitted rule decides what an answer may fill.",
	input: z
		.strictObject({
			question: z.string().min(1).max(200),
			words: z
				.string()
				.max(MAX_ANSWER_CHARACTERS)
				.refine((text) => text.trim() !== "", "The answer is empty.")
				.optional(),
			notSure: z.literal(true).optional(),
		})
		.refine((input) => (input.words === undefined) !== (input.notSure === undefined), "Give the answer's words, or say you're not sure, not both."),
	annotations: { readOnlyHint: false, destructiveHint: false },
	role: "builder",
	offeredToModel: false,
	async run({ question, words }, context) {
		const key = await context.keep("record_answer", () => crypto.randomUUID());
		const answer = await context.process.recordAnswer(context.week, {
			question,
			words: words === undefined ? null : words.trim(),
			at: context.now(),
			by: context.caller.principal,
			key,
		});
		if (answer.status === "refused") return uploadRefused(answer.reason);
		const data = { status: "recorded", question, open: answer.open, wakes: answer.wakes };
		return { text: JSON.stringify(data), data };
	},
});
