// request_approval (spec.md, section 5; lesson 33.5): our reviewer, a person, approves every week
// before it goes back.
//
// 1. The hard checks first. If one fails, no one is asked, and the worker is told which.
// 2. The approval's ID, reviewer, deadline and the week's fingerprint, kept with api.memo(), so a
//    rerun after a crash records the same approval, never a second one.
// 3. The approval, recorded in Ledger Desk's own records. The link that answers it is signed from
//    that record when it is shown to me (WeekWorker.approvals()); the model never sees it.
// 4. Then the call waits, holding no process, until our reviewer's click wakes it or 24 hours pass
//    by the Worker's clock. Woken, it reads the approval's record, where the review page claimed the
//    click before waking it: approved, rejected with its reason, or still unanswered, which is
//    recorded as expired, with an open question about the week for a person. An approval the worker
//    learns of only once its 24 hours are over can't send the week back (the door counts an approval
//    only before it expires), so that week gets a question for a person too.
//
// A week our reviewer already approved, exactly as it is now and still in time, isn't put to them a
// second time.
//
// Each record of the approval is tried three times, as the worker's steps are, so a brief database
// error when the call wakes doesn't end the wait with no answer recorded. Each is safe to repeat: it
// reads, adds what isn't there yet, or changes the approval only while it still waits.
import { z } from "zod";
import { type PlannedQuestion, type QuestionAbout, questionId } from "../week/check";
import { weekFingerprint } from "../week/fingerprint";
import { checkTheWeek, failedChecks } from "./door-calls";
import { ToolError } from "./failure";
import { defineLedgerTool, type ToolContext } from "./types";

// How long our reviewer's link works.
export const APPROVAL_TTL_MS = 24 * 60 * 60 * 1000;

const NOT_APPROVED: QuestionAbout = { kind: "week", reason: "not approved in 24 hours" };
const NOT_APPROVED_QUESTION: PlannedQuestion = {
	id: questionId(NOT_APPROVED),
	about: NOT_APPROVED,
	reason: "Our reviewer didn't answer within 24 hours, so the week wasn't sent back. A person must look at it.",
};

const APPROVED_LATE: QuestionAbout = { kind: "week", reason: "approved, but not sent back in 24 hours" };
const APPROVED_LATE_QUESTION: PlannedQuestion = {
	id: questionId(APPROVED_LATE),
	about: APPROVED_LATE,
	reason: "Our reviewer approved the week, but the worker learned of it only after the approval's 24 hours, so the week can't go back on it. A person must look at it.",
};

type Plan =
	| { kind: "refused"; text: string }
	| { kind: "approved"; text: string }
	| { kind: "asked"; id: string; reviewer: string; fingerprint: string; expiresAt: number };

async function plan(context: ToolContext): Promise<Plan> {
	const checked = await checkTheWeek(context);
	// The week can't be read now: nothing is kept, so the next call reads it again.
	if (!checked.ok) throw new ToolError(checked.answer.text);
	const { view, questions, checks } = checked.week;
	if (view.sentBack) return { kind: "refused", text: `The week ${view.week} was already sent back.` };
	if (!checks.passed) return { kind: "refused", text: `Our reviewer wasn't asked, because a hard check failed. ${failedChecks(checks.failed)}` };
	const reviewer = await context.records.activeReviewer();
	if (reviewer === undefined) return { kind: "refused", text: "This company has no active reviewer, so no one could be asked." };
	const fingerprint = weekFingerprint({
		week: view.week,
		import: view.import,
		lines: view.lines,
		papers: view.papers,
		fields: view.fields,
		questions: questions.map((question) => question.about),
	});
	const now = context.now();
	const standing = (await context.records.weekApprovals(view.week)).find(
		(approval) => approval.status === "approved" && approval.fingerprint === fingerprint && approval.expiresAt > now,
	);
	if (standing) return { kind: "approved", text: `Our reviewer already approved this week as it is now. ${MAY_GO_BACK}` };
	return { kind: "asked", id: `approval-${crypto.randomUUID()}`, reviewer, fingerprint, expiresAt: now + APPROVAL_TTL_MS };
}

// Three tries, a moment apart, as the worker's steps get (src/week-worker.ts).
async function tries<T>(work: () => Promise<T>): Promise<T> {
	for (const pause of [200, 1000]) {
		try {
			return await work();
		} catch {
			await new Promise((resolve) => setTimeout(resolve, pause));
		}
	}
	return work();
}

const MAY_GO_BACK = "It may go back to the builder now, with send_back_week.";
const APPROVED = `Our reviewer approved the week. ${MAY_GO_BACK}`;
const rejected = (reason: string | null) =>
	`Our reviewer rejected the week, so nothing goes back and nothing is changed. Their reason: ${reason ?? "(none given)"}`;

export const requestApproval = defineLedgerTool({
	name: "request_approval",
	description:
		"Runs the hard checks, then asks our reviewer, a person, to approve the week, and waits up to 24 hours for their answer. If a hard check fails, it asks no one and says which. It then says whether our reviewer approved, rejected the week with a reason, or didn't answer in time.",
	input: z.strictObject({}),
	annotations: { readOnlyHint: false, destructiveHint: false },
	role: "worker",
	offeredToModel: true,
	async run(_input, context) {
		const asked = await context.keep("approval", () => plan(context));
		if (asked.kind === "refused") return { text: asked.text, isError: true };
		if (asked.kind === "approved") return { text: asked.text };
		const key = `review:${asked.id}`;
		// The host learns which call waits on this approval before the approval exists anywhere a
		// click could find it.
		context.waitsFor?.(asked.id);
		await tries(() =>
			context.records.recordApproval({
				id: asked.id,
				week: context.week,
				reviewer: asked.reviewer,
				fingerprint: asked.fingerprint,
				expiresAt: asked.expiresAt,
				release: context.release ?? null,
			}),
		);
		await context.hold("approval:recorded");

		const answer = await context.answer(key);
		if (answer === undefined) return { wait: { key, until: asked.expiresAt } };
		let approval = await tries(() => context.records.approval(asked.id));
		if (approval?.status === "waiting") {
			if (answer.kind === "value") {
				// A click wakes the call only after the review page claimed it in the record.
				return { text: "Our reviewer's answer arrived, but their approval isn't recorded. A person must look at the week.", isError: true };
			}
			// No answer by the deadline: recorded as expired, and the week flagged for a person.
			const now = context.now();
			approval = await tries(() => context.records.expireApproval(asked.id, now, NOT_APPROVED_QUESTION));
		}
		switch (approval?.status) {
			case "approved":
				if (context.now() < asked.expiresAt) return { text: APPROVED };
				// Approved in time, but learned of too late to use: the door won't count it any more.
				await tries(() => context.records.askQuestions(context.week, [APPROVED_LATE_QUESTION]));
				return {
					text: "Our reviewer approved the week, but the worker learned of it only after the approval's 24 hours, so nothing goes back on it. The week waits for a person, with an open question.",
				};
			case "rejected":
				return { text: rejected(approval.reason) };
			case "expired":
				return { text: "Our reviewer didn't answer within 24 hours, so the approval expired and nothing goes back. The week waits for a person, with an open question." };
			default:
				return { text: "The approval's record can't be found. Nothing goes back: a person must look at the week.", isError: true };
		}
	},
});
