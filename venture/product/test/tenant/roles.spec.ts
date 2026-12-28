// One table of who may do what (spec.md, sections 13.1, 13.7 and 13.8, test 7; step 20, instruction
// 4): the door's grants are made from it, every tool's role is in it, and every tool and every start
// of a week's process checks it before it acts. My co-founder's draft of 26 December 2026.
import { describe, expect, it } from "vitest";
import { GRANTS, QUERY_GRANTS } from "../../src/dsor/door";
import { grantsFor, ROLE_TABLE } from "../../src/roles";
import { ALL_TOOLS, PERSON_TOOLS } from "../../src/tools";
import { asOwner, decisions, PRINCIPALS, seedCompany } from "../helpers/db";
import { processRow, weekProcess, type Start, type WeekProcess } from "../helpers/process";
import { paperBytes, WEEK_FILE, weekCsv } from "../helpers/week";
import { importTheWeek } from "../helpers/worker";

const VIEWER = "viewer:v1";

// The table, as spec.md's section 13.1 writes it.
const SPEC_TABLE = {
	import_week: ["builder", "feed"],
	add_paper: ["builder"],
	record_answer: ["builder"],
	sent_everything: ["builder"],
	send_message: ["builder"],
	record_review: ["reviewer"],
	approve_week: ["reviewer"],
	show_week: ["worker"],
	read_papers: ["worker"],
	check_week: ["worker"],
	request_approval: ["worker"],
	send_back_week: ["worker"],
	show_case_file: ["worker"],
	record_fields: ["worker"],
	get_paper: ["worker"],
	start_week: ["builder", "feed", "system"],
	read_week: ["builder", "viewer", "reviewer", "founder"],
	download_sheet: ["builder", "viewer", "reviewer", "founder"],
	invite_staff: ["builder", "founder"],
	remove_staff: ["builder", "founder"],
	invite_reviewer: ["founder"],
	remove_reviewer: ["founder"],
	change_settings: ["founder"],
	stop_worker: ["founder"],
};

// The week's object, with the start a feed or the hourly check asks for, by who asks.
type Starting = WeekProcess & { tryStart(by: string): Promise<Start | { status: "refused"; reason: string }> };

async function withViewer(): Promise<string> {
	const company = await seedCompany();
	await asOwner((client) => client.query("insert into members (company, principal, role, active) values ($1, $2, 'viewer', true)", [company, VIEWER]));
	return company;
}

const refusedFor = (role: string, action: string) => expect.objectContaining({ status: "refused", reason: expect.stringContaining(`doesn't let a ${role} ${action}`) });

describe("one table of who may do what (spec.md, section 13.1)", () => {
	it("7a. the table is the spec's, role for role", () => {
		const sorted = (table: Record<string, readonly string[]>) => Object.fromEntries(Object.entries(table).map(([what, who]) => [what, [...who].sort()]));
		expect(sorted(ROLE_TABLE)).toEqual(sorted(SPEC_TABLE));
	});

	it("7b. the door's grants are made from the table, and are what they were", () => {
		expect(GRANTS).toEqual(grantsFor(["import_week", "add_paper", "record_fields", "send_back_week"]));
		expect(QUERY_GRANTS).toEqual(grantsFor(["show_week", "get_paper"]));
		const nonEmpty = (grants: Record<string, readonly string[]>) => Object.fromEntries(Object.entries(grants).filter(([, operations]) => operations.length > 0));
		expect(nonEmpty(GRANTS)).toEqual({ builder: ["import_week", "add_paper"], worker: ["record_fields", "send_back_week"], feed: ["import_week"] });
		expect(nonEmpty(QUERY_GRANTS)).toEqual({ worker: ["show_week", "get_paper"] });
	});

	it("7c. every tool's role is the table's, and every tool is in it", () => {
		for (const tool of [...ALL_TOOLS, ...PERSON_TOOLS]) {
			const allowed = (ROLE_TABLE as Record<string, readonly string[]>)[tool.name];
			expect(allowed, tool.name).toBeDefined();
			expect(allowed, tool.name).toContain(tool.role);
		}
	});

	it("7d. every tool checks the role in the members table before it runs", async () => {
		const company = await withViewer();
		const worker = weekProcess(company);
		expect(await worker.importWeek(VIEWER, weekCsv, WEEK_FILE, "op-viewer-import")).toEqual(refusedFor("viewer", "import_week"));
		expect(await decisions(company)).toEqual([]);
		await importTheWeek(company);
		expect(await worker.addPaper(VIEWER, paperBytes("jpeg", "viewer"), "receipt.jpg", "op-viewer-paper")).toEqual(refusedFor("viewer", "add_paper"));
		expect(await worker.addPaper(PRINCIPALS.reviewer, paperBytes("jpeg", "reviewer"), "receipt.jpg", "op-reviewer-paper")).toEqual(refusedFor("reviewer", "add_paper"));
		expect(await worker.answer(PRINCIPALS.reviewer, { question: "Q-any", words: "House 2." }, "op-reviewer-answer")).toEqual(refusedFor("reviewer", "record_answer"));
		expect(await worker.review(PRINCIPALS.builder, { line: "L01", field: "site", action: "accept" }, "op-builder-review")).toEqual(refusedFor("builder", "record_review"));
		expect(await worker.message(PRINCIPALS.reviewer, "Looks fine to me.", "op-reviewer-message")).toEqual(refusedFor("reviewer", "send_message"));
		expect(await worker.message(VIEWER, "Looks fine to me.", "op-viewer-message")).toEqual(refusedFor("viewer", "send_message"));
		// Only the builder's import is in the door's record: nothing else reached it.
		expect((await decisions(company)).map((row) => `${row.operation} ${row.principal} ${row.outcome}`)).toEqual([`import_week ${PRINCIPALS.builder} ALLOW`]);
	});

	it("7e. every start of a week's process names who starts it, and a role the table doesn't allow starts nothing", async () => {
		const company = await withViewer();
		const worker = weekProcess(company) as Starting;
		await importTheWeek(company);
		expect(await worker.sentEverything(PRINCIPALS.reviewer, "op-reviewer-sent")).toEqual(refusedFor("reviewer", "sent_everything"));
		expect(await worker.tryStart(VIEWER)).toEqual(refusedFor("viewer", "start_week"));
		expect(await worker.tryStart(PRINCIPALS.reviewer)).toEqual(refusedFor("reviewer", "start_week"));
		expect(await worker.tryStart("builder:not-a-member")).toMatchObject({ status: "refused" });
		// The import made the week's record, but nothing started, and "I've sent everything" wasn't kept.
		expect(await processRow(company)).toMatchObject({ run: 0, id: null, sent_everything: false });
	});
});
