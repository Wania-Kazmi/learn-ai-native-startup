// One table of who may do what (spec.md, section 13.1). The door's grants are made from it, and every
// tool, every start of a week's process and every route checks it before it acts. A role the table
// doesn't name for a thing is refused. My co-founder's draft of 26 December 2026, from my choice of
// roles that day (founder, builder, reviewer and viewer, where my builder is the step's "owner").

export const ROLES = ["founder", "builder", "reviewer", "viewer", "worker", "feed", "system"] as const;
export type Role = (typeof ROLES)[number];

// The roles a person can hold, through the page or my script. The worker and a feed are members by the
// company's settings; the hourly check is never a member.
export const PEOPLE_ROLES = ["founder", "builder", "reviewer", "viewer"] as const;
export type PersonRole = (typeof PEOPLE_ROLES)[number];

export const ROLE_TABLE = {
	import_week: ["builder", "feed"],
	add_paper: ["builder"],
	record_answer: ["builder"],
	sent_everything: ["builder"],
	send_message: ["builder"],
	record_review: ["reviewer"],
	// Only through the review page, from the link's own reviewer, signed in (spec.md, section 13.5).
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
	// A builder or a viewer.
	invite_staff: ["builder", "founder"],
	remove_staff: ["builder", "founder"],
	invite_reviewer: ["founder"],
	remove_reviewer: ["founder"],
	// No route yet.
	change_settings: ["founder"],
	stop_worker: ["founder"],
} as const satisfies Record<string, readonly Role[]>;

export type Action = keyof typeof ROLE_TABLE;

const isAction = (action: string): action is Action => Object.hasOwn(ROLE_TABLE, action);

// Whether a role may do a thing. A role or a thing the table doesn't know may do nothing.
export function may(role: string | null | undefined, action: string): boolean {
	if (role === null || role === undefined || !isAction(action)) return false;
	return (ROLE_TABLE[action] as readonly string[]).includes(role);
}

// The words of a refusal by the table, the door's too: who was refused, and who may.
export function refusalOf(role: string | null | undefined, action: string): string {
	if (role === null || role === undefined) return `Who is asking isn't an active member of this company, so they can't ${action}.`;
	const allowed = isAction(action) ? (ROLE_TABLE[action] as readonly string[]) : [];
	const who = allowed.map((name) => `a ${name}`);
	const only = who.length === 0 ? "nobody may" : `only ${who.length === 1 ? who[0] : `${who.slice(0, -1).join(", ")} or ${who.at(-1)}`} may`;
	return `The role contract doesn't let a ${role} ${action}: ${only}.`;
}

// For each role, the operations among these that the table lets it do, in the order given: the door's
// grants.
export function grantsFor(operations: readonly string[]): Readonly<Record<Role, readonly string[]>> {
	const grants = {} as Record<Role, readonly string[]>;
	for (const role of ROLES) grants[role] = operations.filter((operation) => may(role, operation));
	return grants;
}
