// Reads a database address before the driver does. When the driver can't read one, its error prints the whole of it,
// password included. So the address is read here first, the way the driver reads it (its scheme, then the rest as a
// web address), and one that can't be read is named by its setting only. test/wall.spec.ts makes the same check.
// Added by my co-founder on 31 December 2026, from the review of steps 0 to 21.

/**
 * @param {string} name
 * @param {string | undefined} value
 * @returns {string}
 */
export function addressOf(name, value) {
	if (!value) throw new Error(`${name} is missing. Put it in .dev.vars (see .dev.vars.example).`);
	const scheme = URL.canParse(value) ? new URL(value).protocol : "";
	if (!/^postgres(ql)?:$/.test(scheme) || !URL.canParse(`http:${value.slice(scheme.length)}`)) {
		throw new Error(`${name} in .dev.vars isn't a database address the driver can read. Its value isn't shown here. It should start with postgresql:// like the one in .dev.vars.example.`);
	}
	return value;
}
