// The walls between companies in long work (spec.md, section 16; step 23's tenant isolation item): a job, its status or
// a notice of one company can't be read, stopped or even known by another. My co-founder's draft of 2 January 2027,
// written before the code (step 23, instruction 3), mine to read and keep. Made-up companies and people.
import { introspectWorkflowInstance } from "cloudflare:test";
import { afterEach, describe, expect, it } from "vitest";
import { wordsOf } from "../helpers/connect";
import { asApp, asOwner, seedCompany, workerOutcomes } from "../helpers/db";
import { loadFake } from "../helpers/fake";
import { type Answer, callModern, modern, startWithYes } from "../helpers/modern";
import { carry, closePlaces, madeUpPlace, noticeRows, subscribe } from "../helpers/notices";
import { processIdOf, weekChecks } from "../helpers/process";
import { until } from "../helpers/wait";
import { WEEK } from "../helpers/week";
import { LONG, script } from "../helpers/worker";
import { connected, readyCompany } from "./ready";

const METHODS = ["tasks/get", "tasks/update", "tasks/cancel"] as const;
const unknown = { code: -32602, message: "Task not found" };
const asks = (token: string, method: string, taskId: string): Promise<Answer<unknown>> => modern(token, method, { taskId, inputResponses: {} });

afterEach(async () => {
	closePlaces();
	(await loadFake()).reset();
});

describe("the walls between companies in long work", () => {
	it(
		"another company can't read, answer, stop or recognise a job, by any door",
		async () => {
			const a = await readyCompany();
			const b = await readyCompany();
			const inA = await connected(a);
			const inB = await connected(b);
			script([{ call: "check_week" }, { say: "Checked. The questions wait for the builder." }]);
			await using _check = await introspectWorkflowInstance(weekChecks(), processIdOf(a));
			const job = String((await startWithYes(inA.token)).taskId);
			expect((await asks(inA.token, "tasks/get", job)).result).toMatchObject({ taskId: job });

			// To B, A's job is one that never was: the same answer as for any made-up ID.
			for (const method of METHODS) {
				for (const taskId of [job, "made-up", `${processIdOf(a)}.${"A".repeat(22)}`, processIdOf(a), `${processIdOf(b)}.${job.split(".")[1]}`]) {
					const answer = await asks(inB.token, method, taskId);
					expect(answer.error, `${method} ${taskId}`).toMatchObject(unknown);
					expect(JSON.stringify(answer.error), `${method} ${taskId}`).not.toContain(a);
				}
			}
			const theirs = await callModern(inB.token, "get_job_status", { job });
			expect(theirs).toMatchObject({ isError: true });
			expect(wordsOf(theirs)).toBe(wordsOf(await callModern(inB.token, "get_job_status", { job: "made-up" })));
			// The process's own ID can be guessed, so alone it opens nothing, in its own company too.
			for (const method of METHODS) expect((await asks(inA.token, method, processIdOf(a))).error, method).toMatchObject(unknown);
			expect(await callModern(inA.token, "get_job_status", { job: processIdOf(a) })).toMatchObject({ isError: true });
			// Nor does a seal as long as a real one in letters that take more room than they seem to: it is an
			// unknown job like any other, never something that went wrong inside (added 2 January 2027, with the fix).
			const nobodys = wordsOf(await callModern(inA.token, "get_job_status", { job: "made-up" }));
			for (const seal of ["é".repeat(22), "é".repeat(11), "😀".repeat(11)]) {
				const odd = `${processIdOf(a)}.${seal}`;
				expect((await asks(inA.token, "tasks/get", odd)).error, seal).toMatchObject(unknown);
				const told = await callModern(inA.token, "get_job_status", { job: odd });
				expect(told, seal).toMatchObject({ isError: true });
				expect(wordsOf(told), seal).toBe(nobodys);
			}

			// Nothing B did reached A's check.
			await until(async () => (await workerOutcomes(a)).length === 1, "A's check done", 20_000);
		},
		LONG,
	);

	it("a company's notice never reaches another company's person, whatever they asked for", async () => {
		const a = await seedCompany();
		const b = await seedCompany();
		const inA = await connected(a);
		const inB = await connected(b);
		const [one, two] = [madeUpPlace(), madeUpPlace()];
		// The same address, even: each wish belongs to its own company.
		const first = await subscribe(inA.token, "week.sent_back", one);
		const second = await subscribe(inB.token, "week.sent_back", one);
		const third = await subscribe(inB.token, "week.sent_back", two);
		// All three were kept, each as its own.
		for (const kept of [first, second, third]) expect(kept.result?.id, JSON.stringify(kept.error)).toEqual(expect.any(String));
		expect(new Set([first, second, third].map(({ result }) => result?.id)).size).toBe(3);
		await carry(a, { id: `notice:${processIdOf(a)}:week.sent_back`, week: WEEK, payload: { name: "week.sent_back", at: Date.now() } });
		expect(one.got.map(({ subscription }) => subscription)).toEqual([first.result?.id]);
		expect(two.got).toEqual([]);
		// And B's own notice reaches B's two asks, so they got nothing above for the right reason.
		await carry(b, { id: `notice:${processIdOf(b)}:week.sent_back`, week: WEEK, payload: { name: "week.sent_back", at: Date.now() } });
		expect(one.got.map(({ subscription }) => subscription)).toEqual([first.result?.id, second.result?.id]);
		expect(two.got.map(({ subscription }) => subscription)).toEqual([third.result?.id]);
		// Neither company is named in what goes out.
		for (const { body } of one.got) for (const company of [a, b]) expect(body).not.toContain(company);
	}, LONG);

	it("the outbox's new kind of row sits behind the same wall as every other", async () => {
		const a = await seedCompany();
		const b = await seedCompany();
		await asOwner((client) =>
			client.query("insert into outbox (company, id, kind, week, payload) values ($1, 'notice:made-up', 'notice', $2, $3)", [a, WEEK, JSON.stringify({ name: "week.sent_back", at: Date.now() })]),
		);
		expect(await noticeRows(a)).toHaveLength(1);
		const count = async (company: string) => Number((await asApp(company, (client) => client.query("select count(*)::int as n from outbox where kind = 'notice'"))).rows[0]?.n);
		expect(await count(b)).toBe(0);
		expect(await count(a)).toBe(1);
	});
});
