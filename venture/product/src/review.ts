// Our reviewer's click (spec.md, section 5): the page behind the approval link posts the link's token
// and the decision, approve or reject, with a reason. From step 20, opening the link (a GET) answers
// that page, src/pages/pages.ts, which decides nothing.
//
// - From step 20 (spec.md, section 13.5), the link alone no longer decides: once it is checked, the
//   person signed in must be the link's own reviewer, an active reviewer of the link's company, read
//   again in `members`. No session: 401. Anyone else: 403, and the approval still waits. The decision
//   must come from Ledger Desk's own page (its Origin header).
//
// - Who decided what comes from the token alone: its company, week, approval and reviewer. Anything
//   else in the body is ignored.
// - A forged or altered link is refused (403), and so is one whose reviewer is no longer an active
//   reviewer of the company; the approval then still waits. A link past its 24 hours gets "this link
//   has expired" (410), by the Worker's own clock.
// - One click counts: the approval is claimed once, in its record, before the worker is woken. A
//   second click, even at the same moment, gets "this link has already been used" (409), with the
//   decision that was recorded: it may be the other one, when the answer to the first click was lost.
// - The page says only what is so: whether the worker has the answer now. It can't say the week goes
//   back: the door decides that when the worker sends it, and refuses a week that changed since. For
//   an approval a week's process asked for, a click the worker couldn't be told of now still reaches
//   the process later, through the outbox, and the page says so.
import { exports } from "cloudflare:workers";
import { z } from "zod";
import { verifyLink } from "./approval-link";
import { AuthNotSetUp } from "./auth";
import { ledgerRecords } from "./ledger/records";
import { jsonOf, readAtMost } from "./read-body";
import { fromOurPage, memberOf, signedIn } from "./tenant";
import { type AskedWeek, showWeekScreen, type WholeWeek } from "./tools/for-people";
import { canBeKept, NOT_KEPT_WORDS } from "./week/text";
import { weekObjectName } from "./week-worker";
import { NEAR_THE_DATABASE } from "./where";

const MOST_REASON = 2000;
const Click = z.object({
	token: z.string().min(1).max(4096),
	decision: z.enum(["approve", "reject"]),
	reason: z.string().max(MOST_REASON, `Your reason holds more than ${MOST_REASON} characters. Shorten it, and send your decision again.`).refine(canBeKept, `Your reason can't be kept. ${NOT_KEPT_WORDS} Change it, and send your decision again.`).optional(),
});

// Anyone can post here, so no more is read than a link's token and a reason can need.
const MOST_BODY_BYTES = 32 * 1024;
const BODY_DEADLINE_MS = 10_000;

const EXPIRED = "This link has expired.";
const NOT_VALID = "This link isn't valid.";
const NOT_THEIRS = "Only the reviewer this link names, signed in, can decide this week.";

const answer = (status: number, words: string, cookies: string[] = []) => {
	const headers = new Headers({ "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" });
	for (const cookie of cookies) headers.append("set-cookie", cookie);
	return new Response(words, { status, headers });
};

// What was sent, or the answer that refuses to read it.
async function sentIn(request: Request): Promise<{ json: unknown } | Response> {
	const read = await readAtMost(request, MOST_BODY_BYTES, BODY_DEADLINE_MS);
	if (read.ok) return { json: jsonOf(read.body) };
	return read.why === "too-large" ? answer(413, "That request is too large.") : answer(408, "That request took too long to arrive. Try again.");
}

// The link's own reviewer, signed in, or the answer that refuses: for the decision, and for reading the week.
async function theReviewer(request: Request, env: Env, ctx: ExecutionContext | undefined, token: string, now: number) {
	const link = await verifyLink(env.APPROVAL_SECRET, token, now);
	if (!link.ok) return link.reason === "expired" ? answer(410, EXPIRED) : answer(403, NOT_VALID);
	const { company, reviewer } = link.claims;
	// Who is signed in, and whether they are the link's own reviewer in the link's company.
	let person: { userId: string; cookies: string[] } | undefined;
	try {
		if (!fromOurPage(request, env)) return answer(403, "This decision didn't come from Ledger Desk's own page.");
		person = await signedIn(request, env, ctx);
	} catch (error) {
		if (!(error instanceof AuthNotSetUp)) throw error;
		console.error(`Sign-in isn't set up: ${error.message}`);
		return answer(503, "Sign-in isn't set up here yet.");
	}
	if (person === undefined) return answer(401, "Sign in first, as the reviewer this link names.");
	const cookies = person.cookies;
	const member = await memberOf(env, company, person.userId);
	if (member === undefined || member.role !== "reviewer" || member.principal !== reviewer) {
		return answer(403, NOT_THEIRS, cookies);
	}
	return { ...link.claims, cookies };
}

// POST /review/week (step 22; docs/screens.md): the week the link names, as its screen shows it, for the
// link's own reviewer to read before deciding, with what the decision rests on besides
// (src/screens/for-review.ts). A POST, so the token is in no address. It decides nothing.
export async function reviewWeek(request: Request, env: Env, ctx?: ExecutionContext): Promise<Response> {
	if (request.method !== "POST") return answer(405, "Send the link's token with POST.");
	const sent = await sentIn(request);
	if (sent instanceof Response) return sent;
	const asked = z.strictObject({ token: z.string().min(1).max(4096) }).safeParse(sent.json);
	if (!asked.success) return answer(400, "The request needs the link's token.");
	const now = Date.now();
	const checked = await theReviewer(request, env, ctx, asked.data.token, now);
	if (checked instanceof Response) return checked;
	const { company, week, reviewer, cookies } = checked;
	const object = exports.WeekWorker.getByName(weekObjectName(company, week), NEAR_THE_DATABASE) as unknown as AskedWeek & { reviewerWeek(principal: string): Promise<WholeWeek | undefined> };
	const whole = await object.reviewerWeek(reviewer);
	if (whole === undefined) return answer(403, NOT_THEIRS, cookies);
	const shown = await showWeekScreen({ company, week, principal: reviewer, role: "reviewer", asked: object, address: (path) => path, now: () => now, whole });
	if (shown.data === undefined) return answer(404, shown.text, cookies);
	const headers = new Headers({ "content-type": "application/json", "cache-control": "no-store" });
	for (const cookie of cookies) headers.append("set-cookie", cookie);
	return new Response(JSON.stringify(shown.data), { headers });
}

export async function review(request: Request, env: Env, ctx?: ExecutionContext): Promise<Response> {
	if (request.method !== "POST") return answer(405, "Send the decision with POST.");
	const sent = await sentIn(request);
	if (sent instanceof Response) return sent;
	if (sent.json === undefined) return answer(400, "The request's body isn't JSON.");
	const click = Click.safeParse(sent.json);
	if (!click.success) {
		// When only the reason is at fault, it says so: the link and the decision were given.
		const [problem, ...others] = click.error.issues;
		const theirReason = problem?.path[0] === "reason" && others.every(({ path }) => path[0] === "reason") && typeof (sent.json as { reason?: unknown }).reason === "string";
		return answer(400, theirReason ? problem.message : "The request needs the link's token and a decision, approve or reject.");
	}
	const { token, decision } = click.data;
	const reason = click.data.reason?.trim() || null;
	const now = Date.now();
	const checked = await theReviewer(request, env, ctx, token, now);
	if (checked instanceof Response) return checked;
	const { company, week, approval, reviewer, expires, cookies } = checked;
	const { claim: claimed, forProcess, decided } = await ledgerRecords(env, company).claimApproval({ id: approval, week, reviewer, expires }, decision, reason, now);
	if (claimed === "used") return answer(409, `This link has already been used: the week was ${decided}. Only the first decision counts.`, cookies);
	if (claimed === "expired") return answer(410, EXPIRED, cookies);
	if (claimed === "refused") return answer(403, NOT_VALID, cookies);
	// The decision is recorded, and nothing here can undo it. The week's worker is woken, three tries
	// at most. If it isn't woken (every try failed, or its call no longer waits, as when its deadline
	// passed a moment ago), the worker reads the record only when its deadline wakes it, if at all: a
	// rejection still stops it, but an approval can't send the week back by then, so the week gets a
	// question for a person (src/tools/request-approval.ts).
	//
	// An approval the week's process asked for (step 19) is different: its click's event is in the
	// outbox, written with the click, and the hourly check sends it if it can't be sent now. The
	// process then reads the approval's record, and it counts if it is still valid then. Whether a
	// process asked for it comes from the claim itself, so these words never rest on a read that
	// failed.
	const woken = await wake(company, week, approval, decision);
	if (decision === "reject") return answer(200, "Rejected. Nothing goes back.", cookies);
	if (woken) return answer(200, "Approved. The worker has your answer and goes on with the week.", cookies);
	if (forProcess) {
		return answer(
			200,
			"Approved and recorded. The week's process couldn't be told now: the hourly check tells it, and your approval counts if it is still valid then.",
			cookies,
		);
	}
	return answer(200, "Approved and recorded, but the week's worker couldn't be told, so the week won't go back on this approval. A person must look at the week.", cookies);
}

// Whether the call that waits on this approval has the answer: delivered now, or before.
async function wake(company: string, week: string, approval: string, decision: "approve" | "reject"): Promise<boolean> {
	const worker = exports.WeekWorker.getByName(weekObjectName(company, week), NEAR_THE_DATABASE);
	for (const pause of [0, 250, 1000]) {
		if (pause > 0) await new Promise((resolve) => setTimeout(resolve, pause));
		try {
			const woken = await worker.reviewed(approval, decision);
			if (woken === "delivered" || woken === "duplicate") return true;
			// The call no longer waits (it ended, or its deadline passed), or never waited here.
			console.error(`The week's worker wasn't woken for ${approval}: ${woken}.`);
			return false;
		} catch (error) {
			console.error(`The week's worker couldn't be woken for ${approval}: ${error instanceof Error ? error.message : String(error)}`);
		}
	}
	return false;
}
