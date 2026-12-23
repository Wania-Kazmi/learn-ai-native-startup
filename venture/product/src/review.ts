// Our reviewer's click (spec.md, section 5): the page behind the approval link posts the link's token
// and the decision, approve or reject, with a reason. The page itself comes with the customer door
// in step 20.
//
// - Who decided what comes from the token alone: its company, week, approval and reviewer. Anything
//   else in the body is ignored.
// - A forged or altered link is refused (403), and so is one whose reviewer is no longer an active
//   reviewer of the company; the approval then still waits. A link past its 24 hours gets "this link
//   has expired" (410), by the Worker's own clock.
// - One click counts: the approval is claimed once, in its record, before the worker is woken. A
//   second click, even at the same moment, gets "this link has already been used" (409).
import { exports } from "cloudflare:workers";
import { z } from "zod";
import { verifyLink } from "./approval-link";
import { ledgerRecords } from "./ledger/records";
import { weekObjectName } from "./week-worker";

const Click = z.object({
	token: z.string().min(1).max(4096),
	decision: z.enum(["approve", "reject"]),
	reason: z.string().max(2000).optional(),
});

const EXPIRED = "This link has expired.";
const NOT_VALID = "This link isn't valid.";

const answer = (status: number, words: string) => new Response(words, { status, headers: { "content-type": "text/plain; charset=utf-8" } });

export async function review(request: Request, env: Env): Promise<Response> {
	if (request.method !== "POST") return answer(405, "Send the decision with POST.");
	let body: unknown;
	try {
		body = await request.json();
	} catch {
		return answer(400, "The request's body isn't JSON.");
	}
	const click = Click.safeParse(body);
	if (!click.success) return answer(400, "The request needs the link's token and a decision, approve or reject.");
	const { token, decision } = click.data;
	const reason = click.data.reason?.trim() || null;
	const now = Date.now();
	const link = await verifyLink(env.APPROVAL_SECRET, token, now);
	if (!link.ok) return link.reason === "expired" ? answer(410, EXPIRED) : answer(403, NOT_VALID);
	const { company, week, approval, reviewer, expires } = link.claims;
	const claimed = await ledgerRecords(env, company).claimApproval({ id: approval, week, reviewer, expires }, decision, reason, now);
	if (claimed === "used") return answer(409, "This link has already been used.");
	if (claimed === "expired") return answer(410, EXPIRED);
	if (claimed === "refused") return answer(403, NOT_VALID);
	// The decision is recorded, and nothing here can undo it. The week's worker is woken, three tries
	// at most. If every try fails, the worker reads the record when its deadline wakes it: a rejection
	// still stops it, but an approval can't send the week back by then, so the week gets a question for
	// a person (src/tools/request-approval.ts).
	await wake(company, week, approval, decision);
	return answer(200, decision === "approve" ? "Approved. The week goes back to the builder." : "Rejected. Nothing goes back.");
}

async function wake(company: string, week: string, approval: string, decision: "approve" | "reject"): Promise<void> {
	const worker = exports.WeekWorker.getByName(weekObjectName(company, week));
	for (const pause of [0, 250, 1000]) {
		if (pause > 0) await new Promise((resolve) => setTimeout(resolve, pause));
		try {
			const woken = await worker.reviewed(approval, decision);
			// Delivered now or before; or the call no longer waits (it ended, or never waited here).
			if (woken !== "delivered" && woken !== "duplicate") console.error(`The week's worker wasn't woken for ${approval}: ${woken}.`);
			return;
		} catch (error) {
			console.error(`The week's worker couldn't be woken for ${approval}: ${error instanceof Error ? error.message : String(error)}`);
		}
	}
}
