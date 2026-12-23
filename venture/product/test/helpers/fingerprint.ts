// The two fingerprints of spec.md, worked out here from the spec's own words, apart from the code,
// so a test checks the code against the spec and not against itself.
//
// - The import's fingerprint (section 2): "sha256:" and the SHA-256 of the canonical JSON of the
//   week's bank lines, in bank order.
// - The week's fingerprint (section 5): "sha256:" and the SHA-256 of the canonical JSON of the week's
//   name, what the door kept of its import, its lines, its papers, its fields and the subjects of its
//   open questions, each list in a fixed order.
//
// Canonical JSON is RFC 8785 (JCS). For the values here (objects, arrays, strings, whole numbers,
// booleans and null) it means: keys sorted by their UTF-16 code units, and no spaces.

export function canonicalJson(value: unknown): string {
	if (Array.isArray(value)) return `[${value.map((item) => canonicalJson(item)).join(",")}]`;
	if (value !== null && typeof value === "object") {
		const entries = Object.entries(value as Record<string, unknown>).filter(([, item]) => item !== undefined);
		entries.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
		return `{${entries.map(([key, item]) => `${JSON.stringify(key)}:${canonicalJson(item)}`).join(",")}}`;
	}
	return JSON.stringify(value);
}

export async function sha256Hex(data: string | Uint8Array): Promise<string> {
	const bytes = typeof data === "string" ? new TextEncoder().encode(data) : data;
	const digest = await crypto.subtle.digest("SHA-256", bytes);
	return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

// The import's fingerprint: its lines as the import gives them, each with its ID, date, words,
// direction, amount and currency.
export async function importFingerprint(lines: readonly object[]): Promise<string> {
	return `sha256:${await sha256Hex(canonicalJson(lines))}`;
}

// The key the door passes to the builder's records for one command (DSOR-IDM-03): "dk:" and the
// SHA-256 of the canonical JSON of the door's own claim, its company, caller, operation and key. Two
// callers who happen to use the same key never share a write.
export async function downstreamKey(company: string, principal: string, operation: string, key: string): Promise<string> {
	return `dk:${await sha256Hex(canonicalJson({ company, principal, operation, key }))}`;
}

export interface WeekParts {
	week: string;
	// What the door kept of the import: its fingerprint and its control totals.
	import: { fingerprint: string; control: object };
	// The bank lines as the door gives them back, in bank order.
	lines: readonly object[];
	papers: readonly { paper: string; sha256: string }[];
	// The fields as the builder's records give them back, whole: line, field, value, rule, quote, source.
	fields: readonly ({ line: string; field: string } & Record<string, unknown>)[];
	// The subjects (`about`) of the week's open questions.
	questions: readonly object[];
}

function sorted<T>(list: readonly T[], text: (item: T) => string): T[] {
	return [...list].sort((a, b) => {
		const x = text(a);
		const y = text(b);
		return x < y ? -1 : x > y ? 1 : 0;
	});
}

// The week's fingerprint: papers in paper order (each its ID and hash), fields by line then field,
// and the open questions' subjects by their canonical JSON.
export async function weekFingerprint(parts: WeekParts): Promise<string> {
	const canonical = canonicalJson({
		week: parts.week,
		import: parts.import,
		lines: parts.lines,
		papers: sorted(
			parts.papers.map(({ paper, sha256 }) => ({ paper, sha256 })),
			(paper) => paper.paper,
		),
		fields: sorted(parts.fields, (field) => `${field.line} ${field.field}`),
		questions: sorted(parts.questions, (about) => canonicalJson(about)),
	});
	return `sha256:${await sha256Hex(canonical)}`;
}
