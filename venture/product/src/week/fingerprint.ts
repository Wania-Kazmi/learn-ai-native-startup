// The two fingerprints (spec.md, sections 2 and 5).
// - The import's: "sha256:" and the SHA-256 of the canonical JSON of the week's bank lines, in bank
//   order, each with its ID, date, words, direction, amount and currency. check_week works it out
//   again from the lines the builder's records hold now, so no bank fact can change unseen (K2).
// - The week's: "sha256:" and the SHA-256 of the canonical JSON of the week's name, what the door
//   kept of its import, its lines, its papers (each its ID and hash, by ID), its fields (whole, by
//   line then field) and the subjects of its open questions (by their canonical JSON). Our
//   reviewer's approval holds the week's fingerprint, so a week that changed after it was approved
//   can't go back on that approval (DSOR-APR-03c).
import { canonicalJson, sha256Hex } from "./canonical";

export interface WeekParts {
	week: string;
	import: { fingerprint: string; control: object };
	lines: readonly object[];
	papers: readonly { paper: string; sha256: string }[];
	// Each field whole, whatever else it holds.
	fields: readonly { line: string; field: string }[];
	questions: readonly object[];
}

export function importFingerprint(lines: readonly object[]): string {
	return `sha256:${sha256Hex(canonicalJson(lines))}`;
}

function sortedBy<T>(list: readonly T[], text: (item: T) => string): T[] {
	return [...list].sort((a, b) => {
		const x = text(a);
		const y = text(b);
		return x < y ? -1 : x > y ? 1 : 0;
	});
}

export function weekFingerprint(parts: WeekParts): string {
	const canonical = canonicalJson({
		week: parts.week,
		import: parts.import,
		lines: parts.lines,
		papers: sortedBy(
			parts.papers.map(({ paper, sha256 }) => ({ paper, sha256 })),
			(paper) => paper.paper,
		),
		fields: sortedBy(parts.fields, (field) => `${field.line} ${field.field}`),
		questions: sortedBy(parts.questions, (about) => canonicalJson(about)),
	});
	return `sha256:${sha256Hex(canonical)}`;
}
