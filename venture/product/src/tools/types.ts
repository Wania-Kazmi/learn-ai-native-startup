// What a tool is, and what it may use (spec.md, section 4). Each tool is defined once in src/tools/:
// its name, its description for the model, its input schema (Zod), whether it only reads, the role
// it needs, whether the model is offered it, and its code. The week's worker runs these. The connector
// (step 21) lists tools of its own for people, from this same folder (./for-people.ts), and shares only
// record_answer, which the page's chat uses too.
//
// A tool gets everything from its context, never from its input: the caller (the company and who
// acts), the week, the door to the builder's records, Ledger Desk's own records, the reader, and a
// way to keep a key or a value across a crash and a rerun. No tool imports a database driver, a
// database module or an adapter.
import type { z } from "zod";
import type { Caller, Door, WeekView } from "../dsor/door";
import type { LedgerRecords } from "../ledger/records";
import type { ProcessRecords } from "../process/records";
import type { DateOrder } from "../week/import";
import type { PaperMediaType } from "../week/media";

export type Role = "builder" | "worker" | "reviewer" | "founder";

// A tool's answer: words or JSON text for whoever called it (the model, or the builder's upload),
// and whether the tool did what it was asked. Never a paper's bytes, never an approval link.
export interface ToolAnswer {
	readonly text: string;
	readonly isError?: boolean;
	// The tool couldn't finish now, for a reason that passes, such as a database that can't be reached:
	// what it was asked to do isn't done yet, and can be asked again.
	readonly unfinished?: boolean;
	// The same answer as plain JSON, for code that calls the tool.
	readonly data?: unknown;
}

// A tool that waits for a person: its answer comes through `key`, or never, by `until`. It holds no
// process meanwhile, and runs again, with `woken` set, when one of them comes.
export interface ToolWait {
	readonly wait: { readonly key: string; readonly until: number };
}

// Our reviewer's answer, as the review link delivered it.
export interface ReviewAnswer {
	decision: "approve" | "reject";
	reason?: string;
}

export interface ToolContext {
	// Who calls, for which company: from the week's object's name (from step 20, the sign-in), never
	// from a tool's input.
	readonly caller: Caller;
	readonly week: string;
	// The release the conversation started on, when the tool runs in one.
	readonly release?: string;
	readonly door: Door;
	readonly records: LedgerRecords;
	// The week's process and its case file (from step 19), in Ledger Desk's own records too.
	readonly process: ProcessRecords;
	// The week as the week's object read it, through the door as the worker, for a person the door
	// doesn't let read a week (our reviewer, step 19's record_review). Set only by that trusted code,
	// never from a tool's input.
	readonly seen?: WeekView;
	// Two more things only that trusted code may say, beside a tool's input. For import_week: which comes
	// first in the export's dates, when the builder was asked (src/week/import.ts). For record_answer:
	// that this answer must not go on top of another one, given since its page was opened.
	readonly dateOrder?: DateOrder;
	readonly unlessAnswered?: boolean;
	// The reader model's answer for one picture, as text. The picture goes to the reader only, never
	// into the worker's conversation.
	readPaper(bytes: Uint8Array, mediaType: PaperMediaType): Promise<string>;
	// A value worked out once for this call and kept, so a rerun after a crash gets the same one: an
	// idempotency key saved before the outside call, or the payload sent under it. The value must be
	// plain JSON. In the worker it is Pi's api.memo(); for an upload, it is kept under the upload's
	// operation ID.
	keep<T>(name: string, make: () => T | Promise<T>): Promise<T>;
	// A value worked out once for the whole week and kept in the week's Durable Object, across tool
	// calls and crashes: a paper's reading, so a paper is never read twice. A value that couldn't be
	// worked out (its make threw) isn't kept, and is tried again next time.
	remember<T>(name: string, make: () => T | Promise<T>): Promise<T>;
	// The clock that decides expiry: the Worker's own.
	now(): number;
	// A point where a test can stop the tool, as a crash would (src/testing/holds.ts).
	hold(name: string): Promise<void>;
	// For a tool that waited: what its key holds now.
	answer(key: string): Promise<{ kind: "value"; value: ReviewAnswer } | { kind: "expired" } | undefined>;
	// Tells the host which approval the call waits on, so our reviewer's click can wake it.
	waitsFor?(approval: string): void;
}

export interface ToolDefinition<Input = unknown> {
	readonly name: string;
	readonly description: string;
	readonly input: z.ZodType<Input>;
	// The shape of its answer's data, for the connector's list (from step 21).
	readonly output?: z.ZodType;
	readonly annotations: { readonly readOnlyHint: boolean; readonly destructiveHint: false };
	readonly role: Role;
	readonly offeredToModel: boolean;
	run(input: Input, context: ToolContext): Promise<ToolAnswer | ToolWait>;
}

export const isWait = (outcome: ToolAnswer | ToolWait): outcome is ToolWait => "wait" in outcome;

export function defineLedgerTool<Input>(tool: ToolDefinition<Input>): ToolDefinition<Input> {
	return tool;
}
