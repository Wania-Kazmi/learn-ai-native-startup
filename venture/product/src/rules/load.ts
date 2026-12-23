// Loading the admitted rules when the Worker is built (spec.md, sections 4 and 10). Only documents
// that `ksor build` admitted, in venture/ksor/build.lock.json, reach the product, each named by its
// document ID (`knowledge/` and its path without `.md`) and its version (`sha256:` and the lock's
// hash of its bytes). The loader stops:
// - when the lock comes from a build that showed drafts (`drafts` isn't "hidden"), or doesn't say;
// - when an admitted document is missing, or its bytes don't match the lock.
// It never loads a draft, nor a document taken down (one the lock admits to no one).
//
// scripts/admitted-rules.ts runs it with Node to write the generated rules that src/rules/admitted.ts
// reads, so this file imports nothing but Node's crypto, and uses only syntax Node can strip.
import { createHash } from "node:crypto";

export const FIELDS = ["what_for", "site", "category"] as const;
export type FieldName = (typeof FIELDS)[number];

export type RuleCell = { value: string } | { ask: string };

export interface BankWordsRow {
	doc: string;
	version: string;
	row: string;
	phrases: string[][];
	direction: "in" | "out";
	fields: Record<FieldName, RuleCell>;
}

export interface AdmittedDocument {
	id: string;
	path: string;
	version: string;
}

export interface AdmittedRules {
	format: 1;
	lock: string;
	documents: AdmittedDocument[];
	bankWords: BankWordsRow[];
}

interface LockDocument {
	path: string;
	sha256: string;
	status: string;
	admitted: readonly string[];
}

export interface KsorLock {
	build_id: string;
	drafts?: string;
	documents: readonly LockDocument[];
}

function fail(message: string): never {
	throw new Error(`The admitted rules can't be loaded: ${message}`);
}

// The rows of a document's "## Bank words" table, if it has one.
function bankWordsRows(text: string, doc: string, version: string, path: string): BankWordsRow[] {
	const lines = text.split(/\r?\n/);
	const start = lines.findIndex((line) => /^##\s+Bank words\s*$/.test(line.trim()));
	if (start < 0) return [];
	const rows: BankWordsRow[] = [];
	let header: string[] | undefined;
	for (const raw of lines.slice(start + 1)) {
		const line = raw.trim();
		if (line.startsWith("#")) break;
		if (!line.startsWith("|")) {
			if (header && line !== "") break;
			continue;
		}
		const cells = line
			.replace(/^\|/, "")
			.replace(/\|$/, "")
			.split("|")
			.map((cell) => cell.trim());
		if (!header) {
			header = cells.map((cell) => cell.toLowerCase());
			const expected = ["row", "phrase", "direction", "what for", "site", "category"];
			if (header.length !== expected.length || header.some((cell, index) => cell !== expected[index])) {
				fail(`${path}: the Bank words table needs the columns Row, Phrase, Direction, What for, Site and Category`);
			}
			continue;
		}
		if (cells.every((cell) => /^:?-+:?$/.test(cell))) continue;
		if (cells.length !== 6) fail(`${path}: a Bank words row needs six cells`);
		const [row, phrase, direction, whatFor, site, category] = cells as [string, string, string, string, string, string];
		if (!/^[A-Za-z0-9-]+$/.test(row)) fail(`${path}: "${row}" isn't a row name`);
		if (direction !== "in" && direction !== "out") fail(`${path}, ${row}: the direction must be in or out`);
		const phrases = phrase.split(/,\s*or\s+/).map((part) => part.trim().toUpperCase().split(/\s+/).filter((word) => word !== ""));
		if (phrases.length === 0 || phrases.some((words) => words.length === 0 || words.some((word) => !/^[A-Z0-9]+$/.test(word)))) {
			fail(`${path}, ${row}: each phrase must be words of capital letters and digits`);
		}
		const cell = (text: string): RuleCell => {
			const ask = /^ask:\s*(.+)$/.exec(text);
			if (ask) return { ask: ask[1]!.trim() };
			if (text === "") fail(`${path}, ${row}: a cell is empty`);
			return { value: text };
		};
		rows.push({ doc, version, row, phrases, direction, fields: { what_for: cell(whatFor), site: cell(site), category: cell(category) } });
	}
	return rows;
}

// The admitted rules from a lock and the documents under venture/ksor/knowledge/, by path.
export function admittedRules(lock: KsorLock, docs: Readonly<Record<string, string>>): AdmittedRules {
	if (lock.drafts !== "hidden") fail(`the lock must come from a build with drafts hidden, and it says drafts: ${String(lock.drafts)}`);
	const documents: AdmittedDocument[] = [];
	const bankWords: BankWordsRow[] = [];
	for (const entry of lock.documents) {
		if (entry.status !== "stable" || entry.admitted.length === 0) continue;
		const text = docs[entry.path];
		if (text === undefined) fail(`the admitted document ${entry.path} is missing`);
		const sha256 = createHash("sha256").update(text).digest("hex");
		if (sha256 !== entry.sha256) fail(`the bytes of ${entry.path} don't match the lock`);
		const id = `knowledge/${entry.path.replace(/\.md$/, "")}`;
		const version = `sha256:${entry.sha256}`;
		documents.push({ id, path: entry.path, version });
		bankWords.push(...bankWordsRows(text, id, version, entry.path));
	}
	return { format: 1, lock: lock.build_id, documents, bankWords };
}
