# Review of steps 0 to 21

> **31 December 2026.** I asked my co-founder (Claude Code) to review every step so far and to fix the faults it found. AI reviewers read every step's files, and other AI readers tried to disprove each finding. Then my co-founder checked each finding against the code and the documents itself, and wrote a failing test first where a test could show the fault. Fresh AI readers then looked at the fixes three times, and graded the steps in three rounds. Step 22, which isn't finished, was reviewed with the rest. The last checks ran on 1 January 2027. No human has reviewed any of this, my accountant included.

The review of 11 December is in [review-steps-00-06.md](review-steps-00-06.md). Its list for me is still open, apart from the lines it marks as done or out of date.

## The short answer

- **Is it right?** It is now, as far as tests and AI readers can show. The first readers made 227 findings on the steps. Fresh ones then made 115 on the fixes themselves, in three looks (48, 37 and 30), and 184 while grading, in three rounds (94, 59 and 31). Many are the same fault seen twice, and a few turned out not to be faults. The rest are fixed, are named as a limit in a spec or a note, or are in my list below because only I can decide them.
- **Is it done?** What my co-founder can build for steps 0 to 21 without me is built. In every step, what must be mine is still open: my own words, my decisions, the practice questions, the defences, the talks with real people and the tags.
- **Is it ready for a real builder?** No. No bookkeeping rule is approved, no builder has agreed to share records, and nothing has run on the live models. "Before the first real builder", below, lists what comes first.

**The fixes are online since 1 January 2027, 11:45,** with my yes. "Online, on 1 January 2027", below, says what was looked at there, and what made a week open slowly.

## What mattered most

These are the faults a real builder or our reviewer would have met first. All are fixed, and each fix in the code has a test. Points 7 and 9 are words in documents.

1. **Our reviewer was shown the wrong picture.** Their page left out every question the builder had answered, and could say that none was open. Every decision they sent showed as a failure, although it was recorded. Now the page shows the whole week, with the builder's answers, the papers as they were read and what each filled field rests on.
2. **A week could hang for ever.** When one step failed on all its tries, or the database connection dropped at the wrong moment, the week stayed "being checked" with no end. Now a step is tried for longer, and a week that can't be finished ends with a question for a person.
3. **A failed check could count as done.** When the check's own tools failed, the week still went on, and ended blocked for good. Now the check runs again, three times at most.
4. **Some bank files couldn't come in at all.** When no date in the file showed whether the day or the month comes first, the page told the builder to say which, and gave no way to say it. Now it asks, with two buttons.
5. **A damaged bank file could be read wrongly.** A quotation mark out of place could move an amount, and the totals would still agree. Such a file is now refused.
6. **An answer could reach the wrong question.** Words typed for one question could be sent as the answer to another, and an old page could replace a newer answer.
7. **Builders would have been told too little about their data.** The draft permission request, which nobody has been sent, said that only receipts and chats go to the AI company. The week's bank lines, questions and answers go too. `venture/docs/data-permission.md` now says so, and so do the two asks in `venture/docs/problem.md`.
8. **A rule could have come in without my accountant.** Only pages in the knowledge record's `rules/` folder need their approval, but a table of bank words on any other page would have filled fields too. Such a table now stops the build. None had been written.
9. **The words for real people were out of date.** The messages and the consent script for interviews said that nothing had been built. Nobody had been sent them.

**Some of my co-founder's own fixes were wrong at first.** Its first stricter bank reader also refused correct files that Excel had saved: 6,047 of 12,000 long ones in its own test. It found this itself, corrected both readers, and tried them again on hundreds of thousands of made-up files. Then fresh readers found faults that the fixes still missed, or had brought in: for example, when one part of an answer was taken back in the review desk, the payment still read as checked, a plain upload could still have put this Mac's settings online, and an answer after a week's first 30 questions couldn't be changed in the chat. All were corrected before anything went online. The corrections made after the third look have tests, and were tried in a browser, but no reader has looked at them again.

## Checked by running things

| Check | Result on 31 December 2026 and 1 January 2027 |
| --- | --- |
| The product's tests (`venture/product`) | 1,206 passed, in 65 files, with one expected failure and one test skipped, both since step 16. The types of all ten parts pass |
| The review desk's tests (`venture/prototype/review-desk`) | 714 passed, in 15 files. Then 41,964 taps at random, on the sample week and on 2,800 made-up ones. The first of them found three ways to lose a builder's "yes" to a paper, all there before this review. After the fix, every rule the desk promises to keep still held after each tap |
| The earlier projects' tests | cost model 65, bank line matcher 56, tiny worker 72, checked week 9, all passed. The cloud afternoon's 12 tests and its types pass; its 24 tests of the wall between companies need the live practice database, and weren't run |
| Made-up bank files | The product read all 120,000 correct short files and 96,000 correct long ones right. Of 336,000 damaged or carelessly written ones, it read 2 wrongly: the very last row had one comma too many, which Excel itself may also write. The review desk's reader read all of its 108,000 correct files right, and none of its 168,000 damaged ones wrongly. A file cut off exactly at the end of a row looks whole, unless the bank gives a closing balance |
| The spreadsheet a builder gets, 40 awkward weeks written and read back | 14,062 cells, none different |
| Ledger Desk's pages, the week's screen and the review desk in a real browser | Every page and screen, at desktop and phone size, with a made-up server and a stand-in for Claude on my Mac: no error, and a lost reply sent again counts once. It showed one fault: the review desk's Send screen was too wide for a laptop. Fixed |
| An upload with some of its settings, or all of them, forgotten | Refused, each way tried. Before, one forgotten word would have put a version online that nobody could sign in to |
| Links between the files | 273 links in 90 files, none broken |
| Names, emails, keys and places in public files | None found, apart from the three that are mine to decide since 11 December ([review-steps-00-06.md](review-steps-00-06.md), "Three privacy choices for me"): my full name in my bio, my country in several files, and my Cloudflare account's workers.dev name in step 5's picture |
| The knowledge record (`venture/ksor`), built again | 1 document, 0 rules approved; the format checker finds nothing |
| Security notices about the packages | None for the review desk, the cost model and the matcher. The others have some, all in tools that run only on my Mac, or in a part of `@openai/agents` that isn't in the built Worker |

## Step by step

| Step | What was wrong and is fixed | Still open |
| --- | --- | --- |
| 0 to 2 | Notes behind the facts | The seven "ask" rules below |
| 3. The matcher | Two tests still passed when the check they are named after was removed. One case had no test | Twelve open questions wait in `REVIEW.md` |
| 4. Agent skills | The practice accountant still said that the real one had agreed by word only, and some café wording was left | Upload the new `knowledge.md` to my practice GPT |
| 5. The cloud | The clean-up list told me to sign out of tools the product now uses. A mistyped database address would have been printed, password included, by the tests and by two small database commands | The clean-up itself |
| 6. The eval | The first run of the held-out questions showed their right answers. A missing grade looked like a good one. The report left out 4 wrong answers and 10 costs it had. It didn't say that its judge can't be relied on yet, or that all 7 wrong answers are on the four lines whose right answer is NONE | The golden answers, and a paid run |
| 7 and 8. Vertical and expert | The company's instructions said that an accountant signs every month, which nobody has agreed to. The knowledge record called itself "approved", though no rule is. The rule list said nothing was drafted for 13 questions that had drafts | My three questions of step 7, the fallback rule, the four entry-route answers, and whether my accountant's yes covers the review contract |
| 9 and 10. Problem and market | A guess was written as a fact in the headline number. The "cheapest" package wasn't the cheapest. The two asks for a builder didn't say that an AI model reads the records | The numbers rest on interviews I haven't done. Step 10's main decision isn't in the log |
| 11 and 12. Interviews | See point 9 above. The request for records sounded smaller than it is | Nobody interviewed yet. Decide between whole chats and picked messages before the first one |
| 13. Price | The model prices a week of 20 payments, and my customer makes 30 to 90. The files now say so | What the 20 stand for |
| 14. The prop | An answer that contradicted a paper could change nothing, and the payment was still called checked. "I am not sure" brought the same question back. Two open windows overwrote each other's answers. A paper unlinked by mistake couldn't be linked again. A builder's "yes" to a paper could be lost | Two sentences in the sample file aren't true: the words to use are below. Whether a visitor may load a file of their own. Two choices my co-founder made: "Reopen" takes back the whole answer, and question numbers never move |
| 15. The Idea gate | The newest choice, "no exit yet", was missing, and the page never said in a few lines where the idea stands | The gate is my decision |
| 16 and 17. Foundation and architecture | Lines overtaken by later steps. The spending desk's check on figures missed amounts written "250,000 Rs", "Rupees 250,000" or "2.5 lakh rupees", and a minus sign in front of the "Rs". `CLAUDE.md` is down from 144 to 118 lines, and `spec.md` now has a table of contents | The live run that my foundation choice waits for. One page of the spec in my own words |
| 18. The worker | Points 2 to 5 above. One receipt sent twice wasn't noticed when the supplier's name wasn't in Latin letters | The fifty paid jobs |
| 19. The process | Points 2 and 3. The hourly check kept visiting weeks that could never start | How a person ends a week that is under way, and how I press the stop switch |
| 20. The door | Points 1, 4 and 6. Strangers could make three public addresses read a request of any size | A domain for the emails |
| 21. The connector | Links didn't say which company they were for. An app of someone removed from a company worked again if they came back within the hour. A plain upload would have put this Mac's settings online | The tool-choice score, about one cent |
| 22. The first screen (not finished) | A refusal's reason vanished, two equal payments showed as one, after a lost reply Ledger Desk was said not to have been reached, an answer that came after the week's checks wasn't said to be too late, and after the first 30 questions an answer couldn't be changed in the chat | The talk-through, and my own words *(the screenshots were taken on 1 January 2027)* |

## The grades

AI readers graded steps 6 to 17 and 22 out of 10, in three rounds. That is the most the academy allows, so what was fixed after round 3 isn't graded. Each cell is correctness / safety / clarity. The evidence, and what held each step below 9.5, are in that step's `NOTES.md`, for me to accept or change. Step 12 has nothing to grade before the first interview, and steps 1 to 5 and 18 to 21 had their rounds when they were built. No person has graded any of it.

| Step | Round 1 | Round 2 | Round 3 |
| --- | --- | --- | --- |
| 6 | 8.0 / 9.5 / 8.2 | 9.2 / 9.5 / 9.1 | 9.4 / 9.5 / 9.3 |
| 7 | 7.6 / 9.5 / 7.8 | 9.0 / 9.5 / 8.8 | 9.3 / 9.5 / 9.3 |
| 8 | 6.6 / 9.0 / 7.6 | 8.5 / 9.4 / 8.6 | 9.3 / 9.4 / 9.2 |
| 9 | 8.6 / 9.5 / 8.2 | 8.9 / 9.5 / 9.0 | 9.2 / 9.0 / 9.3 |
| 10 | 7.8 / 9.5 / 7.6 | 8.5 / 9.5 / 8.0 | 9.0 / 9.5 / 8.8 |
| 11 | 8.5 / 8.5 / 8.7 | 9.0 / 9.0 / 8.8 | 9.3 / 9.4 / 9.1 |
| 13 | 8.4 / 9.6 / 8.2 | 9.0 / 9.6 / 8.8 | 9.2 / 9.6 / 9.2 |
| 14 | 7.8 / 9.5 / 8.6 | 8.0 / 9.5 / 8.7 | 8.0 / 9.5 / 8.6 |
| 15 | 8.7 / 9.6 / 8.4 | 9.1 / 9.6 / 9.3 | 9.3 / 9.6 / 9.4 |
| 16 | 8.3 / 9.4 / 8.3 | 8.9 / 9.5 / 9.2 | 9.3 / 9.5 / 9.4 |
| 17 | 7.2 / 8.6 / 7.7 | 8.6 / 9.1 / 8.9 | 9.2 / 9.4 / 9.4 |
| 22 | 7.2 / 8.6 / 7.4 | 8.3 / 9.1 / 8.4 | 8.8 / 9.3 / 8.9 |

## Before the first real builder

- [ ] My accountant approves the first rules. Until then every field is a question. After that, only the bank's own words can fill a field, so most lines will still come back as questions.
- [ ] I decide which step builds the matching of receipts and messages to payments, and what a builder's answer fills in. Neither is built, so an answer fills in nothing, even with approved rules (`venture/product/spec.md`, "Mine to decide").
- [ ] Our reviewer is named, and agrees in writing to look at each week before it goes back. My accountant's yes covers the rules only (`venture/docs/founders.md`).
- [ ] A builder agrees in writing, on a permission request that names the AI accounts and their terms (`venture/docs/data-permission.md`). The rest of that file's "Before the first real record" comes first too: the day the records are deleted, a written way to delete a week, where the data is kept, and my adviser's view.
- [ ] The builder's company is on release `week-worker.v2`. Every company starts on the first release, whose weeks go back with no spreadsheet.
- [ ] One paid run on the live models: the fifty made-up jobs.
- [ ] A version online that uses the live models, and a way to make a real company with its sign-ins: today only made-up companies exist. Step 24's security review comes before any real user.
- [ ] I decide how I press the stop switch. The code has one, but no page or command reaches it yet.
- [ ] A domain of my own, so that builders get their sign-in codes, and a daily limit on emails.
- [ ] The database change that `venture/product/spec.md` calls migration 0007 (0006 until step 23 took that number), before the first rule is admitted.
- [ ] A limit on receipts for one week, and on how much of the day's budget one builder can use.

## Online, on 1 January 2027

I said yes to two uploads of the test version that day.

1. **At 11:45, this review's fixes.** The made-up week 2026-W52 was waiting there for answers. My own rule (`venture/product/spec.md`, section 11.1) uploads a change to what a step saves only when no week is under way, so this was an exception. The week went on waiting, with its 9 questions.
2. **At 13:13, a faster Ledger Desk.** Opening that week had taken 12 to 15 seconds. Each question to the database is up to nine trips there and back, and the week's object had been made far from the database, so each took about 2 seconds. Now the product runs in the database's region, asks for each new week to be kept near it, and asks its questions side by side (`spec.md`, section 6).

| From my Mac | Before 13:13 | After |
| --- | --- | --- |
| Checking who is signed in | 1.3 to 1.4 s | 0.3 to 0.5 s |
| Opening 2026-W52, whose object stays where it was made | 12 to 15 s | 10 to 11 s |
| Opening a week nobody had opened, with nothing in it | not tried | 1.3 s the first time, then 0.5 to 0.6 s |

Cloudflare's free plan keeps to the region, and the limits on sign-in codes still see each visitor's own address. A new week with questions in it hadn't been timed then. *(2 January 2027: one with 15 questions, 2026-W49, opened on the screen in Claude in about 3 seconds.)*

## My list: only I can do these

- [x] **Step 22's pictures.** My co-founder took them on 1 January 2027 in my own Claude and ChatGPT, with my yes (`step-22-your-first-mcp-app/NOTES.md`, "Instruction 5").
- [ ] **Seven "ask" rules for `.claude/settings.json`.** Some commands that send emails, run paid models or change the database now run without asking me. My co-founder may not change its own permissions, so I add the rules myself:

  ```text
  Bash(*week:run*)
  Bash(*dev:email*)
  Bash(*dev:pages*)
  Bash(*node *scripts/db.ts*)
  Bash(*node *jobs/run.ts*)
  Bash(*node *jobs/week-run.ts*)
  Bash(*node *tool-selection.ts*)
  ```

  Before I commit that file, I put back one line that was taken out at my request: `"disableBypassPermissionsMode": "disable",` goes on a line of its own just above `"disableAutoMode": "disable"`, comma included. Until it is back, `.claude/settings.json` stays out of every commit.

- [ ] Confirm or change my co-founder's defaults of 31 December, and decide the thirteen open points beside them: both lists are in `venture/product/spec.md`, "Mine to decide".
- [ ] Decide whether our reviewer may open a paper's photo from their page. Today it shows only what was read.
- [ ] Decide whether the AI model should be shown less of a builder's week. Today it sees every bank line.
- [ ] Decide whether Ledger Desk's development server should also ask me first, by either of its two commands: `npm run dev` and `npx cf dev`.
- [ ] Turn on two-step sign-in for the Cloudflare account that holds the online test version, or write in step 5's notes that it is on.
- [ ] Confirm or change the new words of the two asks in `venture/docs/problem.md`, before I ask any builder.
- [ ] Bring my fork up to date with the academy, 28 changes behind, once my own work is saved. Only `.gitignore` changed on both sides, and mine is ready for it.
- [ ] Update my bio (`venture/founder-bio.md`): it still says that nothing is built, that I have no accountant yet, and that café owners are the people I would interview. Step 7's `NOTES.md`, "More to change", lists the facts to use.
- [ ] Step 5's picture (`cloud.png`) still shows my Cloudflare account's workers.dev name. With the test version's name, which is in `venture/product/cloudflare.config.ts`, that gives its web address if both are on one account. The name is out of step 5's notes now. The picture, and the older copies in Git, are mine to decide. Sign-in protects the test version either way.

**Tests of mine that prove less than their names say.** Nothing is broken today: my co-founder has put a stronger check beside each, in `venture/product/cofounder-tests/`. Whether to change mine is my decision.

- [ ] `test/mcp/connector.spec.ts`: test 10 passes for any words at all, and test 3 leaves out three tools.
- [ ] `test/tenant/pages.spec.ts` checks two of the four pages.
- [ ] `test/tenant/roles.spec.ts`: test 7d says "every tool" and tries five things people do.
- [ ] `test/tenant/invitations.spec.ts`: one test never turns the stop switch on, and one never runs the hourly schedule.
- [ ] `test/screens/week-screen.spec.ts`: one test looks for a draft through a screen that never shows one, and the size test counts one of the two copies sent.
- [ ] `test/screens/week-screen.spec.tsx`: one test wants the words "No questions are open." right after the last answer is sent. "No question waits for an answer." would be true every time.
- [ ] `test/web-events.spec.ts` would change if a feed's events are ever known by their feed too.

**Words of mine that are out of date.** They are in files only I change. The words to use are my co-founder's proposals.

- [ ] `venture/product/src/recorded.ts`, line 4, says that only `vitest.config.mts` sets `MODEL_MODE=recorded`. Proposed: "MODEL_MODE=recorded, which vitest.config.mts sets, and since steps 19 to 21 so do the week run, npm run dev:pages and dev:email, and the online test version (cloudflare.config.ts)."
- [ ] `venture/product/test/core.spec.ts`, line 183, says that "Rs" after a number isn't read. It is now. Proposed: "In "House 2 Rs 187,500.00" the marker belongs to the second number, so the 2 of House 2 isn't taken for an amount."
- [ ] Five of step 16's test files (`worker`, `conversation`, `core`, `eval-door` and `eval-golden`) cite "spec.md" for what is now `docs/spending-desk-spec.md`.
- [ ] Step 14's sample file says "Looked at by a person: 15 of 20", though a script marked those lines, and that only rules marked draft are unchecked, though nobody has checked any. I choose the words before the first session. Proposed, in the title row of both tabs: "Made-up sample: a script, not a person, marked these lines as looked at, and no accountant has checked any rule in this file."
- [ ] The product's spreadsheet says "admitted rule" to a builder. "Approved rule" would be plainer. My test (`venture/product/test/sheet.spec.ts`, line 153) and my spec (section 12.3) hold the word, so they change first.
- [ ] `venture/toolkit/cost-model/SPEC.md`, line 7, says "I commit this spec before any code exists". Proposed after it: "*(19 December 2026: the code already existed on my computer by then. I committed this spec first, then the code and its tests.)*"

## Old checks that changed

My own tests, made-up records, test models, golden answers and database changes are as they were. In three of my co-founder's older test files, a check that was there before now expects something else:

- `venture/prototype/review-desk/test/spec-invariants.test.ts`: question numbers no longer follow the bank's order when a new question comes later, because a number never moves now.
- `venture/toolkit/tiny-worker/test/eval.test.ts`: the report now lists the failures and costs of the held-out lines that were already read, and still hides the others.
- `venture/product/cofounder-tests/connector.spec.ts`: the new words for a week whose questions are all answered, for one not approved in time, for a category question and for an unknown week.

Two guides to the golden answers changed too, `venture/product/eval/golden/README.md` and `venture/toolkit/tiny-worker/golden/README.md`: a few lines about the checker, and no answer.

## What nobody has checked

- The product has never called a live model: only the tiny worker of steps 2 and 6 has. So its real cost, its readings of real photos and its tool choices aren't measured.
- The fixes ran in tests and in a browser on my Mac. Online, pages and two weeks were opened, and three made-up answers were sent, two from Claude and one from ChatGPT. By 22:25 on 1 January 2027 no file or receipt had been sent there since the fixes, and no week had been checked.
- `npm run week:run` and `npm run db:check` weren't run again: each needs my yes.
- No phone, only a phone-sized window.
