# Spec: match one bank line

When a business's bank statement arrives, every line on it should match a transaction already recorded in its books: the cement bought, the subcontractor paid, the homeowner's instalment received. `matchBankLine` takes one bank line and the business's recorded transactions, and says which transaction it matches, or that a person must look, or that there is no match.

A wrong match posts money to the wrong record, so when in doubt the function asks a person instead of guessing.

> **Who wrote what.** Rules 4, 5, 7 and 8 are my four decisions, made on 9 December 2026 and logged in `venture/docs/decision-log.md`. My co-founder typed this spec and the tests from them. Everything marked *default* is my co-founder's suggestion, and I still have to confirm it. My accountant should check the rules before any customer relies on them (`venture/docs/expert-profile.md`).

## What it takes and returns

```ts
matchBankLine(line: BankLine, transactions: RecordedTransaction[], context: MatchContext): MatchResult
```

The types are in `types.ts`.

- **A bank line** has an `id`, a `date` (`"2026-03-10"`), an `amountMinor`, a `currency` (three capital letters, such as `"PKR"` or `"USD"`) and, if the bank shows one, a `reference`.
- **Amounts are whole numbers** in the currency's smallest unit, so PKR 85,000.00 is `8_500_000`. A plus amount is money in, and a minus amount is money out. No money is ever held as a fraction, so no rounding errors creep in.
- **A recorded transaction** has the same fields, plus `alreadyMatched`, which is true when it has already been matched to another bank line.
- **The context** gives the business's `homeCurrency` and, optionally, `rates`, the exchange rates to the home currency, each written as text with up to 8 decimal places. `{ USD: "280.00" }` means 1 USD is 280.00 in the home currency.
- **The result** is one of three:
  - `{ result: "matched", transactionIds }` lists one transaction, or the group of 2 or 3 that the bank line pays together.
  - `{ result: "needs_review", reason, candidates }` means a person must decide. `candidates` lists each possible match as a list of ids, such as `[["T1"], ["T2"]]` or `[["T1", "T2"]]`.
  - `{ result: "no_match" }` means nothing fits.
- **Order:** ids follow the order of the `transactions` list. Candidates are ordered by their first id, then their second, then their third.

## The rules

1. **Direction.** A transaction fits only if its money goes the same way as the bank line's (both in, or both out). So a refund that comes in never matches the purchase that went out.
2. **Date.** The transaction's date is at most 3 calendar days before or after the bank line's date. *(Default: calendar days, not working days, counted in either direction.)*
3. **Amount.** In the same currency, the amounts are exactly equal.
4. **Another currency** *(my decision 4)*. When one side is in the home currency and the other isn't, the function converts the other side into the home currency with its rate from `context.rates`. The two then fit if they differ by at most 1 percent of the converted amount, to allow for bank fees. Two sides in the same foreign currency need no rate: they must be exactly equal. Two different foreign currencies never fit. *(Default: 1 percent, counted exactly, with no rounding.)*
5. **References** *(my decisions 1 and 2)*. A reference counts only when both sides have one. Two references *agree* when they are the same after removing everything except letters and digits and ignoring capitals, so `"inv 104"` agrees with `"INV-104"`.
6. **Already matched.** A transaction marked `alreadyMatched` is never used again.
7. **Deciding between single transactions.** Call a transaction a *fit* when rules 1, 2, 3 or 4, and 6 all allow it.
   - One fit, and the two references *differ* (both exist and don't agree): `needs_review`, reason `"reference_differs"`. *(My decision 2.)*
   - One fit, otherwise: `matched`.
   - Two or more fits, and exactly one has a reference that agrees with the bank line's: `matched` to that one. *(My decision 1.)*
   - Two or more fits, otherwise: `needs_review`, reason `"two_or_more_fit"`, with every fit as a candidate.
8. **Split payments** *(my decision 3)*. Only when no single transaction fits, the function looks for groups of 2 or 3 transactions that each pass rules 1, 2 and 6, all in the same currency, whose total fits the bank line by rule 3 or 4.
   - Exactly one group: `matched`, with its ids.
   - Two or more groups: `needs_review`, reason `"two_or_more_groups_fit"`, with each group as a candidate.
   - References don't count for groups. *(Default: a split payment's references usually differ from each other.)*
   - If more than 50 transactions pass rules 1, 2 and 6, the function doesn't search for groups: it returns `needs_review`, reason `"too_many_to_search"`, with no candidates. *(Default: it keeps the search fast on a busy day.)*
9. **No rate.** If nothing fits, no group fits, and the bank line's currency isn't the home currency and has no rate: `needs_review`, reason `"no_exchange_rate"`, with no candidates. Otherwise, `no_match`.
10. **Bad input.** The function throws an error that names the bad field when:
    - an amount isn't a whole number, or is zero;
    - a date doesn't exist or isn't written as `YYYY-MM-DD`;
    - a currency isn't three capital letters;
    - a rate isn't a positive number written as text;
    - two transactions share an id.

    An empty `transactions` list isn't bad input: it gives `no_match`.

## The cases

The home currency is PKR, and the rate is `{ USD: "280.00" }` unless a case says otherwise. Each case has one test of the same name in `match.test.ts`.

| Case | Bank line | Recorded transactions | Result |
| --- | --- | --- | --- |
| C1 One exact fit | −85,000.00, 10 Mar, INV-104 | T1 −85,000.00, 10 Mar, INV-104 | matched T1 |
| C2 Three days apart | −85,000.00, 10 Mar | T1 the same, 7 Mar | matched T1 |
| C3 Four days apart | −85,000.00, 10 Mar | T1 the same, 14 Mar | no_match |
| C4 Only the bank shows a reference | −85,000.00, 10 Mar, INV-104 | T1 −85,000.00, 10 Mar, no reference | matched T1 |
| C5 Off by one paisa | −85,000.00 | T1 −84,999.99 | no_match |
| C6 Nothing recorded | −85,000.00 | none | no_match |
| C7 Two fit, the reference decides | −250.00, 10 Mar, INV-104 | T1 −250.00, 9 Mar, INV-103; T2 −250.00, 11 Mar, INV-104 | matched T2 |
| C8 Two fit, nothing decides | −250.00, 10 Mar, no reference | T1 −250.00, 9 Mar; T2 −250.00, 11 Mar | needs_review two_or_more_fit [[T1], [T2]] |
| C9 One fits, references differ | −85,000.00, INV-104 | T1 −85,000.00, INV-105 | needs_review reference_differs [[T1]] |
| C10 Same reference, written differently | −85,000.00, "inv 104" | T1 −85,000.00, "INV-104" | matched T1 |
| C11 A refund comes in | +12,000.00 | T1 −12,000.00 (the purchase); T2 +12,000.00 (the refund) | matched T2 |
| C12 The refund isn't recorded | +12,000.00 | T1 −12,000.00 (the purchase) | no_match |
| C13 Already matched | −85,000.00 | T1 the same, already matched | no_match |
| C14 One payment, two instalments | +500,000.00 | T1 +300,000.00; T2 +200,000.00; T3 +150,000.00 | matched T1, T2 |
| C15 One payment, three instalments | +600,000.00 | T1 +300,000.00; T2 +200,000.00; T3 +100,000.00 | matched T1, T2, T3 |
| C16 Two groups fit | +500,000.00 | T1 +300,000.00; T2 +200,000.00; T3 +250,000.00; T4 +250,000.00 | needs_review two_or_more_groups_fit [[T1, T2], [T3, T4]] |
| C17 Four would be needed | +400,000.00 | T1 to T4, +100,000.00 each | no_match |
| C18 Too many to search | −300.00 | 51 transactions of −100.00 each, all in the window | needs_review too_many_to_search [] |
| C19 Dollars, inside the fee margin | USD −100.00 | T1 PKR −28,150.00 | matched T1 |
| C20 Dollars, exactly 1 percent off | USD −100.00 | T1 PKR −28,280.00 | matched T1 |
| C21 Dollars, one paisa past 1 percent | USD −100.00 | T1 PKR −28,280.01 | no_match |
| C22 Dollars on both sides, no rate | USD −100.00, no rates given | T1 USD −100.00 | matched T1 |
| C23 Dollars with no rate | USD −100.00, no rates given | T1 PKR −28,000.00 | needs_review no_exchange_rate [] |
| C24 An amount with a fraction | amountMinor −8,500,000.5 | T1 −85,000.00 | throws, naming amountMinor |
| C25 A date that doesn't exist | 30 Feb 2026 | T1 −85,000.00 | throws, naming date |
| C26 Two transactions share an id | −85,000.00 | T1, T1 | throws, naming id |
| C27 A very long list | −85,000.00, 10 Mar | 10,000 transactions, all in June | no_match, in under a second |

## Not in this version

- A currency with no smaller unit, such as the Japanese yen. This version assumes two decimal places in every currency.
- Matching several bank lines to one transaction (a bill paid in parts).
- References that the bank shortens or wraps in other text, such as `"PAYMENT INV-104 THANKS"`. They count as differing (rule 5), so a person sees them.

## Open questions for me and my accountant

- Is 1 percent the right margin for bank fees on a foreign payment, and should it be wider for money going out than for money coming in?
- Is 3 calendar days right for the banks my customers use, or should it count working days?
- Should a split payment's references count, for example when the bank line names one of the invoices?

## Added after the review (9 December 2026)

The review of the first `match.ts` (see `REVIEW.md`) found two places where it passed every test above but broke this spec. It also found three rules that no test reached. The grader's review of the fixed code found a third such place (C34). A later review of the whole step found a fourth (C36: a split payment's total was added up as an ordinary number, so a very large total was rounded), and two limits that no test pinned, which the code already handled (C37 and C38). C35 is kept for the test my co-founder suggested in `step-03-code-you-can-direct/NOTES.md`. Everything above this heading is unchanged. The tests for these cases are in `match.review.test.ts`, so `match.test.ts` stays exactly as it was written before the code.

**Who wrote what here.** The readings of the two rules below are my co-founder's, made during its review, and I still have to confirm them. Four details in rules 4, 5, 8 and 9 were not among the four questions I answered (see the options in the decision log), so they are my co-founder's suggestions until I confirm them:

- how a reference is cleaned (rule 5). Removing spaces, dashes and slashes also makes `PLOT 12-3` agree with `PLOT 1-23`, so such a line is matched with no person asked (question 9 in `REVIEW.md`);
- that two different foreign currencies never fit (rule 4);
- that a group must be in one currency (rule 8);
- that a bank line in another currency with no rate goes to a person, not `no_match` (rule 9).

Other parts came from my co-founder (some from the step's own example), not from my four answers, and aren't marked *default*: rules 1, 3, 6 and 10, the details of "What it takes and returns" (such as whole amounts in the smallest unit and rates written as text), the limits under "Not in this version", and the first sentence of rule 5, "A reference counts only when both sides have one" (case C4), which none of my dialog's options covered. I still have to confirm them too.

**What two rules mean:**

- **Rule 5:** "letters and digits" means letters and digits in any alphabet, not only A to Z and 0 to 9. It includes the marks that some alphabets write on a letter, such as the vowel signs of Hindi. (The code keeps a little more than this reading says: every number sign, such as `½` or `²`, and every mark, such as the hidden one a phone adds after `✔`. Question 9 in `REVIEW.md` asks which I want.)
- **Rule 10:** "a whole number" also means one in the range where JavaScript holds every whole number exactly: between −9,007,199,254,740,991 and 9,007,199,254,740,991, because money out is a minus amount. In paisa, that is about 90 trillion PKR either way.

| Case | Bank line | Recorded transactions | Result |
| --- | --- | --- | --- |
| C28 References in other digits differ | −85,000.00, reference `۱۰۴` | T1 −85,000.00, reference `۱۰۵` | needs_review reference_differs [[T1]] |
| C29 References in other letters differ | −85,000.00, reference `ПЛ-104` | T1 −85,000.00, reference `ЗК-104` | needs_review reference_differs [[T1]] |
| C30 An amount too big to hold exactly | amountMinor 9,007,199,254,740,993 | T1 9,007,199,254,740,992 | throws, naming amountMinor |
| C31 Three days apart across a month end | −85,000.00, 2 Mar | T1 the same, 27 Feb | matched T1 |
| C32 A group never reuses an already-matched transaction | +500,000.00 | T1 +300,000.00, already matched; T2 +200,000.00 | no_match |
| C33 A group never mixes money in and out | +500,000.00 | T1 +700,000.00; T2 −200,000.00 | no_match |
| C34 References that differ only in a vowel sign differ | −85,000.00, reference `बिल-104` | T1 −85,000.00, reference `बाल-104` | needs_review reference_differs [[T1]] |
| C36 A group total too big to hold exactly | amountMinor 8,917,127,262,193,583 (in PKR, the home currency); rates `{ USD: "1" }` | T1 USD amountMinor 4,503,599,627,370,496; T2 USD amountMinor 4,503,599,627,370,497 | no_match |
| C37 Four days before | −85,000.00, 10 Mar | T1 the same, 6 Mar | no_match |
| C38 Exactly 50 to search | −500,000.00 | T1 −300,000.00; T2 −200,000.00; T3 to T50 −1.00 each, all on the bank line's day | matched T1, T2 |
