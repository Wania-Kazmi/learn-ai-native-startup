// The `fake` adapter: a builder's records in memory, for the tests only (spec.md, section 6). The
// door refuses a company set to it unless the Worker's setting ALLOW_FAKE_ADAPTER is "yes", which
// only vitest.config.mts sets.
//
// Every adapter the door makes in one isolate shares one store, `fakeRecords`, which also has the
// test controls the door and worker tests rely on (test/helpers/fake.ts lists them): writes(),
// keysSeen(), pause(), failNext(), cantLookUp(), tamper() and reset(). My co-founder's tests
// (cofounder-tests/) also use cantRead(company, why, times): the five reads of that company's records
// (weekStatus, listBankLines, listPapers, getPaper and listFields) fail with those words, as when a
// system can't be reached, for that many reads, or until canRead(company) or reset(). A lookup by key is
// cantLookUp's to break, not cantRead's.
import type { FieldRecord } from "../../week/check";
import type { BankLine } from "../../week/import";
import { MAX_PAPER_BYTES, sniffMediaType } from "../../week/media";
import { sha256Hex } from "../../week/canonical";
import {
	byLineAndField,
	paperId,
	PortError,
	type AddedPaper,
	type AddPaperInput,
	type BuilderRecordsPort,
	type ImportSummary,
	type ImportWeekInput,
	type Lookup,
	type PaperInfo,
	type PortOperation,
	type RecordFieldsInput,
	type SendBackInput,
	type Tenant,
	type WeekStatus,
} from "../port";

interface WeekStore {
	input: ImportWeekInput;
	lines: BankLine[];
	papers: { info: PaperInfo; bytes: Uint8Array }[];
	fields: Map<string, FieldRecord>;
	sentBack?: SendBackInput;
}

interface CompanyStore {
	weeks: Map<string, WeekStore>;
	answers: Map<PortOperation, Map<string, unknown>>;
	applied: Map<PortOperation, number>;
	keysSeen: Map<PortOperation, string[]>;
}

type Phase = "before-write" | "after-write";

interface Held {
	reached(): boolean;
	release(): void;
}

let companies = new Map<string, CompanyStore>();
let pauses = new Map<PortOperation, { phase: Phase; held: boolean; resume?: () => void }>();
let failures = new Map<PortOperation, Phase>();
let unreachable = new Set<PortOperation>();
let unreadable = new Map<string, { why: string; times: number }>();
// Bumped by reset(), so a call held before it never goes on.
let generation = 0;

function storeOf(company: string): CompanyStore {
	let store = companies.get(company);
	if (!store) {
		store = { weeks: new Map(), answers: new Map(), applied: new Map(), keysSeen: new Map() };
		companies.set(company, store);
	}
	return store;
}

const copy = <T>(value: T): T => structuredClone(value);

// A read of a company's records, unless a test made them unreadable (cantRead).
function readable(tenant: Tenant): void {
	const broken = unreadable.get(tenant.company);
	if (broken === undefined) return;
	broken.times -= 1;
	if (broken.times <= 0) unreadable.delete(tenant.company);
	throw new Error(broken.why);
}

async function control(operation: PortOperation, phase: Phase): Promise<void> {
	const pause = pauses.get(operation);
	if (pause && pause.phase === phase && !pause.held) {
		pause.held = true;
		const at = generation;
		await new Promise<void>((resolve) => {
			pause.resume = resolve;
		});
		// Dropped by reset(): never go on.
		if (at !== generation) await new Promise<never>(() => {});
	}
	if (failures.get(operation) === phase) {
		failures.delete(operation);
		throw new Error(`The fake adapter failed ${operation} ${phase === "before-write" ? "before writing" : "after writing"}, as the test asked.`);
	}
}

// One write call: listed, controlled, applied once per key, and answered.
async function write<T>(tenant: Tenant, operation: PortOperation, key: string, apply: (store: CompanyStore) => T): Promise<T> {
	const store = storeOf(tenant.company);
	const seen = store.keysSeen.get(operation) ?? [];
	seen.push(key);
	store.keysSeen.set(operation, seen);
	await control(operation, "before-write");
	const answers = store.answers.get(operation) ?? new Map<string, unknown>();
	store.answers.set(operation, answers);
	let answer: T;
	if (answers.has(key)) answer = copy(answers.get(key)) as T;
	else {
		answer = apply(store);
		answers.set(key, copy(answer));
		store.applied.set(operation, (store.applied.get(operation) ?? 0) + 1);
	}
	await control(operation, "after-write");
	return copy(answer);
}

function weekOf(store: CompanyStore, week: string): WeekStore {
	const found = store.weeks.get(week);
	if (!found) throw new PortError("NOT_FOUND", `There is no week ${week}.`);
	return found;
}

const records: BuilderRecordsPort = {
	name: "fake",

	importWeek(tenant, key, input): Promise<ImportSummary> {
		return write(tenant, "import_week", key, (store) => {
			// A week is imported once: the same key got its first answer in write(), and another key is
			// refused, the same lines or not (spec.md, section 8.3).
			const existing = store.weeks.get(input.week);
			if (existing) {
				throw new PortError(
					"CONFLICT",
					existing.input.fingerprint === input.fingerprint
						? `The week ${input.week} is already imported: a second import of it is refused.`
						: `The week ${input.week} is already imported, with other bank lines.`,
				);
			}
			store.weeks.set(input.week, { input: copy(input), lines: copy(input.lines), papers: [], fields: new Map() });
			const kept = store.weeks.get(input.week)!.input;
			return { week: kept.week, fingerprint: kept.fingerprint, control: copy(kept.control) };
		});
	},

	async weekStatus(tenant, week): Promise<WeekStatus> {
		readable(tenant);
		const found = companies.get(tenant.company)?.weeks.get(week);
		if (!found) return { imported: false };
		return { imported: true, fingerprint: found.input.fingerprint, control: copy(found.input.control), sentBack: found.sentBack !== undefined };
	},

	async listBankLines(tenant, week) {
		readable(tenant);
		return copy(companies.get(tenant.company)?.weeks.get(week)?.lines ?? []);
	},

	addPaper(tenant, key, input: AddPaperInput): Promise<AddedPaper> {
		return write(tenant, "add_paper", key, (store) => {
			const mediaType = sniffMediaType(input.bytes);
			if (!mediaType) throw new PortError("INVALID", "The file isn't a JPEG, PNG, GIF, WebP or PDF.");
			if (input.bytes.length > MAX_PAPER_BYTES) throw new PortError("INVALID", "The file is over 5 MB.");
			const week = weekOf(store, input.week);
			const sha256 = sha256Hex(input.bytes);
			const first = week.papers.find((paper) => paper.info.sha256 === sha256);
			if (first) return { paper: first.info.paper, sha256, mediaType: first.info.mediaType, duplicateOf: first.info.paper };
			const info: PaperInfo = { paper: paperId(week.papers.length + 1), fileName: input.fileName, mediaType, sha256, size: input.bytes.length };
			week.papers.push({ info, bytes: new Uint8Array(input.bytes) });
			return { paper: info.paper, sha256, mediaType };
		});
	},

	async listPapers(tenant, week) {
		readable(tenant);
		return copy((companies.get(tenant.company)?.weeks.get(week)?.papers ?? []).map((paper) => paper.info));
	},

	async getPaper(tenant, week, paper) {
		readable(tenant);
		const found = companies.get(tenant.company)?.weeks.get(week)?.papers.find((candidate) => candidate.info.paper === paper);
		return found ? { paper: copy(found.info), bytes: new Uint8Array(found.bytes) } : undefined;
	},

	recordFields(tenant, key, input: RecordFieldsInput) {
		return write(tenant, "record_fields", key, (store) => {
			const week = weekOf(store, input.week);
			for (const field of input.fields) {
				if (!week.lines.some((line) => line.id === field.line)) throw new PortError("NOT_FOUND", `The week ${input.week} has no line ${field.line}.`);
			}
			for (const field of input.fields) week.fields.set(`${field.line} ${field.field}`, copy(field));
			return { recorded: input.fields.length };
		});
	},

	async listFields(tenant, week) {
		readable(tenant);
		const found = companies.get(tenant.company)?.weeks.get(week);
		return copy([...(found?.fields.values() ?? [])].sort(byLineAndField));
	},

	sendBack(tenant, key, input: SendBackInput) {
		return write(tenant, "send_back_week", key, (store) => {
			const week = weekOf(store, input.week);
			if (week.sentBack) throw new PortError("CONFLICT", `The week ${input.week} was already sent back.`);
			week.sentBack = copy(input);
			return copy(input);
		});
	},

	async lookup(tenant, operation, key): Promise<Lookup> {
		if (unreachable.has(operation)) throw new Error(`The fake adapter can't look up ${operation}, as the test asked.`);
		const answers = companies.get(tenant.company)?.answers.get(operation);
		return answers?.has(key) ? { state: "applied", value: copy(answers.get(key)) } : { state: "absent" };
	},
};

// The store and its test controls.
export const fakeRecords = {
	...records,

	writes(company: string, operation: PortOperation): number {
		return companies.get(company)?.applied.get(operation) ?? 0;
	},

	keysSeen(company: string, operation: PortOperation): string[] {
		return [...(companies.get(company)?.keysSeen.get(operation) ?? [])];
	},

	pause(operation: PortOperation, phase: Phase): Held {
		const pause: { phase: Phase; held: boolean; resume?: () => void } = { phase, held: false };
		pauses.set(operation, pause);
		return {
			reached: () => pause.held,
			release: () => {
				if (pauses.get(operation) === pause) pauses.delete(operation);
				pause.resume?.();
			},
		};
	},

	failNext(operation: PortOperation, phase: Phase): void {
		failures.set(operation, phase);
	},

	cantLookUp(operation: PortOperation): void {
		unreachable.add(operation);
	},

	cantRead(company: string, why: string, times = Number.POSITIVE_INFINITY): void {
		unreadable.set(company, { why, times });
	},

	canRead(company: string): void {
		unreadable.delete(company);
	},

	tamper(company: string, week: string, line: string, change: Partial<BankLine>): void {
		const lines = companies.get(company)?.weeks.get(week)?.lines;
		const index = lines?.findIndex((candidate) => candidate.id === line) ?? -1;
		if (!lines || index < 0) throw new Error(`There is no line ${line} in ${company}'s week ${week} to tamper with.`);
		lines[index] = { ...lines[index]!, ...change };
	},

	reset(): void {
		generation += 1;
		companies = new Map();
		pauses = new Map();
		failures = new Map();
		unreachable = new Set();
		unreadable = new Map();
	},
};

// An adapter the door makes for a company set to `fake`: a view of the one store.
export function createFakeAdapter(): BuilderRecordsPort {
	return records;
}
