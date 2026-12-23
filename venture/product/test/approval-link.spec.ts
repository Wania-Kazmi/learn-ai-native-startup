// The signed approval link (spec.md, section 5; failure cases 5 and 7). It names the company, the
// week, the approval and the reviewer, and when it expires, signed with HMAC-SHA256 and the
// Worker's secret. Who approved comes from the link, never from the request.
import { describe, expect, it } from "vitest";

const load = () => import("../src/approval-link");
const SECRET = "made-up-approval-secret-for-the-tests-only";
const NOW = Date.UTC(2026, 11, 21, 9, 0, 0);
const DAY = 24 * 60 * 60 * 1000;
const claims = {
	purpose: "review_week" as const,
	company: "demo-builder",
	week: "2026-W51",
	approval: "ap-1",
	reviewer: "reviewer:r1",
	expires: NOW + DAY,
};

describe("the approval link (spec.md, section 5)", () => {
	it("verifies a link it signed, and gives back what it names", async () => {
		const { signLink, verifyLink } = await load();
		const token = await signLink(SECRET, claims);
		expect(await verifyLink(SECRET, token, NOW)).toEqual({ ok: true, claims });
	});

	it("is the claims as base64url JSON, a dot, and their HMAC-SHA256 under the secret, in base64url without padding", async () => {
		const { signLink } = await load();
		const token = await signLink(SECRET, claims);
		const [body = "", signature = "", ...rest] = token.split(".");
		expect(rest).toEqual([]);
		expect(token).toMatch(/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);
		expect(JSON.parse(atob(body.replaceAll("-", "+").replaceAll("_", "/")))).toEqual(claims);
		const hmacKey = await crypto.subtle.importKey("raw", new TextEncoder().encode(SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
		const mac = new Uint8Array(await crypto.subtle.sign("HMAC", hmacKey, new TextEncoder().encode(body)));
		const expected = btoa(String.fromCharCode(...mac)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
		expect(signature).toBe(expected);
	});

	it("refuses a link signed with another secret", async () => {
		const { signLink, verifyLink } = await load();
		const token = await signLink("another-secret", claims);
		expect(await verifyLink(SECRET, token, NOW)).toEqual({ ok: false, reason: "invalid" });
	});

	it("refuses a link whose company, week, approval, reviewer or expiry was changed", async () => {
		const { signLink, verifyLink } = await load();
		const token = await signLink(SECRET, claims);
		const [body, signature] = token.split(".");
		for (const change of [
			{ company: "other-builder" },
			{ week: "2026-W52" },
			{ approval: "ap-2" },
			{ reviewer: "builder:b1" },
			{ expires: NOW + 30 * DAY },
		]) {
			const decoded = JSON.parse(atob((body ?? "").replaceAll("-", "+").replaceAll("_", "/"))) as Record<string, unknown>;
			const altered = btoa(JSON.stringify({ ...decoded, ...change })).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
			expect(await verifyLink(SECRET, `${altered}.${signature}`, NOW), JSON.stringify(change)).toEqual({ ok: false, reason: "invalid" });
		}
	});

	it("refuses a link after it expires, and says so", async () => {
		const { signLink, verifyLink } = await load();
		const token = await signLink(SECRET, claims);
		expect(await verifyLink(SECRET, token, NOW + DAY - 1)).toMatchObject({ ok: true });
		expect(await verifyLink(SECRET, token, NOW + DAY)).toEqual({ ok: false, reason: "expired" });
	});

	it("refuses anything that isn't a link it made", async () => {
		const { verifyLink } = await load();
		for (const token of ["", "abc", "a.b.c", "x.y", ".", `${btoa("{}")}.`]) {
			expect(await verifyLink(SECRET, token, NOW), token).toEqual({ ok: false, reason: "invalid" });
		}
	});

	it("refuses a link made for another purpose", async () => {
		const { signLink, verifyLink } = await load();
		const token = await signLink(SECRET, { ...claims, purpose: "something_else" as "review_week" });
		expect(await verifyLink(SECRET, token, NOW)).toEqual({ ok: false, reason: "invalid" });
	});
});
