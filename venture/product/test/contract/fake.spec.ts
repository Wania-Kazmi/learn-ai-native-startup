// The port's contract on the `fake` adapter, which keeps a company's records in memory. Only the
// tests may choose it (spec.md, section 6). Then the fake's own test controls, which the door and
// worker tests rely on (test/helpers/fake.ts lists them): each must do exactly what it says, or
// those tests prove nothing.
import { afterEach, describe, expect, it } from "vitest";
import { seedCompany } from "../helpers/db";
import { loadFake } from "../helpers/fake";
import { importFingerprint } from "../helpers/fingerprint";
import { until } from "../helpers/wait";
import { CONTROL, IMPORTED_LINES, paperBytes, WEEK, WEEK_FILE } from "../helpers/week";
import { contractSuite } from "./suite";

contractSuite("fake", async () => {
	const { createFakeAdapter } = await import("../../src/dsor/adapters/fake");
	return createFakeAdapter();
});

afterEach(async () => (await loadFake().catch(() => undefined))?.reset());

const importInput = {
	week: WEEK,
	fileName: WEEK_FILE,
	lines: IMPORTED_LINES,
	control: CONTROL,
	opening: "1000000.00",
	closing: "1155960.00",
	fingerprint: await importFingerprint(IMPORTED_LINES),
};
const paper = (seed: string) => ({ week: WEEK, fileName: `${seed}.png`, bytes: paperBytes("png", seed) });
const settled = <T>(promise: Promise<T>) =>
	Promise.race([promise.then(() => "settled", () => "settled"), new Promise((resolve) => setTimeout(() => resolve("waiting"), 100))]);

describe("the fake adapter's test controls (test/helpers/fake.ts)", () => {
	async function imported() {
		const fake = await loadFake();
		const tenant = { company: await seedCompany() };
		await fake.importWeek(tenant, "key-import", importInput);
		return { fake, tenant };
	}

	it("is one store for the whole isolate: an adapter the door makes sees what the controls see", async () => {
		const { createFakeAdapter } = await import("../../src/dsor/adapters/fake");
		const { fake, tenant } = await imported();
		expect(await createFakeAdapter().listBankLines(tenant, WEEK)).toEqual(IMPORTED_LINES);
		expect(fake.writes(tenant.company, "import_week")).toBe(1);
	});

	it("writes() counts the writes applied, and keysSeen() every write call's key, in order", async () => {
		const { fake, tenant } = await imported();
		await fake.addPaper(tenant, "key-a", paper("a"));
		await fake.addPaper(tenant, "key-a", paper("a"));
		await fake.addPaper(tenant, "key-b", paper("b"));
		expect(fake.writes(tenant.company, "add_paper")).toBe(2);
		expect(fake.keysSeen(tenant.company, "add_paper")).toEqual(["key-a", "key-a", "key-b"]);
		// A lookup by key isn't a write call.
		await fake.lookup(tenant, "add_paper", "key-a");
		expect(fake.keysSeen(tenant.company, "add_paper")).toHaveLength(3);
		expect(fake.writes(tenant.company, "record_fields")).toBe(0);
	});

	it("pause(before-write) holds only the next matching call, before it writes, until release()", async () => {
		const { fake, tenant } = await imported();
		const held = fake.pause("add_paper", "before-write");
		const first = fake.addPaper(tenant, "key-a", paper("a"));
		await until(() => held.reached(), "the call held");
		expect(fake.writes(tenant.company, "add_paper")).toBe(0);
		expect(fake.keysSeen(tenant.company, "add_paper")).toEqual(["key-a"]);
		// Disarmed: the next call isn't held.
		await fake.addPaper(tenant, "key-b", paper("b"));
		expect(await settled(first)).toBe("waiting");
		held.release();
		expect(await first).toMatchObject({ paper: expect.any(String) });
		expect(fake.writes(tenant.company, "add_paper")).toBe(2);
	});

	it("pause(after-write) holds the call after it writes", async () => {
		const { fake, tenant } = await imported();
		const held = fake.pause("add_paper", "after-write");
		const call = fake.addPaper(tenant, "key-a", paper("a"));
		await until(() => held.reached(), "the call held");
		expect(fake.writes(tenant.company, "add_paper")).toBe(1);
		expect(await fake.lookup(tenant, "add_paper", "key-a")).toMatchObject({ state: "applied" });
		held.release();
		await call;
	});

	it("failNext(before-write) fails the next call with nothing written; failNext(after-write) fails it after writing", async () => {
		const { fake, tenant } = await imported();
		fake.failNext("add_paper", "before-write");
		await expect(fake.addPaper(tenant, "key-a", paper("a"))).rejects.toThrow();
		expect(fake.writes(tenant.company, "add_paper")).toBe(0);
		expect(await fake.lookup(tenant, "add_paper", "key-a")).toEqual({ state: "absent" });
		fake.failNext("add_paper", "after-write");
		await expect(fake.addPaper(tenant, "key-b", paper("b"))).rejects.toThrow();
		expect(fake.writes(tenant.company, "add_paper")).toBe(1);
		expect(await fake.lookup(tenant, "add_paper", "key-b")).toMatchObject({ state: "applied" });
		// Only the next call: this one works.
		await expect(fake.addPaper(tenant, "key-c", paper("c"))).resolves.toMatchObject({ paper: expect.any(String) });
	});

	it("cantLookUp() makes every lookup of that operation fail until reset()", async () => {
		const { fake, tenant } = await imported();
		fake.cantLookUp("import_week");
		await expect(fake.lookup(tenant, "import_week", "key-import")).rejects.toThrow();
		await expect(fake.lookup(tenant, "import_week", "key-import")).rejects.toThrow();
		await expect(fake.lookup(tenant, "add_paper", "key-x")).resolves.toEqual({ state: "absent" });
		fake.reset();
		const again = await imported();
		await expect(again.fake.lookup(again.tenant, "import_week", "key-import")).resolves.toMatchObject({ state: "applied" });
	});

	it("tamper() changes one stored bank line, and nothing else", async () => {
		const { fake, tenant } = await imported();
		fake.tamper(tenant.company, WEEK, "L03", { amount: "500001.00" });
		const lines = await fake.listBankLines(tenant, WEEK);
		expect(lines.find((line) => line.id === "L03")).toMatchObject({ amount: "500001.00", words: "DEPOSIT FROM CLIENT HOUSE 3" });
		expect(lines.filter((line) => line.id !== "L03")).toEqual(IMPORTED_LINES.filter((line) => line.id !== "L03"));
		// What the door kept of the import doesn't change with it.
		expect(await fake.weekStatus(tenant, WEEK)).toMatchObject({ fingerprint: importInput.fingerprint, control: CONTROL });
	});

	it("reset() forgets every company's records and drops a held call, which never settles", async () => {
		const { fake, tenant } = await imported();
		const held = fake.pause("add_paper", "before-write");
		const call = fake.addPaper(tenant, "key-a", paper("a"));
		await until(() => held.reached(), "the call held");
		fake.reset();
		expect(await settled(call)).toBe("waiting");
		expect(await fake.listBankLines(tenant, WEEK)).toEqual([]);
		expect(fake.writes(tenant.company, "import_week")).toBe(0);
	});
});
