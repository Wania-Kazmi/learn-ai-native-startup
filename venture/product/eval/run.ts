// npm run eval (step 16, instruction 5): asks my five golden questions live, then writes
// eval/report.md. Every question calls a model and costs money, so my co-founder runs it only after
// my OK, each time. It:
// 1. refuses to start while any right answer is missing (eval/golden/README.md);
// 2. starts two dev servers of the Worker on this computer, with the eval's door open: one with the
//    Pi worker on the main model, the other with it on the economy model, moved through its model
//    setting (PI_MODEL) and nothing else. Both reach the models through Cloudflare, which needs my
//    Cloudflare sign-in;
// 3. checks that each server names the models it should, before any question is asked;
// 4. runs Promptfoo (promptfooconfig.yaml), with its telemetry, sharing and update checks off;
// 5. stops both servers, deletes their storage, and writes the report.
import { type ChildProcess, spawn } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { ECONOMY_MODEL, MAIN_MODEL } from "../src/models.ts";
import { parseCases, toTests } from "./golden.ts";
import { RESULTS, readResults, writeReport } from "./report.ts";
import { summarize } from "./summary.ts";

const PRODUCT = fileURLToPath(new URL("..", import.meta.url));
const BIN = join(PRODUCT, "node_modules", ".bin");
const RESULTS_FILE = fileURLToPath(RESULTS);

// The ports promptfooconfig.yaml's providers ask. Each server gets its own debugger port too, so
// the two don't clash.
const SERVERS = [
	{ name: "main", port: 8787, inspectorPort: 9230, piModel: MAIN_MODEL },
	{ name: "economy", port: 8788, inspectorPort: 9231, piModel: ECONOMY_MODEL },
] as const;

type Server = (typeof SERVERS)[number];
type Started = { server: Server; child: ChildProcess; storage: string; log: () => string };

// Every server started, until it has stopped and its storage is gone.
const running: Started[] = [];
let promptfooRun: ChildProcess | undefined;
let stopping = false;
let stopped: Promise<void> | undefined;

async function main(): Promise<void> {
	// toTests refuses while any right answer is missing.
	const questions = toTests(parseCases(readFileSync(new URL("./golden/cases.jsonl", import.meta.url), "utf8"))).length;
	for (const server of SERVERS) {
		if (await answers(server.port)) throw new Error(`Something already answers on port ${server.port}: stop it first.`);
	}
	const runId = new Date().toISOString().replace(/[:.]/g, "-");
	console.log(`Asking ${questions} golden questions of 3 workers and models: ${questions * 3} jobs, each a live model run.`);
	try {
		for (const server of SERVERS) running.push(start(server));
		for (const started of running) await ready(started);
		if (stopping) throw new Error("Stopped before any question was asked.");
		mkdirSync(join(PRODUCT, "results"), { recursive: true });
		// Last run's results go first, so a run that writes none can't leave a report of old answers.
		rmSync(RESULTS_FILE, { force: true });
		const code = await promptfoo(runId);
		// Promptfoo ends with 100 when some answers fail their checks, which the report shows.
		if (code !== 0 && code !== 100) throw new Error(`Promptfoo stopped with code ${code}, so there is no new report.`);
	} finally {
		await stopAll();
	}
	writeReport();
	for (const s of summarize(readResults().rows)) {
		const perJob = s.costPerJobUsd === null ? "none" : `$${s.costPerJobUsd.toFixed(6)}, estimated`;
		console.log(`${s.label}: ${s.passed} of ${s.asked} right, cost per job ${perJob}${s.noAnswer > 0 ? `, ${s.noAnswer} with no answer` : ""}`);
	}
	console.log("Wrote eval/report.md.");
}

// Whether anything answers HTTP on this computer's port.
async function answers(port: number): Promise<boolean> {
	try {
		await fetch(`http://127.0.0.1:${port}/`, { signal: AbortSignal.timeout(2000) });
		return true;
	} catch {
		return false;
	}
}

function start(server: Server): Started {
	const storage = mkdtempSync(join(tmpdir(), `ledger-desk-eval-${server.name}-`));
	const args = [
		"dev",
		"--",
		"--ip",
		"127.0.0.1",
		"--port",
		String(server.port),
		"--inspector-port",
		String(server.inspectorPort),
		"--var",
		"MODEL_MODE:live",
		"--var",
		`PI_MODEL:${server.piModel}`,
		"--var",
		"EVAL_DOOR:open",
		"--persist-to",
		storage,
		"--show-interactive-dev-session",
		"false",
	];
	// Its own process group, so stopping it stops the dev server's own processes too.
	const child = spawn(join(BIN, "cf"), args, { cwd: PRODUCT, stdio: ["ignore", "pipe", "pipe"], detached: true });
	let log = "";
	child.stdout?.on("data", (chunk) => {
		log += String(chunk);
	});
	child.stderr?.on("data", (chunk) => {
		log += String(chunk);
	});
	return { server, child, storage, log: () => log };
}

// Waits until the server's door answers, then checks it names the models it should.
async function ready({ server, child, log }: Started): Promise<void> {
	const deadline = Date.now() + 120_000;
	let lastAnswer = "nothing yet";
	while (Date.now() < deadline) {
		if (hasExited(child)) throw new Error(`The ${server.name} dev server stopped before it was ready:\n${tail(log())}`);
		try {
			const response = await fetch(`http://127.0.0.1:${server.port}/eval/health`, { signal: AbortSignal.timeout(2000) });
			lastAnswer = `${response.status}`;
			if (response.ok) {
				const health = (await response.json()) as { modelMode?: string; piModel?: string; sdkModel?: string };
				if (health.modelMode !== "live") {
					throw new Error(`The ${server.name} dev server runs on the recorded test answers, not the live models.`);
				}
				if (health.piModel !== server.piModel || health.sdkModel !== MAIN_MODEL) {
					throw new Error(
						`The ${server.name} dev server runs Pi on ${health.piModel} and the SDK on ${health.sdkModel}, ` +
							`not Pi on ${server.piModel} and the SDK on ${MAIN_MODEL}.`,
					);
				}
				console.log(`The ${server.name} dev server is ready on port ${server.port}: Pi on ${health.piModel}, the SDK on ${health.sdkModel}.`);
				return;
			}
		} catch (error) {
			// Wrong models or the wrong mode stop the run; a server still starting is asked again.
			if (error instanceof Error && error.message.startsWith(`The ${server.name} dev server runs`)) throw error;
		}
		await new Promise((resolve) => setTimeout(resolve, 1000));
	}
	throw new Error(`The ${server.name} dev server wasn't ready after two minutes (its health check last answered ${lastAnswer}):\n${tail(log())}`);
}

function promptfoo(runId: string): Promise<number> {
	return new Promise((resolve, reject) => {
		const child = spawn(join(BIN, "promptfoo"), ["eval", "-c", "promptfooconfig.yaml", "-o", "results/eval.json", "--no-cache"], {
			cwd: PRODUCT,
			stdio: "inherit",
			env: {
				...process.env,
				EVAL_RUN_ID: runId,
				PROMPTFOO_DISABLE_TELEMETRY: "1",
				PROMPTFOO_DISABLE_UPDATE: "1",
				PROMPTFOO_DISABLE_SHARING: "1",
				PROMPTFOO_DISABLE_REMOTE_GENERATION: "1",
			},
		});
		promptfooRun = child;
		child.on("error", reject);
		child.on("exit", (code) => {
			promptfooRun = undefined;
			resolve(code ?? 1);
		});
	});
}

// Stops every server once, however many times it is asked: main's finally and a Ctrl-C both wait
// for the same stop, so neither cuts the other short.
function stopAll(): Promise<void> {
	stopped ??= Promise.all(running.map(stop)).then(() => {
		running.length = 0;
	});
	return stopped;
}

async function stop({ child, storage }: Started): Promise<void> {
	const exited = hasExited(child) ? Promise.resolve() : new Promise((resolve) => child.once("exit", resolve));
	// The whole group: cf, the dev server it started and the Workers runtime under it.
	signal(child, "SIGTERM");
	const timer = setTimeout(() => signal(child, "SIGKILL"), 10_000);
	await exited;
	clearTimeout(timer);
	rmSync(storage, { recursive: true, force: true });
}

// A process that ended by a signal has no exit code, only a signal code.
function hasExited(child: ChildProcess): boolean {
	return child.exitCode !== null || child.signalCode !== null;
}

function signal(child: ChildProcess, name: NodeJS.Signals): void {
	try {
		if (child.pid !== undefined) process.kill(-child.pid, name);
	} catch {
		// Already stopped.
	}
}

function tail(text: string): string {
	return text.split("\n").slice(-30).join("\n");
}

// Stopped from outside (Ctrl-C, or its Terminal window closed), it stops Promptfoo and both
// servers, so no question is asked after that and no server is left running. A second Ctrl-C
// doesn't cut the cleanup short. Nothing can catch kill -9: then the next run finds a server still
// answering on its port, and refuses to start until it is stopped.
for (const name of ["SIGINT", "SIGTERM", "SIGHUP"] as const) {
	process.on(name, () => {
		if (stopping) return;
		stopping = true;
		console.error("Stopping Promptfoo and the dev servers...");
		promptfooRun?.kill(name);
		void stopAll().finally(() => process.exit(130));
	});
}
// If it ends any other way with a server still running, it stops that server and deletes its storage.
process.once("exit", () => {
	for (const started of running) {
		// The whole group, even if cf itself has ended: the dev server under it may not have.
		signal(started.child, "SIGTERM");
		rmSync(started.storage, { recursive: true, force: true });
	}
});

main().catch((error: unknown) => {
	console.error(error instanceof Error ? error.message : error);
	process.exitCode = 1;
});
