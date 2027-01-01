# Step 14: The Prototype as a Prop

**Done when** *(Claude's draft, mine to confirm in my own words)*: `venture/docs/solution-concept.md` names the one interaction Ledger Desk depends on most and what the prop leaves out. `venture/prototype/checked-week/` makes that interaction with made-up data only, runs from its README and passes its tests. `venture/evidence/prototype-sessions.md` records five real sessions with people from my target profile, each begun with consent, keeping what they did apart from what they said. And `solution-concept.md` has a second version with at least one change that came from watching.

## Where it stands (19 December 2026)

- I started before my step 12 interviews, as I did step 13. The five sessions wait until I can meet people from my target profile.
- **My choices** (19 December 2026, in a question dialog; decision log): the interaction the prop tests is the builder reading the checked week, the two-tab spreadsheet. The prop's words are in English.
- **The prop is built:** `venture/prototype/checked-week/`. A script runs the review desk on its made-up week, plays our reviewer where the desk's own screen would let a person, and writes the spreadsheet a builder gets back. My co-founder wrote the 9 tests first. Against a first pass without the reviewer, 2 failed: the reviewer's part, and the file in the folder. Now all 9 pass, and a strict type check is clean. After the review below, two wrong sentences in the review desk itself were fixed.
- **What the file shows** (from the running code): 20 bank lines; 10 checked, and 10 waiting on 12 questions the file puts to the builder; money out 570,650.00 and money in 655,000.00, the same as the bank file; "Looked at by a person: 15 of 20", played by the script. Tab 1 is 21 columns wide, tab 2 is 15. A Quick Look thumbnail of the file on my Mac shows a very wide first tab, so how owners open it, and on what, is worth watching.
- **Drafted for me:** `venture/docs/solution-concept.md`, version 1: the solution in a paragraph, my core interaction, what the prop leaves out and must not promise, and my co-founder's challenge. It disagrees on one point: it rates the builder answering the questions as riskier than reading the file.
- **A session plan** *(my co-founder's draft)* is in the prop's README: when to hold it, consent first, one task, then silence, what to watch, and what to do if they open their own bank app or ask the price. It ends with changes to my consent script for a prop session, for me to approve.

## From the review (19 December 2026)

Four reviewers (Claude agents, reading only) checked the prop against the step's rules, the code, every claim, and a builder's eyes. My co-founder checked each code finding by running the code before fixing it, and the wording and session-plan findings by reading.

**Fixed:**

- The script had marked all 20 lines "Looked at", including 5 that the review desk's screen can't accept, because every field on them is a question. Now 15 of 20, as the screen allows, and a test pins it.
- Two wrong sentences in the review desk's reasons: line 17 said a credit note "lists what was bought" (now "what was returned"), and line 18 called a site shared while quoting only "House 2" (now it quotes both sites). Tests first: 2 failed, then passed. This changes the review desk (`src/core/fields.ts` and `test/desk.test.ts`).
- The test of the file in the folder now compares what's inside the zip, not its bytes: the bytes differ from one time zone to another (checked in three).
- The script needs Node 24.2 or later. On an older Node that can run TypeScript, it says so (not tried on one).
- The tests can no longer look up a column by a name used twice ("Question" on tab 2).
- The README, the concept and these notes now match the code: which rules carry a draft mark, "Who answers: You", all 9 tests listed, and the balance and column counts pinned by tests. The solution paragraph now uses plan.md's own sentences.
- The session plan gained: a neutral task, the device and app, holding it after the interview's ask, what to do about their own bank app, calls, a price or their records, misreadings, answers, forwarding, and English words.

**Second check, the same day:** three more reviewers read the fixed files. Fixed after it:

- The tests now pin every number the README gives, including the 14 lines that name a draft rule, the three unmarked rules and the 5 lines not looked at.
- The session plan now stops all recording, screen and sound, when they open their own bank app, take a call or someone joins; records the screen only on a device I bring; writes other people down by role only; and ends by telling them no person looked and no accountant has checked any rule.
- The consent changes now cover points 1 and 7 too, and give each session its own code and consent code, apart from the interview's.
- The solution paragraph is now plan.md's sentences, word for word.
- The review desk's rule book had a comment that read as if `draft: false` meant an accountant had checked a rule. The comment now says it never means that (a comment only: the code does the same).

**31 December 2026:** the review of steps 0 to 22 changed the review desk that makes the prop (its `SPEC.md`, sections 5, 8 and 10; decision log, same date). An answer counts in full, and a builder's yes to a paper isn't lost when something else changes; "Reopen" takes back the whole answer; a question keeps its number; and the bank file's reader refuses more damaged files. `npm test`: 714 passed in 15 files. The prop's 9 tests still pass, so the file in the folder still holds what the script makes.

**Mine to decide, before session 1:**

- [ ] The "Looked at" line. The made-up file says "Looked at by a person: 15 of 20", but the script played our reviewer, which breaks my concept's rule. Options: drop it (0 of 20: honest, but all 20 lines then say "Not yet", even the checked ones); play the reviewer myself in the review desk (then a person did look); or keep the script and add a line saying so (a change to the review desk and its SPEC) *(mine)*
- [ ] The draft marks. The file says only "Rules marked draft have not been checked by an accountant", and three rules it uses carry no mark. Options: make that sentence say no accountant has checked any rule (a change to the review desk's SPEC, section 10); mark the three as drafts; or ask my accountant first (next item) *(mine)*
- [ ] Ask my accountant: the review desk gives FOR-R, FOR-M and SITE-B no draft mark, as reading rather than bookkeeping rules, but marks SITE-R and SITE-M, which also read what a paper or message says, as drafts. Is that line in the right place? *(mine)*
- [ ] Approve or change the session plan and the consent changes in the prop's README *(mine)*
- [ ] Keep the review desk fix, or ask my co-founder to take out only that change: its files have changed again since *(mine)*
- [ ] Confirm or change two defaults in the review desk: "Reopen" takes back the whole answer, and a question's number never moves (decision log, 31 December 2026) *(mine)*
- [ ] Decide whether a visitor may load a file of their own in the review desk, before any link to a demo *(mine)*

## To do

- [ ] Write my "Done when" in my own words *(mine)*
- [ ] Read `solution-concept.md`: confirm or change the paragraph and the lists, write my reason for the interaction, and answer the challenge *(mine)*
- [ ] Once my step 12 interview summaries exist, and before session 1: re-check the core interaction against them, and note in `solution-concept.md` what they confirmed or changed *(mine)*
- [ ] Before session 1: write my predictions below, for instruction 5 *(mine)*
- [ ] Run five sessions with people from my target profile: consent script first, recording only if they agree, raw notes outside the repo *(mine)*
- [ ] Paste my anonymized notes, and my co-founder writes `venture/evidence/prototype-sessions.md`
- [ ] Compare what people did with what I predicted *(mine)*
- [ ] `solution-concept.md` version 2, with at least one change that came from watching *(mine)*
- [ ] Practice questions: the step has 10. I answer them on my own first, then record my score out of ten and the domains I missed *(mine)*
- [ ] Decision log: the "why" and "what would change it" of my two choices *(mine)*
- [x] My co-founder ran the end-of-step rounds with AI readers on 31 December 2026; the grades are under "Gilsdorf grades", for me to accept or change
- [ ] What I'd do differently, and my reflection *(mine)*
- [ ] Fork synced with the academy's latest, before I commit the step *(mine)*
- [ ] Commit. No tag until I say so

## Gilsdorf grades *(mine, with evidence)*

*My co-founder's end-of-step review of 31 December 2026, for me to read and to accept or change. It ran with the review of steps 0 to 22 (`venture/docs/review-steps-00-21.md`). In each of three rounds, AI readers that could only read files graded this step, and my co-founder checked each finding against the files and fixed what was real. No person has graded it.*

| Area | Round 1 | Round 2 | Round 3 |
| --- | --- | --- | --- |
| Correctness | 7.8 | 8.0 | 8.0 |
| Safety and privacy | 9.5 | 9.5 | 9.5 |
| Clarity for a reader | 8.6 | 8.7 | 8.6 |

The last round, in the academy's words: correctness 8.0/10, safety 9.5/10, clarity 8.6/10. Each round graded the work as it stood when the round began, so what was fixed after round 3 isn't graded: the academy allows three rounds.

- **Correctness.** The sample's numbers agree in every file. But the spreadsheet says "Looked at by a person: 15 of 20", though a script marked those lines, and it says that only marked rules are unchecked, though nobody has checked any.
- **Safety.** Made-up data only, with no sign-in, no upload and no AI call. No file pretends that a session took place.
- **Clarity.** These notes stopped at 19 December, though the review desk had changed since: corrected after round 3.
- **What held it below 9.5.** The two sentences in the spreadsheet. They are the first two items of "Mine to decide", above: I choose the words before session 1, and my co-founder builds them.

## My predictions, before session 1 *(mine)*

*(For each of the five people: what I expect them to do first, where I expect them to get stuck, and what I expect them to do with the questions tab.)*

## Commands run

- `node --test checked-week.test.ts` against a first pass with no reviewer's look: 7 passed, 2 failed.
- `node checked-week.ts`: wrote `ledger-desk-demo-builder-week-2026-11-23.xlsx`. 20 bank lines: 10 checked, 10 waiting on 12 questions; money out 570,650.00, money in 655,000.00.
- `node --test checked-week.test.ts`: 9 passed, 0 failed.
- A strict type check of the script and its tests with the review desk's TypeScript, from a temporary config outside the repo: clean.
- `qlmanage -t` (a Quick Look thumbnail of the file): it opens, with the asked cells in pink.
- After the review, in the review desk: the 3 new reason tests first (2 failed, 1 passed), then the fix; `npm test`: 571 passed in 9 files; both type checks clean.
- `node --test checked-week.test.ts` before making the file again: 8 passed, 1 failed (the file in the folder). `node checked-week.ts`: "Looked at: 15 of 20". Then 9 passed, and 9 passed again with the time zone set to UTC and to UTC-5.
- The script's bytes in three time zones: three different hashes; the file in the folder matches the one made in my own zone.
- After the second check: 9 passed, with the new checks on the draft-rule lines, the unmarked rules and the lines not looked at. The review desk after its comment change: `npm test`, 571 passed in 9 files; both type checks clean.
