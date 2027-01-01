// The coordinator of the week's worker (spec.md, section 11.8; book lesson 34.7): one Durable Object
// per worker, named "worker:agent:week-worker", that every week's process asks before it acts. It
// holds four things in its own storage:
//
// - the budget: what the worker's model runs may spend in one UTC day, in US dollars. Each model step
//   reserves an estimate before its run and settles what the run cost after it;
// - a lock per company and week, held by one process step at a time, for a while at most;
// - the stop switch, which stops new work and lets a step that is running finish;
// - the weeks it tracks, because no query can see every company's rows (each company's rows are
//   walled off by row-level security), and the hourly check must visit every week.
//
// Every read, decision and write of one call is made with no await in between, in this object's
// synchronous storage, so two calls at once can't both take the last of the budget or the same lock.
// Amounts are kept in millionths of a dollar, as whole numbers.
import { DurableObject } from "cloudflare:workers";

export const COORDINATOR_NAME = "worker:agent:week-worker";

// The budget's cap when the Worker's settings don't give one (spec.md, section 11.8: mine to confirm).
const DEFAULT_CAP_USD = 1;
const MICRO = 1_000_000;

interface Budget {
	reserved: number;
	spent: number;
	// What each holder reserved and hasn't settled yet.
	holds: Record<string, number>;
}

interface Lock {
	holder: string;
	until: number;
}

export interface StopSwitch {
	stopped: boolean;
	by?: string;
	reason?: string;
	at?: number;
}

export interface TrackedWeek {
	company: string;
	week: string;
}

const toMicro = (usd: number) => Math.max(0, Math.round(usd * MICRO));
const toUsd = (micro: number) => micro / MICRO;

// The UTC day of a moment, as YYYY-MM-DD.
export const utcDay = (now: number) => new Date(now).toISOString().slice(0, 10);

const lockKey = (company: string, week: string) => `lock:${JSON.stringify([company, week])}`;
const weekKey = (company: string, week: string) => `week:${JSON.stringify([company, week])}`;
// The day a holder's run was settled on.
const settledKey = (holder: string) => `settled:${holder}`;
const SETTLED_KEPT_MS = 7 * 24 * 60 * 60 * 1000;

// Only the founder, who runs the service (spec.md, section 3), may flip the switch, and no page, address
// or command reaches it yet. Both are mine to decide (spec.md, "Mine to decide").
const mayFlip = (by: string) => /^founder:[^:\s]+$/.test(by);

export class Coordinator extends DurableObject<Env> {
	get #kv(): SyncKvStorage {
		return this.ctx.storage.kv;
	}

	#capMicro(): number {
		const set = Number((this.env as { MODEL_BUDGET_USD_PER_DAY?: string }).MODEL_BUDGET_USD_PER_DAY);
		return toMicro(Number.isFinite(set) && set >= 0 ? set : DEFAULT_CAP_USD);
	}

	// Reserves an estimate for one model run, before it runs. A holder that already holds a reservation
	// for the day keeps it, so a step tried again reserves once. One whose run was already settled, by a
	// try whose own answer was lost, reserves nothing: that run is over, and its cost is counted.
	reserve(holder: string, estimateUsd: number, now: number): { ok: true; day: string } | { ok: false; reason: string; day: string } {
		const settled = this.#kv.get<string>(settledKey(holder));
		if (settled !== undefined) return { ok: true, day: settled };
		const day = utcDay(now);
		const key = `budget:${day}`;
		const budget = this.#kv.get<Budget>(key) ?? { reserved: 0, spent: 0, holds: {} };
		if (budget.holds[holder] !== undefined) return { ok: true, day };
		const amount = toMicro(estimateUsd);
		const cap = this.#capMicro();
		if (budget.reserved + budget.spent + amount > cap) {
			return {
				ok: false,
				reason: `The worker's model budget for ${day} (US$${toUsd(cap).toFixed(2)}) can't hold another run: US$${toUsd(budget.spent).toFixed(2)} is spent and US$${toUsd(budget.reserved).toFixed(2)} is kept for runs under way.`,
				day,
			};
		}
		budget.holds[holder] = amount;
		budget.reserved += amount;
		this.#kv.put(key, budget);
		return { ok: true, day };
	}

	// After the run: its reservation is given back, and what it cost is counted. Settling twice counts
	// once.
	settle(holder: string, day: string, costUsd: number): void {
		const key = `budget:${day}`;
		const budget = this.#kv.get<Budget>(key);
		const held = budget?.holds[holder];
		if (budget === undefined || held === undefined) return;
		delete budget.holds[holder];
		budget.reserved -= held;
		budget.spent += toMicro(costUsd);
		this.#kv.put(key, budget);
		// Kept while a step could still be tried again, never for long: a holder names its company.
		for (const [kept, on] of [...this.#kv.list<string>({ prefix: settledKey("") })]) if (Date.parse(day) - Date.parse(on) > SETTLED_KEPT_MS) this.#kv.delete(kept);
		this.#kv.put(settledKey(holder), day);
	}

	spent(day: string): { reservedUsd: number; spentUsd: number; capUsd: number } {
		const budget = this.#kv.get<Budget>(`budget:${day}`) ?? { reserved: 0, spent: 0, holds: {} };
		return { reservedUsd: toUsd(budget.reserved), spentUsd: toUsd(budget.spent), capUsd: toUsd(this.#capMicro()) };
	}

	// One holder at a time for a company's week, for ttlMs at most: a holder that crashed frees it when
	// its time is up. The holder that has it may take it again, which extends it.
	lock(company: string, week: string, holder: string, ttlMs: number, now: number): { ok: true } | { ok: false; heldBy: string; until: number } {
		const key = lockKey(company, week);
		const held = this.#kv.get<Lock>(key);
		if (held !== undefined && held.holder !== holder && held.until > now) return { ok: false, heldBy: held.holder, until: held.until };
		this.#kv.put(key, { holder, until: now + ttlMs });
		return { ok: true };
	}

	// Only its holder frees a lock.
	unlock(company: string, week: string, holder: string): void {
		const key = lockKey(company, week);
		if (this.#kv.get<Lock>(key)?.holder === holder) this.#kv.delete(key);
	}

	// The stop switch. Each flip is kept, numbered in order, with who, why and when.
	stopped(): StopSwitch {
		return this.#kv.get<StopSwitch>("switch") ?? { stopped: false };
	}

	stop(by: string, reason: string): { stopped: boolean; refused?: string } {
		return this.#flip(by, true, reason);
	}

	resume(by: string): { stopped: boolean; refused?: string } {
		return this.#flip(by, false, "resumed");
	}

	#flip(by: string, stopped: boolean, reason: string): { stopped: boolean; refused?: string } {
		const now = this.stopped();
		if (!mayFlip(by)) return { stopped: now.stopped, refused: `${by} may not flip the stop switch: only the founder may.` };
		const at = Date.now();
		// Each flip is numbered, so two in the same millisecond are still listed in the order made.
		const seq = (this.#kv.get<number>("flip-seq") ?? 0) + 1;
		this.#kv.put("flip-seq", seq);
		this.#kv.put("switch", { stopped, by, reason, at });
		this.#kv.put(`flip:${String(seq).padStart(12, "0")}`, { stopped, by, reason, at });
		return { stopped };
	}

	// Every flip of the switch, oldest first.
	flips(): StopSwitch[] {
		return [...this.#kv.list<StopSwitch>({ prefix: "flip:" })].map(([, flip]) => flip);
	}

	// The weeks the hourly check visits: each from its first export until its process has ended and the
	// check has seen its Workflow end.
	track(company: string, week: string): void {
		const key = weekKey(company, week);
		if (this.#kv.get(key) === undefined) this.#kv.put(key, { company, week });
	}

	untrack(company: string, week: string): void {
		this.#kv.delete(weekKey(company, week));
	}

	tracked(): TrackedWeek[] {
		return [...this.#kv.list<TrackedWeek>({ prefix: "week:" })].map(([, week]) => week);
	}
}
