// The port: the one way into a builder's own records (spec.md, section 6; DSoR's connector). The
// door calls it, and nothing else does. Two adapters keep the same contract (test/contract/):
// `native-neon`, the builder's records in Neon (tables named builder_…) with papers in R2, and
// `fake`, in memory, for the tests only. A later accounting product is a new adapter behind this same
// port, not new tools.
//
// - The tenant (the company) comes from the door, which takes it from the verified caller, never
//   from a tool's input.
// - Every write takes a key, which the door derives from its own idempotency claim (DSOR-IDM-03). The
//   same key gives the first answer and writes nothing more, and a write can be looked up by its key
//   for a reconciliation.
// - Money stays an exact decimal with a currency, as text.
import type { BankLine, Control } from "../week/import";
import type { FieldRecord } from "../week/check";
import type { PaperMediaType } from "../week/media";

export const PORT_OPERATIONS = ["import_week", "add_paper", "record_fields", "send_back_week"] as const;
export type PortOperation = (typeof PORT_OPERATIONS)[number];

export interface Tenant {
	readonly company: string;
}

export interface ImportWeekInput {
	week: string;
	fileName: string;
	lines: BankLine[];
	control: Control;
	opening?: string;
	closing?: string;
	fingerprint: string;
}

export interface ImportSummary {
	week: string;
	fingerprint: string;
	control: Control;
}

export type WeekStatus = { imported: false } | { imported: true; fingerprint: string; control: Control; sentBack: boolean };

export interface AddPaperInput {
	week: string;
	fileName: string;
	bytes: Uint8Array;
}

export interface AddedPaper {
	paper: string;
	sha256: string;
	mediaType: PaperMediaType;
	duplicateOf?: string;
}

export interface PaperInfo {
	paper: string;
	fileName: string;
	mediaType: PaperMediaType;
	sha256: string;
	size: number;
}

export interface RecordFieldsInput {
	week: string;
	fields: FieldRecord[];
}

export interface SendBackInput {
	week: string;
	approval: string;
	fingerprint: string;
}

export type Lookup = { state: "applied"; value: unknown } | { state: "absent" };

export type PortErrorCode = "INVALID" | "NOT_FOUND" | "CONFLICT";

// A refusal by the builder's records: the write was not applied.
export class PortError extends Error {
	constructor(
		readonly code: PortErrorCode,
		message: string,
	) {
		super(message);
		this.name = "PortError";
	}
}

export interface BuilderRecordsPort {
	readonly name: "native-neon" | "fake";
	importWeek(tenant: Tenant, key: string, input: ImportWeekInput): Promise<ImportSummary>;
	weekStatus(tenant: Tenant, week: string): Promise<WeekStatus>;
	listBankLines(tenant: Tenant, week: string): Promise<BankLine[]>;
	addPaper(tenant: Tenant, key: string, input: AddPaperInput): Promise<AddedPaper>;
	listPapers(tenant: Tenant, week: string): Promise<PaperInfo[]>;
	getPaper(tenant: Tenant, week: string, paper: string): Promise<{ paper: PaperInfo; bytes: Uint8Array } | undefined>;
	recordFields(tenant: Tenant, key: string, input: RecordFieldsInput): Promise<{ recorded: number }>;
	listFields(tenant: Tenant, week: string): Promise<FieldRecord[]>;
	sendBack(tenant: Tenant, key: string, input: SendBackInput): Promise<SendBackInput>;
	lookup(tenant: Tenant, operation: PortOperation, key: string): Promise<Lookup>;
}

// The order both adapters give fields in: by line, then what for, site and category.
const FIELD_ORDER: Record<string, number> = { what_for: 0, site: 1, category: 2 };
export function byLineAndField(a: { line: string; field: string }, b: { line: string; field: string }): number {
	if (a.line !== b.line) return a.line < b.line ? -1 : 1;
	return (FIELD_ORDER[a.field] ?? 9) - (FIELD_ORDER[b.field] ?? 9);
}

export const paperId = (index: number) => `P${String(index).padStart(2, "0")}`;
