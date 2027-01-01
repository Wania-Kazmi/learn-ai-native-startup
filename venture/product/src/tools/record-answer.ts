// The builder's answer to one of the week's open questions (spec.md, section 12.1). For the builder,
// never offered to the model. The answer is kept in the case file as the builder reported it, once
// for each operation ID. In this step no answer fills a field: an answer fills one only as an
// admitted rule says, and none is admitted. When it was the last open question without an answer,
// the week's process is woken, if it still waits for the builder's answers (spec.md, section 12.1).
import { z } from "zod";
import { canBeKept, NOT_KEPT_WORDS } from "../week/text";
import { defineLedgerTool } from "./types";
import { uploadRefused } from "./uploads";

export const MAX_ANSWER_CHARACTERS = 500;

export const recordAnswer = defineLedgerTool({
	name: "record_answer",
	description:
		"Records the user's own answer to one open question. Use it only after the user has told you the answer in this conversation. Pass their words as they said them: never guess, add to them, or answer from a receipt or a record. If they don't know, send notSure. Get the question's ID from list_open_questions.",
	input: z
		.strictObject({
			question: z.string().min(1).max(200),
			words: z
				.string()
				.max(MAX_ANSWER_CHARACTERS)
				.refine((text) => text.trim() !== "", "The answer is empty.")
				.refine(canBeKept, NOT_KEPT_WORDS)
				.optional(),
			notSure: z.literal(true).optional(),
		})
		.refine((input) => (input.words === undefined) !== (input.notSure === undefined), "Give the answer's words, or say you're not sure, not both."),
	output: z.object({
		status: z.literal("recorded"),
		question: z.string(),
		open: z.number().describe("How many of the week's questions still have no answer."),
		wakes: z.boolean().describe("Whether this was the last answer the week's check was waiting for."),
	}),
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
			unlessAnswered: context.unlessAnswered === true,
		});
		if (answer.status === "refused") {
			const refused = uploadRefused(answer.reason);
			return answer.answered === true ? { ...refused, data: { status: "refused", reason: answer.reason, answered: true } } : refused;
		}
		const data = { status: "recorded", question, open: answer.open, wakes: answer.wakes };
		return { text: JSON.stringify(data), data };
	},
});
