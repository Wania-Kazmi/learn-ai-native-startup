# Step 3: Code You Can Direct — Notes

**Done when:** `venture/toolkit/match-bank-line/` has a spec built on my four matching rules, with at least six cases (some of them awkward); one failing test per case, recorded before any code existed; a `match.ts` that passes every test without a test being changed; and a `REVIEW.md` that names at least one real mistake the review caught.

> My co-founder drafted this sentence, because I asked it to carry on through step 3 without stopping. I still have to confirm it or change it.

## How this session ran

- This is a new session, as instruction 1 asks.
- At the start of this session, at my request, my co-founder removed the line `"disableBypassPermissionsMode": "disable"` from `.claude/settings.json` again, so I can work without permission prompts. The line goes back before I commit that file.
- **Who wrote what.** My co-founder asked me four questions in one dialog, and I chose each matching rule myself: what to do when two transactions fit, what a differing reference means, split payments, and other currencies. Those four rules are mine (see the decision log). My co-founder typed `SPEC.md`, `types.ts` and `match.test.ts` from my answers, and added the defaults the spec marks *default*, which I still have to confirm. A separate AI agent, which saw only the spec and the tests, wrote `match.ts`. So the code wasn't written by the same session that wrote the tests.

## Reading TypeScript: the ideas, with lines from my tiny worker

- **A type** is a label for a shape of value, which TypeScript checks before the code runs. `export type RunStopReason = "answered" | "turn cap" | ...` (`src/loop.ts`) says a run's stop reason can only be one of those words; `|` means "or". An *interface* is another way to write a type with fields; my code uses `type` throughout.
- **A type with fields**, such as `export type TraceEntry = { call: number; model: string; ... }`, says which fields an object has and the type of each. A `?` after a field name (such as `reference?: string` in step 3's `types.ts`) means the field may be missing.
- **A function** takes inputs, each with a type, and returns a value of a type: `export function lookupCategories(input: { businessId: string }): string` takes an object with a text `businessId` and returns text.
- **`async` and `await`.** `export async function runWorker(...): Promise<RunResult>` is a function that waits for slow things, such as a call to the model. It returns a *promise*, a value that arrives later. Inside it, `const response = await callModel({...})` waits until the model has answered. Without `await`, `response` would be the promise, not the answer.
- **Imports and exports.** `export` lets another file use a name. `import { lookupCategories, lookupCategoriesTool } from "./tool.ts"` brings two names in from my own file. `import type` brings in only a type, which disappears when the code runs.
- **A Vitest test.** `describe("...")` groups tests. `it("stops because the model answered, ...", async () => { ... })` is one test, with a name that says what it checks. `expect(result.stoppedBecause).toBe("answered")` is the check: when it is wrong, the test fails and Vitest prints what it expected and what it received, such as `expected 'turn cap' to be 'dollar cap'` from my step 2 notes.

## Tests first

- I chose the four rules, then `SPEC.md`, `types.ts` and `match.test.ts` were written, while `match.ts` was only a stub: a placeholder that does nothing but throw an error (stop and report "matchBankLine is not written yet").
- At 09:18 UTC (world time) on 9 December 2026, `npm test` passed the type check and then failed all 27 tests, one per case, C1 to C27 (Vitest printed `Failed Tests 27`).
- At that moment the three files had these SHA-256 fingerprints (a fingerprint changes if even one character of the file changes):
  - `SPEC.md` `ad35529b1b7a0e642a6b6a5b7d61c61572c78417f41af710b559bcc1b8548def`
  - `types.ts` `2b834c6fb570c70bd2f424b9958ca590a9151162483579a24e1c499f1f339870`
  - `match.test.ts` `a67055d903f6ab49be9ece7854ce4f8355adcf7ba6ebf07a174bc21cfb597357`
- I didn't commit the tests before the code, because I asked my co-founder not to stop. The checklist allows these notes to explain how I know the tests came first instead: the failing run and the fingerprints above, recorded before `match.ts` was written.

## The code

- A separate AI agent (Claude Sonnet, given only instruction 4's prompt) wrote `match.ts` in one pass. All 27 tests passed (`Tests  27 passed (27)`), and the type check was clean.
- Afterwards, `SPEC.md`, `types.ts` and `match.test.ts` had the same fingerprints as before, so no test was changed to make it pass. Since then only `SPEC.md` has changed: the section "Added after the review" was added at its end, so its fingerprint today differs from the one above. `types.ts` and `match.test.ts` still match theirs.
- The agent listed seven places where it had to interpret the spec. `REVIEW.md` lists the ones that change behaviour: three under checklist question 1, and the ones still open under "For me to decide".

## The review

- `venture/toolkit/match-bank-line/REVIEW.md` goes through the checklist.
- **The mistake it caught:** the code kept only English letters and digits in a reference. So two different references written in another alphabet (`۱۰۴` and `۱۰۵`) both looked empty, and the payment was matched instead of going to a person, which breaks my decision 2 (rule 7 in `SPEC.md`). All 27 tests passed, because every test reference was in English letters.
- **A second, smaller mistake:** amounts too big for JavaScript to hold exactly were accepted.
- **A third mistake, found by the grader in the fixed code:** vowel signs (marks written on a letter, as in Hindi) were still removed, so `बिल-104` and `बाल-104` were matched. It breaks my decision 2 (rule 7) the same way as the first.
- **How they were fixed:** for each mistake, a test was added first and failed (C28 to C30 on the first code, C34 on the fixed one), then `match.ts` was fixed.
- **Three more tests** (C31 to C33) pin down rules the first tests never reached: a month end, a group with an already-matched transaction, and a group mixing money in and out. The code already handled all three correctly.
- **Where the new tests are:** all seven are in `match.review.test.ts`, so `match.test.ts` is exactly as it was before the code.
- **Now:** 34 tests pass.

## The test I'm still missing

My co-founder's argument (instruction 6), for me to accept or reject:

- **The test.** Add C35: rupees at the bank, dollars in the books.
- **Why this one.** It is common: the books record the supplier's invoice in dollars, and the bank charges rupees. It is the only kind of conversion with no test. Every test that converts turns the bank line's dollars into rupees, and none turns a recorded transaction's dollars into rupees. A mistake there wouldn't just miss a match: it could match the wrong payment, which hurts a customer more. Checked by hand today, it works: PKR −28,150.00 against USD −100.00 matches, and PKR −28,560.00 (2 percent off) doesn't.
- **The code I must be able to explain before I trust it.** `amountsFit` in `match.ts`, which does the 1 percent check in whole numbers. `REVIEW.md` follows it step by step with case C19's numbers, under checklist question 5 ("Is there anything I can't explain?").

## Still open: only I can do these

- Confirm or change the "Done when" sentence.
- Read the four step-3 rows in `venture/docs/decision-log.md`. My co-founder wrote each "Why" from the option I chose, so I still have to put my own reasons in.
- Confirm or change the defaults that `SPEC.md` marks *default*:
  - 3 calendar days, in either direction;
  - a fee margin of 1 percent;
  - references don't count in groups;
  - no group search above 50 transactions.
- Confirm or change the two readings and the details that `SPEC.md` lists as my co-founder's, in its section "Added after the review".
- Decide the seven questions at the end of `REVIEW.md`, and whether to add C35.
- Read `match.ts` against `REVIEW.md`, and make the review mine.
- Ask my accountant the three open questions at the end of `SPEC.md`, when I first talk to them.
- Fill in every empty section below.
- Read the whole diff, then commit, tag and push, when I decide.

## Dr. Gilsdorf grades

My co-founder ran the academy's end-of-step prompt (`docs/panaversity-ai-method.md`). Each round, a fresh grader that could only read the files graded all three areas out of 10. My co-founder checked the grader's claims by running them, fixed what was right and ran the tests again.

| Round | Correctness | Safety, tenant isolation and privacy | Clarity |
| --- | --- | --- | --- |
| 1 | 8.8 | 9.2 | 8.8 |
| 2 | 9.0 | 9.3 | 9.1 |
| 3 (the last) | 9.4 | 9.7 | 9.3 |

- **Correctness 9.4.** All 34 cases give the result the spec says, the 1 percent check is exact, and the numbers agree across the files. Round 1 found mistake 3, vowel signs (C34). Round 2 found a false claim in `REVIEW.md` and "rule 2" used where it meant rule 7. Round 3 found one more gap of the same kind: a letter stored two ways. It is now question 7 in `REVIEW.md`, for me to decide, and the code is unchanged.
- **Safety, tenant isolation and privacy 9.7.** There are no keys, no real people and no customer data, and all the data is made up. `matchBankLine` takes no company, so it can't reach another company's data. Who decided and who wrote what is said plainly in the spec, the review, these notes and the decision log.
- **Clarity 9.3.** Every hard term is explained where it first appears. `REVIEW.md` is long and full of very large numbers.
- **The gap.** Correctness and clarity stayed under 9.5 after the three rounds the academy's prompt allows. Round 3's last fixes were made but not graded again: question 7 in `REVIEW.md`, a narrower claim about C35, the full range of a safe amount, and who "it" is in checklist question 1.
- **Tests:** 34 of 34 pass, and `types.ts` and `match.test.ts` are unchanged since before the code.
- **Not checked by a grader:** the graders couldn't run anything. My co-founder ran every test and hand check, and no person has yet.

## What I would do differently

## Practice questions

Score: /10. Missed (question numbers and their domains):

## Reflection

- **What I learned:**
- **What was hard, and how I got past it:**
- **What I will learn next on my own:**
