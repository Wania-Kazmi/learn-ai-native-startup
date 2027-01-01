// My co-founder's tests for the fixes of step 18's end-of-step review (24 December 2026). They sit
// outside my test/ and change none of my tests: mine to read, and to move into test/ if I keep
// them. This file: the door (src/dsor/door.ts), on the `fake` adapter as in my test/door/, except
// where a test names `native-neon`. Made-up data only.
import { env } from "cloudflare:workers";
import { afterEach, describe, expect, it } from "vitest";
import { notCommitted } from "../src/tools/door-calls";
import { asApp, asOwner, decisions, PRINCIPALS, seedApproval, seedCompany, seedNamedCompany, setMemberActive, type Role } from "../test/helpers/db";
import { loadFake } from "../test/helpers/fake";
import { importFingerprint, weekFingerprint } from "../test/helpers/fingerprint";
import { CONTROL, IMPORTED_LINES, WEEK, WEEK_FILE } from "../test/helpers/week";

const loadDoor = async () => (await import("../src/dsor/door")).createDoor(env);

afterEach(async () => {
	(await loadFake().catch(() => undefined))?.reset();
});

const DAY = 24 * 60 * 60 * 1000;

// The made-up week as the builder's import_week tool sends it, once the file is read.
const theExport = {
	week: WEEK,
	fileName: WEEK_FILE,
	lines: IMPORTED_LINES,
	control: CONTROL,
	opening: "1000000.00",
	closing: "1155960.00",
	fingerprint: await importFingerprint(IMPORTED_LINES),
};

// The tests' admitted rule document (test/fixtures/), and a field it supports: L01, OFFICE RENT DEC.
const BANK_WORDS = { doc: "knowledge/rules/bank-words", version: "sha256:83f991b0b276c3e8a554286d825b6f553f49cd793ac463e2baf3fc51430f1a4f" };
const officeRentCategory = { line: "L01", field: "category" as const, value: "6020", rule: { ...BANK_WORDS, row: "BW1" }, quote: "OFFICE RENT", source: "bank_words" as const };

const as = (company: string, role: Role) => ({ company, principal: PRINCIPALS[role] });
const key = () => `key-${crypto.randomUUID()}`;
const reasonOf = (answer: unknown) => String((answer as { reason?: unknown }).reason ?? "");

// A made-up company whose builder has imported the week.
async function importedCompany() {
	const company = await seedCompany();
	const door = await loadDoor();
	expect(await door.command(as(company, "builder"), { operation: "import_week", key: key(), input: theExport })).toMatchObject({
		outcome: "COMMITTED",
	});
	return { company, door };
}

// Our reviewer's approval of the week exactly as the builder's records hold it now, with no papers
// and no open questions, as request_approval would have kept it.
async function approvedAsItIs(company: string, change: Partial<Parameters<typeof seedApproval>[1]> = {}) {
	const fake = await loadFake();
	const tenant = { company };
	const now = Date.now();
	await seedApproval(company, {
		id: "ap-1",
		week: WEEK,
		reviewer: PRINCIPALS.reviewer,
		status: "approved",
		decided_by: PRINCIPALS.reviewer,
		decided_at: now - 60_000,
		fingerprint: await weekFingerprint({
			week: WEEK,
			import: { fingerprint: theExport.fingerprint, control: CONTROL },
			lines: await fake.listBankLines(tenant, WEEK),
			papers: [],
			fields: (await fake.listFields(tenant, WEEK)).map((field) => ({ ...field })),
			questions: [],
		}),
		expires_at: now + DAY,
		...change,
	});
}

const sendBack = async (door: Awaited<ReturnType<typeof loadDoor>>, company: string, k = key()) =>
	door.command(as(company, "worker"), { operation: "send_back_week", key: k, input: { week: WEEK } });

describe("sending a week back runs the controls again, on the rules admitted now (spec.md, section 5)", () => {
	it("refuses a week with a field whose rule isn't admitted now, even with our reviewer's approval of that very week: CONTROL", async () => {
		const fake = await loadFake();
		const { company, door } = await importedCompany();
		// A field recorded under an earlier version of the rules document, since taken down. The door
		// wouldn't record it now, so it is written straight into the builder's records, as it was then.
		const earlier = { ...officeRentCategory, rule: { ...officeRentCategory.rule, version: "sha256:an-earlier-version-since-taken-down" } };
		await fake.recordFields({ company }, key(), { week: WEEK, fields: [earlier] });
		await approvedAsItIs(company);
		const k = key();
		const answer = await sendBack(door, company, k);
		expect(answer).toMatchObject({ outcome: "DENIED", code: "CONTROL" });
		expect(reasonOf(answer)).toMatch(/K5: L01 category names knowledge\/rules\/bank-words BW1, which isn't an admitted rule/);
		expect(await decisions(company, k)).toEqual([expect.objectContaining({ operation: "send_back_week", outcome: "DENY", code: "CONTROL" })]);
		expect(fake.writes(company, "send_back_week")).toBe(0);
	});

	it("sends back a week whose fields all come from rules admitted now, once", async () => {
		const fake = await loadFake();
		const { company, door } = await importedCompany();
		expect(await door.command(as(company, "worker"), { operation: "record_fields", key: key(), input: { week: WEEK, fields: [officeRentCategory] } })).toMatchObject({
			outcome: "COMMITTED",
		});
		await approvedAsItIs(company);
		expect(await sendBack(door, company)).toMatchObject({ outcome: "COMMITTED", value: { week: WEEK, approval: "ap-1" } });
		expect(fake.writes(company, "send_back_week")).toBe(1);
	});
});

describe("a query's refusal is recorded before it is answered (DSOR-AUT-01b)", () => {
	// The door's decisions about the worker's reads, with the columns my test helper leaves out.
	async function readDecisions(company: string) {
		return asOwner(async (client) => {
			const result = await client.query(
				"select idem_key, operation, principal, role, outcome, code, request_hash from door_decisions where company = $1 and operation in ('show_week', 'get_paper') order by at",
				[company],
			);
			return result.rows as Record<string, unknown>[];
		});
	}

	const claimsOf = (company: string) =>
		asOwner(async (client) => (await client.query("select idem_key from door_claims where company = $1 and operation in ('show_week', 'get_paper')", [company])).rows);

	it("records the builder's show_week, which the role contract doesn't grant, as a refusal, under a key the door makes", async () => {
		const { company, door } = await importedCompany();
		expect(await door.query(as(company, "builder"), { operation: "show_week", input: { week: WEEK } })).toMatchObject({ outcome: "DENIED", code: "FORBIDDEN" });
		expect(await readDecisions(company)).toEqual([
			{
				idem_key: expect.stringMatching(/^query:[0-9a-f-]{36}$/),
				operation: "show_week",
				principal: PRINCIPALS.builder,
				role: "builder",
				outcome: "DENY",
				code: "FORBIDDEN",
				request_hash: null,
			},
		]);
		// A read makes no claim: there is nothing to replay.
		expect(await claimsOf(company)).toEqual([]);
	});

	it("records a worker no longer active asking for a paper as a refusal, and each refusal on its own", async () => {
		const { company, door } = await importedCompany();
		await setMemberActive(company, PRINCIPALS.worker, false);
		const ask = () => door.query(as(company, "worker"), { operation: "get_paper", input: { week: WEEK, paper: "P01" } });
		expect(await ask()).toMatchObject({ outcome: "DENIED", code: "FORBIDDEN" });
		expect(await ask()).toMatchObject({ outcome: "DENIED", code: "FORBIDDEN" });
		const recorded = await readDecisions(company);
		expect(recorded).toEqual([
			expect.objectContaining({ operation: "get_paper", principal: PRINCIPALS.worker, role: "worker", outcome: "DENY", code: "FORBIDDEN" }),
			expect.objectContaining({ operation: "get_paper", principal: PRINCIPALS.worker, role: "worker", outcome: "DENY", code: "FORBIDDEN" }),
		]);
		expect(new Set(recorded.map((row) => row.idem_key)).size).toBe(2);
	});

	it("records a read of something not found as a refusal, and still answers NOT_FOUND, as for another company's week (DSOR-ERR-01b)", async () => {
		const { company: a, door } = await importedCompany();
		const b = await seedCompany();
		expect(await door.query(as(b, "worker"), { operation: "show_week", input: { week: WEEK } })).toMatchObject({ outcome: "DENIED", code: "NOT_FOUND" });
		expect(await door.query(as(a, "worker"), { operation: "get_paper", input: { week: WEEK, paper: "P07" } })).toMatchObject({
			outcome: "DENIED",
			code: "NOT_FOUND",
		});
		expect(await readDecisions(b)).toEqual([expect.objectContaining({ operation: "show_week", principal: PRINCIPALS.worker, role: "worker", outcome: "DENY", code: "NOT_FOUND" })]);
		expect(await readDecisions(a)).toEqual([expect.objectContaining({ operation: "get_paper", principal: PRINCIPALS.worker, role: "worker", outcome: "DENY", code: "NOT_FOUND" })]);
		expect(await claimsOf(a)).toEqual([]);
	});

	it("records a read whose input the door can't use as a refusal: INVALID", async () => {
		const { company, door } = await importedCompany();
		expect(await door.query(as(company, "worker"), { operation: "get_paper", input: { week: WEEK, paper: "the first one" } })).toMatchObject({
			outcome: "DENIED",
			code: "INVALID",
		});
		expect(await readDecisions(company)).toEqual([expect.objectContaining({ operation: "get_paper", outcome: "DENY", code: "INVALID" })]);
	});

	it("records nothing for a read it allows", async () => {
		const { company, door } = await importedCompany();
		expect(await door.query(as(company, "worker"), { operation: "show_week", input: { week: WEEK } })).toMatchObject({ outcome: "OK" });
		expect(await readDecisions(company)).toEqual([]);
	});

	it("answers only EVIDENCE_STORE_UNAVAILABLE when the refusal can't be recorded", async () => {
		// test/setup/postgres.ts makes the throwaway database refuse every decision of a company whose
		// name starts "no-decisions-".
		const company = `no-decisions-${crypto.randomUUID().slice(0, 8)}`;
		await seedNamedCompany(company);
		const door = await loadDoor();
		expect(await door.query(as(company, "builder"), { operation: "show_week", input: { week: WEEK } })).toEqual({ outcome: "EVIDENCE_STORE_UNAVAILABLE" });
	});
});

describe("a week is imported once (spec.md, section 8.3)", () => {
	it("refuses a second import of the same week under another key, the same lines too: CONFLICT, recorded, and written once", async () => {
		const fake = await loadFake();
		const { company, door } = await importedCompany();
		const k = key();
		const again = await door.command(as(company, "builder"), { operation: "import_week", key: k, input: theExport });
		expect(again).toMatchObject({ outcome: "DENIED", code: "CONFLICT" });
		expect(reasonOf(again)).toMatch(/already imported: a second import of it is refused/);
		expect(await decisions(company, k)).toEqual([expect.objectContaining({ operation: "import_week", outcome: "DENY", code: "CONFLICT" })]);
		expect(fake.writes(company, "import_week")).toBe(1);
	});

	describe.each(["fake", "native-neon"] as const)("on %s", (adapter) => {
		it("the port refuses a second import of a week under another key, the same lines too, and still answers the first key with its first answer", async () => {
			const port = adapter === "fake" ? await loadFake() : (await import("../src/dsor/adapters/native-neon")).createNativeNeonAdapter(env);
			const tenant = { company: await seedCompany({ adapter }) };
			const first = key();
			const summary = await port.importWeek(tenant, first, theExport);
			await expect(port.importWeek(tenant, key(), theExport)).rejects.toMatchObject({ code: "CONFLICT" });
			expect(await port.importWeek(tenant, first, theExport)).toEqual(summary);
			expect(await port.listBankLines(tenant, WEEK)).toEqual(IMPORTED_LINES);
		});
	});
});

describe("words no record can hold (31 December 2026)", () => {
	it("are refused before anything is tried, on native-neon: a NUL left the import OUTCOME_UNKNOWN every time, and half a character was kept as another one", async () => {
		const door = await loadDoor();
		const company = await seedCompany({ adapter: "native-neon" });
		const withWords = async (words: string) => {
			const lines = IMPORTED_LINES.map((line, index) => (index === 0 ? { ...line, words } : line));
			return { ...theExport, lines, fingerprint: await importFingerprint(lines) };
		};
		for (const input of [await withWords("CEMENT\u0000"), await withWords("CEMENT \uD800"), { ...theExport, fileName: "week\u0000.csv" }]) {
			expect(await door.command(as(company, "builder"), { operation: "import_week", key: key(), input })).toMatchObject({ outcome: "DENIED", code: "INVALID" });
		}
		expect(await door.command(as(company, "builder"), { operation: "import_week", key: key(), input: theExport })).toMatchObject({ outcome: "COMMITTED" });
	});
});

describe("a key reused with another request is refused, and the refusal recorded (DSOR-IDM-01d, DSOR-EXE-02)", () => {
	it("records the refusal under a key the door makes, naming the claimed key, and leaves the claim's own record as it was", async () => {
		const fake = await loadFake();
		const company = await seedCompany();
		const door = await loadDoor();
		const k = key();
		const first = await door.command(as(company, "builder"), { operation: "import_week", key: k, input: theExport });
		expect(first).toMatchObject({ outcome: "COMMITTED" });
		const changed = { ...theExport, fileName: "another-name.csv" };
		expect(await door.command(as(company, "builder"), { operation: "import_week", key: k, input: changed })).toEqual({ outcome: "IDEMPOTENCY_CONFLICT" });
		const refused = await asOwner(async (client) => {
			const result = await client.query(
				"select idem_key, operation, principal, role, outcome, code, relied_on from door_decisions where company = $1 and code = 'IDEMPOTENCY_CONFLICT'",
				[company],
			);
			return result.rows;
		});
		expect(refused).toEqual([
			{
				idem_key: expect.stringMatching(/^conflict:/),
				operation: "import_week",
				principal: PRINCIPALS.builder,
				role: "builder",
				outcome: "DENY",
				code: "IDEMPOTENCY_CONFLICT",
				relied_on: expect.objectContaining({ claimedKey: k }),
			},
		]);
		// The claim's own record is as it was: the same request still replays the first answer.
		expect(await decisions(company, k)).toHaveLength(1);
		expect(await door.command(as(company, "builder"), { operation: "import_week", key: k, input: theExport })).toEqual({ ...first, replayed: true });
		expect(fake.writes(company, "import_week")).toBe(1);
	});
});

describe("the fake adapter's cantRead control (a draft for my test/contract/fake.spec.ts)", () => {
	it("makes the five reads of one company's records fail with its words until reset(), and no other company's", async () => {
		const fake = await loadFake();
		const a = { company: await seedCompany() };
		const b = { company: await seedCompany() };
		await fake.importWeek(a, "key-a", theExport);
		await fake.importWeek(b, "key-b", theExport);
		const why = "The made-up records can't be reached now.";
		fake.cantRead(a.company, why);
		await expect(fake.weekStatus(a, WEEK)).rejects.toThrow(why);
		await expect(fake.listBankLines(a, WEEK)).rejects.toThrow(why);
		await expect(fake.listPapers(a, WEEK)).rejects.toThrow(why);
		await expect(fake.getPaper(a, WEEK, "P01")).rejects.toThrow(why);
		await expect(fake.listFields(a, WEEK)).rejects.toThrow(why);
		// Another company still reads, and a lookup by key is cantLookUp's to break, not cantRead's.
		await expect(fake.weekStatus(b, WEEK)).resolves.toMatchObject({ imported: true });
		await expect(fake.listBankLines(b, WEEK)).resolves.toHaveLength(IMPORTED_LINES.length);
		await expect(fake.lookup(a, "import_week", "key-a")).resolves.toMatchObject({ state: "applied" });
		fake.reset();
		await expect(fake.weekStatus(a, WEEK)).resolves.toEqual({ imported: false });
	});
});

describe("a bank line's amount is one the builder's records can hold (spec.md, sections 2 and 8.3)", () => {
	// The made-up week with its first line's amount changed, and its control totals and fingerprint
	// made to match, so that only the amount can be wrong. It has no balances.
	async function withFirstAmount(amount: string) {
		const { money, sum } = await import("../src/money");
		const lines = IMPORTED_LINES.map((line, index) => (index === 0 ? { ...line, amount } : line));
		const total = (direction: string) => sum(lines.filter((line) => line.direction === direction).map((line) => money(line.amount, line.currency)), CONTROL.currency).amount;
		const { opening: _opening, closing: _closing, ...rest } = theExport;
		return { ...rest, lines, control: { ...CONTROL, moneyOut: total("out"), moneyIn: total("in") }, fingerprint: await importFingerprint(lines) };
	}

	const intentsOf = (company: string, k: string) =>
		asOwner(async (client) => Number((await client.query("select count(*) as n from door_intents where company = $1 and idem_key = $2", [company, k])).rows[0].n));

	describe.each(["fake", "native-neon"] as const)("on %s", (adapter) => {
		it.each([
			["17 digits before the point, more than the records hold", "12345678901234567.00"],
			["nothing", "0.00"],
		])("refuses a line of %s at the door, before any intent: INVALID, recorded, nothing written", async (_what, amount) => {
			const company = await seedCompany({ adapter });
			const door = await loadDoor();
			const k = key();
			const answer = await door.command(as(company, "builder"), { operation: "import_week", key: k, input: await withFirstAmount(amount) });
			expect(answer).toMatchObject({ outcome: "DENIED", code: "INVALID" });
			expect(reasonOf(answer)).toMatch(/lines\.0\.amount: must be an amount above zero/);
			expect(await decisions(company, k)).toEqual([expect.objectContaining({ operation: "import_week", outcome: "DENY", code: "INVALID" })]);
			expect(await intentsOf(company, k)).toBe(0);
			expect(await door.query(as(company, "worker"), { operation: "show_week", input: { week: WEEK } })).toMatchObject({ outcome: "DENIED", code: "NOT_FOUND" });
		});

		it("takes a line of 16 digits before the point, the most the records hold, exactly as written", async () => {
			const company = await seedCompany({ adapter });
			const door = await loadDoor();
			const input = await withFirstAmount("9999999999999999.99");
			expect(await door.command(as(company, "builder"), { operation: "import_week", key: key(), input })).toMatchObject({ outcome: "COMMITTED" });
			const seen = await door.query(as(company, "worker"), { operation: "show_week", input: { week: WEEK } });
			expect(seen).toMatchObject({ outcome: "OK", value: { lines: input.lines } });
		});
	});
});

describe("only an active reviewer's own approval counts (DSOR-SOD-01a, DSOR-SOD-02; drafts for my test/door/pipeline.spec.ts)", () => {
	it.each([
		["names the worker as its reviewer, and the worker decided it", "worker"],
		["names the builder it acts for as its reviewer, and the builder decided it", "builder"],
		["names me as its reviewer, and I decided it", "founder"],
	] as const)("doesn't count an approval that %s: the week still waits for our reviewer", async (_what, who) => {
		const fake = await loadFake();
		const { company, door } = await importedCompany();
		await approvedAsItIs(company, { reviewer: PRINCIPALS[who], decided_by: PRINCIPALS[who] });
		const k = key();
		expect(await sendBack(door, company, k)).toMatchObject({ outcome: "PENDING_APPROVAL" });
		expect(await decisions(company, k)).toEqual([expect.objectContaining({ outcome: "REQUIRE_APPROVAL" })]);
		expect(fake.writes(company, "send_back_week")).toBe(0);
	});
});

// From step 19 (24 December 2026): the five tables of the week's process are in the lists too.
describe("what the app may do to each of the 24 tables, in the database itself (DSOR-AUD-04a; drafts for my test/door/audit.spec.ts)", () => {
	async function privilegesOf(table: string) {
		return asOwner(async (client) => {
			const result = await client.query(
				`select has_table_privilege('ledger_app', $1, 'SELECT') as select,
				 has_any_column_privilege('ledger_app', $1, 'INSERT') as insert,
				 has_any_column_privilege('ledger_app', $1, 'UPDATE') as update,
				 has_table_privilege('ledger_app', $1, 'DELETE') as delete,
				 has_table_privilege('ledger_app', $1, 'TRUNCATE') as truncate`,
				[`public.${table}`],
			);
			return result.rows[0] as Record<"select" | "insert" | "update" | "delete" | "truncate", boolean>;
		});
	}

	it.each([
		"door_claims",
		"door_decisions",
		"door_intents",
		"door_outcomes",
		"assignments",
		"worker_steps",
		"worker_outcomes",
		"readings",
		"builder_weeks",
		"builder_bank_lines",
		"builder_papers",
		"builder_fields",
		"builder_sent_back",
		"builder_writes",
		// Step 19's case file: it only grows (spec.md, section 11.9).
		"matters",
		"case_records",
	])("the app may read and add rows of %s, and never change a column of one, delete or empty them", async (table) => {
		expect(await privilegesOf(table)).toEqual({ select: true, insert: true, update: false, delete: false, truncate: false });
	});

	it.each(["approvals", "questions", "processes", "outbox", "events_seen"])("the app may read and add rows of %s, and change only the columns below; it may never delete or empty them", async (table) => {
		expect(await privilegesOf(table)).toEqual({ select: true, insert: true, update: true, delete: false, truncate: false });
		const company = await seedCompany();
		await expect(asApp(company, (client) => client.query(`delete from ${table}`))).rejects.toThrow(/permission denied/);
		await expect(asApp(company, (client) => client.query(`truncate ${table}`))).rejects.toThrow(/permission denied/);
	});

	it.each(["releases", "company_settings", "members"])("the app may only read %s: no column of it may change", async (table) => {
		expect(await privilegesOf(table)).toEqual({ select: true, insert: false, update: false, delete: false, truncate: false });
	});

	// From step 20 (26 December 2026): the company tables are those of `public`; Better Auth's are in
	// `auth`, and the test after this one lists what the app may change there.
	async function updatableColumns(schema: string): Promise<string[]> {
		return asOwner(async (client) => {
			const result = await client.query(
				`select table_name, column_name from information_schema.column_privileges
				 where grantee = 'ledger_app' and privilege_type = 'UPDATE' and table_schema = $1 order by table_name, column_name`,
				[schema],
			);
			return result.rows.map((row) => `${row.table_name}.${row.column_name}`);
		});
	}

	it("the app may change only an approval's decision, a question's status and what answered it, and how a week's process, an outbox event and an event seen stand", async () => {
		const columns = await updatableColumns("public");
		expect(columns).toEqual([
			"approvals.decided_at",
			"approvals.decided_by",
			"approvals.reason",
			"approvals.status",
			// Step 19 (spec.md, section 11.10): of an event seen, only how it ended; of an outbox event,
			// only when it was sent; of a week's process, when it was ready, its run, its ID, its state and
			// when it began to wait for the builder's answers (never its company or week).
			"events_seen.detail",
			"events_seen.done_at",
			"events_seen.state",
			"outbox.sent_at",
			"processes.answers_awaited_at",
			"processes.export_in_at",
			"processes.id",
			"processes.run",
			"processes.sent_everything_at",
			"processes.sent_everything_by",
			"processes.state",
			"processes.state_at",
			"questions.answered_at",
			"questions.answered_by",
			"questions.status",
		]);
	});

	// From step 20 (spec.md, section 13.2; migration 0004): of Better Auth's tables, the app may change
	// only the columns its sign-in routes change. Never a person's email, a member's role or company, a
	// company, or what an invitation offers.
	// From step 21 (section 14; migration 0005), also those the connector's sign-in changes: never whether
	// an AI app is switched off, may skip the person's agreement, or belongs to someone.
	const CONNECTOR_COLUMNS = [
		"oauthAccessToken.revoked",
		...["applicationType", "backchannelLogoutSessionRequired", "backchannelLogoutUri", "clientDiscoveryId", "clientId", "clientSecret", "contacts", "createdAt", "dpopBoundAccessTokens", "grantTypes", "icon", "jwks", "jwksUri", "metadata", "name", "policy", "postLogoutRedirectUris", "redirectUris", "requirePKCE", "responseTypes", "scopes", "softwareId", "softwareStatement", "softwareVersion", "subjectType", "tokenEndpointAuthMethod", "tos", "updatedAt", "uri"].map((column) => `oauthClient.${column}`),
		...["requestedUserInfoClaims", "resources", "scopes", "updatedAt"].map((column) => `oauthConsent.${column}`),
		...["revoked", "rotatedAt", "rotationReplayExpiresAt", "rotationReplayResponse"].map((column) => `oauthRefreshToken.${column}`),
	];
	it("the app may change only these columns of the sign-in tables", async () => {
		expect(await updatableColumns("auth")).toEqual([
			"addressLimit.count",
			"addressLimit.endsAt",
			"invitation.status",
			...CONNECTOR_COLUMNS,
			"rateLimit.count",
			"rateLimit.lastRequest",
			"session.activeOrganizationId",
			"session.expiresAt",
			"session.updatedAt",
			"user.emailVerified",
			"user.updatedAt",
			"verification.createdAt",
			"verification.expiresAt",
			"verification.updatedAt",
			"verification.value",
		]);
		const tables = await asOwner(async (client) => {
			const result = await client.query(
				`select table_name,
				        has_table_privilege('ledger_app', 'auth.' || quote_ident(table_name), 'DELETE') as delete,
				        has_table_privilege('ledger_app', 'auth.' || quote_ident(table_name), 'TRUNCATE') as truncate
				   from information_schema.tables where table_schema = 'auth' order by table_name`,
			);
			return result.rows.map((row) => `${row.table_name}${row.delete ? " delete" : ""}${row.truncate ? " truncate" : ""}`);
		});
		// The app deletes a session when its person signs out, a used sign-in code, a member a builder or I
		// remove, and, when a code first proves a person's address, the sign-ins and sessions they had
		// before it (Better Auth removes those then). Since 28 December it also deletes the counts of
		// codes and tries once they are over, since one holds an IP address. Nothing else, and it empties
		// nothing.
		// From step 21, the connector's tokens too.
		expect(tables).toEqual(["account delete", "addressLimit delete", "invitation", "jwks", "member delete", "oauthAccessToken delete", "oauthClient", "oauthClientAssertion", "oauthClientResource", "oauthConsent", "oauthRefreshToken delete", "oauthResource", "organization", "rateLimit delete", "session delete", "user", "verification delete"]);
	});
});

describe("a command whose answer can't be known now (the review of 31 December 2026)", () => {
	it("is never called not done: an earlier try with the same key may have done it", () => {
		const { text, isError, unfinished } = notCommitted({ outcome: "EVIDENCE_STORE_UNAVAILABLE" }, "Recording the fields");
		expect(text).toBe(
			"Recording the fields couldn't be confirmed: the door can't be reached, or can't record its evidence, now. Nothing was done in this try. Whether an earlier try did it can't be told until the door answers.",
		);
		expect({ isError, unfinished }).toEqual({ isError: true, unfinished: true });
	});
});
