// Money: an exact decimal with a currency (spec.md, section 2). An amount has exactly two decimals,
// and is never below zero: a bank line's direction says whether money went in or out. Amounts are
// added in whole paisa (the smallest unit), as bigints, never in floating point, and two currencies
// are never added.

export interface Money {
	readonly amount: string;
	readonly currency: string;
}

const AMOUNT = /^(?:0|[1-9]\d*)\.\d{2}$/;
const CURRENCY = /^[A-Z]{3}$/;

export function isAmount(text: string): boolean {
	return AMOUNT.test(text);
}

export function isCurrency(text: string): boolean {
	return CURRENCY.test(text);
}

// The most digits before the point that one bank line's amount may have: the builder's records keep
// it as numeric(18, 2) (migrations/0001_week_worker.sql), which holds no more.
export const LINE_WHOLE_DIGITS = 16;

// An amount one bank line can hold: above zero, with at most LINE_WHOLE_DIGITS digits before the
// point. The import and the door both check it, so a line the records couldn't hold is refused before
// anything is written, the same way on every adapter.
export function isLineAmount(text: string): boolean {
	return isAmount(text) && text !== "0.00" && text.indexOf(".") <= LINE_WHOLE_DIGITS;
}

// An amount as written, such as "45000.00", in a currency, such as "PKR". Anything else is refused.
export function money(amount: string, currency: string): Money {
	if (typeof amount !== "string" || !AMOUNT.test(amount)) throw new Error(`Not an amount with exactly two decimals: ${JSON.stringify(amount)}`);
	if (typeof currency !== "string" || !CURRENCY.test(currency)) throw new Error(`Not a currency code of three capital letters: ${JSON.stringify(currency)}`);
	return { amount, currency };
}

// The amount in whole paisa.
export function toMinor(value: Money): bigint {
	const checked = money(value.amount, value.currency);
	return BigInt(checked.amount.replace(".", ""));
}

// Whole paisa back to an amount.
export function fromMinor(minor: bigint, currency: string): Money {
	if (minor < 0n) throw new Error("An amount is never below zero");
	const digits = minor.toString().padStart(3, "0");
	return money(`${digits.slice(0, -2)}.${digits.slice(-2)}`, currency);
}

export function add(a: Money, b: Money): Money {
	if (a.currency !== b.currency) throw new Error(`Two currencies are never added: ${a.currency} and ${b.currency}`);
	return fromMinor(toMinor(a) + toMinor(b), a.currency);
}

// The total of some amounts, all in one currency. Nothing adds to zero in that currency.
export function sum(values: readonly Money[], currency: string): Money {
	let total = 0n;
	for (const value of values) {
		if (value.currency !== currency) throw new Error(`Two currencies are never added: ${value.currency} and ${currency}`);
		total += toMinor(value);
	}
	return fromMinor(total, currency);
}

// Whether two amounts in one currency are equal, to the paisa.
export function sameMoney(a: Money, b: Money): boolean {
	return a.currency === b.currency && toMinor(a) === toMinor(b);
}
