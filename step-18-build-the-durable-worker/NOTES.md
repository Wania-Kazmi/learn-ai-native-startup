# Step 18: Build the Durable Worker

**Done when** *(my co-founder's draft, mine to confirm in my own words)*: Ledger Desk's worker for one checked week runs on Pi Durable, in one Durable Object per week named `company:<company>:conversation:<week>`, with each tool defined once in `venture/product/src/tools/`. Every tool reaches a builder's records only through the governed door in `venture/product/src/dsor/`, whose Neon and in-memory adapters pass one contract suite and the cross-tenant suite. The door records each decision before it answers and an intent before each side effect. A receipt sent with a message is recorded with the photo kept as its evidence, and the worker asks, flags or waits as my spec says. Every week waits for our reviewer through a signed link that works for 24 hours. Every failure case in my spec has a passing test, the crash right after a side effect included, and fifty made-up jobs are priced against my step 13 model in `venture/product/docs/cost-report.md`.

## What this step asks (instruction 1)

- **Of me:**
  - the step's design choices, made before my co-founder argues the other side;
  - the spec and its failure cases, committed before any worker code;
  - my own review with the five mistakes of lesson 33.8 (instruction 6);
  - the talk-through (instruction 7), the practice questions and my reflection;
  - an OK before each paid run, each change to the Neon dev branch and each package.
- **Of my co-founder:** the failing tests first, then the worker, the door, the approval, the hard tests and the fifty priced jobs.

## My choices, 22 December 2026

Made in a question dialog, before my co-founder argued any other side, and logged in `venture/docs/decision-log.md`. My reasons are mine to write there.

- **One conversation is one checked week**, so one Durable Object per week: `company:<company>:conversation:<week>`.
- **Every week waits for our reviewer** before it goes back to the builder, and that rule lives in the door's code, like the hard checks.
- **An approval link works for 24 hours.** After that the worker records the expiry and stops cleanly, and a new link has to be sent.
- **The database:** Neon's driver, `@neondatabase/serverless`, installed with my OK (1.2.2). The database tests run against a throwaway Postgres on my Mac, which the tests start and remove. The Neon dev branch gets one final run, with my OK.
- **Ledger Desk's own records stay outside the door,** in my Neon under forced row-level security: readings, questions, approvals and the worker's record. The door holds only the builder's records (bank lines, papers, the fields of each line, a week sent back), reads an approval when it runs a command, and its decisions name what they relied on.

## Where it stands

- **The spec.** Step 17 asked me to write the slice's spec by hand, with my accountant, and I haven't. As in step 16, my co-founder drafted it from my choices: `venture/product/spec.md`, with a "Who wrote what" note at the top and, at the end, the choices still mine. I read, change and commit it with its failing tests before any worker code.
- **Step 16's spec** moved, unchanged, to `venture/product/docs/spending-desk-spec.md` (my co-founder's move, mine to accept). Step 16's code still names it "spec.md" in comments only.
- **Step 16's worker stays** (the spending desk, on Pi Durable and the OpenAI Agents SDK), because its live eval and my foundation choice still wait for me.
- **Instruction 2, the failing tests (22 December 2026).** Written by my co-founder from the spec, before any worker code, with recorded model answers only:
  - `test/money.spec.ts`, `import.spec.ts`, `fingerprint.spec.ts`, `rules.spec.ts`, `reader.spec.ts`, `checks.spec.ts`, `approval-link.spec.ts` and `tools.spec.ts`: the smaller parts;
  - `test/contract/`: one suite for the door's port, run on `native-neon` and on `fake`, with the cross-tenant tests and the fake's own test controls;
  - `test/door/pipeline.spec.ts` and `audit.spec.ts`: the door, each test named after the DSoR requirement it checks, and the walls and privileges in the database itself;
  - `test/week-worker.spec.ts`: the builder's uploads and the failure cases of the spec's section 8.1, among them a crash right after `check_week` records the fields, two messages at once, a rejected approval and an expired link.
  - The tests start a throwaway Postgres on my Mac and remove it afterwards (`test/setup/`), reached through Neon's own driver. Made-up rule documents and a made-up lock are in `test/fixtures/`; my own KSoR is never used by the tests.
- **The review (23 December 2026).** Six separate AI reviewers read the spec and the tests. My co-founder checked each finding against the code, the DSoR specification and my choices, then fixed the tests and the spec. The main changes:
  - the door checks the approval again when the week goes back: who decided, whether they're still an active reviewer, in time, and of this very week (a changed week is refused);
  - the door's tests carry DSoR's real requirement IDs, and two callers who use the same key never share a write;
  - both fingerprints (the import's and the week's) are written out exactly, and K2 works the import's out again from the lines;
  - the worker's record: releases, assignments, steps and outcomes, which the app may only read and add to, and each conversation keeps the release it started on;
  - papers: kind and hash from the bytes only, 5 MB at most, duplicates found in a company's earlier weeks but never across companies;
  - the model never sees the approval link;
  - a test that could pass with nothing to check now first proves it can see what it guards.
  - Each default my co-founder picked is listed as an open choice at the end of the spec (22 of them).
- **The run (23 December 2026):** **267 new tests fail**, each because the code, the tables or the instructions file don't exist yet. Two more check the tests' own fingerprint helper, and pass. **Step 16's 250 tests still pass**, with one skipped, as before. The tests' typecheck fails only for the missing code and the Worker settings it will add. No Postgres is left running after the tests.
- **Instruction 3, the code (23 December 2026).** Written by my co-founder until the committed tests passed, without changing a test, a line of the spec, `data/` or `src/recorded.ts` (the spec lines and test 14b for my decisions of 23 December 2026 came after, below):
  - **the tables:** one migration, `migrations/0001_week_worker.sql`, with forced row-level security on every company's table; the app's role may only read and add, except an approval's decision, and a question's status and what answered it, and when;
  - **the door** in `src/dsor/`: the port, the pipeline of DSoR section 21 in `door.ts`, and the `native-neon` and `fake` adapters, which pass the same contract suite and the cross-tenant tests. Each adapter is chosen per company from its settings, and the company always comes from the caller, never from a tool's input;
  - **the seven tools** in `src/tools/`, each defined once with its description, schema, annotations and role: `show_week`, `read_papers`, `check_week`, `request_approval` and `send_back_week` for the worker; `import_week` and `add_paper` for the builder's page only. None reaches the builder's records but through the door;
  - **the week's worker** in `src/week-worker.ts`: one Durable Object per week on Pi Durable, its tools one call at a time, each side effect's key kept with `api.memo()` before the door is called;
  - **the paper reader:** a separate model call with its own instructions (`prompts/paper-reader.v1.md`); the paper never enters the worker's conversation;
  - **the review route,** `/review`: it takes our reviewer's answer from a signed link (POST only, until step 20's page), records it, then wakes the week's worker.
- **The diff of one tool, before and after.** The tools went through the door from the start, so my co-founder wrote a "before" `show_week` that reads Neon's tables directly only for the comparison; it was never in the repo. The "after" asks the door for the week (`readWeek`) and Ledger Desk's own records for the questions and readings, so it holds no SQL, no table name and no connection, and gets the door's role check and evidence.
- **The code review (23 December 2026).** Four separate AI reviewers read the code (the spec, security, durability and SQL), and my co-founder checked each finding against the code and Pi's own documentation. Of 12 issues, 10 are fixed:
  - the worker's tool calls now run one at a time (Pi runs them side by side unless told);
  - one command at a time on a week, in the door, so a week can't change between its check and its write;
  - a crashed call's locks are freed even when it stopped inside a transaction;
  - one paper that can't be read now no longer stops the others, and a paper's reading is kept for the whole week, so it's never read twice;
  - text Postgres can't store makes that part of a reading unreadable, and a paper's questions come only with its first reading;
  - an approval the worker learns of after its 24 hours flags the week for a person; the review page tries three times to wake the worker;
  - the app may change only an approval's decision, and a question's status and what answered it, and when;
  - a step of the worker's record is tried three times before it is only logged;
  - a week our reviewer already approved, as it is now and in time, isn't put to them again.
  - **2 were left for me, and I decided both on 23 December 2026** (below).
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
  - `npm run db:roles` makes `ledger_owner` (it owns the tables) and `ledger_app` (the Worker's role) with SQL, as in step 5, each with a new random password. It writes their connection strings into the git-ignored files: Neon's admin connection and the owner's into `.env.local`, the Worker's into `.dev.vars`, with a new `APPROVAL_SECRET` if there isn't one. Neon's admin connection leaves `.dev.vars`. No password or connection string is ever printed.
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

## Decided on 23 December 2026 *(each my co-founder's suggestion, which I accepted in a question dialog)*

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
- **An answered question is never asked again under its ID.** If the rule that answered one is withdrawn, the week stops on K5, as it did before. When step 19 brings our reviewer's corrections, I decide whether a question can be opened again.
- **A bank export with a NUL character** fails at the database instead of being refused by the import, naming the row.
- **The `DATABASE_URL` must be Neon's direct connection** (its host has no "-pooler"), for the role `ledger_app`: the door's locks belong to one connection, which a pooled one doesn't keep.
- **The door has one query the spec didn't name,** `get_paper`, which `read_papers` needs; `package.json` has two new scripts, `rules` and `prompts`, which `build` runs.
- **An approval clicked in its last seconds** can lapse before the worker's next step reaches the door, which counts an approval only before it expires. Then nothing goes back, the worker is told the week still waits for our reviewer, and it may ask them again, with a new link. Nothing is sent wrongly. My co-founder's default: leave it, since the window is about one model turn. The other way: count an approval only with some minutes left, and flag the week for a person otherwise.
- **The tests apply the migrations as a superuser; on Neon, `ledger_owner` isn't one,** so forced row-level security binds it. 0001 changes no company's rows, so it doesn't matter yet. A later migration that does must first set the company, as the seed does, and the tests wouldn't catch it if it didn't. Mine to decide: have `test/setup/postgres.ts` (my file) apply them as a plain owner, like Neon's.
- **The made-up `demo-builder` is a seed for the dev branch only,** `scripts/seed-demo-builder.sql`, which I apply after the migration, not a migration as the spec's table says: every migration also runs in the tests and would reach production one day. Checked on a throwaway Postgres: it works for an owner that isn't a superuser, as Neon's isn't, and changes nothing the second time.

## Still mine

- Confirm the "Done when" sentence in my own words.
- Write my reasons in the decision log's five step 18 rows.
- The spec and its failing tests were committed before any worker code (`f4b1b3f`). Still to tick or change: the 22 open choices at the end of the spec, and the code's open choices above.
- Read the code of instruction 3, and the spec lines and test 14b added for my decisions of 23 December 2026, then commit them.
- Neon's dev branch: the two roles, the migration and the made-up `demo-builder` are in, and `db:check` passes (23 December 2026). Still to come: its one final run, and the R2 bucket for papers. My yes for each.
- My spec's section 5 says the model "is told only that an approval waits, and until when". The call parks, so the model is told nothing while it waits; only the tool's description says it waits up to 24 hours. Reword that line, and add one for an approval the worker learns of only after its 24 hours (the code flags the week for a person).
- Each paid run, each change to the Neon dev branch and each package: my OK, each time.
- Instruction 6: my own review with the five mistakes of 33.8.
- Instruction 7, the talk-through.
- Instruction 8: the end-of-step rounds, then commit.

## The five mistakes of 33.8 *(mine, by hand)*

## Gilsdorf grades *(mine, with evidence)*

## Practice questions *(mine)*

Score out of eleven (the step has eleven questions, though its checklist says ten), and the domains of any misses:

## What I'd do differently *(mine)*

## Reflection *(mine, three lines in my own words)*

- What I learned:
- What was hard, and how I got past it:
- What I'll learn next on my own:
