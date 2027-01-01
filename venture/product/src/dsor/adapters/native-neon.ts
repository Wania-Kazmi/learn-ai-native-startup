// The `native-neon` adapter: a builder's records in Neon, in the tables named builder_…, with the
// papers' files in R2 under org:<company>/papers/<sha256> (spec.md, section 6). The same contract as
// the fake adapter (test/contract/).
//
// - Every call runs in one transaction with the company set (app.company_id) for that transaction
//   only, so forced row-level security admits only that company's rows. The company comes from the
//   door, never from a tool's input.
// - The door passes its own connection, so a command uses one connection from start to end (spec.md,
//   section 6). Called without one, as the tests do, each call opens its own and ends it, even after
//   an error.
// - Every write runs under a lock on its week, so two writes to one week never race, then looks its
//   key up first: the same key gives the first answer and writes nothing more. A write that is
//   refused (a PortError) keeps nothing, its key included.
// - A paper's file goes to R2 before its row, so a row never names a file that isn't there.
import type { Client } from "@neondatabase/serverless";
import { connectionTo, endConnection } from "../../connection";
import type { FieldRecord } from "../../week/check";
import type { BankLine, Control } from "../../week/import";
import { MAX_PAPER_BYTES, sniffMediaType, type PaperMediaType } from "../../week/media";
import { sha256Hex } from "../../week/canonical";
import {
	byLineAndField,
	paperId,
	PortError,
	type AddedPaper,
	type BuilderRecordsPort,
	type ImportSummary,
	type Lookup,
	type PaperInfo,
	type PortOperation,
	type SendBackInput,
	type Tenant,
	type WeekStatus,
} from "../port";

export interface NativeNeonEnv {
	readonly DATABASE_URL: string;
	readonly PAPERS: R2Bucket;
}

// Where a company's paper is kept in R2: once per company, by its hash.
export const paperObjectKey = (company: string, sha256: string) => `org:${company}/papers/${sha256}`;

type Query = (sql: string, params?: unknown[]) => Promise<Record<string, unknown>[]>;

function companyOf(tenant: Tenant): string {
	if (typeof tenant?.company !== "string" || tenant.company.length === 0) throw new Error("The builder's records need the company the door verified.");
	return tenant.company;
}

export function createNativeNeonAdapter(env: NativeNeonEnv, shared?: Client): BuilderRecordsPort {
	// One transaction, with the company set for it alone.
	async function inCompany<T>(tenant: Tenant, work: (query: Query) => Promise<T>): Promise<T> {
		const company = companyOf(tenant);
		const run = async (client: Client): Promise<T> => {
			const query: Query = async (sql, params = []) => (await client.query(sql, params)).rows as Record<string, unknown>[];
			await client.query("begin");
			try {
				await client.query("select set_config('app.company_id', $1, true)", [company]);
				const result = await work(query);
				await client.query("commit");
				return result;
			} catch (error) {
				await client.query("rollback").catch(() => undefined);
				throw error;
			}
		};
		if (shared) return run(shared);
		const client = connectionTo(env.DATABASE_URL);
		await client.connect();
		try {
			return await run(client);
		} finally {
			await endConnection(client);
		}
	}

	// One write: under its week's lock, the key looked up first, then applied once and its answer kept.
	function write<T>(tenant: Tenant, operation: PortOperation, key: string, week: string, apply: (query: Query) => Promise<T>): Promise<T> {
		if (typeof key !== "string" || key.length === 0) throw new Error("A write to the builder's records needs a key.");
		return inCompany(tenant, async (query) => {
			await query("select pg_advisory_xact_lock(hashtextextended($1, 0))", [`builder-week:${tenant.company}:${week}`]);
			const [kept] = await query("select answer from builder_writes where company = $1 and operation = $2 and write_key = $3", [
				tenant.company,
				operation,
				key,
			]);
			if (kept) return kept.answer as T;
			const answer = await apply(query);
			await query("insert into builder_writes (company, operation, write_key, answer) values ($1, $2, $3, $4::jsonb)", [
				tenant.company,
				operation,
				key,
				JSON.stringify(answer),
			]);
			return answer;
		});
	}

	async function weekRow(query: Query, company: string, week: string) {
		const [row] = await query("select fingerprint, control from builder_weeks where company = $1 and week = $2", [company, week]);
		return row as { fingerprint: string; control: Control } | undefined;
	}

	async function mustHaveWeek(query: Query, company: string, week: string) {
		const row = await weekRow(query, company, week);
		if (!row) throw new PortError("NOT_FOUND", `There is no week ${week}.`);
		return row;
	}

	const paperInfo = (row: Record<string, unknown>): PaperInfo => ({
		paper: row.paper as string,
		fileName: row.file_name as string,
		mediaType: row.media_type as PaperMediaType,
		sha256: row.sha256 as string,
		size: Number(row.size),
	});

	return {
		name: "native-neon",

		importWeek(tenant, key, input): Promise<ImportSummary> {
			return write(tenant, "import_week", key, input.week, async (query) => {
				// A week is imported once: the same key got its first answer above, and another key is refused,
				// the same lines or not (spec.md, section 8.3).
				const existing = await weekRow(query, tenant.company, input.week);
				if (existing) {
					throw new PortError(
						"CONFLICT",
						existing.fingerprint === input.fingerprint
							? `The week ${input.week} is already imported: a second import of it is refused.`
							: `The week ${input.week} is already imported, with other bank lines.`,
					);
				}
				await query(
					"insert into builder_weeks (company, week, file_name, fingerprint, control, opening, closing) values ($1, $2, $3, $4, $5::jsonb, $6, $7)",
					[tenant.company, input.week, input.fileName, input.fingerprint, JSON.stringify(input.control), input.opening ?? null, input.closing ?? null],
				);
				for (const [index, line] of input.lines.entries()) {
					await query(
						"insert into builder_bank_lines (company, week, line, position, day, words, direction, amount, currency) values ($1, $2, $3, $4, $5, $6, $7, $8::numeric, $9)",
						[tenant.company, input.week, line.id, index + 1, line.date, line.words, line.direction, line.amount, line.currency],
					);
				}
				return { week: input.week, fingerprint: input.fingerprint, control: input.control };
			});
		},

		weekStatus(tenant, week): Promise<WeekStatus> {
			return inCompany(tenant, async (query) => {
				const row = await weekRow(query, tenant.company, week);
				if (!row) return { imported: false };
				const sent = await query("select 1 from builder_sent_back where company = $1 and week = $2", [tenant.company, week]);
				return { imported: true, fingerprint: row.fingerprint, control: row.control, sentBack: sent.length > 0 };
			});
		},

		listBankLines(tenant, week): Promise<BankLine[]> {
			return inCompany(tenant, async (query) => {
				const rows = await query(
					"select line, day, words, direction, amount::text as amount, currency from builder_bank_lines where company = $1 and week = $2 order by position",
					[tenant.company, week],
				);
				return rows.map((row) => ({
					id: row.line as string,
					date: row.day as string,
					words: row.words as string,
					direction: row.direction as BankLine["direction"],
					amount: row.amount as string,
					currency: row.currency as string,
				}));
			});
		},

		addPaper(tenant, key, input): Promise<AddedPaper> {
			return write(tenant, "add_paper", key, input.week, async (query) => {
				const mediaType = sniffMediaType(input.bytes);
				if (!mediaType) throw new PortError("INVALID", "The file isn't a JPEG, PNG, GIF, WebP or PDF.");
				if (input.bytes.length > MAX_PAPER_BYTES) throw new PortError("INVALID", "The file is over 5 MB.");
				await mustHaveWeek(query, tenant.company, input.week);
				const sha256 = sha256Hex(input.bytes);
				const [first] = await query("select paper, media_type from builder_papers where company = $1 and week = $2 and sha256 = $3", [
					tenant.company,
					input.week,
					sha256,
				]);
				if (first) return { paper: first.paper as string, sha256, mediaType: first.media_type as PaperMediaType, duplicateOf: first.paper as string };
				const [count] = await query("select count(*)::int as n from builder_papers where company = $1 and week = $2", [tenant.company, input.week]);
				const paper = paperId(Number(count?.n ?? 0) + 1);
				const objectKey = paperObjectKey(tenant.company, sha256);
				await env.PAPERS.put(objectKey, input.bytes, { httpMetadata: { contentType: mediaType } });
				await query(
					"insert into builder_papers (company, week, paper, position, file_name, media_type, sha256, size, r2_key) values ($1, $2, $3, $4, $5, $6, $7, $8, $9)",
					[tenant.company, input.week, paper, Number(count?.n ?? 0) + 1, input.fileName, mediaType, sha256, input.bytes.length, objectKey],
				);
				return { paper, sha256, mediaType };
			});
		},

		listPapers(tenant, week): Promise<PaperInfo[]> {
			return inCompany(tenant, async (query) => {
				const rows = await query("select paper, file_name, media_type, sha256, size from builder_papers where company = $1 and week = $2 order by position", [
					tenant.company,
					week,
				]);
				return rows.map(paperInfo);
			});
		},

		async getPaper(tenant, week, paper) {
			const row = await inCompany(tenant, async (query) => {
				const [found] = await query(
					"select paper, file_name, media_type, sha256, size, r2_key from builder_papers where company = $1 and week = $2 and paper = $3",
					[tenant.company, week, paper],
				);
				return found;
			});
			if (!row) return undefined;
			const object = await env.PAPERS.get(row.r2_key as string);
			if (!object) throw new Error(`The file of paper ${paper} isn't in R2.`);
			return { paper: paperInfo(row), bytes: new Uint8Array(await object.arrayBuffer()) };
		},

		recordFields(tenant, key, input) {
			return write(tenant, "record_fields", key, input.week, async (query) => {
				await mustHaveWeek(query, tenant.company, input.week);
				const rows = await query("select line from builder_bank_lines where company = $1 and week = $2", [tenant.company, input.week]);
				const lines = new Set(rows.map((row) => row.line as string));
				for (const field of input.fields) {
					if (!lines.has(field.line)) throw new PortError("NOT_FOUND", `The week ${input.week} has no line ${field.line}.`);
				}
				for (const field of input.fields) {
					await query(
						"insert into builder_fields (company, week, line, field, value, rule, quote, source, write_key) values ($1, $2, $3, $4, $5, $6::jsonb, $7, $8, $9)",
						[tenant.company, input.week, field.line, field.field, field.value, JSON.stringify(field.rule), field.quote, field.source, key],
					);
				}
				return { recorded: input.fields.length };
			});
		},

		listFields(tenant, week): Promise<FieldRecord[]> {
			return inCompany(tenant, async (query) => {
				const rows = await query(
					`select distinct on (line, field) line, field, value, rule, quote, source
					 from builder_fields where company = $1 and week = $2 order by line, field, seq desc`,
					[tenant.company, week],
				);
				return rows
					.map((row) => ({
						line: row.line as string,
						field: row.field as FieldRecord["field"],
						value: row.value as string,
						rule: row.rule as FieldRecord["rule"],
						quote: row.quote as string,
						source: row.source as FieldRecord["source"],
					}))
					.sort(byLineAndField);
			});
		},

		sendBack(tenant, key, input): Promise<SendBackInput> {
			return write(tenant, "send_back_week", key, input.week, async (query) => {
				await mustHaveWeek(query, tenant.company, input.week);
				const sent = await query("select 1 from builder_sent_back where company = $1 and week = $2", [tenant.company, input.week]);
				if (sent.length > 0) throw new PortError("CONFLICT", `The week ${input.week} was already sent back.`);
				await query("insert into builder_sent_back (company, week, approval, fingerprint, write_key) values ($1, $2, $3, $4, $5)", [
					tenant.company,
					input.week,
					input.approval,
					input.fingerprint,
					key,
				]);
				return { week: input.week, approval: input.approval, fingerprint: input.fingerprint };
			});
		},

		lookup(tenant, operation, key): Promise<Lookup> {
			return inCompany(tenant, async (query) => {
				const [kept] = await query("select answer from builder_writes where company = $1 and operation = $2 and write_key = $3", [
					tenant.company,
					operation,
					key,
				]);
				return kept ? { state: "applied", value: kept.answer } : { state: "absent" };
			});
		},
	};
}
