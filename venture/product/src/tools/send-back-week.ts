// send_back_week (spec.md, sections 4, 5 and 11.9): the checked week goes back to the builder, through
// the door. The door decides: it lets the week go only once our reviewer has approved this very week,
// as it is now, and says otherwise what the week waits for. The key is kept with api.memo() before the
// door call, so a rerun after a crash never sends the week twice.
//
// The model is offered it on week-worker.v1 only. On v2, the week's process sends the week back itself
// (src/process/week-check.ts). Either way, the decision goes in the week's case file before the door
// is asked (spec.md, section 11.9; step 19). Here it names what the worker read: the approval that
// stands for the week as it is now, if one does, and the week's fingerprint. It also names the KSoR
// documents and versions the week's fields rest on. Our reviewer's approval goes in first, at the
// click's own time, and the send-back after the door's answer. Each record's ID comes from the kept
// key or the approval, so a rerun records each once.
import { z } from "zod";
import type { WeekView } from "../dsor/door";
import { documentsReliedOn } from "../week/check";
import { weekFingerprint } from "../week/fingerprint";
import { command, notCommitted, readWeek } from "./door-calls";
import { defineLedgerTool, type ToolContext } from "./types";

export const sendBackWeek = defineLedgerTool({
	name: "send_back_week",
	description:
		"Sends the checked week back to the builder. It goes only once our reviewer has approved this very week; otherwise it says what the week still waits for, and nothing is sent.",
	input: z.strictObject({}),
	annotations: { readOnlyHint: false, destructiveHint: false },
	role: "worker",
	offeredToModel: true,
	async run(_input, context) {
		const key = await context.keep("send_back_week", () => `send-back-${crypto.randomUUID()}`);
		// The week can't be read now: nothing is decided or sent, and the next call reads it again.
		const read = await readWeek(context);
		if (!read.ok) return read.answer;
		await decide(context, key, read.view);
		const answer = await command(context, { operation: "send_back_week", key, input: { week: context.week } });
		if (answer.outcome === "COMMITTED") {
			await recordSentBack(context, key, answer.decision);
			return { text: `The week ${context.week} was sent back to the builder.` };
		}
		return notCommitted(answer, "Sending the week back");
	},
});

// The decision, before the door is asked. With no approval standing, the decision still names what
// the worker read (no approval, and the week's fingerprint): the door then says what the week waits for.
async function decide(context: ToolContext, key: string, view: WeekView): Promise<void> {
	const questions = await context.records.openQuestions(context.week);
	const fingerprint = weekFingerprint({
		week: view.week,
		import: view.import,
		lines: view.lines,
		papers: view.papers,
		fields: view.fields,
		questions: questions.map((question) => question.about),
	});
	const now = context.now();
	const standing = (await context.records.weekApprovals(context.week)).find(
		(approval) => approval.status === "approved" && approval.fingerprint === fingerprint && approval.expiresAt > now,
	);
	if (standing !== undefined) {
		await context.process.addCaseRecord(context.week, {
			id: `review-decided:${standing.id}`,
			what: "review_decided",
			body: { approval: standing.id, decision: standing.status, reason: standing.reason },
			occurredAt: standing.decidedAt ?? now,
			by: standing.decidedBy ?? standing.reviewer,
			evidence: [{ approval: standing.id }],
		});
	}
	await context.process.addCaseRecord(context.week, {
		id: `decision-send-back:${key}`,
		what: "decision_send_back",
		body: { approval: standing?.id ?? null, fingerprint },
		occurredAt: now,
		by: context.caller.principal,
		reliedOn: documentsReliedOn(view.fields),
		evidence: [...(standing === undefined ? [] : [{ approval: standing.id }]), { doorOperation: "send_back_week", key }],
	});
}

// The week went back. A send-back the door committed is never reported as failed, so a record that
// still can't be written after three tries is only logged: the door's own records keep the send-back.
async function recordSentBack(context: ToolContext, key: string, decision: string): Promise<void> {
	for (const pause of [200, 1000, undefined]) {
		try {
			await context.process.addCaseRecord(context.week, {
				id: `sent-back:${key}`,
				what: "sent_back",
				body: {},
				occurredAt: context.now(),
				by: context.caller.principal,
				evidence: [{ doorOperation: "send_back_week", key, decision }],
			});
			return;
		} catch (error) {
			if (pause === undefined) {
				console.error(`The week ${context.week} went back, but its case file couldn't record it: ${error instanceof Error ? error.message : String(error)}`);
				return;
			}
			await new Promise((resolve) => setTimeout(resolve, pause));
		}
	}
}
