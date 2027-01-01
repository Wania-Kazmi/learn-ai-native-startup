// What an upload answers the builder (spec.md, section 1): imported or added, or why not. The same
// upload sent again with the same operation ID gets the same answer.
import type { NotCommitted } from "./door-calls";
import { notCommitted } from "./door-calls";
import type { ToolAnswer } from "./types";

export type UploadStatus = "refused" | "unknown" | "failed";

// A refusal is final; an unknown outcome waits for a person; anything else may be sent again.
function statusOf(answer: NotCommitted): UploadStatus {
	if (answer.outcome === "DENIED" || answer.outcome === "IDEMPOTENCY_CONFLICT" || answer.outcome === "PENDING_APPROVAL") return "refused";
	if (answer.outcome === "OUTCOME_UNKNOWN") return "unknown";
	return "failed";
}

export function uploadNotDone(answer: NotCommitted, doing: string): ToolAnswer {
	const words = notCommitted(answer, doing);
	return { ...words, data: { status: statusOf(answer), reason: words.text } };
}

// `asks`: what the import still needs from the builder, when that is all that stands in its way.
export function uploadRefused(reason: string, asks?: "date-order"): ToolAnswer {
	return { text: reason, isError: true, data: { status: "refused", reason, ...(asks === undefined ? {} : { asks }) } };
}
