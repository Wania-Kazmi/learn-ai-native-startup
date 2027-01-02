// A request's body, read with a limit: for the addresses anyone can send to, signed in or not (the bank
// feed, the receipt link, the sign-in and our reviewer's page), and for what an address answers that a
// person's AI app gave us (src/long-work/deliver.ts).
export type ReadBody = { ok: true; body: Uint8Array } | { ok: false; why: "too-large" | "too-slow" };

// The body's bytes, read piece by piece, refused as soon as they pass the limit or the deadline
// passes: a body sent without its length (in chunks) can't make the endpoint read more than the
// limit, a body that trickles in can't hold it open, and nothing of a refused body is checked or kept.
export async function readAtMost(from: Pick<Request | Response, "body">, limit: number, deadlineMs: number): Promise<ReadBody> {
	if (from.body === null) return { ok: true, body: new Uint8Array(0) };
	const reader = from.body.getReader();
	const parts: Uint8Array[] = [];
	let size = 0;
	let timer: ReturnType<typeof setTimeout> | undefined;
	const late = new Promise<"late">((resolve) => {
		timer = setTimeout(() => resolve("late"), deadlineMs);
	});
	try {
		for (;;) {
			const next = await Promise.race([reader.read(), late]);
			if (next === "late") {
				await reader.cancel().catch(() => undefined);
				return { ok: false, why: "too-slow" };
			}
			if (next.done) break;
			size += next.value.byteLength;
			if (size > limit) {
				await reader.cancel().catch(() => undefined);
				return { ok: false, why: "too-large" };
			}
			parts.push(next.value);
		}
	} finally {
		clearTimeout(timer);
	}
	const body = new Uint8Array(size);
	let at = 0;
	for (const part of parts) {
		body.set(part, at);
		at += part.byteLength;
	}
	return { ok: true, body };
}

// A body's JSON, or undefined when it isn't JSON.
export function jsonOf(body: Uint8Array): unknown {
	try {
		return JSON.parse(new TextDecoder().decode(body));
	} catch {
		return undefined;
	}
}
