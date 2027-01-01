// check_week (spec.md, section 4, "The fields" and "The hard checks"): this slice's post_entries.
//
// 1. K2 first: if a bank fact changed since the import, nothing is filled and nothing is asked.
// 2. The fields the admitted rules fill, from the bank's own words only, recorded through the door.
//    The idempotency key and the fields it sends are kept with api.memo() before the door call, so a
//    rerun after a crash sends the same command under the same key, and the door answers it from
//    its record or looks the write up by its key: the fields are never written twice. Before the
//    door is asked, the worker's decision goes in the week's case file (spec.md, section 11.9),
//    with the KSoR documents and versions the fields rest on.
// 3. A question still open about a field a rule now fills was asked before that rule was admitted:
//    once that field is recorded as the rule fills it, the question is closed, with the rule that
//    answered it (spec.md, section 4; my decision of 23 December 2026). Our reviewer still sees the
//    whole week before it goes back.
// 4. A question for every field no rule fills, each asked once.
// 5. The hard checks on the week as it is now.
import { z } from "zod";
import { ADMITTED_RULES } from "../rules/admitted";
import { documentsReliedOn, type FieldRecord, planWeek, questionId } from "../week/check";
import { importFingerprint } from "../week/fingerprint";
import type { BankLine } from "../week/import";
import { checkTheWeek, command, failedChecks, notCommitted, readWeek } from "./door-calls";
import { defineLedgerTool } from "./types";

// A bank line's facts, exactly as the import's fingerprint takes them.
const bankFacts = (line: BankLine) => ({ id: line.id, date: line.date, words: line.words, direction: line.direction, amount: line.amount, currency: line.currency });

const sameField = (recorded: FieldRecord | undefined, planned: FieldRecord) =>
	recorded !== undefined &&
	recorded.value === planned.value &&
	recorded.rule.doc === planned.rule.doc &&
	recorded.rule.version === planned.rule.version &&
	recorded.rule.row === planned.rule.row &&
	recorded.quote === planned.quote &&
	recorded.source === planned.source;

export const checkWeek = defineLedgerTool({
	name: "check_week",
	description:
		"Fills each bank line's fields (what it was for, the site and the category) from the admitted rules only, and records them; closes a question that a rule now answers; asks a question for every field no rule fills; then runs the hard checks and says which failed. It never guesses a field, and fills nothing if a bank line changed since the import.",
	input: z.strictObject({}),
	annotations: { readOnlyHint: false, destructiveHint: false },
	role: "worker",
	offeredToModel: true,
	async run(_input, context) {
		const read = await readWeek(context);
		if (!read.ok) return read.answer;
		const { view } = read;
		if (view.sentBack) return { text: `The week ${view.week} was already sent back, so nothing more is filled.`, isError: true };
		if (importFingerprint(view.lines.map(bankFacts)) !== view.import.fingerprint) {
			return {
				text: "K2 failed: a bank line's date, words, amount or direction is not what the bank export said. No field was filled and no question asked: a person must look at the week first.",
				isError: true,
			};
		}

		const plan = planWeek(view.lines, ADMITTED_RULES);
		const recorded = new Map(view.fields.map((field) => [`${field.line} ${field.field}`, field]));
		const toRecord = plan.fields.filter((field) => !sameField(recorded.get(`${field.line} ${field.field}`), field));
		const pending = await context.keep("record_fields", () => (toRecord.length === 0 ? null : { key: `fields-${crypto.randomUUID()}`, fields: toRecord }));
		if (pending !== null) {
			// The decision, before its action: which fields, named by line and field only (a value can
			// hold the bank's words), the rules' documents and versions they rest on, and the door call
			// it leads to, by its key. Its ID comes from the kept key, so a rerun records it once.
			await context.process.addCaseRecord(context.week, {
				id: `decision-record-fields:${pending.key}`,
				what: "decision_record_fields",
				body: { fields: pending.fields.map((field) => ({ line: field.line, field: field.field })) },
				occurredAt: context.now(),
				by: context.caller.principal,
				reliedOn: documentsReliedOn(pending.fields),
				evidence: [{ import: view.import.fingerprint }, { doorOperation: "record_fields", key: pending.key }],
			});
			const answer = await command(context, { operation: "record_fields", key: pending.key, input: { week: context.week, fields: pending.fields } });
			if (answer.outcome !== "COMMITTED") {
				if (answer.outcome !== "OUTCOME_UNKNOWN") return notCommitted(answer, "Recording the fields");
				// Nobody can tell yet whether the door wrote them. This command is never repeated, but a new check
				// is safe, and the week's process asks for one: so these words don't forbid it, as other tools' do.
				return {
					text: "Whether the fields were recorded can't be known yet (OUTCOME_UNKNOWN), so no question was asked. This command is never sent again. The check itself may be made again: it reads the week first, and records only what isn't there.",
					isError: true,
					unfinished: true,
				};
			}
			for (const field of pending.fields) recorded.set(`${field.line} ${field.field}`, field);
		}
		// A question still open about a field the rules fill is answered by its rule, but only once that
		// field is recorded exactly as the rule fills it. A rerun after a crash sends the fields its first
		// try kept: if a deploy changed the rules in between, a field the new rules fill may not be
		// recorded yet, and its question stays open until a later check_week records it.
		const answered = await context.records.answerWithRules(
			context.week,
			plan.fields
				.filter((field) => sameField(recorded.get(`${field.line} ${field.field}`), field))
				.map((field) => ({ id: questionId({ kind: "field", line: field.line, field: field.field }), rule: field.rule })),
		);
		await context.records.askQuestions(context.week, plan.questions);

		const checked = await checkTheWeek(context);
		if (!checked.ok) return checked.answer;
		const { checks, questions } = checked.week;
		const data = {
			fieldsFilled: plan.fields.length,
			fieldsWaiting: plan.questions.length,
			questionsAnsweredByRules: answered,
			openQuestions: questions.length,
			hardChecks: checks.passed ? "all passed" : failedChecks(checks.failed),
		};
		return { text: JSON.stringify(data), data };
	},
});
