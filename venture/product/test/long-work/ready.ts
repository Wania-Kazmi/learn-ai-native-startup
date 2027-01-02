// What the long-work tests start from (docs/long-work.md; step 23): a made-up company whose week is ready for its
// check, and its made-up people, each with their own AI app connected. My co-founder's draft of 2 January 2027.
import { expect } from "vitest";
import { testMailbox } from "../../src/email";
import { connect } from "../helpers/connect";
import { asOwner, PRINCIPALS, seedCompany, setRelease } from "../helpers/db";
import { PROCESS_RELEASE, weekProcess } from "../helpers/process";
import { by, companyInAuth, memberSignedIn, mergeCookies, type Person } from "../helpers/sign-in";
import { WEEK, WEEK_FILE, weekCsv } from "../helpers/week";

export async function readyCompany(): Promise<string> {
	const company = await seedCompany();
	await setRelease(company, PROCESS_RELEASE);
	expect(await weekProcess(company).importWeek(PRINCIPALS.builder, weekCsv, WEEK_FILE, "op-import")).toMatchObject({ status: "imported", week: WEEK });
	return company;
}

export interface Connected {
	person: Person;
	token: string;
}

// One of the company's people, signed in, with an AI app connected: each role's own member, or another one the
// test seeded.
export async function connected(company: string, role: "builder" | "viewer" | "reviewer" | "founder" = "builder", principal: string = role === "viewer" ? "viewer:made-up" : PRINCIPALS[role]): Promise<Connected> {
	if (role === "viewer") {
		await asOwner((client) => client.query("insert into members (company, principal, role, active) values ($1, $2, 'viewer', true)", [company, principal]));
	}
	const person = await memberSignedIn(company, principal, role);
	return { person, token: await connect(person) };
}

// The same person as a builder of a second company too, with an AI app connected there. Their first company's
// connection stays as it was: a connection is for the company that was picked when the person agreed to it.
export async function alsoBuilderOf(company: string, { person }: Connected): Promise<Connected> {
	await companyInAuth(company);
	await asOwner(async (client) => {
		await client.query("update members set user_id = $3 where company = $1 and principal = $2", [company, PRINCIPALS.builder, person.userId]);
		await client.query(`insert into auth.member (id, "organizationId", "userId", role, "createdAt") values ($1, $2, $3, 'builder', now())`, [crypto.randomUUID(), company, person.userId]);
	});
	const picked = await by(person, "/api/auth/organization/set-active", { body: { organizationId: company } });
	expect(picked.status, await picked.clone().text()).toBe(200);
	const there = { ...person, company, cookie: mergeCookies(person.cookie, picked) };
	return { person: there, token: await connect(there) };
}

// Someone who was removed, invited to the same company again, and a member again once they accept: as in
// ../helpers/sign-in.ts, for a person who has an account already.
export async function invitedAgain(inviter: Person, person: Person, role: "builder" | "viewer" | "reviewer"): Promise<Person> {
	const sent = await by(inviter, "/api/v1/invitations", { body: { email: person.email, role } });
	expect(sent.status, await sent.clone().text()).toBe(200);
	const accepted = await by(person, "/api/auth/organization/accept-invitation", { body: { invitationId: testMailbox.lastInvitation(person.email) } });
	expect(accepted.status, await accepted.clone().text()).toBe(200);
	return { ...person, cookie: mergeCookies(person.cookie, accepted) };
}

// The made-up week has this many questions after its first check.
export const QUESTIONS = 15;

// The worker's recorded answers for a week's two checks.
export const CHECKED_TWICE = [
	{ call: "check_week" },
	{ say: "Checked. The questions wait for the builder." },
	{ call: "check_week" },
	{ say: "Checked again. The questions still open go to our reviewer." },
];

// What the week's process was started with: the outbox's own row, which the Workflow's parameters are made from.
export async function startedWith(company: string, process: string): Promise<Record<string, unknown> | undefined> {
	return asOwner(async (client) => {
		const result = await client.query("select payload from outbox where company = $1 and id = $2", [company, `process:${process}`]);
		return (result.rows[0] as { payload: Record<string, unknown> } | undefined)?.payload;
	});
}

// A member given another role, as a founder would give it.
export async function changeRole(company: string, principal: string, role: string): Promise<void> {
	await asOwner((client) => client.query("update members set role = $3 where company = $1 and principal = $2", [company, principal, role]));
}
