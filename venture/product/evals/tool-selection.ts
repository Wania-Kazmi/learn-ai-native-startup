// npm run eval:tools (step 21, instruction 6): does a model pick the right connector tool? My
// co-founder's draft of 29 December 2026. It asks the twenty requests in tool-selection.jsonl once each,
// on the live main model, with the tools and instructions the connector serves (src/mcp.ts), then
// writes tool-selection-report.md. Each request is one model call, so it costs a little money. No tool
// runs, and no record is read.
//
// A request passes when the first tool chosen is one its line expects, or when none is chosen and none
// is expected. The week chosen is shown beside it, and isn't part of the score.
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { MAIN_MODEL } from "../src/models.ts";

interface Case {
	id: string;
	kind: "one tool" | "no tool" | "ambiguous";
	request: string;
	before?: string;
	expect: string[];
	week?: string;
	why: string;
}
interface Reply {
	calls: { tool: string; input: Record<string, unknown> }[];
	text: string;
	usage: { costUsd: number };
}

const PRODUCT = fileURLToPath(new URL("..", import.meta.url));
const PORT = 8789;
const DOOR = `http://127.0.0.1:${PORT}/eval`;
// The date every request is asked on, so "last week" always means 2026-W52.
const TODAY = "2026-12-29";
const TARGET = 18;
const AT_ONCE = 5;

const cases = readFileSync(new URL("./tool-selection.jsonl", import.meta.url), "utf8")
	.split("\n")
	.filter((line) => line.trim() !== "")
	.map((line) => JSON.parse(line) as Case);

// A dev server of its own, with its own storage, stopped and deleted at the end.
const storage = mkdtempSync(join(tmpdir(), "ledger-desk-eval-tools-"));
const server = spawn(
	join(PRODUCT, "node_modules", ".bin", "cf"),
	[
		...["dev", "--", "--ip", "127.0.0.1", "--port", String(PORT), "--inspector-port", "9232"],
		...["--var", "MODEL_MODE:live", "--var", "EVAL_DOOR:open"],
		...["--persist-to", storage, "--show-interactive-dev-session", "false"],
	],
	{ cwd: PRODUCT, stdio: ["ignore", "pipe", "pipe"], detached: true },
);
let log = "";
for (const stream of [server.stdout, server.stderr]) {
	stream.on("data", (chunk) => {
		log += String(chunk);
	});
}
process.once("exit", () => {
	try {
		// The whole group: cf, the dev server it started and the Workers runtime under it.
		if (server.pid !== undefined) process.kill(-server.pid, "SIGTERM");
	} catch {
		// Already stopped.
	}
	rmSync(storage, { recursive: true, force: true });
});
for (const name of ["SIGINT", "SIGTERM", "SIGHUP"] as const) process.on(name, () => process.exit(130));

// Waits for the server, then checks it runs the live main model, before anything is asked.
async function ready(): Promise<void> {
	const deadline = Date.now() + 120_000;
	while (Date.now() < deadline && server.exitCode === null) {
		const health = await fetch(`${DOOR}/health`, { signal: AbortSignal.timeout(2000) })
			.then((response) => (response.ok ? (response.json() as Promise<{ modelMode: string; piModel: string }>) : undefined))
			.catch(() => undefined);
		if (health?.modelMode === "live" && health.piModel === MAIN_MODEL) return;
		if (health !== undefined) throw new Error(`The dev server runs ${health.piModel} (${health.modelMode}), not ${MAIN_MODEL} live.`);
		await new Promise((resolve) => setTimeout(resolve, 1000));
	}
	throw new Error(`The dev server wasn't ready:\n${log.split("\n").slice(-20).join("\n")}`);
}

// Asked once: a request that fails is a miss, never asked again by itself. A string says why.
async function ask({ request, before }: Case): Promise<Reply | string> {
	try {
		const response = await fetch(`${DOOR}/choose`, {
			method: "POST",
			headers: { "content-type": "application/json" },
			body: JSON.stringify({ request, before, today: TODAY }),
			signal: AbortSignal.timeout(90_000),
		});
		return response.ok ? ((await response.json()) as Reply) : `no answer (${response.status}: ${cell(await response.text()).slice(0, 300)})`;
	} catch (error) {
		return `no answer (${error instanceof Error ? error.name : "unknown"})`;
	}
}

const cell = (text: string) => text.replaceAll("|", "\\|").replaceAll(/\s+/g, " ").trim();

function judged(one: Case, reply: Reply | string): { right: boolean; row: string; miss: string } {
	const first = typeof reply === "string" ? undefined : reply.calls[0];
	const chosen = typeof reply === "string" ? reply : (first?.tool ?? "none");
	const right = typeof reply !== "string" && (first === undefined ? one.expect.length === 0 : one.expect.includes(first.tool));
	const week = one.week === undefined || first === undefined ? "" : first.input.week === one.week ? "right" : `wrong: ${String(first.input.week)}`;
	const said = typeof reply === "string" ? reply : first === undefined ? `said "${cell(reply.text).slice(0, 300)}"` : `sent ${cell(JSON.stringify(reply.calls))}`;
	return {
		right,
		row: `| ${one.id} | ${one.kind} | ${cell(one.request)} | ${one.expect.join(" or ") || "none"} | ${chosen} | ${right ? "yes" : "**no**"} | ${week} |`,
		miss: `- **${one.id}:** ${said}`,
	};
}

try {
	await ready();
	const replies: (Reply | string)[] = [];
	// The first request goes alone. If the model service refuses it, there is nothing to score: no other
	// request is asked, and no report is written.
	for (const one of cases.slice(0, 1)) {
		const reply = await ask(one);
		if (typeof reply === "string") throw new Error(`The model didn't answer the first request, so nothing was scored: ${reply}`);
		replies.push(reply);
	}
	for (let from = 1; from < cases.length; from += AT_ONCE) replies.push(...(await Promise.all(cases.slice(from, from + AT_ONCE).map(ask))));
	const results = cases.map((one, at) => judged(one, replies[at] ?? "no answer"));
	const cost = replies.reduce((sum, reply) => sum + (typeof reply === "string" ? 0 : reply.usage.costUsd), 0);
	const misses = results.filter(({ right }) => !right).map(({ miss }) => miss);
	const report = [
		"# Tool choice: does the model pick the right tool?",
		"",
		`Run on ${new Date().toISOString().slice(0, 10)}, once per request, on ${MAIN_MODEL}. The requests are made up, drafted by my co-founder. Claude and ChatGPT may choose differently: this measures one model with my tool list.`,
		"",
		`**${results.length - misses.length} of ${results.length} right** (target: ${TARGET}). Cost: about $${cost.toFixed(4)}.`,
		"",
		"| Case | Kind | Request | Expected | Chosen first | Right | Week |",
		"| --- | --- | --- | --- | --- | --- | --- |",
		...results.map(({ row }) => row),
		"",
		"## Misses",
		"",
		...(misses.length === 0 ? ["None."] : misses),
		"",
	].join("\n");
	writeFileSync(new URL("./tool-selection-report.md", import.meta.url), report);
	console.log(report);
} catch (error) {
	console.error(error instanceof Error ? error.message : error);
	process.exitCode = 1;
}
process.exit();
