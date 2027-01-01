// What a check of the week costs when its step is tried again (spec.md, section 11.8). My co-founder's
// tests, from its review of 31 December 2026.
import { runInDurableObject } from "cloudflare:test";
import { fauxAssistantMessage } from "@earendil-works/pi-ai/providers/faux";
import { afterEach, describe, expect, it } from "vitest";
import { recordedPi, recordedReader } from "../src/recorded";
import { PRINCIPALS, seedCompany, setRelease } from "../test/helpers/db";
import { PROCESS_RELEASE, processIdOf, weekProcess } from "../test/helpers/process";
import { until } from "../test/helpers/wait";
import { paperBytes, readerAnswer, WEEK_FILE, weekCsv } from "../test/helpers/week";
import { script, stub } from "../test/helpers/worker";

afterEach(() => {
	recordedPi.setResponses([]);
	recordedReader.setResponses([]);
});

type Check = { runCheck(process: string, step: "check-1" | "check-2"): Promise<{ status: string; costUsd: number }>; builderQuestions(): Promise<unknown[]> };

describe("a check's cost, for the day's budget", () => {
	it("counts every paper the check read, when its step is tried again after they were read", async () => {
		script([{ call: "read_papers" }, { call: "check_week" }, { say: "Checked." }]);
		// The reader's reply is made when it is asked, so its time is a real one.
		recordedReader.setResponses([async () => fauxAssistantMessage(JSON.stringify(readerAnswer()))]);
		const company = await seedCompany();
		await setRelease(company, PROCESS_RELEASE);
		const week = weekProcess(company) as ReturnType<typeof weekProcess> & Check;
		expect(await week.importWeek(PRINCIPALS.builder, weekCsv, WEEK_FILE, "op-import")).toMatchObject({ status: "imported" });
		expect(await week.addPaper(PRINCIPALS.builder, paperBytes("jpeg", "budget"), "receipt.jpg", "op-paper")).toMatchObject({ status: "added" });
		await week.sentEverything(PRINCIPALS.builder, "op-sent");
		await until(async () => (await week.builderQuestions()).length > 0, "the first check to ask its questions", 30_000);

		// The test models cost nothing, so the one paper this check read is given a price.
		await runInDurableObject(stub(week), async (_object, state) => {
			const calls = [...state.storage.kv.list<{ costUsd: number }>({ prefix: "ledger:reader-call:" })];
			expect(calls).toHaveLength(1);
			for (const [key, call] of calls) state.storage.kv.put(key, { ...call, costUsd: 0.04 });
		});

		// The Workflow tries the step again: the run is the same one, already finished, and its paper was read.
		const again = await week.runCheck(processIdOf(company), "check-1");
		expect(again).toMatchObject({ status: "done", costUsd: 0.04 });
	}, 90_000);
});
