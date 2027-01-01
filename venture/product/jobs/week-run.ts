// npm run week:run (step 19, instruction 5): runs one week's process for real, for the made-up
// company demo-process (scripts/seed-demo-builder.sql), in the made-up week of
// data/week-2026-W51.csv, through a local dev server of the Worker, with the cost run's door open
// (src/jobs-door.ts). The records are on Neon's dev branch; the Workflow, its waits and events, the
// Queue and the papers bucket are the dev server's own local ones, kept in .wrangler/week-run-state
// (git-ignored), so a stopped run goes on where it was.
//
//   npm run week:run                  uploads the export, says "I've sent everything", answers
//                                     each question as the made-up builder, and stops when the
//                                     week waits for our reviewer
//   npm run week:run -- --approve     approves the week as our reviewer, through the review page
//                                     with the signed link's token, as a click would; waits for the
//                                     week to go back; then saves the Workflow's step history as
//                                     workflow.png in step 19's folder
//   npm run week:run -- --reject      the same, but rejects the week
//   npm run week:run -- --history     only saves the step history again
//
// The models are the recorded ones (src/recorded.ts), which cost nothing, unless --live is given:
// then they are the live ones, which cost money, so my co-founder runs it only after my yes. Every
// write goes to Neon's dev branch, and each upload, answer and click has its own operation ID, so a
// command run again does nothing twice.
import { type ChildProcess, spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { codeInLog, MADE_UP_REVIEWER, madeUpReviewer, type Send } from "./reviewer.ts";

const PRODUCT = fileURLToPath(new URL("..", import.meta.url));
const BIN = join(PRODUCT, "node_modules", ".bin");
const STORAGE = join(PRODUCT, ".wrangler", "week-run-state");
const RESULTS = join(PRODUCT, "results", "week-run");
const STEP_FOLDER = join(PRODUCT, "..", "..", "step-19-workers-delegate-workflows-execute");
const PICTURE = join(STEP_FOLDER, "workflow.png");
const EXPORT = join(PRODUCT, "data", "week-2026-W51.csv");
// Not the eval's ports (8787, 8788, 9230, 9231) nor the cost run's (8789, 9232).
const PORT = 8790;
const INSPECTOR_PORT = 9233;
const BASE = `http://127.0.0.1:${PORT}`;
const WEEK = "2026-W51";
// This computer's name for it (cloudflare.config.ts).
const WORKFLOW = "week-check-local";
const ENDED = ["sent-back", "rejected", "review-expired", "blocked", "changed", "stopped", "over-budget", "outcome-unknown", "failed"];
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

type Mode = "start" | "approve" | "reject" | "history";

interface Options {
	mode: Mode;
	live: boolean;
}

interface RunState {
	process: { id: string | null; state: string; run: number; answersAwaitedAt: number | null } | null;
	workflow: { status: string; output?: unknown; error?: unknown } | null;
	approvals: { id: string; status: string; link: string; expiresAt: number }[];
	told: { process: string; state: string; words: string }[];
	questions: number;
}

let server: ChildProcess | undefined;
let serverLog = "";
let stopped: Promise<void> | undefined;

async function main(): Promise<void> {
	const options = parseOptions(process.argv.slice(2));
	if (!existsSync(join(PRODUCT, "src", "generated", "prompts.json"))) throw new Error("src/generated/prompts.json is missing: run npm run prompts first.");
	if (await answers()) throw new Error(`Something already answers on port ${PORT}: stop it first.`);
	mkdirSync(RESULTS, { recursive: true });
	// The step history is read from the running dev server, so it is saved before the server stops.
	if (options.mode === "history") {
		await withServer(options, async () => saveHistory(await state()));
		return;
	}
	await withServer(options, async () => {
		const after = options.mode === "start" ? await runToReview(options) : await decide(options.mode === "approve" ? "approve" : "reject");
		if (after !== undefined && options.mode !== "start") await saveHistory(after);
	});
}

// Runs the week until it waits for our reviewer: the export, "I've sent everything", the builder's
// answers. Whatever already happened is skipped.
async function runToReview(options: Options): Promise<undefined> {
	const before = await state();
	if (before.process !== null && ENDED.includes(before.process.state)) {
		console.log(`The week's process has already ended: ${before.process.state}. A second run is a person's choice, so this one starts nothing.`);
		if (before.process.state !== "sent-back") process.exitCode = 1;
		return undefined;
	}
	if (waitingApproval(before) !== undefined) {
		console.log("The week already waits for our reviewer. To approve it as our reviewer: npm run week:run -- --approve");
		return undefined;
	}
	if (!options.live) console.log(`Recorded model answers queued: ${(await post<{ queued: number }>("/jobs/process/recorded", { week: WEEK })).queued}.`);
	const csv = readFileSync(EXPORT, "utf8");
	const imported = await post<{ status: string }>("/jobs/process/week", { week: WEEK, csv, fileName: "week-2026-W51.csv", operationId: "week-run-import" });
	console.log(`The week's export: ${imported.status}.`);
	const sent = await post<{ status: string; start?: { status: string; process?: string; reason?: string } }>("/jobs/process/sent-everything", {
		week: WEEK,
		operationId: "week-run-sent",
	});
	console.log(`"I've sent everything": ${sent.status}; the week's process: ${sent.start?.status ?? "?"}${sent.start?.process ? ` (${sent.start.process})` : ""}.`);

	// The builder's questions are answered once the process waits for them, so the last answer is the
	// one that wakes it, as on the builder's page (spec.md, section 12.1).
	const asked = await waitFor(
		"the process to wait for the builder's answers",
		(now) => (now.process?.answersAwaitedAt ?? null) !== null || waitingApproval(now) !== undefined || ended(now),
	);
	if (ended(asked)) return failed(asked);
	const { questions } = await post<{ questions: { id: string; reason: string }[] }>("/jobs/process/questions", { week: WEEK });
	console.log(`The builder has ${questions.length} questions to answer; answering each as the made-up builder.`);
	for (const [at, question] of questions.entries()) {
		const answer = await post<{ status: string; reason?: string; wakes?: boolean }>("/jobs/process/answer", {
			week: WEEK,
			question: question.id,
			words: `Made-up answer ${at + 1} for step 19's run: not a real builder's words.`,
			operationId: `week-run-${question.id}`,
		});
		if (answer.status !== "recorded") throw new Error(`The answer to ${question.id} wasn't recorded: ${answer.reason ?? answer.status}.`);
		if (answer.wakes === true) console.log(`The last answer, ${question.id}, woke the week's process.`);
	}

	const waiting = await waitFor("our reviewer's approval", (now) => waitingApproval(now) !== undefined || ended(now));
	if (ended(waiting)) return failed(waiting);
	console.log("The week waits for our reviewer. To approve it as our reviewer: npm run week:run -- --approve");
	console.log("(or, to reject it: npm run week:run -- --reject). The link works for 24 hours.");
	return undefined;
}

// Our reviewer's click, through the review page with the link's token, then the week's end.
async function decide(decision: "approve" | "reject"): Promise<RunState | undefined> {
	const wanted = decision === "approve" ? "sent-back" : "rejected";
	const before = await state();
	const approval = waitingApproval(before);
	if (approval === undefined) {
		if (before.process !== null && ENDED.includes(before.process.state)) {
			console.log(`The week's process has already ended: ${before.process.state}.`);
			if (before.process.state !== wanted) process.exitCode = 1;
			return before;
		}
		// Decided by an earlier command that was stopped before the week's process ended.
		const review = before.approvals.at(-1)?.status;
		if (review === "approved" || review === "rejected") {
			console.log(`Our reviewer already ${review} the week. Waiting for its process to end.`);
			return theEnd(wanted);
		}
		console.log("No approval waits for our reviewer yet: run npm run week:run first.");
		process.exitCode = 1;
		return undefined;
	}
	const token = new URL(approval.link, BASE).searchParams.get("token") ?? "";
	const reason = decision === "approve" ? "Made-up approval for step 19's run." : "Made-up rejection for step 19's run.";
	// From step 20: our made-up reviewer signs in with the code this dev server prints, then clicks.
	const send: Send = async (path, body, headers) => {
		const response = await fetch(`${BASE}${path}`, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: JSON.stringify(body) });
		return { status: response.status, text: await response.text(), cookies: response.headers.getSetCookie() };
	};
	const reviewer = madeUpReviewer({
		send,
		codeFor: (email) => codeInLog(serverLog, email),
		email: MADE_UP_REVIEWER.email,
		origin: BASE,
		sleep: (ms) => new Promise<void>((resolve) => setTimeout(resolve, ms)),
	});
	const response = await reviewer.click({ token, decision, reason });
	console.log(`Our reviewer's ${decision === "approve" ? "approval" : "rejection"}: ${response.status} ${response.text}`);
	if (response.status !== 200) {
		process.exitCode = 1;
		return undefined;
	}
	return theEnd(wanted);
}

async function theEnd(wanted: "sent-back" | "rejected"): Promise<RunState> {
	const after = await waitFor("the week's process to end", (now) => ended(now) || now.workflow?.status === "complete" || now.workflow?.status === "errored");
	report(after);
	if (after.process?.state !== wanted) process.exitCode = 1;
	return after;
}

// The week ended before it waited for our reviewer here. It went back only when an earlier command's
// approval reached it first, which is no failure.
function failed(now: RunState): undefined {
	if (now.process?.state !== "sent-back") process.exitCode = 1;
	return report(now);
}

function report(now: RunState): undefined {
	console.log(`The week's process: ${now.process?.state ?? "none"}; its Workflow: ${now.workflow?.status ?? "none"}.`);
	for (const told of now.told) console.log(`- The conversation was told: ${told.state}. ${told.words}`);
	return undefined;
}

// --- The step history, as workflow.png -------------------------------------------------------------

async function saveHistory(now: RunState): Promise<void> {
	const id = now.process?.id;
	if (!id) {
		console.log("The week's process has no Workflow yet, so there is no step history to save.");
		process.exitCode = 1;
		return;
	}
	// From the dev server itself: `wrangler workflows instances describe --local` asks the dev session
	// on its port, and --json gives the API's own answer. (`cf workflows instances get --local` reads
	// the CLI's own simulation of the account, which doesn't see the dev server's Workflows.)
	const output = await run(join(BIN, "wrangler"), ["workflows", "instances", "describe", WORKFLOW, id, "--local", "--port", String(PORT), "--json"], 120_000);
	const text = jsonIn(output) ?? output;
	writeFileSync(join(RESULTS, "history.json"), text);
	const failed = errorOf(text);
	if (failed !== undefined) throw new Error(`The step history couldn't be read: ${failed}`);
	const html = historyPage(id, text, now.approvals.at(-1)?.status);
	const page = join(RESULTS, "history.html");
	writeFileSync(page, html.page);
	await picture(page, html.height);
	console.log(`The step history is saved as ${PICTURE} (and as text in results/week-run/history.json).`);
}

interface Step {
	name?: string;
	type?: string;
	start?: string | number | null;
	end?: string | number | null;
	success?: boolean | null;
	finished?: boolean | null;
	attempts?: unknown[];
	output?: unknown;
}

// What our reviewer did is said from the week's own record. This command can't tell which models checked
// the week: an earlier one did that.
function historyPage(id: string, text: string, review: string | undefined): { page: string; height: number } {
	const click = review === "approved" ? "approval" : review === "rejected" ? "rejection" : undefined;
	let instance: { status?: string; start?: string; end?: string; steps?: Step[]; output?: unknown } | undefined;
	try {
		const parsed = JSON.parse(text) as { result?: unknown };
		instance = (parsed.result ?? parsed) as typeof instance;
	} catch {
		instance = undefined;
	}
	const steps = instance?.steps ?? [];
	const rows = steps
		.map((step, at) => {
			const ok = step.success ?? step.finished;
			return `<tr><td class="n">${at + 1}</td><td>${escape(step.name ?? step.type ?? "")}</td><td>${escape(kindOf(step.type))}</td><td>${escape(when(step.start))}</td><td>${escape(took(step.start, step.end))}</td><td class="n">${step.attempts?.length ?? ""}</td><td class="${ok === false ? "bad" : "ok"}">${ok === false ? "failed" : ok === true ? "done" : "—"}</td><td class="out">${escape(short(step.output))}</td></tr>`;
		})
		.join("");
	const body =
		instance === undefined
			? `<pre>${escape(text)}</pre>`
			: `<table><thead><tr><th>#</th><th>Step</th><th>Kind</th><th>Started (UTC)</th><th>Took</th><th>Tries</th><th>Result</th><th>Saved result</th></tr></thead><tbody>${rows}</tbody></table>`;
	const page = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
body{margin:0;padding:28px 32px;font:15px/1.45 -apple-system,"Helvetica Neue",Arial,sans-serif;color:#1d2433;background:#fff}
h1{font-size:22px;margin:0 0 4px}p{margin:0 0 14px;color:#4a5468}
table{border-collapse:collapse;width:100%}th,td{padding:7px 9px;border-bottom:1px solid #e3e6ec;text-align:left;vertical-align:top}
th{font-size:13px;color:#4a5468;font-weight:600}td.n{text-align:right;font-variant-numeric:tabular-nums}
td.ok{color:#1d6b3a;font-weight:600}td.bad{color:#a32020;font-weight:600}td.out{font:12px/1.4 ui-monospace,Menlo,monospace;color:#4a5468;max-width:420px;word-break:break-all}
.foot{margin-top:14px;font-size:13px;color:#4a5468}
</style></head><body>
<h1>Step 19: one week's process, run for real</h1>
<p>Workflow <b>${WORKFLOW}</b>, instance <b>${escape(id)}</b>: ${escape(instance?.status ?? "see below")}${instance?.start ? `, from ${escape(when(instance.start))} to ${escape(when(instance.end ?? null))} (UTC)` : ""}.</p>
${body}
<p class="foot">Made-up company demo-process, made-up week ${WEEK}, made-up answers; records on Neon's dev branch; the Workflow ran in the local dev server, on the recorded models unless the run was started with --live.${click === undefined ? "" : ` Our reviewer's ${click} came through the review page, with the signed link's token.`} Cloudflare adds "-1" to each step's name: the first step of that name. For a wait, "Took" is how long it waited for its event.</p>
</body></html>`;
	// Each row is as tall as its saved result's lines (about 56 characters fit on one), so the whole
	// table and its note fit in the picture.
	const tall = steps.reduce((sum, step) => sum + 21 + 17 * Math.max(1, Math.ceil(short(step.output).length / 56)), 0);
	return { page, height: 260 + Math.max(tall, 160) };
}

// The CLI's own error, when it answers with one instead of the instance.
// The JSON in a command's output, if any: the text from its first "{" to its last "}".
function jsonIn(output: string): string | undefined {
	const start = output.indexOf("{");
	const end = output.lastIndexOf("}");
	if (start < 0 || end <= start) return undefined;
	const text = output.slice(start, end + 1);
	try {
		JSON.parse(text);
		return text;
	} catch {
		return undefined;
	}
}

function errorOf(text: string): string | undefined {
	try {
		const parsed = JSON.parse(text) as { error?: { message?: string } };
		return parsed.error === undefined ? undefined : (parsed.error.message ?? JSON.stringify(parsed.error));
	} catch {
		return undefined;
	}
}

const kindOf = (type: string | undefined) => (type === "step" ? "step.do" : type === "waitForEvent" ? "waitForEvent" : type === "sleep" ? "sleep" : (type ?? ""));

function when(value: string | number | null | undefined): string {
	if (value === null || value === undefined || value === "") return "";
	const date = new Date(value);
	return Number.isNaN(date.getTime()) ? String(value) : date.toISOString().replace("T", " ").slice(0, 19);
}

function took(start: string | number | null | undefined, end: string | number | null | undefined): string {
	if (!start || !end) return "";
	const ms = new Date(end).getTime() - new Date(start).getTime();
	if (Number.isNaN(ms)) return "";
	return ms < 1000 ? `${ms} ms` : ms < 120_000 ? `${(ms / 1000).toFixed(1)} s` : `${Math.round(ms / 60_000)} min`;
}

function short(value: unknown): string {
	if (value === undefined || value === null) return "";
	const text = typeof value === "string" ? value : JSON.stringify(value);
	return text.length > 140 ? `${text.slice(0, 139)}…` : text;
}

function escape(text: string): string {
	return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

// The page as a picture: Chrome without a window, in a profile of its own that is removed after, so
// the picture is the page's own size; Quick Look if Chrome isn't installed.
async function picture(page: string, height: number): Promise<void> {
	if (existsSync(CHROME)) {
		const profile = mkdtempSync(join(tmpdir(), "week-run-chrome-"));
		try {
			rmSync(PICTURE, { force: true });
			await run(
				CHROME,
				[
					"--headless=new",
					"--disable-gpu",
					"--hide-scrollbars",
					"--no-first-run",
					"--no-default-browser-check",
					`--user-data-dir=${profile}`,
					`--window-size=1400,${height}`,
					`--screenshot=${PICTURE}`,
					pathToFileURL(page).href,
				],
				60_000,
				written(PICTURE),
			);
		} finally {
			rmSync(profile, { recursive: true, force: true });
		}
		if (existsSync(PICTURE)) return;
	}
	await run("/usr/bin/qlmanage", ["-t", "-s", "1400", "-o", RESULTS, page], 60_000);
	writeFileSync(PICTURE, readFileSync(join(RESULTS, "history.html.png")));
}

// Whether a file is there and has stopped growing since the last look, for a program that doesn't
// stop by itself once it has written it.
function written(path: string): () => boolean {
	let last = -1;
	return () => {
		if (!existsSync(path)) return false;
		const size = statSync(path).size;
		const same = size > 0 && size === last;
		last = size;
		return same;
	};
}

// --- The dev server ------------------------------------------------------------------------------

async function withServer<T>(options: Options, work: () => Promise<T>): Promise<T> {
	await startServer(options.live);
	try {
		return await work();
	} finally {
		await stopServer();
	}
}

async function startServer(live: boolean): Promise<void> {
	mkdirSync(STORAGE, { recursive: true });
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
		`MODEL_MODE:${live ? "live" : "recorded"}`,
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
	while (Date.now() < deadline) {
		if (hasExited(child)) throw new Error(`The dev server stopped before it was ready:\n${tail(serverLog)}`);
		try {
			const response = await fetch(`${BASE}/jobs/health`, { signal: AbortSignal.timeout(2000) });
			if (response.ok) {
				const health = (await response.json()) as { modelMode?: string };
				const wanted = live ? "live" : "recorded";
				if (health.modelMode !== wanted) throw new Error(`The dev server runs on the ${health.modelMode} models, not the ${wanted} ones.`);
				console.log(`The dev server is ready on port ${PORT}, on the ${wanted} models.`);
				return;
			}
		} catch (error) {
			if (error instanceof Error && error.message.startsWith("The dev server runs")) throw error;
		}
		await sleep(1000);
	}
	throw new Error(`The dev server wasn't ready after two minutes:\n${tail(serverLog)}`);
}

// Stops the server once, however many times it is asked. Its storage stays, for the next command.
function stopServer(): Promise<void> {
	stopped ??= (async () => {
		const child = server;
		if (child === undefined || hasExited(child)) return;
		const exited = new Promise((resolve) => child.once("exit", resolve));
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

async function answers(): Promise<boolean> {
	try {
		await fetch(`${BASE}/jobs/health`, { signal: AbortSignal.timeout(1000) });
		return true;
	} catch {
		return false;
	}
}

// --- Asking the door -----------------------------------------------------------------------------

async function post<T>(path: string, body: unknown): Promise<T> {
	const response = await fetch(`${BASE}${path}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
	const text = await response.text();
	if (!response.ok) throw new Error(`${path} answered ${response.status}: ${text}`);
	return JSON.parse(text) as T;
}

const state = () => post<RunState>("/jobs/process/state", { week: WEEK });

const waitingApproval = (now: RunState) => now.approvals.find((approval) => approval.status === "waiting");

const ended = (now: RunState) => now.process !== null && ENDED.includes(now.process.state);

async function waitFor(what: string, done: (now: RunState) => boolean, ms = 600_000): Promise<RunState> {
	const deadline = Date.now() + ms;
	for (;;) {
		const now = await state();
		if (done(now)) return now;
		if (now.workflow?.status === "errored") throw new Error(`The week's Workflow stopped with an error while waiting for ${what}: ${JSON.stringify(now.workflow.error ?? null)}`);
		if (Date.now() > deadline) throw new Error(`Timed out waiting for ${what}. The week's process: ${now.process?.state ?? "none"}; its Workflow: ${now.workflow?.status ?? "none"}.`);
		if (hasExited(server!)) throw new Error(`The dev server stopped while waiting for ${what}:\n${tail(serverLog)}`);
		await sleep(1000);
	}
}

// --- Small helpers -------------------------------------------------------------------------------

function run(command: string, args: string[], ms: number, enough?: () => boolean): Promise<string> {
	return new Promise((resolve, reject) => {
		const child = spawn(command, args, { cwd: PRODUCT, stdio: ["ignore", "pipe", "pipe"] });
		let out = "";
		let err = "";
		child.stdout?.on("data", (chunk) => (out += String(chunk)));
		child.stderr?.on("data", (chunk) => (err += String(chunk)));
		const poll = enough === undefined ? undefined : setInterval(() => enough() && child.kill("SIGTERM"), 500);
		const timer = setTimeout(() => child.kill("SIGKILL"), ms);
		child.once("exit", (code) => {
			clearTimeout(timer);
			if (poll !== undefined) clearInterval(poll);
			if (code === 0 || (enough !== undefined && existsSync(PICTURE))) resolve(out);
			else reject(new Error(`${command.split("/").pop()} ${args.slice(0, 3).join(" ")} failed (${code}):\n${tail(err || out)}`));
		});
	});
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function tail(text: string): string {
	return text.split("\n").slice(-30).join("\n");
}

function parseOptions(args: string[]): Options {
	let mode: Mode = "start";
	let live = false;
	for (const arg of args) {
		if (arg === "--live") live = true;
		else if (arg === "--approve" || arg === "--reject" || arg === "--history") {
			if (mode !== "start") throw new Error("Give one of --approve, --reject and --history.");
			mode = arg.slice(2) as Mode;
		} else throw new Error(`Unknown option ${arg}. Options: --approve, --reject, --history, --live.`);
	}
	return { mode, live };
}

// Stopped from outside (Ctrl-C, or its Terminal window closed), it stops the server too: left running, its
// door would stay open and hold the port.
let stopping = false;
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

main().catch(async (error) => {
	console.error(error instanceof Error ? error.message : error);
	await stopServer();
	process.exitCode = 1;
});
