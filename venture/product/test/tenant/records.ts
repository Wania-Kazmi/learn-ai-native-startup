// What the tenant tests read back, as ledger_owner (spec.md, section 13.8). My co-founder's draft of
// 26 December 2026.
import { asOwner } from "../helpers/db";
import { importTheWeek, script, waitingApproval } from "../helpers/worker";

// A company's week, waiting for its reviewer, with its signed link (week-worker.v1, which asks our
// reviewer itself).
export async function weekWaitingForReview(company: string) {
	const worker = await importTheWeek(company);
	script([{ call: "check_week" }, { call: "request_approval" }, { say: "Waiting for our reviewer." }]);
	await worker.start("Check this week and ask our reviewer.", `op-wait-${company}`);
	return { worker, approval: await waitingApproval(worker) };
}

export interface CaseRecord {
	id: string;
	what: string;
	by: string;
	origin: string;
	body: Record<string, unknown>;
}

// A company's case records, every week's, oldest first.
export async function caseRecords(company: string): Promise<CaseRecord[]> {
	return asOwner(async (client) => {
		const result = await client.query("select id, what, by, origin, body from case_records where company = $1 order by occurred_at, id", [company]);
		return result.rows as CaseRecord[];
	});
}

// A member's row in members.
export async function memberRow(company: string, principal: string): Promise<{ role: string; active: boolean } | undefined> {
	return asOwner(async (client) => {
		const result = await client.query("select role, active from members where company = $1 and principal = $2", [company, principal]);
		return result.rows[0] as { role: string; active: boolean } | undefined;
	});
}
