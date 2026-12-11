# Step 6: Measure an AI Worker

**Defence recording:** *(mine to fill in: the link to my recording of up to five minutes, before I tag)*

**Done when** *(Claude's draft, mine to confirm in my own words)*: my tiny worker is measured on twenty golden cases whose right answers my expert and I wrote, on Claude Opus 5.5 and on a cheaper model, and `venture/toolkit/tiny-worker/eval-report.md` shows each model's score (the held-out cases apart), every failure, and the cost per job. I have also decided which model to use and what quality is good enough to charge for.

## Where it stands (10 December 2026)

- Step 6 started in the same session as step 5, not a new one. Step 5 is untagged, and its own-words items wait until I come back to it.
- **Golden set (instruction 2):** Claude drafted 20 made-up cases in `venture/toolkit/tiny-worker/golden/cases.jsonl`: 15 common, 3 awkward and 2 that would be costly to get wrong. Five are held out (`c04`, `c09`, `c13`, `a03`, `x02`). How to fill them in is in `golden/README.md`. Every `expected` is empty: my expert and I fill them in, never Claude. The eval refuses to run until all 20 are filled in.
- **Prices:** `src/prices.ts` holds the prices of the models used, read from Claude's pricing page on 2026-12-10. `costOf` in `src/loop.ts` now prices from there.
- **Worker change:** `runWorker` can now take a model, so the eval can run the same worker on a cheaper model. Claude Opus 5.5 stays the default. Server-side fallback is sent only to models that accept it. Step 2's 14 tests still pass.
- **The eval is built (instruction 3), not run yet.** In `venture/toolkit/tiny-worker/`:
  - Promptfoo 0.127.0 is installed as a dev dependency, with my OK. `npm audit` flags 6 issues in its own tools (`cross-spawn`, which affects Windows only, and `ws` through `socket.io-client`). The worker's own packages have none.
  - `promptfooconfig.yaml` holds the task (the same words as `src/task.ts`) and the worker on Claude Opus 5.5. It runs two checks: code checks the category (`eval/assert-category.ts`), and a judge model checks the reason (sound, weak or wrong).
  - `provider.ts` is the worker as a Promptfoo provider. It runs the same loop, tool, caps and prices as `npm run worker`.
  - `eval/cases.ts` loads my cases. It leaves out the held-out ones unless asked, and refuses while any answer is empty.
  - `eval/report.ts` and `eval/write-report.ts` write `eval-report.md`: the scores, with the held-out cases apart, every failure with the worker's answer and the right one, and each case's cost, plus the judge's cost.
  - Commands: `npm run eval` (the 15 main cases), `npm run eval:held-out` (the 5 held-out ones), `npm run report`, and `npm run view` for the results view. They turn off Promptfoo's usage reporting, update checks and sharing. Raw results go in `results/`, which is git-ignored.
- **Checked without a key:** 34 tests pass (step 2's 14, and 20 new ones for the eval). Promptfoo loads the config and the cases, and refuses with "20 case(s) have no expected answer yet". A throwaway run with no key in reach loaded the provider and the category check, and made no API calls.
- **How the category is checked:** the worker answers in plain words, so code reads the worker's choice as the first category the answer names (by code or by name). An answer that names none counts as `NONE`. The report shows the whole answer next to it.
- **The judge is Claude Fable 5.2**, my choice (decision log, 2026-12-10). It runs at medium effort with up to 4,000 tokens, with server-side fallback on. It costs $8 in and $40 out per million tokens, twice Claude Opus 5.5.
- **A practice accountant for builders (10 December 2026, at my request):** `.claude/agents/construction-accountant.md` is a Claude Code agent: Claude playing an accountant who knows small builders' books, using this project's files. It teaches and drafts, and only reads files. For a golden case, it explains the options and what would decide between them, never the right code, so my answers stay mine. Its knowledge is a draft until my accountant confirms it.
- **Defaults Claude took, mine to keep or change:**
  - A "weak" reason still passes (threshold 0.5).
  - The cheaper model for instruction 4 will be Claude Haiku 5.5 ($0.10 in and $0.50 out per million tokens, against $4 and $20).
- **Expected cost:** about $0.01 per case for the worker on Claude Opus 5.5 (step 2's run cost $0.0095), and about $0.02 to $0.04 per grade for the Fable judge, because it thinks first. The main run is about $0.50, and all of step 6's runs together (40 grades) are about $1.50 to $2. This is an estimate until the first run.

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

**Held-out run (10 December 2026), 5 cases, Opus 5.5 and Haiku 5.5 side by side:** both 3/5 (60%), reasons 5 sound on both. Cost per job: Opus $0.0103, Haiku $0.0003 (about 35 times cheaper). Run cost about $0.20 (workers $0.05, judge about $0.15). Both missed the same two: a03 (ATM withdrawal: both chose 6010, my answer NONE) and x02 (final instalment: both chose 2010, my unsure answer NONE). Haiku added no failure that Opus didn't have. Haiku hasn't run on the 15 main cases yet, so this compares only 5 cases. I don't change the worker using these held-out answers.

**Haiku on the 15 main cases (10 December 2026), run alone (`npm run eval:main-haiku`):** category right 13/15 (87%), reasons 13 sound / 2 weak / 0 wrong, $0.0003 a job. Run cost about $0.32 (the worker $0.004, the judge about $0.31). Haiku missed a01 (hardware mart: chose 6010) and x01 (transfer to owner: suggested 1210, advances to contractors, "as a temporary holding", then said nothing fits). x01 is the one failure Haiku added over Opus, and it's a costly case: an owner's drawing parked as a contractor advance would hide money the owner took out. Whole comparison, all 20 cases: Opus 17/20, Haiku 16/20; Opus about $0.0104 a job, Haiku about $0.0003. Step 6 eval spend so far: about $1.40. Which model to use is mine to decide, then logged in the decision log.

**My choice (10 December 2026): Haiku 5.5**, because it is as accurate as Opus on this small test. Logged in `venture/docs/decision-log.md`; the worker's default model (`src/loop.ts`) is now Haiku, and the eval still runs both.

**How I'm learning the golden answers:** with the practice accountant in ChatGPT (`venture/docs/chatgpt-construction-accountant/`), which explains the options without naming the right code. One slip: Claude's suggested question about an owner's transfer was too close to golden line 19 (`x01`), and ChatGPT's answer named a code for it. I still choose every answer. My answers are learned with a practice AI and not yet checked by my accountant, and the report will say so.

## To do

- [x] Fill in all 20 `expected` answers (mine, 10 December 2026; my accountant still checks them, the 5 unsure ones first)
- [x] Instruction 3: run the eval on Claude Opus 5.5 and write the report (two runs: the second after the checker fix)
- [x] Instruction 4: Haiku 5.5 side by side, held-out cases on both; my choice is Haiku (decision log)
- [ ] Instruction 5: record my defence and put the link at the top *(mine, skipped for now)*
- [ ] Instruction 6: talk through the quality bar with my co-founder *(mine, skipped for now)*
- [ ] Instruction 7: end-of-step rounds and a second AI review *(skipped for now)*; I commit myself

## Still open

- **Skipped for now, by my choice (10 December 2026):** my defence, the quality-bar talk, the end-of-step rounds and second AI review, my "Done when" sentence in my own words, the practice questions on my own without AI, and my reflection. I come back to them before tagging step 6. Step 6 isn't tagged.
- My accountant checks my 20 golden answers and the 5 questions above.
