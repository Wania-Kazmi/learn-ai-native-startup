// Three tries, a moment apart, for work a brief database error shouldn't lose. `final`: an error that
// another try wouldn't change.
export async function tries<T>(work: () => Promise<T>, final: (error: unknown) => boolean = () => false): Promise<T> {
	for (const pause of [200, 1000]) {
		try {
			return await work();
		} catch (error) {
			if (final(error)) throw error;
			await new Promise((resolve) => setTimeout(resolve, pause));
		}
	}
	return work();
}
