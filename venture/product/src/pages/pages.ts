// Ledger Desk's four pages and their files (spec.md, sections 13.5, 13.6 and 14): the builder's page at
// /app, our reviewer's at /review and, from step 21, the one that asks whether an AI app may connect
// (/app/connect) and the one a receipt link opens (/app/receipt). My co-founder's draft of 28 December
// 2026, for step 20's instruction 5: the chat inside Ledger Desk's own page is the channel (my choice,
// 26 December 2026).
//
// - A page holds no data: it is the same file for everyone. What it shows comes from the API after
//   sign-in, for the person's own company (src/api.ts, src/tenant.ts).
// - Each page runs only Ledger Desk's own files. The policy lets no script or style be written into a
//   page, no other site be asked, no form be sent anywhere, and no other site show a page in a frame.
// - A page's address goes only with Ledger Desk's own requests, never to another site, so the approval
//   link's token stays here; our reviewer's page also takes it out of the address bar at once.
// - Opening a page decides nothing: a decision is a POST to /review, from the link's own reviewer,
//   signed in (src/review.ts).
import { APP_JS } from "./app-js";
import { COMMON_JS } from "./common-js";
import { CONNECT_JS } from "./connect-js";
import { APP_HTML, CONNECT_HTML, RECEIPT_HTML, REVIEW_HTML } from "./html";
import { RECEIPT_JS } from "./receipt-js";
import { REVIEW_JS } from "./review-js";
import SCREENS from "../generated/screens.json";
import { STYLE } from "./style";

const POLICY = [
	"default-src 'none'",
	"script-src 'self'",
	"style-src 'self'",
	"img-src 'self' blob:",
	"connect-src 'self'",
	"form-action 'none'",
	"base-uri 'none'",
	"frame-ancestors 'none'",
].join("; ");

interface File {
	body: string;
	type: string;
}

const HTML = "text/html; charset=utf-8";
const JS = "text/javascript; charset=utf-8";

const FILES: Readonly<Record<string, File>> = {
	"/app": { body: APP_HTML, type: HTML },
	"/app/connect": { body: CONNECT_HTML, type: HTML },
	"/app/connect.js": { body: CONNECT_JS, type: JS },
	"/app/receipt": { body: RECEIPT_HTML, type: HTML },
	"/app/receipt.js": { body: RECEIPT_JS, type: JS },
	"/app/common.js": { body: COMMON_JS, type: JS },
	"/app/app.js": { body: APP_JS, type: JS },
	"/app/review.js": { body: REVIEW_JS, type: JS },
	// From step 22: the week's screen, on our reviewer's page (docs/screens.md).
	"/app/week-screen.js": { body: SCREENS.pageScript, type: JS },
	"/app/week-screen.css": { body: SCREENS.style, type: "text/css; charset=utf-8" },
	"/app/style.css": { body: STYLE, type: "text/css; charset=utf-8" },
};

function served(request: Request, file: File): Response {
	if (request.method !== "GET" && request.method !== "HEAD") return new Response(null, { status: 405, headers: { allow: "GET, HEAD" } });
	return new Response(request.method === "HEAD" ? null : file.body, {
		headers: {
			"content-type": file.type,
			"cache-control": "no-store",
			"content-security-policy": POLICY,
			"x-content-type-options": "nosniff",
			"referrer-policy": "same-origin",
			"x-frame-options": "DENY",
			"cross-origin-opener-policy": "same-origin",
			"cross-origin-resource-policy": "same-origin",
			"permissions-policy": "geolocation=(), microphone=(), payment=()",
		},
	});
}

// /app, /app/ and the pages' own files. Nothing else answers under /app.
export function appRoute(request: Request): Response {
	const { pathname } = new URL(request.url);
	const path = pathname === "/app/" ? "/app" : pathname;
	const file = Object.hasOwn(FILES, path) ? FILES[path] : undefined;
	return file === undefined ? new Response("Not found", { status: 404 }) : served(request, file);
}

// GET /review?token=…: our reviewer's page, the same file whatever the link. It reads the link in the
// browser, so the token is never written into the page.
export function reviewPage(request: Request): Response {
	return served(request, { body: REVIEW_HTML, type: HTML });
}
