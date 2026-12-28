// Ledger Desk's two pages (spec.md, sections 13.5 and 13.6): the builder's page at /app, where they sign
// in, open a week, see its questions, type and attach a receipt photo; and our reviewer's page at
// /review, behind the approval link, where they sign in, then approve or reject. My co-founder's draft
// of 28 December 2026, for step 20's instruction 5 (the chat as the channel, my choice of 26 December).
//
// - A page holds no data: it is the same file for everyone, signed in or not. Everything it shows
//   comes from the API after sign-in, for the person's own company, so the walls behind it are the
//   API's tests (walls.spec.ts and chat.spec.ts). These tests read the files and their headers.
// - Each page runs only its own scripts and style, from Ledger Desk's own address: no script written
//   into the page, nothing from another site, and no other site may show it in a frame.
// - The approval link's token is never written into a page, and opening the page decides nothing.
import { describe, expect, it } from "vitest";
import { approvals as approvalRows, PRINCIPALS, seedCompany } from "../helpers/db";
import { memberSignedIn, send } from "../helpers/sign-in";
import { LONG, tokenOf } from "../helpers/worker";
import { weekWaitingForReview } from "./records";

const FILES = ["/app/common.js", "/app/app.js", "/app/review.js", "/app/style.css"];

// The policy's parts, by name: "script-src 'self'" gives ["script-src", "'self'"].
function policyOf(response: Response): Map<string, string[]> {
	const policy = response.headers.get("content-security-policy") ?? "";
	return new Map(
		policy
			.split(";")
			.map((part) => part.trim().split(/\s+/))
			.filter((words) => words[0] !== "")
			.map(([name = "", ...values]) => [name, values]),
	);
}

function expectAPageOfOurOwn(response: Response) {
	expect(response.status).toBe(200);
	expect(response.headers.get("content-type")).toBe("text/html; charset=utf-8");
	expect(response.headers.get("cache-control")).toBe("no-store");
	expect(response.headers.get("x-content-type-options")).toBe("nosniff");
	// The page's own address goes to Ledger Desk's own requests only, never to another site.
	expect(response.headers.get("referrer-policy")).toBe("same-origin");
	const policy = policyOf(response);
	expect(policy.get("default-src")).toEqual(["'none'"]);
	expect(policy.get("script-src")).toEqual(["'self'"]);
	expect(policy.get("style-src")).toEqual(["'self'"]);
	expect(policy.get("connect-src")).toEqual(["'self'"]);
	expect(policy.get("img-src")).toEqual(["'self'", "blob:"]);
	expect(policy.get("frame-ancestors")).toEqual(["'none'"]);
	expect(policy.get("base-uri")).toEqual(["'none'"]);
	expect(policy.get("form-action")).toEqual(["'none'"]);
}

// No script or style written into the page itself, and no handler in an attribute.
function expectNothingWrittenIn(html: string) {
	expect(html).not.toMatch(/<script(?![^>]*\ssrc=)[^>]*>/i);
	expect(html).not.toMatch(/<style\b/i);
	expect(html).not.toMatch(/\son[a-z]+\s*=/i);
	expect(html).not.toMatch(/\sstyle\s*=/i);
}

describe("Ledger Desk's two pages (spec.md, sections 13.5 and 13.6)", () => {
	it(
		"1. /app answers the builder's page: the same file for everyone, with no data in it",
		async () => {
			const a = await seedCompany();
			const builder = await memberSignedIn(a, PRINCIPALS.builder, "builder");
			const nobody = await send("/app");
			const html = await nobody.text();
			expectAPageOfOurOwn(nobody);
			expectNothingWrittenIn(html);
			expect(html).toContain('<script type="module" src="/app/app.js"></script>');
			expect(html).toContain('<link rel="stylesheet" href="/app/style.css">');

			// Signed in, it is the very same file: nothing of the company or the person is in it.
			const signedIn = await send("/app", { cookie: builder.cookie, ip: builder.ip });
			expectAPageOfOurOwn(signedIn);
			const same = await signedIn.text();
			expect(same).toBe(html);
			expect(same).not.toContain(a);
			expect(same).not.toContain(builder.email);
			expect((await send("/app/", { cookie: builder.cookie })).status).toBe(200);
		},
		LONG,
	);

	it("2. each page's files come from Ledger Desk's own address, and nothing else answers there", async () => {
		for (const path of FILES) {
			const response = await send(path);
			expect(response.status, path).toBe(200);
			expect(response.headers.get("content-type"), path).toBe(path.endsWith(".css") ? "text/css; charset=utf-8" : "text/javascript; charset=utf-8");
			expect(response.headers.get("x-content-type-options"), path).toBe("nosniff");
			expect((await response.text()).length, path).toBeGreaterThan(100);
		}
		expect((await send("/app/admin")).status).toBe(404);
		expect((await send("/app/../api/v1/me")).status).not.toBe(200);
		expect((await send("/app", { body: { company: "another-company" } })).status).toBe(405);
		expect((await send("/app/app.js", { method: "DELETE" })).status).toBe(405);
	});

	it(
		"3. /review answers our reviewer's page: opening it decides nothing, and the link is never written into it",
		async () => {
			const a = await seedCompany();
			const { approval } = await weekWaitingForReview(a);
			const token = tokenOf(approval.link);
			const reviewer = await memberSignedIn(a, PRINCIPALS.reviewer, "reviewer");

			const withLink = await send(`/review?token=${encodeURIComponent(token)}`);
			const html = await withLink.text();
			expectAPageOfOurOwn(withLink);
			expectNothingWrittenIn(html);
			expect(html).toContain('<script type="module" src="/app/review.js"></script>');
			expect(html).not.toContain(token);
			expect(html).not.toContain(a);
			// The same file without the link, or for our reviewer signed in.
			expect(await (await send("/review")).text()).toBe(html);
			expect(await (await send(`/review?token=${encodeURIComponent(token)}`, { cookie: reviewer.cookie, ip: reviewer.ip })).text()).toBe(html);

			// Opened three times, by anyone, and the approval still waits for a decision.
			expect((await approvalRows(a)).map((row) => row.status)).toEqual(["waiting"]);
			// Anything but opening it or sending a decision is refused.
			expect((await send("/review", { method: "PUT", body: { token, decision: "approve" } })).status).toBe(405);
			expect((await approvalRows(a)).map((row) => row.status)).toEqual(["waiting"]);
		},
		LONG,
	);

	it("4. the pages' scripts build what they show from words, never from HTML, keep nothing on the device, and ask only Ledger Desk", async () => {
		for (const path of FILES.filter((file) => file.endsWith(".js"))) {
			const script = await (await send(path)).text();
			// What the API gives back, such as a question's words, is put on the page only as text.
			expect(script, path).not.toMatch(/innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\s*\(|new Function|createContextualFragment/);
			// Nothing is kept on the device: the session is a cookie scripts can't read.
			expect(script, path).not.toMatch(/localStorage|sessionStorage|indexedDB|document\.cookie/);
			// No other site is ever asked: every address is Ledger Desk's own.
			expect(script, path).not.toMatch(/https?:\/\//);
		}
		// The builder's page sends the chat to the API, and our reviewer's page sends the decision to /review.
		expect(await (await send("/app/app.js")).text()).toContain("/chat");
		expect(await (await send("/app/review.js")).text()).toContain('"/review"');
	});
});
