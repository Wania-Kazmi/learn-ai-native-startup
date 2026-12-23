// Writes src/generated/prompts.json from the worker's instructions files in prompts/ (spec.md,
// section 7), so the Worker carries each file's text word for word. Run with Node 24 (npm run
// prompts), before every build. The Worker sends a release's instructions only when their SHA-256
// is the one its row in `releases` names, so a file changed without a new release is never sent.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const product = fileURLToPath(new URL("..", import.meta.url));
const folder = join(product, "prompts");
const files = readdirSync(folder)
	.filter((name) => name.endsWith(".md"))
	.sort();
const prompts = Object.fromEntries(files.map((name) => [`prompts/${name}`, readFileSync(join(folder, name), "utf8")]));
writeFileSync(join(product, "src", "generated", "prompts.json"), `${JSON.stringify(prompts, null, "\t")}\n`);
console.log(`Instructions written: ${files.join(", ")}.`);
