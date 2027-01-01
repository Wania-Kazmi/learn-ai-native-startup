# Step 19: Workers Delegate, Workflows Execute

**Done when** *(my co-founder's draft, mine to confirm in my own words)*: Checking one week runs as a Cloudflare Workflow whose ID is built from the company and the week, so a second start finds the first, and a restart between starting it and writing that down never starts it twice. A schedule starts each builder's week; a signed web event is accepted once, and a forged one is refused; a review that never comes ends the week in a clear state. Each week has an append-only case file from which a new worker, with no chat history, picks the week up, and the coordinator's stop switch stops new work while a running step finishes. Tests prove all of this, and that one company's event can't start or change another company's week; `npm test` and `npm run typecheck` pass; and one real run on Neon's dev branch is saved as `workflow.png`.

## What this step asks (instruction 1)

- **Of me:**
  - where each piece of work runs, chosen before my co-founder argues the other side (instruction 2), and committed before any code;
  - reading the failing hand-off tests, then committing them before the build (instruction 3);
  - my yes for each change to Neon's dev branch, and for the real run, where I approve as our reviewer (instruction 5);
  - the talk-through (instruction 6), the practice questions, my "Done when", what I would do differently, and my reflection.
- **Of my co-founder:**
  - challenging my choices one question at a time, then writing them into `venture/product/CLAUDE.md`;
  - the failing tests first: a restart between "started" and "written down", the same web event twice, a bad signature, the stop switch, and a review that never comes;
  - then the Workflow, the signed web-event endpoint, the schedule, the outbox and the consumer that accepts each event once, the case file and the coordinator, running the tests after each part;
  - one real run on the dev branch, and its step history as `workflow.png`.
- **Commands that need my yes, each time:**
  - `npm run db:migrate` for the new tables on Neon's dev branch (I run it myself);
  - `npm run dev` (`cf dev`) on the dev branch for the real run, because it reaches Cloudflare;
  - a deploy, a Cloudflare Queue or the R2 bucket, only if the real run needs them on Cloudflare (all on the free plan);
  - a live model call, only if I want one in the real run: recorded answers are free.
- **No new package:** Workflows, Queues and Cron Triggers come with the Workers runtime, and their test helpers with the test plugin already installed.

## Where each job runs (instruction 2)

**My choices** (in a question dialog on 24 December; their rows are in `venture/docs/decision-log.md`):

- **Our reviewer's approval of a week, and sending the week back after it:** in the week's Workflow.
- **The builder's answers:** the Workflow waits for them, up to 2 days.
- **A web event** (a made-up bank's signed feed that delivers a week's export): a Queue, then a consumer.
- **The schedule:** every hour, it starts any week whose export is in and that hasn't started.
- **Already fixed:** the week's process is a Workflow, and the coordinator is its own Durable Object (the step requires both); the model's reading and checking stay in the week's Durable Object (my choice of 22 December).

**My co-founder's view, piece by piece:**

- **Our reviewer, in the Workflow.** It would keep this one where it is. The book decides by who owns the thing being approved (34.6), and a checked week is what the week's process produces. The move also takes the one consequential action, sending a week back, out of the model's reach: in step 18 the model called `send_back_week` and the door refused it without an approval, but on the process's release (`week-worker.v2`) the model never has the tool. Step 18's release (`week-worker.v1`) still offers it, and every company starts on v1 until I decide (item 3 under "Waiting for me"). What it costs:
  - the step 18 tests where the model asks and sends move to the Workflow;
  - the worker's own level of approval (`request_approval`) has nothing left to approve in the slice, so only one of the step's two levels is in use.
- **The builder's answers, up to 2 days, in the Workflow.** It would keep the Workflow. Two things to know:
  - while no rule is admitted, an answer can't fill a field (an answer is applied as an admitted rule says), so today the wait gathers answers for our reviewer to read but fills nothing;
  - an answer or a paper that comes after the 2 days, while our reviewer is looking, could change the week, so the approval would no longer match and the week couldn't go back on it (the door's `APPROVAL_MISMATCH`). The build needed a rule for this; I was away when it got there, so my co-founder chose one: an answer changes nothing (answers aren't applied yet), and a paper ends the week `changed` (under "Waiting for me", item 1).
- **Web events, a Queue then a consumer.** It would keep this. The endpoint only checks the signature, queues the event and answers (34.3). The free plan's 10,000 Queue operations a day, about three for each event, are far more than one builder needs. A Queue delivers at least once, so the consumer drops an event ID it has already seen. The feed acts as itself, never as the builder: it gets its own member in the company, allowed only to import a week's export, and its own signing key. The company comes from the key that verified the signature, never from the event's body.
- **The schedule, every hour, once the export is in.** This is the same mechanism as the step's example with a different start: the step's example starts each company at a set time and then waits for the data. What follows from my choice:
  - A week starts when its export is imported, by the feed's consumer or by the builder's own upload. The hourly run starts any week that should have started but didn't, so a failed start is caught within the hour.
  - The first check can run before the builder's receipts are in, and the 2-day clock starts then. Each receipt sent later is read and checked again. That re-check costs less than a whole week's run, which my co-founder's unmeasured step 18 estimate put at US$0.01 to US$0.03.
  - The hourly run must never restart a week that has ended, for example one whose review expired: a second run is a person's choice.
  - This is the choice my co-founder questions most.

**After the challenge** (in a question dialog, 24 December):

- **I changed when a week starts.** It starts when the builder presses "I've sent everything" on their signed link or, if they never press it, at a set time. Either way, it starts only once the week's export is in.
- **Step 19 also builds the rest my spec gives it:** our reviewer's corrections, the spreadsheet file, and checks K4, K7 and K9 to K12.
- **My final choices** are in `venture/product/CLAUDE.md`, under "Where each job runs", as an architecture decision.

**My co-founder's defaults in that decision, mine to confirm:**

- **The fallback time:** the day after the week ends, at 06:00 in the builder's own time. That time is kept as an offset from UTC, not as a named time zone, because a named zone names a city, and my files never name one.
- **The Workflow's ID:** built from the company and the week, without colons.
- **The hourly check:** it reports a mismatch between the records and the Workflows, and fixes nothing.
- **When the week ends:** it ends on a rejection or when no review comes. A second run is a person's choice.

**Left on 24 December for when the build got there.** I was away by then, so my co-founder took its recommended option for each, as I'd asked; they wait for me under "Waiting for me", item 1, except the last, which is still open (item 2):

- whether a builder's answer is *reported* or *confirmed* in the case file;
- the coordinator's budget (what it counts and how much), and who may flip the stop switch;
- the spreadsheet file: a new package or a small writer of our own;
- what an answer or a paper does when it comes while our reviewer is looking;
- whether a question can be opened again after our reviewer's correction (step 18's open choice).

## One week's process, run for real (instruction 5)

On 25 December my co-founder ran these on my instruction ("you are allow to run any command"), an exception to `venture/product/CLAUDE.md`, which says I run the database scripts myself:

1. `npm run db:migrate`: migration 0002 applied to Neon's dev branch (0001 was already there).
2. `npm run db:seed-demo`: the made-up company `demo-process`, with its settings and four made-up members.
3. `npm run week:run`: a local dev server, on the recorded models (no model cost), imported the made-up week 2026-W51; the made-up builder said "I've sent everything"; the process `company_demo-process_check_2026-W51_r1` started. The builder's 21 questions got made-up answers, and the last one woke the process, which checked the week again and asked our reviewer. The answers are kept but not applied (no admitted rule says how), so the second check still had 21 open questions, and our reviewer was asked with them open, as the spec says.
4. `npm run week:run -- --approve`, after I said in chat "approve it when it's waiting": our made-up reviewer's approval, through the review page with the signed link's token, as a click would. The process checked the approval, wrote the spreadsheet, sent the week back through the door, told the conversation and ended `sent-back`.
5. `npm run week:run -- --history`: the step history, read from the running dev server with `wrangler workflows instances describe --local` (the `cf` command reads only its own local copy of the account, which doesn't see the dev server's Workflows), saved as [workflow.png](workflow.png): 14 steps, each done in one try, from 00:15:14 to 00:17:52 UTC. The run came before the end-of-step review's fixes, and it wasn't repeated: what "check the approval" saves has changed since (it now names the fingerprint approved and the documents relied on), and migration 0003 came after it. Running it again on the final code is free on the recorded models but writes to Neon's dev branch, so it waits for my yes.

The records are on Neon's dev branch. The Workflow, its waits, the Queue and the papers bucket were the dev server's own local ones (`venture/product/.wrangler/week-run-state`, git-ignored). Nothing was deployed and no Cloudflare resource was made. Everything in the run is made up. Migration 0002 is applied there now, so a change to it has to be a new migration.

## While I was away (24 and 25 December)

I asked my co-founder to go on through the night with its recommended options. What it did, all uncommitted, for me to read:

- **Instruction 3, the failing tests first.** Eleven tests, in two new files, failed only because the code and the tables didn't exist yet. They weren't committed before the build, as the step asks, because I was asleep: their failing run is recorded in the session log (`venture/product/docs/sessions/log.md`, 24 December).
- **Instruction 4, the week's process.** The `WeekCheck` Workflow with the six steps in `venture/product/CLAUDE.md`, built as 15 named steps (`spec.md`, section 11.1), plus the waits for the next day's budget (a week that goes back runs 14 of them, as `workflow.png` shows); the coordinator (the budget, the locks, the stop switch and the weeks it tracks); the bank feed's signed endpoint, its Queue and its consumer; the outbox; the hourly check; the case file (`matters` and `case_records`); and `show_case_file`, so a new conversation picks a week up from its case file. The tables are in `migrations/0002_week_process.sql`.
- **The rest my spec gives step 19** (spec section 12, my co-founder's draft): the builder's answers (`record_answer`), our reviewer's reviews (`record_review`), the two-tab spreadsheet (written by Ledger Desk's own small ZIP and XML writer, with no new package), and the checks K4, K7 and K9 to K12.
- **What it ran, before the real run:** the tests and the type check, `npm run prompts`, and local checks of a made-up spreadsheet file (`unzip`, `xmllint`, Python's `zipfile` and Quick Look). No database script, no deploy, no paid model call: nothing reached Neon or Cloudflare until the real run (instruction 5, above).
- **A code review before the real run (25 December).** My co-founder had separate agents review the week's process, then checked each finding against the code itself. Eleven held up, and each is fixed; ten new tests in `venture/product/test/process-edges.spec.ts` cover ten of them (two of the bullets below hold two findings each), and the eleventh, the coordinator's tracking, got its test in the end-of-step review's third round:
  - **each week's case file has its own record IDs.** Paper IDs start again at P01 every week, so a second week's records were dropped as repeats of the first week's;
  - **no figures or file names in the case file:** how a process ended used to keep the words told to the conversation, which can hold the export's totals; a paper's record kept its file name;
  - **an export found through the door** is recorded as found, by Ledger Desk, not as imported by the worker under a made-up operation ID;
  - **our reviewer's decision is timed at the click,** not when the process read it;
  - **a week that changed after the approval gets no spreadsheet:** the week is compared with the approval again just before the file is written, and the door's own refusal of a changed week ends the process `changed`, not `failed` (an approval that ran out in between ends it `review-expired`);
  - **the stop switch is read in a step of its own** before "ask our reviewer" and before "send the week back", so a week that already went back is never reported as stopped;
  - **the builder's answers wake the process only once it waits for them** (a new column, `answers_awaited_at`), so answers given during the first check can't skip the wait for questions it asks later;
  - **the coordinator tracks a week even when recording its export fails;**
  - **the review page** no longer says an approval was lost when the week's worker can't be told at once: the approval is recorded, and the hourly check passes it on.
- **A second review, of those fixes (25 December).** Three more agents read the fixed code, and a fourth checked each of their strongest findings. All nine findings were small, and my co-founder checked each one in the code; eight are fixed, with six new tests in the same file and one test changed (sixteen tests in all):
  - the `matters` table had a second unique key that could make two first records of a week collide; it is gone (the migration hadn't been applied yet);
  - an export found through the door is no longer recorded when the import's own record landed just before;
  - a review sent again now answers what was recorded the first time;
  - the review page decides its words from the click's own claim, not from a second read that can fail;
  - a review that never comes now names the question it leaves;
  - a spreadsheet step tried again after the week changed removes the file the try before it put;
  - an ask tried again keeps the approval it recorded, instead of ending the process while that approval's link still works;
  - the stop-switch test now really tries the send-back again after the week went back.
  The ninth is about deploying, not code: a process under way replays its steps by name with whatever code is deployed, so a change to the step list waits until no process is under way (item 4 below).
- **Changes to my co-founder's own drafts that came with the fixes:** `test/answers.spec.ts` (its wake test answers once the process waits); `jobs/spec/process-run.spec.ts` and `jobs/week-run.ts` (the same); `cofounder-tests/door.spec.ts` (the new column in the list of columns the app may change); `src/testing/holds.ts` from step 18 (a held call now waits by looking at its hold every 10 milliseconds, because a promise resolved from a test can't wake a Workflow's code: the runtime refuses that). The spec's sections 11 and 12, my co-founder's draft, now say what the fixes do. None of my own tests in `test/` from step 18 changed.

## End-of-step review (instruction 7)

My co-founder ran the end-of-step prompt, the Dr. Gilsdorf rounds, on 25 December, while I was away: the tests, then the submission checklist item by item, then a grade out of 10 for each area, with its evidence. Seven agents read the code, the tests and these notes (they could read, nothing more), and my co-founder checked each finding in the code before fixing it. The grades are my co-founder's; my own read of them waits for me.

**Round 1: correctness 8.5; safety, tenant isolation and privacy 9; clarity 6.5.**

- **Correctness, 8.5.** Everything the step asks runs and has tests, but the worker filled a week's fields through the door with no decision in the case file first, and the README's case file paragraph asks for one "written before the worker acts". The send-back's decision listed every admitted document, not the ones the week's fields rest on, and didn't name the fingerprint approved. And nothing tested an approval claimed after the stop switch was turned on, the day's budget running out, a company still on `week-worker.v1`, two of the hourly check's reports (an ended record whose Workflow still runs, and a started one whose Workflow was terminated), or its letting a week go once both ended.
- **Safety, tenant isolation and privacy, 9.** The walls held in every test, but an outbox row that named another company's process would have woken it: the relay didn't check, and no test tried it. The feed's endpoint trusted a body's stated length, so a body sent without one was read whole before the 64 KB limit was applied. And `.claude/settings.json` has bypass mode on for the night, so it must stay out of the commit.
- **Clarity, 6.5.** The spec and these notes said things the code no longer did: the five checks' order, "routed" for `done`, what sending each outbox row does, and which tests came before the code. The decision log's step 19 rows sat below its table, and the counts of the code reviews' findings and tests didn't add up.

**Fixed in round 1:**

- **The worker's decision to fill fields** is recorded in the case file before the door writes them (`decision_record_fields`). It names the fields by line and field only, the import's fingerprint, the door call's key, and the documents and versions the fields rest on. Its new kind needed migration 0003, which my co-founder applied to Neon's dev branch on my overnight instruction, an exception to `venture/product/CLAUDE.md`. Migration 0002 is unchanged.
- **The send-back's decision** names the fingerprint our reviewer approved, and only the documents the week's fields rest on.
- **The outbox's relay** refuses an `answers-done` or `week-review` row that doesn't name its week's own process. The row stays unsent, and the hourly check reports it. My co-founder checked that the new test fails without the fix: it did.
- **The feed's endpoint** reads a body only up to 64 KB, whatever its stated length.
- **The stop switch's flips** are numbered, so two in the same millisecond stay in the order made.
- **A standing** (what `show_case_file` gives the model) lists the questions the builder answered, by ID, from every record of the file, not only the latest 40 it shows.
- **Tests:** ten new ones: eight in `venture/product/test/process-edges.spec.ts` (24 in all), one in `test/coordinator.spec.ts`, and one in `test/case-file.spec.ts`, which now checks both decisions (738 tests before round 1, 748 after). All three files are my co-founder's drafts.
- **Words:** the spec's sections 11 and 12, `venture/product/CLAUDE.md` and these notes now say what the code does. The decision log's rows are back inside its table, with four new rows for these choices.
- **Run after round 1:** `npx vitest run`: 35 files, 748 tests: 746 pass, 1 expected fail, 1 skipped. `npm run typecheck`: no errors.

**Round 2: correctness 9; safety, tenant isolation and privacy 9; clarity 8.** Nine agents read the code after round 1's fixes, and my co-founder checked each of their 35 findings in the code; all held up, five of middling weight and thirty small.

- **Correctness, 9.** Round 1's fixes hold, and every test passes. But on `week-worker.v1`, the release every company starts on, a week went back with no decision in its case file at all; and no test could fail if a decision listed every admitted document, because the tests' rules admit only one. A refused outbox row also held back every later row of its week, our reviewer's real click included, and no test crashed the worker between its decision to fill fields and the door's write.
- **Safety, tenant isolation and privacy, 9.** The walls held in every test. But the relay trusted the process ID stored in the week's record without checking it was the one this company's week makes; the feed read a body with no time limit; these notes called `FEED_SECRET` "the feed's key", though a bank must never get it; and two places keep a builder's figures without the spec saying so: the Workflow's saved results (the words an ending tells the conversation) and the events' dead-letter queue (a failed event's whole export).
- **Clarity, 8.** The spec's "Mine to decide" still said 24 December only and mixed open questions with choices made; these notes had no place for what I would do differently; and a dozen lines here, in the spec and in the decision log said more, or less, than the code (which release lacks the approval tools, what an answer does while our reviewer looks, what the case file keeps of people's own words, the step's operation IDs).

**Fixed in round 2:**

- **The send-back's decision on `week-worker.v1`:** `send_back_week` records it in the case file before the door is asked, naming the approval it found standing (or none), the fingerprint and the documents the fields rest on, with our reviewer's `review_decided` first when an approval stands, and `sent_back` after the door committed. On v1, the approval request and a rejection stay only in `approvals`, as in step 18. My step 18 tests pass unchanged.
- **The documents a decision relies on** are tested against a second admitted document that no line uses, added for the test's length only; a week whose fields rest on no document gets no fields decision, and its send-back relies on none.
- **A crash while the door writes the fields** is tested: the rerun records the worker's decision once, and the door writes once.
- **The relay** refuses a bad row for itself only: the week's later rows still go, and the hourly check reports the refusal each hour. It also refuses a row when the week's stored process ID isn't the one its company, week and run make.
- **The feed** reads a body for 10 seconds at most, then answers `408`.
- **The over-budget words** say whether the first check or the second didn't run.
- **Words:** the spec (sections 11.1, 11.5, 11.6, 11.8, 11.9, 11.10, 11.11 and "Mine to decide"), `venture/product/CLAUDE.md`, these notes and the decision log say what the code does. Comments in the code that described step 18's release alone, or sat above the wrong function, and a test name that still said "routed", are corrected.
- **Tests:** twelve new ones: six in `test/case-file.spec.ts` (16 in all) and six in `test/process-edges.spec.ts` (30 in all), all my co-founder's drafts. My co-founder checked that each new test of a fix fails without that fix: each did.
- **Run after round 2:** `npx vitest run`: 35 files, 760 tests: 758 pass, 1 expected fail, 1 skipped. `npm run typecheck`: no errors.

**Round 3, the last: correctness 9.5/10; safety, tenant isolation and privacy 9.5/10; clarity 8.5/10.** Four agents read the code after round 2's fixes: three graded an area each, and one went through the submission checklist. None of their 18 findings was of middling or high weight, and my co-founder checked each one in the code. Paths below start at `venture/product/`.

- **Correctness, 9.5.** Round 2's fixes hold, and add no bug: on `week-worker.v1`, `send_back_week` records its decision before the door (`decide`, `src/tools/send-back-week.ts:45`; tests at `test/case-file.spec.ts:469` and `:541`); the relay refuses a bad row for itself only (`src/week-worker.ts:685` and `:705`; `test/process-edges.spec.ts:631` and `:656`); the feed stops reading after 10 seconds (`readAtMost`, `src/process/feed.ts:90`; `test/process-edges.spec.ts:843` and `:854`); and the budget's three waits end the process over-budget (`src/process/week-check.ts:47` and `:561`; `test/process-edges.spec.ts:471` and `:525`). Its caveats were small: three tests couldn't fail if their rule broke (the v1 decision's documents, its click time, and the first over-budget test's words); an answer after the two-day wait still says it wakes the process; and a send-back tried again after a crash, when the week can't be read, never records `sent_back`.
- **Safety, tenant isolation and privacy, 9.5.** The walls held in every test (`test/process-edges.spec.ts:604` and `:656`, `test/web-events.spec.ts:181`, `test/case-file.spec.ts:598`, `test/week-check.spec.ts:190` and `:223`), and round 2's three conditions for 9.5 are met. Two small gaps: a `process-recorded` row for another run of the same week would have made a second process for it (only a bug, or a row written by hand, could make one); and a refused export's reason, kept in `events_seen`, can quote the export's cells and balances, which no line of the spec named.
- **Clarity, 8.5.** Nine small mismatches between the words and the code: "14 named steps" where the code has 15; an acceptance said to keep the value it accepted, though it keeps only a fingerprint; the relay's rule for `process-recorded` rows; a saved result said to hold figures it doesn't; when an answer writes its event; a fix said to have a test it didn't have; a matter said to close, though nothing closes it; the rule for company IDs; and open lists in the spec and in these notes that didn't match.

**Fixed in round 3:**

- **The relay** checks a `process-recorded` row against the week's own record, as it checks the other rows: a row that names another run of the week, or a process the record doesn't name, is refused for itself only, and no second process starts (`src/week-worker.ts:685`; new test at `test/process-edges.spec.ts:684`).
- **Three tests that couldn't fail now can:** the v1 send-back test runs with a second admitted document that no line uses, and checks our reviewer's decision is timed at the click (`test/case-file.spec.ts:469`); the first over-budget test checks that its words name the first check, and that no fourth wait comes (`test/process-edges.spec.ts:471`).
- **The first code review's eleventh fix has its test:** a week whose export couldn't be recorded is still tracked, and the hourly check starts it at its fallback time from the door's records (`test/process-edges.spec.ts:754`), with a new test hold where the export is recorded (`process:export-in`).
- **Words:** the spec now says that the Workflow has 15 named steps; that an acceptance keeps a fingerprint, never a value; which endings' words are saved, and which are fixed text with no figures; when an answer writes its event, and that one after the two-day wait writes it too, waking nothing; that a matter has no closed state yet; the exact rule for company IDs; that a refused export's reason in `events_seen` can hold its figures, so step 30's deletion must reach it; and that a send-back tried again after a crash may leave `sent_back` unwritten. Its "Mine to decide" lists match these notes. `venture/product/CLAUDE.md` and these notes say 15 named steps, and two code comments say when an answer wakes the process. Two decision-log rows are new.
- **Tests:** two new ones, and three made stricter, all in my co-founder's drafts (`test/process-edges.spec.ts`, 32 in all; `test/case-file.spec.ts`, still 16). My co-founder broke each rule on purpose and checked that its test failed: each did.
- **Run after round 3:** `npx vitest run`: 35 files, 762 tests: 760 pass, 1 expected fail, 1 skipped. `npm run typecheck`: no errors.

**A gap still below 9.5, mine to accept or not:** clarity was 8.5 when round 3 graded it. The nine mismatches it named are fixed, but the method stops at three rounds, so no fourth review graded the words again.

**Still open after the last round** (each in "Waiting for me" and the spec's "Mine to decide"): the words an ending tells the conversation are still saved in the Workflow's results; the dead-letter queue's readers, and how long it keeps an event; a refused export's reason in `events_seen`, which can quote its cells and balances; an answer after the two-day wait, which still writes its event and says it wakes the process; a send-back tried again after a crash, when the week can't be read, which leaves `sent_back` unwritten; how a feed's key is worked out and handed over; a second run; and ending a process before a deploy. The test that the budget waits no more than three times, open after round 2, is written.

**What my co-founder couldn't verify:** anything on Cloudflare itself (nothing was deployed: Workflows, Queues and Cron ran in the local runtime, where a waiting Workflow reports `running`, not `waiting`); a real bank's feed; the real models (every run used recorded answers); and my accountant's view of any rule. The real run of instruction 5 came before all three rounds of fixes, and wasn't repeated: repeating it is mine to say yes to.

**What the three rounds kept finding** (my co-founder's facts, for my own "What I'd do differently"): a decision recorded before its action was missed twice (the worker's decision to fill fields in round 1, and v1's send-back in round 2); the spec and these notes drifted from the code in every round; and the reviews caught real problems the tests had missed, such as an outbox row that named another company's process (round 1) and a refused row that held back our reviewer's click (round 2).

## Since then: the review of steps 0 to 21 (31 December 2026)

My co-founder reviewed this step's code again with the rest (`venture/docs/review-steps-00-21.md`). What changed, or is out of date above:

- **A failing step is tried for longer,** up to about an hour and a half, and up to about eleven hours for the steps that end a week. One that fails on every try now ends the week, with a question for a person. Before, the week stayed "being checked" for good.
- **A check whose tools couldn't do their work runs again,** three runs at most, and is never recorded as done.
- **The hourly schedule has a test of its own** (`venture/product/cofounder-tests/schedule.spec.ts`), and stops visiting a week that is over.
- **Online:** the queues, the papers bucket and the first version went up on 30 December 2026, each with my yes. How a person ends a week's process that is under way is still open.
- **Another real run** (`npm run week:run`) needs another made-up week: 2026-W51 already went back, and a week never runs twice. How the runner stops when it is interrupted has changed since, and no real run has checked that.
- **The "ask" rule of item 3 below** is one of seven, listed in the review.

## Waiting for me

**1. Choices to confirm.** Each is a row in `venture/docs/decision-log.md` marked "taken while I was away", with its Why and "What would change it" left for me. All of step 19's rows of 24 and 25 December wait for me; the main ones:

- the coordinator's budget (US$1.00 a day, US$0.15 held for each model step, at most three next-day waits), and that only I may flip the stop switch;
- what the case file holds: the door's records (totals, bank lines, field values) are named by ID or fingerprint, never copied in; people's own words (a message, an answer, a correction's value, a paper's quote, a rejection's reason) are kept as they gave them, as reported or confirmed, and never followed;
- an unknown import from the feed is left for a person; the Queue's retries; the column rights on the case file; the paper reader's name;
- companies stay on `week-worker.v1` until I move them, so until then none of their weeks starts a process (a test proves it);
- answers kept in the case file only; reviews field by field, kept as references; both listed apart from the model's tools;
- the spreadsheet: written before the week goes back, one file for each run, questions about the week itself left off, its checks only after section 4's pass, "Looked at" and the corrections list, our own writer;
- what comes while our reviewer is looking: an answer changes nothing, and a paper ends the week `changed`;
- what the code reviews, the real run and the end-of-step review chose (the rows dated 2026-12-25): among them, the made-up company and week of the real run, the worker's decision to fill fields recorded in the case file before the door writes them, and an outbox row refused when it doesn't name its week's own process; and, from round 2, the send-back's decision recorded on `week-worker.v1` too, a refused outbox row refused for itself only, and the feed's 10-second limit; and, from round 3, a `process-recorded` row checked against the week's own record, and three small edges left as built and written in the spec (the last two rows of 2026-12-25).

Every line marked *(mine to confirm)* in `spec.md`, sections 11 and 12, waits for me too.

**2. Still open, decided by no one:**

- whether a question can be opened again after our reviewer's correction (step 18's open choice): nothing applies a correction yet, so nothing reopens;
- how an answer or a correction is applied, once an admitted rule says how;
- the spreadsheet's balance line: the door's view of a week has no opening and closing balances yet;
- a second run of a week: nothing can start one yet, because a start is claimed only from run 0. A week that ended without going back (`changed`, `rejected`, `review-expired`, `blocked`, `stopped`, `over-budget` or `failed`) stays there until I decide how a person starts it again (spec.md, "Mine to decide");
- whether the words an ending tells the conversation stay out of the Workflow's saved results: today they're saved there, with whatever figures or reason they name, for as long as Cloudflare keeps the instance (spec.md, section 11.1);
- who may read the events' dead-letter queue, which keeps a failed event's whole export, and for how long (spec.md, section 11.5);
- whether a refused export's reason, kept in `events_seen`, keeps the export's cells and balances, or only a short reason (spec.md, section 11.5);
- whether an answer after the two-day wait stops writing its event and saying it wakes the process, before step 20's page shows that reply to a builder (spec.md, section 12.1);
- a send-back tried again after a crash, when the week can't be read: the week has gone back, but its case file doesn't say so (spec.md, section 11.9).

**3. Changes to my own files, proposed and not made:**

- `test/tools.spec.ts`: keep `PROCESS_TOOLS` (`show_case_file`) and `PERSON_TOOLS` (`record_answer`, `record_review`) apart from `TOOLS`, or fold them in with a row each in its table.
- If I make `week-worker.v2` the default, step 18's tests that script the model calling `request_approval` and `send_back_week` move to the Workflow, because v2 doesn't offer those tools.
- `src/recorded.ts`: its opening comment says only `vitest.config.mts` sets `MODEL_MODE=recorded`. `npm run week:run` now starts the dev server with the recorded models too, so the comment could say so. (My co-founder changed the same words in `cloudflare.config.ts`, its own file.)
- `.claude/settings.json`: an "ask" rule for `npm run week:run` (for example `Bash(*week:run*)`), so a session asks before each run even when a rule elsewhere lets it go on. Its "ask" list already holds `Bash(*npm run worker*)` and `Bash(*npm run db*)`.

**4. Before anything goes to Cloudflare** (a local run doesn't need these): the events Queue, its dead-letter queue and the papers bucket, created with my yes (all on the free plan); the Worker's root secret for the bank feeds, `FEED_SECRET`, which I set myself with `cf workers secrets update`, in a separate Terminal window. It is not a feed's key: each feed's key is the HMAC-SHA256 of `bank-feed:<company>:<feed>` under it, and a bank gets only its own feed's key, never `FEED_SECRET`. No command works out a feed's key yet: that is mine to plan before the first real feed. And, for each company with a feed, its feed member with the role `feed`. Later, a change to the Workflow's list of steps, or to what a step saves that a later step reads, is deployed only when no week's process is under way; how a person ends one that is, and the state its record then gets, is mine to decide before the first deploy (spec.md, section 11.1).

**5. Mine only:** instruction 6 (the talk-through), the practice questions, my "Done when" in my own words, what I would do differently, and my reflection; my own read of the end-of-step grades above (under "End-of-step review (instruction 7)"); then the commit, with `.claude/settings.json` left out of it. No tag until I say so.

## Practice questions *(mine)*

Score out of twelve, and the domains of any misses:

## What I'd do differently *(mine)*

## Reflection *(mine, three lines in my own words)*

- What I learned:
- What was hard, and how I got past it:
- What I'll learn next on my own:
