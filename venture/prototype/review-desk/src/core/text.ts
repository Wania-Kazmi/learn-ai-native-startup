// Small helpers for comparing words: names, reference numbers and site names.
// SPEC.md section 6 says what each one means. None of them guesses: when two
// things cannot be compared, the answer is "unknown" or "none", never "agree".
import type { Site } from "./types.ts";

/** Upper case, split on anything that is not a letter, with its marks, or a digit: in any script. */
export function tokens(text: string): string[] {
  return text
    .normalize("NFC")
    .toUpperCase()
    .split(/[^\p{L}\p{M}\p{N}]+/u)
    .filter((token) => token.length > 0);
}

// Words that say nothing about who was paid.
const NAME_STOP_WORDS = new Set(["THE", "AND", "OF", "CO", "INV", "INVOICE", "BILL", "REF", "NO", "DR", "CR"]);

const isDigitsOnly = (token: string): boolean => /^\p{N}+$/u.test(token);

/** The tokens of a name: no digit-only tokens and no stop words. */
export function nameTokens(text: string): string[] {
  return tokens(text).filter((token) => !isDigitsOnly(token) && !NAME_STOP_WORDS.has(token));
}

/**
 * Do two names mean the same payee? They agree when every word of the shorter
 * name is in the longer one and a shared word has four or more letters.
 * "IRONLINE STEEL TRADERS INV 2231" agrees with "Ironline Steel Traders".
 */
export function namesAgree(a: string, b: string): "agree" | "differ" | "unknown" {
  const left = new Set(nameTokens(a));
  const right = new Set(nameTokens(b));
  if (left.size === 0 || right.size === 0) return "unknown";
  const [smaller, larger] = left.size <= right.size ? [left, right] : [right, left];
  let hasLongSharedWord = false;
  for (const token of smaller) {
    if (!larger.has(token)) return "differ";
    if (token.length >= 4) hasLongSharedWord = true;
  }
  return hasLongSharedWord ? "agree" : "differ";
}

// Words that only label a reference: "Invoice no. 2231" is the reference 2231.
const REFERENCE_LABELS = new Set(["INV", "INVOICE", "BILL", "REF", "NO"]);

/**
 * A reference as a list of its runs of letters and runs of digits, with leading
 * label words dropped: "Invoice no. 2231" gives ["2231"], "SR-271" gives ["SR", "271"].
 * Keeping the runs apart means "12-3" is never taken for "1-23".
 */
export function referenceKey(text: string): string[] {
  const runs = text.toUpperCase().match(/[A-Z]+|[0-9]+/g) ?? [];
  let start = 0;
  while (start < runs.length - 1 && REFERENCE_LABELS.has(runs[start]!)) start += 1;
  return runs.slice(start);
}

/** "none" when either side is missing, so a missing number never counts for or against. */
export function referencesAgree(a: string | null | undefined, b: string | null | undefined): "agree" | "differ" | "none" {
  if (!a || !b) return "none";
  const left = referenceKey(a);
  const right = referenceKey(b);
  if (left.length === 0 || right.length === 0) return "none";
  return left.length === right.length && left.every((run, i) => run === right[i]) ? "agree" : "differ";
}

/**
 * The reference in a bank line's words: a label word followed by a token that
 * holds a digit. "IRONLINE STEEL TRADERS INV 2231" gives "2231".
 */
export function findReference(words: string): string | undefined {
  const list = tokens(words);
  for (let i = 0; i < list.length - 1; i += 1) {
    const next = list[i + 1]!;
    if (REFERENCE_LABELS.has(list[i]!) && /[0-9]/.test(next)) return next;
  }
  return undefined;
}

/** True when `phrase` appears in `list` as whole tokens, in order, side by side. */
export function hasPhrase(list: string[], phrase: string[]): boolean {
  if (phrase.length === 0) return false;
  for (let start = 0; start + phrase.length <= list.length; start += 1) {
    if (phrase.every((token, i) => list[start + i] === token)) return true;
  }
  return false;
}

// A word that starts a site name people might write: "Plot 14", "House 3", "Site 2".
const SITE_WORDS = new Set(["PLOT", "HOUSE", "SITE"]);

/**
 * Which of the builder's sites a text names, and any site-shaped words it holds
 * that match no site. Names match as whole tokens, so "PLOT 14" is not found in
 * "PLOT 140" or in "PLOT 1": those come back as unknown site words.
 */
export function sitesNamed(text: string, sites: Site[]): { siteIds: string[]; unknownWords: string[] } {
  const list = tokens(text);
  const siteIds: string[] = [];
  // Every position in the text that belongs to a known site name.
  const known = new Set<number>();
  for (const site of sites) {
    let found = false;
    for (const name of site.names) {
      const phrase = tokens(name);
      for (let start = 0; start + phrase.length <= list.length; start += 1) {
        if (phrase.length > 0 && phrase.every((token, i) => list[start + i] === token)) {
          found = true;
          for (let i = 0; i < phrase.length; i += 1) known.add(start + i);
        }
      }
    }
    if (found) siteIds.push(site.id);
  }
  const unknownWords: string[] = [];
  for (let i = 0; i < list.length - 1; i += 1) {
    const word = list[i]!;
    const next = list[i + 1]!;
    if (SITE_WORDS.has(word) && isDigitsOnly(next) && !known.has(i)) {
      const phrase = `${word} ${next}`;
      if (!unknownWords.includes(phrase)) unknownWords.push(phrase);
    }
  }
  return { siteIds, unknownWords };
}

/** White space squeezed to single spaces, for finding a quote in its source. */
export function squeeze(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

/** Is the quote found, letter for letter, in the source? Only white space is forgiven. */
export function quoteIsIn(quote: string, source: string): boolean {
  const wanted = squeeze(quote);
  return wanted.length > 0 && squeeze(source).includes(wanted);
}
