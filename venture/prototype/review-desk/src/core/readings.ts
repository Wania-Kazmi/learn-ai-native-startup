// Checks on what was read from a paper or a message. SPEC.md section 7.
//
// A reading comes from a person typing, or later from an AI model. Either way
// the desk trusts it only as far as these checks allow, and the checks can only
// ever lower trust: nothing here makes an unsure part clear.
import { longDay, parseDay } from "./dates.ts";
import { formatMoney, parseMoney } from "./money.ts";
import { nameTokens, quoteIsIn, referenceKey, sitesNamed } from "./text.ts";
import type { Message, MessageFact, MessageReading, Minor, Read, ReceiptReading, Site } from "./types.ts";

/** A part a rule may use: read with no doubt, or checked by a reviewer against the photo. */
export function trusted<T>(part: Read<T>): T | null {
  return part.state === "clear" || part.state === "confirmed" ? part.value : null;
}

const lower = <T>(part: Read<T>, state: "unsure" | "unreadable"): Read<T> =>
  part.state === "clear" ? { value: state === "unreadable" ? null : part.value, state } : part;

function dayExists(day: string): boolean {
  try {
    return parseDay(day) === day;
  } catch {
    return false;
  }
}

/**
 * Returns the reading with trust lowered wherever it does not hold together.
 * A part a reviewer confirmed against the photo is left alone.
 */
export function checkReading(reading: ReceiptReading): ReceiptReading {
  const out: ReceiptReading = { ...reading, unreadableNotes: [...reading.unreadableNotes] };

  for (const key of ["totalMinor", "paidBeforeMinor", "balanceMinor"] as const) {
    const part = out[key];
    if (part.state === "clear" && (part.value === null || !Number.isSafeInteger(part.value) || part.value < 0)) {
      out[key] = lower(part, "unreadable");
    }
  }
  if (out.date.state === "clear" && (out.date.value === null || !dayExists(out.date.value))) {
    out.date = lower(out.date, "unreadable");
  }

  // The items must add up to the total, when every item has an amount.
  const items = trusted(out.items);
  const total = trusted(out.totalMinor);
  if (items && total !== null && items.length > 0 && items.every((item) => item.amountMinor !== undefined)) {
    const sum = items.reduce((acc, item) => acc + (item.amountMinor ?? 0), 0);
    if (sum !== total) {
      out.items = lower(out.items, "unsure");
      out.totalMinor = lower(out.totalMinor, "unsure");
      out.unreadableNotes.push(`The items add up to ${formatMoney(sum)}, but the total reads ${formatMoney(total)}.`);
    }
  }

  // Total less what was paid before must be the balance.
  const totalNow = trusted(out.totalMinor);
  const paidBefore = trusted(out.paidBeforeMinor);
  const balance = trusted(out.balanceMinor);
  if (totalNow !== null && paidBefore !== null && balance !== null && totalNow - paidBefore !== balance) {
    out.totalMinor = lower(out.totalMinor, "unsure");
    out.paidBeforeMinor = lower(out.paidBeforeMinor, "unsure");
    out.balanceMinor = lower(out.balanceMinor, "unsure");
    out.unreadableNotes.push("The total, the amount paid before and the balance do not fit together.");
  }
  return out;
}

/** A receipt the desk may try to fit to a bank line. */
export function isUsable(reading: ReceiptReading): boolean {
  const kind = trusted(reading.kind);
  return (
    kind !== null &&
    kind !== "not_a_bill" &&
    trusted(reading.supplier) !== null &&
    trusted(reading.date) !== null &&
    trusted(reading.totalMinor) !== null
  );
}

/** Why a receipt is not usable, in words for the reviewer. Empty when it is usable. */
export function whyNotUsable(reading: ReceiptReading): string {
  if (trusted(reading.kind) === "not_a_bill") return "It is not a bill: a quotation, a delivery note with no prices or a statement never backs a payment.";
  const unsure: string[] = [];
  if (trusted(reading.kind) === null) unsure.push("the kind of paper");
  if (trusted(reading.supplier) === null) unsure.push("the supplier");
  if (trusted(reading.date) === null) unsure.push("the date");
  if (trusted(reading.totalMinor) === null) unsure.push("the total");
  return unsure.length === 0 ? "" : `The reading is not sure about ${unsure.join(", ")}. A person must check the photo.`;
}

/** The amount the paper says is still to pay: its written balance, or its total. */
export function amountToPay(reading: ReceiptReading): Minor | null {
  return trusted(reading.balanceMinor) ?? trusted(reading.totalMinor);
}

/** What to call a paper: "Invoice 2231", "Labour sheet". */
export function paperName(reading: ReceiptReading): string {
  const title = trusted(reading.title) ?? "Paper";
  const number = trusted(reading.number);
  return number ? `${title} ${number}` : title;
}

/**
 * Every string a quote from this receipt may come from: only the parts that can
 * be trusted. Evidence that quotes anything else fails the quote check.
 */
export function receiptWords(reading: ReceiptReading): string[] {
  const words: string[] = [];
  const add = (text: string | null): void => {
    if (text !== null && text !== "") words.push(text);
  };
  add(trusted(reading.title));
  add(trusted(reading.supplier));
  add(trusted(reading.number));
  add(trusted(reading.againstNumber));
  const date = trusted(reading.date);
  if (date !== null) {
    add(date);
    add(longDay(date));
  }
  for (const key of ["totalMinor", "paidBeforeMinor", "balanceMinor"] as const) {
    const amount = trusted(reading[key]);
    if (amount !== null) add(formatMoney(amount));
  }
  for (const phrase of trusted(reading.sites) ?? []) add(phrase);
  for (const item of trusted(reading.items) ?? []) add(item.text);
  add(paperName(reading));
  return words;
}

/**
 * The one amount a quote states, read as money: "3,540" and "Paid 3,540 in cash"
 * give 354_000. A quote with no number, with two numbers, or with a number stuck
 * to a letter ("85k", "R04") states no amount: the desk does not work one out.
 */
export function amountInQuote(quote: string): Minor | null {
  const found = [...quote.matchAll(/[0-9][0-9,]*(?:\.[0-9]{1,2})?/g)];
  if (found.length !== 1) return null;
  const match = found[0]!;
  const before = quote[match.index - 1] ?? " ";
  const after = quote[match.index + match[0].length] ?? " ";
  if (/[A-Za-z0-9]/.test(before) || /[A-Za-z0-9]/.test(after)) return null;
  try {
    return parseMoney(match[0].replace(/,$/, ""));
  } catch {
    return null;
  }
}

/**
 * Keeps a message fact only when its quote is found letter for letter in the
 * message, and the desk's own code can read a value from the quote.
 */
export function checkMessageFacts(
  message: Message,
  reading: MessageReading,
  sites: Site[],
): { kept: MessageFact[]; dropped: MessageFact[] } {
  const kept: MessageFact[] = [];
  const dropped: MessageFact[] = [];
  for (const fact of reading.facts) {
    let ok = quoteIsIn(fact.quote, message.text);
    if (ok && fact.kind === "amount") ok = amountInQuote(fact.quote) !== null;
    if (ok && fact.kind === "reference") ok = referenceKey(fact.quote).some((run) => /[0-9]/.test(run));
    if (ok && fact.kind === "payee") ok = nameTokens(fact.quote).length > 0;
    if (ok && fact.kind === "site") {
      const named = sitesNamed(fact.quote, sites);
      // A site fact must name at least something site-shaped; an unknown word is kept so the desk can ask about it.
      ok = named.siteIds.length > 0 || named.unknownWords.length > 0;
    }
    (ok ? kept : dropped).push(fact);
  }
  return { kept, dropped };
}
