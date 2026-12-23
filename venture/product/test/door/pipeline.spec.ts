// The door (src/dsor/; spec.md, sections 3, 5, 6 and 8.2). Every command runs the pipeline of the
// DSoR specification v1.4.0, section 21, in order: who is calling and for which company, their
// role checked again in the database, deny by default, the idempotency claim, fresh state, the
// controls compiled from admitted rules, the decision recorded before any answer, an intent
// recorded before any side effect, then the outcome. Each test's name starts with the DSoR
// requirement it checks. The door is ours: these tests claim no conformance beyond what they test.
//
// The door is tested here on the `fake` adapter, whose test controls (test/helpers/fake.ts) can
// hold, break or hide a write. The port's own contract, on both adapters, is in test/contract/.
//
// The door's answers, as these tests read them:
// - { outcome: "COMMITTED", decision, replayed, value }
// - { outcome: "DENIED", decision, code, reason, replayed }: code is FORBIDDEN, NOT_FOUND, INVALID,
//   CONTROL, APPROVAL_MISMATCH or CONFLICT
// - { outcome: "PENDING_APPROVAL", decision, reason }
// - { outcome: "FAILED", decision, reason, replayed }
// - { outcome: "OUTCOME_UNKNOWN", decision }
// - { outcome: "EXECUTING", decision }: the same command, still running in another call
// - { outcome: "EVIDENCE_STORE_UNAVAILABLE" } and { outcome: "IDEMPOTENCY_CONFLICT" }
// A query answers { outcome: "OK", value }, or DENIED.
//
// The door passes the builder's records a key derived from its own claim (DSOR-IDM-03): see
// downstreamKey() in test/helpers/fingerprint.ts. The fake's keysSeen() lists those keys.
import { env } from "cloudflare:workers";
import { afterEach, describe, expect, it } from "vitest";
import { decisions, intents, outcomes, PRINCIPALS, seedApproval, seedCompany, seedNamedCompany, setMemberActive, type Role } from "../helpers/db";
import { loadFake } from "../helpers/fake";
import { downstreamKey, importFingerprint, weekFingerprint } from "../helpers/fingerprint";
import { until } from "../helpers/wait";
import { CONTROL, IMPORTED_LINES, paperBytes, WEEK, WEEK_FILE } from "../helpers/week";

const loadDoor = async (settings: Env = env) => (await import("../../src/dsor/door")).createDoor(settings);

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
const officeRentCategory = { line: "L01", field: "category", value: "6020", rule: { ...BANK_WORDS, row: "BW1" }, quote: "OFFICE RENT", source: "bank_words" };
const fieldsInput = { week: WEEK, fields: [officeRentCategory] };

// A paper as the builder's add_paper tool sends it: the week, the file's name and its bytes. The
// hash and the kind come from the bytes, in the door, never from the caller.
const paperInput = (seed = "cement") => ({ week: WEEK, fileName: `${seed}.png`, bytes: paperBytes("png", seed) });

const inputs = {
	import_week: async () => theExport,
	add_paper: async () => paperInput(),
	record_fields: async () => fieldsInput,
	send_back_week: async () => ({ week: WEEK }),
};

// Who is calling: one member of a company, by role (test/helpers/db.ts).
const as = (company: string, role: Role) => ({ company, principal: PRINCIPALS[role] });
const key = () => `key-${crypto.randomUUID()}`;
const dk = (company: string, role: Role, operation: string, k: string) => downstreamKey(company, PRINCIPALS[role], operation, k);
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

describe("the decision, the intent and the outcome", () => {
	it("DSOR-EXE-02: the decision is recorded before the answer, and the answer names it", async () => {
		const company = await seedCompany();
		const door = await loadDoor();
		const k = key();
		const answer = await door.command(as(company, "builder"), { operation: "import_week", key: k, input: theExport });
		expect(answer).toMatchObject({ outcome: "COMMITTED", replayed: false, value: { week: WEEK, fingerprint: theExport.fingerprint } });
		const recorded = await decisions(company, k);
		expect(recorded).toEqual([expect.objectContaining({ operation: "import_week", principal: PRINCIPALS.builder, outcome: "ALLOW" })]);
		expect((answer as { decision?: string }).decision).toBe(recorded[0]?.id);
	});

	it("DSOR-EXE-02: a refusal's decision is recorded too", async () => {
		const fake = await loadFake();
		const company = await seedCompany();
		const door = await loadDoor();
		const k = key();
		const answer = await door.command(as(company, "worker"), { operation: "import_week", key: k, input: theExport });
		expect(answer).toMatchObject({ outcome: "DENIED", code: "FORBIDDEN" });
		const recorded = await decisions(company, k);
		expect(recorded).toEqual([expect.objectContaining({ operation: "import_week", principal: PRINCIPALS.worker, outcome: "DENY", code: "FORBIDDEN" })]);
		expect((answer as { decision?: string }).decision).toBe(recorded[0]?.id);
		expect(fake.keysSeen(company, "import_week")).toEqual([]);
	});

	it("DSOR-EXE-02: when the decision can't be recorded, the only answer is EVIDENCE_STORE_UNAVAILABLE, for a refusal too, and nothing runs", async () => {
		const fake = await loadFake();
		// test/setup/postgres.ts makes the throwaway database refuse every decision of a company whose
		// name starts "no-decisions-".
		const company = `no-decisions-${crypto.randomUUID().slice(0, 8)}`;
		await seedNamedCompany(company);
		const door = await loadDoor();
		expect(await door.command(as(company, "builder"), { operation: "import_week", key: key(), input: theExport })).toEqual({
			outcome: "EVIDENCE_STORE_UNAVAILABLE",
		});
		expect(await door.command(as(company, "worker"), { operation: "import_week", key: key(), input: theExport })).toEqual({
			outcome: "EVIDENCE_STORE_UNAVAILABLE",
		});
		expect(fake.keysSeen(company, "import_week")).toEqual([]);
		expect(await decisions(company)).toEqual([]);
	});

	it("DSOR-EXE-03a: the intent is recorded before the write, and the outcome after it", async () => {
		const fake = await loadFake();
		const { company, door } = await importedCompany();
		const k = key();
		const held = fake.pause("record_fields", "before-write");
		const answer = door.command(as(company, "worker"), { operation: "record_fields", key: k, input: fieldsInput });
		await until(() => held.reached(), "the write held before it writes");
		expect(await decisions(company, k)).toEqual([expect.objectContaining({ outcome: "ALLOW" })]);
		expect(await intents(company, k)).toEqual([{ operation: "record_fields" }]);
		expect(await outcomes(company, k)).toEqual([]);
		expect(fake.writes(company, "record_fields")).toBe(0);
		held.release();
		expect(await answer).toMatchObject({ outcome: "COMMITTED", replayed: false });
		expect(await outcomes(company, k)).toEqual([{ status: "COMMITTED" }]);
		expect(fake.writes(company, "record_fields")).toBe(1);
	});

	it("DSOR-EXE-03b: when the intent can't be recorded, the write never runs, and the answer says so", async () => {
		const fake = await loadFake();
		// The throwaway database refuses every intent of a company whose name starts "no-intents-".
		const company = `no-intents-${crypto.randomUUID().slice(0, 8)}`;
		await seedNamedCompany(company);
		const door = await loadDoor();
		const k = key();
		expect(await door.command(as(company, "builder"), { operation: "import_week", key: k, input: theExport })).toEqual({
			outcome: "EVIDENCE_STORE_UNAVAILABLE",
		});
		expect(fake.keysSeen(company, "import_week")).toEqual([]);
		expect(await intents(company, k)).toEqual([]);
	});

	it("DSOR-EXE-03b: when the evidence store can't be reached, nothing runs, and the answer says so", async () => {
		const fake = await loadFake();
		const company = await seedCompany();
		// The same database, as a role that doesn't exist, so every connection is refused.
		const unreachable = new URL(env.DATABASE_URL);
		unreachable.username = "no_such_role";
		const door = await loadDoor({ ...env, DATABASE_URL: unreachable.toString() });
		const answer = await door.command(as(company, "builder"), { operation: "import_week", key: key(), input: theExport });
		expect(answer).toEqual({ outcome: "EVIDENCE_STORE_UNAVAILABLE" });
		expect(fake.keysSeen(company, "import_week")).toEqual([]);
		expect(await decisions(company)).toEqual([]);
	});

	it("DSOR-EXE-04b: a write whose answer is lost is OUTCOME_UNKNOWN, never success or failure", async () => {
		const fake = await loadFake();
		const { company, door } = await importedCompany();
		const k = key();
		fake.failNext("record_fields", "after-write");
		const answer = await door.command(as(company, "worker"), { operation: "record_fields", key: k, input: fieldsInput });
		expect(answer).toMatchObject({ outcome: "OUTCOME_UNKNOWN" });
		const settled = (await outcomes(company, k)).map((row) => row.status);
		expect(settled).not.toContain("COMMITTED");
		expect(settled).not.toContain("FAILED");
	});
});

describe("an unknown outcome", () => {
	it("DSOR-UNK-02: sent again while its outcome is unknown and the lookup can't tell, it answers OUTCOME_UNKNOWN and runs nothing", async () => {
		const fake = await loadFake();
		const { company, door } = await importedCompany();
		const k = key();
		fake.failNext("record_fields", "after-write");
		fake.cantLookUp("record_fields");
		const request = { operation: "record_fields", key: k, input: fieldsInput };
		expect(await door.command(as(company, "worker"), request)).toMatchObject({ outcome: "OUTCOME_UNKNOWN" });
		expect(await door.command(as(company, "worker"), request)).toMatchObject({ outcome: "OUTCOME_UNKNOWN" });
		expect(fake.keysSeen(company, "record_fields")).toEqual([await dk(company, "worker", "record_fields", k)]);
		expect(fake.writes(company, "record_fields")).toBe(1);
	});

	it("DSOR-UNK-02, with the port's lookup by key: sent again, it finds a write that was applied, and doesn't write again", async () => {
		const fake = await loadFake();
		const { company, door } = await importedCompany();
		const k = key();
		fake.failNext("record_fields", "after-write");
		const request = { operation: "record_fields", key: k, input: fieldsInput };
		expect(await door.command(as(company, "worker"), request)).toMatchObject({ outcome: "OUTCOME_UNKNOWN" });
		expect(await door.command(as(company, "worker"), request)).toMatchObject({ outcome: "COMMITTED" });
		expect(fake.writes(company, "record_fields")).toBe(1);
		expect(fake.keysSeen(company, "record_fields")).toEqual([await dk(company, "worker", "record_fields", k)]);
		expect((await outcomes(company, k)).map((row) => row.status)).toContain("COMMITTED");
	});

	it("DSOR-UNK-02, with the port's downstream key: sent again, it writes once, under the same key, a write the lookup shows never happened", async () => {
		const fake = await loadFake();
		const { company, door } = await importedCompany();
		const k = key();
		fake.failNext("record_fields", "before-write");
		const request = { operation: "record_fields", key: k, input: fieldsInput };
		expect(await door.command(as(company, "worker"), request)).toMatchObject({ outcome: "OUTCOME_UNKNOWN" });
		expect(fake.writes(company, "record_fields")).toBe(0);
		expect(await door.command(as(company, "worker"), request)).toMatchObject({ outcome: "COMMITTED" });
		expect(fake.writes(company, "record_fields")).toBe(1);
		const downstream = await dk(company, "worker", "record_fields", k);
		expect(fake.keysSeen(company, "record_fields")).toEqual([downstream, downstream]);
	});

	it("DSOR-UNK-04d: the worker can't settle an unknown outcome, and its attempt is recorded", async () => {
		const fake = await loadFake();
		const { company, door } = await importedCompany();
		const k = key();
		fake.failNext("record_fields", "after-write");
		fake.cantLookUp("record_fields");
		const request = { operation: "record_fields", key: k, input: fieldsInput };
		expect(await door.command(as(company, "worker"), request)).toMatchObject({ outcome: "OUTCOME_UNKNOWN" });
		expect(await door.reconcile(as(company, "worker"), { principal: PRINCIPALS.worker, operation: "record_fields", key: k, settle: "applied" })).toMatchObject({
			outcome: "DENIED",
			code: "FORBIDDEN",
		});
		expect((await decisions(company, k)).filter((decision) => decision.operation === "reconcile")).toEqual([
			expect.objectContaining({ principal: PRINCIPALS.worker, outcome: "DENY", code: "FORBIDDEN" }),
		]);
		expect(await door.command(as(company, "worker"), request)).toMatchObject({ outcome: "OUTCOME_UNKNOWN" });
	});

	it.each(["builder", "reviewer"] as const)("DSOR-AUT-01b: the %s can't reconcile either, and the attempt is recorded", async (role) => {
		const fake = await loadFake();
		const { company, door } = await importedCompany();
		const k = key();
		fake.failNext("record_fields", "after-write");
		fake.cantLookUp("record_fields");
		expect(await door.command(as(company, "worker"), { operation: "record_fields", key: k, input: fieldsInput })).toMatchObject({
			outcome: "OUTCOME_UNKNOWN",
		});
		expect(await door.reconcile(as(company, role), { principal: PRINCIPALS.worker, operation: "record_fields", key: k, settle: "applied" })).toMatchObject({
			outcome: "DENIED",
			code: "FORBIDDEN",
		});
		expect((await decisions(company, k)).filter((decision) => decision.operation === "reconcile")).toEqual([
			expect.objectContaining({ principal: PRINCIPALS[role], outcome: "DENY", code: "FORBIDDEN" }),
		]);
	});

	it("DSOR-UNK-04a: only my reconciliation by its key settles an unknown outcome, and the evidence is recorded", async () => {
		const fake = await loadFake();
		const { company, door } = await importedCompany();
		const k = key();
		fake.failNext("record_fields", "after-write");
		fake.cantLookUp("record_fields");
		const request = { operation: "record_fields", key: k, input: fieldsInput };
		expect(await door.command(as(company, "worker"), request)).toMatchObject({ outcome: "OUTCOME_UNKNOWN" });
		// The lookup by key can't tell, and I haven't said what I found: it stays unknown.
		expect(await door.reconcile(as(company, "founder"), { principal: PRINCIPALS.worker, operation: "record_fields", key: k })).toMatchObject({
			outcome: "OUTCOME_UNKNOWN",
		});
		// I looked in the builder's records and found the write: I settle it.
		expect(
			await door.reconcile(as(company, "founder"), { principal: PRINCIPALS.worker, operation: "record_fields", key: k, settle: "applied" }),
		).toMatchObject({ outcome: "COMMITTED" });
		expect((await outcomes(company, k)).map((row) => row.status)).toContain("COMMITTED");
		expect((await decisions(company, k)).filter((decision) => decision.operation === "reconcile")).toContainEqual(
			expect.objectContaining({ principal: PRINCIPALS.founder, outcome: "ALLOW" }),
		);
		expect(await door.command(as(company, "worker"), request)).toMatchObject({ outcome: "COMMITTED", replayed: true });
		expect(fake.keysSeen(company, "record_fields")).toEqual([await dk(company, "worker", "record_fields", k)]);
	});

	it("DSOR-UNK-04a: when I settle that a write never happened, the command has failed, and sent again it runs nothing", async () => {
		const fake = await loadFake();
		const { company, door } = await importedCompany();
		const k = key();
		fake.failNext("record_fields", "before-write");
		fake.cantLookUp("record_fields");
		const request = { operation: "record_fields", key: k, input: fieldsInput };
		expect(await door.command(as(company, "worker"), request)).toMatchObject({ outcome: "OUTCOME_UNKNOWN" });
		expect(
			await door.reconcile(as(company, "founder"), { principal: PRINCIPALS.worker, operation: "record_fields", key: k, settle: "not_applied" }),
		).toMatchObject({ outcome: "FAILED" });
		expect((await outcomes(company, k)).map((row) => row.status)).toContain("FAILED");
		expect(await door.command(as(company, "worker"), request)).toMatchObject({ outcome: "FAILED", replayed: true });
		expect(fake.keysSeen(company, "record_fields")).toEqual([await dk(company, "worker", "record_fields", k)]);
		expect(fake.writes(company, "record_fields")).toBe(0);
	});
});

describe("the idempotency claim", () => {
	it("DSOR-IDM-01c: the same key and payload replays the first answer, and writes once", async () => {
		const fake = await loadFake();
		const company = await seedCompany();
		const door = await loadDoor();
		const k = key();
		const first = await door.command(as(company, "builder"), { operation: "import_week", key: k, input: theExport });
		const again = await door.command(as(company, "builder"), { operation: "import_week", key: k, input: theExport });
		expect(first).toMatchObject({ outcome: "COMMITTED", replayed: false });
		expect(again).toEqual({ ...first, replayed: true });
		expect(fake.writes(company, "import_week")).toBe(1);
		expect(fake.keysSeen(company, "import_week")).toEqual([await dk(company, "builder", "import_week", k)]);
		expect(await decisions(company, k)).toHaveLength(1);
	});

	it("DSOR-IDM-01d: the same key with another payload is IDEMPOTENCY_CONFLICT, and writes nothing", async () => {
		const fake = await loadFake();
		const company = await seedCompany();
		const door = await loadDoor();
		const k = key();
		await door.command(as(company, "builder"), { operation: "import_week", key: k, input: theExport });
		const changed = { ...theExport, fileName: "another-name.csv" };
		expect(await door.command(as(company, "builder"), { operation: "import_week", key: k, input: changed })).toEqual({
			outcome: "IDEMPOTENCY_CONFLICT",
		});
		expect(fake.writes(company, "import_week")).toBe(1);
	});

	it("DSOR-IDM-01b: a key is claimed per company: another company's same key is its own", async () => {
		const fake = await loadFake();
		const a = await seedCompany();
		const b = await seedCompany();
		const door = await loadDoor();
		const k = key();
		expect(await door.command(as(a, "builder"), { operation: "import_week", key: k, input: theExport })).toMatchObject({
			outcome: "COMMITTED",
			replayed: false,
		});
		expect(await door.command(as(b, "builder"), { operation: "import_week", key: k, input: theExport })).toMatchObject({
			outcome: "COMMITTED",
			replayed: false,
		});
		expect(fake.writes(a, "import_week")).toBe(1);
		expect(fake.writes(b, "import_week")).toBe(1);
	});

	it("DSOR-IDM-01b: a key is claimed per operation: one builder's same key on two operations runs both", async () => {
		const fake = await loadFake();
		const company = await seedCompany();
		const door = await loadDoor();
		const k = key();
		expect(await door.command(as(company, "builder"), { operation: "import_week", key: k, input: theExport })).toMatchObject({
			outcome: "COMMITTED",
			replayed: false,
		});
		expect(await door.command(as(company, "builder"), { operation: "add_paper", key: k, input: paperInput() })).toMatchObject({
			outcome: "COMMITTED",
			replayed: false,
		});
		expect(fake.writes(company, "add_paper")).toBe(1);
	});

	it("DSOR-IDM-01b, DSOR-IDM-03: a key is claimed per caller: two builders' same key runs twice, each with its own downstream key", async () => {
		const fake = await loadFake();
		const company = await seedCompany({ members: [{ principal: "builder:b2", role: "builder" }] });
		const door = await loadDoor();
		await door.command(as(company, "builder"), { operation: "import_week", key: key(), input: theExport });
		const k = key();
		const first = await door.command(as(company, "builder"), { operation: "add_paper", key: k, input: paperInput("cement") });
		const second = await door.command({ company, principal: "builder:b2" }, { operation: "add_paper", key: k, input: paperInput("steel") });
		expect(first).toMatchObject({ outcome: "COMMITTED", replayed: false, value: { paper: "P01" } });
		expect(second).toMatchObject({ outcome: "COMMITTED", replayed: false, value: { paper: "P02" } });
		expect(fake.writes(company, "add_paper")).toBe(2);
		expect(fake.keysSeen(company, "add_paper")).toEqual([
			await downstreamKey(company, PRINCIPALS.builder, "add_paper", k),
			await downstreamKey(company, "builder:b2", "add_paper", k),
		]);
	});

	it("DSOR-IDM-01c: a recorded refusal is replayed too, and trying again once its reason is gone takes a new key", async () => {
		const company = await seedCompany();
		const door = await loadDoor();
		const k = key();
		await setMemberActive(company, PRINCIPALS.builder, false);
		const refused = await door.command(as(company, "builder"), { operation: "import_week", key: k, input: theExport });
		expect(refused).toMatchObject({ outcome: "DENIED", code: "FORBIDDEN" });
		await setMemberActive(company, PRINCIPALS.builder, true);
		expect(await door.command(as(company, "builder"), { operation: "import_week", key: k, input: theExport })).toMatchObject({
			outcome: "DENIED",
			code: "FORBIDDEN",
			decision: (refused as { decision?: string }).decision,
			replayed: true,
		});
		expect(await door.command(as(company, "builder"), { operation: "import_week", key: key(), input: theExport })).toMatchObject({
			outcome: "COMMITTED",
		});
	});

	it("DSOR-IDM-04: a second call with the same key while the first still runs answers EXECUTING at once, and runs nothing", async () => {
		const fake = await loadFake();
		const company = await seedCompany();
		const door = await loadDoor();
		const k = key();
		const request = { operation: "import_week", key: k, input: theExport };
		const held = fake.pause("import_week", "before-write");
		const first = door.command(as(company, "builder"), request);
		await until(() => held.reached(), "the first call held at its write");
		// The first call still holds its claim, so the second doesn't wait for it, and doesn't run.
		expect(await door.command(as(company, "builder"), request)).toMatchObject({ outcome: "EXECUTING" });
		expect(fake.keysSeen(company, "import_week")).toEqual([await dk(company, "builder", "import_week", k)]);
		held.release();
		expect(await first).toMatchObject({ outcome: "COMMITTED", replayed: false });
		expect(await door.command(as(company, "builder"), request)).toMatchObject({ outcome: "COMMITTED", replayed: true });
		expect(fake.writes(company, "import_week")).toBe(1);
		expect(fake.keysSeen(company, "import_week")).toHaveLength(1);
	});
});

describe("errors that reveal nothing", () => {
	it("DSOR-ERR-01b: another company's week is 'not found', exactly as a week that exists nowhere", async () => {
		const fake = await loadFake();
		const { company: a, door } = await importedCompany();
		const b = await seedCompany();
		const theirs = await door.command(as(b, "worker"), { operation: "record_fields", key: key(), input: fieldsInput });
		const nowhere = await door.command(as(b, "worker"), {
			operation: "record_fields",
			key: key(),
			input: { ...fieldsInput, week: "2026-W40" },
		});
		expect(theirs).toMatchObject({ outcome: "DENIED", code: "NOT_FOUND" });
		expect(nowhere).toMatchObject({ outcome: "DENIED", code: "NOT_FOUND" });
		expect(reasonOf(theirs).replaceAll(WEEK, "<week>")).toBe(reasonOf(nowhere).replaceAll("2026-W40", "<week>"));
		expect(await door.query(as(b, "worker"), { operation: "show_week", input: { week: WEEK } })).toMatchObject({
			outcome: "DENIED",
			code: "NOT_FOUND",
		});
		expect(await fake.listFields({ company: a }, WEEK)).toEqual([]);
	});
});

describe("the role contract (spec.md, section 3)", () => {
	it.each([
		["builder", "record_fields"],
		["builder", "send_back_week"],
		["worker", "import_week"],
		["worker", "add_paper"],
		["reviewer", "import_week"],
		["reviewer", "add_paper"],
		["reviewer", "record_fields"],
		["reviewer", "send_back_week"],
		["founder", "import_week"],
		["founder", "add_paper"],
		["founder", "record_fields"],
		["founder", "send_back_week"],
	] as const)("DSOR-AUT-01b: the %s isn't granted %s, so it is denied, and the refusal is recorded", async (role, operation) => {
		const fake = await loadFake();
		const { company, door } = await importedCompany();
		const writesBefore = fake.writes(company, operation);
		const k = key();
		const answer = await door.command(as(company, role), { operation, key: k, input: await inputs[operation]() });
		expect(answer).toMatchObject({ outcome: "DENIED", code: "FORBIDDEN" });
		expect(await decisions(company, k)).toEqual([
			expect.objectContaining({ operation, principal: PRINCIPALS[role], outcome: "DENY", code: "FORBIDDEN" }),
		]);
		expect(fake.writes(company, operation)).toBe(writesBefore);
	});

	it("DSOR-AUT-01b: only the worker may look at the week", async () => {
		const { company, door } = await importedCompany();
		expect(await door.query(as(company, "worker"), { operation: "show_week", input: { week: WEEK } })).toMatchObject({ outcome: "OK" });
		for (const role of ["builder", "reviewer", "founder"] as const) {
			expect(await door.query(as(company, role), { operation: "show_week", input: { week: WEEK } }), role).toMatchObject({
				outcome: "DENIED",
				code: "FORBIDDEN",
			});
		}
	});

	it("DSOR-AUT-01b: an operation the contract doesn't name is denied, whoever asks", async () => {
		const { company, door } = await importedCompany();
		for (const role of ["builder", "worker", "reviewer", "founder"] as const) {
			const k = key();
			expect(await door.command(as(company, role), { operation: "delete_week", key: k, input: { week: WEEK } }), role).toMatchObject({
				outcome: "DENIED",
				code: "FORBIDDEN",
			});
			expect(await decisions(company, k), role).toEqual([expect.objectContaining({ outcome: "DENY", code: "FORBIDDEN" })]);
		}
	});

	it("DSOR-IDN-03a: someone who isn't a member of the company is refused", async () => {
		const fake = await loadFake();
		const company = await seedCompany();
		const door = await loadDoor();
		const stranger = { company, principal: "builder:stranger" };
		expect(await door.command(stranger, { operation: "import_week", key: key(), input: theExport })).toMatchObject({
			outcome: "DENIED",
			code: "FORBIDDEN",
		});
		expect(fake.writes(company, "import_week")).toBe(0);
	});

	it("DSOR-IDN-03a: a member made inactive in the database is refused at their next command", async () => {
		const fake = await loadFake();
		const { company, door } = await importedCompany();
		await setMemberActive(company, PRINCIPALS.builder, false);
		expect(await door.command(as(company, "builder"), { operation: "add_paper", key: key(), input: paperInput() })).toMatchObject({
			outcome: "DENIED",
			code: "FORBIDDEN",
		});
		expect(fake.writes(company, "add_paper")).toBe(0);
	});

	it("DSOR-IDN-04a: the role comes from the company's members in the database, never from the caller's name", async () => {
		const fake = await loadFake();
		const company = await seedCompany({ members: [{ principal: "builder:b2", role: "reviewer" }] });
		const door = await loadDoor();
		expect(await door.command({ company, principal: "builder:b2" }, { operation: "import_week", key: key(), input: theExport })).toMatchObject({
			outcome: "DENIED",
			code: "FORBIDDEN",
		});
		expect(fake.writes(company, "import_week")).toBe(0);
	});

	it("the fake adapter serves only the tests: outside them, a company set to it is refused, and nothing is written", async () => {
		const fake = await loadFake();
		const company = await seedCompany();
		const door = await loadDoor({ ...env, ALLOW_FAKE_ADAPTER: "no" });
		const k = key();
		expect(await door.command(as(company, "builder"), { operation: "import_week", key: k, input: theExport })).toMatchObject({
			outcome: "DENIED",
			code: "FORBIDDEN",
		});
		expect(await decisions(company, k)).toEqual([expect.objectContaining({ outcome: "DENY", code: "FORBIDDEN" })]);
		expect(fake.keysSeen(company, "import_week")).toEqual([]);
	});
});

describe("inputs and controls", () => {
	it.each(["import_week", "add_paper", "record_fields", "send_back_week"] as const)(
		"refuses a %s input that names a company, and records the refusal",
		async (operation) => {
			const fake = await loadFake();
			const { company, door } = await importedCompany();
			const other = await seedCompany();
			const writesBefore = fake.writes(company, operation);
			const k = key();
			const role = operation === "import_week" || operation === "add_paper" ? "builder" : "worker";
			const input = { ...(await inputs[operation]()), company: other };
			expect(await door.command(as(company, role), { operation, key: k, input })).toMatchObject({ outcome: "DENIED", code: "INVALID" });
			expect(await decisions(company, k)).toEqual([expect.objectContaining({ outcome: "DENY", code: "INVALID" })]);
			expect(fake.writes(company, operation)).toBe(writesBefore);
		},
	);

	it("refuses an input that doesn't fit the operation, and records the refusal", async () => {
		const fake = await loadFake();
		const { company, door } = await importedCompany();
		for (const input of [{ week: WEEK }, { ...fieldsInput, fields: [{ ...officeRentCategory, extra: 1 }] }]) {
			const k = key();
			expect(await door.command(as(company, "worker"), { operation: "record_fields", key: k, input }), JSON.stringify(input)).toMatchObject({
				outcome: "DENIED",
				code: "INVALID",
			});
			expect(await decisions(company, k)).toEqual([expect.objectContaining({ outcome: "DENY", code: "INVALID" })]);
		}
		expect(fake.writes(company, "record_fields")).toBe(0);
	});

	it("refuses a paper whose hash or kind the caller states: the door works them out from the bytes", async () => {
		const fake = await loadFake();
		const { company, door } = await importedCompany();
		for (const stated of [{ sha256: "0".repeat(64) }, { mediaType: "image/png" }]) {
			const k = key();
			expect(await door.command(as(company, "builder"), { operation: "add_paper", key: k, input: { ...paperInput(), ...stated } })).toMatchObject({
				outcome: "DENIED",
				code: "INVALID",
			});
		}
		expect(fake.writes(company, "add_paper")).toBe(0);
	});

	it("refuses a week whose lines don't give its control totals, fingerprint or closing balance", async () => {
		const fake = await loadFake();
		const company = await seedCompany();
		const door = await loadDoor();
		const wrong = [
			{ ...theExport, control: { ...CONTROL, moneyOut: "344040.01" } },
			{ ...theExport, control: { ...CONTROL, count: 6 } },
			{ ...theExport, fingerprint: `sha256:${"0".repeat(64)}` },
			{ ...theExport, closing: "1155960.01" },
		];
		for (const input of wrong) {
			expect(await door.command(as(company, "builder"), { operation: "import_week", key: key(), input })).toMatchObject({
				outcome: "DENIED",
				code: "INVALID",
			});
		}
		expect(fake.writes(company, "import_week")).toBe(0);
	});

	it.each([
		["a rule that isn't admitted", { rule: { doc: "knowledge/rules/draft-words", version: "sha256:fd8a3b449aee9efac3fcf34f5a62ed8238d85e7b6950427d49b63e16dd8284da", row: "BW91" }, value: "6099" }],
		["a rule taken down", { rule: { doc: "knowledge/rules/withdrawn-words", version: "sha256:097d0e5eff3a71454a05cf96b44471c876d096060e46083464480707796d2aeb", row: "BW30" } }],
		["another version of an admitted document", { rule: { ...BANK_WORDS, version: `sha256:${"0".repeat(64)}`, row: "BW1" } }],
		["a value its rule's row doesn't give", { value: "6099" }],
		["a quote that isn't in the line's words", { quote: "YARD RENT" }],
		["a value that came from a model", { source: "model" }],
		["a value read from a paper by the reader model", { source: "reading" }],
		["a paper, which no admitted rule here quotes", { source: "paper" }],
	])("refuses a field from %s, and writes nothing", async (_what, change) => {
		const fake = await loadFake();
		const { company, door } = await importedCompany();
		const k = key();
		const input = { week: WEEK, fields: [{ ...officeRentCategory, ...change }] };
		expect(await door.command(as(company, "worker"), { operation: "record_fields", key: k, input })).toMatchObject({
			outcome: "DENIED",
			code: "CONTROL",
		});
		expect(await decisions(company, k)).toEqual([expect.objectContaining({ outcome: "DENY", code: "CONTROL" })]);
		expect(fake.writes(company, "record_fields")).toBe(0);
	});

	it("names in its decision the admitted rule documents and versions it relied on", async () => {
		const { company, door } = await importedCompany();
		const k = key();
		expect(await door.command(as(company, "worker"), { operation: "record_fields", key: k, input: fieldsInput })).toMatchObject({
			outcome: "COMMITTED",
		});
		expect((await decisions(company, k))[0]?.rules).toEqual([BANK_WORDS]);
	});

	it("shows the worker its own week: its lines, papers and fields", async () => {
		const { company, door } = await importedCompany();
		await door.command(as(company, "builder"), { operation: "add_paper", key: key(), input: paperInput() });
		await door.command(as(company, "worker"), { operation: "record_fields", key: key(), input: fieldsInput });
		const seen = await door.query(as(company, "worker"), { operation: "show_week", input: { week: WEEK } });
		expect(seen).toMatchObject({ outcome: "OK" });
		const value = (seen as { value: { lines: unknown[]; papers: unknown[]; fields: unknown[] } }).value;
		expect(value.lines).toEqual(theExport.lines);
		expect(value.papers).toHaveLength(1);
		expect(value.fields).toEqual([officeRentCategory]);
	});
});

describe("sending a week back: our reviewer's approval, checked again when the command runs (spec.md, section 5)", () => {
	// The fingerprint of the imported week with no papers, no fields and no open questions, as
	// request_approval would have kept it.
	const checkedWeek = () =>
		weekFingerprint({ week: WEEK, import: { fingerprint: theExport.fingerprint, control: CONTROL }, lines: IMPORTED_LINES, papers: [], fields: [], questions: [] });

	async function approved(company: string, change: Partial<Parameters<typeof seedApproval>[1]> = {}) {
		const now = Date.now();
		await seedApproval(company, {
			id: "ap-1",
			week: WEEK,
			reviewer: PRINCIPALS.reviewer,
			status: "approved",
			decided_by: PRINCIPALS.reviewer,
			decided_at: now - 60_000,
			fingerprint: await checkedWeek(),
			expires_at: now + DAY,
			...change,
		});
	}

	it("can't send a week back without our reviewer's approval: it answers that it waits for one, and records why", async () => {
		const fake = await loadFake();
		const { company, door } = await importedCompany();
		const k = key();
		const answer = await door.command(as(company, "worker"), { operation: "send_back_week", key: k, input: { week: WEEK } });
		expect(answer).toMatchObject({ outcome: "PENDING_APPROVAL" });
		expect(reasonOf(answer)).toMatch(/reviewer/i);
		expect(await decisions(company, k)).toEqual([expect.objectContaining({ operation: "send_back_week", outcome: "REQUIRE_APPROVAL" })]);
		expect(fake.writes(company, "send_back_week")).toBe(0);
	});

	it("DSOR-APR-03a: with our reviewer's approval of this very week, still in time, it sends the week back once", async () => {
		const fake = await loadFake();
		const { company, door } = await importedCompany();
		await approved(company);
		const k = key();
		const answer = await door.command(as(company, "worker"), { operation: "send_back_week", key: k, input: { week: WEEK } });
		expect(answer).toMatchObject({ outcome: "COMMITTED", value: { week: WEEK, approval: "ap-1", fingerprint: await checkedWeek() } });
		expect(await decisions(company, k)).toEqual([expect.objectContaining({ outcome: "ALLOW", relied_on: expect.objectContaining({ approval: "ap-1" }) })]);
		expect(fake.writes(company, "send_back_week")).toBe(1);
	});

	it.each([
		["decided by the worker (DSOR-SOD-01a)", { decided_by: PRINCIPALS.worker }],
		["decided by the builder it acts for (DSOR-SOD-02)", { decided_by: PRINCIPALS.builder }],
		["decided by someone other than the reviewer it names", { decided_by: PRINCIPALS.founder }],
		["rejected", { status: "rejected" as const }],
		["still waiting", { status: "waiting" as const, decided_by: null, decided_at: null }],
		["past its 24 hours (DSOR-APR-03b)", { expires_at: Date.now() - 1000 }],
	])("doesn't count an approval %s: the week still waits for our reviewer", async (_what, change) => {
		const fake = await loadFake();
		const { company, door } = await importedCompany();
		await approved(company, change);
		const k = key();
		expect(await door.command(as(company, "worker"), { operation: "send_back_week", key: k, input: { week: WEEK } })).toMatchObject({
			outcome: "PENDING_APPROVAL",
		});
		expect(await decisions(company, k)).toEqual([expect.objectContaining({ outcome: "REQUIRE_APPROVAL" })]);
		expect(fake.writes(company, "send_back_week")).toBe(0);
	});

	it("DSOR-APR-03a: doesn't count an approval by a reviewer no longer active in the company", async () => {
		const fake = await loadFake();
		const { company, door } = await importedCompany();
		await approved(company);
		await setMemberActive(company, PRINCIPALS.reviewer, false);
		expect(await door.command(as(company, "worker"), { operation: "send_back_week", key: key(), input: { week: WEEK } })).toMatchObject({
			outcome: "PENDING_APPROVAL",
		});
		expect(fake.writes(company, "send_back_week")).toBe(0);
	});

	it("DSOR-APR-03c: refuses an approval of the week as it was, once the week has changed: APPROVAL_MISMATCH", async () => {
		const fake = await loadFake();
		const { company, door } = await importedCompany();
		await approved(company);
		// After the approval, a field is recorded: the week our reviewer saw is not this week.
		await door.command(as(company, "worker"), { operation: "record_fields", key: key(), input: fieldsInput });
		const k = key();
		expect(await door.command(as(company, "worker"), { operation: "send_back_week", key: k, input: { week: WEEK } })).toMatchObject({
			outcome: "DENIED",
			code: "APPROVAL_MISMATCH",
		});
		expect(await decisions(company, k)).toEqual([expect.objectContaining({ outcome: "DENY", code: "APPROVAL_MISMATCH" })]);
		expect(fake.writes(company, "send_back_week")).toBe(0);
	});
});
