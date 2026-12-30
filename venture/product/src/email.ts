// Ledger Desk's email (spec.md, section 13.2): sign-in codes and invitations. My co-founder's draft of
// 26 December 2026. From 30 December 2026, Resend (my choice) can send them for real;
// ../docs/data-permission.md names it. EMAIL_MODE is one of:
//
// - off: nothing is sent, so nobody can sign in. The default, and what an unknown mode means.
// - test: the tests' own mailbox, in this isolate's memory.
// - log: the local dev server prints the email, only for a made-up address (a domain under .test or
//   .example, or example.com, .net or .org, which no one can own). Any other address gets nothing.
// - resend: Resend sends it, once, to a real address. A made-up address gets nothing. Until I own a
//   domain, Resend delivers only to the address its account was opened with.
//
// Neither the code nor the address is ever written anywhere else: when Resend refuses an email, the log
// gets the status and never Resend's own words, which can hold an address.

export interface EmailEnv {
	EMAIL_MODE?: string;
	// Resend's key, a secret, and who the emails are from, such as "Ledger Desk <codes@my-domain>".
	RESEND_API_KEY?: string;
	EMAIL_FROM?: string;
}

export type EmailMode = "off" | "test" | "log" | "resend";

export type Email =
	| { kind: "code"; to: string; code: string }
	| { kind: "invitation"; to: string; invitation: string; company: string; role: string; link: string };

export function emailMode(env: EmailEnv): EmailMode {
	const mode = env.EMAIL_MODE;
	return mode === "test" || mode === "log" || mode === "resend" ? mode : "off";
}

// A domain no one can own (RFC 2606 and RFC 6761): the only addresses the log mode prints,
// and the ones Resend is never given.
export function isMadeUpAddress(address: string): boolean {
	const domain = address.toLowerCase().split("@").at(-1) ?? "";
	return /(^|\.)(test|example)$/.test(domain) || /(^|\.)example\.(com|net|org)$/.test(domain);
}

// The tests' mailbox: what was sent, newest last.
class TestMailbox {
	readonly #emails: Email[] = [];

	deliver(email: Email): void {
		this.#emails.push({ ...email, to: email.to.toLowerCase() });
	}

	sentTo(address: string): Email[] {
		return this.#emails.filter((email) => email.to === address.toLowerCase());
	}

	lastCode(address: string): string | undefined {
		const codes = this.sentTo(address).flatMap((email) => (email.kind === "code" ? [email.code] : []));
		return codes.at(-1);
	}

	lastInvitation(address: string): string | undefined {
		const invitations = this.sentTo(address).flatMap((email) => (email.kind === "invitation" ? [email.invitation] : []));
		return invitations.at(-1);
	}
}

export const testMailbox = new TestMailbox();

const RESEND_URL = "https://api.resend.com/emails";
const RESEND_WAIT_MS = 10_000;

// What each email says, in plain text. The subject never holds the code: a locked phone may show it.
function wordsOf(email: Email): { subject: string; text: string } {
	if (email.kind === "code") {
		return {
			subject: "Your Ledger Desk sign-in code",
			text: `Your sign-in code is ${email.code}\n\nIt works once, for 5 minutes. Never give it to anyone: Ledger Desk will not ask you for it.\n\nIf you didn't ask for a code, ignore this email.\n`,
		};
	}
	return {
		subject: "You're invited to Ledger Desk",
		text: `You're invited to join a company on Ledger Desk, as its ${email.role}.\n\nOpen this link and sign in with this email address:\n${email.link}\n\nThe invitation lasts 48 hours. If you didn't expect it, ignore this email.\n`,
	};
}

// Sends one email through Resend's API, tried once: a person who gets no code asks for another. It never
// throws, so nobody learns from the answer whether an address belongs to a person.
async function sendWithResend(env: EmailEnv, email: Email): Promise<void> {
	if (!env.RESEND_API_KEY || !env.EMAIL_FROM) {
		console.error(`No email was sent: ${env.RESEND_API_KEY ? "EMAIL_FROM" : "RESEND_API_KEY"} is missing.`);
		return;
	}
	try {
		const response = await fetch(RESEND_URL, {
			method: "POST",
			// Resend refuses a request without a User-Agent, and a Worker's fetch sends none by itself.
			headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json", "user-agent": "ledger-desk/1.0" },
			body: JSON.stringify({ from: env.EMAIL_FROM, to: [email.to], ...wordsOf(email) }),
			// The key goes to Resend's address only.
			redirect: "manual",
			signal: AbortSignal.timeout(RESEND_WAIT_MS),
		});
		await response.body?.cancel();
		if (!response.ok) console.error(`Resend didn't take the ${email.kind} email: status ${response.status}.`);
	} catch {
		console.error(`Resend couldn't be reached for the ${email.kind} email.`);
	}
}

export async function sendEmail(env: EmailEnv, email: Email): Promise<void> {
	switch (emailMode(env)) {
		case "off":
			return;
		case "test":
			testMailbox.deliver(email);
			return;
		case "log":
			if (!isMadeUpAddress(email.to)) return;
			console.log(email.kind === "code" ? `Sign-in code for ${email.to}: ${email.code}` : `Invitation for ${email.to}, as ${email.role}: ${email.link}`);
			return;
		case "resend":
			if (isMadeUpAddress(email.to)) return;
			await sendWithResend(env, email);
			return;
	}
}
