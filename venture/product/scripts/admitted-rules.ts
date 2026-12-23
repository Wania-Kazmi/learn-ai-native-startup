// Writes src/generated/admitted-rules.json from Ledger Desk's KSoR (venture/ksor/): the documents its
// lock admits, and nothing else (spec.md, section 4). Run with Node 24 (npm run rules), before every
// build. It reads the lock and the documents only; it never writes to venture/ksor/.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { admittedRules, type KsorLock } from "../src/rules/load.ts";

const product = fileURLToPath(new URL("..", import.meta.url));
const ksor = join(product, "..", "ksor");
const knowledge = join(ksor, "knowledge");

function markdownFiles(folder: string): string[] {
	return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
		const path = join(folder, entry.name);
		if (entry.isDirectory()) return markdownFiles(path);
		return entry.name.endsWith(".md") ? [path] : [];
	});
}

const lock = JSON.parse(readFileSync(join(ksor, "build.lock.json"), "utf8")) as KsorLock;
const docs = Object.fromEntries(markdownFiles(knowledge).map((path) => [relative(knowledge, path).split("\\").join("/"), readFileSync(path, "utf8")]));
const rules = admittedRules(lock, docs);
writeFileSync(join(product, "src", "generated", "admitted-rules.json"), `${JSON.stringify(rules, null, "\t")}\n`);
console.log(`Admitted rules written: ${rules.documents.length} documents, ${rules.bankWords.length} bank-words rows, lock ${rules.lock}.`);
