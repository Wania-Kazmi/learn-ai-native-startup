// A week's check as a job an AI app follows by itself (docs/long-work.md; spec.md, section 16): MCP's Tasks, revision
// 2026-07-28. My co-founder's draft of 2 January 2027.
//
// - Only an app that says it knows jobs gets one. Every other gets the same in words, and get_job_status.
// - A job's ID opens nothing in any company but its own (./seal.ts): there, as everywhere, a made-up job and another
//   company's get the same answer.
// - Nothing is ever asked through a job, so an answer to one is only acknowledged. So is a stop: the chat stops
//   following it, and the week's check goes on, as its question said it would.
import { MissingRequiredClientCapabilityError, ProtocolError, ProtocolErrorCode } from "@modelcontextprotocol/server";
import { resultOf } from "../tools/long-work";
import type { PersonAnswer } from "../tools/for-people";
import { askAgainAfterMs, type Job } from "./job";
import { type App, type Fields, type Serve, TASKS } from "./protocol";

// A job as MCP has it.
export function taskOf(job: Job): Fields {
	return {
		taskId: job.handle,
		status: job.status,
		statusMessage: job.stands,
		createdAt: job.startedAt,
		lastUpdatedAt: job.updatedAt,
		// Kept as long as the week's records are.
		ttlMs: null,
		...(job.status === "working" ? { pollIntervalMs: askAgainAfterMs(job, Date.now()) } : {}),
	};
}

export function serveTasks(serve: Serve, find: (handle: string) => Promise<Job | undefined>, asResult: (answer: PersonAnswer) => Fields): void {
	const jobIn = async ({ taskId }: Fields, app: App): Promise<Job> => {
		if (!app.tasks) throw new MissingRequiredClientCapabilityError({ requiredCapabilities: { extensions: { [TASKS]: {} } } }, "This needs an AI app that says it knows Tasks.");
		const job = typeof taskId === "string" ? await find(taskId) : undefined;
		if (job === undefined) throw new ProtocolError(ProtocolErrorCode.InvalidParams, "Task not found");
		return job;
	};
	serve("tasks/get", async (params, app) => {
		const job = await jobIn(params, app);
		return { resultType: "complete", ...taskOf(job), ...(job.status === "completed" ? { result: { resultType: "complete", ...asResult(resultOf(job)) } } : {}) };
	});
	for (const method of ["tasks/update", "tasks/cancel"]) {
		serve(method, async (params, app) => {
			await jobIn(params, app);
			return { resultType: "complete" };
		});
	}
}
