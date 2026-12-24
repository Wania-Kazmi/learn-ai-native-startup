// A conversation's whole transcript, as Pi keeps it in its Durable Object's storage, oldest first.
// messages() gives only what the model sees now: a reset or a compaction hides the older entries
// from the model, but Pi keeps them, and what they used still counts. Used by the step 16 worker
// (src/pi-worker.ts) and the week's worker (src/week-worker.ts).
import type { EntryId, EntryRecord } from "@earendil-works/pi-durable";
import type { PiSession } from "agents/harness/pi";

// How many transcript entries are read from Pi's storage at a time.
const PAGE = 200;

export async function wholeTranscript(session: PiSession): Promise<EntryRecord[]> {
	const entries: EntryRecord[] = [];
	for (;;) {
		const last = entries.at(-1);
		const page = await session.entries({ order: "ascending", ...(last ? { minEntryId: (last.id + 1) as EntryId } : {}) }, PAGE);
		entries.push(...page.items);
		if (page.items.length < PAGE) return entries;
	}
}
