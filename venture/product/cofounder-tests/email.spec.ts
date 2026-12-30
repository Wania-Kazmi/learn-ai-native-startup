// My co-founder's tests for the email service (spec.md, section 13.2), from my choice of Resend on 30
// December 2026. Nothing leaves this machine: every request to Resend is caught here and answered with
// a made-up answer. The key is made up, and so is every address: a name under .invalid can't exist, but
// the code treats it as a real one, because its list of made-up addresses is .test and .example.
import { env } from "cloudflare:workers";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type Email, emailMode, sendEmail } from "../src/email";
import ledgerDesk from "../src/index";
import { madeUpIp, madeUpUser, ORIGIN } from "../test/helpers/sign-in";

const LONG = 30_000;
const KEY = "made-up-resend-key";
const FROM = "Ledger Desk <codes@ledger-desk.invalid>";
const RESEND = { EMAIL_MODE: "resend", RESEND_API_KEY: KEY, EMAIL_FROM: FROM };
const TO = "someone@house-builder.invalid";
const CODE: Email = { kind: "code", to: TO, code: "482913" };
const LINK = "https://ledger-desk.invalid/app?invitation=inv-1";
const INVITATION: Email = { kind: "invitation", to: TO, invitation: "inv-1", company: "org-secret-id", role: "viewer", link: LINK };

interface Sent {
	url: string;
	headers: Headers;
	redirect: string | undefined;
	body: { from: string; to: string[]; subject: string; text: string };
}

let sent: Sent[] = [];
let logged: string[] = [];
let answer: () => Promise<Response> = async () => Response.json({ id: "made-up" });

beforeEach(() => {
	sent = [];
	logged = [];
	answer = async () => Response.json({ id: "made-up" });
	const real = globalThis.fetch;
	vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
		const url = input instanceof Request ? input.url : String(input);
		if (new URL(url).host !== "api.resend.com") return real(input, init);
		sent.push({ url, headers: new Headers(init?.headers), redirect: init?.redirect, body: JSON.parse(String(init?.body)) as Sent["body"] });
		return answer();
	});
	for (const level of ["log", "info", "warn", "error"] as const) {
		vi.spyOn(console, level).mockImplementation((...words: unknown[]) => void logged.push(words.map(String).join(" ")));
	}
});

afterEach(() => {
	vi.restoreAllMocks();
});

describe("sending through Resend", () => {
	it("sends a sign-in code once, to that person only, from Ledger Desk's address", async () => {
		await sendEmail(RESEND, CODE);
		expect(sent).toHaveLength(1);
		const [email] = sent;
		expect(email?.url).toBe("https://api.resend.com/emails");
		expect(email?.headers.get("authorization")).toBe(`Bearer ${KEY}`);
		// Resend refuses a request that names no app, and a Worker's fetch names none by itself.
		expect(email?.headers.get("user-agent")).toBeTruthy();
		// The key never follows a redirect to another address.
		expect(email?.redirect).toBe("manual");
		expect(email?.body.from).toBe(FROM);
		expect(email?.body.to).toEqual([TO]);
		expect(email?.body.text).toContain("482913");
		expect(email?.body.text).toContain("5 minutes");
	});

	it("keeps the code out of the subject, which a locked phone may show", async () => {
		await sendEmail(RESEND, CODE);
		expect(sent[0]?.body.subject).not.toMatch(/\d/);
	});

	it("sends an invitation with its link, and without the company's ID", async () => {
		await sendEmail(RESEND, INVITATION);
		expect(sent[0]?.body.text).toContain(LINK);
		expect(sent[0]?.body.text).toContain("48 hours");
		expect(JSON.stringify(sent[0]?.body)).not.toContain("org-secret-id");
	});

	it("sends nothing to a made-up address", async () => {
		for (const to of ["builder@demo-builder.test", "a@b.example", "a@example.com"]) await sendEmail(RESEND, { ...CODE, to });
		expect(sent).toHaveLength(0);
	});

	it("sends nothing without a key or a sender, and says which is missing", async () => {
		await sendEmail({ EMAIL_MODE: "resend", EMAIL_FROM: FROM }, CODE);
		await sendEmail({ EMAIL_MODE: "resend", RESEND_API_KEY: KEY }, CODE);
		expect(sent).toHaveLength(0);
		expect(logged[0]).toContain("RESEND_API_KEY");
		expect(logged[1]).toContain("EMAIL_FROM");
	});

	it("sends nothing in any other mode, a misspelt one included", async () => {
		expect(emailMode({ EMAIL_MODE: "Resend" })).toBe("off");
		for (const EMAIL_MODE of ["off", "log", "Resend", ""]) await sendEmail({ ...RESEND, EMAIL_MODE }, CODE);
		expect(sent).toHaveLength(0);
	});
});

describe("when Resend doesn't take the email", () => {
	const refusals: [string, () => Promise<Response>][] = [
		// Resend's own words for a refusal can hold an address: here, the account owner's.
		["a refusal", async () => Response.json({ name: "validation_error", message: `You can only send testing emails to your own email address (${TO}).` }, { status: 403 })],
		["a redirect", async () => new Response(null, { status: 302, headers: { location: "https://elsewhere.invalid/" } })],
		["a failure on the way", async () => Promise.reject(new Error(`could not reach ${TO} with ${KEY}`))],
	];

	it.each(refusals)("%s: tried once, and the log holds no address, code or key", async (_name, made) => {
		answer = made;
		await expect(sendEmail(RESEND, CODE)).resolves.toBeUndefined();
		expect(sent).toHaveLength(1);
		expect(logged).toHaveLength(1);
		for (const secret of [TO, "482913", KEY]) expect(logged.join("\n")).not.toContain(secret);
	});

	it("the log says the status, and nothing else Resend wrote", async () => {
		answer = async () => Response.json({ name: TO, message: TO }, { status: 429 });
		await sendEmail(RESEND, CODE);
		expect(logged[0]).toContain("429");
		expect(logged[0]).not.toContain(TO);
	});
});

describe("asking for a code on the page", () => {
	const ask = (email: string) =>
		ledgerDesk.fetch(
			new Request<unknown, IncomingRequestCfProperties>(`${ORIGIN}/api/auth/email-otp/send-verification-otp`, {
				method: "POST",
				headers: { "content-type": "application/json", origin: ORIGIN, "cf-connecting-ip": madeUpIp() },
				body: JSON.stringify({ email, type: "sign-in" }),
			}),
			{ ...env, ...RESEND } as typeof env,
		);

	it(
		"answers the same for a person and a stranger, even when Resend refuses, and emails only the person",
		async () => {
			const person = `${crypto.randomUUID()}@house-builder.invalid`;
			await madeUpUser(person);
			answer = async () => Response.json({ name: "validation_error" }, { status: 403 });
			const known = await ask(person);
			const unknown = await ask(`${crypto.randomUUID()}@house-builder.invalid`);
			expect(known.status).toBe(200);
			expect(unknown.status).toBe(known.status);
			expect(await unknown.text()).toBe(await known.text());
			expect(sent.map((email) => email.body.to)).toEqual([[person]]);
			expect(logged.join("\n")).not.toContain(person);
		},
		LONG,
	);
});
