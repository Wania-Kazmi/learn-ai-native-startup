// The port's contract (spec.md, section 8.3): one suite, written once, run against both adapters,
// `native-neon` (test/contract/native-neon.spec.ts) and `fake` (test/contract/fake.spec.ts). Each
// adapter must give the same answers, so the door, the tools and the tests never care which one a
// company uses. The cross-tenant tests (DSOR-TEN-02b) are part of it.
//
// The port takes the tenant (the company) from the door, which takes it from the verified caller,
// never from a tool's input. Here the tests make the tenant themselves, as the door would.
import { describe, expect, it } from "vitest";
import type { BuilderRecordsPort } from "../../src/dsor/port";
import { seedCompany } from "../helpers/db";
import { importFingerprint, sha256Hex } from "../helpers/fingerprint";
import { bigPaper, CONTROL, IMPORTED_LINES, paperBytes, textFile, WEEK, WEEK_FILE } from "../helpers/week";

const lines = IMPORTED_LINES;
const control = CONTROL;
const importInput = {
	week: WEEK,
	fileName: WEEK_FILE,
	lines,
	control,
	opening: "1000000.00",
	closing: "1155960.00",
	fingerprint: await importFingerprint(lines),
};
const RULE = { doc: "knowledge/rules/bank-words", version: "sha256:made-up-version", row: "BW1" };
const officeRent = (value: string) => ({ line: "L01", field: "category" as const, value, rule: RULE, quote: "OFFICE RENT", source: "bank_words" as const });

// A paper as the door hands it to the port: the week, the file's name and its bytes. The port works
// out the file's hash and kind from the bytes, never from the name or from anything a caller says.
function paperInput(seed: string, kind: "png" | "jpeg" | "pdf" = "png", fileName = `${seed}.png`) {
	return { week: WEEK, fileName, bytes: paperBytes(kind, seed) };
}

const key = () => `key-${crypto.randomUUID()}`;

export function contractSuite(adapterName: "native-neon" | "fake", makePort: () => Promise<BuilderRecordsPort>): void {
	describe(`the port's contract, on ${adapterName} (spec.md, section 8.3)`, () => {
		async function setUp() {
			const port = await makePort();
			const company = await seedCompany({ adapter: adapterName });
			return { port, tenant: { company } };
		}

		describe("the week's bank lines", () => {
			it("keeps every bank line exactly as imported, in bank order", async () => {
				const { port, tenant } = await setUp();
				const summary = await port.importWeek(tenant, key(), importInput);
				expect(summary).toEqual({ week: WEEK, fingerprint: importInput.fingerprint, control });
				expect(await port.listBankLines(tenant, WEEK)).toEqual(lines);
				expect(await port.weekStatus(tenant, WEEK)).toEqual({ imported: true, fingerprint: importInput.fingerprint, control, sentBack: false });
			});

			it("answers an import sent again with the same key with the first answer, and keeps the lines once", async () => {
				const { port, tenant } = await setUp();
				const sameKey = key();
				const first = await port.importWeek(tenant, sameKey, importInput);
				const again = await port.importWeek(tenant, sameKey, importInput);
				expect(again).toEqual(first);
				expect(await port.listBankLines(tenant, WEEK)).toHaveLength(7);
			});

			it.each([
				["an amount", { amount: "1.00" }],
				["the words", { words: "OFFICE RENT NOV" }],
			])("refuses a second import of the same week under another key that changes %s, so a bank fact never changes", async (_what, change) => {
				const { port, tenant } = await setUp();
				await port.importWeek(tenant, key(), importInput);
				const changedLines = lines.map((line) => (line.id === "L01" ? { ...line, ...change } : line));
				const changed = { ...importInput, lines: changedLines, fingerprint: await importFingerprint(changedLines) };
				await expect(port.importWeek(tenant, key(), changed)).rejects.toMatchObject({ code: "CONFLICT" });
				expect(await port.listBankLines(tenant, WEEK)).toEqual(lines);
			});

			it("knows nothing of a week never imported", async () => {
				const { port, tenant } = await setUp();
				expect(await port.listBankLines(tenant, "2026-W40")).toEqual([]);
				expect(await port.weekStatus(tenant, "2026-W40")).toEqual({ imported: false });
			});
		});

		describe("papers", () => {
			it("keeps a paper's bytes and gives them back, with the hash and kind worked out from the bytes", async () => {
				const { port, tenant } = await setUp();
				await port.importWeek(tenant, key(), importInput);
				const input = paperInput("cement");
				const sha256 = await sha256Hex(input.bytes);
				const added = await port.addPaper(tenant, key(), input);
				expect(added).toEqual({ paper: "P01", sha256, mediaType: "image/png" });
				const got = await port.getPaper(tenant, WEEK, "P01");
				expect(got?.paper).toEqual({ paper: "P01", fileName: "cement.png", mediaType: "image/png", sha256, size: input.bytes.length });
				expect(got && [...got.bytes]).toEqual([...input.bytes]);
				expect(await port.listPapers(tenant, WEEK)).toEqual([got?.paper]);
			});

			it("takes a paper's kind from its bytes, not its name", async () => {
				const { port, tenant } = await setUp();
				await port.importWeek(tenant, key(), importInput);
				expect(await port.addPaper(tenant, key(), paperInput("steel", "jpeg", "steel.png"))).toMatchObject({ mediaType: "image/jpeg" });
				expect(await port.addPaper(tenant, key(), paperInput("bill", "pdf", "bill.png"))).toMatchObject({ mediaType: "application/pdf" });
			});

			it("refuses a file that isn't a picture or a PDF, or is over 5 MB, and keeps nothing", async () => {
				const { port, tenant } = await setUp();
				await port.importWeek(tenant, key(), importInput);
				await expect(port.addPaper(tenant, key(), { week: WEEK, fileName: "receipt.png", bytes: textFile("receipt") })).rejects.toMatchObject({ code: "INVALID" });
				await expect(port.addPaper(tenant, key(), { week: WEEK, fileName: "big.png", bytes: bigPaper() })).rejects.toMatchObject({ code: "INVALID" });
				expect(await port.listPapers(tenant, WEEK)).toEqual([]);
			});

			it("answers a paper sent again with the same key with the first answer, never as a duplicate of itself", async () => {
				const { port, tenant } = await setUp();
				await port.importWeek(tenant, key(), importInput);
				const sameKey = key();
				const first = await port.addPaper(tenant, sameKey, paperInput("cement"));
				expect(await port.addPaper(tenant, sameKey, paperInput("cement"))).toEqual(first);
				expect(first).not.toHaveProperty("duplicateOf");
				expect(await port.listPapers(tenant, WEEK)).toHaveLength(1);
			});

			it("flags the same file added twice as a duplicate of the first, and keeps it once", async () => {
				const { port, tenant } = await setUp();
				await port.importWeek(tenant, key(), importInput);
				const input = paperInput("cement");
				const sha256 = await sha256Hex(input.bytes);
				await port.addPaper(tenant, key(), input);
				const twice = await port.addPaper(tenant, key(), { ...input, fileName: "cement-again.png" });
				expect(twice).toEqual({ paper: "P01", sha256, mediaType: "image/png", duplicateOf: "P01" });
				const other = await port.addPaper(tenant, key(), paperInput("steel"));
				expect(other.paper).toBe("P02");
				expect((await port.listPapers(tenant, WEEK)).map((paper) => paper.paper)).toEqual(["P01", "P02"]);
			});

			it("refuses a paper for a week never imported", async () => {
				const { port, tenant } = await setUp();
				await expect(port.addPaper(tenant, key(), paperInput("cement"))).rejects.toMatchObject({ code: "NOT_FOUND" });
			});
		});

		describe("the fields of each line", () => {
			it("keeps each field with its rule's document, version and row, and its quote", async () => {
				const { port, tenant } = await setUp();
				await port.importWeek(tenant, key(), importInput);
				expect(await port.recordFields(tenant, key(), { week: WEEK, fields: [officeRent("6020")] })).toEqual({ recorded: 1 });
				expect(await port.listFields(tenant, WEEK)).toEqual([officeRent("6020")]);
			});

			it("records a set sent again with the same key once", async () => {
				const { port, tenant } = await setUp();
				await port.importWeek(tenant, key(), importInput);
				const sameKey = key();
				const first = await port.recordFields(tenant, sameKey, { week: WEEK, fields: [officeRent("6020")] });
				const again = await port.recordFields(tenant, sameKey, { week: WEEK, fields: [officeRent("6020")] });
				expect(again).toEqual(first);
				expect(await port.listFields(tenant, WEEK)).toHaveLength(1);
			});

			it("lets a later record of a field take the place of the earlier one, never both", async () => {
				const { port, tenant } = await setUp();
				await port.importWeek(tenant, key(), importInput);
				await port.recordFields(tenant, key(), { week: WEEK, fields: [officeRent("6020")] });
				await port.recordFields(tenant, key(), { week: WEEK, fields: [officeRent("6021")] });
				expect(await port.listFields(tenant, WEEK)).toEqual([officeRent("6021")]);
			});

			it("refuses a field for a line the week doesn't have, or for a week never imported", async () => {
				const { port, tenant } = await setUp();
				await expect(port.recordFields(tenant, key(), { week: WEEK, fields: [officeRent("6020")] })).rejects.toMatchObject({ code: "NOT_FOUND" });
				await port.importWeek(tenant, key(), importInput);
				const stray = { ...officeRent("6020"), line: "L99" };
				await expect(port.recordFields(tenant, key(), { week: WEEK, fields: [stray] })).rejects.toMatchObject({ code: "NOT_FOUND" });
				expect(await port.listFields(tenant, WEEK)).toEqual([]);
			});
		});

		describe("sending a week back", () => {
			const sendBack = { week: WEEK, approval: "ap-1", fingerprint: "sha256:made-up-fingerprint-of-the-checked-week" };

			it("marks the week sent back, once, and answers a resend with the same key with the first answer", async () => {
				const { port, tenant } = await setUp();
				await port.importWeek(tenant, key(), importInput);
				const sameKey = key();
				const first = await port.sendBack(tenant, sameKey, sendBack);
				expect(first).toEqual(sendBack);
				expect(await port.sendBack(tenant, sameKey, sendBack)).toEqual(first);
				expect(await port.weekStatus(tenant, WEEK)).toMatchObject({ imported: true, sentBack: true });
			});

			it("refuses to send a week back a second time under another key", async () => {
				const { port, tenant } = await setUp();
				await port.importWeek(tenant, key(), importInput);
				await port.sendBack(tenant, key(), sendBack);
				await expect(port.sendBack(tenant, key(), sendBack)).rejects.toMatchObject({ code: "CONFLICT" });
			});
		});

		describe("looking an action up by its key, for a reconciliation", () => {
			it("finds each of the four writes that was applied, with its answer, and says when a key was never used", async () => {
				const { port, tenant } = await setUp();
				const other = { company: await seedCompany({ adapter: adapterName }) };
				const keys = { import_week: key(), add_paper: key(), record_fields: key(), send_back_week: key() };
				const answers = {
					import_week: await port.importWeek(tenant, keys.import_week, importInput),
					add_paper: await port.addPaper(tenant, keys.add_paper, paperInput("cement")),
					record_fields: await port.recordFields(tenant, keys.record_fields, { week: WEEK, fields: [officeRent("6020")] }),
					send_back_week: await port.sendBack(tenant, keys.send_back_week, { week: WEEK, approval: "ap-1", fingerprint: "sha256:x" }),
				};
				for (const operation of Object.keys(keys) as (keyof typeof keys)[]) {
					expect(await port.lookup(tenant, operation, keys[operation]), operation).toEqual({ state: "applied", value: answers[operation] });
					expect(await port.lookup(tenant, operation, key()), operation).toEqual({ state: "absent" });
					// Another company, with the same key: nothing.
					expect(await port.lookup(other, operation, keys[operation]), operation).toEqual({ state: "absent" });
				}
				// A key is looked up within its operation.
				expect(await port.lookup(tenant, "record_fields", keys.import_week)).toEqual({ state: "absent" });
			});
		});

		describe("DSOR-TEN-02b: one company never reads or writes another's records", () => {
			async function twoCompanies() {
				const port = await makePort();
				const a = { company: await seedCompany({ adapter: adapterName }) };
				const b = { company: await seedCompany({ adapter: adapterName }) };
				const importKey = key();
				await port.importWeek(a, importKey, importInput);
				await port.addPaper(a, key(), paperInput("cement"));
				await port.recordFields(a, key(), { week: WEEK, fields: [officeRent("6020")] });
				return { port, a, b, importKey };
			}

			// B's own week of the same name: one line, L01, so its own totals, closing balance and fingerprint.
			async function bOwnWeek() {
				const own = lines.slice(0, 1);
				return {
					...importInput,
					lines: own,
					control: { count: 1, moneyOut: "45000.00", moneyIn: "0.00", currency: "PKR" },
					closing: "955000.00",
					fingerprint: await importFingerprint(own),
				};
			}

			it("DSOR-TEN-02b: B sees none of A's lines, papers or fields, even by A's week and paper names", async () => {
				const { port, b } = await twoCompanies();
				expect(await port.listBankLines(b, WEEK)).toEqual([]);
				expect(await port.listPapers(b, WEEK)).toEqual([]);
				expect(await port.getPaper(b, WEEK, "P01")).toBeUndefined();
				expect(await port.listFields(b, WEEK)).toEqual([]);
				expect(await port.weekStatus(b, WEEK)).toEqual({ imported: false });
			});

			it("DSOR-TEN-02b: B can't write fields into A's week, nor send it back", async () => {
				const { port, a, b } = await twoCompanies();
				await expect(port.recordFields(b, key(), { week: WEEK, fields: [officeRent("9999")] })).rejects.toMatchObject({ code: "NOT_FOUND" });
				await expect(port.sendBack(b, key(), { week: WEEK, approval: "ap-1", fingerprint: "sha256:x" })).rejects.toMatchObject({ code: "NOT_FOUND" });
				expect(await port.listFields(a, WEEK)).toEqual([officeRent("6020")]);
				expect(await port.weekStatus(a, WEEK)).toMatchObject({ sentBack: false });
			});

			it("DSOR-TEN-02b: B can't find A's actions by A's key", async () => {
				const { port, b, importKey } = await twoCompanies();
				expect(await port.lookup(b, "import_week", importKey)).toEqual({ state: "absent" });
			});

			it("DSOR-TEN-02b: B's own week of the same name is B's alone", async () => {
				const { port, a, b } = await twoCompanies();
				const own = await bOwnWeek();
				expect(await port.importWeek(b, key(), own)).toEqual({ week: WEEK, fingerprint: own.fingerprint, control: own.control });
				expect(await port.listBankLines(b, WEEK)).toHaveLength(1);
				expect(await port.listBankLines(a, WEEK)).toHaveLength(7);
				expect(await port.weekStatus(a, WEEK)).toMatchObject({ fingerprint: importInput.fingerprint });
			});

			it("DSOR-TEN-02b: B adding the same file as A gets its own first paper, not a duplicate of A's", async () => {
				const { port, a, b } = await twoCompanies();
				await port.importWeek(b, key(), await bOwnWeek());
				const added = await port.addPaper(b, key(), paperInput("cement"));
				expect(added).toEqual({ paper: "P01", sha256: await sha256Hex(paperBytes("png", "cement")), mediaType: "image/png" });
				expect(await port.listPapers(a, WEEK)).toHaveLength(1);
				expect(await port.listPapers(b, WEEK)).toHaveLength(1);
			});
		});
	});
}
