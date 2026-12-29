// The signed approval link (spec.md, section 5). The link is the claims (purpose `review_week`, the
// company, the week, the approval, the reviewer, and when it expires) as base64url JSON, a dot, and
// their HMAC-SHA256 under the Worker's secret APPROVAL_SECRET, in base64url without padding. Who
// approved comes from the link, never from the request's body. A link that was changed, signed with
// another secret or made for another purpose is "invalid"; one past its time is "expired".
import { z } from "zod";

export const LinkClaims = z.strictObject({
	purpose: z.literal("review_week"),
	company: z.string().min(1),
	week: z.string().min(1),
	approval: z.string().min(1),
	reviewer: z.string().min(1),
	expires: z.number().int(),
});
export type LinkClaims = z.infer<typeof LinkClaims>;

export type Check<Claims> = { ok: true; claims: Claims } | { ok: false; reason: "invalid" | "expired" };
export type LinkCheck = Check<LinkClaims>;

const BASE64URL = /^[A-Za-z0-9_-]+$/;

function toBase64url(bytes: Uint8Array): string {
	let text = "";
	for (const byte of bytes) text += String.fromCharCode(byte);
	return btoa(text).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

function fromBase64url(text: string): Uint8Array {
	const padded = text.replaceAll("-", "+").replaceAll("_", "/") + "=".repeat((4 - (text.length % 4)) % 4);
	const binary = atob(padded);
	return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}

function hmacKey(secret: string, use: "sign" | "verify"): Promise<CryptoKey> {
	return crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, [use]);
}

export const signLink = (secret: string, claims: LinkClaims): Promise<string> => signClaims(secret, claims);

export const verifyLink = (secret: string, token: string, now: number): Promise<LinkCheck> => verifyClaims(LinkClaims, secret, token, now);

// The signing itself, shared with the receipt link (src/receipt-link.ts). Each kind of link has its own
// purpose, and its schema refuses every other.
export async function signClaims(secret: string, claims: { purpose: string; expires: number }): Promise<string> {
	if (secret.length === 0) throw new Error("The approval secret is missing.");
	const body = toBase64url(new TextEncoder().encode(JSON.stringify(claims)));
	const mac = await crypto.subtle.sign("HMAC", await hmacKey(secret, "sign"), new TextEncoder().encode(body));
	return `${body}.${toBase64url(new Uint8Array(mac))}`;
}

export async function verifyClaims<Claims extends { expires: number }>(schema: z.ZodType<Claims>, secret: string, token: string, now: number): Promise<Check<Claims>> {
	const invalid = { ok: false, reason: "invalid" } as const;
	if (secret.length === 0 || typeof token !== "string") return invalid;
	const parts = token.split(".");
	if (parts.length !== 2) return invalid;
	const [body, signature] = parts as [string, string];
	if (!BASE64URL.test(body) || !BASE64URL.test(signature)) return invalid;
	let claims: unknown;
	try {
		// Only the one way of writing a signature counts. Its last character carries two spare bits that
		// decoding ignores, so another character there could decode to the same MAC: a link changed
		// there is refused as changed (spec.md, section 5).
		const mac = fromBase64url(signature);
		if (mac.length !== 32 || toBase64url(mac) !== signature) return invalid;
		// crypto.subtle.verify compares in constant time.
		const genuine = await crypto.subtle.verify("HMAC", await hmacKey(secret, "verify"), mac, new TextEncoder().encode(body));
		if (!genuine) return invalid;
		claims = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(fromBase64url(body)));
	} catch {
		return invalid;
	}
	const parsed = schema.safeParse(claims);
	if (!parsed.success) return invalid;
	if (now >= parsed.data.expires) return { ok: false, reason: "expired" };
	return { ok: true, claims: parsed.data };
}
