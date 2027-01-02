// The person's yes before a tool that can't be undone does anything (docs/long-work.md, "How the yes is given";
// spec.md, section 16). My co-founder's draft of 2 January 2027.
//
// - Where the AI app can ask, the person ticks one box in the app's own form, and the app calls again with their
//   answer and our seal. Where it can't, the tool gives the question and a code in words, and does nothing until a
//   second call brings the code. Nothing then proves that the person was asked, so such a tool is also marked as
//   one that can't be undone, and an app may ask them by itself.
// - The seal (./seal.ts) holds for the same person, company, tool and input, for 10 minutes. A yes for anything
//   else, or too late, is refused, and nothing is done.
// - Only a box they ticked themselves is a yes. No, a closed question, an empty box and an answer Ledger Desk
//   can't read never are.
// - An app that says it can show a question may still not show it: Claude did so on 2 January 2027, and gave up
//   after two minutes. So nothing but a real yes waits for one, and the same start is always on Ledger Desk's page.
import { inputRequired, type InputRequiredResult, inputResponse, type ServerContext } from "@modelcontextprotocol/server";
import { cannot, type Confirmation, type PersonAnswer } from "../tools/for-people";
import type { App } from "./protocol";
import { type Bound, openYes, sealYes, YES_MINUTES } from "./seal";

// A question for the person, which the AI app puts to them.
export interface Asked {
	readonly asks: true;
	readonly through: InputRequiredResult;
}

// The names an answer comes back under: the question, and the form's one box.
const CONFIRM = "confirm";
const YES = "yes";

const again = "Call it again without one to ask the user anew.";
const notOurs = () => cannot(`Nothing was done: that isn't a yes Ledger Desk asked this user for, for this. ${again}`);
const tooLate = () => cannot(`Nothing was done: the yes came too long after the question, and it counts for ${YES_MINUTES} minutes. ${again}`);
// The app answered in a shape MCP's library drops, so what the person chose never arrived. Asking again would only
// bring the same answer, so the question isn't put a second time.
const unreadable = () => cannot("Nothing was done: Ledger Desk couldn't read the answer this app sent to its question, so it can't take the user's yes here. The user can do this on Ledger Desk's own page instead.");

// Their yes to this very call, by its ID, or what the call is answered with instead.
export function theirYes(asked: Confirmation, bound: Bound, { secret, app, ctx, code }: { secret: string; app: App; ctx: ServerContext; code: string | undefined }): { yes: string } | Asked | PersonAnswer {
	const now = Date.now();
	if (!app.form) {
		// A model may send an empty code where it has none.
		if (code === undefined || code.trim() === "") return asked.withCode(sealYes(secret, "code", bound, now));
		const seal = openYes(secret, "code", bound, code.trim(), now);
		if (seal.ok) return { yes: seal.id };
		return seal.reason === "expired" ? tooLate() : notOurs();
	}
	const state: unknown = ctx.mcpReq.requestState();
	if (ctx.mcpReq.droppedInputResponseKeys?.includes(CONFIRM)) return unreadable();
	const said = inputResponse(ctx.mcpReq.inputResponses, CONFIRM);
	if (typeof state !== "string" || said.kind !== "elicit") {
		// Not asked yet, or half of the answer got lost on the way. The box isn't marked as required: Claude's page for
		// connectors asks for that, and an empty or missing one is no yes here anyway.
		const requestedSchema = { type: "object" as const, properties: { [YES]: { type: "boolean" as const, title: asked.box, default: false } } };
		return { asks: true, through: inputRequired({ inputRequests: { [CONFIRM]: inputRequired.elicit({ message: asked.question, requestedSchema }) }, requestState: sealYes(secret, "state", bound, now) }) };
	}
	const seal = openYes(secret, "state", bound, state, now);
	if (!seal.ok && seal.reason === "invalid") return notOurs();
	if (said.action !== "accept" || said.content?.[YES] !== true) return asked.declined;
	return seal.ok ? { yes: seal.id } : tooLate();
}
