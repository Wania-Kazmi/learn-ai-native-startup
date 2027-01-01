# Review of steps 0 to 6

> **11 December 2026.** I asked my co-founder (Claude Code) to review everything from the start to step 6: is it right, is it done, is it done well? It ran ten AI reviewers (one for steps 0 and 1 together, one for each of steps 2 to 6, three on the code, one across all steps) and five AI second readers, who tried to disprove each finding. Then it checked the main points itself by running the tests and commands. No human has reviewed this. The reviewers made 126 findings. None was disproved, and none is a blocker (something that would fail a step outright). Many say the same thing twice, so this file lists each problem once.

*Everything above "My co-founder's list" describes the work before the fixes of 11 December 2026. That list says what changed, and "My list" what is still mine.*

## The short answer

- **Is it right?** Mostly yes. The code does what each step asks, every test passes, the numbers in the reports are correct, no key or personal detail has leaked, no evidence is invented, and no file claims an approval that wasn't given. One result needs care: step 6's scores (see "What matters most", point 1).
- **Is it done?** No step is fully done by its own checklist. In every step the parts that must be mine are still open, by my own choice: my own words, reading what was committed, the practice questions, my reflections, decisions I still have to confirm, and the tags. Step 5's clean-up is half done. Step 6's defence and second AI review wait.
- **Is it done well?** The building is done well and labelled honestly. The weak point is how it was made: my co-founder did much of the work the academy wants me to do myself (the spec and tests in step 3, the reviews, several choices), because I told it not to stop. The files say so plainly everywhere, so nothing is misstated, but that work isn't mine yet.

## What my co-founder checked by running things

| Check | Result on 11 December 2026, before the fixes |
| --- | --- |
| Tests, steps 2 and 6 (`venture/toolkit/tiny-worker`) | 38 of 38 pass |
| Tests, step 3 (`venture/toolkit/match-bank-line`) | 37 of 37 pass |
| Tests, step 5 (`venture/toolkit/cloud-afternoon`), with the 12 wall tests against the live database | 21 of 21 pass; the type check and `cf build` also pass |
| Keys or passwords in Git, now or in history | None. The example files hold placeholders only |
| My email in commits | Not shown: commits use GitHub's no-reply address |
| Academy-owned files | Unchanged |
| The eval report, rebuilt from the saved results | Identical to the file on disk. Opus 17 of 20, Haiku 16 of 20 |
| Step 3's pre-code test file | Its fingerprint still matches the one in step 3's notes |
| The order of changes in step 6 | The checker was last changed before the held-out run, and the worker's instructions weren't changed at all, so nothing was tuned on held-out answers |
| My fork against the academy | 3 commits behind; they don't touch my files |

## What matters most

**1. Step 6's scores mostly measure one clash, not which model is better.**
The worker's standing instruction says "suggest exactly one category ... using only a category the tool returned" (`venture/toolkit/tiny-worker/src/loop.ts`). Four of my golden answers expect `NONE` (no category fits). So the worker is told never to give the answer those four lines expect.
- All 7 failures are on those 4 lines. On the other 16 lines, both models were right every time (32 of 32).
- The whole gap between Opus (17) and Haiku (16) is one answer, line 19, where Opus went against its instruction and Haiku didn't.
- So "17 against 16" doesn't show that Opus is more accurate, and "60% on held-out" mostly shows that 2 of the 5 held-out lines expect `NONE`.
- My answers on those hard lines came after learning from notes that Claude wrote (the ChatGPT knowledge file), which state the rule behind each hard line. Until my accountant checks them, those scores compare two AI drafts.
- My choice of Haiku may still be right: it matched Opus on every ordinary line at about 1/39 of the cost. But the reason in my decision log ("as accurate as Opus") says more than 20 lines can show.

**2. One key file isn't protected, and bypass mode is on.**
`venture/toolkit/cloud-afternoon/.env.local` holds Neon's admin connection, the strongest key in the project. The rules in `.claude/settings.json` and `venture/CLAUDE.md` name only `.env` and `.dev.vars`. Git ignores the file, so it can't be committed, but nothing except an instruction stops my co-founder from opening it. Also still saved on my Mac: Neon's sign-in (it can manage every project in my Neon account) and Wrangler's (it reaches four Cloudflare accounts).

**3. My notes say I still have to read what I committed.**
Step 1's notes list "read every line of the diff" as open. Steps 2, 3 and 4 list "read what I committed". All of it is already pushed to my public fork. My bio tells an accountant "I read and approve every change it makes". Either I've read them and the notes are out of date, or the bio isn't true yet.

**4. Several decisions in my log aren't mine yet.**
In `venture/docs/decision-log.md`: the three step 4 rows say my co-founder kept the defaults or decided "without asking me", and "I still have to confirm or change it"; in the step 5 `cf` row, the counter and the owner's key are "my co-founder, from Cloudflare's docs; I still have to confirm or change them". Two step 5 rows have "(mine to fill in)" in two columns each. The four step 3 rows carry reasons "drafted by my co-founder ... for me to rewrite". Two of the three step 2 rows say "The co-founder's suggestion I accepted", and the third (the caps) "An academy default I kept", but step 2's notes say I haven't confirmed them. *(Quoted again on 11 December 2026, after the fixes: these rows haven't changed.)*

**5. Step 3: the spec, the tests and the review are my co-founder's, not mine.**
The step asks me to write `SPEC.md` and the failure tests by hand, and to review the code myself. I chose four rules in one dialog; my co-founder wrote the rest. The code does match the spec (the reviewers traced all 10 rules and all 37 tests), but the spec is still an AI draft that neither I nor an accountant has confirmed. About 29 items wait for me there.
- One real mismatch: my logged decision says a split payment must "add up exactly". The code also accepts a foreign-currency group within 1 percent. My co-founder ran it: a USD line matched two PKR payments that were 0.36 percent off.

**6. Step 5: no billing alert before the deploy, and the clean-up is half done.**
The step says nothing is deployed until a billing notification is set. My notes explain, from Cloudflare's pages, why a free account can't make one, but nobody tried it on my own account. Rows 3 to 7 of `CLEANUP.md` have no date: the Neon project, the Neon sign-in, three key files, local build folders and the Wrangler sign-in still exist. By my notes none of it can cost money (free plans, no card).

**7. My Claude Console spending limit was never confirmed.**
Step 2's "Done when" includes it, and paid runs followed in steps 2 and 6 (about $1.40 in step 6). Only I can see the Console.

**8. Files disagree about my accountant.**
Two files say I already have one. Four others say none is found or asked. On 11 December I said they have agreed by word only. Step 7's test 8 needs their yes in writing.

## Step by step

| Step | Built and right? | Still open |
| --- | --- | --- |
| 0. Readiness check | Yes. All four founder checks and the seven toolkit tests are recorded | The reflection is blank. Three lines are out of date (GitHub Desktop, "push isn't blocked", "50 steps") |
| 1. Founder workspace | Yes. Every file the step asks for exists, and the permission rules were tested | Reading the diff; "what I would do differently"; my reflection. The bio's brief was put together from options, not written by me first. The bio still says cafés |
| 2. How AI workers work | Yes. The loop, the tool, both caps, the trace and the no-key tests do what the step asks, and the real run is recorded exactly | My own words, the practice score, my reflection, the three decision rows, the Console limit. The notes still describe the worker as it was before step 6 |
| 3. Code you can direct | Yes, against the spec. Money is exact, and limits are tested on both sides | The spec, tests and review aren't mine yet (point 5). Six spec statements and nine hand-checked behaviours have no test |
| 4. Agent skills | The two skills exist and were tested in 45 sessions. All three copies are identical | The core of the step hasn't happened: no hour with a real accountant, so the expert skill is an AI draft (it says so). The test inputs aren't saved, so nobody can re-run them |
| 5. The cloud in an afternoon | Yes. The wall holds at the database: forced row-level security, two roles that can't skip it, the company set inside one transaction. The screenshot shows all three cases | The billing alert and the clean-up (point 6). The notes are my co-founder's draft in my voice |
| 6. Measure an AI worker | The eval works and every number is right | The flaw in point 1. The report doesn't say my answers are unchecked, though my notes promise it will. My accountant's check, the defence, the quality-bar talk, the end-of-step rounds and a second AI review in another company's tool |

## My list: only I can do these

- [ ] Read what was committed in steps 1 to 4, and read step 6's diff before I commit it. Then update the notes, or change the bio line.
- [ ] Go through the decision log once: confirm or change each row that isn't mine yet, write each "why" in my own words, and fill the four empty cells.
- [ ] Open the Claude Console, set or confirm a monthly spending limit inside my $100 budget, and log it.
- [ ] Sign out of the Neon and Wrangler command-line tools (`CLEANUP.md` rows 4 and 7). The wall tests don't need those sign-ins. **Not now (31 December 2026): the product has used Neon's and cf's sign-ins since steps 16 and 21, so they stay until I decide otherwise; the note above row 3 in `CLEANUP.md` says which. The product's own Neon project, `ledger-desk`, is never part of that clean-up.**
- [ ] When I'm back at step 5: run the 21 tests (33 since 11 December 2026) one last time and record the date, then finish `CLEANUP.md` rows 3, 5 and 6, and check the Durable Objects page in the dashboard.
- [x] Decide for step 6: may the worker answer "no category fits", and should "can't tell from this line, ask the owner" be a separate answer? **Decided 11 December 2026, in a question dialog: the worker may answer NONE or ASK (decision log). Still mine: mark which of the 4 NONE lines are really ASK.**
- [ ] Get my accountant's yes in writing. **Done 14 December 2026: a written yes to reviewing the bookkeeping rules (decision log).** Still open: ask them to check the golden answers (20 now, 25 once I answer the new held-out lines), starting with the five I marked unsure (c11, c13, a01, x01 and x02), and the questions waiting in the notes of steps 3, 4 and 6.
- [ ] Step 3: confirm or change the four defaults and the unmarked rules, decide or park the 12 open questions (the split-payment one first), and write at least one test by hand.
- [ ] Step 4: read both skills and confirm the choices made for me.
- [ ] In every step: my "Done when" sentence in my own words, what I would do differently, my reflection, the practice questions on my own, the talk-throughs. For step 6: the defence recording, and a second AI review in another company's tool.
- [ ] Step 5, optional and with my OK: the check with FORCE removed (8 failures predicted). *(`npm run db:no-empty-company`: done 11 December 2026, and all 33 tests pass.)*
- [ ] Step 4: approve a re-run of the debrief tests I3, I5 and I1 for the new stop line (each is a paid `claude -p` session).
- [ ] Step 6: accept running Haiku without the refusal fallback, or not; answer h01 to h05 in `golden/held-out-2-draft.md`; then approve the runs (about $1.10).
- [ ] Paste the updated practice-accountant files (`venture/docs/chatgpt-construction-accountant/`) into my GPT. **Paste the version of 31 December 2026: before that day the files still said the accountant's yes was by word only.**
- [x] Log my accountant's yes by word in my decision log, by role and date, and say what they agreed to: to join my team, or to help. **Done 14 December 2026, when the yes came in writing: they review the rules, for one first hour. Joining as partner or adviser is still open.**
- [ ] Update my bio before my accountant reads it: builders, not cafés, and their yes, in writing since 14 December 2026. It also says nothing is built yet and names shops and WhatsApp (step 7's notes list the facts to use). Decide whether my full name stays in it (my third privacy choice, below).
- [ ] Confirm or change the draft rows of 11 December 2026: the new "ask first" and "never" rules, and "finished work" as my co-founder read my words.
- [ ] Run the second AI review in Codex on a fresh clone of my fork in another folder: a clone has no key files.
- [ ] Trim my own `.claude/settings.local.json`. It allows `python3`, `node -e`, every `git` and `npm run` command and more. The project's rules win over it, but a command they don't name runs without asking.
- [ ] Optional: in a bypass session, ask Claude to run `rmdir no-such-folder`. A prompt should appear.
- [ ] Three privacy choices (see below).
- [ ] Tag each step when I decide.

## My co-founder's list: it can fix these when I say so

**11 December 2026: I said "fix them".** Everything below is done except three items: putting the bypass-mode line back (when I'm done), and the judge check and the new eval run, which both need an API call. The tests: tiny worker 56 pass, step 3's matcher 55 pass, step 5's 32 pass with 1 skipped until I add the empty-id rule.

**Later the same day: a second check of these fixes.** My co-founder ran five AI checkers over the fixes (read only). They found more to correct, and my co-founder corrected it: the safety rules (more ways of typing the same commands, the sign-in folders, `npm run db` scripts, which the first rule missed), the tiny worker's checker, report and costs, the judge check (now seven planted wrong reasons and one sound one), a guard that refuses the five held-out lines already read, step 3's new tests labelled where they pin a default I haven't confirmed, the last unguarded write in step 5's wall tests, the practice accountant's files, my notes for steps 0 to 7, the decision log and this file. New items for me are in "My list". The tests after it: tiny worker 65 pass, step 3's matcher 55 pass, step 5's 32 pass with 1 skipped (33 of 33 once I added the empty-id rule, the same day), and the review desk's 568 pass.

**Safety**
- [x] Add rules to `.claude/settings.json` that stop reading `.env.local`, and test them on a dummy file. Name that file in `venture/CLAUDE.md`, and replace `wrangler secret put` there with `cf workers secrets update`. **Done 11 December 2026, with bypass mode on: reading a dummy `.env.local`, writing it (refused by the same Read rule, which also covers writing) and printing it with `cat` were all refused. A push, commit or tag typed inside another command (`sh -c "..."`) is now denied too: `sh -c "git tag --list"` was refused. A script or a test can still read a key file, because the rules only see the commands Claude types.**
- [ ] Put the bypass-mode line back in `.claude/settings.json` when I say I'm done, and keep that file out of commits until then. **Waits until I say I'm done.**
- [x] Add "ask first" rules for commands that spend money (`npm run worker`, `npm run eval`), for other delete commands, and for the Neon tool. **Done 11 December 2026: also `promptfoo eval`, every `npm run db` script, `rmdir`, `git rm`, `git clean`, `git reset --hard`, `git restore`, `unlink` and `-delete`, and more (step 1's notes, "Changed on 11 December 2026", and a draft row in my decision log). Not tried, because trying one opens a prompt; Claude Code's docs say ask rules still ask in bypass mode.**
- [x] Add `.claude/settings.local.json` to the repo's `.gitignore`. Today only a setting on my own Mac keeps it out of Git. **Done 11 December 2026.**

**Step 6's eval** (after my decision on "no category fits")
- [x] Make the worker end every answer with one fixed line, such as `Category: 5010` or `Category: NONE`, and make the checker read only that line. Today the checker reads free text, and it misreads sentences such as "None of the other categories fit as well, so I suggest 5010" (read as `NONE`) and "It is not 5010; use 5020" (read as 5010). None of my 40 saved answers was misread, but the next run could be. **Done 11 December 2026, with tests for both misread sentences.**
- [x] Make an answer the checker can't read fail, instead of counting as `NONE`. **Done 11 December 2026.**
- [x] Let the worker's instructions allow the answer I decide on. **Done 11 December 2026: I chose NONE and ASK, and the judge's rubric knows both. Still mine: mark which of the 4 NONE lines are really ASK.**
- [x] In the report: say at the top that the right answers are mine, unchecked, five unsure, and learned with a practice AI whose notes Claude wrote. Show what the checker read for every row. For held-out cases print only the score. Print my model choice. Show small costs with more digits. **Done 11 December 2026. Rebuilt from the saved answers with no API call: the scores are unchanged, and none of the 40 saved answers was unreadable.**
- [x] Draft five new held-out lines for me to answer: the old five have now been read. **Done 11 December 2026: `golden/held-out-2-draft.md`, for me to answer.**
- [x] Stop `npm run worker` from writing a Haiku run over step 2's recorded Opus run. **Done 11 December 2026: each run goes to its own file in `runs/`.**
- [x] Fix the error path in `provider.ts` (it fails again when a model has no price), and add a test. **Done 11 December 2026, with two tests.**
- [ ] Give the judge two or three made-up answers with plainly wrong reasons, to see that it can fail one. So far it has never failed an answer (37 sound, 3 weak, 0 wrong). **Prepared 11 December 2026 (`npm run eval:judge-check`, seven planted wrong reasons and one sound one). Not run: it needs an API call.**
- [ ] Then run both models again. About $0.75, only with my OK. **Not run: it needs an API call, and I asked for none on 11 December 2026.**
- [x] Correct "about 35 times cheaper" to "about 39 times" in step 6's notes and in `src/loop.ts`, and update the comments that still describe Opus as the worker's model. **Done 11 December 2026.**
- [x] Correct `golden/README.md`: the practice accountant did name a code once (line 19), and its notes were written by Claude. **Done 11 December 2026, with the new checker and ASK.**

**Notes that are out of date**
- [x] Step 6: rewrite "Where it stands" to today's state, and write down the cause of the 7 failures and the gaps in the chart (no account for income, for the owner's drawings, or for moving money to cash). **Done 11 December 2026.**
- [x] Step 2: add one dated paragraph, "Changed in step 6". **Done 11 December 2026.**
- [x] Step 0: add dated update lines (the terminal instead of GitHub Desktop, push is now blocked, 51 steps, my accountant). **Done 11 December 2026, plus the budget line and the work it does.**
- [x] Steps 1, 2 and 5: say that the "independent graders" and "reviewers" were AI. One line in step 1 can be read as a real accountant's review. **Done 11 December 2026.**
- [x] Step 5: the logs are kept "3 days" in `CLEANUP.md` and "7 days" in the notes. Check Cloudflare's page and make them agree. **Done 11 December 2026: 7 days, from Cloudflare's own pages read that day.**
- [x] The practice-accountant files: replace "the founder has one" with what is true today. **Done 11 December 2026: also builders chosen, not cafés, and ASK. I paste the new files into the custom GPT myself.**
- [x] Decision log: draft rows, for me to confirm, for choices that are only in my notes (the terminal instead of GitHub Desktop, tags wait, bypass mode, no billing alert). Add to the Haiku row that Haiku has no server-side fallback, which the row from the day before had chosen. **Done 11 December 2026: four draft rows for me to confirm, my NONE and ASK decision, and the Haiku row.**

**Tests to add**
- [x] Step 3: tests for the six spec statements and the nine hand-checked behaviours that no test covers, and for a bad value on a transaction. They go in `match.review.test.ts`, so the pre-code tests stay untouched. **Done 11 December 2026: 18 tests, 55 pass. Two behaviours wait for my decision (C35, and a group in another currency).**
- [x] Step 5: three tests that call `/rows` itself, and tests that try to write across the wall. Rule out an empty company name in the table (this changes the live database, so only with my OK). **Done 11 December 2026: 32 of 33 pass. The empty-id rule is written (`migrations/0002_company_id_not_empty.sql`); its test is skipped until I run `npm run db:no-empty-company`.**
- [x] Step 4: save each made-up test input beside `TESTS.md`. Tell `interview-debrief` to stop after its last section: 11 of 12 answers added extra text. **Done 11 December 2026: 22 inputs in `inputs/`, in all three copies. The stop line isn't re-tested yet: each test is a new session.**

## Three privacy choices for me

None of them breaks a rule. All three are public in my fork today.
- **My country and currency are named.** `venture/docs/expert-profile.md` names the country 34 times, and PKR appears in the decision log and in step 3's files.
- **My Cloudflare account's workers.dev name** is visible in `step-05-the-cloud-in-an-afternoon/cloud.png` and written in step 5's notes.
- **My full name** is in my bio (`venture/founder-bio.md`), and my fork is public. *(Added 11 December 2026.)*

## What was done well

- Every file says plainly who did what, even where it is unflattering, and no file claims an expert's approval.
- The wall in step 5 is built so the table never exists without it, and the same tests run as both database roles.
- Step 3's code keeps money exact, checks all input first, and names the exact field in each error.
- The eval refuses to run until every right answer is written, and its numbers agree across the report, the notes and the decision log.
- The decision log sets my bar for "useful" before any interview, and writes "none yet" where there is no evidence.

## What this review could not check

Whether I have read the commits. The Cloudflare dashboard. My Console spending limit. How the fallback behaves in a real refusal. Anything about real customers: nobody has talked to one yet.
