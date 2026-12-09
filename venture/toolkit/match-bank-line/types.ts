// The shapes that SPEC.md describes. Part of the spec: the code that matches
// bank lines (match.ts) must use them as they are.

export type BankLine = {
  id: string;
  /** A calendar date written as YYYY-MM-DD, such as "2026-03-10". */
  date: string;
  /**
   * A whole number in the currency's smallest unit: PKR 85,000.00 is 8_500_000.
   * Plus is money in, minus is money out. Never zero.
   */
  amountMinor: number;
  /** Three capital letters, such as "PKR" or "USD". */
  currency: string;
  /** The reference the bank shows, if it shows one. */
  reference?: string;
};

export type RecordedTransaction = BankLine & {
  /** True when this transaction is already matched to another bank line. */
  alreadyMatched: boolean;
};

export type MatchContext = {
  /** The currency the business keeps its books in. */
  homeCurrency: string;
  /** Exchange rates to the home currency, as text: { USD: "280.00" } means 1 USD is 280.00 at home. */
  rates?: Record<string, string>;
};

export type ReviewReason =
  | "two_or_more_fit"
  | "reference_differs"
  | "two_or_more_groups_fit"
  | "too_many_to_search"
  | "no_exchange_rate";

export type MatchResult =
  | { result: "matched"; transactionIds: string[] }
  | { result: "needs_review"; reason: ReviewReason; candidates: string[][] }
  | { result: "no_match" };
