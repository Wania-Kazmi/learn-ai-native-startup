// Matches one bank line to the business's recorded transactions. See SPEC.md.
import type { BankLine, MatchContext, MatchResult, RecordedTransaction } from "./types.ts";

// Rates are kept as whole numbers scaled by 100,000,000 (8 decimal places),
// so the 1 percent check is done with exact whole-number maths, never fractions.
const RATE_SCALE = 100_000_000n;
const DATE_WINDOW_DAYS = 3;
const MAX_POOL_FOR_GROUPS = 50;

// ---------- Checking the input (rule 10) ----------

function fail(field: string, problem: string): never {
  throw new Error(`Bad input: ${field} ${problem}`);
}

// A date must look like YYYY-MM-DD and must exist on the calendar.
function checkDate(value: unknown, field: string): void {
  const match = typeof value === "string" ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(value) : null;
  if (match === null) return fail(field, "must be a date written as YYYY-MM-DD");
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const d = new Date(Date.UTC(year, month - 1, day));
  const exists = d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day;
  if (!exists) return fail(field, "must be a date that exists");
}

function checkLike(item: BankLine, name: string): void {
  // isSafeInteger, not isInteger: past 9,007,199,254,740,991 JavaScript can't hold
  // every whole number exactly, so two different amounts could look equal (case C30).
  if (!Number.isSafeInteger(item.amountMinor) || item.amountMinor === 0) {
    fail(`${name}.amountMinor`, "must be a whole number that is not zero, and small enough to hold exactly");
  }
  checkDate(item.date, `${name}.date`);
  if (typeof item.currency !== "string" || !/^[A-Z]{3}$/.test(item.currency)) {
    fail(`${name}.currency`, "must be three capital letters");
  }
}

// A rate is text such as "280.00": positive, up to 8 decimal places.
// Returns it as a whole number scaled by RATE_SCALE.
function parseRate(text: unknown, field: string): bigint {
  if (typeof text !== "string" || !/^\d+(\.\d{1,8})?$/.test(text)) {
    return fail(field, "must be a positive number written as text, with up to 8 decimal places");
  }
  const [whole = "0", fraction = ""] = text.split(".");
  const scaled = BigInt(whole) * RATE_SCALE + BigInt(fraction.padEnd(8, "0"));
  if (scaled <= 0n) return fail(field, "must be a positive number written as text");
  return scaled;
}

// ---------- Small helpers ----------

function dayNumber(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y!, m! - 1, d!) / 86_400_000;
}

function sameDirection(a: number, b: number): boolean {
  return a > 0 === b > 0;
}

// References agree when they match after keeping only letters, marks and number signs, ignoring capitals.
// \p{L} is a letter in any alphabet, not only A to Z. \p{N} is a number sign: a digit in any
// alphabet, not only 0 to 9, but also a sign such as ½ or ². \p{M} is any mark, such as a Hindi
// vowel sign written on a letter (and also the hidden mark a phone adds after a symbol such as ✔).
// So references written in another alphabet aren't wiped out (cases C28, C29 and C34).
function cleanReference(reference: string | undefined): string {
  return (reference ?? "").replace(/[^\p{L}\p{M}\p{N}]/gu, "").toLowerCase();
}

function abs(n: bigint): bigint {
  return n < 0n ? -n : n;
}

// ---------- The main function ----------

export function matchBankLine(
  line: BankLine,
  transactions: RecordedTransaction[],
  context: MatchContext,
): MatchResult {
  // Check everything first.
  checkLike(line, "line");
  const seenIds = new Set<string>();
  transactions.forEach((t, i) => {
    checkLike(t, `transactions[${i}]`);
    if (seenIds.has(t.id)) fail(`transactions[${i}].id`, `"${t.id}" is used by more than one transaction`);
    seenIds.add(t.id);
  });
  if (typeof context.homeCurrency !== "string" || !/^[A-Z]{3}$/.test(context.homeCurrency)) {
    fail("context.homeCurrency", "must be three capital letters");
  }
  const rates = new Map<string, bigint>();
  for (const [currency, text] of Object.entries(context.rates ?? {})) {
    rates.set(currency, parseRate(text, `context.rates.${currency}`));
  }
  const home = context.homeCurrency;

  // An empty list is fine and simply has no match.
  if (transactions.length === 0) return { result: "no_match" };

  // Rules 3 and 4: do these two amounts fit each other?
  // Amounts come in as BigInt, so a group's total is exact too (case C36).
  function amountsFit(amountA: bigint, currencyA: string, amountB: bigint, currencyB: string): boolean {
    if (currencyA === currencyB) return amountA === amountB; // same currency: exactly equal
    // Work out which side is in the home currency and which one needs converting.
    let homeAmount: bigint;
    let foreignAmount: bigint;
    let foreignCurrency: string;
    if (currencyA === home) {
      homeAmount = amountA;
      foreignAmount = amountB;
      foreignCurrency = currencyB;
    } else if (currencyB === home) {
      homeAmount = amountB;
      foreignAmount = amountA;
      foreignCurrency = currencyA;
    } else {
      return false; // two different foreign currencies never fit
    }
    const rate = rates.get(foreignCurrency);
    if (rate === undefined) return false;
    // converted = foreignAmount * rate / RATE_SCALE. The two fit when the gap between
    // the home amount and the converted one, ignoring minus signs, is at most 1 percent
    // of the converted amount. Written without fractions (REVIEW.md works an example):
    const converted = foreignAmount * rate; // scaled by RATE_SCALE
    const difference = abs(homeAmount * RATE_SCALE - converted);
    return difference * 100n <= abs(converted);
  }

  // Rules 1, 2 and 6: right direction, close enough in date, not already used.
  const lineDay = dayNumber(line.date);
  const pool = transactions.filter(
    (t) =>
      !t.alreadyMatched &&
      sameDirection(t.amountMinor, line.amountMinor) &&
      Math.abs(dayNumber(t.date) - lineDay) <= DATE_WINDOW_DAYS,
  );

  // Rule 7: single transactions that also pass the amount rule.
  const fits = pool.filter((t) =>
    amountsFit(BigInt(line.amountMinor), line.currency, BigInt(t.amountMinor), t.currency),
  );
  const lineRef = cleanReference(line.reference);
  const refsAgree = (t: RecordedTransaction) => lineRef !== "" && cleanReference(t.reference) === lineRef;
  const refsDiffer = (t: RecordedTransaction) =>
    lineRef !== "" && cleanReference(t.reference) !== "" && !refsAgree(t);

  if (fits.length === 1) {
    const only = fits[0]!;
    if (refsDiffer(only)) return { result: "needs_review", reason: "reference_differs", candidates: [[only.id]] };
    return { result: "matched", transactionIds: [only.id] };
  }
  if (fits.length >= 2) {
    const agreeing = fits.filter(refsAgree);
    if (agreeing.length === 1) return { result: "matched", transactionIds: [agreeing[0]!.id] };
    return { result: "needs_review", reason: "two_or_more_fit", candidates: fits.map((t) => [t.id]) };
  }

  // Rule 8: no single fit, so look for groups of 2 or 3.
  if (pool.length > MAX_POOL_FOR_GROUPS) {
    return { result: "needs_review", reason: "too_many_to_search", candidates: [] };
  }
  const groups: RecordedTransaction[][] = [];
  const groupFits = (members: RecordedTransaction[]): boolean => {
    const currency = members[0]!.currency;
    if (!members.every((m) => m.currency === currency)) return false; // all in one currency
    // Added up as BigInt: two or three amounts that are each safe can add up past what an
    // ordinary number holds exactly, and a rounded total could slip inside 1 percent (case C36).
    const total = members.reduce((sum, m) => sum + BigInt(m.amountMinor), 0n);
    return amountsFit(BigInt(line.amountMinor), line.currency, total, currency);
  };
  // Going through the pool in order gives groups ordered by first, second, then third id.
  for (let i = 0; i < pool.length; i++) {
    for (let j = i + 1; j < pool.length; j++) {
      if (groupFits([pool[i]!, pool[j]!])) groups.push([pool[i]!, pool[j]!]);
      for (let k = j + 1; k < pool.length; k++) {
        if (groupFits([pool[i]!, pool[j]!, pool[k]!])) groups.push([pool[i]!, pool[j]!, pool[k]!]);
      }
    }
  }
  if (groups.length === 1) {
    return { result: "matched", transactionIds: groups[0]!.map((t) => t.id) };
  }
  if (groups.length >= 2) {
    return {
      result: "needs_review",
      reason: "two_or_more_groups_fit",
      candidates: groups.map((g) => g.map((t) => t.id)),
    };
  }

  // Rule 9: nothing fits. If the bank line is foreign and has no rate, a person should look.
  if (line.currency !== home && !rates.has(line.currency)) {
    return { result: "needs_review", reason: "no_exchange_rate", candidates: [] };
  }
  return { result: "no_match" };
}
