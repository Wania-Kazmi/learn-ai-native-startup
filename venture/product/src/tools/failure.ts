// What whoever called a tool hears when the tool throws: the model, or the builder's upload. A
// ToolError's words are written for them: a door's answer, in words. Any other error, such as the
// database's or the storage's own, whose words can name tables, roles or the database's address, goes
// to the Worker's log only, as read_papers does, and the caller hears only that the tool couldn't
// finish now (step 18's end-of-step review, 24 December 2026).
export class ToolError extends Error {
	override name = "ToolError";
}

export function failureWords(tool: string, error: unknown): string {
	if (error instanceof ToolError) return `${tool} failed: ${error.message}`;
	console.error(`${tool} failed: ${error instanceof Error ? `${error.name}: ${error.message}` : String(error)}`);
	return `${tool} couldn't finish now; it may be tried again later. Why is in the Worker's log.`;
}
