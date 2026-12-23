// Each tool is defined once, in src/tools/ (spec.md, section 4; failure cases 13 and 14): its name,
// its description for the model, its input schema (Zod), whether it only reads or changes
// something, the role it needs, and whether the model is offered it. No tool takes a company, no
// tool that changes something takes a field's value, and no tool reaches the builder's records but
// through the door.
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { base64Of, paperBytes, WEEK_FILE, weekCsv } from "./helpers/week";

const load = () => import("../src/tools");

// The source of every file in src/tools/, and of every file of the product, read as text.
const toolSources = import.meta.glob<string>("../src/tools/**/*.ts", { query: "?raw", import: "default", eager: true });
const allSources = import.meta.glob<string>("../src/**/*.ts", { query: "?raw", import: "default", eager: true });

const EXPECTED = {
	import_week: { role: "builder", offeredToModel: false, readOnly: false, input: ["csv", "fileName"] },
	add_paper: { role: "builder", offeredToModel: false, readOnly: false, input: ["fileBase64", "fileName"] },
	show_week: { role: "worker", offeredToModel: true, readOnly: true, input: [] },
	read_papers: { role: "worker", offeredToModel: true, readOnly: false, input: [] },
	check_week: { role: "worker", offeredToModel: true, readOnly: false, input: [] },
	request_approval: { role: "worker", offeredToModel: true, readOnly: false, input: [] },
	send_back_week: { role: "worker", offeredToModel: true, readOnly: false, input: [] },
} as const;

// A good input for each tool: the builder's files come as text, so every input is plain JSON.
const VALID: Record<keyof typeof EXPECTED, Record<string, string>> = {
	import_week: { csv: weekCsv, fileName: WEEK_FILE },
	add_paper: { fileBase64: base64Of(paperBytes("png", "cement")), fileName: "cement.png" },
	show_week: {},
	read_papers: {},
	check_week: {},
	request_approval: {},
	send_back_week: {},
};

function properties(schema: z.ZodType): string[] {
	const json = z.toJSONSchema(schema) as { properties?: Record<string, unknown> };
	return Object.keys(json.properties ?? {});
}

// Every module a file imports, as written in the file.
function specifiers(source: string): string[] {
	const found = [
		...source.matchAll(/\bfrom\s+["']([^"']+)["']/g),
		...source.matchAll(/\bimport\s*\(\s*["']([^"']+)["']\s*\)/g),
		...source.matchAll(/^\s*import\s+["']([^"']+)["']/gm),
	];
	return found.map((match) => match[1] ?? "");
}

describe("the tools (spec.md, section 4)", () => {
	it("are the seven of the spec, each defined once", async () => {
		const { TOOLS } = await load();
		const names = TOOLS.map((tool) => tool.name);
		expect([...names].sort()).toEqual(Object.keys(EXPECTED).sort());
		expect(new Set(names).size).toBe(names.length);
	});

	it("each say what they are for, what they need, and whether they only read", async () => {
		const { TOOLS } = await load();
		for (const tool of TOOLS) {
			const expected = EXPECTED[tool.name as keyof typeof EXPECTED];
			expect(tool.description.length, tool.name).toBeGreaterThan(30);
			expect(tool.role, tool.name).toBe(expected.role);
			expect(tool.offeredToModel, tool.name).toBe(expected.offeredToModel);
			expect(tool.annotations.readOnlyHint, tool.name).toBe(expected.readOnly);
			expect(tool.annotations.destructiveHint, tool.name).toBe(false);
			expect(tool.input, tool.name).toBeInstanceOf(z.ZodType);
		}
	});

	it("each take exactly the inputs of the spec, all plain JSON", async () => {
		const { TOOLS } = await load();
		for (const tool of TOOLS) {
			const expected = EXPECTED[tool.name as keyof typeof EXPECTED];
			expect(() => z.toJSONSchema(tool.input), tool.name).not.toThrow();
			expect(properties(tool.input).sort(), tool.name).toEqual([...expected.input].sort());
			expect(tool.input.safeParse(VALID[tool.name as keyof typeof EXPECTED]).success, tool.name).toBe(true);
		}
	});

	it("never take a company", async () => {
		const { TOOLS } = await load();
		for (const tool of TOOLS) {
			expect(properties(tool.input).map((name) => name.toLowerCase()), tool.name).not.toEqual(
				expect.arrayContaining([expect.stringMatching(/company|tenant|org/)]),
			);
		}
	});

	it("refuse an input they don't know, such as a company, even beside a good input", async () => {
		const { TOOLS } = await load();
		for (const tool of TOOLS) {
			const valid = VALID[tool.name as keyof typeof EXPECTED];
			expect(tool.input.safeParse({ ...valid, company: "other-builder" }).success, tool.name).toBe(false);
		}
	});

	it("give the model no way to pass a value: the tools that change something and that it is offered take no input", async () => {
		const { TOOLS } = await load();
		for (const name of ["read_papers", "check_week", "request_approval", "send_back_week"]) {
			const tool = TOOLS.find((candidate) => candidate.name === name);
			expect(tool && properties(tool.input), name).toEqual([]);
		}
	});

	it("never import a database driver, a database module or an adapter: they reach the builder's records only through the door", () => {
		expect(Object.keys(toolSources).length).toBeGreaterThan(0);
		for (const [file, source] of Object.entries(toolSources)) {
			for (const specifier of specifiers(source)) {
				expect(["@neondatabase/serverless", "pg", "postgres"], `${file}: ${specifier}`).not.toContain(specifier);
				expect(specifier.split("/"), `${file}: ${specifier}`).not.toEqual(expect.arrayContaining([expect.stringMatching(/^(db|database)(\.ts)?$/)]));
				expect(specifier, file).not.toMatch(/dsor\/adapters/);
			}
			expect(source, file).not.toMatch(/\bneon\(|new Client\(|new Pool\(/);
		}
	});
});

describe("the builder's records and the door's evidence live behind src/dsor/ (spec.md, section 6)", () => {
	it("no code outside src/dsor/ names a table of the builder's records or of the door's evidence", () => {
		// First, that the check can see what it guards: the door's own code names both kinds of table.
		const inside = Object.entries(allSources).filter(([file]) => file.startsWith("../src/dsor/"));
		expect(inside.some(([, source]) => /\bbuilder_\w+/.test(source)), "the door names the builder's tables").toBe(true);
		expect(inside.some(([, source]) => /\bdoor_\w+/.test(source)), "the door names its evidence tables").toBe(true);
		const outside = Object.entries(allSources).filter(([file]) => !file.startsWith("../src/dsor/"));
		expect(outside.length).toBeGreaterThan(0);
		for (const [file, source] of outside) {
			expect(source, file).not.toMatch(/\bbuilder_\w+/);
			expect(source, file).not.toMatch(/\bdoor_\w+/);
		}
	});
});
