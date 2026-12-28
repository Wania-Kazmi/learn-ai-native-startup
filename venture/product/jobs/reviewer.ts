// Our made-up reviewer, signed in as a person signs in (spec.md, sections 13.2 and 13.5): a code sent
// to their made-up address, read where the runner can read it (the local dev server's log, or the
// tests' mailbox), then the review page, with the session's cookie and the page's own Origin. From
// step 20 the review page takes a click only from the link's own reviewer, signed in. My co-founder's
// draft of 27 December 2026.
//
// The runners' job logic (jobs/job.ts) doesn't change: their way into the Worker sends a click on the
// review page through madeUpReviewer's click, which signs in once, and again only when the session is
// gone.

// Our made-up reviewer of both made-up companies, demo-builder and demo-process, and their made-up
// address, under .test, which no one can own (scripts/seed-demo-builder.sql).
export const MADE_UP_REVIEWER = { principal: "reviewer:demo", email: "reviewer@demo-builder.test" } as const;

export interface Answer {
	status: number;
	text: string;
	cookies: string[];
}

// A POST to the Worker, with these headers.
export type Send = (path: string, body: unknown, headers: Record<string, string>) => Promise<Answer>;

export interface ReviewerOptions {
	send: Send;
	// The newest sign-in code sent to an address, if any.
	codeFor: (email: string) => Promise<string | undefined> | string | undefined;
	email: string;
	// The page's own origin, as the Worker's AUTH_BASE_URL gives it.
	origin: string;
	sleep: (ms: number) => Promise<void>;
}

// The name=value part of each Set-Cookie line, as a Cookie header.
export const cookieHeader = (cookies: readonly string[]) =>
	cookies
		.map((cookie) => cookie.split(";")[0]?.trim() ?? "")
		.filter((pair) => pair !== "")
		.join("; ");

export function madeUpReviewer(options: ReviewerOptions): { click(body: unknown): Promise<Answer> } {
	const { send, email, origin } = options;
	const headers = { origin };
	let session: Promise<string> | undefined;

	async function signIn(): Promise<string> {
		const before = await options.codeFor(email);
		const sent = await send("/api/auth/email-otp/send-verification-otp", { email, type: "sign-in" }, headers);
		if (sent.status !== 200) throw new Error(`Our made-up reviewer's code wasn't sent: ${sent.status} ${sent.text.slice(0, 200)}`);
		// The newest code: a new one, or, after five seconds, whatever is newest.
		let code = await options.codeFor(email);
		for (let tries = 0; tries < 20 && (code === undefined || code === before); tries++) {
			await options.sleep(250);
			code = await options.codeFor(email);
		}
		if (code === undefined) throw new Error("Our made-up reviewer's code never came: is EMAIL_MODE log, or test?");
		const signedIn = await send("/api/auth/sign-in/email-otp", { email, otp: code }, headers);
		const cookie = cookieHeader(signedIn.cookies);
		if (signedIn.status !== 200 || cookie === "") throw new Error(`Our made-up reviewer couldn't sign in: ${signedIn.status} ${signedIn.text.slice(0, 200)}`);
		return cookie;
	}

	const signedIn = (): Promise<string> => {
		session ??= signIn().catch((error: unknown) => {
			session = undefined;
			throw error;
		});
		return session;
	};

	return {
		async click(body) {
			let answer = await send("/review", body, { ...headers, cookie: await signedIn() });
			// The session ended meanwhile: signed in again, once.
			if (answer.status === 401) {
				session = undefined;
				answer = await send("/review", body, { ...headers, cookie: await signedIn() });
			}
			return answer;
		},
	};
}

// The newest code a local dev server printed for an address, with EMAIL_MODE log (src/email.ts).
export function codeInLog(log: string, email: string): string | undefined {
	const escaped = email.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
	const codes = [...log.matchAll(new RegExp(`Sign-in code for ${escaped}: (\\d{6})`, "gi"))].map((match) => match[1]);
	return codes.at(-1);
}
