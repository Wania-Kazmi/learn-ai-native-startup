// Opens one of Ledger Desk's four pages in a simulated browser, for my co-founder's tests of the pages'
// own scripts (31 December 2026, from the review of steps 0 to 21). Until then no test ran them: that is
// how our reviewer's page could show a saved approval as an error.
//
// The scripts are plain JavaScript kept as text (src/pages/). A browser loads them as modules from
// /app/. Here each one runs as a function, given the modules it imports, against jsdom's document and a
// made-up Ledger Desk: a list of the answers it gives to each request. No network, no key, no Worker.
import { vi } from "vitest";
import { APP_JS } from "../../src/pages/app-js";
import { COMMON_JS } from "../../src/pages/common-js";
import { CONNECT_JS } from "../../src/pages/connect-js";
import { RECEIPT_JS } from "../../src/pages/receipt-js";
import { REVIEW_JS } from "../../src/pages/review-js";

type Module = Record<string, unknown>;

// Runs a page's script with the modules it imports, and gives back what it exports.
function run(script: string, given: Record<string, Module> = {}): Module {
	const names = [...script.matchAll(/^export (?:async )?function (\w+)/gm)].map(([, name]) => name);
	const body = script
		.replace(/^import \{([^}]*)\} from "([^"]+)";$/gm, (_all, imported: string, from: string) => `const {${imported}} = given[${JSON.stringify(from)}];`)
		.replace(/^export /gm, "");
	return new Function("given", `"use strict";\n${body}\nreturn { ${names.join(", ")} };`)(given) as Module;
}

const SCRIPTS = { app: APP_JS, review: REVIEW_JS, connect: CONNECT_JS, receipt: RECEIPT_JS };

export type Sent = { method: string; path: string; body: unknown };
// What Ledger Desk answers to a request: a response, or null when its answer never arrives.
export type Answers = Record<string, ((sent: Sent, times: number) => Response | null | Promise<Response | null>) | undefined>;

export const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
export const words = (text: string, status = 200) => new Response(text, { status, headers: { "content-type": "text/plain; charset=utf-8" } });

// A request the test gave no answer to. The page takes it for a lost connection and says so politely, so
// the test would never notice: each test ends by looking here.
const unanswered: string[] = [];
export const takeUnanswered = () => unanswered.splice(0);

export function openPage(page: keyof typeof SCRIPTS, at: string, answers: Answers) {
	const sent: Sent[] = [];
	const shownWeeks: unknown[] = [];
	const shownIn: HTMLElement[] = [];
	history.replaceState(null, "", at);
	document.body.innerHTML = '<div id="who"></div><main id="main" tabindex="-1"></main>';
	vi.stubGlobal("scrollTo", () => undefined);
	// "I prefer less motion", so an answered question leaves the list at once.
	vi.stubGlobal("matchMedia", () => ({ matches: true }));
	Element.prototype.scrollIntoView = () => undefined;
	URL.createObjectURL = () => "blob:made-up";
	URL.revokeObjectURL = () => undefined;
	vi.stubGlobal("fetch", async (path: string, options: RequestInit = {}) => {
		const request: Sent = { method: options.method ?? "GET", path, body: typeof options.body === "string" ? JSON.parse(options.body) : undefined };
		sent.push(request);
		const key = `${request.method} ${path}`;
		const answer = answers[key];
		if (answer === undefined) {
			unanswered.push(key);
			throw new TypeError(`The test gives no answer to ${key}`);
		}
		const given = await answer(request, sent.filter((one) => `${one.method} ${one.path}` === key).length);
		if (given === null) throw new TypeError("Failed to fetch");
		return given;
	});
	const common = run(COMMON_JS);
	const week: Module = {
		showWeek: (place: HTMLElement, data: unknown) => {
			shownWeeks.push(data);
			shownIn.push(place);
			place.replaceChildren(document.createTextNode("The week's screen"));
		},
	};
	run(SCRIPTS[page], { "/app/common.js": common, "/app/week-screen.js": week });
	const main = document.getElementById("main") as HTMLElement;
	return { main, sent, shownWeeks, shownIn, asked: (key: string) => sent.filter((one) => `${one.method} ${one.path}` === key) };
}
