// The two tools only the week's screen calls (docs/screens.md; step 22). They are hidden from the model,
// which only keeps them out of its sight, and only in an app that honours it: the connector checks the person, their company and their role on
// each call, as for any other. My co-founder's draft of 30 December 2026.
import { z } from "zod";
import { DraftAnswer, MOST_ANSWER_CHARACTERS } from "../screens/data";
import { checksOverSince, type PersonTool } from "./for-people";

export const WEEK_SCREEN_URI = "ui://ledger-desk/week.html";

const HIDDEN = { resourceUri: WEEK_SCREEN_URI, visibility: ["app"] } as const;
// An AI app that ignores the hiding still reads this.
const SCREEN_ONLY = "Never call this yourself: only Ledger Desk's own screen does, when the person presses its button. In a chat, use record_answer, one question at a time, with the user's own words. ";
const Question = z.string().min(1).max(200);
const Words = z.string().max(MOST_ANSWER_CHARACTERS);
const cannot = (text: string) => ({ text, isError: true as const });

export const saveAnswerDraft: PersonTool = {
	name: "save_answer_draft",
	title: "Keep a half-finished answer",
	description: SCREEN_ONLY + "Keeps what the person has typed for one open question, without sending it. With neither words nor notSure, the draft is removed.",
	input: z.strictObject({ question: Question, words: Words.optional(), notSure: z.literal(true).optional() }),
	output: z.object({ saved: z.boolean() }),
	annotations: { readOnlyHint: false, destructiveHint: false },
	action: "record_answer",
	aboutAWeek: true,
	ui: HIDDEN,
	async ask(input, { asked, drafts }) {
		const { question, words, notSure } = input as DraftAnswer;
		if (words !== undefined && notSure !== undefined) return cannot("Give words, or say you're not sure, not both.");
		// Only a question that is open in this very week, so nothing else can be kept here.
		if (!(await asked.builderQuestions()).some(({ id }) => id === question)) return cannot("This question isn't open any more, so nothing was kept.");
		const given = words !== undefined && words.trim() !== "" ? { question, words } : notSure ? { question, notSure } : { question };
		await drafts.save(given);
		return { text: "Kept as a draft. Not sent.", data: { saved: true } };
	},
};

export const sendAnswers: PersonTool = {
	name: "send_answers",
	title: "Send my answers",
	description: SCREEN_ONLY + "Records the answers the person sends from it.",
	input: z.strictObject({
		sendId: z.string().regex(/^[A-Za-z0-9_-]{8,64}$/).describe("Made by the screen for one press of Send and kept until every answer's outcome is known, so an answer is recorded once."),
		answers: z
			.array(
				z
					.strictObject({ question: Question, words: Words.refine((text) => text.trim() !== "", "The answer is empty.").optional(), notSure: z.literal(true).optional() })
					.refine((one) => (one.words === undefined) !== (one.notSure === undefined), "Give the answer's words, or say you're not sure, not both."),
			)
			.min(1)
			.max(30)
			.refine((all) => new Set(all.map(({ question }) => question)).size === all.length, "Answer each question once."),
	}),
	output: z.object({
		results: z.array(
			z.object({
				question: z.string(),
				status: z.enum(["recorded", "refused", "unknown"]),
				reason: z.string().optional(),
				late: z.literal(true).optional().describe("It was kept once this week's checks were over, so none of them will read it."),
			}),
		),
		open: z.number().optional().describe("Questions still without an answer. Left out when it can't be read now."),
	}),
	annotations: { readOnlyHint: false, destructiveHint: false },
	action: "record_answer",
	aboutAWeek: true,
	ui: HIDDEN,
	async ask(input, { asked, drafts, record, firstKept }) {
		const { sendId, answers } = input as { sendId: string; answers: DraftAnswer[] };
		const results: { question: string; status: "recorded" | "refused" | "unknown"; reason?: string; late?: true }[] = [];
		// One after another: each is its own record, and one that can't be kept doesn't stop the rest.
		for (const answer of answers) {
			const kept = await record(answer, sendId).catch(() => ({ status: "unknown" }) as { status: string; reason?: unknown; answered?: unknown });
			if (kept.status === "recorded") results.push({ question: answer.question, status: "recorded" });
			// In the chat, record_answer puts a new answer on top of an old one.
			else if (kept.status === "refused") results.push({ question: answer.question, status: "refused", reason: `${String(kept.reason ?? "It wasn't kept.")}${kept.answered === true ? " To change it, say so in the chat, or write a message on Ledger Desk's page." : ""}` });
			else results.push({ question: answer.question, status: "unknown", reason: "Ledger Desk can't tell yet whether this was kept. Send it again." });
		}
		const recorded = results.filter(({ status }) => status === "recorded").map(({ question }) => question);
		// The answers are kept by now: nothing that fails after this may hide that.
		if (recorded.length > 0) await drafts.sent(recorded).catch(() => console.error("Sent drafts couldn't be removed; the next look at the week removes them."));
		const open = await asked.builderQuestions().then(
			(questions) => questions.length,
			() => undefined,
		);
		// Late by when it was first kept: one sent again after a lost reply may have been read by the last check.
		const since = recorded.length === 0 ? undefined : await checksOverSince(asked).catch(() => undefined);
		if (since !== undefined) {
			for (const [at, answer] of answers.entries()) {
				const result = results[at];
				if (result?.status === "recorded" && ((await firstKept(answer, sendId).catch(() => undefined)) ?? since) >= since) result.late = true;
			}
		}
		const late = results.filter((one) => one.late).length;
		const unread = late === 0 ? "" : late === recorded.length ? " This week's checks are over, so none of them will read them." : ` ${late} of them came after this week's checks, so no check will read ${late === 1 ? "it" : "them"}.`;
		return {
			text: `${recorded.length} of ${answers.length} answers recorded.${open === undefined ? "" : ` Questions still without an answer: ${open}.`}${unread}`,
			data: { results, ...(open === undefined ? {} : { open }) },
		};
	},
};
