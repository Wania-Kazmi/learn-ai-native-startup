// Reading an amount written by a bank or on a paper (spec.md, sections 2 and 4). Digits, with at most
// two decimals, grouped in thousands (1,128,000.00), in lakhs and crores (11,28,000.00), or not
// grouped at all. The grouping never changes the value, so neither style is a guess. Anything else
// (any other comma, more than two decimals, a sign, a currency word, a space) can't be read.
const AMOUNT = /^(\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})*,\d{3}|\d+)(?:\.(\d{1,2}))?$/;

// The amount's value with exactly two decimals, such as "62500.00", or undefined if it can't be read.
export function amountValue(text: string): string | undefined {
	if (typeof text !== "string") return undefined;
	const match = AMOUNT.exec(text);
	if (!match) return undefined;
	const whole = match[1]!.replaceAll(",", "").replace(/^0+(?=\d)/, "");
	const decimals = (match[2] ?? "").padEnd(2, "0");
	return `${whole}.${decimals}`;
}
