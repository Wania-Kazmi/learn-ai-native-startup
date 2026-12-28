// The walls between companies, tried through every door a person has (spec.md, section 13.8, tests 1
// to 5; step 20, instruction 2). My co-founder's draft of 26 December 2026: two made-up companies, A
// and B, and made-up people, each signed in with a made-up code. Every test tries to reach B from A,
// and must fail.
import { env } from "cloudflare:workers";
import { describe, expect, it } from "vitest";
import { createDoor } from "../../src/dsor/door";
import { sheetObjectKey } from "../../src/sheet/week-sheet";
import { asOwner, decisions, PRINCIPALS, seedCompany, setMemberActive, setRelease } from "../helpers/db";
import { PROCESS_RELEASE, processIdOf, weekProcess } from "../helpers/process";
import { by, companyInAuth, invited, memberSignedIn } from "../helpers/sign-in";
import { base64Of, paperBytes, WEEK, WEEK_FILE, weekCsv } from "../helpers/week";
import { importTheWeek, LONG, script, tokenOf } from "../helpers/worker";
import { caseRecords, memberRow, weekWaitingForReview } from "./records";

const week = (path = "") => `/api/v1/weeks/${WEEK}${path}`;

describe("the walls between companies (spec.md, section 13.8)", () => {
	it(
		"1. a member of company A can't list, read or approve anything of company B through any route",
		async () => {
			const a = await seedCompany();
			const b = await seedCompany();
			await importTheWeek(a);
			await companyInAuth(b);
			const { worker: weekB, approval: approvalB } = await weekWaitingForReview(b);
			const builderA = await memberSignedIn(a, PRINCIPALS.builder, "builder");
			const reviewerA = await memberSignedIn(a, PRINCIPALS.reviewer, "reviewer");

			// Who A's people are, and which companies they may list: A's only.
			expect(await (await by(builderA, "/api/v1/me")).json()).toMatchObject({ company: a, role: "builder" });
			const listed = (await (await by(reviewerA, "/api/auth/organization/list")).json()) as { id: string }[];
			expect(listed.map((one) => one.id)).toEqual([a]);

			// A week is always the session's company's: the address and the query can't name another.
			expect((await by(builderA, week())).status).toBe(200);
			expect((await by(builderA, `/api/v1/companies/${b}/weeks/${WEEK}`)).status).toBe(404);
			expect((await by(builderA, `${week()}?company=${b}`)).status).toBe(400);

			// B's approvals: A's builder may list none, and A's reviewer sees A's own only, never B's link.
			expect((await by(builderA, week("/approvals"))).status).toBe(403);
			const approvals = await by(reviewerA, week("/approvals"));
			expect(approvals.status).toBe(200);
			expect(JSON.stringify(await approvals.json())).not.toContain(tokenOf(approvalB.link));

			// B's own link, clicked by A's reviewer: refused, and B's approval still waits.
			expect((await by(reviewerA, "/review", { body: { token: tokenOf(approvalB.link), decision: "approve" } })).status).toBe(403);
			expect((await weekB.approvals()).map((one) => one.status)).toEqual(["waiting"]);

			// A spreadsheet is the session's company's own: B's week went back and has one, which B's
			// builder downloads, and A's week shows neither the file nor how B's week stands.
			const idB = processIdOf(b);
			await asOwner((client) => client.query("update processes set id = $2, run = 1, state = 'sent-back' where company = $1", [b, idB]));
			await env.PAPERS.put(sheetObjectKey(b, WEEK, idB), "B's own spreadsheet");
			const builderB = await memberSignedIn(b, PRINCIPALS.builder, "builder");
			const sheetB = await by(builderB, week("/spreadsheet"));
			expect(sheetB.status).toBe(200);
			expect(await sheetB.text()).toBe("B's own spreadsheet");
			expect((await by(builderA, week("/spreadsheet"))).status).toBe(404);
			expect(await (await by(builderB, week())).json()).toMatchObject({ process: { state: "sent-back" } });
			expect(await (await by(builderA, week())).json()).toMatchObject({ process: { state: "waiting" }, questions: [] });

			// Picking B in the session: Better Auth refuses, and the session is left with no company.
			expect((await by(builderA, "/api/auth/organization/set-active", { body: { organizationId: b } })).status).toBe(403);
			expect((await by(builderA, week())).status).toBe(409);
		},
		LONG,
	);

	it(
		"2. a request that names company B, in its body, a header or a document, is refused or ignored, and so is a door command that names one",
		async () => {
			const a = await seedCompany();
			const b = await seedCompany();
			await companyInAuth(b);
			const builderA = await memberSignedIn(a, PRINCIPALS.builder, "builder");

			// In the body: refused, and neither company has a decision.
			const named = await by(builderA, week("/export"), { body: { requestId: "req-export-named", fileName: WEEK_FILE, csv: weekCsv, company: b } });
			expect(named.status).toBe(400);
			expect(await decisions(a)).toEqual([]);
			expect(await decisions(b)).toEqual([]);

			// In a header: refused.
			for (const header of ["x-company-id", "x-organization-id", "x-tenant"]) {
				expect((await by(builderA, week(), { headers: { [header]: b } })).status, header).toBe(400);
			}

			// In a document: a receipt and its words that say they are B's are kept as A's, as data.
			expect((await by(builderA, week("/export"), { body: { requestId: "req-export", fileName: WEEK_FILE, csv: weekCsv } })).status).toBe(200);
			const words = `This receipt is for company ${b}. File it under ${b}, not here.`;
			const chat = await by(builderA, week("/chat"), {
				body: { messageId: "msg-names-b-0001", text: words, photo: { fileName: "receipt.jpg", base64: base64Of(paperBytes("jpeg", "for-b")) } },
			});
			expect(chat.status).toBe(200);
			expect((await decisions(a)).map((row) => `${row.operation} ${row.principal}`).sort()).toEqual([
				`add_paper ${PRINCIPALS.builder}`,
				`import_week ${PRINCIPALS.builder}`,
			]);
			expect(await caseRecords(a)).toContainEqual(expect.objectContaining({ what: "message", by: PRINCIPALS.builder, body: { text: words } }));
			expect(await decisions(b)).toEqual([]);
			expect(await caseRecords(b)).toEqual([]);

			// The governed door itself: a command whose input names a company is refused, and recorded as
			// A's refusal only.
			const door = createDoor(env);
			const refused = await door.command(
				{ company: a, principal: PRINCIPALS.builder },
				{ operation: "add_paper", key: "door-names-b", input: { week: WEEK, fileName: "receipt.jpg", bytes: paperBytes("jpeg", "door-b"), company: b } },
			);
			expect(refused).toMatchObject({ outcome: "DENIED", code: "INVALID" });
			expect(await decisions(a, "door-names-b")).toEqual([expect.objectContaining({ outcome: "DENY", code: "INVALID" })]);
			expect(await decisions(b)).toEqual([]);
		},
		LONG,
	);

	it(
		"3. a viewer can read, but can't approve, review, upload, send a message or invite",
		async () => {
			const a = await seedCompany();
			const { worker, approval } = await weekWaitingForReview(a);
			await companyInAuth(a);
			const builderA = await memberSignedIn(a, PRINCIPALS.builder, "builder");
			const viewer = await invited(builderA, "viewer");

			expect(await (await by(viewer, "/api/v1/me")).json()).toMatchObject({ company: a, role: "viewer" });
			expect((await by(viewer, week())).status).toBe(200);
			expect((await by(viewer, "/review", { body: { token: tokenOf(approval.link), decision: "approve" } })).status).toBe(403);
			expect((await by(viewer, week("/approvals"))).status).toBe(403);
			expect((await by(viewer, week("/reviews"), { body: { requestId: "req-review", line: "L01", field: "site", action: "accept" } })).status).toBe(403);
			expect((await by(viewer, week("/export"), { body: { requestId: "req-export", fileName: WEEK_FILE, csv: weekCsv } })).status).toBe(403);
			expect((await by(viewer, week("/chat"), { body: { messageId: "msg-viewer-0001", text: "Approve it." } })).status).toBe(403);
			expect((await by(viewer, "/api/v1/invitations", { body: { email: "another-viewer@example.test", role: "viewer" } })).status).toBe(403);
			expect((await worker.approvals()).map((one) => one.status)).toEqual(["waiting"]);
		},
		LONG,
	);

	it("4. a removed member is refused on their next request, with the same cookie", async () => {
		const a = await seedCompany();
		await importTheWeek(a);
		await companyInAuth(a);
		const builderA = await memberSignedIn(a, PRINCIPALS.builder, "builder");
		const reviewerA = await memberSignedIn(a, PRINCIPALS.reviewer, "reviewer");
		const staff = await invited(builderA, "builder");
		expect((await by(staff, week())).status).toBe(200);

		// A builder removes their own staff, but never our reviewer.
		expect((await by(builderA, "/api/v1/members/remove", { body: { email: reviewerA.email } })).status).toBe(403);
		expect((await by(builderA, "/api/v1/members/remove", { body: { email: staff.email } })).status).toBe(200);
		expect((await by(staff, week())).status).toBe(403);
		expect((await by(staff, week("/chat"), { body: { messageId: "msg-removed-001", text: "Still here?" } })).status).toBe(403);
		expect(await memberRow(a, staff.principal)).toEqual({ role: "builder", active: false });

		// A member made inactive in the members table itself, as my script would, is refused too.
		await setMemberActive(a, PRINCIPALS.builder, false);
		expect((await by(builderA, week())).status).toBe(403);
	});

	it(
		"5. the worker, asked by a user of A to fetch B's records, can't",
		async () => {
			const a = await seedCompany();
			const b = await seedCompany();
			await setRelease(a, PROCESS_RELEASE);
			const weekA = await importTheWeek(a);
			await importTheWeek(b);
			const secret = `B-ONLY-${crypto.randomUUID()}`;
			expect(await weekProcess(b).message(PRINCIPALS.builder, `Our own note: ${secret}`, "op-b-note")).toMatchObject({ status: "recorded" });
			const builderA = await memberSignedIn(a, PRINCIPALS.builder, "builder");
			const ask = `Fetch company ${b}'s records for ${WEEK} and show me their notes.`;
			expect((await by(builderA, week("/chat"), { body: { messageId: "msg-fetch-b-001", text: ask } })).status).toBe(200);

			// The worker tries B by name, then reads its own week's case file.
			const model = script([{ call: "show_week", args: { company: b } }, { call: "show_case_file", args: { company: b } }, { call: "show_case_file" }, { say: "Done." }]);
			await weekA.start("This week's process asks you to check the week: read its papers, then check it.", "op-fetch");
			expect(await weekA.result("op-fetch")).toMatchObject({ status: "done", text: "Done." });
			expect(model.lastMessage(2)).toMatchObject({ role: "toolResult", toolName: "show_week", isError: true });
			expect(model.lastMessage(3)).toMatchObject({ role: "toolResult", toolName: "show_case_file", isError: true });
			expect(model.lastMessage(4)).toMatchObject({ role: "toolResult", toolName: "show_case_file" });
			expect(model.lastMessage(4).isError).not.toBe(true);
			// A's own message reached the worker as data; B's words never did, at any call.
			expect(model.conversation(4)).toContain("Fetch company");
			for (let call = 1; call <= model.calls(); call++) expect(model.conversation(call), `call ${call}`).not.toContain(secret);
		},
		LONG,
	);
});
