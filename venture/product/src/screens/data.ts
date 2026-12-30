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
	open: z.number().describe("How many are open in all. At most 30 are listed; the rest follow once these are answered."),
	questions: z.array(
		z.object({
			id: z.string(),
			asks: z.string().describe("What to ask the user."),
			reason: z.string().describe("Why Ledger Desk has to ask."),
			payment: Payment.optional(),
			receiptFile: z.string().optional(),
		}),
	),
	payments: z.array(Payment.extend({ id: z.string() })).describe("The week's bank payments."),
	paymentsLeftOut: z.number().describe("Payments not listed here."),
	paymentsAre: z.enum(["listed", "not-in", "unavailable", "not-for-this-role"]).describe("Whether the payments are listed, or why not."),
	next: z.string().describe("What happens next, when no question is open."),
	draft: z.array(DraftAnswer).describe("Answers this person began on the screen and hasn't sent. Not recorded: never send them without asking."),
	canAnswer: z.boolean(),
	canReview: z.boolean(),
	page: z.string().describe("The week on Ledger Desk's own page."),
});
export type WeekData = z.infer<typeof WeekData>;
export type DraftAnswer = z.infer<typeof DraftAnswer>;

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
