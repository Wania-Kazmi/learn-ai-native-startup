// What Ledger Desk tells people by itself (my choice of 1 January 2027; docs/long-work.md; spec.md, section
// 16): who may be told of each moment, what a notice says, and the two messages that carry one through the
// Queue. My co-founder's draft of 2 January 2027.
//
// - A notice is news, never permission: it lets nobody do anything they couldn't do before it.
// - It leaves Ledger Desk for an AI app, so it says only which week, what happened in one line, what comes next
//   and, where they matter, how many questions and until when. No payment, amount, question, file, person or
//   company is in one, and nothing in it tells a model what to do: it only says how things stand.
// - The words are made when it goes out, from the little the outbox keeps (./moments.ts).
import { z } from "zod";
import { STATE_WORDS } from "../process/ids";
import type { PersonRole } from "../roles";
import { canonicalJson, sha256Hex } from "../week/canonical";
import { isIsoWeek } from "../week/dates";
import { type Moment, Notice } from "./moments";

interface Told {
	readonly title: string;
	readonly description: string;
	// Whose news it is. Looked at again just before each notice goes out.
	readonly roles: readonly PersonRole[];
	readonly payload: z.ZodObject;
}

const Week = z.string().describe("The week, like 2026-W51.");
const Summary = z.string().describe("What happened, in one line.");
const Until = z.string().describe("Until when, in UTC.");
const Next = z.string().describe("What comes next, and where.");

export const TOLD: Readonly<Record<Moment, Told>> = {
	"week.answers_needed": {
		title: "A week waits for answers",
		description: "A week's questions wait for the builder's own answers, for two days at most.",
		roles: ["builder"],
		payload: z.strictObject({ week: Week, summary: Summary, questions: z.number().int().describe("How many questions wait."), until: Until, next: Next }),
	},
	// Only the reviewer who was asked is told (./deliver.ts).
	"week.ready_for_review": {
		title: "A week waits for a review",
		description: "A checked week waits for this reviewer's decision, for 24 hours. It is made on Ledger Desk's review page, never in an AI app.",
		roles: ["reviewer"],
		payload: z.strictObject({ week: Week, summary: Summary, until: Until, next: Next }),
	},
	"week.sent_back": {
		title: "A week is back",
		description: "A week was checked, approved and sent back to the builder, and its spreadsheet is ready.",
		roles: ["builder"],
		payload: z.strictObject({ week: Week, summary: Summary, next: Next }),
	},
	"week.stopped": {
		title: "A week's check stopped",
		description: "A week's check ended without sending the week back, or it isn't known yet whether it went back. A person must look at it.",
		roles: ["builder", "reviewer"],
		payload: z.strictObject({ week: Week, summary: Summary, next: Next }),
	},
};

export const mayBeTold = (role: string | undefined, name: Moment): boolean => (TOLD[name].roles as readonly (string | undefined)[]).includes(role);

const iso = (time: number) => new Date(time).toISOString();

function dataOf(week: string, notice: Notice): Record<string, unknown> {
	switch (notice.name) {
		case "week.answers_needed":
			return {
				week,
				summary: notice.questions === 1 ? `1 question about week ${week} waits for your answer.` : `${notice.questions} questions about week ${week} wait for your answers.`,
				questions: notice.questions,
				until: iso(notice.until),
				next: "They need the builder's own answers, in an AI app with Ledger Desk or on Ledger Desk's page. After that time the check goes on with what it has.",
			};
		case "week.ready_for_review":
			return {
				week,
				summary: `Week ${week} is checked and waits for your decision.`,
				until: iso(notice.until),
				next: "It is approved or rejected on Ledger Desk's review page, signed in. No AI app can do that.",
			};
		case "week.sent_back":
			return { week, summary: `Week ${week} was checked, approved and sent back. Its spreadsheet is ready.`, next: "The spreadsheet can be downloaded on Ledger Desk's page." };
		case "week.stopped":
			return { week, summary: `Week ${week}: ${STATE_WORDS[notice.state]}`, next: "A person at Ledger Desk must look at this week. Its status in Ledger Desk says more." };
	}
}

// On its way from the week to everyone who asked to be told: one message for each notice. Its ID names the
// notice and shows nothing of whose it is.
const QueuedNotice = z.strictObject({
	v: z.literal(1),
	source: z.literal("notice"),
	company: z.string().min(1),
	event: z.string().min(1),
	week: z.string().refine(isIsoWeek),
	notice: Notice,
});
// On its way to one of them: which wish (./subscribers.ts), never where to or the app's secret.
const QueuedDelivery = QueuedNotice.extend({ source: z.literal("notice-delivery"), wish: z.string().min(1) });
export type QueuedDelivery = z.infer<typeof QueuedDelivery>;

export const QueuedNews = z.discriminatedUnion("source", [QueuedNotice, QueuedDelivery]);
export type QueuedNews = z.infer<typeof QueuedNews>;

// Whether a message on the Queue is for ./deliver.ts, and not one of the bank feed's events.
export const isNews = (body: unknown): boolean => typeof body === "object" && body !== null && ["notice", "notice-delivery"].includes(String((body as { source?: unknown }).source));

// The message for a notice the week's outbox holds.
export function queuedNotice(company: string, event: { id: string; week: string; payload: unknown }): QueuedNews {
	return QueuedNotice.parse({ v: 1, source: "notice", company, event: `evt_${sha256Hex(canonicalJson([company, event.id])).slice(0, 32)}`, week: event.week, notice: event.payload });
}

// What the AI app gets: the same text however often it is sent, so an app can tell a notice it already has.
export function occurrenceOf({ event, week, notice }: Pick<QueuedNews, "event" | "week" | "notice">): string {
	return JSON.stringify({ eventId: event, name: notice.name, timestamp: iso(notice.at), data: dataOf(week, notice), cursor: null });
}
