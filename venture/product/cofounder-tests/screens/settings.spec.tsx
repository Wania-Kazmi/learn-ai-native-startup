// What the settings file (cloudflare.config.ts) puts online, and what it refuses. My co-founder's tests, from
// the second look of 31 December 2026. They sit with the screens' tests because those run in Node, where the
// settings can be read as cf reads them; the other tests run in the Workers runtime.
import { afterEach, describe, expect, it, vi } from "vitest";

// The settings name the Worker's code. These tests need only the settings.
vi.mock("../../src/index.ts", () => ({}));

interface Settings {
	worker: { name: string; workersDev: boolean; env: Record<string, { value?: unknown; text?: unknown }>; exports: Record<string, unknown>; triggers: unknown[] };
}

const ONLINE = "ledger-desk-staging";
const ADDRESS = "https://ledger-desk.example";

async function settings(mode: string | undefined, address: string): Promise<Settings["worker"]> {
	vi.resetModules();
	vi.stubEnv("LEDGER_DESK_URL", address);
	const read = await vi.importActual<{ default: (context: { mode: string | undefined }) => Settings }>("../../cloudflare.config.ts");
	return read.default({ mode }).worker;
}

const command = [...process.argv];
afterEach(() => {
	vi.unstubAllEnvs();
	process.argv = [...command];
});

describe("the settings file", () => {
	it("gives the online test version its name only with its address and the staging mode together", async () => {
		const online = await settings("staging", ADDRESS);
		expect(online).toMatchObject({ name: ONLINE, workersDev: true });
		expect(JSON.stringify(online.env.MODEL_MODE)).toContain("recorded");
		expect(JSON.stringify(online.env.AUTH_BASE_URL)).toContain(ADDRESS);
	});

	it.each([undefined, "development", "production"])("never gives this computer's settings the online version's name (mode %s), so an upload of them can't take its place", async (mode) => {
		const local = await settings(mode, "");
		expect(local).toMatchObject({ workersDev: false });
		expect(local.name).not.toBe(ONLINE);
	});

	it("shares no Workflow, Queue or bucket between this computer's settings and the online version", async () => {
		const names = (from: Settings["worker"]) => [from.env.EVENTS, from.env.PAPERS, from.exports.WeekCheck, from.triggers[0]].flatMap((part) => [...JSON.stringify(part).matchAll(/"(?:name|deadLetterQueue)":"([^"]+)"/g)].map((match) => match[1]!));
		const online = names(await settings("staging", ADDRESS));
		// Kept: a week waits under these online.
		expect(online).toEqual(["ledger-desk-events-staging", "ledger-desk-papers-staging", "week-check", "ledger-desk-events-staging", "ledger-desk-events-staging-dlq"]);
		const local = names(await settings(undefined, ""));
		expect(local).toHaveLength(online.length);
		expect(local.filter((name) => online.includes(name))).toEqual([]);
	});

	it("refuses to upload this computer's settings at all, under any name", async () => {
		process.argv = ["node", "cf", "deploy"];
		await expect(settings(undefined, "")).rejects.toThrow(/LEDGER_DESK_URL/);
		await expect(settings("staging", ADDRESS)).resolves.toMatchObject({ name: ONLINE });
	});

	it.each([
		["the mode without the address", "staging", ""],
		["the address without the mode", undefined, ADDRESS],
		["an address that isn't https", "staging", "http://ledger-desk.example"],
		["something that isn't an address", "staging", "ledger-desk.example"],
		["more than the address itself", "staging", `${ADDRESS}/app`],
	])("refuses %s", async (_what, mode, address) => {
		await expect(settings(mode, address)).rejects.toThrow(/LEDGER_DESK_URL/);
	});
});
