// Named points where a test can hold the code, as a crash would stop it between two steps (spec.md,
// section 6). Only the tests arm a hold: the Worker and the tests share one isolate, so a test arms
// it here and the worker's code reaches it. Unarmed, reaching a hold does nothing.
//
// A hold catches only the next arrival at its point, then lets every later one through, so a call
// that reruns after the test aborts its object goes on. reset() forgets every hold; a call held
// before it is dropped, never let go: it belongs to an object that no longer exists.

interface Hold {
	held: boolean;
	resume?: () => void;
}

let holds = new Map<string, Hold>();
// Bumped by reset(), so a call held before it never goes on.
let generation = 0;

export const testHolds = {
	arm(name: string): { reached(): boolean; release(): void } {
		const hold: Hold = { held: false };
		holds.set(name, hold);
		return {
			reached: () => hold.held,
			release: () => {
				if (holds.get(name) === hold) holds.delete(name);
				hold.resume?.();
			},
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
	await new Promise<void>((resolve) => {
		hold.resume = resolve;
	});
	if (at !== generation) await new Promise<never>(() => {});
}
