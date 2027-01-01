// Text that a record can hold. Postgres refuses a NUL character, and half of a character (a lone UTF-16
// surrogate) would be kept as another one: so neither is taken from a file, a paper or a person's words.
const NOT_KEPT = /\u0000|[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;

export const canBeKept = (text: string): boolean => !NOT_KEPT.test(text);

// Where the first such character stands, or undefined.
export const notKeptAt = (text: string): number | undefined => NOT_KEPT.exec(text)?.index;

export const NOT_KEPT_WORDS = "It holds a character that isn't text, so it can't be kept.";
