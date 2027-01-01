# Step 3: Code You Can Direct — Notes

**Done when:** `venture/toolkit/match-bank-line/` has a spec built on my four matching rules, with at least six cases (some of them awkward); one failing test for each of the first 27 cases, recorded before any code existed, and a test for each case the reviews added; a `match.ts` that passes every test without a test being changed; and a `REVIEW.md` that names at least one real mistake the review caught.

> My co-founder drafted this sentence, because I asked it to carry on through step 3 without stopping. I still have to confirm it or change it.

## How this session ran

- This is a new session, as instruction 1 asks.
- At the start of this session, at my request, my co-founder removed the line `"disableBypassPermissionsMode": "disable"` from `.claude/settings.json` again, so I can work without permission prompts. The line goes back before I commit that file.
- **Who wrote what.** My co-founder asked me four questions in one dialog, and I chose each matching rule myself: what to do when two transactions fit, what a differing reference means, split payments, and other currencies. Those four rules are mine (see the decision log). My co-founder typed `SPEC.md`, `types.ts` and `match.test.ts` from my answers, and wrote what my answers didn't settle, which I still have to confirm: the defaults the spec marks *default*, the details its section "Added after the review" lists, and parts it doesn't mark, such as rules 1, 3, 6 and 10 and the limits under "Not in this version". A separate AI agent, which saw only the spec and the tests, wrote the first working `match.ts`, after my co-founder's stub. So that first version wasn't written by the session that wrote the tests. Every later change to `match.ts`, and every test from C28 on, is my co-founder's.

## Reading TypeScript: the ideas, with lines from my tiny worker

> My co-founder wrote this section for instruction 2. I haven't done its two-line exercises yet.

- **A type** is a label for a shape of value, which TypeScript checks before the code runs. `export type RunStopReason = "answered" | "turn cap" | ...` (`src/loop.ts`) says a run's stop reason can only be one of those words; `|` means "or". An *interface* is another way to write a type with fields; my code uses `type` throughout.
- **A type with fields**, such as `export type TraceEntry = { call: number; model: string; ... }`, says which fields an object has and the type of each. A `?` after a field name (such as `reference?: string` in step 3's `types.ts`) means the field may be missing.
- **A function** takes inputs, each with a type, and returns a value of a type: `export function lookupCategories(input: { businessId: string }): string` takes an object with a text `businessId` and returns text.
- **`async` and `await`.** `export async function runWorker(...): Promise<RunResult>` is a function that waits for slow things, such as a call to the model. It returns a *promise*, a value that arrives later. Inside it, `const response = await callModel({...})` waits until the model has answered. Without `await`, `response` would be the promise, not the answer.
- **Imports and exports.** `export` lets another file use a name. `import { lookupCategories, lookupCategoriesTool } from "./tool.ts"` brings two names in from my own file. `import type` brings in only a type, which disappears when the code runs.
- **A Vitest test.** `describe("...")` groups tests. `it("stops because the model answered, ...", async () => { ... })` is one test, with a name that says what it checks. `expect(result.stoppedBecause).toBe("answered")` is the check: when it is wrong, the test fails and Vitest prints what it expected and what it received, such as `expected 'turn cap' to be 'dollar cap'` from my step 2 notes.

## Tests first

- Instruction 3's check of `SPEC.md` for missed cases wasn't run as a separate step before the tests. The reviews later found rules no test reached (C31 to C33) and limits no test pinned (C37 and C38).
- I chose the four rules, then `SPEC.md`, `types.ts` and `match.test.ts` were written, while `match.ts` was only a stub: a placeholder that does nothing but throw an error (stop and report "matchBankLine is not written yet").
- At 09:18 UTC (world time) on 9 December 2026, `npm test` passed the type check and then failed all 27 tests, one per case, C1 to C27 (Vitest printed `Failed Tests 27`).
- At that moment the three files had these SHA-256 fingerprints (a fingerprint changes if even one character of the file changes):
  - `SPEC.md` `ad35529b1b7a0e642a6b6a5b7d61c61572c78417f41af710b559bcc1b8548def`
  - `types.ts` `2b834c6fb570c70bd2f424b9958ca590a9151162483579a24e1c499f1f339870`
  - `match.test.ts` `a67055d903f6ab49be9ece7854ce4f8355adcf7ba6ebf07a174bc21cfb597357`
- I didn't commit the tests before the code, because I asked my co-founder not to stop. The checklist allows these notes to explain how I know the tests came first instead. My co-founder ran the tests, saw all 27 fail and took the fingerprints above before `match.ts` was written, and wrote them down. Git can't show that order, because the spec, the tests and the code are in one commit, and the test run's output isn't in the repo. So this rests on my co-founder's record. The fingerprints show only that `types.ts` and `match.test.ts` haven't changed since they were taken.

## The code

- A separate AI agent (Claude Sonnet, given only instruction 4's prompt) wrote `match.ts` in one pass. All 27 tests passed (`Tests  27 passed (27)`), and the type check was clean.
- Afterwards, `SPEC.md`, `types.ts` and `match.test.ts` had the same fingerprints as before, so no test was changed to make it pass. Since then only `SPEC.md` has changed: the section "Added after the review" was added at its end, so its fingerprint today differs from the one above. `types.ts` and `match.test.ts` still match theirs.
- The agent listed seven places where it had to interpret the spec; that list isn't in the repo. `REVIEW.md` lists the readings that change behaviour under checklist question 1, and the ones still open under "For me to decide".

## The review

- `venture/toolkit/match-bank-line/REVIEW.md` goes through the checklist.
- **The mistake it caught:** the code kept only English letters and digits in a reference. So two different references written in another alphabet (`۱۰۴` and `۱۰۵`) both looked empty, and the payment was matched instead of going to a person, which breaks my decision 2 (rule 7 in `SPEC.md`). All 27 tests passed, because every test reference was in English letters.
- **A second, smaller mistake:** amounts too big for JavaScript to hold exactly were accepted.
- **A third mistake, found by the grader in the fixed code:** vowel signs (marks written on a letter, as in Hindi) were still removed, so `बिल-104` and `बाल-104` were matched. It breaks my decision 2 (rule 7) the same way as the first.
- **A fourth mistake, found by a later review:** a split payment's total was added up as an ordinary number, so a very large total was rounded, and a group just over 1 percent off was matched (C36).
- **How they were fixed:** for each mistake, my co-founder added a test first and saw it fail (C28 to C30 on the first code, C34 and C36 on later versions), then fixed `match.ts`.
- **Three more tests** (C31 to C33) pin down rules the first tests never reached: a month end, a group with an already-matched transaction, and a group mixing money in and out. The code already handled all three correctly.
- **Two more** (C37 and C38) pin limits no test covered: a transaction 4 days *before* the bank line, and exactly 50 transactions to search. The code already handled both. Breaking a copy of the code on purpose showed that each test catches its mistake.
- **Where the new tests are:** all ten are in `match.review.test.ts`, so `match.test.ts` is exactly as it was before the code.
- **On 9 December 2026:** 37 tests pass.
- **11 December 2026:** 55 tests pass. From the review of steps 0 to 6, my co-founder added 18 tests to `match.review.test.ts` for behaviour SPEC.md states but no test pinned (six spec statements, the hand-checked behaviours, and bad values on a transaction). They pin the spec as drafted, defaults included: some pin defaults I haven't confirmed, four sit on SPEC.md's open questions (two on question 1, one each on 2 and 3; this line said three until 31 December 2026), and one pins my co-founder's reading of "Order" (question 12 in `REVIEW.md`). Their comments say which. `match.test.ts` is unchanged: its fingerprint, and that of `types.ts`, still match the ones above. Two hand-checked behaviours got no test because they wait for my decision: a bank line in rupees against a transaction in dollars (the proposed C35), and a group in another currency (open question 6).
- **31 December 2026:** 56 tests pass. In the review of steps 0 to 21, my co-founder found that two of those 18 tests would still pass if the check they are named after were deleted (one currency per group, and two foreign currencies never fit), so each got one more example that fails without it. One new test pins rule 5's reading, which I haven't confirmed: a bank line with no reference never prefers the one payment that has none either. Breaking a copy of `match.ts` three ways showed that each new check catches its mistake. `match.ts`, `match.test.ts` and `types.ts` didn't change.

## The test I'm still missing

My co-founder's argument (instruction 6), for me to accept or reject:

- **The test.** Add C35: rupees at the bank, dollars in the books.
- **Why this one.** My co-founder thinks it is common, though no builder or accountant has said so yet: the books record the supplier's invoice in dollars, and the bank charges rupees. It is the only direction of conversion that no test shows matching. Every test that expects a converted match turns the bank line's dollars into rupees. C36 turns recorded dollars into rupees, but at a rate of 1 rupee to the dollar, and only to check that a huge split payment doesn't match. So a mistake that stopped a rupee bank line from ever matching dollars in the books would still pass every test. A mistake there wouldn't just miss a match: it could match the wrong payment, which hurts a customer more. Checked by hand today, it works: PKR −28,150.00 against USD −100.00 matches, and PKR −28,560.00 (2 percent off) doesn't.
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
- Confirm or change what my co-founder added without marking it: rule 1 (money in never matches money out), rule 3 (in the same currency, the amounts must be exactly equal), rule 6 (an already-matched transaction is never used again), rule 10 (bad input throws an error, and an empty list gives `no_match`), the details of "What it takes and returns" in `SPEC.md`, the three limits under "Not in this version", and that a reference counts only when both sides have one (case C4). My dialog's options didn't cover that last one.
- Decide the twelve questions at the end of `REVIEW.md`, and whether to add C35.
- Read `match.ts` against `REVIEW.md`, and make the review mine.
- Ask my accountant the three questions under "Open questions for me and my accountant" in `SPEC.md`, when I first talk to them, and one more: which day's exchange rate should the function get (the bank line's date or the transaction's), and must the 1 percent margin also cover the rate moving between those days, not only bank fees?
- Fill in every empty section below.
- Read what I committed: `46db831`, the second review's changes in `045403a`, and the 18 newer tests in `d0e1c09`. Then tag the step when I decide.
- Do instruction 2's two-line exercises, if I want them.
- **Done (9 December 2026):** I synced my fork with the academy (merge `b3811a6`). The update reworded this step's practice questions; there are still ten. Sync again just before I submit.

## Dr. Gilsdorf grades

My co-founder ran the academy's end-of-step prompt (`docs/panaversity-ai-method.md`). Each round, a fresh grader that could only read the files graded all three areas out of 10. My co-founder checked the grader's claims by running them, fixed what was right and ran the tests again.

| Round | Correctness | Safety, tenant isolation and privacy | Clarity |
| --- | --- | --- | --- |
| 1 | 8.8 | 9.2 | 8.8 |
| 2 | 9.0 | 9.3 | 9.1 |
| 3 (the last) | 9.4 | 9.7 | 9.3 |

The last round, in the academy's words: correctness 9.4/10, safety 9.7/10, clarity 9.3/10.

- **Correctness 9.4.** All 34 cases give the result the spec says, the 1 percent check is exact, and the numbers agree across the files. Round 1 found mistake 3, vowel signs (C34). Round 2 found a false claim in `REVIEW.md` and "rule 2" used where it meant rule 7. Round 3 found one more gap of the same kind: a letter stored two ways. It is now question 7 in `REVIEW.md`, for me to decide, and the code is unchanged.
- **Safety, tenant isolation and privacy 9.7.** There are no keys, no real people and no customer data, and all the data is made up. `matchBankLine` takes no company, so it can't reach another company's data. Who decided and who wrote what is said plainly in the spec, the review, these notes and the decision log.
- **Clarity 9.3.** Every hard term is explained where it first appears. `REVIEW.md` is long and full of very large numbers.
- **The gap.** Correctness and clarity stayed under 9.5 after the three rounds the academy's prompt allows. Round 3's last fixes were made but not graded again: question 7 in `REVIEW.md`, a narrower claim about C35, the full range of a safe amount, and who "it" is in checklist question 1.
- **Tests:** at round 3, 34 of 34 passed. `types.ts` and `match.test.ts` are still unchanged since before the code.
- **Since round 3:** the second review (below) found that a very large split payment's total could be rounded before the 1 percent check ran (mistake 4 in `REVIEW.md`). The check itself was exact, but the number it was given wasn't. That fix and the new tests C36 to C38 haven't been graded: the grades above are from round 3. Then 37 of 37 tests passed; since 11 December 2026, 55 of 55 (37 + 18 added that day), and since 31 December 2026, 56 of 56.
- **Not checked by a grader:** the graders couldn't run anything. My co-founder ran every test and hand check, and no person has yet.
- **Which model:** every grader was Claude Opus 5.5, the same model as my co-founder.

## Second review (9 December 2026)

I asked my co-founder to review steps 3 and 4 again. Five fresh AI reviewers, each with its own lens, read the work. Others then tried to prove each finding wrong, and a last one looked for what everyone missed. All of them could only read files, so my co-founder ran every case they reported. What changed in step 3:

- **One real mistake, fixed with a failing test first:** a split payment's total was rounded at huge amounts (C36, mistake 4 in `REVIEW.md`).
- **Two limits pinned** by new tests (C37 and C38), each shown to catch its mistake.
- **Four new questions for me** (8 to 11 in `REVIEW.md`), each checked by running it: a rate stored under `usd`, more ways references can mislead, groups, and a year before 0100. No rule was changed for them.
- **Notes corrected:** who wrote and fixed the code, how far the tests-first proof goes, what my co-founder added to the spec without marking it, how much the reference pattern keeps, and a wrong claim about the largest number JavaScript holds exactly.
- **Checked and fine:** the step 3 commit holds no academy file, no settings and no `node_modules`; the saved copy of `SPEC.md` from before the code has the fingerprint above; and everything above "Added after the review" in today's `SPEC.md` is still that spec, byte for byte.

**The submission checklist, item by item:**

| Item | Where it stands |
| --- | --- |
| Fork synced with the academy | Done on 9 December 2026 (merge `b3811a6`). Check again just before I submit |
| Work in `venture/`, notes in this file | Committed in `46db831`, the second review's changes in `045403a`, and the 18 newer tests in `d0e1c09` |
| No secrets, personal details or customer data | Done: a search for keys, emails, phone numbers and city names found none |
| `SPEC.md` has at least six cases, two of them awkward | Done: 37 cases, many awkward (other alphabets, huge amounts, a month end) |
| Tests committed first, or these notes explain | Explained under "Tests first", on my co-founder's record |
| All tests pass, and the diff shows the tests unchanged | 56 of 56 pass (37 + 18 added 11 December 2026 + 1 added 31 December 2026). One commit can't show the order, so the fingerprints stand in: `match.test.ts` is unchanged |
| `REVIEW.md` uses the checklist and names a mistake my review caught | Four mistakes named, found by my co-founder and other AI reviewers. Mine to do: read `match.ts` against `REVIEW.md`, and make the review mine |
| `NOTES.md`: "Done when", what I did, grades, what I'd do differently | All but "What I would do differently", which is mine, and confirming "Done when" |
| Practice questions | Mine to do |
| Decision log, with the main decision mine | My four rules are recorded as mine; the "Why" cells are mine to rewrite |
| Reflection | Mine to do |
| Tagged `step-03-done` and pushed | Mine to do, when I decide |

## What I would do differently

## Practice questions

Score: /10. Missed (question numbers and their domains):

## Reflection

- **What I learned:**
- **What was hard, and how I got past it:**
- **What I will learn next on my own:**
