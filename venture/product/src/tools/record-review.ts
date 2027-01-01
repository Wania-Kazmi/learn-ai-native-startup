// Our reviewer's review of one field of the week (spec.md, section 12.2): accept a field that is
// filled, or correct a field with its basis. For our reviewer, never offered to the model. Kept in
// the case file as our reviewer confirmed it, once for each operation ID, each review superseding the
// last one of the same field. In this step a review fills or changes nothing: it is applied only as
// an admitted rule says, and none is admitted.
//
// The door lets only the worker read a week, so the week's object reads it, as the worker, in its own
// trusted code, and gives it to this tool as `seen`. A review is checked against it: the line must be
// the week's, an acceptance needs a filled field, and a correction's quote must be found in its basis
// (the line's own words, or a message about the week). A paper's quote is kept for a person to check:
// a reading is a model's, so it can't prove a quote.
//
// The case file copies none of the builder's records (spec.md, section 11): an acceptance keeps the
// field's fingerprint, never its value, and a quote from the bank's words or a message is kept as its
// place in them.
import { z } from "zod";
import type { ReviewInput } from "../process/records";
import { FIELDS } from "../rules/load";
import { fieldFingerprint } from "../sheet/week-sheet";
import { canBeKept, NOT_KEPT_WORDS } from "../week/text";
import { defineLedgerTool } from "./types";
import { uploadRefused } from "./uploads";

export const recordReview = defineLedgerTool({
	name: "record_review",
	description:
		"Records our reviewer's review of one field of the week: accept a filled field, or correct a field with its basis (a quote from the line's own words, a paper or a message). It fills or changes no field by itself: an admitted rule decides what a review may change.",
	input: z
		.strictObject({
			line: z.string().min(1).max(40),
			field: z.enum(FIELDS),
			action: z.enum(["accept", "correct"]),
			value: z
				.string()
				.max(200)
				.refine((text) => text.trim() !== "", "The corrected value is empty.")
				.refine(canBeKept, NOT_KEPT_WORDS)
				.optional(),
			basis: z
				.strictObject({
					kind: z.enum(["bank_words", "paper", "message"]),
					ref: z.string().min(1).max(200),
					quote: z
						.string()
						.max(500)
						.refine((text) => text.trim() !== "", "The quote is empty.")
						.refine(canBeKept, NOT_KEPT_WORDS),
				})
				.optional(),
		})
		.refine(
			(input) => (input.action === "accept" ? input.value === undefined && input.basis === undefined : input.value !== undefined && input.basis !== undefined),
			"An acceptance names no value and no basis; a correction names both.",
		),
	annotations: { readOnlyHint: false, destructiveHint: false },
	role: "reviewer",
	offeredToModel: false,
	async run({ line, field, action, value, basis }, context) {
		const seen = context.seen;
		if (seen === undefined) return uploadRefused("Our reviewer's review needs the week as the week's object read it.");
		const bankLine = seen.lines.find((candidate) => candidate.id === line);
		if (bankLine === undefined) return uploadRefused(`${line} isn't a bank line of this week.`);
		const filled = seen.fields.find((candidate) => candidate.line === line && candidate.field === field);
		if (action === "accept" && filled === undefined) return uploadRefused(`${line}'s ${field} isn't filled, so there is nothing to accept: correct it, with its basis.`);
		let reviewed: ReviewInput;
		if (action === "accept") reviewed = { action, filled: fieldFingerprint(filled!) };
		else if (basis!.kind === "bank_words") {
			if (basis!.ref !== line) return uploadRefused("A quote from the bank's words must come from the line's own words.");
			const start = bankLine.words.indexOf(basis!.quote);
			if (start < 0) return uploadRefused("The quote isn't in the line's own words.");
			reviewed = { action, value: value!.trim(), basis: { kind: "bank_words", ref: line, start, length: basis!.quote.length } };
		} else if (basis!.kind === "paper") {
			if (!seen.papers.some((paper) => paper.paper === basis!.ref)) return uploadRefused(`${basis!.ref} isn't a paper of this week.`);
			reviewed = { action, value: value!.trim(), basis: { kind: "paper", ref: basis!.ref, quote: basis!.quote } };
		} else reviewed = { action, value: value!.trim(), basis: { kind: "message", ref: basis!.ref, quote: basis!.quote } };
		const key = await context.keep("record_review", () => crypto.randomUUID());
		const review = await context.process.recordReview(context.week, {
			line,
			field,
			...reviewed,
			at: context.now(),
			by: context.caller.principal,
			key,
		});
		if (review.status === "refused") return uploadRefused(review.reason);
		const data = { status: "recorded", record: review.record, supersedes: review.supersedes, applied: false };
		return { text: JSON.stringify(data), data };
	},
});
