// Writes eval/report.md from Promptfoo's latest results, results/eval.json (git-ignored: the report
// is what I commit). It calls no model, so building the report again costs nothing.
import { readFileSync, writeFileSync } from "node:fs";
import type { OutputFile } from "promptfoo";
import { renderReport, type ResultRow } from "./summary.ts";

export const RESULTS = new URL("../results/eval.json", import.meta.url);
export const REPORT = new URL("./report.md", import.meta.url);

export function readResults(): { rows: ResultRow[]; ranAt: string } {
	const file = JSON.parse(readFileSync(RESULTS, "utf8")) as OutputFile;
	return { rows: file.results.results as unknown as ResultRow[], ranAt: file.results.timestamp };
}

export function writeReport(): void {
	const { rows, ranAt } = readResults();
	writeFileSync(REPORT, renderReport(rows, ranAt));
}
