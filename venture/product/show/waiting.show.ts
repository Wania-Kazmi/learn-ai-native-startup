// Shows a week's worker while it waits for our reviewer (step 18, instruction 4; book lesson 33.5).
//
// `npm run show:waiting` runs it on this Mac, in the Workers runtime, the way the tests run: a made-up
// company and week, the recorded test models (no key, no network, nothing to pay) and the tests'
// throwaway Postgres. It touches no Neon database and calls no real model. It isn't one of my tests:
// it only shows, and stops with an error if what it shows isn't so.
//
// 1. The worker checks the week and asks our reviewer (request_approval). The call records the
//    approval and parks: Pi keeps it in the object's storage, and no code runs.
// 2. It prints what the object keeps while it waits: Pi's own view of its tasks
//    (harness.pi().inspect(), which writes nothing and runs no task code), the operations Pi hasn't
//    settled, the object's alarm, what the object keeps for our reviewer's click, the object's own
//    SQLite tables, the approval in Ledger Desk's own records, and what the model has been sent.
// 3. It restarts the object, which loses everything it held in memory, and prints the same again.
// 4. Our reviewer approves through the signed link, and it prints what the review page answered, the
//    state once the run has ended, and what a second click on the same link gets.
import { BACKGROUND_CONTEXT } from "@earendil-works/chord/context";
import { abortAllDurableObjects, runInDurableObject } from "cloudflare:test";
import { expect, it } from "vitest";
import type { WeekWorker as WeekWorkerObject } from "../src/week-worker";
import { approvals as approvalRows, seedCompany } from "../test/helpers/db";
import { until } from "../test/helpers/wait";
import { WEEK } from "../test/helpers/week";
import {
	type Approval,
	expectLinkNeverShown,
	importTheWeek,
	LONG,
	type Recording,
	review,
	script,
	stub,
	tokenOf,
	waitingApproval,
	weekWorker,
} from "../test/helpers/worker";

// Where the object keeps, for each approval, the Pi task our reviewer's click wakes (src/week-worker.ts).
const APPROVAL_TASK = "ledger:approval-task:";

interface TaskSeen {
	id: number;
	kind: string;
	status: string;
	until?: number;
	on?: number[];
	signals?: unknown;
}

// What the object holds at one moment, read without changing anything.
interface Seen {
	scheduling: string;
	tasks: TaskSeen[];
	pending: { operationId: string; status: string }[];
	alarm: number | null;
	clickWakes: unknown;
	tables: string[];
}

async function look(company: string, approval: string): Promise<Seen> {
	return runInDurableObject(stub(weekWorker(company)), async (instance, state) => {
		const worker = instance as unknown as WeekWorkerObject;
		const inspection = await (await worker.harness.pi()).inspect(BACKGROUND_CONTEXT);
		const tasks = inspection.tasks.map(({ record, state: now }): TaskSeen => {
			const seen: TaskSeen = { id: Number(record.id), kind: record.kind, status: now.kind };
			if (now.kind === "sleeping" && now.until !== undefined) seen.until = now.until;
			if (now.kind === "waiting") seen.on = now.on.map(Number);
			if (record.state.status === "sleeping" && record.state.signals !== undefined) seen.signals = record.state.signals;
			return seen;
		});
		const tables = [...state.storage.sql.exec<{ name: string }>("select name from sqlite_master where type = 'table' order by name")]
			.map((row) => row.name)
			.filter((name) => !name.startsWith("sqlite_"));
		return {
			scheduling: inspection.scheduling,
			tasks,
			pending: (await worker.harness.pending()).map(({ operationId, status }) => ({ operationId, status })),
			alarm: await state.storage.getAlarm(),
			clickWakes: state.storage.kv.get(`${APPROVAL_TASK}${approval}`) ?? null,
			tables,
		};
	});
}

const when = (ms: number | null | undefined): string => {
	if (ms === null || ms === undefined) return "none";
	const minutes = Math.round((ms - Date.now()) / 60_000);
	const from = minutes < 0 ? `${-minutes} min ago` : minutes >= 60 ? `in ${Math.floor(minutes / 60)} h ${minutes % 60} min` : `in ${minutes} min`;
	return `${new Date(ms).toISOString()} (${from})`;
};

async function print(title: string, company: string, approval: Approval, seen: Seen, model: Recording): Promise<void> {
	const [row] = await approvalRows(company);
	const lines = [
		"",
		`=== ${title} ===`,
		`The week's object: company:${company}:conversation:${WEEK} (a made-up company)`,
		"",
		"Pi's own view of its tasks (harness.pi().inspect(): it writes nothing and runs no task code)",
		`  scheduling: ${seen.scheduling}`,
		...(seen.tasks.length === 0 ? ["  no live task"] : []),
		...seen.tasks.map((task) => {
			const status =
				task.status === "sleeping"
					? `sleeping until ${when(task.until)}${task.signals === undefined ? "" : `, or until this signal arrives: ${JSON.stringify(task.signals)}`}`
					: task.status === "waiting"
						? `waiting on task ${task.on?.join(", ")}`
						: task.status;
			return `  task ${task.id}, ${task.kind}: ${status}`;
		}),
		`Operations Pi hasn't settled: ${seen.pending.length === 0 ? "none" : seen.pending.map((operation) => `${operation.operationId} (${operation.status})`).join(", ")}`,
		`The object's alarm: ${when(seen.alarm)}`,
		`Kept for our reviewer's click, in the object's key-value store: ${APPROVAL_TASK}${approval.id} -> task ${JSON.stringify(seen.clickWakes)}`,
		`The object's own SQLite tables: ${seen.tables.join(", ")}`,
		"  (Pi's records are the pi_ tables; the object's key-value store is _cf_KV.)",
		"",
		"The approval in Ledger Desk's own records (the tests' Postgres)",
		`  ${row?.id}: reviewer ${row?.reviewer}, ${row?.status}${row?.decided_by ? `, decided by ${row.decided_by}` : ""}; ${
			row?.status === "waiting" ? `the link works until ${when(approval.expiresAt)}` : "its link has been used"
		}`,
		"",
		`The model: called ${model.calls()} times so far. The link is in nothing it was sent.`,
	];
	console.log(lines.join("\n"));
}

it(
	"shows a week's worker while it waits for our reviewer, after a restart, and after the approval",
	async () => {
		const company = await seedCompany({ adapter: "native-neon" });
		const worker = await importTheWeek(company);
		const model = script([{ call: "check_week" }, { call: "request_approval" }, { call: "send_back_week" }, { say: "Sent back." }]);
		await worker.start("Check this week and ask our reviewer.", "op-show");
		const approval = await waitingApproval(worker);
		// The approval is recorded just before the call parks: wait until Pi has stored the park.
		let waiting = await look(company, approval.id);
		await until(async () => {
			waiting = await look(company, approval.id);
			return waiting.tasks.some((task) => task.status === "sleeping");
		}, "the request_approval call parked");
		// Then until the object is quiet: its alarm, due at once just after the park while Pi finishes,
		// moves to the call's deadline.
		const justParked = waiting.alarm;
		await until(async () => {
			waiting = await look(company, approval.id);
			return waiting.alarm === approval.expiresAt;
		}, "the object's alarm set to the call's deadline");
		if (justParked !== approval.expiresAt) {
			console.log(`\nJust after the call parked, the object's alarm was due ${when(justParked)}, while Pi finished. Then it moved to the call's deadline.`);
		}

		await print("1. While it waits for our reviewer", company, approval, waiting, model);
		const parked = waiting.tasks.find((task) => task.status === "sleeping");
		expect(parked?.until).toBe(approval.expiresAt);
		expect(JSON.stringify(parked?.signals)).toContain(`review:${approval.id}`);
		expect(waiting.clickWakes).toBe(parked?.id);
		expect(waiting.pending).toEqual([{ operationId: "op-show", status: "running" }]);
		expect(waiting.tasks.some((task) => task.status === "running")).toBe(false);
		expect(waiting.alarm).toBe(approval.expiresAt);
		expect(waiting.tables).toEqual(expect.arrayContaining(["_cf_KV", "pi_tasks"]));
		expect(model.calls()).toBe(2);
		expectLinkNeverShown(model, approval);

		// A restart: everything the object held in memory is gone.
		await abortAllDurableObjects();
		const restarted = await look(company, approval.id);
		await print("2. After a restart: the object's memory is gone, and it starts again from its storage", company, approval, restarted, model);
		expect(restarted.tasks).toEqual(waiting.tasks);
		expect(restarted.clickWakes).toBe(waiting.clickWakes);
		expect(restarted.alarm).toBe(waiting.alarm);
		expect(model.calls()).toBe(2);

		// Our reviewer opens the link and approves.
		const clicked = await review(tokenOf(approval.link), "approve");
		const page = await clicked.text();
		expect(clicked.status).toBe(200);
		expect(page).toBe("Approved. The worker has your answer and goes on with the week.");
		expect(await weekWorker(company).result("op-show")).toMatchObject({ status: "done", text: "Sent back." });
		const ended = await look(company, approval.id);
		await print("3. After our reviewer approved, and the run ended", company, approval, ended, model);
		const again = await review(tokenOf(approval.link), "approve");
		const againPage = await again.text();
		console.log(`\nThe review page answered the click: ${clicked.status} "${page}"\nA second click on the same link: ${again.status} "${againPage}"`);
		expect(ended.tasks.some((task) => task.status === "sleeping")).toBe(false);
		expect(ended.pending).toEqual([]);
		expect(ended.alarm).toBeNull();
		expect(again.status).toBe(409);
		expectLinkNeverShown(model, approval);
	},
	LONG,
);
