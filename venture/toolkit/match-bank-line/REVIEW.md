# Review of `match.ts`, 9 December 2026

A separate AI agent wrote `match.ts` from `SPEC.md`, `types.ts` and `match.test.ts` alone, and all 27 tests passed. This review checks the code against the spec with the step 3 checklist. It tries inputs the tests don't, using small throwaway programs that call `matchBankLine` directly. Then a separate grader, which could only read the files, reviewed the fixed code and found a third mistake (mistake 3 below).

> **Who wrote this review.** My co-founder carried out this review and wrote it up, because I asked it to carry on through step 3 without stopping. To make it mine, I still have to read `match.ts` against each answer below and change anything I don't agree with.

## The checklist

**1. Does the code do only what the spec says?** Yes. Where the spec was unclear, the agent that wrote the code chose these three readings for itself:

- **An empty list beats rule 9.** An empty `transactions` list always gives `no_match`, even for a dollar bank line with no rate, where rule 9 would say `needs_review`. The spec contradicts itself here (rules 9 and 10), so this is mine to decide (see "For me to decide").
- **Rates are checked even if unused.** It checks every rate in `context.rates`, even one the bank line doesn't need, and throws if any is bad.
- **The home currency is checked.** It checks `context.homeCurrency` as a currency. Rule 10 only says "a currency".

**2. Did Claude change a test to make it pass?** No. Right after the code was written, `SPEC.md`, `types.ts` and `match.test.ts` had the same SHA-256 fingerprints as before it (see `step-03-code-you-can-direct/NOTES.md`), and a byte-by-byte comparison with the copies saved before the code found no change. `types.ts` and `match.test.ts` still have those fingerprints. `SPEC.md` no longer does, because the section "Added after the review" was added to its end after this check.

**3. Is any case in the spec untested?** Yes, before this review:

- **Three rules no test reached:**
  - dates across a month end;
  - a group that includes a transaction already matched;
  - a group that mixes money in and out.

  The code handled all three correctly. They are now cases C31 to C33.
- **Still untested, and checked by hand only** (each behaves as the spec says):
  - a bank line in rupees against a transaction recorded in dollars (it matches inside 1 percent, and not at 2 percent);
  - a bad rate, a lower-case currency, a zero amount and a date written as `10/03/2026` (each throws an error that names the field);
  - a group in another currency (USD −100.00 against PKR −18,000.00 and −10,100.00 matches, 0.36 percent off);
  - a dollar bank line against a euro transaction (two foreign currencies never fit: `no_match`);
  - a group whose references differ from the bank line's (references don't count in groups: `matched`);
  - two fits whose references both agree with the bank line's (`needs_review`, because only exactly one agreeing reference decides);
  - a single transaction and a group that both fit (the single one wins, because groups are searched only when no single transaction fits);
  - a group that mixes two currencies (never fits: a group must be in one currency);
  - a bank line with no reference against a transaction with one (`matched`, because a reference counts only when both sides have one).

**4. What happens with empty input, a wrong type or a huge list?**

- **Empty input:** an empty list gives `no_match` (C6).
- **Wrong type:**
  - An amount with a fraction, a date that doesn't exist and a duplicate id all throw an error that names the field (C24 to C26).
  - Two wrong types are outside rule 10, and the code doesn't catch them. `alreadyMatched` given as the text `"false"` instead of the value `false` counts as true, so that transaction is quietly skipped. A `reference` given as a number crashes with an unclear message (`(reference ?? "").replace is not a function`).
- **Huge list:** 10,000 transactions took about 6 milliseconds in a check by hand (C27 allows up to a second). The group search doesn't run when more than 50 transactions are possible (C18): with 50, it tries at most 20,825 pairs and threes.

**5. Is there anything I can't explain?** These lines need explaining before I trust them:

- **`amountsFit`, the 1 percent check in whole numbers.** Here it is with case C19's numbers: USD −100.00 at the bank, PKR −28,150.00 in the books, and the rate `"280.00"`. The minus signs are left out, because both are money out.
  1. `parseRate` turns `"280.00"` into 28,000,000,000: the rate times 100,000,000, so it has no decimal point.
  2. `converted` is the dollars in cents times that: 10,000 × 28,000,000,000 = 280,000,000,000,000. That is PKR 28,000.00 (2,800,000 paisa) times 100,000,000.
  3. The rupee side is multiplied by the same 100,000,000: 2,815,000 paisa becomes 281,500,000,000,000. Now both sides count in the same tiny unit.
  4. `difference` is the gap between them, ignoring minus signs: 1,500,000,000,000, which is PKR 150.00.
  5. "At most 1 percent" is checked by multiplying instead of dividing: 100 × 1,500,000,000,000 = 150,000,000,000,000, which is not more than 280,000,000,000,000, so they fit. (In plain words, PKR 150 is less than PKR 280, which is 1 percent of PKR 28,000.)

  The `n` after a number (`100n`) makes it a *BigInt*, a whole number of any size. Ordinary numbers wouldn't do: above about PKR 900,000, the rupee side times 100,000,000 passes 9,007,199,254,740,991, the largest whole number JavaScript can hold exactly.
- **`a > 0 === b > 0`** in `sameDirection` compares two true-or-false answers: "is `a` money in?" and "is `b` money in?". They are equal when the money goes the same way.
- **`function fail(...): never`.** `never` tells TypeScript that `fail` never returns, because it always throws.
- **`fits[0]!`.** The `!` tells TypeScript "this isn't missing". That is safe here only because the line before checks that the list has an item.
- **`/[^\p{L}\p{M}\p{N}]/gu`** in `cleanReference`, the line that held mistakes 1 and 3. It is a pattern for finding characters:
  - `[^ ... ]` means "any character that is not one of these";
  - `\p{L}` is any letter, `\p{M}` a mark written on a letter (such as a Hindi vowel sign) and `\p{N}` any digit, in any alphabet;
  - `g` means every match, not only the first, and `u` lets `\p{...}` work.

  `.replace(..., "")` deletes every character the pattern finds, so only letters, their marks and digits are left.

## The mistakes the review caught

**1. References in any alphabet other than English were wiped out.** This is the one that matters most.

- **What went wrong.** The spec says two references agree when they match "after removing everything except letters and digits". The code kept only `A–Z`, `a–z` and `0–9` (`/[^A-Za-z0-9]/g`). So a reference written in another alphabet lost its letters or digits:
  - `۱۰۴` and `۱۰۵` (104 and 105 in Arabic-script digits) both became empty, which counts as "no reference";
  - `ПЛ-104` and `ЗК-104` both became `104`.
- **Why it matters.** In both cases, two references that differ produced `matched` instead of `needs_review`, which breaks rule 7 of the spec: my decision 2, that a person looks when the references differ. A bank or an owner writing references in their own script would get payments matched to the wrong invoices, without anyone being asked. All 27 tests passed, because every test reference was in English letters.
- **The fix.** Cases C28 and C29 were added, and both failed on the first code (`expected { result: 'matched', …(1) } to deeply equal { result: 'needs_review', …(2) }`). Then `cleanReference` was changed to `/[^\p{L}\p{N}]/gu`, which keeps a letter or a digit in any alphabet. Both tests pass now.

**2. Amounts too big for JavaScript to hold exactly were accepted.**

- **What went wrong.** The code checked amounts with `Number.isInteger`. Past 9,007,199,254,740,991, JavaScript can't hold every whole number, so 9,007,199,254,740,993 is stored as ...992, and the two matched.
- **Why it matters.** The spec promises that no rounding errors creep in. The amount is unrealistic (about 90 trillion PKR), so the risk is low, but bad data could still reach it.
- **The fix.** Case C30 failed on the first code (`expected [Function] to throw an error`). The check is now `Number.isSafeInteger`, and C30 passes.

**3. Vowel signs were still wiped out.** The grader found this in the fixed code.

- **What went wrong.** The fix for mistake 1 kept letters (`\p{L}`) and digits (`\p{N}`), but not *marks*: the vowel signs that alphabets such as Hindi write on a letter. So `बिल-104` and `बाल-104`, two different words, both became `बल104`, and they were matched instead of going to a person. It breaks rule 7 (my decision 2) the same way as mistake 1.
- **The fix.** Case C34 failed first (`expected { result: 'matched', …(1) } to deeply equal { result: 'needs_review', …(2) }`). Then `\p{M}` was added to the pattern, and C34 passes. Most often the fix sends more cases to a person, but not always. Suppose two transactions fit, with references `बाल-104` and `बिल-104`, and the bank line says `बिल-104`. The old code saw two agreeing references and asked a person. The fixed code sees exactly one, and matches it, as rule 7 says (checked by hand).

After all three fixes, all 34 tests pass. `match.test.ts` is unchanged, and the new tests are in `match.review.test.ts`.

## For me to decide

These change what the spec says, so they are mine. Nothing has been changed for them.

1. **An empty list with a foreign bank line and no rate:** `no_match`, as now, or `needs_review` with `no_exchange_rate`?
2. **Fields with the wrong type:** should rule 10 also throw for a wrong type of `alreadyMatched`, `reference` or `id`, instead of skipping the transaction quietly or crashing with an unclear message?
3. **References with no letters or digits:** should a reference such as `"---"` count as no reference? The code does that today.
4. **Rule 9 always asks for a rate:** it returns `no_exchange_rate` even when no recorded transaction is in the home currency, so a rate couldn't have helped. Is that too cautious?
5. **Rule 9 only looks at the bank line's currency:** a rupee bank line against a dollar transaction, with no dollar rate, returns `no_match` (checked by hand), not `no_exchange_rate`. So nobody is told a rate is missing. Should a person look instead?
6. **Must a group add up exactly?** My decision-log row for split payments says "add up exactly", but rule 8 also lets a group fit by rule 4, so a group in rupees and a bank line in dollars may be up to 1 percent apart. Which do I mean?
7. **One letter stored two ways:** some letters can be stored as one character or as a plain letter plus a mark, such as `é`, or `क़` in Hindi. They look the same, but the code counts them as different (checked by hand):
   - with one fit, the line goes to a person;
   - with two fits whose references both look like the bank line's, the code matches the one stored the same way as the bank line's, instead of asking a person.

   Should references be put into one standard form first (Unicode calls this *normalizing*)?
