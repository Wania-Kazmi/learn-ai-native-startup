// add_paper (spec.md, section 4): a paper the builder sent for the week, as base64, through the door,
// which works out its kind and hash from its bytes, stores the file once under the company's key and
// records it. The same file again gets the first paper's ID back, marked as its duplicate. Not
// offered to the model: the builder's upload comes in on the builder's behalf, outside the model's
// run.
import { z } from "zod";
import type { AddedPaper } from "../dsor/port";
import { command } from "./door-calls";
import { defineLedgerTool } from "./types";
import { uploadNotDone, uploadRefused } from "./uploads";

// A little over 5 MB once decoded, so the door, not this schema, refuses a file over 5 MB, and says so.
// The chat (src/api.ts) reads a photo with the same limit and decoder.
export const MAX_BASE64_CHARACTERS = 7_200_000;

export function bytesOf(base64: string): Uint8Array | undefined {
	try {
		const binary = atob(base64);
		return Uint8Array.from(binary, (char) => char.charCodeAt(0));
	} catch {
		return undefined;
	}
}

export const addPaper = defineLedgerTool({
	name: "add_paper",
	description:
		"Adds a paper the builder sent for the week: a receipt or bill as a JPEG, PNG, GIF, WebP or PDF file of at most 5 MB, in base64. The file is stored once; the same file again gets the first paper's ID back, marked as a duplicate.",
	input: z.strictObject({ fileBase64: z.string().min(1).max(MAX_BASE64_CHARACTERS), fileName: z.string().min(1).max(255) }),
	annotations: { readOnlyHint: false, destructiveHint: false },
	role: "builder",
	offeredToModel: false,
	async run({ fileBase64, fileName }, context) {
		const bytes = bytesOf(fileBase64);
		if (bytes === undefined || bytes.length === 0) return uploadRefused("The paper was refused: its file isn't base64.");
		const key = await context.keep("add_paper", () => `paper-${crypto.randomUUID()}`);
		const answer = await command(context, { operation: "add_paper", key, input: { week: context.week, fileName, bytes } });
		if (answer.outcome !== "COMMITTED") return uploadNotDone(answer, "Adding the paper");
		const added = answer.value as AddedPaper;
		const data = { status: "added", paper: added.paper, ...(added.duplicateOf === undefined ? {} : { duplicateOf: added.duplicateOf }) };
		return { text: JSON.stringify(data), data };
	},
});
