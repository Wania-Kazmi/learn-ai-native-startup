// Who asked to be told of what, and where (docs/long-work.md; spec.md, section 16): one Durable Object for each
// company. My co-founder's draft of 2 January 2027.
//
// - A wish is one person's, through one AI app, for one kind of moment, at one address. It lasts a day at most,
//   and the app asks again to keep it. Then it is deleted.
// - It is kept here, and not in a table of the company's records: it isn't one of them, and the address and its
//   secret are the AI app's own.
// - The secret is the app's way to know that a notice is Ledger Desk's. It leaves this object only for the code
//   that signs one (./deliver.ts), and never goes on the Queue, in a log or in an answer.
// - Whether a person may still be told isn't decided here, but from their place in the company, each time.
import { DurableObject } from "cloudflare:workers";
import type { Moment } from "./moments";

export const subscribersName = (company: string) => `org:${company}:subscribers`;

export interface Wish {
	// Worked out from whose it is, the app, the address and the moment, so asking again changes this one.
	readonly id: string;
	// The sign-in's own ID for the person.
	readonly user: string;
	readonly app: string;
	readonly name: Moment;
	readonly url: string;
	readonly secret: string;
	// Whether the app could renew its connection by itself when it asked.
	readonly renews: boolean;
}

export interface KeptWish extends Wish {
	// When the app last asked, and when the wish ends.
	readonly askedAt: number;
	readonly ends: number;
	// The secret before this one, for a while after a change.
	readonly before?: { readonly secret: string; readonly until: number };
}

const MINUTE = 60 * 1000;
// My co-founder's defaults, mine to confirm: what one person may have running, how many addresses Ledger Desk
// asks for a proof in a minute for them, and how long a notice carries the old secret's signature too.
export const MOST_WISHES = 20;
export const MOST_PROOFS = 10;
const BOTH_SECRETS_MS = 10 * MINUTE;

const WISH = "wish:";
const PROOFS = "proofs:";

export class Subscribers extends DurableObject<Env> {
	#running(id: string): KeptWish | undefined {
		const kept = this.ctx.storage.kv.get<KeptWish>(WISH + id);
		return kept !== undefined && kept.ends > Date.now() ? kept : undefined;
	}

	#all(): KeptWish[] {
		const now = Date.now();
		return [...this.ctx.storage.kv.list<KeptWish>({ prefix: WISH })].map(([, kept]) => kept).filter(({ ends }) => ends > now);
	}

	#hasRoom({ id, user }: Pick<Wish, "id" | "user">): boolean {
		return this.#running(id) !== undefined || this.#all().filter((kept) => kept.user === user).length < MOST_WISHES;
	}

	// Whether the address must prove itself before the wish is kept: not when it did for this very wish, with
	// the same secret. A proof is counted before it is asked for, so nobody can have Ledger Desk send requests
	// to other people's addresses without end.
	async begin({ id, user, secret }: Pick<Wish, "id" | "user" | "secret">): Promise<"proved" | "to-prove" | "no-room" | "too-many-proofs"> {
		if (!this.#hasRoom({ id, user })) return "no-room";
		if (this.#running(id)?.secret === secret) return "proved";
		const now = Date.now();
		const lately = (this.ctx.storage.kv.get<number[]>(PROOFS + user) ?? []).filter((at) => at > now - MINUTE);
		if (lately.length >= MOST_PROOFS) return "too-many-proofs";
		this.ctx.storage.kv.put(PROOFS + user, [...lately, now]);
		await this.#wakeBy(now + MINUTE);
		return "to-prove";
	}

	// Keeps a wish whose address proved itself, in place of the same one before it. When it ends, or undefined
	// when the person has too many.
	async keep(wish: Wish, lastsMs: number): Promise<number | undefined> {
		if (!this.#hasRoom(wish)) return undefined;
		const now = Date.now();
		const kept = this.#running(wish.id);
		// The secret before this one is kept only while notices are still signed with it too.
		const carried = kept?.before !== undefined && kept.before.until > now ? kept.before : undefined;
		const before = kept === undefined || kept.secret === wish.secret ? carried : { secret: kept.secret, until: now + BOTH_SECRETS_MS };
		const ends = now + lastsMs;
		this.ctx.storage.kv.put<KeptWish>(WISH + wish.id, { ...wish, askedAt: now, ends, ...(before === undefined ? {} : { before }) });
		await this.#wakeBy(ends);
		return ends;
	}

	// The wishes to be told of one kind of moment.
	wanting(name: Moment): string[] {
		return this.#all()
			.filter((kept) => kept.name === name)
			.map(({ id }) => id);
	}

	wish(id: string): KeptWish | undefined {
		return this.#running(id);
	}

	// Ends a wish: the app asked for it, or nobody may be told through it any more. Given when the app last
	// asked, only if it hasn't asked again since.
	forget(id: string, askedAt?: number): void {
		if (askedAt === undefined || this.ctx.storage.kv.get<KeptWish>(WISH + id)?.askedAt === askedAt) this.ctx.storage.kv.delete(WISH + id);
	}

	async #wakeBy(time: number): Promise<void> {
		const set = await this.ctx.storage.getAlarm();
		if (set === null || set > time) await this.ctx.storage.setAlarm(time);
	}

	// Deletes what is over, and comes back for the next.
	override async alarm(): Promise<void> {
		const now = Date.now();
		let next: number | undefined;
		const keepUntil = (key: string, ends: number) => {
			if (ends <= now) this.ctx.storage.kv.delete(key);
			else next = Math.min(next ?? ends, ends);
		};
		for (const [key, { ends }] of this.ctx.storage.kv.list<KeptWish>({ prefix: WISH })) keepUntil(key, ends);
		for (const [key, times] of this.ctx.storage.kv.list<number[]>({ prefix: PROOFS })) keepUntil(key, Math.max(...times) + MINUTE);
		if (next !== undefined) await this.ctx.storage.setAlarm(next);
	}
}
