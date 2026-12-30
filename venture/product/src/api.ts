// The small API behind Ledger Desk's own page (spec.md, sections 13.4 and 13.6). My co-founder's draft
// of 26 December 2026.
//
// - Every route admits the request through the tenant module first (src/tenant.ts): the company is
//   always the one the person picked in their session, read again in `members`.
// - Then a week's route checks the one table (src/roles.ts), before it reads the body, and calls the
//   week's object. For a change, the object checks the person's role again in the database, and the
//   door again for its commands. An invitation or a removal reads whose role it is about first.
// - These addresses take no query, and every body is read strictly: a key the route doesn't name, a
//   company among them, is refused (400).
// - The chat runs no model: its reply is fixed words and the week's open questions. Nothing in it
//   approves a week.
import { exports } from "cloudflare:workers";
import { isAPIError } from "better-auth/api";
import { z } from "zod";
import { type AuthEnv, authSettings, INVITABLE_ROLES, withAuth } from "./auth";
import { API_BASE } from "./door-paths";
import { inCompany } from "./ledger/records";
import { addressLimitFor, takeBack, withinAddressLimit } from "./limits";
import { readAtMost } from "./process/feed";
import type { ProcessRecord } from "./process/records";
import { verifyReceiptLink } from "./receipt-link";
import { type Action, may, refusalOf } from "./roles";
import { sheetObjectKey, XLSX_TYPE } from "./sheet/week-sheet";
import { admit, answer, fromOurPage, type Tenant } from "./tenant";
import { bytesOf, MAX_BASE64_CHARACTERS } from "./tools/add-paper";
import { importWeek } from "./tools/import-week";
import { recordReview } from "./tools/record-review";
import { sha256Hex } from "./week/canonical";
import { isIsoWeek } from "./week/dates";
import { type BuilderQuestion, type WeekApproval, weekObjectName } from "./week-worker";

export interface ApiEnv extends AuthEnv {
	readonly PAPERS: R2Bucket;
	readonly APPROVAL_SECRET: string;
}

type Answer = { status: string; [detail: string]: unknown };

// What the routes ask of a week's object. Each call names the person, by their principal.
interface WeekForPeople {
	importWeek(principal: string, csv: string, fileName: string, operationId: string): Promise<Answer>;
	addPaper(principal: string, bytes: Uint8Array, fileName: string, operationId: string): Promise<Answer>;
	sentEverything(principal: string, operationId: string): Promise<Answer>;
	message(principal: string, text: string, operationId: string): Promise<Answer>;
	answer(principal: string, input: { question: string; words?: string; notSure?: true }, operationId: string): Promise<Answer>;
	review(principal: string, input: z.infer<typeof recordReview.input>, operationId: string): Promise<Answer>;
	approvals(): Promise<WeekApproval[]>;
	builderQuestions(): Promise<BuilderQuestion[]>;
	processState(): Promise<ProcessRecord | undefined>;
}

// The week's object of the person's own company: its name gives the company and the week.
const weekOf = (tenant: Tenant, week: string) => exports.WeekWorker.getByName(weekObjectName(tenant.company, week)) as unknown as WeekForPeople;

// An ID the page makes for each request, so the same request sent twice is handled once. It is the
// person's own: two people's requests never share one.
const RequestId = z.string().regex(/^[A-Za-z0-9_-]{8,64}$/);
const operationOf = (kind: string, tenant: Tenant, id: string) => `${kind}:${tenant.principal}:${id}`;

const Chat = z
	.strictObject({
		messageId: RequestId,
		text: z.string().max(4000).optional(),
		answer: z.strictObject({ question: z.string().min(1).max(200), notSure: z.literal(true).optional() }).optional(),
		photo: z.strictObject({ fileName: z.string().min(1).max(255), base64: z.string().min(1).max(MAX_BASE64_CHARACTERS) }).optional(),
	})
	.refine((chat) => (chat.text ?? "").trim() !== "" || chat.answer !== undefined || chat.photo !== undefined, "A message holds words, an answer or a photo.")
	.refine((chat) => !(chat.answer?.notSure === true && (chat.text ?? "").trim() !== ""), "An answer is its words, or that you're not sure, not both.");

const Invite = z.strictObject({ email: z.email().max(254), role: z.enum(INVITABLE_ROLES) });
const Remove = z.strictObject({ email: z.email().max(254) });
const WithRequestId = z.looseObject({ requestId: RequestId });

const WEEK_ROUTE = /^\/api\/v1\/weeks\/([^/]+)(?:\/(export|sent-everything|chat|reviews|approvals|spreadsheet))?$/;

async function bodyOf(request: Request): Promise<unknown> {
	return request.json().catch(() => undefined);
}

function jsonOf(body: Uint8Array): unknown {
	try {
		return JSON.parse(new TextDecoder().decode(body));
	} catch {
		return undefined;
	}
}

const unreadable = (tenant: Tenant, why = "That request can't be read.") => answer(400, { error: why }, tenant.cookies);

// The request ID, and the rest of the body for the tool's own schema to read strictly.
function split(body: unknown): { requestId: string; rest: Record<string, unknown> } | undefined {
	const parsed = WithRequestId.safeParse(body);
	if (!parsed.success) return undefined;
	const { requestId, ...rest } = parsed.data;
	return { requestId, rest };
}

function forbidden(tenant: Tenant, action: Action): Response | undefined {
	return may(tenant.role, action) ? undefined : answer(403, { error: refusalOf(tenant.role, action) }, tenant.cookies);
}

function authFailure(tenant: Tenant, error: unknown): Response {
	if (isAPIError(error)) return answer(error.statusCode, { error: error.body?.message ?? "Sign-in refused this request." }, tenant.cookies);
	throw error;
}

// Anything that fails unexpectedly answers in words the page can show, never the platform's own error
// page. Part of what was sent may be kept: the page offers to send it again with the same ID.
export async function apiRoute(request: Request, env: ApiEnv, ctx?: ExecutionContext): Promise<Response> {
	try {
		return await route(request, env, ctx);
	} catch (error) {
		console.error(`An /api/v1 request failed: ${error instanceof Error ? error.message : String(error)}`);
		return answer(500, { error: "Something went wrong at Ledger Desk." });
	}
}

async function route(request: Request, env: ApiEnv, ctx?: ExecutionContext): Promise<Response> {
	const url = new URL(request.url);
	if (url.search !== "") return answer(400, { error: "These addresses take no query: your company comes from your sign-in." });
	if (url.pathname === `${API_BASE}/receipts`) return receiptByLink(request, env);
	const admission = await admit(request, env, ctx);
	if (!admission.ok) return admission.response;
	const tenant = admission.tenant;
	const path = url.pathname.replace(/\/+$/, "");
	const wrongMethod = (allowed: string) => new Response(null, { status: 405, headers: { allow: allowed } });

	if (path === `${API_BASE}/me`) {
		if (request.method !== "GET") return wrongMethod("GET");
		return answer(200, { email: tenant.email, company: tenant.company, role: tenant.role, page: tenant.page }, tenant.cookies);
	}
	if (path === `${API_BASE}/invitations`) {
		if (request.method !== "POST") return wrongMethod("POST");
		return invite(request, env, ctx, tenant);
	}
	if (path === `${API_BASE}/members/remove`) {
		if (request.method !== "POST") return wrongMethod("POST");
		return remove(request, env, ctx, tenant);
	}

	const found = WEEK_ROUTE.exec(path);
	let week = "";
	try {
		week = decodeURIComponent(found?.[1] ?? "");
	} catch {
		week = "";
	}
	if (found === null || !isIsoWeek(week)) return answer(404, { error: "Not found." }, tenant.cookies);
	const part = found[2] ?? "";
	const method = part === "" || part === "approvals" || part === "spreadsheet" ? "GET" : "POST";
	if (request.method !== method) return wrongMethod(method);

	switch (part) {
		case "":
			return readWeek(tenant, week);
		case "export":
			return exportIn(request, tenant, week);
		case "sent-everything":
			return sentEverything(request, tenant, week);
		case "chat":
			return chat(request, tenant, week);
		case "reviews":
			return reviewField(request, tenant, week);
		case "approvals":
			return approvalsFor(tenant, week);
		default:
			return spreadsheet(env, tenant, week);
	}
}

const LinkedReceipt = z.strictObject({ token: z.string().min(1).max(4000), fileName: z.string().min(1).max(255), base64: z.string().min(1).max(MAX_BASE64_CHARACTERS) });

// The largest such request: the file, and room for the token and the file's name. A phone on a slow
// connection gets a minute to send it.
const MOST_RECEIPT_BYTES = MAX_BASE64_CHARACTERS + 8 * 1024;
const RECEIPT_DEADLINE_MS = 60_000;

// A receipt sent through the connector's link (spec.md, section 14), the one route without a sign-in:
// the signed link names the company, the week and the builder who asked for it. The week's object still
// checks that they are an active builder. The same file sent again under the same name is the same
// request; under another name it is a new one, which finds the receipt already kept.
async function receiptByLink(request: Request, env: ApiEnv): Promise<Response> {
	if (request.method !== "POST") return new Response(null, { status: 405, headers: { allow: "POST" } });
	if (!fromOurPage(request, env)) return answer(403, { error: "This request didn't come from Ledger Desk's own page." });
	// Anyone can post here, so no more is read than a receipt can need.
	const read = await readAtMost(request, MOST_RECEIPT_BYTES, RECEIPT_DEADLINE_MS);
	if (!read.ok) return read.why === "too-large" ? answer(413, { error: "That file is over 5 MB. Send a smaller photo." }) : answer(408, { error: "The receipt took too long to arrive. Try again on a better connection." });
	const parsed = LinkedReceipt.safeParse(jsonOf(read.body));
	if (!parsed.success) return answer(400, { error: "That request can't be read." });
	const link = await verifyReceiptLink(env.APPROVAL_SECRET, parsed.data.token, Date.now());
	if (!link.ok) return link.reason === "expired" ? answer(410, { error: "This link has expired. Ask for a new one in Claude or ChatGPT." }) : answer(403, { error: "This link isn't one of Ledger Desk's." });
	const bytes = bytesOf(parsed.data.base64);
	if (bytes === undefined || bytes.length === 0) return answer(400, { error: "The photo can't be read." });
	const { company, week, principal } = link.claims;
	const worker = exports.WeekWorker.getByName(weekObjectName(company, week)) as unknown as WeekForPeople;
	const kept = await worker.addPaper(principal, bytes, parsed.data.fileName, `receipt-link:${principal}:${sha256Hex(JSON.stringify([parsed.data.fileName, parsed.data.base64]))}`);
	return answer(200, kept.status === "added" ? kept : { status: kept.status, reason: receiptWords(kept) });
}

// Why a receipt wasn't kept, for the person at the page: the door's own words hold codes and names
// that are Ledger Desk's.
function receiptWords(kept: Answer): string {
	const why = String(kept.reason ?? "");
	if (kept.status !== "refused") return "Ledger Desk can't tell yet whether your receipt was kept. Send it again in a moment: the same file is kept once.";
	if (why.includes("(CONFLICT)")) return "This week already went back, so it takes no more receipts. Ask Ledger Desk about a late one.";
	if (why.includes("isn't a JPEG")) return "That file isn't a photo or PDF Ledger Desk can read. Send a JPEG, PNG, GIF or WebP photo, or a PDF.";
	if (why.includes("over 5 MB")) return "That file is over 5 MB. Send a smaller photo.";
	return "Your receipt wasn't kept. Ask for a new link in Claude or ChatGPT, and send it again.";
}

async function readWeek(tenant: Tenant, week: string): Promise<Response> {
	const refused = forbidden(tenant, "read_week");
	if (refused) return refused;
	const worker = weekOf(tenant, week);
	const [process, questions] = await Promise.all([worker.processState(), worker.builderQuestions()]);
	return answer(
		200,
		{
			week,
			process: process === undefined ? null : { state: process.state, run: process.run, exportIn: process.exportInAt !== null, sentEverything: process.sentEverythingAt !== null },
			questions,
		},
		tenant.cookies,
	);
}

async function exportIn(request: Request, tenant: Tenant, week: string): Promise<Response> {
	const refused = forbidden(tenant, "import_week");
	if (refused) return refused;
	const split_ = split(await bodyOf(request));
	const parsed = importWeek.input.safeParse(split_?.rest);
	if (split_ === undefined || !parsed.success) return unreadable(tenant);
	const result = await weekOf(tenant, week).importWeek(tenant.principal, parsed.data.csv, parsed.data.fileName, operationOf("export", tenant, split_.requestId));
	return answer(200, result, tenant.cookies);
}

async function sentEverything(request: Request, tenant: Tenant, week: string): Promise<Response> {
	const refused = forbidden(tenant, "sent_everything");
	if (refused) return refused;
	const parsed = z.strictObject({ requestId: RequestId }).safeParse(await bodyOf(request));
	if (!parsed.success) return unreadable(tenant);
	const result = await weekOf(tenant, week).sentEverything(tenant.principal, operationOf("sent", tenant, parsed.data.requestId));
	// Why a week can't start yet names releases and the stop switch, which are mine, not the builder's:
	// they are told only how the start stands.
	const start = result.start as { status: string } | undefined;
	return answer(200, start === undefined ? result : { status: result.status, start: { status: start.status } }, tenant.cookies);
}

async function reviewField(request: Request, tenant: Tenant, week: string): Promise<Response> {
	const refused = forbidden(tenant, "record_review");
	if (refused) return refused;
	const split_ = split(await bodyOf(request));
	const parsed = recordReview.input.safeParse(split_?.rest);
	if (split_ === undefined || !parsed.success) return unreadable(tenant);
	const result = await weekOf(tenant, week).review(tenant.principal, parsed.data, operationOf("review", tenant, split_.requestId));
	return answer(200, result, tenant.cookies);
}

// The approvals that name this reviewer, with their signed links. Our reviewer opens a link and
// approves on the review page, signed in: never here, and never in the chat.
async function approvalsFor(tenant: Tenant, week: string): Promise<Response> {
	const refused = forbidden(tenant, "approve_week");
	if (refused) return refused;
	const approvals = (await weekOf(tenant, week).approvals()).filter((approval) => approval.reviewer === tenant.principal);
	return answer(200, { approvals: approvals.map(({ id, status, expiresAt, link }) => ({ id, status, expiresAt, link })) }, tenant.cookies);
}

// The checked week's spreadsheet, once the week's process sent it back.
async function spreadsheet(env: ApiEnv, tenant: Tenant, week: string): Promise<Response> {
	const refused = forbidden(tenant, "download_sheet");
	if (refused) return refused;
	const process = await weekOf(tenant, week).processState();
	const object = process?.id && process.state === "sent-back" ? await env.PAPERS.get(sheetObjectKey(tenant.company, week, process.id)) : null;
	if (object === null) return answer(404, { error: "This week hasn't gone back yet, so it has no spreadsheet." }, tenant.cookies);
	const headers = new Headers({ "content-type": XLSX_TYPE, "content-disposition": `attachment; filename="ledger-desk-${week}.xlsx"`, "cache-control": "no-store" });
	for (const cookie of tenant.cookies) headers.append("set-cookie", cookie);
	return new Response(object.body, { headers });
}

// Whether no check will read what is sent now: our reviewer was asked already, or the week's process
// ended. Even when it isn't over, the chat promises no check: the last one may be running.
async function checkIsOver(worker: WeekForPeople): Promise<boolean> {
	const [process, approvals] = await Promise.all([worker.processState(), worker.approvals()]);
	return approvals.length > 0 || (process !== undefined && !["waiting", "starting", "started"].includes(process.state));
}

// A part that wasn't kept, or that nobody can tell yet: only a refusal is a certain no.
function notKept(what: string, result: Answer): string {
	if (result.status === "refused") return `Your ${what} wasn't kept: ${String(result.reason ?? "it was refused.")}`;
	return `Ledger Desk can't tell yet whether your ${what} was kept.`;
}

// The chat (spec.md, section 13.6): an answer goes to record_answer, a photo to add_paper through the
// door, and words alone are a message in the case file, as reported data.
async function chat(request: Request, tenant: Tenant, week: string): Promise<Response> {
	const refused = forbidden(tenant, "send_message");
	if (refused) return refused;
	const parsed = Chat.safeParse(await bodyOf(request));
	if (!parsed.success) return unreadable(tenant);
	const message = parsed.data;
	const worker = weekOf(tenant, week);
	const operation = operationOf("chat", tenant, message.messageId);
	const words = (message.text ?? "").trim();
	const reply: Record<string, unknown> = {};
	const said: string[] = [];
	const reads = async () => ((await checkIsOver(worker)) ? "This week's checks are over, so none of them will read this." : "If another check of this week starts, it can read it, as information.");

	if (message.photo !== undefined) {
		const bytes = bytesOf(message.photo.base64);
		if (bytes === undefined || bytes.length === 0) return unreadable(tenant, "The photo can't be read.");
		const paper = await worker.addPaper(tenant.principal, bytes, message.photo.fileName, `${operation}:paper`);
		reply.paper = paper;
		said.push(paper.status === "added" ? `Your receipt is kept with the week's records. ${await reads()}` : notKept("receipt", paper));
	}
	if (message.answer !== undefined) {
		const given = message.answer.notSure === true ? { question: message.answer.question, notSure: true as const } : { question: message.answer.question, words };
		const answered = await worker.answer(tenant.principal, given, operation);
		reply.answer = answered;
		said.push(answered.status === "recorded" ? "Your answer is kept." : notKept("answer", answered));
	} else if (words !== "") {
		const kept = await worker.message(tenant.principal, message.text ?? "", operation);
		reply.message = kept;
		said.push(kept.status === "recorded" ? `Your message is kept with the week's records. ${message.photo === undefined ? await reads() : ""}`.trim() : notKept("message", kept));
	}
	reply.reply = said.join(" ");
	reply.questions = await worker.builderQuestions();
	return answer(200, reply, tenant.cookies);
}

// An invitation, by email: a builder invites builders and viewers; I invite those and our reviewer.
async function invite(request: Request, env: ApiEnv, ctx: ExecutionContext | undefined, tenant: Tenant): Promise<Response> {
	const parsed = Invite.safeParse(await bodyOf(request));
	const action: Action = parsed.success && parsed.data.role === "reviewer" ? "invite_reviewer" : "invite_staff";
	const refused = forbidden(tenant, action);
	if (refused) return refused;
	if (!parsed.success) return unreadable(tenant);
	const { email, role } = parsed.data;
	try {
		return await withAuth(env, ctx, async (auth, pool) => {
			// Counted for this company only, so no company learns that another invited the same person.
			const limit = addressLimitFor(authSettings(env).secret, "invitation", `${tenant.company} ${email}`);
			if (limit === undefined || !(await withinAddressLimit(pool, limit))) return answer(429, { error: "This address was invited too many times today. Try again tomorrow." }, tenant.cookies);
			let invitation: { expiresAt: Date };
			try {
				invitation = await auth.api.createInvitation({ body: { email, role, organizationId: tenant.company }, headers: request.headers });
			} catch (error) {
				// Refused, such as for an address already invited: no email went, so it doesn't count.
				await takeBack(pool, limit);
				throw error;
			}
			return answer(200, { invited: email.toLowerCase(), role, expiresAt: invitation.expiresAt }, tenant.cookies);
		});
	} catch (error) {
		return authFailure(tenant, error);
	}
}

// A removal: a builder removes builders and viewers; I remove those and our reviewer. Nobody removes a
// founder through the page. The person's row in members stays, inactive, and the invitations they sent
// are cancelled with it (migration 0004). For an address that is no member, a removal withdraws the
// invitation still waiting for it, by the same roles.
async function remove(request: Request, env: ApiEnv, ctx: ExecutionContext | undefined, tenant: Tenant): Promise<Response> {
	const anyone = may(tenant.role, "remove_staff") || may(tenant.role, "remove_reviewer");
	if (!anyone) return answer(403, { error: refusalOf(tenant.role, "remove_staff") }, tenant.cookies);
	const parsed = Remove.safeParse(await bodyOf(request));
	if (!parsed.success) return unreadable(tenant);
	const email = parsed.data.email.toLowerCase();
	const rows = await inCompany(env, tenant.company, (query) =>
		query(`select m.role from members m join auth."user" u on u.id = m.user_id where m.company = $1 and u.email = $2 and m.active`, [tenant.company, email]),
	);
	const role = (rows[0] as { role?: string } | undefined)?.role;
	if (role === undefined) return withdraw(env, ctx, tenant, email);
	if (role === "founder") return answer(403, { error: "Nobody removes a founder through the page." }, tenant.cookies);
	const refused = forbidden(tenant, role === "reviewer" ? "remove_reviewer" : "remove_staff");
	if (refused) return refused;
	try {
		await withAuth(env, ctx, (auth) => auth.api.removeMember({ body: { memberIdOrEmail: email, organizationId: tenant.company }, headers: request.headers }));
		return answer(200, { removed: email }, tenant.cookies);
	} catch (error) {
		return authFailure(tenant, error);
	}
}

// Only an invitation still waiting is cancelled, in one statement: Better Auth's own cancel would also
// write over one just accepted, and say it was withdrawn while the person is in.
async function withdraw(env: ApiEnv, ctx: ExecutionContext | undefined, tenant: Tenant, email: string): Promise<Response> {
	return withAuth(env, ctx, async (_auth, pool) => {
		const { rows } = await pool.query(`select id, role from auth.invitation where "organizationId" = $1 and email = $2 and status = 'pending' and "expiresAt" > now()`, [
			tenant.company,
			email,
		]);
		const waiting = rows as { id: string; role: string | null }[];
		if (waiting.length === 0) return answer(404, { error: "No active member of this company has that address, and no invitation waits for it." }, tenant.cookies);
		for (const { role } of waiting) {
			const refused = forbidden(tenant, role === "reviewer" ? "remove_reviewer" : "remove_staff");
			if (refused) return refused;
		}
		const cancelled = await pool.query(`update auth.invitation set status = 'canceled' where "organizationId" = $1 and id = any($2) and status = 'pending' returning id`, [
			tenant.company,
			waiting.map(({ id }) => id),
		]);
		if (cancelled.rows.length < waiting.length) return answer(409, { error: "This person has just answered the invitation. If they joined, remove them now." }, tenant.cookies);
		return answer(200, { withdrawn: email }, tenant.cookies);
	});
}
