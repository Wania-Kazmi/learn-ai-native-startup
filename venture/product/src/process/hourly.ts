// The hourly check (spec.md, section 11.7): a Cron Trigger, "0 * * * *". For every week the
// coordinator tracks, the week's worker sends what its outbox still holds, starts the week if it's
// ready, and compares its record with its Workflow. It reports what doesn't match, in the Worker's
// logs, and fixes nothing: a week that already ran never starts again by itself. My co-founder's
// draft of 24 December 2026.
import { exports } from "cloudflare:workers";
import { weekObjectName } from "../week-worker";
import { NEAR_THE_DATABASE } from "../where";
import { COORDINATOR_NAME } from "./coordinator";

interface HourlyWorker {
	hourly(now: number): Promise<{ sent: number; report: string[] }>;
}

export async function hourlyCheck(now: number): Promise<string[]> {
	const coordinator = exports.Coordinator.getByName(COORDINATOR_NAME, NEAR_THE_DATABASE) as unknown as { tracked(): Promise<{ company: string; week: string }[]> };
	const report: string[] = [];
	for (const { company, week } of await coordinator.tracked()) {
		try {
			const worker = exports.WeekWorker.getByName(weekObjectName(company, week), NEAR_THE_DATABASE) as unknown as HourlyWorker;
			report.push(...(await worker.hourly(now)).report);
		} catch (error) {
			report.push(`${company} ${week}: the hourly check couldn't visit the week: ${error instanceof Error ? error.message : String(error)}`);
		}
	}
	if (report.length > 0) console.warn(`The hourly check found ${report.length} thing(s) for a person: ${report.join(" ")}`);
	return report;
}
