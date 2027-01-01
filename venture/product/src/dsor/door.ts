// The door: the one way into a builder's own records (spec.md, sections 3, 5 and 6; the DSoR
// specification v1.4.0, section 21). The tools call it, and nothing else touches the builder's
// records. Every command runs the pipeline in order:
//
//   1. who is calling, for which company: the caller the Worker verified (the company names the
//      week's Durable Object, never a tool's input);
//   2. the idempotency claim, held by a lock on the command's one connection from the claim to the
//      outcome (DSOR-IDM-04): a claim already made replays its answer (DSOR-IDM-01c), and another
//      payload under it is IDEMPOTENCY_CONFLICT (DSOR-IDM-01d). The connection keeps its lock only
//      while its call runs (Store.keepAlive): a crash frees the lock within seconds, even when the
//      runtime leaves the crashed call's connection open. Then the week's lock, on the same
//      connection: one command at a time on a week, from its fresh state to its write;
//   3. authority, checked again in the database: an active member, with the role the contract
//      grants the operation, denied by default (DSOR-IDN-03a, DSOR-IDN-04a, DSOR-AUT-01b);
//   4. the adapter the company's settings name, and the input, which must fit the operation exactly
//      and name no company;
//   5. fresh state, read from the builder's records now;
//   6. the controls: the admitted rules for each field (K5, K8), when it is recorded and again before
//      the week goes back, and for a week going back, our reviewer's approval of this very week,
//      checked again now (DSOR-APR-03a to 03c);
//   7. the decision, recorded with the claim before any answer, a refusal included (DSOR-EXE-02);
//   8. an intent, recorded before the write (DSOR-EXE-03a), then the write, under a key derived from
//      the claim (DSOR-IDM-03), then its outcome: COMMITTED, FAILED, or OUTCOME_UNKNOWN when the
//      answer was lost (DSOR-EXE-04b), never success or failure.
//
// A replay runs nothing new. The exceptions are a claim whose write never ran or that its lookup by
// key shows never happened: it is decided again, on fresh state, and written once, under the same
// key (DSOR-UNK-02). Only I settle what's left, by a reconciliation (DSOR-UNK-04a).
//
// Times that decide anything (an approval's expiry) are the Worker's own clock, passed to SQL.
import type { Client } from "@neondatabase/serverless";
import { connectionTo, endConnection } from "../connection";
import { z } from "zod";
import { isAmount, isCurrency, isLineAmount, LINE_WHOLE_DIGITS, money, sum, toMinor } from "../money";
import { ADMITTED_RULES } from "../rules/admitted";
import { FIELDS } from "../rules/load";
import { canonicalJson, sha256Hex } from "../week/canonical";
import { k5Failures, k8Failures, type FieldRecord, type QuestionAbout } from "../week/check";
import { inWeek, isIsoWeek } from "../week/dates";
import { importFingerprint, weekFingerprint } from "../week/fingerprint";
import type { BankLine } from "../week/import";
import { MAX_PAPER_BYTES, sniffMediaType } from "../week/media";
import { canBeKept, NOT_KEPT_WORDS } from "../week/text";
import { grantsFor, refusalOf } from "../roles";
import { createFakeAdapter } from "./adapters/fake";
import { createNativeNeonAdapter, type NativeNeonEnv } from "./adapters/native-neon";
import { PORT_OPERATIONS, PortError, type BuilderRecordsPort, type ImportWeekInput, type PaperInfo, type PortOperation, type Tenant } from "./port";

export interface DoorEnv extends NativeNeonEnv {
	// Only the tests say "yes": outside them, a company set to the fake adapter is refused.
	readonly ALLOW_FAKE_ADAPTER?: string;
}

// Who is calling: the company and the principal the Worker verified, never a tool's input.
export interface Caller {
	readonly company: string;
	readonly principal: string;
}

export type DenyCode = "FORBIDDEN" | "NOT_FOUND" | "INVALID" | "CONTROL" | "APPROVAL_MISMATCH" | "CONFLICT";

export type CommandAnswer =
	| { outcome: "COMMITTED"; decision: string; replayed: boolean; value: unknown }
	| { outcome: "DENIED"; decision: string; code: DenyCode; reason: string; replayed: boolean }
	| { outcome: "PENDING_APPROVAL"; decision: string; reason: string; replayed: boolean }
	| { outcome: "FAILED"; decision: string; reason: string; replayed: boolean }
	| { outcome: "OUTCOME_UNKNOWN"; decision: string }
	| { outcome: "EXECUTING"; decision?: string }
	| { outcome: "EVIDENCE_STORE_UNAVAILABLE" }
	| { outcome: "IDEMPOTENCY_CONFLICT" };

export interface WeekView {
	week: string;
	import: { fingerprint: string; control: ImportWeekInput["control"] };
	sentBack: boolean;
	lines: BankLine[];
	papers: PaperInfo[];
	fields: FieldRecord[];
}

// A paper's file, for the reader: its bytes never leave the worker's tool for the model.
export interface PaperFile {
	paper: PaperInfo;
	bytes: Uint8Array;
}

export type QueryAnswer<T> = { outcome: "OK"; value: T } | { outcome: "DENIED"; code: DenyCode; reason: string } | { outcome: "EVIDENCE_STORE_UNAVAILABLE" };

export type QueryRequest = { operation: "show_week"; input: unknown } | { operation: "get_paper"; input: unknown };

export interface CommandRequest {
	readonly operation: string;
	readonly key: string;
	readonly input: unknown;
}

export interface ReconcileRequest {
	// The command to settle: who sent it, its operation and its key.
	readonly principal: string;
	readonly operation: string;
	readonly key: string;
	// What I found in the builder's records, when the lookup by key can't tell.
	readonly settle?: "applied" | "not_applied";
}

export interface Door {
	command(caller: Caller, request: CommandRequest): Promise<CommandAnswer>;
	query(caller: Caller, request: { operation: "show_week"; input: unknown }): Promise<QueryAnswer<WeekView>>;
	query(caller: Caller, request: { operation: "get_paper"; input: unknown }): Promise<QueryAnswer<PaperFile>>;
	reconcile(caller: Caller, request: ReconcileRequest): Promise<CommandAnswer>;
}

// The role contract (spec.md, section 3): what each role may do. Anything not named is denied. From
// step 20 (spec.md, section 13.1), both are made from the one table in src/roles.ts, so they are what
// they were: a builder imports and adds papers, a feed only imports, the worker records fields, sends
// a week back and reads, and our reviewer, a viewer and I do nothing here.
export const GRANTS: Readonly<Record<string, readonly string[]>> = grantsFor(PORT_OPERATIONS);
export const QUERY_GRANTS: Readonly<Record<string, readonly string[]>> = grantsFor(["show_week", "get_paper"]);

const ESU = { outcome: "EVIDENCE_STORE_UNAVAILABLE" } as const;

// The evidence store failed: nothing may be answered but EVIDENCE_STORE_UNAVAILABLE.
class StoreError extends Error {
	constructor(cause: unknown) {
		super(`The door's evidence store failed: ${cause instanceof Error ? cause.message : String(cause)}`);
		this.name = "StoreError";
	}
}

// The builder's records couldn't be read, so nothing could be decided.
export class RecordsUnavailable extends Error {
	constructor(cause: unknown) {
		super(`The builder's records can't be read now, so nothing was decided or written: ${cause instanceof Error ? cause.message : String(cause)}`);
		this.name = "RecordsUnavailable";
	}
}

type Row = Record<string, unknown>;

// A connection that holds a claim's lock asks Postgres to end it once it has been idle this long,
// inside a transaction or not (idle_session_timeout, idle_in_transaction_session_timeout), and a call
// that still runs touches it more often than that. A crashed call runs no timer, so its connection
// is ended, and its locks freed, within the limit, even when the runtime keeps the connection open,
// as Cloudflare's local runtime does for an object that was reset mid-command. A rerun meanwhile
// answers EXECUTING.
export const CLAIM_IDLE_LIMIT_MS = 5_000;
const CLAIM_HEARTBEAT_MS = 1_000;

// One connection, one company: every statement runs in a transaction with the company set for it
// alone, so forced row-level security admits only that company's rows.
class Store {
	constructor(
		readonly client: Client,
		readonly company: string,
	) {}

	async tx<T>(work: (query: (sql: string, params?: unknown[]) => Promise<Row[]>) => Promise<T>): Promise<T> {
		try {
			await this.client.query("begin");
			try {
				await this.client.query("select set_config('app.company_id', $1, true)", [this.company]);
				const result = await work(async (sql, params = []) => (await this.client.query(sql, params)).rows as Row[]);
				await this.client.query("commit");
				return result;
			} catch (error) {
				await this.client.query("rollback").catch(() => undefined);
				throw error;
			}
		} catch (error) {
			throw error instanceof StoreError ? error : new StoreError(error);
		}
	}

	// A claim's lock, for as long as this connection lives, which is only while its call runs.
	async tryLock(name: string): Promise<boolean> {
		try {
			await this.client.query(
				"select set_config('idle_session_timeout', $1, false), set_config('idle_in_transaction_session_timeout', $1, false)",
				[String(CLAIM_IDLE_LIMIT_MS)],
			);
			const result = await this.client.query("select pg_try_advisory_lock(hashtextextended($1, 0)) as ok", [name]);
			return (result.rows[0] as { ok: boolean }).ok;
		} catch (error) {
			throw new StoreError(error);
		}
	}

	// Touches the connection while the call that holds the lock runs, so Postgres never ends it for
	// being idle, however long the builder's records take to answer. Stopped before the lock is let go.
	keepAlive(): { stop(): void } {
		const timer = setInterval(() => {
			this.client.query("select 1").catch(() => undefined);
		}, CLAIM_HEARTBEAT_MS);
		return { stop: () => clearInterval(timer) };
	}

	// A week's lock, waited for: held by this connection until it is let go or the connection ends.
	async lockWeek(name: string): Promise<void> {
		try {
			await this.client.query("select pg_advisory_lock(hashtextextended($1, 0))", [name]);
		} catch (error) {
			throw new StoreError(error);
		}
	}

	async unlock(name: string): Promise<void> {
		await this.client.query("select pg_advisory_unlock(hashtextextended($1, 0))", [name]);
	}

	member(principal: string): Promise<{ role: string; active: boolean } | undefined> {
		return this.tx(async (query) => {
			const [row] = await query("select role, active from members where company = $1 and principal = $2", [this.company, principal]);
			return row as { role: string; active: boolean } | undefined;
		});
	}

	settings(): Promise<{ adapter: string; currency: string; release: string } | undefined> {
		return this.tx(async (query) => {
			const [row] = await query("select adapter, currency, release from company_settings where company = $1", [this.company]);
			return row as { adapter: string; currency: string; release: string } | undefined;
		});
	}
}

// What the door decided for one command.
interface Decided {
	outcome: "ALLOW" | "DENY" | "REQUIRE_APPROVAL";
	role: string | null;
	code?: DenyCode;
	reason?: string;
	rules: { doc: string; version: string }[];
	reliedOn: unknown;
	// For ALLOW: the one write it allows, under the key the door derives from its claim.
	write?: (downstreamKey: string) => Promise<unknown>;
}

interface Claim {
	company: string;
	principal: string;
	operation: string;
	key: string;
}

interface ClaimState {
	requestHash: string;
	decision: { id: string; outcome: Decided["outcome"]; code: DenyCode | null; reason: string | null };
	intents: number;
	outcome?: { status: "COMMITTED" | "FAILED" | "OUTCOME_UNKNOWN"; detail: { value?: unknown; reason?: string } };
}

const deny = (role: string | null, code: DenyCode, reason: string): Decided => ({ outcome: "DENY", role, code, reason, rules: [], reliedOn: null });

// What a decision row holds: a decision of the pipeline, or the refusal of a key already claimed
// with another request, which has no DenyCode since the door answers it as IDEMPOTENCY_CONFLICT.
type Recorded = Omit<Decided, "code" | "write"> & { code?: DenyCode | "IDEMPOTENCY_CONFLICT" };

// The inputs each operation takes. Nothing more: an input that names a company, or states a paper's
// hash or kind, doesn't fit.
const Week = z.string().refine(isIsoWeek, "must be a week, such as 2026-W51");
const Amount = z.string().refine(isAmount, "must be an amount with exactly two decimals");
// A bank line's amount: one the builder's records can hold (src/money.ts).
const LineAmount = z.string().refine(isLineAmount, `must be an amount above zero, with exactly two decimals and at most ${LINE_WHOLE_DIGITS} digits before the point`);
const Currency = z.string().refine(isCurrency, "must be a currency code of three capital letters");
const FileName = z.string().min(1).max(255).refine(canBeKept, NOT_KEPT_WORDS);
const INPUTS = {
	import_week: z.strictObject({
		week: Week,
		fileName: FileName,
		lines: z.array(
			z.strictObject({
				id: z.string().regex(/^L\d{2,}$/),
				date: z.string(),
				words: z.string().min(1).refine(canBeKept, NOT_KEPT_WORDS),
				direction: z.enum(["in", "out"]),
				amount: LineAmount,
				currency: Currency,
			}),
		),
		control: z.strictObject({ count: z.number().int().nonnegative(), moneyOut: Amount, moneyIn: Amount, currency: Currency }),
		opening: Amount.optional(),
		closing: Amount.optional(),
		fingerprint: z.string(),
	}),
	add_paper: z.strictObject({ week: Week, fileName: FileName, bytes: z.instanceof(Uint8Array) }),
	record_fields: z.strictObject({
		week: Week,
		fields: z
			.array(
				z.strictObject({
					line: z.string().min(1),
					field: z.enum(FIELDS),
					value: z.string().min(1),
					rule: z.strictObject({ doc: z.string().min(1), version: z.string().min(1), row: z.string().min(1) }),
					quote: z.string().min(1),
					// Any source fits the input: the controls refuse every one but the bank's own words (K8).
					source: z.string().min(1),
				}),
			)
			.min(1),
	}),
	send_back_week: z.strictObject({ week: Week }),
	get_paper: z.strictObject({ week: Week, paper: z.string().regex(/^P\d{2,}$/) }),
} as const;

function problemsOf(error: z.ZodError): string {
	return error.issues.map((issue) => `${issue.path.length > 0 ? issue.path.join(".") : "the input"}: ${issue.message}`).join("; ");
}

// The request's hash, for the claim: a paper's bytes count by their hash.
function requestHash(input: unknown): string {
	const hashable = (value: unknown): unknown => {
		if (value instanceof Uint8Array) return { $bytes: sha256Hex(value) };
		if (Array.isArray(value)) return value.map(hashable);
		if (value !== null && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, hashable(item)]));
		return value;
	};
	return `sha256:${sha256Hex(canonicalJson(hashable(input) ?? null))}`;
}

// The key the door passes to the builder's records (DSOR-IDM-03): two callers who use the same key
// never share a write.
export function downstreamKey(claim: Claim): string {
	return `dk:${sha256Hex(canonicalJson({ company: claim.company, principal: claim.principal, operation: claim.operation, key: claim.key }))}`;
}

const lockName = (claim: Claim) => `door-claim:${canonicalJson(claim)}`;

const distinctRules = (fields: readonly { rule: { doc: string; version: string } }[]) => {
	const seen = new Map<string, { doc: string; version: string }>();
	for (const field of fields) seen.set(`${field.rule.doc} ${field.rule.version}`, { doc: field.rule.doc, version: field.rule.version });
	return [...seen.values()];
};

const lineId = (index: number) => `L${String(index + 1).padStart(2, "0")}`;

export function createDoor(env: DoorEnv): Door {
	function checkCaller(caller: Caller): void {
		if (typeof caller?.company !== "string" || caller.company.length === 0 || typeof caller.principal !== "string" || caller.principal.length === 0) {
			throw new Error("The door needs the caller the Worker verified: a company and a principal.");
		}
	}

	async function connect(company: string): Promise<Store | undefined> {
		try {
			const client = connectionTo(env.DATABASE_URL);
			await client.connect();
			return new Store(client, company);
		} catch {
			return undefined;
		}
	}

	// The adapter the company's settings name, on the command's own connection.
	function portFor(store: Store, adapter: string): BuilderRecordsPort | undefined {
		if (adapter === "native-neon") return createNativeNeonAdapter(env, store.client);
		if (adapter === "fake" && env.ALLOW_FAKE_ADAPTER === "yes") return createFakeAdapter();
		return undefined;
	}

	// A read of the builder's records, for fresh state.
	async function read<T>(work: () => Promise<T>): Promise<T> {
		try {
			return await work();
		} catch (error) {
			throw error instanceof StoreError ? error : new RecordsUnavailable(error);
		}
	}

	// Steps 3 to 6: authority, the adapter, the input, fresh state and the controls.
	async function decide(store: Store, caller: Caller, operation: string, input: unknown): Promise<Decided> {
		const member = await store.member(caller.principal);
		if (!member) return deny(null, "FORBIDDEN", "Who is calling isn't a member of this company.");
		const role = member.role;
		if (!member.active) return deny(role, "FORBIDDEN", "Who is calling is no longer an active member of this company.");
		if (!(GRANTS[role] ?? []).includes(operation)) return deny(role, "FORBIDDEN", refusalOf(role, operation));
		const settings = await store.settings();
		if (!settings) return deny(role, "FORBIDDEN", "This company has no settings.");
		const port = portFor(store, settings.adapter);
		if (!port) return deny(role, "FORBIDDEN", `This company's records adapter, ${settings.adapter}, can't be used here.`);
		const tenant: Tenant = { company: caller.company };

		switch (operation as PortOperation) {
			case "import_week": {
				const parsed = INPUTS.import_week.safeParse(input);
				if (!parsed.success) return deny(role, "INVALID", problemsOf(parsed.error));
				const week = parsed.data;
				const problem = importProblem(week);
				if (problem) return deny(role, "INVALID", problem);
				// A week is imported once: the same key replays its first answer before this, and a second import
				// under another key is refused, the same lines or not (spec.md, section 8.3).
				const status = await read(() => port.weekStatus(tenant, week.week));
				if (status.imported) {
					return deny(
						role,
						"CONFLICT",
						status.fingerprint === week.fingerprint
							? `The week ${week.week} is already imported: a second import of it is refused.`
							: `The week ${week.week} is already imported, with other bank lines.`,
					);
				}
				const portInput: ImportWeekInput = { week: week.week, fileName: week.fileName, lines: week.lines, control: week.control, fingerprint: week.fingerprint };
				if (week.opening !== undefined) portInput.opening = week.opening;
				if (week.closing !== undefined) portInput.closing = week.closing;
				return { outcome: "ALLOW", role, rules: [], reliedOn: { fingerprint: week.fingerprint }, write: (key) => port.importWeek(tenant, key, portInput) };
			}

			case "add_paper": {
				const parsed = INPUTS.add_paper.safeParse(input);
				if (!parsed.success) return deny(role, "INVALID", problemsOf(parsed.error));
				const paper = parsed.data;
				const mediaType = sniffMediaType(paper.bytes);
				if (!mediaType) return deny(role, "INVALID", "The file isn't a JPEG, PNG, GIF, WebP or PDF.");
				if (paper.bytes.length > MAX_PAPER_BYTES) return deny(role, "INVALID", "The file is over 5 MB.");
				const status = await read(() => port.weekStatus(tenant, paper.week));
				if (!status.imported) return deny(role, "NOT_FOUND", `There is no week ${paper.week}.`);
				if (status.sentBack) return deny(role, "CONFLICT", `The week ${paper.week} was already sent back.`);
				const sha256 = sha256Hex(paper.bytes);
				return {
					outcome: "ALLOW",
					role,
					rules: [],
					reliedOn: { sha256, mediaType },
					write: (key) => port.addPaper(tenant, key, { week: paper.week, fileName: paper.fileName, bytes: paper.bytes }),
				};
			}

			case "record_fields": {
				const parsed = INPUTS.record_fields.safeParse(input);
				if (!parsed.success) return deny(role, "INVALID", problemsOf(parsed.error));
				const { week, fields } = parsed.data;
				const seen = new Set<string>();
				for (const field of fields) {
					const at = `${field.line} ${field.field}`;
					if (seen.has(at)) return deny(role, "INVALID", `${at} is in the input twice.`);
					seen.add(at);
				}
				const status = await read(() => port.weekStatus(tenant, week));
				if (!status.imported) return deny(role, "NOT_FOUND", `There is no week ${week}.`);
				if (status.sentBack) return deny(role, "CONFLICT", `The week ${week} was already sent back.`);
				const lines = await read(() => port.listBankLines(tenant, week));
				for (const field of fields) {
					if (!lines.some((line) => line.id === field.line)) return deny(role, "NOT_FOUND", `The week ${week} has no line ${field.line}.`);
				}
				// The controls, compiled from the admitted rules: only the bank's own words (K8), and only
				// as an admitted rule's row gives them (K5).
				const failures = [...k8Failures(fields), ...k5Failures(fields, lines, ADMITTED_RULES)];
				if (failures.length > 0) return deny(role, "CONTROL", failures.map((failure) => `${failure.check}: ${failure.text}`).join(" "));
				const records = fields as FieldRecord[];
				return { outcome: "ALLOW", role, rules: distinctRules(records), reliedOn: null, write: (key) => port.recordFields(tenant, key, { week, fields: records }) };
			}

			case "send_back_week": {
				const parsed = INPUTS.send_back_week.safeParse(input);
				if (!parsed.success) return deny(role, "INVALID", problemsOf(parsed.error));
				const { week } = parsed.data;
				const status = await read(() => port.weekStatus(tenant, week));
				if (!status.imported) return deny(role, "NOT_FOUND", `There is no week ${week}.`);
				if (status.sentBack) return deny(role, "CONFLICT", `The week ${week} was already sent back.`);
				// Our reviewer's approval, checked again now (DSOR-APR-03a): approved by the reviewer it
				// names, who is still an active reviewer of the company, before it expires by the
				// Worker's clock. An approval decided by anyone else (the worker, the builder it acts
				// for), a rejected or waiting one, or one past its 24 hours doesn't count (DSOR-SOD-01a,
				// DSOR-SOD-02, DSOR-APR-03b).
				const counting = await store.tx((query) =>
					query(
						`select a.id, a.fingerprint, a.release from approvals a
						 join members m on m.company = a.company and m.principal = a.reviewer
						 where a.company = $1 and a.week = $2 and a.status = 'approved' and a.decided_by = a.reviewer
						 and m.role = 'reviewer' and m.active and a.expires_at > to_timestamp($3::double precision / 1000)
						 order by a.decided_at desc nulls last, a.id`,
						[caller.company, week, Date.now()],
					),
				);
				if (counting.length === 0) {
					return { outcome: "REQUIRE_APPROVAL", role, reason: "The week waits for our reviewer's approval: no approval by our reviewer counts yet.", rules: [], reliedOn: null };
				}
				// The week as it is now, against the week our reviewer approved (DSOR-APR-03c).
				const [lines, papers, fields] = [
					await read(() => port.listBankLines(tenant, week)),
					await read(() => port.listPapers(tenant, week)),
					await read(() => port.listFields(tenant, week)),
				];
				const { questions, readings } = await store.tx(async (query) => ({
					questions: (await query("select about from questions where company = $1 and week = $2 and status = 'open'", [caller.company, week])).map(
						(row) => row.about as QuestionAbout,
					),
					readings: (await query("select paper from readings where company = $1 and week = $2 order by paper", [caller.company, week])).map(
						(row) => row.paper as string,
					),
				}));
				// The controls again, from the rules admitted now (K5, K8): a field whose rule was taken down, or
				// whose row no longer wins, since our reviewer approved stops the week for a person.
				const failures = [...k8Failures(fields), ...k5Failures(fields, lines, ADMITTED_RULES)];
				if (failures.length > 0) return deny(role, "CONTROL", failures.map((failure) => `${failure.check}: ${failure.text}`).join(" "));
				const subjects = [...questions].sort((a, b) => (canonicalJson(a) < canonicalJson(b) ? -1 : canonicalJson(a) > canonicalJson(b) ? 1 : 0));
				const fingerprint = weekFingerprint({ week, import: { fingerprint: status.fingerprint, control: status.control }, lines, papers, fields, questions: subjects });
				const approval = counting.find((candidate) => candidate.fingerprint === fingerprint);
				if (!approval) {
					return deny(role, "APPROVAL_MISMATCH", "Our reviewer approved the week as it was, and it has changed since: it needs their approval again.");
				}
				const approvalId = approval.id as string;
				return {
					outcome: "ALLOW",
					role,
					rules: distinctRules(fields),
					reliedOn: { release: (approval.release as string | null) ?? null, approval: approvalId, readings, questions: subjects },
					write: (key) => port.sendBack(tenant, key, { week, approval: approvalId, fingerprint }),
				};
			}

			default:
				// Granted but not a port operation: still denied by default.
				return deny(role, "FORBIDDEN", `The door has no operation ${operation}.`);
		}
	}

	// The week's own sums: its lines must give its control totals, its fingerprint and its closing
	// balance (spec.md, section 2).
	function importProblem(week: z.infer<(typeof INPUTS)["import_week"]>): string | undefined {
		const { lines, control } = week;
		if (control.count !== lines.length) return `The week has ${lines.length} lines, but its control count is ${control.count}.`;
		for (const [index, line] of lines.entries()) {
			if (line.id !== lineId(index)) return `Line ${index + 1} is ${line.id}, not ${lineId(index)}: the lines must be in bank order.`;
			if (!inWeek(line.date, week.week)) return `${line.id}'s date, ${line.date}, isn't in the week ${week.week}.`;
			if (line.currency !== control.currency) return `${line.id} is in ${line.currency}, but the week is in ${control.currency}.`;
		}
		const out = sum(lines.filter((line) => line.direction === "out").map((line) => money(line.amount, line.currency)), control.currency);
		const into = sum(lines.filter((line) => line.direction === "in").map((line) => money(line.amount, line.currency)), control.currency);
		if (out.amount !== control.moneyOut || into.amount !== control.moneyIn) {
			return `The lines give money out ${out.amount} and money in ${into.amount}, not the control totals ${control.moneyOut} and ${control.moneyIn}.`;
		}
		if (importFingerprint(lines) !== week.fingerprint) return "The week's fingerprint isn't the fingerprint of its lines.";
		if (week.opening !== undefined && week.closing !== undefined) {
			const closing = toMinor(money(week.opening, control.currency)) - toMinor(out) + toMinor(into);
			if (closing !== toMinor(money(week.closing, control.currency))) return `The closing balance ${week.closing} doesn't follow from the opening balance and the lines.`;
		}
		return undefined;
	}

	async function claimState(store: Store, claim: Claim): Promise<ClaimState | undefined> {
		return store.tx(async (query) => {
			const where = "company = $1 and principal = $2 and operation = $3 and idem_key = $4";
			const params = [claim.company, claim.principal, claim.operation, claim.key];
			const [made] = await query(`select request_hash from door_claims where ${where}`, params);
			if (!made) return undefined;
			const [decision] = await query(`select id::text as id, outcome, code, reason from door_decisions where ${where} order by at desc limit 1`, params);
			const [intents] = await query(`select count(*)::int as n from door_intents where ${where}`, params);
			const [outcome] = await query(`select status, detail from door_outcomes where ${where} order by at desc limit 1`, params);
			if (!decision) throw new StoreError("a claim has no decision");
			const state: ClaimState = {
				requestHash: made.request_hash as string,
				decision: decision as ClaimState["decision"],
				intents: Number(intents?.n ?? 0),
			};
			if (outcome) state.outcome = outcome as NonNullable<ClaimState["outcome"]>;
			return state;
		});
	}

	function recordDecision(store: Store, claim: Claim, decided: Recorded, options: { withClaim?: string; operation?: string } = {}): Promise<string> {
		return store.tx(async (query) => {
			if (options.withClaim !== undefined) {
				await query("insert into door_claims (company, principal, operation, idem_key, request_hash) values ($1, $2, $3, $4, $5)", [
					claim.company,
					claim.principal,
					claim.operation,
					claim.key,
					options.withClaim,
				]);
			}
			const [row] = await query(
				`insert into door_decisions (company, idem_key, operation, principal, role, outcome, code, reason, rules, relied_on, request_hash)
				 values ($1, $2, $3, $4, $5, $6, $7, $8, $9::jsonb, $10::jsonb, $11) returning id::text as id`,
				[
					claim.company,
					claim.key,
					options.operation ?? claim.operation,
					claim.principal,
					decided.role,
					decided.outcome,
					decided.code ?? null,
					decided.reason ?? null,
					JSON.stringify(decided.rules),
					decided.reliedOn === null || decided.reliedOn === undefined ? null : JSON.stringify(decided.reliedOn),
					options.withClaim ?? null,
				],
			);
			return row!.id as string;
		});
	}

	function recordOutcome(store: Store, claim: Claim, status: "COMMITTED" | "FAILED" | "OUTCOME_UNKNOWN", detail: object): Promise<void> {
		return store.tx(async (query) => {
			await query("insert into door_outcomes (company, idem_key, operation, principal, status, detail) values ($1, $2, $3, $4, $5, $6::jsonb)", [
				claim.company,
				claim.key,
				claim.operation,
				claim.principal,
				status,
				JSON.stringify(detail),
			]);
		});
	}

	// The answer to a decision that isn't ALLOW.
	function refusal(decision: string, decided: { outcome: Decided["outcome"]; code?: DenyCode | null; reason?: string | null }, replayed: boolean): CommandAnswer {
		if (decided.outcome === "REQUIRE_APPROVAL") return { outcome: "PENDING_APPROVAL", decision, reason: decided.reason ?? "", replayed };
		return { outcome: "DENIED", decision, code: decided.code ?? "FORBIDDEN", reason: decided.reason ?? "", replayed };
	}

	// Step 8: the intent, the write, and its outcome.
	async function execute(store: Store, claim: Claim, hash: string, decision: string, write: NonNullable<Decided["write"]>): Promise<CommandAnswer> {
		const key = downstreamKey(claim);
		try {
			await store.tx((query) =>
				query(
					"insert into door_intents (company, idem_key, operation, principal, decision_id, downstream_key, request_hash) values ($1, $2, $3, $4, $5, $6, $7)",
					[claim.company, claim.key, claim.operation, claim.principal, decision, key, hash],
				),
			);
		} catch {
			return ESU;
		}
		let value: unknown;
		try {
			value = await write(key);
		} catch (error) {
			if (error instanceof PortError) {
				await recordOutcome(store, claim, "FAILED", { code: error.code, reason: error.message }).catch(() => undefined);
				return { outcome: "FAILED", decision, reason: error.message, replayed: false };
			}
			// The write may or may not have happened: never success or failure (DSOR-EXE-04b).
			await recordOutcome(store, claim, "OUTCOME_UNKNOWN", { error: error instanceof Error ? error.message : String(error) }).catch(() => undefined);
			return { outcome: "OUTCOME_UNKNOWN", decision };
		}
		// The write happened. If its outcome can't be recorded, a replay finds it by its key.
		await recordOutcome(store, claim, "COMMITTED", { value: value ?? null }).catch(() => undefined);
		return { outcome: "COMMITTED", decision, replayed: false, value };
	}

	// Decide again, on fresh state, and act: for a claim whose write never ran, or that its lookup by
	// key shows never happened (DSOR-UNK-02).
	async function decideAgain(store: Store, caller: Caller, claim: Claim, hash: string, input: unknown, wasAbsent: boolean): Promise<CommandAnswer> {
		let decided: Decided;
		let decision: string;
		try {
			decided = await decide(store, caller, claim.operation, input);
			decision = await recordDecision(store, claim, decided);
		} catch (error) {
			if (error instanceof StoreError) return ESU;
			throw error;
		}
		if (decided.outcome !== "ALLOW" || !decided.write) {
			if (wasAbsent) await recordOutcome(store, claim, "FAILED", { reason: `Never applied, and decided again: ${decided.reason ?? decided.outcome}` }).catch(() => undefined);
			return refusal(decision, decided, false);
		}
		return execute(store, claim, hash, decision, decided.write);
	}

	// A claim already made: its recorded answer, or, for a write whose outcome isn't known, what the
	// builder's records say.
	async function replay(store: Store, caller: Caller, claim: Claim, hash: string, state: ClaimState, input: unknown): Promise<CommandAnswer> {
		const { decision } = state;
		if (decision.outcome !== "ALLOW") return refusal(decision.id, decision, true);
		if (state.outcome?.status === "COMMITTED") return { outcome: "COMMITTED", decision: decision.id, replayed: true, value: state.outcome.detail.value ?? null };
		if (state.outcome?.status === "FAILED") return { outcome: "FAILED", decision: decision.id, reason: state.outcome.detail.reason ?? "The write was refused.", replayed: true };
		if (state.intents === 0) return decideAgain(store, caller, claim, hash, input, false);
		const found = await lookup(store, claim);
		if (found.state === "unavailable") return { outcome: "OUTCOME_UNKNOWN", decision: decision.id };
		if (found.state === "applied") {
			await recordOutcome(store, claim, "COMMITTED", { value: found.value ?? null, by: "lookup" }).catch(() => undefined);
			return { outcome: "COMMITTED", decision: decision.id, replayed: true, value: found.value };
		}
		return decideAgain(store, caller, claim, hash, input, true);
	}

	// A write looked up by its key, in the adapter the company's settings name.
	async function lookup(store: Store, claim: Claim): Promise<{ state: "applied"; value: unknown } | { state: "absent" } | { state: "unavailable" }> {
		try {
			if (!(PORT_OPERATIONS as readonly string[]).includes(claim.operation)) return { state: "unavailable" };
			const settings = await store.settings();
			const port = settings ? portFor(store, settings.adapter) : undefined;
			if (!port) return { state: "unavailable" };
			return await port.lookup({ company: claim.company }, claim.operation as PortOperation, downstreamKey(claim));
		} catch {
			return { state: "unavailable" };
		}
	}

	async function withStore<T>(company: string, work: (store: Store) => Promise<T>): Promise<T | typeof ESU> {
		const store = await connect(company);
		if (!store) return ESU;
		try {
			return await work(store);
		} catch (error) {
			if (error instanceof StoreError) return ESU;
			throw error;
		} finally {
			await endConnection(store.client);
		}
	}

	// One command at a time on a week, from its fresh state to its write: a week goes back only as our
	// reviewer approved it, and no paper or field lands on a week once it went back. Taken after the
	// claim, on the same connection, so a crash frees it as it frees the claim. An input with no week
	// takes no lock, and is refused when it is decided.
	async function onTheWeek<T>(store: Store, company: string, input: unknown, work: () => Promise<T>): Promise<T> {
		const week = (input as { week?: unknown } | null | undefined)?.week;
		if (typeof week !== "string" || !isIsoWeek(week)) return work();
		const name = `door-week:${canonicalJson({ company, week })}`;
		await store.lockWeek(name);
		try {
			return await work();
		} finally {
			await store.unlock(name).catch(() => undefined);
		}
	}

	// A key already claimed with another request is refused (DSOR-IDM-01d), and the refusal is recorded
	// before the answer, as every refusal is (DSOR-EXE-02). It is recorded under a key the door makes,
	// naming the claimed key, so the claim's own record, which a replay answers from, stays as it was.
	async function conflict(store: Store, caller: Caller, claim: Claim, hash: string): Promise<CommandAnswer> {
		const member = await store.member(caller.principal);
		const attempt: Claim = { ...claim, key: `conflict:${crypto.randomUUID()}` };
		const refused: Recorded = {
			outcome: "DENY",
			role: member?.role ?? null,
			code: "IDEMPOTENCY_CONFLICT",
			reason: `The key ${claim.key} was already used for another ${claim.operation} request.`,
			rules: [],
			reliedOn: { claimedKey: claim.key, requestHash: hash },
		};
		try {
			await recordDecision(store, attempt, refused);
		} catch {
			return ESU;
		}
		return { outcome: "IDEMPOTENCY_CONFLICT" };
	}

	// Run work while holding the claim's lock; a claim already held answers EXECUTING at once.
	async function holding(store: Store, claim: Claim, work: () => Promise<CommandAnswer>): Promise<CommandAnswer> {
		const name = lockName(claim);
		if (!(await store.tryLock(name))) {
			const state = await claimState(store, claim).catch(() => undefined);
			return state ? { outcome: "EXECUTING", decision: state.decision.id } : { outcome: "EXECUTING" };
		}
		const alive = store.keepAlive();
		try {
			return await work();
		} finally {
			alive.stop();
			await store.unlock(name).catch(() => undefined);
		}
	}

	return {
		async command(caller, request) {
			checkCaller(caller);
			if (typeof request?.operation !== "string" || request.operation.length === 0) throw new Error("A command needs an operation.");
			if (typeof request.key !== "string" || request.key.length === 0) throw new Error("A command needs an idempotency key.");
			const claim: Claim = { company: caller.company, principal: caller.principal, operation: request.operation, key: request.key };
			const hash = requestHash(request.input);
			return withStore(caller.company, (store) =>
				holding(store, claim, () =>
					onTheWeek(store, caller.company, request.input, async (): Promise<CommandAnswer> => {
						const state = await claimState(store, claim);
						if (state) {
							if (state.requestHash !== hash) return conflict(store, caller, claim, hash);
							return replay(store, caller, claim, hash, state, request.input);
						}
						const decided = await decide(store, caller, claim.operation, request.input);
						let decision: string;
						try {
							decision = await recordDecision(store, claim, decided, { withClaim: hash });
						} catch {
							return ESU;
						}
						if (decided.outcome !== "ALLOW" || !decided.write) return refusal(decision, decided, false);
						return execute(store, claim, hash, decision, decided.write);
					}),
				),
			);
		},

		// The worker's reads: the week as it is now, and one paper's file. Authority is checked in the
		// database all the same. Every refusal (by the role contract, of an input the door can't use, or
		// of something not found) is recorded before it is answered (DSOR-AUT-01b, DSOR-EXE-02), under a
		// key the door makes, since a read has none. A read it allows records nothing: whether it should
		// is mine to decide (step 18's NOTES.md).
		async query(caller: Caller, request: QueryRequest): Promise<QueryAnswer<WeekView> & QueryAnswer<PaperFile>> {
			checkCaller(caller);
			const answer = await withStore(caller.company, async (store): Promise<QueryAnswer<WeekView | PaperFile>> => {
				const member = await store.member(caller.principal);
				const refuse = async (code: "FORBIDDEN" | "INVALID" | "NOT_FOUND", reason: string): Promise<QueryAnswer<never>> => {
					const claim: Claim = { company: caller.company, principal: caller.principal, operation: request.operation, key: `query:${crypto.randomUUID()}` };
					try {
						await recordDecision(store, claim, deny(member?.role ?? null, code, reason));
					} catch {
						return { outcome: "EVIDENCE_STORE_UNAVAILABLE" };
					}
					return { outcome: "DENIED", code, reason };
				};
				if (!member?.active) return refuse("FORBIDDEN", "Who is calling isn't an active member of this company.");
				if (!(QUERY_GRANTS[member.role] ?? []).includes(request.operation)) {
					return refuse("FORBIDDEN", refusalOf(member.role, request.operation));
				}
				const settings = await store.settings();
				const port = settings ? portFor(store, settings.adapter) : undefined;
				if (!port) return refuse("FORBIDDEN", "This company's records adapter can't be used here.");
				const tenant = { company: caller.company };
				if (request.operation === "get_paper") {
					const parsed = INPUTS.get_paper.safeParse(request.input);
					if (!parsed.success) return refuse("INVALID", problemsOf(parsed.error));
					const { week, paper } = parsed.data;
					const found = await read(() => port.getPaper(tenant, week, paper));
					if (!found) return refuse("NOT_FOUND", `The week ${week} has no paper ${paper}.`);
					return { outcome: "OK", value: found };
				}
				const parsed = INPUTS.send_back_week.safeParse(request.input);
				if (!parsed.success) return refuse("INVALID", problemsOf(parsed.error));
				const { week } = parsed.data;
				const status = await read(() => port.weekStatus(tenant, week));
				if (!status.imported) return refuse("NOT_FOUND", `There is no week ${week}.`);
				const value: WeekView = {
					week,
					import: { fingerprint: status.fingerprint, control: status.control },
					sentBack: status.sentBack,
					lines: await read(() => port.listBankLines(tenant, week)),
					papers: await read(() => port.listPapers(tenant, week)),
					fields: await read(() => port.listFields(tenant, week)),
				};
				return { outcome: "OK", value };
			});
			return answer as QueryAnswer<WeekView> & QueryAnswer<PaperFile>;
		},

		async reconcile(caller, request) {
			checkCaller(caller);
			const target: Claim = { company: caller.company, principal: request.principal, operation: request.operation, key: request.key };
			const reliedOn = { target: { principal: request.principal, operation: request.operation, key: request.key }, settle: request.settle ?? null };
			// The reconciliation's own decision: recorded under the key of the command it settles.
			const as: Claim = { ...target, principal: caller.principal };
			return withStore(caller.company, async (store) => {
				const decideAs = (decided: Decided) => recordDecision(store, as, decided, { operation: "reconcile" });
				const member = await store.member(caller.principal);
				// Only I settle an unknown outcome: never the worker, the builder or the reviewer
				// (DSOR-UNK-04d, DSOR-AUT-01b).
				if (!member?.active || member.role !== "founder") {
					const decided = deny(member?.role ?? null, "FORBIDDEN", "Only the founder settles an unknown outcome.");
					decided.reliedOn = reliedOn;
					return refusal(await decideAs(decided), decided, false);
				}
				return holding(store, target, async () => {
					const state = await claimState(store, target);
					const refuse = async (code: DenyCode, reason: string) => {
						const decided = deny(member.role, code, reason);
						decided.reliedOn = reliedOn;
						return refusal(await decideAs(decided), decided, false);
					};
					if (!state) return refuse("NOT_FOUND", "There is no such command to settle.");
					if (state.decision.outcome !== "ALLOW") return refuse("CONFLICT", "The command was refused, so nothing ran and nothing needs settling.");
					if (state.outcome && state.outcome.status !== "OUTCOME_UNKNOWN") return refuse("CONFLICT", `The command's outcome is already known: ${state.outcome.status}.`);
					const found = await lookup(store, target);
					if (found.state === "applied" && request.settle === "not_applied") return refuse("CONFLICT", "The builder's records show the write was applied.");
					if (found.state === "absent" && request.settle === "applied") return refuse("CONFLICT", "The builder's records show no such write.");
					const allowed: Decided = { outcome: "ALLOW", role: member.role, rules: [], reliedOn: { ...reliedOn, lookup: found.state } };
					const decision = await decideAs(allowed);
					if (found.state === "applied" || (found.state === "unavailable" && request.settle === "applied")) {
						const value = found.state === "applied" ? found.value : null;
						await recordOutcome(store, target, "COMMITTED", { value: value ?? null, by: "reconciliation", decision });
						return { outcome: "COMMITTED", decision, replayed: false, value };
					}
					if (found.state === "absent" || request.settle === "not_applied") {
						const reason = "Settled by the founder's reconciliation: the write never happened.";
						await recordOutcome(store, target, "FAILED", { reason, by: "reconciliation", decision });
						return { outcome: "FAILED", decision, reason, replayed: false };
					}
					// The lookup can't tell, and I haven't said what I found: it stays unknown.
					return { outcome: "OUTCOME_UNKNOWN", decision };
				});
			});
		},
	};
}
