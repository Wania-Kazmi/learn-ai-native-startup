// Tests for the routes that need no database: /hello, /count/<company>,
// and the checks /rows makes before it touches Neon.
// They run inside the Workers runtime on this Mac, with a local Durable Object,
// so they need no Cloudflare account and no key.
// exports holds the Worker's own exports: exports.default is the Worker, and
// exports.CompanyCounter reaches the counter objects, as ctx.exports does inside the Worker.
import { exports } from "cloudflare:workers";
import { evictDurableObject, runInDurableObject } from "cloudflare:test";
import { describe, expect, it } from "vitest";

const BASE = "https://toolkit.test";

function get(path: string, headers?: Record<string, string>): Promise<Response> {
	return exports.default.fetch(new Request(BASE + path, { headers }));
}

// Storage is shared by every test in this file, so each test makes its own company names.
function fresh(prefix: string): string {
	return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
}

async function count(company: string): Promise<number> {
	const response = await get(`/count/${company}`);
	expect(response.status).toBe(200);
	const body = (await response.json()) as { company: string; count: number };
	expect(body.company).toBe(company);
	return body.count;
}

describe("/hello", () => {
	it("answers", async () => {
		const response = await get("/hello");
		expect(response.status).toBe(200);
		expect(await response.text()).toBe("Hello from ledger-desk-toolkit\n");
	});
});

describe("/count/<company>", () => {
	it("keeps each company's counter apart", async () => {
		const a = fresh("shop-a");
		const b = fresh("shop-b");
		expect(await count(a)).toBe(1);
		expect(await count(a)).toBe(2);
		expect(await count(b)).toBe(1);
		expect(await count(a)).toBe(3);
	});

	it("keeps the count in the object named company:<company>", async () => {
		const a = fresh("shop-a");
		await count(a);
		await count(a);
		const stub = exports.CompanyCounter.getByName(`company:${a}`);
		await runInDurableObject(stub, async (_instance, state) => {
			expect(await state.storage.get("count")).toBe(2);
		});
	});

	it("keeps the count in storage, so it survives the object leaving memory", async () => {
		const a = fresh("shop-a");
		expect(await count(a)).toBe(1);
		await evictDurableObject(exports.CompanyCounter.getByName(`company:${a}`));
		expect(await count(a)).toBe(2);
	});

	it("refuses a company name it can't use", async () => {
		for (const bad of ["Shop-A", "shop%20a", "shop:a", "x".repeat(41)]) {
			expect((await get(`/count/${bad}`)).status, bad).toBe(400);
		}
	});
});

describe("/rows, before any database call", () => {
	it("needs the x-company-id test header", async () => {
		expect((await get("/rows")).status).toBe(400);
	});

	it("refuses a bad company in the header", async () => {
		expect((await get("/rows", { "x-company-id": "Shop A" })).status).toBe(400);
	});

	it("refuses a bad company to ask for", async () => {
		expect((await get("/rows?company=Shop%20B", { "x-company-id": "shop-a" })).status).toBe(400);
	});
});

describe("anything else", () => {
	it("is not found", async () => {
		expect((await get("/")).status).toBe(404);
		expect((await get("/count/")).status).toBe(404);
		expect((await get("/count/shop-a/extra")).status).toBe(404);
	});
});
