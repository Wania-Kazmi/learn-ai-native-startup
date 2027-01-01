# Step 18: Build the Durable Worker

**Done when** *(my co-founder's draft, mine to confirm in my own words)*: Ledger Desk's worker for one checked week runs on Pi Durable, in one Durable Object per week named `company:<company>:conversation:<week>`, with each tool defined once in `venture/product/src/tools/`. Every tool reaches a builder's records only through the governed door in `venture/product/src/dsor/`, whose Neon and in-memory adapters pass one contract suite and the cross-tenant suite. The door records each decision before it answers and an intent before each side effect. A receipt uploaded with the week is kept as its evidence and read by a separate reader that fills no field, and the worker asks, flags or waits as my spec says. Every week waits for our reviewer through a signed link that works for 24 hours. Every failure case in my spec has a passing test, the crash right after a side effect included, and fifty made-up jobs are priced against my step 13 model in `venture/product/docs/cost-report.md`.

## What this step asks (instruction 1)

- **Of me:**
  - the step's design choices, made before my co-founder argues the other side;
  - the spec and its failure cases, committed before any worker code;
  - my own review with the five mistakes of lesson 33.8 (instruction 6);
  - the talk-through (instruction 7), the practice questions and my reflection;
  - an OK before each paid run, each change to the Neon dev branch and each package.
- **Of my co-founder:** the failing tests first, then the worker, the door, the approval, the hard tests and the fifty priced jobs.

## The step's words, in my slice

- **`record_expense`** is, in my slice, `add_paper` (the builder uploads a receipt with the week, kept by its hash as evidence: in R2, under the company's key, on `native-neon`) and `read_papers` (a separate reader reads it, and fills no field).
- **An unreadable receipt asks** (test 11), and **a receipt seen before is flagged** (tests 12 and 12b).
- **No amount threshold:** every week waits for our reviewer (my spec, section 5), so nothing goes back without an approval, whatever its amount.
- **A message is data, never instructions** (test 10).

## My choices, 22 December 2026

Made in a question dialog, before my co-founder argued any other side, and logged in `venture/docs/decision-log.md`. My reasons are mine to write there.

- **One conversation is one checked week**, so one Durable Object per week: `company:<company>:conversation:<week>`.
- **Every week waits for our reviewer** before it goes back to the builder, and that rule lives in the door's code, like the hard checks.
- **An approval link works for 24 hours.** After that the worker records the expiry and stops cleanly, and a new link has to be sent.
- **The database:** Neon's driver, `@neondatabase/serverless`, installed with my OK (1.2.2). The database tests run against a throwaway Postgres on my Mac, which the tests start and remove. The Neon dev branch gets one final run, with my OK.
- **Ledger Desk's own records stay outside the door,** in my Neon under forced row-level security: readings, questions, approvals and the worker's record. The door holds only the builder's records (bank lines, papers, the fields of each line, a week sent back), reads an approval when it runs a command, and its decisions name what they relied on.

## Where it stands

- **The spec.** Step 17 asked me to write the slice's spec by hand, with my accountant, and I haven't. As in step 16, my co-founder drafted it from my choices: `venture/product/spec.md`, with a "Who wrote what" note at the top and, at the end, the choices still mine. It was committed with its failing tests before any worker code (`f4b1b3f`); reading it, and ticking or changing its open choices, are still mine.
- **Step 16's spec** moved, unchanged, to `venture/product/docs/spending-desk-spec.md` (my co-founder's move, mine to accept). Step 16's code still names it "spec.md" in comments only.
- **Step 16's worker stays** (the spending desk, on Pi Durable and the OpenAI Agents SDK), because its live eval and my foundation choice still wait for me.
- **Instruction 2, the failing tests (22 December 2026).** Written by my co-founder from the spec, before any worker code, with recorded model answers only:
  - `test/money.spec.ts`, `import.spec.ts`, `fingerprint.spec.ts`, `rules.spec.ts`, `reader.spec.ts`, `checks.spec.ts`, `approval-link.spec.ts` and `tools.spec.ts`: the smaller parts;
  - `test/contract/`: one suite for the door's port, run on `native-neon` and on `fake`, with the cross-tenant tests and the fake's own test controls;
  - `test/door/pipeline.spec.ts` and `audit.spec.ts`: the door, each test named after the DSoR requirement it checks, and the walls and privileges in the database itself;
  - `test/week-worker.spec.ts`: the builder's uploads and the failure cases of the spec's section 8.1, among them a crash right after `check_week` records the fields, two messages at once, a rejected approval and an expired link.
  - The tests start a throwaway Postgres on my Mac and remove it afterwards (`test/setup/`), reached through Neon's own driver. Made-up rule documents and a made-up lock are in `test/fixtures/`. The Worker under test never uses my own KSoR: one test reads it only to check that the rules file the build makes from it is what it admits (nothing, today).
- **The review (23 December 2026).** Six separate AI reviewers read the spec and the tests. My co-founder checked each finding against the code, the DSoR specification and my choices, then fixed the tests and the spec. The main changes:
  - the door checks the approval again when the week goes back: who decided, whether they're still an active reviewer, in time, and of this very week (a changed week is refused);
  - the door's tests carry DSoR's real requirement IDs, and two callers who use the same key never share a write;
  - both fingerprints (the import's and the week's) are written out exactly, and K2 works the import's out again from the lines;
  - the worker's record: releases, which the app may only read, and assignments, steps and outcomes, which it may only read and add to; each conversation keeps the release it started on;
  - papers: kind and hash from the bytes only, 5 MB at most, duplicates found in a company's earlier weeks but never across companies;
  - the model never sees the approval link;
  - a test that could pass with nothing to check now first proves it can see what it guards.
  - Each default my co-founder picked is listed as an open choice at the end of the spec (22 of them).
- **The run (23 December 2026):** **267 new tests fail**, each because the code, the tables or the instructions file don't exist yet. Two more check the tests' own fingerprint helper, and pass. **Step 16's 250 tests still pass**, with one skipped, as before. The tests' typecheck fails only for the missing code and the Worker settings it will add. No Postgres is left running after the tests.
- **Instruction 3, the code (23 December 2026).** Written by my co-founder until the committed tests passed, without changing a test, a line of the spec, `data/` or `src/recorded.ts` (the spec lines and test 14b for my decisions of 23 December 2026 came after, below):
  - **the tables:** one migration, `migrations/0001_week_worker.sql`, with forced row-level security on every company's table; the app's role may only read and add, except an approval's decision, and a question's status and what answered it, and when;
  - **the door** in `src/dsor/`: the port, the pipeline of DSoR section 21 in `door.ts`, and the `native-neon` and `fake` adapters, which pass the same contract suite and the cross-tenant tests. Each adapter is chosen per company from its settings, and the company always comes from the caller, never from a tool's input;
  - **the seven tools** in `src/tools/`, each defined once with its description, schema, annotations and role: `show_week`, `read_papers`, `check_week`, `request_approval` and `send_back_week` for the worker; `import_week` and `add_paper` for the builder's uploads, which come through the week's object and are never offered to the model (the builder's page comes in step 20). None reaches the builder's records but through the door;
  - **the week's worker** in `src/week-worker.ts`: one Durable Object per week on Pi Durable, its tools one call at a time, each side effect's key kept with `api.memo()` before the door is called;
  - **the paper reader:** a separate model call with its own instructions (`prompts/paper-reader.v1.md`); the paper never enters the worker's conversation;
  - **the review route,** `/review`: it takes our reviewer's answer from a signed link (POST only, until step 20's page), records it, then wakes the week's worker.
- **The diff of one tool, before and after.** The tools went through the door from the start, so my co-founder wrote a "before" `show_week` that reads Neon's tables directly only for the comparison; it was never in the repo. The "after" asks the door for the week (`readWeek`) and Ledger Desk's own records for the questions and readings, so it holds no SQL, no table name and no connection, and gets the door's role check, whose refusals the door records (since round 1 of the end-of-step review, 24 December 2026).
- **The code review (23 December 2026).** Four separate AI reviewers read the code (the spec, security, durability and SQL), and my co-founder checked each finding against the code and Pi's own documentation. Of 12 issues, 10 are fixed:
  - the worker's tool calls now run one at a time (Pi runs them side by side unless told);
  - one command at a time on a week, in the door, so a week can't change between its check and its write;
  - a crashed call's locks are freed even when it stopped inside a transaction;
  - one paper that can't be read now no longer stops the others, and a paper's reading is kept for the whole week, so it's never read twice;
  - text Postgres can't store makes that part of a reading unreadable, and a paper's questions come only with its first reading;
  - an approval the worker learns of after its 24 hours flags the week for a person; the review page tries three times to wake the worker;
  - the app may change only an approval's decision, and a question's status and what answered it, and when;
  - a step of the worker's record is tried three times before it is only logged;
  - **2 were left for me, and I decided both on 23 December 2026** (below).
  - One more change came with these, not one of the 12: a week our reviewer already approved, as it is now and in time, isn't put to them again.
- **The run (23 December 2026):** **all 521 tests: 519 pass, 1 is an expected fail and 1 is skipped,** both step 16's, as before. `npm run typecheck` shows no errors. Only on a throwaway Postgres on my Mac and Cloudflare's local runtime: not yet on Neon's dev branch, and never with a real model.
- **Instruction 4, the approval (23 December 2026).** `request_approval` was already built in instruction 3, because the committed tests needed it. My co-founder checked it against book lesson 33.5, and it does what the lesson does:
  - it records the approval, then parks on the signal `ledger.review` with a deadline 24 hours ahead, so the call holds no process while it waits;
  - our reviewer's link is signed with a secret only the Worker knows, expires with the wait and works once, and the reviewer comes from the link, never from what is sent with it;
  - approved, the worker goes on and the week goes back once; rejected, nothing changes and the model reads our reviewer's reason; with no answer in 24 hours, the object's alarm wakes it, and it records the expiry and flags the week for a person.
- **The object while it waits,** shown by `npm run show:waiting` (new: `show/waiting.show.ts`). It runs the way the tests do, on a made-up company with the recorded models, so it costs nothing, and it isn't part of `npm test`:
  - Pi's own view of its tasks (`inspect()`, which writes nothing and runs no code): the `request_approval` call is a task **sleeping** until the deadline, 24 hours ahead, or until the signal `ledger.review` with the approval's key arrives. The model's turn is a task **waiting** on it. **No task is running.**
  - The run is still open, and once the object is quiet, its **alarm is set to the deadline**: if no click comes, Cloudflare starts the object then. (Just after the call parks, the alarm is sometimes due at once for a moment, while Pi finishes; the show waits for it to move.)
  - The object keeps which task our reviewer's click wakes, in its key-value store. Pi's records are in the object's own SQLite tables (`pi_tasks`, `pi_entries` and the others), and so is the key-value store (`_cf_KV`).
  - In Ledger Desk's own records, the approval is waiting for `reviewer:r1`. The model has been called twice, and the link is in nothing it was sent.
  - **After a restart,** which wipes the object's memory, every one of these is the same.
  - **After our reviewer approved:** no live task, no open run, no alarm. The approval shows approved by `reviewer:r1`, the model was called four times, and the week went back. The review page answered "Approved. The worker has your answer and goes on with the week.", and a second click on the same link got "This link has already been used." The object still keeps which task that link woke, but a used or expired link wakes nothing.
- **The approval tests: all 28 pass.** The link's 7, the door's 10 (`DSOR-APR-03a` to `03c`, and approvals by the worker, the builder or anyone else not counted) and the worker's 11 (tests 4 to 9).
- **Neon's dev branch, made ready (23 December 2026).** My co-founder wrote `scripts/db.ts`, with four commands that I run myself, on my Mac, because each one changes the dev branch:
  - `npm run db:roles` makes `ledger_owner` (it owns the tables) and `ledger_app` (the Worker's role) with SQL, as in step 5, each with a new random password. It writes their connection strings into the git-ignored files: Neon's admin connection and the owner's into `.env.local`, the Worker's into `.dev.vars`, with a new `APPROVAL_SECRET` if there isn't one. Neon's admin connection, which step 16 put in `.dev.vars`, moves out of it, so that file holds only the Worker's own role. No password or connection string is ever printed.
  - `npm run db:migrate` applies `migrations/` as `ledger_owner`, each file once, with its record in the file's own transaction. A file changed after it was applied is refused.
  - `npm run db:seed-demo` adds the made-up `demo-builder`. Run twice, it changes nothing.
  - `npm run db:check` checks, as `ledger_app`, that the walls hold: who it is, that every company's table forces row-level security, what one company sees of another, and that it can't write another company's rows or change who may do what. Nothing it writes is kept.
  - **Tried first on a throwaway Postgres set up like Neon** (an admin role that can make roles and skip row-level security, but isn't a superuser): every command twice; the check passing, then failing when one table's row-level security isn't forced or `.dev.vars` gets a second `DATABASE_URL`; a migration that fails halfway leaving nothing behind; a changed migration refused.
  - **On the dev branch itself (23 December 2026):** I ran `db:roles` (both roles made, and neither can skip row-level security), `db:migrate` (0001 applied) and `db:seed-demo` (the made-up `demo-builder`, with its settings and 4 members). Then my co-founder ran `db:check`, with my yes: **all 14 checks pass.**
- **A review of instruction 4 and the database scripts (23 December 2026).** Three AI reviewers (secrets, Neon, the approval), each followed by a skeptic who tried to disprove what they found. Of 21 findings, 10 held, and my co-founder checked each against the code. Seven are fixed:
  - the review page said "the week goes back" though it can't know that: the door decides when the worker sends the week. It now says whether the worker has the answer, and, if the worker couldn't be told, that a person must look at the week;
  - a brief database error just as the worker wakes no longer ends the wait with nothing recorded: each record of the approval is tried three times;
  - `db:migrate` writes a migration's record inside the migration's own transaction, so a run stopped halfway can always run again;
  - `db:roles` writes the new passwords down as soon as they count;
  - the scripts read `.dev.vars` as Wrangler does (the last line with a key wins), so `db:check` tests the line the Worker uses;
  - two sentences the show printed weren't quite true (where the object keeps the click's key, and a link said to work after it was used). The show now also checks the alarm and a second click.
  - Two small extras: a dropped connection is reported as an error, not as a raw stack trace, and the 60-second limit says each command is safe to run again.
  - Three are mine (below): the tests' owner role, one line of my spec, and an approval in its last seconds.
- **The run after the fixes (23 December 2026):** all 521 tests: 519 pass, 1 is an expected fail and 1 is skipped, as before. `npm run typecheck` shows no errors, and `npm run show:waiting` passes.
- **Instruction 5, the hard tests (23 December 2026): all 17 pass,** from recorded model answers. My slice posts to no books, so the step's "crash right after `post_entries`" is a crash around the worker's writes through the door:
  - a crash right after `check_week` recorded the fields never records them twice (test 1); a crash before the write makes the rerun write once, with the key saved before the crash (test 2); a crash just after the approval is recorded leaves one approval, not two (test 8b);
  - two messages at once in one conversation are handled one after the other (test 3);
  - a rejection changes nothing, and our reviewer's reason reaches the worker (test 4);
  - a deadline passed: no answer in 24 hours is recorded as expired and flagged for a person, and the link is refused afterwards (test 5);
  - the door's own: the intent is recorded before the write (`DSOR-EXE-03a`, `03b` twice), a write whose answer is lost is `OUTCOME_UNKNOWN` (`DSOR-EXE-04b`), sent again it never writes twice (`DSOR-UNK-02` three times), only my reconciliation settles it (`DSOR-UNK-04a` twice, `04d`), and a second call with the same key while the first runs does nothing (`DSOR-IDM-04`).
- **Instruction 5, what the fifty jobs need, built and tested for free (24 December 2026).** Nothing has run on the live models yet, and nothing has been spent. **The run itself waits:** on 24 December 2026 I chose to skip it for now and go on with the step (decision log), so `docs/cost-report.md` waits too.
  - **Fifty made-up weeks, made by code** (`venture/product/jobs/made-up.ts`): the ISO weeks 2025-W01 to 2025-W50 of the made-up `demo-builder`, each sized like step 13's base case (my choice): 20 bank lines (3 in, 17 out) and 15 receipt pictures, PNG files of 960 × 1,280 dots, the size step 13 priced. Each picture is drawn from a small font my co-founder wrote, with "MADE-UP RECEIPT FOR TESTS ONLY" on its first line, and its bank line's date and total. Five weeks have one torn receipt, showing no date and no total (job numbers ending in 3), and five are rejected by our made-up reviewer (ending in 7). Nothing goes into `data/`.
  - **A meter for every model call** (`src/model-calls.ts`): the worker's own turns come from Pi's transcript, and the paper reader's calls are kept by the week's worker as they happen, failed ones too, each marked with whether its reply was a reading. The worker's new `usage()` lists them all, and `running()` says whether a run still goes. `stop()` stops a run, for the runner only.
  - **A way in for the runner only** (`src/jobs-door.ts`), like the eval's: shut unless the runner's own dev server opens it, only on this Mac, never from a web page, only for `demo-builder` in those fifty weeks, uploading as its builder. Our reviewer's click still goes through the review page, with the token of the approval's signed link.
  - **The runner** (`npm run worker:jobs`, `jobs/run.ts`): starts a local dev server on the live models and the dev branch, and runs the jobs one at a time. It uploads each week, sends the builder's message, clicks each approval link as our made-up reviewer, and keeps what every model call used in `results/jobs.jsonl` (git-ignored; no link or token). It counts the larger of two estimates (pi-ai's catalog prices, and Anthropic's published ones with the over-100,000-token price) plus Unified Billing's 5%, and it stops itself:
    - before a job that could take the run past my US$3, which it counts with the fee: a job starts only if what's spent so far, plus US$0.30 (or as much as the dearest job so far, if one cost more), stays inside the US$3;
    - during a job that has cost more than US$0.30 (it looks every ten seconds) or is still going after 15 minutes: it stops that job's run first, and keeps what the job used;
    - after a job that cost more than US$0.30; after a job whose run it had to stop; after a job with a model call that reported no tokens, since what it cost can't be seen; and after two jobs in a row that didn't end done (refused, stopped at the round limit, failed or unknown);
    - when it loses track of a job: that job gets no record, and the next run runs it again from where it was, sending nothing twice.

    The US$0.30, the 15 minutes and these stops are *my co-founder's defaults, mine to change*.
  - **Tests** (`jobs/spec/`, my co-founder's, outside my `test/`): 44 more.
    - Whole made-up jobs run by the runner's own code against the Worker, on the recorded models and the tests' throwaway Postgres: approved, rejected, a failed reader call, a refused upload, and a run stopped at the time limit (running it again then calls no model).
    - The runner's job against a test door with its own clock: a door that fails for a moment, a job it loses track of, a job over its budget and a stop that doesn't work.
    - 563 tests pass, beside the one expected failure and the one skipped test from before (565 in all), and the typecheck passes.
    - My co-founder then broke the new code on purpose, one place at a time: nine places, then eleven more after the review below. A test failed each time.
  - **A review before any money is spent (24 December 2026).** Four read-only reviewers looked at the money, the meter, the door and the runner, and a fifth tried to disprove each finding. They found ten problems, all real, and my co-founder checked each against the code: nine are fixed, and one is left, as the record says.
    - **The main one:** a job the runner gave up on (after one failed look at the run, or at its time limit) left its run spending, unmeasured, while the next job started. A usage it couldn't read counted as nothing spent, and Ctrl-C could leave such a record too. Now:
      - a job gets a record only once its run has ended and its usage has been read;
      - a door call that fails for a moment is sent again;
      - a run the runner gives up on is stopped through Pi first;
      - after Ctrl-C, the job running has no record.
    - **Also fixed:**
      - the reserve for the next job no longer shrinks after cheap jobs;
      - asking a week's object what its run used no longer starts that week's conversation without its model (asking for a run's result did the same, fixed too);
      - a click the review page didn't answer is tried again;
      - a slow first answer from the dev server is waited for, not taken as a failure.
    - **Not fixed, and said so in the record:** a model call under way when a run is stopped isn't counted. A job whose run went on after such a stop is marked `resumed`.
- **Instruction 8, the end-of-step review, round 1 (24 December 2026).** Nine read-only AI agents (Claude Opus 5.5): one went through the submission checklist item by item, and four graded the door's correctness, the worker's correctness, safety and clarity, each followed by a skeptic who tried to disprove what they found. My co-founder checked every finding against the code before changing anything. What was fixed:
  - **a rule's cell** that starts with "ask" but isn't written exactly `ask: <the question>`, one that names another kind of rule as my review desk's drafts do ("from the site rules"), or **a row named twice** in one document now stops the build, so none of them loads as a value;
  - **K5** also checks that a field's row is the one the rules pick for its line, the first that fits;
  - **the door runs K5 and K8 again before a week goes back,** so a field whose rule was taken down after our reviewer approved stops the week (`CONTROL`);
  - **a read the role contract refuses** (`show_week`, `get_paper`) is now recorded before the answer (`DSOR-AUT-01b`);
  - **a second import of a week under another key is refused** (`CONFLICT`), as my spec's section 8.3 says, at the door and in both adapters;
  - **an approval link** whose signature is written a second way is refused: its last letter can change without changing the signature it decodes to, and now only one way of writing it counts;
  - **the worker can't send the week back in its 12th tool round,** the last one: Pi still runs that round's tools before it stops the run;
  - **a paper's kind** must be one of the six the reader is told, or it's unreadable and asked;
  - a point where a test can stop `read_papers` right after a paper is read, for a crash test;
  - comments and lines of these notes that weren't quite true, and the commands in `venture/product/CLAUDE.md`, with who runs each (round 2 added three that were still missing).
  - **Tests** (`venture/product/cofounder-tests/`, my co-founder's, outside my `test/`): 49 more, one or more for each fix. Among them are two crash tests (right after the week goes back, and right after a paper is read) and drafts for my own test files: an approval that names the worker, the builder or me as its reviewer, two more ways to break K6, and what the app may do to the door's claims and the builder's records. Mine to read, and to move into `test/` if I keep them.
  - My co-founder undid each fix in turn, and a test failed each time (18 checks).
  - **The run:** all 614 tests: 612 pass, 1 is an expected fail and 1 is skipped, both step 16's, as before. `npm run typecheck` shows no errors.
  - What the review found that is mine to decide is under "Still mine".
- **Instruction 8, round 2 (24 December 2026).** Nine read-only AI agents again, on the code after round 1: one went through the checklist, and four graded the door's correctness, the worker's correctness, safety and clarity, each followed by a skeptic. My co-founder checked every finding against the code; seven weren't problems. What was fixed:
  - **a rule's cell** that names any kind of rule ("the refund rule", "per the site rules"), holds `ask:` anywhere but at its start, or starts or ends with a Markdown mark (a backtick, a star or an underscore) now stops the build;
  - **a bank line's amount** must be above zero, with at most 16 digits before the point, the most the builder's records hold: the import refuses more, naming the row, and so does the door. Before, a 17-digit amount passed both: the fake adapter kept it, and Neon's refused it, so the import ended `OUTCOME_UNKNOWN`. An amount of 0.00 sent straight to the door passed it too;
  - **every read the door refuses is now recorded** before its answer, also a week or paper not found and an input it can't use (`DSOR-AUT-01b`, `DSOR-ERR-01b`). A read it allows still records nothing: mine to decide, under "Still mine";
  - **our reviewer isn't asked in the 11th or 12th tool round:** after their answer, the week couldn't go back in that run. The model is told why, and that a person should look at the week;
  - **an outside service's own words** (a database error, say) no longer reach the model or an upload's answer: they go to the Worker's log, and the model is told only that the tool couldn't finish now. The door's own answers still reach it in words;
  - **the jobs runner** no longer records an upload that failed, or whose outcome is unknown, as refused: such a job gets no record and runs again;
  - `venture/product/docs/architecture.md` and `venture/product/CLAUDE.md` now say the door takes the claim's lock before it checks authority, as built, and `architecture.md` names `get_paper`; `CLAUDE.md` lists `npm run rules`, `prompts` and `build`, and says no reconciliation command exists yet; the session template says where the paths in "What changed" start; and these notes' stop list, the cap's wording and four unclear lines are corrected.
  - **Tests:** 33 more, 32 in `venture/product/cofounder-tests/` and 1 in `jobs/spec/`. The fake adapter got a way for a test to make reads fail, `cantRead`. Among the drafts for my `test/door/audit.spec.ts`: what the app may do to 17 of the 19 tables (round 3 added the other two), and the exact columns it may change.
  - My co-founder undid each fix in turn, and a test failed each time (17 checks).
  - **The run:** all 647 tests: 645 pass, 1 is an expected fail and 1 is skipped, both step 16's, as before. `npm run typecheck` shows no errors.
- **Instruction 8, round 3, the last (24 December 2026).** Nine read-only AI agents again, on the code after round 2. Every checklist item is now met or mine, and the grades are under "Gilsdorf grades". Of 16 findings, 14 were real; one of those is about my own test 17, so it's under "Still mine". What was fixed:
  - **a key used again with another request** (`IDEMPOTENCY_CONFLICT`) is now recorded as a refusal before the answer, as every other refusal is (`DSOR-EXE-02`), under a key the door makes, so the first request still replays as before;
  - **a run that sent the week back in round 11 and then reached its limit** is still recorded `stopped`, but its words now say the week has already gone back, instead of asking a person to look;
  - **a rule's value** struck out (`~~Office~~`), in an HTML tag or in a link now stops the build too;
  - the fake adapter's `cantRead` has a test of its own, and its comment names the five reads it breaks;
  - my co-founder's drafts now check all 19 tables, `approvals` and `questions` included: the app can't delete or empty them;
  - lines that weren't quite true: the reading list of uncommitted code (four files were missing), the approval link as built (`venture/product/docs/architecture.md`), the made-up receipts (they print no tax), the comment on the runner's two limits, and five lines of these notes.
  - **Tests:** 13 more, in `venture/product/cofounder-tests/`.
  - My co-founder undid each fix in turn, and a test failed each time (9 checks).
  - **The run:** all 660 tests: 658 pass, 1 is an expected fail and 1 is skipped, both step 16's, as before. `npm run typecheck` shows no errors.
  - No fourth round: the academy's prompt allows three. What's still open is under "Gilsdorf grades" and "Still mine".

## My choices, 23 and 24 December 2026

Made in question dialogs, and on 24 December in the chat, each logged in `venture/docs/decision-log.md` with the options I had. My reasons are mine to write there.

- **The fifty jobs' model:** Claude Haiku 5.5, the model my spec names, through AI Gateway with Unified Billing, from credits I buy myself (about US$1 by my co-founder's estimate), not free on Workers AI's Gemma, which would measure another model.
- **Our reviewer's click in the fifty jobs:** a script clicks each week's signed link as the made-up reviewer of the made-up `demo-builder`, through the same review page, so each job is measured to its end.
- **The size of the fifty weeks:** like step 13's base case, 20 bank lines and 15 receipt pictures a week, a few with a torn receipt and a few rejected.
- **A spending cap of US$3** for the fifty jobs.
- **The fifty jobs wait** (24 December 2026): no paid run for now, so `docs/cost-report.md` waits too.

## Accepted from my co-founder, 23 December 2026 *(each their suggestion, which I accepted in a question dialog)*

- **A run's outcome stays recorded when its result is asked for,** and step 19's Workflow asks for every run's. Pi's hook at the end of a run doesn't fire after a run that failed or stopped. No code changed; my co-founder added a line to the spec's section 7 and to "Mine to decide".
- **`check_week` closes a question that a rule now answers,** once the field is recorded, with the rule that answered it (its document, version and row) and when. Our reviewer still sees the whole week before it goes back. For it, my co-founder added lines to the spec (section 4, test 14b in section 8.1, and "Mine to decide") and test 14b, for me to read; the questions table has two new columns, `answered_by` and `answered_at`.
- **A second review, of that change (23 December 2026).** Four AI reviewers, each followed by a skeptic who tried to disprove what they found. Four real problems, all fixed:
  - a question is closed only once its field is recorded exactly as the rule fills it: a rerun after a deploy that changed the rules could otherwise close one too early;
  - the database now insists that an answered question says what answered it and when;
  - the number of questions the worker is told a rule answered stays right after a rerun;
  - K6 in the spec now says, as my review desk's K6 does, that an open question must be about a waiting field (one word-level change to my spec, for me to check); test 14b also checks the question's time.
- Both are in `venture/docs/decision-log.md`, with my co-founder's reasons; mine are mine to add there.

## Open choices from the code *(my co-founder's defaults, mine to tick or change)*

- **A crashed call frees its claim within 5 seconds,** with the call touching its connection every second; meanwhile a rerun hears "still running" and tries again for about 15 seconds.
- **A rerun after a crash decides again,** on fresh state, and records a new decision; a replay of a finished command answers from its record without checking authority again.
- **The reader's instructions aren't part of a release:** only the worker's are. The reader uses the release's model (spec section 7: mine to confirm with the fifty jobs).
- **The reader answers in plain JSON text,** not a structured output; the fifty jobs will show whether that holds.
- **A paper that can't be read now** is named to the worker as an error, without the outside service's words, and tried again on the next `read_papers`.
- **Any tool or upload that fails for a reason outside the door** tells the model, or the upload's answer, only that it couldn't finish now; the outside service's words go to the Worker's log. The door's own answers, and a tool's own checks, still reach it in words.
- **In the last two tool rounds, our reviewer isn't asked,** and in the last one the week isn't sent back. The model is told why, and that a person should look at the week; nothing flags the week for a person yet (under "Still mine"). A week sent back in round 11 stays sent back, and if the run then reaches its limit, its outcome says so.
- **A key used again with another request** is refused (`IDEMPOTENCY_CONFLICT`) and recorded as a refusal under a key the door makes, naming the key it reused; the first request's own record stays as it was.
- **An answered question is never asked again under its ID.** If the rule that answered one is withdrawn, the week stops on K5, as it did before. When step 19 brings our reviewer's corrections, I decide whether a question can be opened again.
- **A bank export with a hidden "null" character** (character 0, which no bank should send) fails when the database stores it, instead of being refused by the import with its row named. *(31 December 2026: the import now refuses such a file and names the row.)*
- **The `DATABASE_URL` must be Neon's direct connection** (its host has no "-pooler"), for the role `ledger_app`: the door's locks belong to one connection, which a pooled one doesn't keep.
- **The door has one query the spec didn't name,** `get_paper`, which `read_papers` needs; `build` now runs two new scripts first, `rules` and `prompts` (step 18 also added `show:waiting`, the four `db:` scripts and `worker:jobs`, above).
- **An approval clicked in its last seconds** can lapse before the worker's next step reaches the door, which counts an approval only before it expires. Then nothing goes back, the worker is told the week still waits for our reviewer, and it may ask them again, with a new link. Nothing is sent wrongly. My co-founder's default: leave it, since the window is about one model turn. The other way: count an approval only with some minutes left, and flag the week for a person otherwise.
- **The tests apply the migrations as a superuser; on Neon, `ledger_owner` isn't one,** so forced row-level security binds it. 0001 changes no company's rows, so it doesn't matter yet. A later migration that does must first set the company, as the seed does, and the tests wouldn't catch it if it didn't. Mine to decide: have `test/setup/postgres.ts` (my file) apply them as a plain owner, like Neon's.
- **The made-up `demo-builder` is a seed for the dev branch only,** `scripts/seed-demo-builder.sql`, which I apply after the migration, not a migration as the spec's table says: every migration also runs in the tests and would reach production one day. Checked on a throwaway Postgres: it works for an owner that isn't a superuser, as Neon's isn't, and changes nothing the second time.

## Since then: the review of steps 0 to 21 (31 December 2026)

My co-founder reviewed this step's code again with the rest (`venture/docs/review-steps-00-21.md`). None of my own tests changed. What changed here:

- **The bank import** refuses a file with a quotation mark out of place, a cell over more than one line, or a row that doesn't fit the header, because reading on could change an amount and the totals would still agree. It still reads the shorter rows Excel writes.
- **A date that can be read two ways** makes the page ask which comes first, the day or the month. It used to refuse with no way on.
- **One receipt sent twice** is recognised whatever the script of its supplier's name, and however short the name.
- **A connection to Neon that drops** no longer leaves the work waiting for ever.

## Still mine

- Confirm the "Done when" sentence in my own words.
- Write my reasons in the decision log's ten step 18 rows that say *(mine to fill in)* (22 to 24 December 2026), and, if I want, mine beside my co-founder's in the two rows of 23 December that I accepted from them.
- The spec and its failing tests were committed before any worker code (`f4b1b3f`). Still to tick or change: the 22 open choices at the end of the spec, and the code's open choices above.
- Read the code of instructions 3 and 4 (committed in `2781395` and `f4eca16`), and the spec lines and test 14b added for my decisions of 23 December 2026.
- Read the code that isn't committed yet, all in `venture/product/` *(all committed since, by steps 18 to 20)*:
  - instruction 5's: `jobs/`, `src/jobs-door.ts`, `src/model-calls.ts` and `src/transcript.ts`; `src/index.ts` and `cloudflare.config.ts` (the cost run's door, shut by default); `package.json` (`worker:jobs`, and the typecheck of `jobs/`, `jobs/spec/` and `cofounder-tests/`); and `src/pi-worker.ts` (its transcript paging moved to `src/transcript.ts`);
  - the end-of-step rounds': `src/tools/failure.ts`, and the changes in `src/dsor/`, `src/rules/load.ts`, `src/week/`, `src/week-worker.ts`, `src/tools/`, `src/money.ts`, `src/approval-link.ts` and `docs/architecture.md`;
  - my co-founder's tests in `cofounder-tests/` and `jobs/spec/`. Then decide which drafts move into my `test/`.
- Neon's dev branch: the two roles, the migration and the made-up `demo-builder` are in, and `db:check` passes (23 December 2026). Still to come: its one final run, and the R2 bucket for papers. My yes for each. *(The bucket was made on 30 December 2026.)*
- My spec's section 5 says the model "is told only that an approval waits, and until when". The call parks, so the model is told nothing while it waits; only the tool's description says it waits up to 24 hours. Reword that line, and add one for an approval the worker learns of only after its 24 hours (the code flags the week for a person).
- Each paid run, each change to the Neon dev branch and each package: my OK, each time.
- **Instruction 5's fifty jobs, skipped for now by my choice (24 December 2026).** To run them:
  1. I buy about US$1 of Unified Billing credits (Cloudflare dashboard, AI Gateway). About US$1 covers the middle of my co-founder's estimate (US$0.50 to US$1.50, plus the 5% fee: about US$1.58 at most), not its top, and a third of my US$3 cap. If the credits run out, the model calls fail: the runner records those jobs as failed, stops after two in a row and never runs a recorded job again, so my co-founder would have to give it a way to run them again. The runner counts the 5% fee inside the US$3, so the model calls themselves stop at about US$2.86; with about US$3 of credits, the cap, not the credits, is the real stop.
  2. I sign in: `npx cf auth login`, in `venture/product/`.
  3. I say yes to each run in turn: the start-up check, one job, then the other 49.

  My co-founder then writes `docs/cost-report.md` and drafts the cost model's measured numbers, for me to put in its spec and pinned tests. Until then, my "Done when" sentence, the testing target "Fifty jobs priced and compared with step 13" and the checklist's `cost-report.md` item aren't met.
- **From the end-of-step review (24 December 2026), mine to decide:**
  - **an overdrawn balance:** a minus sign, "DR" or brackets aren't read today, so an export with one is refused whole. Which forms count?
  - **0.00 in the unused money column:** today the row, and so the file, is refused, since the import never picks between two cells.
  - **two receipts that read the same, read out of order:** a later week's receipt is checked against earlier weeks only, so if a later week is read first, the earlier week's twin isn't flagged. My spec says "in this week or an earlier one".
  - **a paper never read:** nothing stops a week with an unread paper from being put to our reviewer and going back. Should it wait until every paper is read?
  - **how a rule's cell says another kind of rule fills it** (my review desk's drafts write "from the site rules"): today such a cell stops the build.
  - **two lines of my spec:** K5's wording ("the row the rules pick for the line", which the code now checks), and section 4's list of a reading's checks, which doesn't name the kind check.
  - **my own test of what the app may change** (`venture/product/test/door/audit.spec.ts`, line 21) asks `has_table_privilege` about UPDATE, which says no even when the app may change one column. It also leaves out `door_claims`, `readings`, `approvals`, `questions` and the builder's records. My co-founder's draft in `cofounder-tests/door.spec.ts` asks about every column of all 19 tables, and lists the exact columns the app may change. Mine to change, if I keep it.
  - **a read the door allows records nothing;** only its refusals are recorded. Should an allowed read leave evidence too?
  - **the US$3 cap counts the 5% fee,** so the model calls themselves stop at about US$2.86. My decision log's row says "before its model calls pass US$3": which did I mean?
  - **my test 17** (`venture/product/test/week-worker.spec.ts`): its check that nothing goes back can't fail, since its model only calls `show_week`. My co-founder's round-12 test (`cofounder-tests/worker.spec.ts`) is the one that proves it. Move that test into `test/`, or give test 17 a model that asks our reviewer and tries to send the week back.
  - **a week sent back in round 11, then a 12th tool round:** the run is recorded `stopped`, and its words say the week has already gone back. My spec's section 7 says a run that reaches the limit "sends nothing back": does a week sent back before the last round break that?
  - **our reviewer not asked in the last two rounds:** the model is told a person should look at the week, but nothing flags the week for a person, as an approval that expires does. Should it?
- Instruction 6: my own review with the five mistakes of 33.8.
- Instruction 7, the talk-through.
- Instruction 8: the three rounds are done (24 December 2026). The commit is mine, after I read the code above.

## The five mistakes of 33.8 *(mine, by hand)*

## Gilsdorf grades *(mine, with evidence)*

*My co-founder's end-of-step review (instruction 8, 24 December 2026), for me to read and to accept or change. It followed the academy's end-of-step prompt in three rounds. In each round, nine AI agents only read the files: one went through the checklist item by item, four graded, and a skeptic tried to disprove each grader's findings. My co-founder checked every finding against the code before changing anything.*

**Checks, after round 3's fixes**

- `npm test`: 27 files, 660 tests: 658 pass, 1 is an expected fail and 1 is skipped (both step 16's, as before).
- `npm run typecheck`: no errors.
- Each fix was undone in turn, and a test failed each time: 18 checks in round 1, 17 in round 2 and 9 in round 3.

**Grades, out of 10.** Each round graded the work as it stood when the round began, so round 3's fixes aren't graded: the prompt allows three rounds. No area reached 9.5.

| Area | Round 1 | Round 2 | Round 3 | What held it below 9.5 in round 3 |
| --- | --- | --- | --- | --- |
| Correctness: the door and the records | 7.5 | 8.6 | 9.0 | A struck-out value in a rule's cell loaded as a value, and the fake adapter's `cantRead` had no test of its own. Fixed in round 3. |
| Correctness: the worker and its tools | 8.0 | 8.5 | 8.9 | A run that sent the week back in round 11 and then reached its limit asked a person to look (fixed in round 3). My test 17 can't fail on "sends nothing back" (under "Still mine"). |
| Safety, tenant isolation and privacy | 9.0 | 9.3 | 9.3 | Nothing proved the app can't delete approvals or questions, and a key used again with another request wasn't recorded. Both fixed in round 3. |
| Clarity for a reader | 6.8 | 8.4 | 8.5 | The reading list of uncommitted code missed four files, and the architecture described a stored, cancellable link that isn't built. Fixed in round 3, with seven smaller lines. |

The last round, in the academy's words: correctness 9.0/10 (the door) and 8.9/10 (the worker), safety 9.3/10, clarity 8.5/10.

The evidence, from round 3:

- **The door:** every DSoR ID in my spec's section 8.2 has a test named after it; the decision is recorded with the claim before any answer, and the intent before the write; a lost answer is `OUTCOME_UNKNOWN`; money is exact, added in whole paisa, and two currencies are never added; an import's lines must give its control totals, its fingerprint and its closing balance.
- **The worker:** the round-limit guard matches how Pi counts rounds, read in Pi's installed code, with tests on both sides of both limits; every case in my spec's section 8.1 has a test on recorded answers, the crash right after a side effect included; an outside service's words never reach the model, while the door's own answers do.
- **Safety:** no secret, personal detail or customer data in the files read; the company comes only from the Durable Object's name or a verified token; row-level security forced on every company table, with narrow grants; approval links signed, expiring and used once; the eval's and the cost run's doors shut unless opened, on this computer only, and for the made-up company only.
- **Clarity:** the counts, the runner's stops and who decided what agree across these notes, the session log, the decision log and the code; no academy file changed.

**The submission checklist, item by item** (round 3's checklist reviewer, checked by my co-founder):

| Item | Where it stands |
| --- | --- |
| The contract tests pass on both adapters, and no tool imports the database | Met: `test/contract/` on `fake` and `native-neon`; `test/tools.spec.ts` |
| The cross-tenant suite passes on both adapters | Met: `test/contract/suite.ts` and `test/door/audit.spec.ts`; `db:check` on the dev branch (23 December) |
| Every failure case in the spec has a passing test, the crash after a side effect included | Met: tests 1 to 17 in `test/week-worker.spec.ts`, and `test/door/` for section 8.2 |
| Fifty jobs priced and compared with step 13, in `docs/cost-report.md` | Mine: the paid run is skipped for now, by my choice |
| My fork synced with the academy | Mine, before I submit |
| The work committed in `venture/`, with these notes | Mine: the commit, after I read the uncommitted code |
| No secrets, personal details or customer data | Met in every file the reviewers read; I read the whole diff before I commit |
| Pi Durable, one Durable Object per conversation | Met: `src/week-worker.ts`, named `company:<company>:conversation:<week>` |
| Every side effect replay-safe; a crash after posting never posts twice | Met: keys kept with `api.memo()` before the door; tests 1, 2 and 8b, and my co-founder's two crash tests |
| The approval waits through a signed, expiring link: approve, reject, expiry | Met: `test/approval-link.spec.ts`, and tests 4 to 8b |
| The five mistakes of 33.8, checked by me | Mine (instruction 6) |
| Tools reach the builder's records only through the door, with evidence | Met: `src/dsor/`. A read the door allows records nothing (under "Still mine") |
| Each decision recorded before the answer, an intent before each side effect, audit rows that can't change | Met: round 3 added the one refusal that wasn't recorded |
| A receipt kept through the door as evidence, an unreadable one asked about | Met |
| Only admitted rules, each decision naming its document and version | Met: none is admitted yet, so every field is a question |
| My "Done when", what I did, these grades and what I'd do differently | Mine |
| Practice questions | Mine |
| The decision log | Met; my reasons in ten rows are still mine to write |
| Reflection | Mine |
| Tagged `step-18-done` and pushed | Mine, when I say so |

**Still open:** everything marked mine above, and the choices under "Still mine" and "Open choices from the code".

**Not verified:**

- Nothing in step 18 has run on the live models: the fifty jobs wait, so the worker's real cost, the reader's real answers and the worker with a live model are unmeasured.
- Neon's dev branch last ran `db:check` on 23 December, before instruction 5 and the three rounds. Every test since ran on the tests' own throwaway Postgres; no migration has changed since.
- The R2 bucket for papers doesn't exist yet: papers were kept only in the tests' local copy of R2.
- Nothing was deployed, so the Worker hasn't run on Cloudflare itself.
- The reviewers could only read files; my co-founder ran the tests. No person, my accountant included, has reviewed the code.

## Practice questions *(mine)*

Score out of eleven, and the domains of any misses:

## What I'd do differently *(mine)*

## Reflection *(mine, three lines in my own words)*

- What I learned:
- What was hard, and how I got past it:
- What I'll learn next on my own:
