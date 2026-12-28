// Ledger Desk's email (spec.md, section 13.2): sign-in codes and invitations. My co-founder's draft of
// 26 December 2026. A real email service waits for my choice, and ../docs/data-permission.md must name
// it before any real address goes through it. Until then, EMAIL_MODE is one of:
//
// - off: nothing is sent, so nobody can sign in. The default, and what an unknown mode means.
// - test: the tests' own mailbox, in this isolate's memory.
// - log: the local dev server prints the email, only for a made-up address (a domain under .test or
//   .example, or example.com, .net or .org, which no one can own). Any other address gets nothing.
//
// Neither the code nor the address is ever written anywhere else.

export interface EmailEnv {
	EMAIL_MODE?: string;
}

export type EmailMode = "off" | "test" | "log";

export type Email =
	| { kind: "code"; to: string; code: string }
	| { kind: "invitation"; to: string; invitation: string; company: string; role: string; link: string };

export function emailMode(env: EmailEnv): EmailMode {
	return env.EMAIL_MODE === "test" || env.EMAIL_MODE === "log" ? env.EMAIL_MODE : "off";
}

// A domain no one can own (RFC 2606 and RFC 6761): the only addresses the log mode prints.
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
	}
}
