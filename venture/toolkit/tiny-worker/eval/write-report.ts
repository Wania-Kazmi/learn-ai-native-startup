// Reads Promptfoo's result files and writes eval-report.md ("npm run report").
// npm run eval writes results/main.json; npm run eval:held-out writes results/held-out.json;
// npm run eval:main-haiku writes results/main-haiku.json (Haiku alone on the main cases).
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import type { OutputFile } from "promptfoo";
import { readCases } from "./cases.ts";
import { buildReport } from "./report.ts";

function read(path: string): OutputFile | undefined {
  return existsSync(path) ? (JSON.parse(readFileSync(path, "utf8")) as OutputFile) : undefined;
}

const main = [read("results/main.json"), read("results/main-haiku.json")].filter((f): f is OutputFile => f !== undefined);
const heldOut = read("results/held-out.json");
if (main.length === 0 && !heldOut) {
  console.error("No results yet: run npm run eval first.");
  process.exit(1);
}
// The golden cases are passed too, so the report can say who wrote the right answers and which are unsure.
writeFileSync("eval-report.md", buildReport({ main, heldOut }, readCases()));
console.log("Wrote eval-report.md");
