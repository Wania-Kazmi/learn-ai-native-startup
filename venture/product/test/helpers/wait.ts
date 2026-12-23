// Waits until a check passes, looking every 10 milliseconds, for at most `ms` milliseconds. The
// check reads only plain values, never a promise made inside a Durable Object, so a test can wait
// on an object it is about to stop.
export async function until(check: () => boolean | Promise<boolean>, what: string, ms = 10_000): Promise<void> {
	const deadline = Date.now() + ms;
	while (!(await check())) {
		if (Date.now() > deadline) throw new Error(`Timed out waiting for ${what}.`);
		await new Promise((resolve) => setTimeout(resolve, 10));
	}
}

export const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
