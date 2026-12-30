// A person's half-finished answers (docs/screens.md): what they typed on the week's screen and haven't
// sent. One Durable Object for each person in each company, named from their verified sign-in, never from
// a tool's input, so they can close Claude and finish in ChatGPT. My co-founder's draft of 30 December 2026.
//
// - Nothing here is an answer: the case file gets one only when the person sends it.
// - A draft goes when its answer is sent, when it is emptied, when the week is next opened after its
//   question was answered some other way, and 30 days after its last change at the latest.
import { DurableObject } from "cloudflare:workers";
import type { DraftAnswer } from "./screens/data";

export const draftName = (company: string, userId: string) => `org:${company}:user:${userId}`;

const KEPT_MS = 30 * 24 * 60 * 60 * 1000;
const prefixOf = (week: string) => `draft:${week}:`;

interface Kept {
	draft: DraftAnswer;
	at: number;
}

export class ReviewDraft extends DurableObject<Env> {
	read(week: string): DraftAnswer[] {
		return [...this.ctx.storage.kv.list<Kept>({ prefix: prefixOf(week) })].map(([, { draft }]) => draft);
	}

	// Keeps one question's draft in place of the one before. An empty one is removed.
	async save(week: string, draft: DraftAnswer): Promise<void> {
		const key = prefixOf(week) + draft.question;
		if (draft.words === undefined && draft.notSure === undefined) this.ctx.storage.kv.delete(key);
		else this.ctx.storage.kv.put<Kept>(key, { draft, at: Date.now() });
		// The alarm is for the oldest draft, so a later save never keeps an older one longer.
		if ((await this.ctx.storage.getAlarm()) === null) await this.ctx.storage.setAlarm(Date.now() + KEPT_MS);
	}

	sent(week: string, questions: string[]): void {
		for (const question of questions) this.ctx.storage.kv.delete(prefixOf(week) + question);
	}

	override async alarm(): Promise<void> {
		const now = Date.now();
		let oldest: number | undefined;
		for (const [key, { at }] of this.ctx.storage.kv.list<Kept>({ prefix: "draft:" })) {
			if (at + KEPT_MS <= now) this.ctx.storage.kv.delete(key);
			else oldest = Math.min(oldest ?? at, at);
		}
		if (oldest !== undefined) await this.ctx.storage.setAlarm(oldest + KEPT_MS);
	}
}
