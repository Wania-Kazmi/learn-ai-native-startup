# Step 6: Measure an AI Worker

**Defence recording:** *(mine to fill in: the link to my recording of up to five minutes, before I tag)*

**Done when** *(Claude's draft, mine to confirm in my own words)*: my tiny worker is measured on twenty golden cases whose right answers my expert and I wrote, on Claude Opus 5.5 and on a cheaper model, and `venture/toolkit/tiny-worker/eval-report.md` shows each model's score (the held-out cases apart), every failure, and the cost per job. I have also decided which model to use and what quality is good enough to charge for.

*Correction to this draft, 11 December 2026:* I wrote all 20 right answers myself; my accountant hasn't written or checked any yet. The sentence stays mine to reword.

## Where it stands (11 December 2026)

- **The eval has run** on all 20 golden lines, on Claude Opus 5.5 and Claude Haiku 5.5 (10 December 2026). Category right, all 20 lines: Opus 17/20, Haiku 16/20. Reasons: 37 sound, 3 weak and 0 wrong over both models' 40 answers. Step 6's eval cost about $1.40 in all.
- **Don't rely on the reason scores yet** *(added 31 December 2026)*. The judge has never failed an answer, and it called two doubtful reasons sound: Haiku's x01, which picks 1210 and then says not to book it there, and Opus's x02, which picks 2010, client advances, and then says the money is really income. The judge check (`npm run eval:judge-check`, not run yet) tests this.
- **My choice is Haiku 5.5** (decision log, 2026-12-10). It is now the worker's default (`MODEL` in `src/loop.ts`), at about 1/39 of Opus's cost per job ($0.000266 against $0.0104). Haiku has no server-side fallback, so a declined Haiku call ends the run as "refused".
- **Why the 7 failures happened** (found in the review of 11 December 2026):
  - All 7 are on the 4 lines whose right answer is NONE: a01 hardware mart, a03 ATM withdrawal, x01 transfer to the owner, x02 final instalment. The worker's instruction said to "suggest exactly one category ... using only a category the tool returned", so it was told never to give the answer those lines expect.
  - On the other 16 lines both models were right every time (32 of 32).
  - So "17 against 16" doesn't show that Opus is more accurate: the whole gap is one answer, x01, where Opus went against its instruction and Haiku didn't.
  - And "60% on held-out" mostly shows that 2 of the 5 held-out lines expect NONE.
- **The gaps in the chart those lines show:** the demo builder's 10 categories have no place for income (money earned for finished work, as in x02), for the owner's drawings (x01), or for moving money into cash (a03). These are questions for my accountant.
- **Changed on 11 December 2026, after my decision** (decision log, 2026-12-11): the worker may answer NONE (no category fits) or ASK (the bank line alone can't tell; ask the owner), and it ends every answer with one line such as `Category: 5010`. The checker reads only that line, and an answer it can't read fails (it used to count as NONE). The judge's rubric knows NONE and ASK too.
- **The report** (`eval-report.md`) opens with a short summary *(since 31 December 2026)*: each model's score, where all 7 wrong answers are, and that no accountant has checked the right answers. Just below, it says that they are mine. It shows what the checker read for every main line, prints only the score for the held-out lines (since 31 December 2026 also the failures and costs of the five that were already read), names my model choice, and shows small costs with six decimals. `npm run report` rebuilt it from the saved answers with no API call: the scores are unchanged, and none of the 40 saved answers was unreadable. The saved answers were written under the old instruction, so the report says they were read as free text.
- **Not run yet, because each needs an API call** (about $1.10 together, only with my OK), in this order:
  1. `npm run eval` runs both models on the 15 main lines under the new instruction (about $0.70, most of it the judge).
  2. `npm run eval:held-out`, only after I answer h01 to h05 and they go into `golden/cases.jsonl` (about $0.25). Since 11 December 2026 it refuses the old five, which were read.
  3. The judge check, `npm run eval:judge-check` (about $0.15), gives the judge seven planted answers with wrong reasons and one sound one, to see that it can fail an answer. So far it never has.

  Estimates from the last run: about $0.0185 a grade. `npm run eval:main-haiku` is only for a Haiku-only rerun, so it isn't in the plan.
- **The held-out lines have been read** (the first report printed their answers). Five new ones wait for my answers in `golden/held-out-2-draft.md`.
- **`npm run worker`** now saves each real run to its own file in `runs/`, so it can never write over step 2's recorded Opus run (`trace.json` and `fixtures/recorded-run.json`).
- **A provider fix:** when a model had no price, the eval's error path failed a second time while it counted the cost. It now counts the calls that have a price and says how many it left out, and two tests pin it.
- **Tests:** 71 pass, with no key and no network (31 December 2026; 38 before the review of 11 December).
- **31 December 2026, from the review of steps 0 to 21** (my co-founder's changes, no API call):
  - The held-out run printed every right answer and every worker's answer in the terminal, so new held-out lines would have been read on their first run. `npm run eval:held-out` now prints only its counts.
  - A last line such as `Category: 5010,5020` was read as 5010 and could count as right. Now it can't be read, and it fails.
  - In the judge check, a row the judge never graded also shows as FAIL. `judge-check.yaml` and `golden/README.md` now say how to tell the two apart.
  - A last line such as `Category: 5010 or 7000` was read as 5010 too, because the chart has no 7000. Now it can't be read either.
  - The report left out four failures and ten costs, those of the held-out lines that had already been read. It lists them now. Both models failed a03 (read 6010, right answer NONE) and x02 (read 2010, right answer NONE).
  - The report warns that the judge isn't tested yet, until a run has a reason it calls wrong.
  - The report no longer says that reused grades are counted: Promptfoo reports no tokens for them, so they never were. No score and no cost changed.
- *The earlier version of this section, dated 10 December 2026, described the eval before it ran. Git history keeps it.*

## Questions for my accountant (from my practice sessions)

From the practice accountant in ChatGPT, 10 December 2026. It is not a qualified accountant: these are questions, not answers.

1. Are the demo builder's 10 categories enough for a small builder with three houses, and what is missing?
2. Should materials and advances to contractors stay apart from building costs until the materials are used or the work is done?
3. How do we choose the right category for each bank line? What evidence do we need (invoices, receipts, delivery notes, labour sheets), and when should Ledger Desk use NONE instead of guessing?
4. When does a payment count as a building cost or as income? How do we handle advances to contractors (1210), client advances (2010), supplier refunds and unpaid work, and does it change between cash and accrual books?
5. How should Ledger Desk handle unclear or personal lines (ATM withdrawals, fuel, mobile bills, transfers to the owner)? What should the AI ask before recording them, and when is a cost split between business and personal use?

**My 20 golden answers (10 December 2026):** written by me, copied into `golden/cases.jsonl` by Claude. Five are marked unsure (c11 fuel, c13 mobile bill, a01 hardware mart, x01 transfer to owner, x02 final instalment). My accountant checks all 20, unsure ones first, and any change goes in this file with the date.

**First eval run (10 December 2026), main cases, claude-opus-5-5:** category right 13/15 as first reported, 14/15 after a checker fix. Reasons: 14 sound, 1 weak, 0 wrong. Cost: the worker $0.16 (about $0.01 a job), the judge $0.26.
- x01 (transfer to owner) was the checker's mistake: the worker said "none of the existing ones fit", which matches my NONE, but the checker read the "5010" it named later while explaining. Fixed in `eval/category.ts` with tests, before the held-out run. The 15 saved answers re-checked with the fixed checker (no new calls) give 14/15.
- a01 (hardware mart) is a real difference: the worker chose 5010 and said it wasn't certain; my answer is NONE, marked unsure. My accountant decides which is right.

**Second run (10 December 2026), same 15 main cases, with the fixed checker:** category right 14/15 (93%), reasons 14 sound / 1 weak / 0 wrong. Cost: the worker $0.16, the judge $0.28. The only failure is a01 (hardware mart: the worker chose 5010, my unsure answer is NONE). `eval-report.md` now shows this run.

**Held-out run (10 December 2026), 5 cases, Opus 5.5 and Haiku 5.5 side by side:** both 3/5 (60%), reasons 5 sound on both.
- Cost per job: Opus $0.0103, Haiku $0.0003 (about 40 times cheaper on these five, about 39 times over all 20 lines; corrected on 11 December 2026: the notes first said 35). Run cost about $0.20 (workers $0.05, judge about $0.15).
- Both missed the same two: a03 (ATM withdrawal: both chose 6010, my answer NONE) and x02 (final instalment: both chose 2010, my unsure answer NONE). Haiku added no failure that Opus didn't have.
- Haiku hasn't run on the 15 main cases yet, so this compares only 5 cases.
- I don't change the worker using these held-out answers. *11 December 2026: that no longer holds. The first report printed these five answers, and the review of steps 0 to 6 used them (a03 and x02 were among its failures) when the worker's instruction changed, so they stopped being held out. New lines are drafted in `golden/held-out-2-draft.md`.*

**Haiku on the 15 main cases (10 December 2026), run alone (`npm run eval:main-haiku`):** category right 13/15 (87%), reasons 13 sound / 2 weak / 0 wrong, $0.0003 a job. Run cost about $0.32 (the worker $0.004, the judge about $0.31).
- Haiku missed a01 (hardware mart: chose 6010) and x01 (transfer to owner: suggested 1210, advances to contractors, "as a temporary holding", then said nothing fits).
- x01 is the one failure Haiku added over Opus, and it's a costly case: an owner's drawing parked as a contractor advance would hide money the owner took out.
- Whole comparison, all 20 cases: Opus 17/20, Haiku 16/20; Opus about $0.0104 a job, Haiku about $0.0003. Step 6 eval spend so far: about $1.40.
- Which model to use is mine to decide, then logged in the decision log.

**My choice (10 December 2026): Haiku 5.5**, because it is as accurate as Opus on this small test. *(Note, 31 December 2026: 16 of 20 against 17 of 20. The one-answer gap is x01, a costly line; see "Why the 7 failures happened" above.)* Logged in `venture/docs/decision-log.md`; the worker's default model (`src/loop.ts`) is now Haiku, and the eval still runs both.

**How I'm learning the golden answers:** with the practice accountant in ChatGPT (`venture/docs/chatgpt-construction-accountant/`), which explains the options without naming the right code. One slip: Claude's suggested question about an owner's transfer was too close to golden line 19 (`x01`), and ChatGPT's answer named a code for it. I still choose every answer. My answers are learned with a practice AI and not yet checked by my accountant, and the report says so (since 11 December 2026).

## To do

- [x] Fill in all 20 `expected` answers (mine, 10 December 2026; my accountant still checks them, the 5 unsure ones first)
- [x] Instruction 3: run the eval on Claude Opus 5.5 and write the report (two runs: the second after the checker fix)
- [x] Instruction 4: Haiku 5.5 side by side, held-out cases on both; my choice is Haiku (decision log)
- [ ] Instruction 5: record my defence and put the link at the top *(mine, skipped for now)*
- [ ] Instruction 6: talk through the quality bar with my co-founder *(mine, skipped for now)*
- [x] Instruction 7, the end-of-step rounds: my co-founder ran them with AI readers on 31 December 2026; the grades are under "Gilsdorf grades", for me to accept or change
- [ ] Instruction 7, a second AI review with the other company's tool *(mine to run)*; I commit myself
- [ ] Mark which of the 4 lines that expect NONE today (a01, a03, x01, x02) are really ASK *(mine)*
- [ ] Answer the five new held-out lines in `golden/held-out-2-draft.md`, and decide what happens to the old five *(mine)*
- [ ] Accept running Haiku without the server's refusal fallback, or not: Haiku 5.5 has none (a fact my co-founder added to the decision log on 11 December 2026) *(mine)*
- [ ] Then approve the runs in "Where it stands": the worker on both models, the new held-out lines, then the judge check (about $1.10, API calls) *(mine)*

## Gilsdorf grades *(mine, with evidence)*

*My co-founder's end-of-step review of 31 December 2026, for me to read and to accept or change. It ran with the review of steps 0 to 22 (`venture/docs/review-steps-00-21.md`). In each of three rounds, AI readers that could only read files graded this step, and my co-founder checked each finding against the files and fixed what was real. No person has graded it.*

| Area | Round 1 | Round 2 | Round 3 |
| --- | --- | --- | --- |
| Correctness | 8.0 | 9.2 | 9.4 |
| Safety and privacy | 9.5 | 9.5 | 9.5 |
| Clarity for a reader | 8.2 | 9.1 | 9.3 |

The last round, in the academy's words: correctness 9.4/10, safety 9.5/10, clarity 9.3/10. Each round graded the work as it stood when the round began, so what was fixed after round 3 isn't graded: the academy allows three rounds.

- **Correctness.** All 40 costs were worked out again from the tokens and the prices, and every row and total in `eval-report.md` is right. The 7 wrong answers are read rightly: all are on the four lines whose right answer is NONE. Both places where the judge called a doubtful reason sound are named.
- **Safety.** Everything in the golden set is made up. Every eval command switches off Promptfoo's sharing and telemetry, and the eval stops when there is no key.
- **Clarity.** The report opens with a short summary, and how the scores were made has its own heading.
- **What held it below 9.5.** The summary gave the scores without saying why the 7 answers were wrong: corrected after round 3. The rest is mine: my accountant checks my 20 right answers, and I approve the paid judge check. Until then the judge's marks say little.

## Still open

- **Skipped for now, by my choice (10 December 2026):** my defence, the quality-bar talk, the second AI review, my "Done when" sentence in my own words, the practice questions on my own without AI, and my reflection. I come back to them before tagging step 6. Step 6 isn't tagged.
- My accountant checks my 20 golden answers and the 5 questions above.
