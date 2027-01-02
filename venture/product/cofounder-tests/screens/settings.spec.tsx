// What the settings file (cloudflare.config.ts) puts online, and what it refuses. My co-founder's tests, from
// the second look of 31 December 2026. They sit with the screens' tests because those run in Node, where the
// settings can be read as cf reads them; the other tests run in the Workers runtime. From 1 January 2027, also
// where each part runs.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { NEAR_THE_DATABASE } from "../../src/where";

// The settings name the Worker's code. These tests need only the settings.
vi.mock("../../src/index.ts", () => ({}));

interface Settings {
	worker: { name: string; workersDev: boolean; placement?: unknown; env: Record<string, { value?: unknown; text?: unknown }>; exports: Record<string, unknown>; triggers: unknown[] };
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

	it("runs the online version next to its database, and leaves this computer's settings as they are", async () => {
		// Written out, so that a change of place in src/where.ts is never made by mistake.
		expect((await settings("staging", ADDRESS)).placement).toEqual({ region: "aws:ap-southeast-1" });
		expect(NEAR_THE_DATABASE).toEqual({ locationHint: "apac-se" });
		expect((await settings(undefined, "")).placement).toBeUndefined();
	});
});

// Nothing on this Mac can show where an object or a Workflow is made, so this reads the code: whoever reaches
// one first makes it, and only that first call's hint counts.
describe("what is made next to the database", () => {
	const src = join(import.meta.dirname, "../../src");
	const files = readdirSync(src, { recursive: true, encoding: "utf8" }).filter((file) => file.endsWith(".ts") && !file.startsWith("generated"));
	// The text between a call's brackets.
	const given = (text: string, from: number) => {
		let depth = 1;
		let to = from;
		while (depth > 0 && to < text.length) {
			if (text[to] === "(") depth += 1;
			if (text[to] === ")") depth -= 1;
			to += 1;
		}
		return text.slice(from, to - 1);
	};
	const calls = (pattern: RegExp) =>
		files.flatMap((file) => {
			const text = readFileSync(join(src, file), "utf8");
			return [...text.matchAll(pattern)].map((found) => ({ file, what: found[1], given: given(text, found.index + found[0].length) }));
		});

	it("every object that asks it, or is asked beside it: each week's, each person's drafts, the coordinator and, from step 23, each company's subscribers", () => {
		// Step 16's two workers ask no database, and run only on this Mac.
		const objects = calls(/\.(\w+)\.getByName\(/g).filter(({ what }) => what !== "PiWorker" && what !== "SdkWorker");
		expect(new Set(objects.map(({ what }) => what))).toEqual(new Set(["WeekWorker", "ReviewDraft", "Coordinator", "Subscribers"]));
		expect(objects.filter(({ given }) => !given.endsWith(", NEAR_THE_DATABASE"))).toEqual([]);
		// No other way to reach an object is used.
		expect(calls(/\b(idFromName|idFromString|newUniqueId|getAgentByName|routeAgentRequest)\(/g)).toEqual([]);
	});

	it("each week's Workflow", () => {
		const made = calls(/\.(WeekCheck)\.create\(/g);
		expect(made.length).toBeGreaterThan(0);
		expect(made.filter(({ given }) => !given.includes("...NEAR_THE_DATABASE"))).toEqual([]);
	});
});
