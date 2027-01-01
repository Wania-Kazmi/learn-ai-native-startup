// npm run worker:jobs (step 18, instruction 5): runs the fifty made-up jobs of jobs/made-up.ts, one
// at a time, through a local dev server of the Worker, on Neon's dev branch and the live models,
// with the cost run's door open (src/jobs-door.ts), and keeps what each job's model calls used in
// results/jobs.jsonl. Every job calls the live models and costs money, and writes to the dev
// branch, so my co-founder runs it only after my yes, each time.
//
//   npm run worker:jobs -- --check       starts the dev server, checks it and stops it: no model
//                                        call and no write
//   npm run worker:jobs -- --jobs 1      runs the first job not run yet
//   npm run worker:jobs -- --jobs 49     runs the next 49
//   npm run worker:jobs -- --summary     prints what the jobs so far used, and starts nothing
//
// --from <n> starts at job n (0 to 49) instead of the first; --cap <usd> lowers the cap below my
// US$3, which counts Unified Billing's 5% fee (jobs/summary.ts). A job already in the results is
// never run again. The run stops itself (jobs/summary.ts, stopAfter):
// - before a job that, costing US$0.30 (or as much as the dearest job so far, if one cost more),
//   would pass the cap;
// - during a job that passes US$0.30, or is still going after 15 minutes: it stops that job's run
//   first, and keeps what the job used;
// - after a job that cost more than US$0.30; after a job whose run it had to stop; after a job with
//   a model call that reported no tokens, since what it cost can't be seen; and after two jobs in a
//   row that didn't end done (refused, stopped at the round limit, failed or unknown);
// - when it loses track of a job (jobs/job.ts): that job gets no record, and the next run runs it
//   again.
// The dev server keeps its storage in .wrangler/jobs-state (git-ignored), so a stopped run goes on
// where it was.
import { type ChildProcess, spawn } from "node:child_process";
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { type Door, NotMeasured, runJob } from "./job.ts";
import { JOB_COUNT, madeUpJob } from "./made-up.ts";
import { codeInLog, MADE_UP_REVIEWER, madeUpReviewer, type Send } from "./reviewer.ts";
import {
	CAP_USD,
	cappedUsd,
	type JobRecord,
	MOST_PER_JOB_USD,
	mayStartAnother,
	spendingOf,
	stopAfter,
	summarize,
	type Totals,
	UNIFIED_BILLING_FEE,
	weekKind,
} from "./summary.ts";

const PRODUCT = fileURLToPath(new URL("..", import.meta.url));
const BIN = join(PRODUCT, "node_modules", ".bin");
const RESULTS = join(PRODUCT, "results", "jobs.jsonl");
const STORAGE = join(PRODUCT, ".wrangler", "jobs-state");
// Not the eval's ports (8787, 8788 and 9230, 9231), so the two never clash.
const PORT = 8789;
const INSPECTOR_PORT = 9232;
const BASE = `http://127.0.0.1:${PORT}`;

interface Options {
	check: boolean;
	summary: boolean;
	jobs: number;
	from: number;
	capUsd: number;
}

let server: ChildProcess | undefined;
let serverLog = "";
let stopping = false;
let stopped: Promise<void> | undefined;

async function main(): Promise<void> {
	const options = parseOptions(process.argv.slice(2));
	const records = readRecords();
	if (options.summary) {
		printSummary(records);
		return;
	}
	checkPrompts();
	const done = new Set(records.map((record) => record.index));
	const todo: number[] = [];
	for (let index = options.from; index < JOB_COUNT && todo.length < options.jobs; index++) if (!done.has(index)) todo.push(index);
	if (!options.check && todo.length === 0) {
		console.log("Every job asked for has run already. npm run worker:jobs -- --summary prints what they used.");
		return;
	}
	const before = spendingOf(records);
	if (!options.check && !mayStartAnother(before, options.capUsd)) {
		throw new Error(`The jobs so far cost US$${before.spentUsd.toFixed(4)}: one more could pass the US$${options.capUsd} cap, so none starts.`);
	}
	if (await answers(PORT)) throw new Error(`Something already answers on port ${PORT}: stop it first.`);
	try {
		await startServer();
		if (options.check) {
			console.log("The dev server started, on the live models, with the cost run's door open. Nothing was run.");
			return;
		}
		console.log(`Running ${todo.length} made-up job${todo.length === 1 ? "" : "s"}, one at a time, on the live models. Cap: US$${options.capUsd}.`);
		const send: Send = async (path, body, headers) => {
			if (stopping) throw new Error("npm run worker:jobs is stopping.");
			const response = await fetch(`${BASE}${path}`, {
				method: "POST",
				headers: { "content-type": "application/json", ...headers },
				body: JSON.stringify(body),
				signal: AbortSignal.timeout(120_000),
			});
			return { status: response.status, text: await response.text(), cookies: response.headers.getSetCookie() };
		};
		const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
		// From step 20: our made-up reviewer signs in with the code the dev server prints, then clicks.
		const reviewer = madeUpReviewer({ send, codeFor: (email) => codeInLog(serverLog, email), email: MADE_UP_REVIEWER.email, origin: BASE, sleep });
		const door: Door = {
			post: (path, body) => (path === "/review" ? reviewer.click(body) : send(path, body, {})),
			sleep,
			now: () => Date.now(),
		};
		const kept = [...records];
		for (const index of todo) {
			if (stopping) break;
			const spending = spendingOf(kept);
			if (!mayStartAnother(spending, options.capUsd)) {
				console.log(
					`Stopped before job ${index}: the jobs so far cost US$${spending.spentUsd.toFixed(4)}, and one more costing up to US$${spending.nextJobUsd.toFixed(4)} could pass the cap.`,
				);
				process.exitCode = 1;
				break;
			}
			// What this job may cost: the most one job may, or less if the cap is nearer.
			const budgetUsd = Math.min(MOST_PER_JOB_USD, options.capUsd - spending.spentUsd);
			const job = await madeUpJob(index);
			let record: JobRecord;
			try {
				record = await runJob(job, door, budgetUsd);
			} catch (error) {
				if (stopping) break;
				if (!(error instanceof NotMeasured)) throw error;
				console.log(`Stopped at job ${index} (${job.week}). ${error.message}`);
				console.log("It has no record, so the next npm run worker:jobs runs it again, from where its run was.");
				process.exitCode = 1;
				break;
			}
			// Stopped from outside meanwhile: no record, as the signal handler below says.
			if (stopping) break;
			appendFileSync(RESULTS, `${JSON.stringify(record)}\n`);
			const why = stopAfter(record, kept);
			kept.push(record);
			const totals = summarize([record]).all;
			console.log(
				`Job ${record.index} (${record.week}, ${weekKind(record)}): ${record.outcome} in ${record.seconds} s, ` +
					`${totals.calls} model calls, US$${cappedUsd(record.calls).toFixed(4)} with the fee` +
					`${record.problem ? `. ${record.problem}` : ""}`,
			);
			if (why) {
				console.log(`Stopped: ${why}`);
				process.exitCode = 1;
				break;
			}
		}
		printSummary(kept);
	} finally {
		await stopServer();
	}
}

function parseOptions(args: string[]): Options {
	const options: Options = { check: false, summary: false, jobs: JOB_COUNT, from: 0, capUsd: CAP_USD };
	for (let at = 0; at < args.length; at++) {
		const name = args[at];
		const value = () => {
			const next = args[++at];
			if (next === undefined || !/^\d+(\.\d+)?$/.test(next)) throw new Error(`${name} needs a number.`);
			return Number(next);
		};
		if (name === "--check") options.check = true;
		else if (name === "--summary") options.summary = true;
		else if (name === "--jobs") options.jobs = value();
		else if (name === "--from") options.from = value();
		else if (name === "--cap") options.capUsd = value();
		else throw new Error(`I don't know the option ${name}. The options are --check, --summary, --jobs, --from and --cap.`);
	}
	if (!Number.isInteger(options.jobs) || options.jobs < 1 || options.jobs > JOB_COUNT) throw new Error(`--jobs is 1 to ${JOB_COUNT}.`);
	if (!Number.isInteger(options.from) || options.from < 0 || options.from >= JOB_COUNT) throw new Error(`--from is 0 to ${JOB_COUNT - 1}.`);
	if (options.capUsd > CAP_USD) throw new Error(`--cap can't be above my cap, US$${CAP_USD}.`);
	return options;
}

function readRecords(): JobRecord[] {
	if (!existsSync(RESULTS)) return [];
	return readFileSync(RESULTS, "utf8")
		.split("\n")
		.filter((line) => line.trim() !== "")
		.map((line) => JSON.parse(line) as JobRecord);
}

// The Worker sends a release's instructions only if their SHA-256 is the one the release names, and
// it reads them from src/generated/prompts.json: so that file must be what npm run prompts writes
// from prompts/ (scripts/prompts.ts) now, or every job would fail at its first message.
function checkPrompts(): void {
	const folder = join(PRODUCT, "prompts");
	const files = readdirSync(folder)
		.filter((name) => name.endsWith(".md"))
		.sort();
	const expected = `${JSON.stringify(Object.fromEntries(files.map((name) => [`prompts/${name}`, readFileSync(join(folder, name), "utf8")])), null, "\t")}\n`;
	if (readFileSync(join(PRODUCT, "src", "generated", "prompts.json"), "utf8") !== expected) {
		throw new Error("src/generated/prompts.json isn't what npm run prompts writes from prompts/ now: run npm run prompts first, and check the release.");
	}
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

// The dev server answers, but isn't the one the cost run needs: no point waiting for it.
class NotTheCostRun extends Error {}

async function startServer(): Promise<void> {
	mkdirSync(STORAGE, { recursive: true });
	mkdirSync(join(PRODUCT, "results"), { recursive: true });
	const args = [
		"dev",
		"--",
		"--ip",
		"127.0.0.1",
		"--port",
		String(PORT),
		"--inspector-port",
		String(INSPECTOR_PORT),
		"--var",
		"MODEL_MODE:live",
		"--var",
		"JOBS_DOOR:open",
		// From step 20: sign-in codes printed in this server's log, for made-up addresses only, and the
		// page's address this server's own, so our made-up reviewer can sign in (jobs/reviewer.ts).
		"--var",
		"EMAIL_MODE:log",
		"--var",
		`AUTH_BASE_URL:${BASE}`,
		"--persist-to",
		STORAGE,
		"--show-interactive-dev-session",
		"false",
	];
	// Its own process group, so stopping it stops the dev server's own processes too.
	const child = spawn(join(BIN, "cf"), args, { cwd: PRODUCT, stdio: ["ignore", "pipe", "pipe"], detached: true });
	server = child;
	const keep = (chunk: unknown) => {
		serverLog = (serverLog + String(chunk)).slice(-20_000);
	};
	child.stdout?.on("data", keep);
	child.stderr?.on("data", keep);
	const deadline = Date.now() + 120_000;
	let lastAnswer = "nothing yet";
	while (Date.now() < deadline) {
		if (stopping) throw new Error("Stopped before any job started.");
		if (hasExited(child)) throw new Error(`The dev server stopped before it was ready:\n${tail(serverLog)}`);
		try {
			const response = await fetch(`${BASE}/jobs/health`, { signal: AbortSignal.timeout(2000) });
			lastAnswer = `${response.status}`;
			if (response.ok) {
				const health = (await response.json()) as { modelMode?: string; company?: string };
				if (health.modelMode !== "live") throw new NotTheCostRun("The dev server runs on the recorded test answers, not the live models.");
				if (health.company !== "demo-builder") throw new NotTheCostRun(`The cost run's door works for ${health.company}, not the made-up demo-builder.`);
				console.log(`The dev server is ready on port ${PORT}, on the live models, for the made-up demo-builder.`);
				return;
			}
		} catch (error) {
			// Anything else (no answer yet, or an answer too slow) is tried again.
			if (error instanceof NotTheCostRun) throw error;
		}
		await new Promise((resolve) => setTimeout(resolve, 1000));
	}
	throw new Error(`The dev server wasn't ready after two minutes (its health check last answered ${lastAnswer}):\n${tail(serverLog)}`);
}

// Stops the server once, however many times it is asked. Its storage stays, for the next run.
function stopServer(): Promise<void> {
	stopped ??= (async () => {
		const child = server;
		if (child === undefined || hasExited(child)) return;
		const exited = new Promise((resolve) => child.once("exit", resolve));
		// The whole group: cf, the dev server it started and the Workers runtime under it.
		signal(child, "SIGTERM");
		const timer = setTimeout(() => signal(child, "SIGKILL"), 10_000);
		await exited;
		clearTimeout(timer);
	})();
	return stopped;
}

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

const usd = (value: number) => `US$${value.toFixed(4)}`;
const tokens = (totals: Totals) =>
	`${totals.calls} calls, ${totals.input} in, ${totals.output} out, ${totals.cacheRead} cache read, ${totals.cacheWrite} cache write; ` +
	`${usd(totals.catalogUsd)} at pi-ai's catalog prices, ${usd(totals.publishedUsd)} at the published ones` +
	`${totals.failed ? `; ${totals.failed} failed` : ""}${totals.notReadings ? `; ${totals.notReadings} replies weren't readings` : ""}` +
	`${totals.longPrompts ? `; ${totals.longPrompts} prompts over 100,000 tokens` : ""}`;

function printSummary(records: readonly JobRecord[]): void {
	if (records.length === 0) {
		console.log("No job has run yet.");
		return;
	}
	const summary = summarize(records);
	const outcomes = new Map<string, number>();
	for (const record of records) outcomes.set(record.outcome, (outcomes.get(record.outcome) ?? 0) + 1);
	console.log(`\n${summary.jobs} jobs: ${[...outcomes].map(([outcome, count]) => `${count} ${outcome}`).join(", ")}.`);
	console.log(`The worker's turns: ${tokens(summary.worker)}.`);
	console.log(`The paper reader: ${tokens(summary.reader)}.`);
	console.log(
		`Per job whose run ended by itself (${summary.ended}), the larger estimate with Unified Billing's ${UNIFIED_BILLING_FEE * 100}% fee: ` +
			`mean ${usd(summary.perJobUsd.mean)}, median ${usd(summary.perJobUsd.median)}, from ${usd(summary.perJobUsd.min)} to ${usd(summary.perJobUsd.max)}. ` +
			`Total, every job: ${usd(spendingOf(records).spentUsd)}. One job may cost at most US$${MOST_PER_JOB_USD.toFixed(2)}.`,
	);
	const stopped = records.filter((record) => record.outcome === "not_finished");
	if (stopped.length > 0) console.log(`The runner stopped ${stopped.length} job${stopped.length === 1 ? "'s run" : "s' runs"}: ${stopped.map((record) => record.index).join(", ")}.`);
	const resumed = records.filter((record) => record.resumed);
	if (resumed.length > 0) {
		console.log(
			`${resumed.length} job${resumed.length === 1 ? " was" : "s were"} stopped before being measured, then went on (${resumed.map((record) => record.index).join(", ")}): ` +
				"a model call under way at a stop isn't counted.",
		);
	}
}

// Stopped from outside (Ctrl-C, or its Terminal window closed), it finishes no new job and stops
// the server. The job running then has no record, so the next run runs it again, from the same
// storage: its uploads and its message, sent before, are never sent twice.
for (const name of ["SIGINT", "SIGTERM", "SIGHUP"] as const) {
	process.on(name, () => {
		if (stopping) return;
		stopping = true;
		console.error("Stopping the dev server...");
		void stopServer().finally(() => process.exit(130));
	});
}
process.once("exit", () => {
	if (server !== undefined) signal(server, "SIGTERM");
});

main().catch((error: unknown) => {
	console.error(error instanceof Error ? error.message : error);
	process.exitCode = 1;
});
