// Named points where a test can hold the code, as a crash would stop it between two steps (spec.md,
// section 6). Only the tests arm a hold: the Worker and the tests share one isolate, so a test arms
// it here and the worker's code reaches it. Unarmed, reaching a hold does nothing.
//
// A hold catches only the next arrival at its point, then lets every later one through, so a call
// that reruns after the test aborts its object goes on. reset() forgets every hold; a call held
// before it is dropped, never let go: it belongs to an object that no longer exists.
//
// A held call waits by looking at its hold every 10 milliseconds, in its own context, and release()
// only marks the hold: a promise resolved from the test's context would go on in that context, where
// a Durable Object's or a Workflow's code can't do its I/O (step 19). fail() lets it go with an
// error instead, as a crash just after that point would, so a test can see the step tried again.

interface Hold {
	held: boolean;
	released: boolean;
	failed: boolean;
}

let holds = new Map<string, Hold>();
// Bumped by reset(), so a call held before it never goes on.
let generation = 0;

export const testHolds = {
	arm(name: string): { reached(): boolean; release(): void; fail(): void } {
		const hold: Hold = { held: false, released: false, failed: false };
		holds.set(name, hold);
		const letGo = (failed: boolean) => {
			if (holds.get(name) === hold) holds.delete(name);
			hold.failed = failed;
			hold.released = true;
		};
		return {
			reached: () => hold.held,
			release: () => letGo(false),
			fail: () => letGo(true),
		};
	},

	reset(): void {
		generation += 1;
		holds = new Map();
	},
};

// Reached by the worker's code at a named point.
export async function holdAt(name: string): Promise<void> {
	const hold = holds.get(name);
	if (!hold || hold.held) return;
	hold.held = true;
	const at = generation;
	while (!hold.released) {
		if (at !== generation) await new Promise<never>(() => {});
		await new Promise((resolve) => setTimeout(resolve, 10));
	}
	if (at !== generation) await new Promise<never>(() => {});
	if (hold.failed) throw new Error(`A test failed this call at "${name}".`);
}
