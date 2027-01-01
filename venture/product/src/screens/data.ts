// What the week's screen receives (docs/screens.md): the same data the tool's text answer holds. Shared
// by the server and the screen, so it imports nothing of either. My co-founder's draft of 30 December 2026.
import { z } from "zod";

const Payment = z.object({ date: z.string(), bankWords: z.string(), direction: z.enum(["in", "out"]), amount: z.string(), currency: z.string() });
export const DraftAnswer = z.object({ question: z.string(), words: z.string().optional(), notSure: z.literal(true).optional() });

export const WeekData = z.object({
	week: z.string(),
	from: z.string(),
	to: z.string(),
	stands: z.string().describe("Where the week stands."),
	open: z.number().describe("How many wait for an answer in all. At most 30 are listed; the rest follow once these are answered."),
	questions: z.array(
		z.object({
			id: z.string(),
			asks: z.string().describe("What to ask the user."),
			reason: z.string().describe("Why Ledger Desk has to ask."),
			payment: Payment.optional(),
			receiptFile: z.string().optional(),
			alike: z.string().optional().describe("Which one it is, when another payment or receipt of the week looks exactly the same."),
		}),
	),
	payments: z.array(Payment.extend({ id: z.string() })).describe("The week's bank payments."),
	paymentsLeftOut: z.number().describe("Payments not listed here."),
	paymentsAre: z.enum(["listed", "not-in", "unavailable", "not-for-this-role"]).describe("Whether the payments are listed, or why not."),
	answered: z.number().optional().describe("How many were answered, but aren't settled yet, if any. An answer fills nothing in by itself."),
	next: z.string().describe("What happens next, and what an answer given now is still worth."),
	answerBy: z.string().optional().describe("Until when Ledger Desk waits for the answers, while it does."),
	draft: z.array(DraftAnswer).describe("Answers this person began on the screen and hasn't sent. Not recorded: never send them without asking."),
	canAnswer: z.boolean(),
	canReview: z.boolean(),
	page: z.string().describe("The week on Ledger Desk's own page."),
});
export type WeekData = z.infer<typeof WeekData>;
export type DraftAnswer = z.infer<typeof DraftAnswer>;

// What our reviewer's page gets besides (src/screens/for-review.ts), because the approval rests on it. It is
// never part of a tool's answer to an AI app, so it has no limit.
export interface ForReviewer {
	// The builder's latest answer to a question, by the question's ID. The question is still open: an
	// answer fills nothing in by itself.
	readonly answers: Readonly<Record<string, { words?: string; notSure?: true }>>;
	// By the payment's ID: what is filled in and what that rests on, what isn't known, and whether another
	// payment of the week looks the same. Left out, with the papers, when the records can't be read now.
	readonly payments?: Readonly<Record<string, { filled: { field: string; value: string; restsOn: string }[]; missing: string[]; twin: boolean }>>;
	// Each paper the builder sent, as it was read. "unsure" names the parts that weren't clear.
	readonly papers?: readonly { fileName: string; read: { part: string; words: string }[]; unsure: string[]; notRead?: true }[];
	// What the builder wrote in the chat, oldest first.
	readonly messages: readonly string[];
}

export const MOST_PAYMENTS = 100;
export const MOST_ANSWER_CHARACTERS = 500;

// The most a screen receives, as UTF-8 JSON (my co-founder's default, docs/screens.md).
export const SCREEN_BUDGET_BYTES = 64 * 1024;
const bytesOf = (value: unknown) => new TextEncoder().encode(JSON.stringify(value)).length;

// The data within its budget: payments are left out first, then questions, always the last ones, with
// the drafts of the questions that went. The counts still say how many there are.
export function withinBudget(data: WeekData): WeekData {
	let over = bytesOf(data) - SCREEN_BUDGET_BYTES;
	if (over <= 0) return data;
	const payments = [...data.payments];
	const questions = [...data.questions];
	let draft = data.draft;
	// paymentsLeftOut may grow by a few digits.
	over += 8;
	while (over > 0 && payments.length > 0) over -= bytesOf(payments.pop()) + 1;
	while (over > 0 && questions.length > 0) {
		const gone = questions.pop();
		over -= bytesOf(gone) + 1;
		const kept = draft.filter(({ question }) => question !== gone?.id);
		over -= bytesOf(draft) - bytesOf(kept);
		draft = kept;
	}
	return { ...data, payments, paymentsLeftOut: data.paymentsLeftOut + data.payments.length - payments.length, questions, draft };
}
