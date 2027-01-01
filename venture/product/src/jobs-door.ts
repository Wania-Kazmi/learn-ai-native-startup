// The cost run's door (step 18, instruction 5): how npm run worker:jobs runs fifty made-up weeks
// through a local dev server on my Mac, to measure what a job costs. It stays shut unless that dev
// server opens it (JOBS_DOOR=open, which only jobs/run.ts and jobs/week-run.ts set). Open, it still
// answers only requests made to this computer, never a web page's, and works only for the made-up
// builder demo-builder, in the made-up weeks of jobs/made-up.ts, uploading as that builder. The
// customer door, with sign-in, is step 20's.
//
// It does what a builder and I would do, nothing more: upload a week's bank export and papers, send
// the worker a message, look at the run, its approvals and what its model calls used, and stop a run
// that runs too long or costs too much. Our reviewer's click still goes through the review page
// (/review), with the token of the approval's signed link, as a person's click would.
//
// From step 19 (instruction 5), the same door runs one week's process for real (jobs/week-run.ts):
// for the made-up company demo-process, in the made-up week of data/week-2026-W51.csv only, as its
// builder. It uploads the export, says "I've sent everything", answers each question, and shows
// where the process is. With the recorded models, it also queues their answers for the process's two
// checks, which only the recorded models take.
import { exports } from "cloudflare:workers";
import { fauxAssistantMessage, fauxToolCall } from "@earendil-works/pi-ai/providers/faux";
import { z } from "zod";
import { recordedPi } from "./recorded";
import { MAX_PAPER_BYTES } from "./week/media";
import { weekObjectName } from "./week-worker";
import { NEAR_THE_DATABASE } from "./where";

const LOCAL_HOSTS = new Set(["127.0.0.1", "localhost", "[::1]"]);

// The made-up builder, and its builder's principal (scripts/seed-demo-builder.sql).
export const JOBS_COMPANY = "demo-builder";
export const JOBS_BUILDER = "builder:demo";

// Step 19's run of one week's process: its made-up company (scripts/seed-demo-builder.sql), with the
// same made-up builder, and its one made-up week.
export const PROCESS_COMPANY = "demo-process";
export const PROCESS_WEEK = "2026-W51";

// What the recorded models answer in the process's two checks: check the week, then say so. The
// model reads; only the Workflow sends the week back (spec.md, section 11.4).
export const PROCESS_SAYS = [
	"Checked. No admitted rule fills a field yet, so every field waits as a question for the builder.",
	"Checked again, after the builder's answers. The questions still open go to our reviewer.",
] as const;

// The fifty made-up jobs' weeks: 2025-W01 to 2025-W50. No other week of the made-up builder.
const Week = z.string().regex(/^2025-W(0[1-9]|[1-4]\d|50)$/, "The week must be one of the made-up jobs' weeks, 2025-W01 to 2025-W50.");
const OperationId = z.string().regex(/^[\w.:-]{1,100}$/, "An operation ID is 1 to 100 letters, digits or . _ : -");
const FileName = z.string().regex(/^[\w.-]{1,100}$/, "A file name is 1 to 100 letters, digits or . _ -");

const Routes = {
	"/jobs/week": z.strictObject({ week: Week, csv: z.string().min(1).max(100_000), fileName: FileName, operationId: OperationId }),
	"/jobs/paper": z.strictObject({
		week: Week,
		// Base64 of at most the largest paper, plus one byte, so the tool itself refuses a paper that
		// is too big, as it would a builder's.
		fileBase64: z.base64().max(Math.ceil((MAX_PAPER_BYTES + 1) / 3) * 4),
		fileName: FileName,
		operationId: OperationId,
	}),
	"/jobs/start": z.strictObject({
		week: Week,
		text: z
			.string()
			.max(2000)
			.refine((text) => text.trim() !== "", "The message is empty."),
		operationId: OperationId,
	}),
	"/jobs/state": z.strictObject({ week: Week, operationId: OperationId }),
	"/jobs/result": z.strictObject({ week: Week, operationId: OperationId }),
	"/jobs/usage": z.strictObject({ week: Week }),
	"/jobs/stop": z.strictObject({ week: Week, operationId: OperationId }),
	"/jobs/process/week": z.strictObject({ week: z.literal(PROCESS_WEEK), csv: z.string().min(1).max(100_000), fileName: FileName, operationId: OperationId }),
	"/jobs/process/recorded": z.strictObject({ week: z.literal(PROCESS_WEEK) }),
	"/jobs/process/sent-everything": z.strictObject({ week: z.literal(PROCESS_WEEK), operationId: OperationId }),
	"/jobs/process/questions": z.strictObject({ week: z.literal(PROCESS_WEEK) }),
	// The answer itself is checked by record_answer, as a builder's is.
	"/jobs/process/answer": z.strictObject({
		week: z.literal(PROCESS_WEEK),
		question: z.string().min(1).max(200),
		words: z.string().max(500).optional(),
		notSure: z.literal(true).optional(),
		operationId: OperationId,
	}),
	"/jobs/process/state": z.strictObject({ week: z.literal(PROCESS_WEEK) }),
} as const;

type Route = keyof typeof Routes;
const isRoute = (path: string): path is Route => Object.hasOwn(Routes, path);

// A response if the request is the cost run's, or undefined, for the Worker's usual "Not found".
export async function jobsDoor(request: Request, env: Env): Promise<Response | undefined> {
	if (env.JOBS_DOOR !== "open") return undefined;
	const url = new URL(request.url);
	if (!LOCAL_HOSTS.has(url.hostname)) return undefined;
	if (url.pathname !== "/jobs/health" && !isRoute(url.pathname)) return undefined;
	// A browser names the page a request comes from. The runner asks from Node, which names none, so
	// a web page open while the jobs run can't spend model money or write through the door.
	if (request.headers.has("origin")) return new Response("The cost run's door takes no request from a web page.", { status: 403 });
	// The health check says whether the models are the live ones or the recorded test answers, so
	// the runner can check before it starts anything.
	if (url.pathname === "/jobs/health") return Response.json({ modelMode: env.MODEL_MODE, company: JOBS_COMPANY });
	if (request.method !== "POST") return new Response("Ask with POST.", { status: 405, headers: { allow: "POST" } });
	if (!(request.headers.get("content-type") ?? "").startsWith("application/json")) {
		return new Response("Send the request as JSON.", { status: 415 });
	}
	let body: unknown;
	try {
		body = await request.json();
	} catch {
		return new Response("The body isn't JSON.", { status: 400 });
	}
	const path = url.pathname as Route;
	const worker = (week: string) => exports.WeekWorker.getByName(weekObjectName(JOBS_COMPANY, week), NEAR_THE_DATABASE);
	const process = () => exports.WeekWorker.getByName(weekObjectName(PROCESS_COMPANY, PROCESS_WEEK), NEAR_THE_DATABASE);
	switch (path) {
		case "/jobs/week": {
			const parsed = Routes[path].safeParse(body);
			if (!parsed.success) return refused(parsed.error);
			const { week, csv, fileName, operationId } = parsed.data;
			return Response.json(await worker(week).importWeek(JOBS_BUILDER, csv, fileName, operationId));
		}
		case "/jobs/paper": {
			const parsed = Routes[path].safeParse(body);
			if (!parsed.success) return refused(parsed.error);
			const { week, fileBase64, fileName, operationId } = parsed.data;
			return Response.json(await worker(week).addPaper(JOBS_BUILDER, bytesOf(fileBase64), fileName, operationId));
		}
		case "/jobs/start": {
			const parsed = Routes[path].safeParse(body);
			if (!parsed.success) return refused(parsed.error);
			const { week, text, operationId } = parsed.data;
			return Response.json(await worker(week).start(text, operationId));
		}
		case "/jobs/state": {
			const parsed = Routes[path].safeParse(body);
			if (!parsed.success) return refused(parsed.error);
			const { week, operationId } = parsed.data;
			const desk = worker(week);
			return Response.json({ running: await desk.running(operationId), approvals: await desk.approvals() });
		}
		case "/jobs/result": {
			const parsed = Routes[path].safeParse(body);
			if (!parsed.success) return refused(parsed.error);
			const { week, operationId } = parsed.data;
			return Response.json(await worker(week).result(operationId));
		}
		case "/jobs/usage": {
			const parsed = Routes[path].safeParse(body);
			if (!parsed.success) return refused(parsed.error);
			return Response.json({ calls: await worker(parsed.data.week).usage() });
		}
		case "/jobs/stop": {
			const parsed = Routes[path].safeParse(body);
			if (!parsed.success) return refused(parsed.error);
			const { week, operationId } = parsed.data;
			return Response.json({ stopped: await worker(week).stop(operationId) });
		}
		case "/jobs/process/week": {
			const parsed = Routes[path].safeParse(body);
			if (!parsed.success) return refused(parsed.error);
			const { csv, fileName, operationId } = parsed.data;
			return Response.json(await process().importWeek(JOBS_BUILDER, csv, fileName, operationId));
		}
		case "/jobs/process/recorded": {
			const parsed = Routes[path].safeParse(body);
			if (!parsed.success) return refused(parsed.error);
			if (env.MODEL_MODE !== "recorded") return new Response("The dev server runs on the live models, so there are no recorded answers to queue.", { status: 409 });
			recordedPi.setResponses(
				PROCESS_SAYS.flatMap((says) => [fauxAssistantMessage([fauxToolCall("check_week", {})], { stopReason: "toolUse" }), fauxAssistantMessage(says)]),
			);
			return Response.json({ queued: PROCESS_SAYS.length * 2 });
		}
		case "/jobs/process/sent-everything": {
			const parsed = Routes[path].safeParse(body);
			if (!parsed.success) return refused(parsed.error);
			return Response.json(await process().sentEverything(JOBS_BUILDER, parsed.data.operationId));
		}
		case "/jobs/process/questions": {
			const parsed = Routes[path].safeParse(body);
			if (!parsed.success) return refused(parsed.error);
			return Response.json({ questions: await process().builderQuestions() });
		}
		case "/jobs/process/answer": {
			const parsed = Routes[path].safeParse(body);
			if (!parsed.success) return refused(parsed.error);
			const { question, words, notSure, operationId } = parsed.data;
			return Response.json(
				await process().answer(JOBS_BUILDER, { question, ...(words === undefined ? {} : { words }), ...(notSure === undefined ? {} : { notSure }) }, operationId),
			);
		}
		case "/jobs/process/state": {
			const parsed = Routes[path].safeParse(body);
			if (!parsed.success) return refused(parsed.error);
			const desk = process();
			const id = (await desk.processState())?.id;
			const workflow =
				id == null
					? null
					: await exports.WeekCheck.get(id)
							.then((instance) => instance.status())
							.catch(() => null);
			// Read after the Workflow's status: a finished Workflow recorded its end before it finished, so the
			// two never disagree about it.
			const record = await desk.processState();
			return Response.json({ process: record ?? null, workflow, approvals: await desk.approvals(), told: await desk.told(), questions: (await desk.builderQuestions()).length });
		}
	}
}

// The schema has already checked that it is base64.
function bytesOf(base64: string): Uint8Array {
	const binary = atob(base64);
	const bytes = new Uint8Array(binary.length);
	for (let at = 0; at < binary.length; at++) bytes[at] = binary.charCodeAt(at);
	return bytes;
}

function refused(error: z.ZodError): Response {
	return new Response(z.prettifyError(error), { status: 400 });
}
