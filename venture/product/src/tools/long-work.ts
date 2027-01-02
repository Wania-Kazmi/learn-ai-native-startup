// Long work from a person's own Claude or ChatGPT (step 23; docs/long-work.md; docs/mcp-tools.md; spec.md,
// section 16): a builder starts a week's check from the chat, and anyone who may see the week asks whether it
// is done. My co-founder's draft of 2 January 2027, from my choices of 1 January.
//
// - Starting the check is the one thing in the chat that can't be undone, so the person says yes first. It is
//   the same act as the button on Ledger Desk's page, "I've sent everything", and nothing more: nobody
//   approves a week here.
// - Where the week already stands decides first, so nobody is asked about a week with no bank export, one whose
//   check has started, or one already said to be all sent. Whether a check can start right now isn't known here:
//   after a yes, the answer says whether it started or is only recorded.
// - Who asks, their company and their yes come from the context, never from the tool's input.
import { z } from "zod";
import type { Job } from "../long-work/job";
import { YES_MINUTES } from "../long-work/seal";
import { weekInWords } from "../week/dates";
import { cannot, type Confirmation, type PersonAnswer, type PersonContext, type PersonTool, READS, weekPage } from "./for-people";

const AnswerBy = z.string().describe("When the wait for the builder's answers ends, in UTC.");
const Open = z.number().int().describe("Questions with no answer yet.");
const Next = z.string().describe("What can be done next.");

// Said where everything is recorded as sent and no check has started, as the page says it. Why is for Ledger
// Desk: nothing the builder can do changes it.
const NOT_YET = "The week's check hasn't started yet. There's nothing more to do now: Ledger Desk takes it from here.";
const recorded = (week: string, first: string): PersonAnswer => ({ text: `${first} ${NOT_YET}`, data: { week, status: "waiting", next: NOT_YET } });

// What a check came to, once it is done: start_week_check's answer then, and the result of its job.
export function resultOf({ handle, week, checked, openQuestions, answerBy, stands, next }: Job): PersonAnswer {
	const until = answerBy === undefined ? "" : ` The wait ends at ${answerBy}.`;
	const text = `${week}: ${stands}${until} ${next}`;
	const data = { week, status: checked === true ? "checked" : "not_checked", job: handle, ...(openQuestions === undefined ? {} : { openQuestions }), ...(answerBy === undefined ? {} : { answerBy }), next };
	return checked === true ? { text, data } : { text, data, isError: true };
}

function followed(job: Job, first: string): PersonAnswer {
	if (job.status === "completed") return resultOf(job);
	// Recorded isn't started: until its Workflow is made, nobody is told that the check has begun.
	const begun = job.begun !== false;
	const next = `${job.next} The chat can go on meanwhile. To see whether it is done, use get_job_status with this job: ${job.handle}`;
	return { text: `${begun ? first : job.stands} ${next}`, data: { week: job.week, status: begun ? "started" : "waiting", job: job.handle, next }, job };
}

// What the week's own state answers before anybody is asked anything, or undefined when its check can start.
async function decidedAlready(context: PersonContext): Promise<PersonAnswer | undefined> {
	const { week, asked, work, principal } = context;
	const [process, approvals] = await Promise.all([asked.processState(), asked.approvals()]);
	if (process === undefined || process.exportInAt === null) {
		// Writing down that it is in may have failed just after the import. The builder's own records know, and the
		// page's button asks them too (src/week-worker.ts), so nobody is told that it isn't in before they are asked.
		const { status } = await asked.bankWeek(principal);
		if (status === "unavailable") return cannot(`Ledger Desk can't tell right now whether the bank export for ${week} is in. Try again in a moment.`);
		if (status !== "read") return cannot(`The bank export for ${week} isn't in yet, so there is nothing to check. The builder adds it on Ledger Desk's page: ${weekPage(context)}`);
	}
	if (process !== undefined && process.state !== "waiting") {
		const job = await work.ofTheWeek();
		if (job !== undefined) return followed(job, `The check of ${week} had already started.`);
	}
	// On step 18's release a week has no process of its own, so only an approval tells that it was checked.
	if (approvals.length > 0) return { text: `${week} was checked already. Use get_week_status to see where it stands.`, data: { week, status: "checked", next: "Use get_week_status to see where it stands." } };
	return process === undefined || process.sentEverythingAt === null ? undefined : recorded(week, `Everything for ${week} was already said to be sent.`);
}

export const startWeekCheck: PersonTool = {
	name: "start_week_check",
	title: "Start a week's check",
	description:
		"Tells Ledger Desk that the user has sent everything for one week, and starts the week's check, which can't be stopped or started again. Use it when the user says everything is sent, or asks to start the check. The user is asked first. Most apps show them a box from Ledger Desk: tell them to look for it, and that they can start the check on Ledger Desk's page if none shows up. If this gives you a question instead, ask it yourself and wait for their yes. The check then goes on by itself as a job. Not for seeing where a week stands: use get_week_status.",
	input: z.strictObject({}),
	// One shape for all it may answer, and for the result of its job.
	output: z.object({
		week: z.string(),
		status: z
			.enum(["needs_confirmation", "not_started", "waiting", "started", "checked", "not_checked"])
			.describe("needs_confirmation: nothing has started, ask the user first. not_started: the user didn't say yes. waiting: recorded, and the check starts later. started: the check is under way. checked: the week was checked. not_checked: it wasn't, and next says what it needs."),
		job: z.string().optional().describe("The check's job, for get_job_status."),
		question: z.string().optional().describe("What to ask the user, word for word."),
		confirmation: z.string().optional().describe("The code for the second call, only after the user said yes."),
		openQuestions: Open.optional(),
		answerBy: AnswerBy.optional(),
		next: Next,
	}),
	annotations: { readOnlyHint: false, destructiveHint: true },
	action: "sent_everything",
	aboutAWeek: true,
	async confirm(_input, context): Promise<Confirmation | PersonAnswer> {
		const { week, work } = context;
		const decided = await decidedAlready(context);
		if (decided !== undefined) return decided;
		const question = `Start the check of week ${week} (${weekInWords(week) ?? week}) for ${work.companyName}? It tells Ledger Desk that everything is sent, and checks what is in so far. Once it starts, it can't be stopped or started again. You can still answer its questions after.`;
		const later = "Call this again when the user wants the check to start.";
		return {
			question,
			box: "Yes, start the check now",
			declined: { text: `The check of ${week} wasn't started, and nothing was recorded, because the user didn't say yes. ${later}`, data: { week, status: "not_started", next: later } },
			withCode: (code) => ({
				text: `Nothing has started yet. Ask the user: "${question}" Only if they say yes, call start_week_check again with the same week and this confirmation, which works for ${YES_MINUTES} minutes: ${code}`,
				data: { week, status: "needs_confirmation", question, confirmation: code, next: "Ask the user, and call this again with the confirmation only if they say yes." },
				asks: true,
			}),
		};
	},
	async ask(_input, { week, work }) {
		// The connector comes here only with a yes. Without one nothing starts, whoever calls.
		if (work.yes === undefined) return cannot("Nothing was started: the user hasn't said yes.");
		const said = await work.start(work.yes);
		if (said.status === "refused") return cannot("Only a builder in your company can start the check. Ask them.");
		const job = said.start.status === "waiting" ? undefined : await work.ofTheWeek();
		if (job === undefined) return recorded(week, "Thanks: that's recorded.");
		return followed(job, said.start.status === "started" ? `The check of ${week} has started.` : `The check of ${week} had already started.`);
	},
};

export const getJobStatus: PersonTool = {
	name: "get_job_status",
	title: "Is the check done?",
	description:
		"Says whether a week's check that was started from a chat is done, and how it went. Use it with the job start_week_check gave, when the user asks if the check is done. Without a job, or for where a week stands now, use get_week_status.",
	input: z.strictObject({ job: z.string().min(1).max(200).describe("The job, exactly as start_week_check gave it.") }),
	output: z.object({
		job: z.string(),
		week: z.string(),
		status: z.enum(["working", "completed"]),
		checked: z.boolean().optional().describe("Once it is completed: whether the week was checked. If not, stands says why."),
		openQuestions: Open.optional(),
		answerBy: AnswerBy.optional(),
		stands: z.string(),
		next: Next,
		startedAt: z.string(),
		updatedAt: z.string(),
	}),
	annotations: READS,
	action: "read_week",
	aboutAWeek: false,
	async ask(input, { work }) {
		const job = await work.byHandle((input as { job: string }).job);
		// The same words for a made-up job and for another company's.
		if (job === undefined) return cannot("There is no such job here. Use list_weeks to see the weeks and where each one stands.");
		const { handle, begun: _begun, ...rest } = job;
		const until = job.answerBy === undefined ? "" : ` The wait ends at ${job.answerBy}.`;
		return { text: `${job.week}: ${job.stands}${until} ${job.next}`, data: { job: handle, ...rest } };
	},
};
