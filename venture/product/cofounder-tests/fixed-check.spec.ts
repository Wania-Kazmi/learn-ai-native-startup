// The fixed check, where no live model runs and no test gives an answer (src/fixed-check.ts): online, on
// staging, and on my Mac with npm run dev:pages or dev:email. My co-founder's.
import { env } from "cloudflare:workers";
import { afterEach, describe, expect, it } from "vitest";
import scripts from "../package.json";
import { giveFixedCheck } from "../src/fixed-check";
import { recordedPi } from "../src/recorded";
import { PRINCIPALS, seedCompany, setRelease } from "../test/helpers/db";
import { PROCESS_RELEASE, weekProcess } from "../test/helpers/process";
import { until } from "../test/helpers/wait";
import { paperBytes, WEEK_FILE, weekCsv } from "../test/helpers/week";
import { waitingApproval } from "../test/helpers/worker";

afterEach(() => recordedPi.setResponses([]));

describe("the fixed check", () => {
	it("asks a week's questions with no model, and goes on to our reviewer when they are answered", async () => {
		giveFixedCheck(recordedPi);
		const company = await seedCompany();
		await setRelease(company, PROCESS_RELEASE);
		const week = weekProcess(company) as ReturnType<typeof weekProcess> & { builderQuestions(): Promise<{ id: string }[]> };
		expect(await week.importWeek(PRINCIPALS.builder, weekCsv, WEEK_FILE, "op-import")).toMatchObject({ status: "imported" });
		expect(await week.addPaper(PRINCIPALS.builder, paperBytes("jpeg", "fixed-check"), "receipt.jpg", "op-paper")).toMatchObject({ status: "added" });
		await week.sentEverything(PRINCIPALS.builder, "op-sent");
		await until(async () => (await week.builderQuestions()).length > 0, "the check to ask its questions", 30_000);
		const questions = await week.builderQuestions();
		for (const [n, { id }] of questions.entries()) {
			expect(await week.answer(PRINCIPALS.builder, { question: id, words: "House 1" }, `op-answer-${n}`)).toMatchObject({ status: "recorded" });
		}
		expect(await waitingApproval(week)).toBeDefined();
	}, 90_000);

	it("is what the Worker's own setting gives a week, with no answer queued by anyone", async () => {
		const settings = env as unknown as { RECORDED_CHECK: string };
		const before = settings.RECORDED_CHECK;
		settings.RECORDED_CHECK = "yes";
		try {
			const company = await seedCompany();
			await setRelease(company, PROCESS_RELEASE);
			const week = weekProcess(company) as ReturnType<typeof weekProcess> & { builderQuestions(): Promise<{ id: string }[]> };
			expect(await week.importWeek(PRINCIPALS.builder, weekCsv, WEEK_FILE, "op-import")).toMatchObject({ status: "imported" });
			await week.sentEverything(PRINCIPALS.builder, "op-sent");
			await until(async () => (await week.builderQuestions()).length > 0, "the check to ask its questions", 30_000);
		} finally {
			settings.RECORDED_CHECK = before;
		}
		expect(before).toBe("no");
	}, 60_000);

	it("is on wherever the pages run on my Mac with the recorded models", () => {
		for (const name of ["dev:pages", "dev:email"] as const) {
			expect(scripts.scripts[name]).toContain("--var MODEL_MODE:recorded");
			expect(scripts.scripts[name]).toContain("--var RECORDED_CHECK:yes");
		}
	});
});
