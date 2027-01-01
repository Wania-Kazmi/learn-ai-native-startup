// The pages and files step 21 and step 22 added (spec.md, sections 13.5, 13.6 and 14): the connect page,
// the receipt page and the week's screen on our reviewer's page. My co-founder's checks of 31 December
// 2026, from the review of steps 0 to 21: the tests in test/tenant/pages.spec.ts read the first two
// pages and their files, by the same rules.
import { describe, expect, it } from "vitest";
import { send } from "../test/helpers/sign-in";

const SOURCES = import.meta.glob<string>("../screens/week/*.tsx", { query: "?raw", import: "default", eager: true });

const POLICY = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' blob:; connect-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'";

describe("the newer pages and files", () => {
	it.each(["/app/connect", "/app/receipt"])("%s holds no data and runs only Ledger Desk's own files", async (path) => {
		const response = await send(path);
		expect(response.status).toBe(200);
		expect(response.headers.get("content-type")).toBe("text/html; charset=utf-8");
		expect(response.headers.get("cache-control")).toBe("no-store");
		expect(response.headers.get("content-security-policy")).toBe(POLICY);
		expect(response.headers.get("referrer-policy")).toBe("same-origin");
		const html = await response.text();
		expect(html).toContain(`<script type="module" src="${path}.js"></script>`);
		expect(html).not.toMatch(/<script(?![^>]*\ssrc=)[^>]*>/i);
		expect(html).not.toMatch(/<style\b|\son[a-z]+\s*=|\sstyle\s*=/i);
		// The same file whatever its address holds: nothing of it is written into the page.
		expect(await (await send(`${path}?client_id=made-up&token=made-up-token`)).text()).toBe(html);
	});

	it.each(["/app/connect.js", "/app/receipt.js"])("%s builds what it shows from words, keeps nothing on the device, and asks only Ledger Desk", async (path) => {
		const script = await (await send(path)).text();
		expect(script.length).toBeGreaterThan(100);
		expect(script).not.toMatch(/innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\s*\(|new Function|createContextualFragment/);
		expect(script).not.toMatch(/localStorage|sessionStorage|indexedDB|document\.cookie/);
		expect(script).not.toMatch(/https?:\/\//);
	});

	it("the week's screen is served by the same rules, and its own code writes no HTML and keeps nothing", async () => {
		for (const [path, type] of [
			["/app/week-screen.js", "text/javascript; charset=utf-8"],
			["/app/week-screen.css", "text/css; charset=utf-8"],
		] as const) {
			const response = await send(path);
			expect(response.status, path).toBe(200);
			expect(response.headers.get("content-type"), path).toBe(type);
			expect(response.headers.get("content-security-policy"), path).toBe(POLICY);
			expect(response.headers.get("x-content-type-options"), path).toBe("nosniff");
			expect((await response.text()).length, path).toBeGreaterThan(100);
			expect((await send(path, { method: "DELETE" })).status, path).toBe(405);
		}
		// React's own code in the built file holds such words, so the screen's own code is read instead.
		expect(Object.keys(SOURCES).length).toBeGreaterThanOrEqual(3);
		for (const [path, source] of Object.entries(SOURCES)) {
			expect(source, path).not.toMatch(/dangerouslySetInnerHTML|innerHTML|document\.write|\beval\s*\(|new Function/);
			expect(source, path).not.toMatch(/localStorage|sessionStorage|indexedDB|document\.cookie/);
		}
	});
});
