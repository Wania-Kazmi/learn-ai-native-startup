// The seals of long work in the chat (spec.md, section 16; docs/long-work.md, "How the yes is given"). A seal
// is a short text Ledger Desk gives an AI app and gets back, so it shows nothing of whose it is, and it is
// worth nothing in any other hands. My co-founder's draft of 2 January 2027.
//
// - Nothing is kept: what a seal was made for is worked out again when it comes back, from the sign-in and
//   the call, and the two must agree. So a yes counts only for the same person, in the same company, for the
//   same tool and input, for 10 minutes.
// - A yes comes back in one of two ways: with the app's own question ("state"), or as a code a model copies
//   ("code"). Neither counts as the other, and neither is a job's handle.
// - The key is the one that signs our reviewer's links. What is signed there is never JSON, and here it
//   always is, so no seal is a link, and no link a seal. A new key ends every link, yes and handle at once.
// - 128 bits of the signature are kept: too many to guess, and short enough for a model to copy.
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { canonicalJson } from "../week/canonical";

// How long a person has to say yes.
export const YES_MINUTES = 10;

export type YesKind = "state" | "code";

// What a yes is for.
export interface Bound {
	readonly company: string;
	// The sign-in's own ID for the person.
	readonly person: string;
	readonly tool: string;
	readonly input: Readonly<Record<string, unknown>>;
}

export type Yes = { ok: true; id: string } | { ok: false; reason: "invalid" | "expired" };

const SEAL = /^([A-Za-z0-9_-]{16})\.([0-9a-z]{1,9})\.([A-Za-z0-9_-]{22})$/;
// A process's ID is at most 67 characters, and its seal 22.
const MOST_HANDLE = 128;

function macOf(secret: string, signed: Record<string, unknown>): string {
	if (secret.length === 0) throw new Error("The approval secret is missing.");
	return createHmac("sha256", secret).update(canonicalJson(signed)).digest().subarray(0, 16).toString("base64url");
}

// Compared as text, in constant time: only the one way of writing a seal counts. By their bytes: letters beyond
// plain English ones take more than one each, and two lengths can't be compared.
export function sameText(given: string, ours: string): boolean {
	const [theirs, own] = [Buffer.from(given), Buffer.from(ours)];
	return theirs.byteLength === own.byteLength && timingSafeEqual(theirs, own);
}

export function sealYes(secret: string, kind: YesKind, bound: Bound, now: number): string {
	const id = randomBytes(12).toString("base64url");
	const until = (Math.ceil(now / 1000) + YES_MINUTES * 60).toString(36);
	return `${id}.${until}.${macOf(secret, { purpose: `yes:${kind}`, ...bound, id, until })}`;
}

// Whether a yes that came back is one Ledger Desk asked for, for exactly this. Its ID is the same however
// often it arrives, so what it starts can be started once.
export function openYes(secret: string, kind: YesKind, bound: Bound, given: string, now: number): Yes {
	const parts = SEAL.exec(given);
	if (parts === null) return { ok: false, reason: "invalid" };
	const [, id = "", until = "", mac = ""] = parts;
	if (!sameText(mac, macOf(secret, { purpose: `yes:${kind}`, ...bound, id, until }))) return { ok: false, reason: "invalid" };
	return now < Number.parseInt(until, 36) * 1000 ? { ok: true, id } : { ok: false, reason: "expired" };
}

// A job's handle: its process's ID, which can be guessed, with a seal that can't.
export const handleOf = (secret: string, company: string, process: string): string => `${process}.${macOf(secret, { purpose: "job", company, process })}`;

// The process behind a handle given to this company, or undefined: for a made-up handle, a changed one and
// another company's alike.
export function processBehind(secret: string, company: string, handle: string): string | undefined {
	if (handle.length > MOST_HANDLE) return undefined;
	const process = handle.slice(0, Math.max(0, handle.lastIndexOf(".")));
	return sameText(handle, handleOf(secret, company, process)) ? process : undefined;
}
