// Canonical JSON (RFC 8785, JCS) and SHA-256, for the fingerprints (spec.md, sections 2 and 5) and the
// door's keys. For the values Ledger Desk hashes (objects, arrays, strings, whole numbers, booleans
// and null), canonical JSON means: object keys sorted by their UTF-16 code units, no spaces, and a
// key whose value is undefined left out.
import { createHash } from "node:crypto";

export function canonicalJson(value: unknown): string {
	if (Array.isArray(value)) return `[${value.map((item) => canonicalJson(item === undefined ? null : item)).join(",")}]`;
	if (value !== null && typeof value === "object") {
		const entries = Object.entries(value as Record<string, unknown>).filter(([, item]) => item !== undefined);
		entries.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
		return `{${entries.map(([key, item]) => `${JSON.stringify(key)}:${canonicalJson(item)}`).join(",")}}`;
	}
	if (typeof value === "number" && !Number.isFinite(value)) throw new Error("Canonical JSON has no infinite numbers");
	if (typeof value === "bigint" || typeof value === "function" || typeof value === "symbol" || value === undefined) {
		throw new Error(`Canonical JSON can't hold a ${typeof value}`);
	}
	return JSON.stringify(value);
}

// SHA-256 in lowercase hex. Synchronous (Node's crypto, which the Worker has from its compatibility
// date), so the bank export's import can stay synchronous.
export function sha256Hex(data: string | Uint8Array): string {
	return createHash("sha256").update(data).digest("hex");
}
