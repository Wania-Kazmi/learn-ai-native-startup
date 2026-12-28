// The tests' way to a week's worker (spec.md, sections 1, 4, 5 and 7): its Durable Object, what the
// recorded models answer and see, and our reviewer's click.
//
// The worker's tests use recorded model answers only (src/recorded.ts): recordedPi for the worker and
// recordedReader for the paper reader, so they need no key and no network.
import { env, exports } from "cloudflare:workers";
import { fauxAssistantMessage, fauxToolCall, type FauxResponseStep } from "@earendil-works/pi-ai/providers/faux";
import { expect } from "vitest";
import ledgerDesk from "../../src/index";
import { recordedPi, recordedReader } from "../../src/recorded";
import { decisions, PRINCIPALS } from "./db";
import { ORIGIN, signInAs } from "./sign-in";
import { until } from "./wait";
import { base64Of, WEEK, WEEK_FILE, weekCsv, weekObjectName, type ReaderAnswer } from "./week";

export const DAY = 24 * 60 * 60 * 1000;
// The tests that stop an object or wait for an approval get longer.
export const LONG = 30_000;

// The calls the tests make on a week's Durable Object.
export interface Approval {
	id: string;
	week: string;
	reviewer: string;
	status: "waiting" | "approved" | "rejected" | "expired";
	expiresAt: number;
	link: string;
}

export interface WeekWorker {
	// The builder's uploads, made on the builder's behalf, outside the model's run (spec.md, section 1).
	importWeek(principal: string, csv: string, fileName: string, operationId: string): Promise<{ status: string; week?: string }>;
	addPaper(principal: string, bytes: Uint8Array, fileName: string, operationId: string): Promise<{ status: string; paper?: string; duplicateOf?: string }>;
	// A message to the worker: it returns at once, and result() waits for the run to finish.
	start(message: string, operationId: string): Promise<{ accepted: boolean }>;
	result(operationId: string): Promise<{ status: string; text?: string }>;
	// The approvals the worker asked for, each with its signed link, for me (spec.md, section 5).
	approvals(): Promise<Approval[]>;
}

// The week's object of a company: its name gives the company and the week, and nothing else does.
export function weekWorker(company: string, week: string = WEEK): WeekWorker {
	const namespace = (exports as unknown as { WeekWorker?: DurableObjectNamespace }).WeekWorker;
	if (!namespace) throw new Error("The Worker exports no WeekWorker yet.");
	return namespace.getByName(weekObjectName(company, week)) as unknown as WeekWorker;
}

export const stub = (worker: WeekWorker) => worker as unknown as DurableObjectStub;

export async function importTheWeek(company: string): Promise<WeekWorker> {
	const worker = weekWorker(company);
	expect(await worker.importWeek(PRINCIPALS.builder, weekCsv, WEEK_FILE, "op-import")).toMatchObject({ status: "imported", week: WEEK });
	return worker;
}

// What the recorded worker model does at each call, in order: call a tool, or say something
// (after waiting, if the step says so, until a test lets it).
export type Step = { call: string; args?: Record<string, string> } | { say: string; after?: () => boolean };

type SystemPart = string | { text: string }[];
const textOf = (content: SystemPart) => (typeof content === "string" ? content : content.map((part) => part.text).join(""));

// What a test can see of the recorded model: a copy of what the worker sent it at each call, kept at
// the moment of the call. The conversation is JSON text, without the system messages; the system
// text is the instructions the worker sent, kept apart.
export class Recording {
	readonly #calls: { conversation: string; system: string }[] = [];

	keep(conversation: string, system: string): void {
		this.#calls.push({ conversation, system });
	}

	calls(): number {
		return this.#calls.length;
	}

	#call(call: number): { conversation: string; system: string } {
		const kept = this.#calls[call - 1];
		if (kept === undefined) throw new Error(`The model was called ${this.#calls.length} times, so there is no call ${call}.`);
		return kept;
	}

	// The conversation the model was sent at a call (the first call is 1).
	conversation(call: number): string {
		return this.#call(call).conversation;
	}

	// The system text (the instructions and their sections) the model was sent at a call.
	system(call: number): string {
		return this.#call(call).system;
	}

	// The last message of a call's conversation: the result of the tool the model called before.
	lastMessage(call: number): { role?: string; toolName?: string; isError?: boolean; content?: unknown } {
		const messages = JSON.parse(this.conversation(call)) as { role?: string }[];
		return messages.at(-1) ?? {};
	}
}

export function script(steps: Step[]): Recording {
	const recording = new Recording();
	recordedPi.setResponses(
		steps.map(
			(step): FauxResponseStep =>
				async (context) => {
					const system = context.messages
						.flatMap((message) =>
							message.role === "system" ? [textOf(message.content), ...Object.values(message.sections ?? {}).filter((section) => section !== null)] : [],
						)
						.join("\n");
					const conversation = context.messages
						.filter((message) => message.role !== "system")
						.map((message) =>
							message.role === "toolResult"
								? { role: message.role, toolName: message.toolName, isError: message.isError, content: message.content }
								: { role: message.role, content: message.content },
						);
					recording.keep(JSON.stringify(conversation), system);
					if ("call" in step) return fauxAssistantMessage([fauxToolCall(step.call, step.args ?? {})], { stopReason: "toolUse" });
					const may = step.after;
					if (may) while (!may()) await new Promise((resolve) => setTimeout(resolve, 10));
					return fauxAssistantMessage(step.say);
				},
		),
	);
	return recording;
}

// What the reader model reads from each paper, in the order the papers are read.
export function readings(...answers: (ReaderAnswer | string)[]): void {
	recordedReader.setResponses(answers.map((answer) => fauxAssistantMessage(typeof answer === "string" ? answer : JSON.stringify(answer))));
}

// Our reviewer's click: the page behind the link posts the token and the decision. Who decides
// comes from the token; anything else in the body is ignored.
//
// From step 20 (spec.md, section 13.5), the link works only for its own reviewer, signed in. So the
// person the link names signs in first, with a made-up code (./sign-in.ts), once for each company and
// principal, and the click carries their session and Ledger Desk's own origin. A link whose claims
// can't be read is sent without a session: the review page refuses it before it looks at one. My
// co-founder's change of 26 December 2026, with my yes that day; no test's own checks changed.
const IncomingRequest = Request<unknown, IncomingRequestCfProperties>;

const reviewerCookies = new Map<string, Promise<string>>();

// The company and reviewer a link names, read without checking its signature: only to know whom to
// sign in as. The review page checks the link itself.
function namedIn(token: string): { company: string; reviewer: string } | undefined {
	try {
		const body = token.split(".")[0] ?? "";
		const json = atob(body.replaceAll("-", "+").replaceAll("_", "/") + "=".repeat((4 - (body.length % 4)) % 4));
		const claims = JSON.parse(json) as { company?: unknown; reviewer?: unknown };
		return typeof claims.company === "string" && typeof claims.reviewer === "string" ? { company: claims.company, reviewer: claims.reviewer } : undefined;
	} catch {
		return undefined;
	}
}

// The named person's session, signed in once and kept. A sign-in that fails (a link changed into a
// name no address can hold) sends the click without a session.
function reviewerCookie(company: string, reviewer: string): Promise<string | undefined> {
	const key = `${company}\n${reviewer}`;
	let cookie = reviewerCookies.get(key);
	if (cookie === undefined) {
		cookie = signInAs(company, reviewer).then((person) => person.cookie);
		reviewerCookies.set(key, cookie);
		cookie.catch(() => reviewerCookies.delete(key));
	}
	return cookie.catch(() => undefined);
}

export async function review(token: string, decision: "approve" | "reject", reason?: string, extra: Record<string, unknown> = {}): Promise<Response> {
	const body = JSON.stringify({ ...extra, token, decision, ...(reason === undefined ? {} : { reason }) });
	const named = namedIn(token);
	const cookie = named === undefined ? undefined : await reviewerCookie(named.company, named.reviewer);
	const headers: Record<string, string> = { "content-type": "application/json", origin: ORIGIN, ...(cookie === undefined ? {} : { cookie }) };
	return ledgerDesk.fetch(new IncomingRequest("http://localhost/review", { method: "POST", headers, body }), env);
}

export const tokenOf = (link: string) => new URL(link, "http://localhost").searchParams.get("token") ?? "";

export async function waitingApproval(worker: WeekWorker): Promise<Approval> {
	let waiting: Approval | undefined;
	await until(async () => {
		waiting = (await worker.approvals()).find((approval) => approval.status === "waiting");
		return waiting !== undefined;
	}, "an approval waiting for our reviewer");
	if (!waiting) throw new Error("No approval is waiting.");
	return waiting;
}

export const sendBackDecisions = async (company: string) => (await decisions(company)).filter((decision) => decision.operation === "send_back_week");

// The link is a key: the model never sees it, at any call (spec.md, section 5).
export function expectLinkNeverShown(model: Recording, approval: Approval): void {
	const token = tokenOf(approval.link);
	expect(token.length).toBeGreaterThan(0);
	for (let call = 1; call <= model.calls(); call++) {
		expect(model.conversation(call), `call ${call}`).not.toContain(token);
		expect(model.system(call), `call ${call}`).not.toContain(token);
	}
}

// A paper never enters the worker's conversation: no picture, and not its bytes in any form
// (spec.md, section 4).
export function expectNoPaperShown(model: Recording, papers: Uint8Array[]): void {
	for (let call = 1; call <= model.calls(); call++) {
		const conversation = model.conversation(call);
		expect(conversation, `call ${call}`).not.toMatch(/"type":"image"/);
		for (const paper of papers) expect(conversation, `call ${call}`).not.toContain(base64Of(paper));
	}
}
