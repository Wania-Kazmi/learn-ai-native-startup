# Session log

One entry per AI session on the product, newest last, each copied from [template.md](template.md).

## 2026-12-22: step 18, the durable worker for one checked week

**Tool:** Claude Code. **Step:** 18

**Read first, in this order:**
1. venture/CLAUDE.md, then venture/product/CLAUDE.md
2. venture/docs/scope.md
3. venture/product/docs/architecture.md
4. venture/product/spec.md
5. The last three entries of this log (none yet)
6. step-18-build-the-durable-worker/README.md, and my NOTES.md for steps 17 and 18

**Goal:** build the checked week's worker on Pi Durable: tests first from the spec, then the tools, the governed door with its two adapters, the worker's record in Neon, the signed approval link, the hard tests and fifty priced jobs.

**Done when:** every failure case in the spec has a passing test, the contract and cross-tenant suites pass on both adapters, and `npm test` and `npm run typecheck` pass.

**Out of bounds this session:** anything the scope says waits; the week's Workflow and the case file (step 19); sign-in and the tenant module (step 20); the MCP connector (step 21); deploying; any real builder's data.

### At the end

- **Done when met?** No, not yet: this session drafted the spec and wrote the failing tests (instruction 2). It goes on in the next entry.
- **What changed:** `spec.md` (drafted from my choices); `docs/spending-desk-spec.md` (step 16's spec, moved unchanged); `test/` (the failing tests, their helpers, made-up fixtures and the throwaway Postgres); `data/week-2026-W51.csv` (a made-up week); `vitest.config.mts` and `test/tsconfig.json`; `src/recorded.ts` (a test model for the paper reader); `package.json` and `package-lock.json` (Neon's driver, 1.2.2, with my OK); `CLAUDE.md` and `docs/architecture.md` (my five choices).
- **Decisions:** five, on 22 December 2026, in `venture/docs/decision-log.md`: one conversation per checked week; every week waits for our reviewer, with the rule in the door's code; approval links work for 24 hours; Neon's driver, with the database tests on my Mac; Ledger Desk's own records outside the door.
- **Assumptions not yet checked:** the spec is my co-founder's draft, and its failure cases wait for my accountant where they touch bookkeeping.
- **Tests:** the new tests failed for missing code and tables; step 16's tests passed.
- **Scope or architecture touched?** Yes: my five choices, each a row in the decision log.
- **Left open for next time:** a review of the spec and the tests before I commit them.

## 2026-12-23: step 18, instruction 2: the review's fixes to the spec and the failing tests

**Tool:** Claude Code. **Step:** 18

**Read first, in this order:**
1. venture/CLAUDE.md, then venture/product/CLAUDE.md
2. venture/docs/scope.md
3. venture/product/docs/architecture.md
4. venture/product/spec.md
5. The last three entries of this log
6. step-18-build-the-durable-worker/README.md, and my NOTES.md for step 18

**Goal:** check each finding of six separate AI reviews of the spec and the tests, fix the tests and the spec, and add the tests of the worker's record (releases, assignments, steps and outcomes).

**Done when:** every test in the spec's section 8 exists and fails only because the code or the tables don't exist yet, and step 16's tests still pass.

**Out of bounds this session:** any worker code (instruction 3); the Neon dev branch; any paid run; any new package.

### At the end

- **Done when met?** Yes: 267 new tests fail, each for missing code, tables or the instructions file; 2 check the tests' own helper and pass; step 16's 250 tests pass, with one skipped as before.
- **What changed:** `spec.md` (rewritten from the review: the approval checked again by the door, both fingerprints, the worker's record and releases, DSoR's real requirement IDs, papers, amounts, 22 open choices); `test/` (the review's fixes, `test/fingerprint.spec.ts`, the worker's record tests, a test-only trigger that makes the door's evidence store fail on purpose, a clean shutdown of the test database); `docs/architecture.md` (flag 5: step 16's spending desk stays a separate experiment until my live run); step 18's `NOTES.md`.
- **Decisions:** none of mine. Every default my co-founder picked is an open choice at the end of the spec.
- **Assumptions not yet checked:** the 22 open choices; the failure cases, for my accountant where they touch bookkeeping.
- **Tests:** `npm test`: 267 failed (missing code), 252 passed, 1 skipped. The tests' typecheck fails only for the missing code and the Worker settings it will add (`APPROVAL_SECRET`, `PAPERS`, `DATABASE_URL`, `ALLOW_FAKE_ADAPTER`).
- **Scope or architecture touched?** Only flag 5 of `docs/architecture.md`, as an open choice; no decision of mine changed.
- **Left open for next time:** my reading and commit of the spec and the tests; then instruction 3, the code.

## 2026-12-23: step 18, instruction 3: the worker, its tools and the door

**Tool:** Claude Code. **Step:** 18

**Read first, in this order:**
1. venture/CLAUDE.md, then venture/product/CLAUDE.md
2. venture/docs/scope.md
3. venture/product/docs/architecture.md
4. venture/product/spec.md
5. The last three entries of this log
6. step-18-build-the-durable-worker/README.md, and my NOTES.md for step 18

**Goal:** build the code the committed tests ask for: the tables (one migration), the door in `src/dsor/` with its two adapters, the tools in `src/tools/`, and the week's worker in a Durable Object on Pi Durable, without changing a test.

**Done when:** `npm test` and `npm run typecheck` pass, with every test of `spec.md` section 8 unchanged.

**Out of bounds this session:** the Neon dev branch and the R2 bucket (each waits for my yes); any paid run; any new package; any change to `spec.md`, `test/`, `data/` or `src/recorded.ts`.

### At the end

- **Done when met?** Yes: `npm test` and `npm run typecheck` pass. No test was changed to make code pass, and `data/` and `src/recorded.ts` didn't change. For my two decisions of 23 December 2026, my co-founder added lines to `spec.md` and test 14b, for me to read before I commit.
- **What changed:** new: `migrations/0001_week_worker.sql`; `prompts/week-worker.v1.md` and `prompts/paper-reader.v1.md`; `scripts/` (the admitted rules and the prompts, built into `src/generated/`, and `seed-demo-builder.sql`, the made-up test company for the dev branch only); the door in `src/dsor/` (`port.ts`, `door.ts`, the `native-neon` and `fake` adapters); `src/ledger/records.ts` (Ledger Desk's own records); `src/rules/`; `src/week/`; the seven tools in `src/tools/`; `src/week-worker.ts`; `src/review.ts`; `src/approval-link.ts`; `src/money.ts`; `src/testing/holds.ts`. Changed: `spec.md` and `test/week-worker.spec.ts` (for my decisions of 23 December 2026: spec lines, K6's wording made to match my review desk's, and test 14b); `src/index.ts` (the week's worker and the `/review` route), `cloudflare.config.ts` (the week's Durable Object), `package.json` (the `rules` and `prompts` scripts, run by `build`, and a typecheck of `scripts/`), `.dev.vars.example` (the direct connection string, `APPROVAL_SECRET`).
- **Decisions:** two of mine, on 23 December 2026, each my co-founder's suggestion, which I accepted in a question dialog: a run's outcome stays recorded when its result is asked for, which step 19's Workflow does for every run; and `check_week` closes a question that a rule now answers, with the rule that answered it. Both are rows of 2026-12-23 in `venture/docs/decision-log.md`. Every other default my co-founder picked is an open choice in step 18's `NOTES.md`.
- **Assumptions not yet checked:** the code ran only against a throwaway Postgres on this Mac and Cloudflare's local runtime, never on Neon's dev branch or with a real model; a crashed call frees its claim within 5 seconds (measured on the local runtime only); the reader's answer is plain JSON text, not a structured output, to check in the fifty jobs.
- **Tests:** `npm test`: 20 files, 519 passed (test 14b among them), 1 expected fail and 1 skipped (both step 16's, as before). `npm run typecheck`: no errors.
- **Review:** four AI reviewers read the code (the spec, security, durability, SQL). Of the 12 issues they found, 10 are fixed: tool calls one at a time; one paper that can't be read no longer stops the rest; a reading kept for the whole week; text Postgres can't store made unreadable; a reading's questions only with that reading; a late approval flags the week for a person, and the review page tries three times to wake the worker; a crashed call's locks freed even inside a transaction; one command at a time on a week; update rights only on the columns that change; a step's record tried three times. The other 2 I decided on 23 December 2026, each my co-founder's suggestion. A second review, of that change (four AI reviewers, each followed by a skeptic), found four real problems, all fixed: a question is closed only once its field is recorded exactly as the rule fills it; the database insists that an answered question says what answered it and when; the count the worker is told stays right after a rerun; and K6 in the spec now says, as my review desk's does, that an open question must be about a waiting field.
- **Scope or architecture touched?** No. The door has one query the spec didn't name, `get_paper`, which `read_papers` needs.
- **Left open for next time:** my reading of the code; the `ledger_app` role and the migration on Neon's dev branch, then the final test run there, each with my yes; the R2 bucket, with my yes; instruction 4 (the waiting object's state and the approval tests); instruction 5 (the fifty jobs, which cost money, with my yes, and `docs/cost-report.md`).

## 2026-12-23: step 18, instruction 4 (the approval while it waits) and the Neon dev branch

**Tool:** Claude Code. **Step:** 18

**Read first, in this order:**
1. venture/CLAUDE.md, then venture/product/CLAUDE.md
2. venture/docs/scope.md
3. venture/product/docs/architecture.md
4. venture/product/spec.md
5. The last three entries of this log
6. step-18-build-the-durable-worker/README.md, my NOTES.md for step 18, and book lesson 33.5

**Goal:** check `request_approval` against book lesson 33.5, show the week's object while it waits for our reviewer, run the approval tests, and write the scripts that make the two roles, apply the migration and the made-up demo company, and check the walls on Neon's dev branch, which I run myself.

**Done when:** the approval tests pass; the object's state while it waits is shown, and written in step 18's `NOTES.md`; the database scripts pass a dry run on a throwaway Postgres; and `npm test` and `npm run typecheck` pass.

**Out of bounds this session:** any paid run (instruction 5's fifty jobs wait for my yes); any change to `spec.md`, `test/`, `data/` or `src/recorded.ts`; the R2 bucket; on Neon, anything but `npm run db:check` unless I run it myself.

### At the end

- **Done when met?** Yes. The 28 approval tests pass. `npm run show:waiting` shows the week's object while it waits, and step 18's `NOTES.md` records it. The four database commands passed a trial on a throwaway Postgres set up like Neon. `npm test` and `npm run typecheck` pass. Then, on Neon's dev branch, I ran `npm run db:roles`, `npm run db:migrate` and `npm run db:seed-demo` myself, and my co-founder ran `npm run db:check` with my yes: all 14 checks pass.
- **What changed:** new: `show/` (`waiting.show.ts`, with its own `vitest.config.mts` and `tsconfig.json`) and `scripts/db.ts`. Changed: `package.json` (`show:waiting` and the four `db:` scripts; `typecheck` also checks `show/`), `src/review.ts` (what the review page says), `src/tools/request-approval.ts` (three tries for each record of the approval), `.dev.vars.example` (which command writes each line) and step 18's `NOTES.md`. No change to `spec.md`, `test/`, `data/` or `src/recorded.ts`.
- **Decisions:** none of mine. Two defaults of my co-founder's, in step 18's `NOTES.md` under "Open choices from the code": an approval clicked in its last seconds is left as it is, and the tests keep applying the migrations as a superuser until I decide.
- **Assumptions not yet checked:** none of this session's own. Checked on the dev branch since the trial: Neon's own driver, over a WebSocket from Node 24 on my Mac, and Neon's admin role making the two roles. Still unchecked from before: the worker itself against the dev branch (its one final run) and with a real model.
- **Tests:** `npm test`: 20 files, 519 passed, 1 expected fail and 1 skipped (521), as before. `npm run typecheck`: no errors. `npm run show:waiting`: passed three times in a row.
- **Review:** three AI reviewers, each followed by a skeptic. Of 21 findings, 10 held: 7 fixed, and 3 left for me (step 18's `NOTES.md`).
- **Scope or architecture touched?** No.
- **Left open for next time:** the dev branch's one final run, with my yes; the R2 bucket, with my yes; instruction 5 (the fifty jobs, which cost money, with my yes, and `docs/cost-report.md`).

## 2026-12-23: step 18, instruction 5: the hard tests, then fifty made-up jobs priced

**Tool:** Claude Code. **Step:** 18

**Read first, in this order:**
1. venture/CLAUDE.md, then venture/product/CLAUDE.md
2. venture/docs/scope.md
3. venture/product/docs/architecture.md
4. venture/product/spec.md
5. The last three entries of this log
6. step-18-build-the-durable-worker/README.md (instruction 5) and my NOTES.md for it; step 13's cost model, `venture/toolkit/cost-model/` (its SPEC.md first)

**Goal:** run the hard tests, then build what fifty made-up jobs on the dev branch need (a way in for a local runner only, a meter for every model call, made-up weeks and receipt pictures made by code, and the runner), try it for free, run it on Claude Haiku 5.5 with my yes, and write `docs/cost-report.md`.

**Done when:** the hard tests pass; the runner and the meter have passing tests and a free trial run; fifty jobs ran on the dev branch with my yes, under my US$3 cap; `docs/cost-report.md` gives the cost per job by kind of work, the total and a comparison with `venture/toolkit/cost-model/`, each difference explained; and `npm test` and `npm run typecheck` pass.

**Out of bounds this session:** any paid run before my yes (one job first, then the fifty, each asked for); any change to `spec.md`, `test/`, `data/` or `src/recorded.ts`; the cost model's SPEC.md and its two pinned tests, which I change myself; the R2 bucket (the dev server keeps papers on my Mac); anything on Neon but what the jobs themselves write.

### At the end

- **Done when met?** No. The hard tests pass, and the runner and the meter have passing tests: whole made-up jobs, run by the runner's own code on the recorded models, for free. On 24 December 2026 I chose to skip the paid run for now (decision log, 2026-12-24), so no job ran on the live models and `docs/cost-report.md` isn't written.
- **What changed:** new: `jobs/` (the made-up weeks and their pictures, one job, the runner, the summary, and `spec/` with four test files), `src/jobs-door.ts`, `src/model-calls.ts` and `src/transcript.ts`. Changed: `src/week-worker.ts` (`usage()`, `running()` and `stop()`, and the reader's calls kept as they happen), `src/pi-worker.ts` (its transcript paging moved to `src/transcript.ts`), `src/index.ts` and `cloudflare.config.ts` (the cost run's door, shut by default), `package.json` (`worker:jobs`; `typecheck` also checks `jobs/` and `jobs/spec/`), step 18's `NOTES.md` and the decision log. No change to `spec.md`, `test/`, `data/` or `src/recorded.ts`.
- **Decisions:** mine, each with its row of 2026-12-23 in the decision log: the jobs' model (Claude Haiku 5.5, through Unified Billing), the runner clicking our made-up reviewer's links, the weeks' size and the US$3 cap. And on 2026-12-24: the paid run waits.
- **Assumptions not yet checked:** what a job costs on the live models, and so step 13's numbers; the runner's stops against a real bill.
- **Tests:** `npm test`: 24 files, 563 passed, 1 expected fail and 1 skipped (565). `npm run typecheck`: no errors.
- **Review:** before any money is spent, four read-only AI reviewers and a skeptic found ten problems, all real: nine fixed, and one left, as step 18's `NOTES.md` says.
- **Scope or architecture touched?** No.
- **Left open for next time:** the fifty jobs on the live models, when I choose (credits and a sign-in first, then my yes for each run), then `docs/cost-report.md` and the cost model's measured numbers.

## 2026-12-24: step 18, instruction 8: the end-of-step rounds

**Tool:** Claude Code. **Step:** 18

**Read first, in this order:**
1. venture/CLAUDE.md, then venture/product/CLAUDE.md
2. venture/docs/scope.md
3. venture/product/docs/architecture.md
4. venture/product/spec.md
5. The last three entries of this log
6. step-18-build-the-durable-worker/README.md (its testing targets and submission checklist), my NOTES.md for it, and the end-of-step prompt in docs/panaversity-ai-method.md

**Goal:** run step 18's tests, go through its submission checklist item by item, and grade the work out of 10 for correctness; safety, tenant isolation and privacy; and clarity, improving it in at most three rounds, without committing.

**Done when:** every test passes, and each area reaches 9.5 or three rounds are done, with what's still open listed in step 18's `NOTES.md`; and `npm test` and `npm run typecheck` pass.

**Out of bounds this session:** any paid run (the fifty jobs wait, by my choice); any change to `spec.md`, `test/`, `data/` or `src/recorded.ts`; anything on Neon; the commit and the tag, which are mine.

### At the end

- **Done when met?** Yes. Every test passes, and the three rounds are done. No area reached 9.5: in round 3, the door scored 9.0, the worker 8.9, safety 9.3 and clarity 8.5. What's still open is in step 18's `NOTES.md` ("Gilsdorf grades" and "Still mine").
- **What changed:**
  - `src/rules/load.ts`: a rule's cell that is neither a plain value nor a question written "ask: ...", names another kind of rule, or carries a Markdown or HTML mark stops the build, as does a row named twice;
  - `src/week/check.ts` (K5 checks the row the rules pick), `src/week/import.ts` (an amount no bank line can hold), `src/week/reading.ts` (a paper's kind) and `src/money.ts` (`isLineAmount`);
  - `src/dsor/door.ts`: sending a week back runs K5 and K8 again; every refused read, and a key used again with another request, are recorded; a second import is refused; a line's amount is checked. Also `src/dsor/adapters/fake.ts` (`cantRead`) and `native-neon.ts` (a second import refused);
  - `src/approval-link.ts`: one way of writing the signature;
  - `src/week-worker.ts` (the last two tool rounds; an outside service's words kept from the model; a stopped run's words), the new `src/tools/failure.ts`, `src/tools/request-approval.ts` and `src/tools/read-papers.ts`;
  - `jobs/job.ts` (a failed or unknown upload gets no record), `jobs/run.ts`, `jobs/summary.ts` and `jobs/made-up.ts` (comments), and `jobs/spec/job.spec.ts`;
  - the new `cofounder-tests/` (94 tests), `package.json` (the typecheck also checks `cofounder-tests/`), and comments in `cloudflare.config.ts` and `src/model-calls.ts`;
  - `CLAUDE.md`, `docs/architecture.md` and `docs/sessions/template.md`; and, at the repo root, `step-18-build-the-durable-worker/NOTES.md`.
- **Decisions:** none of mine this session. My co-founder's new defaults are under "Open choices from the code" in step 18's `NOTES.md`, and what's mine to decide is under "Still mine".
- **Assumptions not yet checked:** the code changed since 23 December hasn't run on Neon's dev branch, the live models or Cloudflare; how Pi counts a run's tool rounds was read in its installed code and proved only with recorded models.
- **Tests:** `npm test`: 27 files, 660 tests: 658 pass, 1 expected fail and 1 skipped (both step 16's). `npm run typecheck`: no errors. In 44 checks, each undoing one fix for a moment, a test failed every time.
- **Scope or architecture touched?** No. `docs/architecture.md` and `CLAUDE.md` gained only "as built" lines that describe the code.
- **Left open for next time:** my commit, after I read the uncommitted code; my own items for step 18 (its `NOTES.md`, "Still mine"); the fifty jobs, when I say so; then step 19.

## 2026-12-24: step 19, instructions 1 and 2: what the step asks, and where each job runs

**Tool:** Claude Code. **Step:** 19

**Read first, in this order:**
1. venture/CLAUDE.md, then venture/product/CLAUDE.md
2. venture/docs/scope.md
3. venture/product/docs/architecture.md
4. venture/product/spec.md
5. The last three entries of this log
6. step-19-workers-delegate-workflows-execute/README.md, my NOTES.md for step 18, and the book's lessons 34.1 to 34.7 and Lab 34

**Goal:** say what step 19 asks of me and of my co-founder, then record where each piece of work in the slice runs (the week's Durable Object, a Workflow, a Queue or a schedule), let my co-founder challenge the choice it disagrees with most, and write my final choices into `CLAUDE.md` as an architecture decision.

**Done when:** my choices are in `venture/docs/decision-log.md` and in `CLAUDE.md`, each saying who decided, and no code, test or migration has changed; `npm test` and `npm run typecheck` pass as they did at the end of step 18.

**Out of bounds this session:** any code, test or migration; anything on Neon or Cloudflare; any paid run; the commit and the tag, which are mine.

### At the end

- **Done when met?** Yes. My choices are in the decision log, in seven rows that each say who decided, and in `CLAUDE.md` ("Where each job runs"). No code, test or migration changed.
- **What changed:** `CLAUDE.md` (the new section "Where each job runs"); `docs/sessions/log.md` (this entry); `venture/docs/decision-log.md` (seven rows); `step-19-workers-delegate-workflows-execute/NOTES.md` (new).
- **Decisions:** each in a row of 24 December in `venture/docs/decision-log.md`:
  - our reviewer's approval and the send-back go in the Workflow;
  - the builder's answers wait in the Workflow, up to 2 days;
  - web events go to a Queue, then a consumer;
  - when a week starts: first, every hour once the export is in; changed after my co-founder's challenge to when the builder says they've sent everything, or at a fallback time, once the export is in;
  - step 19 also builds our reviewer's corrections, the spreadsheet file and checks K4, K7 and K9 to K12;
  - the pieces of work whose place was already fixed.
- **Assumptions not yet checked:**
  - Workflows, Queues and Cron Triggers behave in local dev and in the tests as Cloudflare's docs and the installed types say: none has run here yet;
  - the free plan's limits (3,000 Workflow steps and 10,000 Queue operations a day) fit the pilot.
- **Tests:** `npm test`: 27 files, 660 tests: 658 pass, 1 expected fail and 1 skipped (both step 16's), as at the end of step 18. `npm run typecheck`: no errors.
- **Scope or architecture touched?** Yes: the architecture decision in `CLAUDE.md`, which this session's rows in the decision log allow.
- **Left open for next time:**
  - my commit of this decision, before any code;
  - my Why and "What would change it" in the new rows, and my co-founder's defaults marked *(mine to confirm)*;
  - then instruction 3, the failing hand-off tests.

## 2026-12-24: step 19, instruction 3: the hand-off, specified and tested first

**Tool:** Claude Code. **Step:** 19

**Read first, in this order:**
1. venture/CLAUDE.md, then venture/product/CLAUDE.md (its new section "Where each job runs")
2. venture/docs/scope.md
3. venture/product/docs/architecture.md
4. venture/product/spec.md
5. The last three entries of this log
6. step-19-workers-delegate-workflows-execute/README.md (instruction 3), my NOTES.md for it, and the book's lesson 34.5

**Goal:** draft the spec for the week's process and its hand-off, then write failing tests for six cases: a restart between "started" and "written down"; the same web event twice; a bad signature; the stop switch; a review that never comes; and one company's event against another company's week.

**Done when:** each new test exists and fails only because the code or the tables don't exist yet, every test from step 18 still passes, and `npm run typecheck` fails only for the missing code.

**Out of bounds this session:** any product code; any change to step 18's tests (those that move to the Workflow change with the build, as changed tests I approve); anything on Neon or Cloudflare; any paid run; the commit and the tag, which are mine.

### At the end

- **Done when met?** Yes. Eleven new tests, in two new files, each fail only because the code or the tables don't exist yet: the release `week-worker.v2` (a foreign key), the role `feed` (a check), and the coordinator and the Workflow (not exported). Every test from step 18 still passes, and `npm run typecheck` fails only where the tests name the Workflow, which isn't built.
- **What changed:**
  - `spec.md`: section 11 (the week's process), the feed's row in section 3's contract, and the open options of step 19 under "Mine to decide", all my co-founder's draft;
  - `test/helpers/process.ts`, `test/week-check.spec.ts` and `test/web-events.spec.ts` (new), my co-founder's draft;
  - `vitest.config.mts`: a made-up `FEED_SECRET` for the tests;
  - `docs/sessions/log.md`: this entry.
- **Decisions:** none of mine. My co-founder's options, taken while I was away, are listed in section 11 and under "Mine to decide", each marked *(mine to confirm)*; their rows are in `venture/docs/decision-log.md`.
- **Assumptions not yet checked:** that a Workflow, the Queue's consumer and the schedule behave in the tests as my co-founder's throwaway experiment showed (installed versions: miniflare 5.20261216.0, the test plugin 1.13.0, Vitest 5.1.2). Two findings shaped the tests:
  - a Workflow's instances can be counted, and a duplicate start is refused with `instance.already_exists`;
  - a test must never hold a Workflow's own step and then let it go (the runtime reports a stray error), so the restart test holds the week's worker instead.
- **Tests:** `npm test`: 29 files, 671 tests: 658 pass, 11 fail (the new ones), 1 expected fail and 1 skipped (both step 16's). `npm run typecheck`: two errors, both `Property 'WeekCheck' does not exist`.
- **Scope or architecture touched?** No.
- **Left open for next time:** my reading of the tests and the spec; then instruction 4, the build.

## 2026-12-24: step 19, instruction 4: the week's process, built

**Tool:** Claude Code. **Step:** 19

**Read first, in this order:**
1. venture/CLAUDE.md, then venture/product/CLAUDE.md
2. venture/docs/scope.md
3. venture/product/docs/architecture.md
4. venture/product/spec.md (section 11)
5. The last three entries of this log
6. step-19-workers-delegate-workflows-execute/README.md (instruction 4), my NOTES.md for it, and the book's lessons 34.3 to 34.7 and Lab 34

**Goal:** build the week's process as section 11 of the spec describes it, part by part, running the tests after each: the tables, the coordinator, the Workflow and its hand-off, the outbox, the signed feed and its consumer, the schedule, and the case file, with a test that a new worker with no chat history resumes the week from its case file.

**Done when:** every new test passes, every test from step 18 still passes, and `npm run typecheck` passes.

**Out of bounds this session:** any change to step 18's tests (a change they need is proposed in my NOTES, for me to make); any new package; the commit and the tag, which are mine.

### At the end

- **Done when met?** Yes. Every new test passes (the week's process, the feed, the case file and the coordinator: 40 tests in four files), every test from step 18 still passes, and `npm run typecheck` passes.
- **What changed:**
  - new: `migrations/0002_week_process.sql`; `prompts/week-worker.v2.md` (and `src/generated/prompts.json`, from `npm run prompts`); `src/process/` (`coordinator.ts`, `ids.ts`, `records.ts`, `case-file.ts`, `week-check.ts`, `feed.ts`, `hourly.ts`); `src/tools/show-case-file.ts`;
  - changed: `src/week-worker.ts` (the hand-off, the outbox relay, the hourly check's work, the model steps, `message`, `tell`), `src/index.ts` (the feed's address, the Queue's consumer, the Cron Trigger, the exports), `src/ledger/records.ts` (an approval's process; the click's outbox row, in the click's transaction), `src/tools/index.ts`, `src/tools/types.ts`, `src/tools/read-papers.ts` (the reading's case record), `src/dsor/door.ts` (the feed may only import), `cloudflare.config.ts`, `vitest.config.mts`;
  - tests, my co-founder's drafts: `test/week-check.spec.ts`, `test/web-events.spec.ts`, `test/case-file.spec.ts`, `test/coordinator.spec.ts`, `test/helpers/process.ts`, and `cofounder-tests/door.spec.ts` (the app's rights over the 24 tables);
  - `spec.md`, section 11 (my co-founder's draft): corrected where the build showed it wrong or unclear (the states, the unknown import, the record kinds, the rights, money kept out of the case file).
- **Decisions:** my co-founder's defaults while I was away, each mine to confirm, with rows in venture/docs/decision-log.md (24 December 2026, "taken while I was away").
- **Found by the tests:** the case file was ordered by its number read as text, so record 10 came before record 9. Fixed (`order by case_records.seq`), and the test that found it stays.
- **Assumptions not yet checked:** that Cloudflare's Workflows behave as the local runtime does for a second create with the same ID, an event sent before its wait, and an instance kept three days on the Free plan; checked only in the tests so far.
- **Tests:** `npm test`: 31 files, 700 tests: 698 pass, 1 expected to fail (step 18's), 1 skipped. `npm run typecheck` passes.
- **Scope or architecture touched?** No: this builds what my 24 December choices (CLAUDE.md, "Where each job runs") describe.
- **Left open for next time:** the rest my spec gives step 19 (`record_answer`, `record_review`, the two-tab spreadsheet and the checks K4, K7 and K9 to K12, as a new section 12 of the spec, tests first); instruction 5 (one run on the dev branch, and `workflow.png`); the end-of-step rounds.

## 2026-12-24: step 19, the rest of what my spec gives it: the builder's answers and the spreadsheet

**Tool:** Claude Code. **Step:** 19

**Read first, in this order:**
1. venture/CLAUDE.md, then venture/product/CLAUDE.md ("Step 19 also builds the rest my spec gives it")
2. venture/docs/scope.md
3. venture/product/docs/architecture.md
4. venture/product/spec.md (sections 4, 9, 11 and the new 12)
5. The last three entries of this log
6. venture/prototype/review-desk/SPEC.md, sections 8.7 to 10 (drafts: no rule in them reaches the product unless my accountant confirms it and `ksor build` admits it)

**Goal:** spec section 12 (my co-founder's draft), its failing tests, then the code: the builder's answers (`record_answer`), which wake the week's process once every open question has one; the checked week's two-tab spreadsheet, written once the week has gone back; and the hard checks K4, K7 and K9 to K12. Our reviewer's corrections (`record_review`) come last, if the rest is done.

**Done when:** the new tests pass, every earlier test still passes, and `npm run typecheck` passes.

**Out of bounds this session:** any change to my tests in `test/` from before step 19 (proposed in my NOTES instead); any new package (the spreadsheet is written by Ledger Desk's own code); any draft rule in the product; the commit and the tag.

**At the end** (25 December 2026, early morning; I was away, and asked my co-founder to go on with its recommended options):

- **Built:** spec section 12 (my co-founder's draft, choices marked *(mine to confirm)*); `src/sheet/zip.ts`, `src/sheet/xlsx.ts` and `src/sheet/week-sheet.ts` (the spreadsheet file, written and read by Ledger Desk's own code, and checks K4, K7, K9, K10, K11 and K12); `src/tools/record-answer.ts` (`record_answer`, in `BUILDER_TOOLS`, since renamed `PERSON_TOOLS`, never offered to the model); the answer's record and its wake-up event in `src/process/records.ts`; the week's questions in `src/ledger/records.ts`; the `answer()` method of the week's object; the spreadsheet's checks in `check_week` (only on a week that passed section 4's checks); the Workflow step `write the spreadsheet`, before `send the week back`; the case file's kind `sheet_written` (migration 0002).
- **Tests:** `test/sheet.spec.ts` (14) and `test/answers.spec.ts` (4), both my co-founder's drafts; `test/case-file.spec.ts` updated for `sheet_written`. A race in my co-founder's restart test was found and fixed: it waited for the first check's outcome row, so the week's object could be wiped while the step was still returning, and the step, tried again, ran the check twice. It now waits for the step's saved result (8 of 8 runs pass).
- **Checked outside the tests:** a made-up week's file passes `unzip -t`, `xmllint` on every part and Python's `zipfile`, and Apple's Quick Look draws it, with a formula-looking description shown as text.
- **Run after the answers and the spreadsheet:** `npx vitest run`: 33 files, 718 tests: 716 pass, 1 expected fail, 1 skipped, exit 0. `npm run typecheck`: no errors.
- **Then built, the same night:** our reviewer's reviews (`record_review`, spec 12.2): `src/tools/record-review.ts`, the review's record in `src/process/records.ts` (kinds `field_accepted` and `correction`, each superseding the last review of its field), the `review()` method of the week's object (it reads the week as the worker, because the door lets only the worker read one), and the spreadsheet's "Looked at" column and corrections list, with K10 and K11 extended. Tests: one more in `test/answers.spec.ts`, two more sabotage cases and one more test in `test/sheet.spec.ts`. Last full run: 33 files, 720 tests: 718 pass, 1 expected fail, 1 skipped, exit 0; type check clean.
- **Not done, and why:** instruction 5, the run on Neon's dev branch, waits for me: it needs migration 0002 applied there, which `CLAUDE.md` says I run myself.
- **Nothing was committed, tagged, pushed, deployed or paid for.** No live model was called, nothing reached Neon, and no Cloudflare resource was made or changed (the only `cf` commands were its help and its command search).

## 2026-12-25: step 19, instruction 5: one full process on the dev branch, after a code review

**Tool:** Claude Code. **Step:** 19

**Read first, in this order:**
1. venture/CLAUDE.md, then venture/product/CLAUDE.md ("Where each job runs")
2. venture/docs/scope.md
3. venture/product/docs/architecture.md
4. venture/product/spec.md (sections 11 and 12)
5. The last three entries of this log
6. step-19-workers-delegate-workflows-execute/README.md (instruction 5) and my NOTES.md for it

**Goal:** a way to run one week's whole process locally for a made-up company (the jobs runner's process routes, `npm run week:run` and its test), a code review of the week's process with every confirmed finding fixed and tested, then instruction 5: migration 0002 and the made-up company on Neon's dev branch, one full process approved as our reviewer, and its step history saved as `workflow.png` in the step folder.

**Done when:** `npm test` and `npm run typecheck` pass, the process for the made-up week has gone back on the dev branch after our reviewer's approval, and `step-19-workers-delegate-workflows-execute/workflow.png` shows its steps.

**Out of bounds this session:** live models (the run uses the recorded ones, which cost nothing); a deploy or any Cloudflare resource; any change to my tests in `test/` from before step 19; any new package; the commit and the tag. I was away and told my co-founder to run the commands itself without asking, so it runs `db:migrate`, `db:seed-demo` and the run on the dev branch, an exception to `CLAUDE.md`, which says I run the database scripts myself.

**At the end** (25 December 2026, morning; I was away for most of it, then said in chat "keep going, approve it when it's waiting"):

- **Done when met?** Yes: `npm test` and `npm run typecheck` pass, the made-up week went back on the dev branch after our reviewer's approval, and `step-19-workers-delegate-workflows-execute/workflow.png` shows its 14 steps.
- **What changed:** `src/jobs-door.ts` (the jobs runner's process routes, for the made-up company only); `jobs/week-run.ts` (`npm run week:run`) and `jobs/spec/process-run.spec.ts`; `scripts/seed-demo-builder.sql` and `scripts/db.ts` (the made-up company `demo-process`); and the fixes of two code reviews: `migrations/0002_week_process.sql`, `src/process/records.ts`, `src/process/week-check.ts`, `src/ledger/records.ts`, `src/tools/door-calls.ts`, `src/week-worker.ts`, `src/review.ts`, `src/testing/holds.ts`; tests: `test/process-edges.spec.ts` (new, 16 tests), `test/answers.spec.ts`, `cofounder-tests/door.spec.ts`; spec.md, sections 11 and 12 (my co-founder's draft); `venture/docs/decision-log.md`; my step 19 `NOTES.md`.
- **The reviews:** the first found 14 problems (11 distinct, all fixed); a second review of those fixes found 9 more, all small (8 fixed in code or tests, 1 a rule for deploys). Each finding was checked against the code by my co-founder before it was fixed. The list is in my step 19 `NOTES.md`.
- **Decisions:** the rows dated 2026-12-25 in `venture/docs/decision-log.md`, each marked as taken while I was away, mine to confirm.
- **Assumptions not yet checked:** Neon's dev branch runs the same Postgres behaviour as the tests' local Postgres 17 (the migration applied there cleanly); a deployed Workflow names and retries its steps as the local one does.
- **Tests:** `npx vitest run`: 35 files, 738 tests: 736 pass, 1 expected fail, 1 skipped, exit 0. `npm run typecheck`: no errors. `jobs/spec/process-run.spec.ts` after the last change to the run script: 2 of 2 pass.
- **The run, on my instruction to run every command myself** (an exception to `CLAUDE.md`, which says I run the database scripts): `npm run db:migrate` (0002 applied), `npm run db:seed-demo`, `npm run week:run`, `npm run week:run -- --approve`, then `npm run week:run -- --history` twice, because the first way of reading the history (`cf workflows instances get --local`) can't see the dev server's Workflows, and the picture's height needed fixing. Recorded models only: no model cost.
- **Scope or architecture touched?** No: the process is the one `CLAUDE.md`'s "Where each job runs" describes; the run is local, on made-up data.
- **Left open for next time:** instruction 6 (my talk-through), instruction 7 (the end-of-step rounds and my commit), and everything under "Waiting for me" in my step 19 `NOTES.md`. Nothing was committed, tagged, pushed or deployed.

## 2026-12-25: step 19, instruction 7: the end-of-step review, and its fixes

**Tool:** Claude Code. **Step:** 19

**Read first, in this order:**
1. venture/CLAUDE.md, then venture/product/CLAUDE.md
2. venture/docs/scope.md
3. venture/product/docs/architecture.md
4. venture/product/spec.md (sections 11 and 12)
5. The last three entries of this log
6. step-19-workers-delegate-workflows-execute/README.md (instruction 7, the checklist) and my NOTES.md for it

**Goal:** the end-of-step prompt: run the tests and the submission checklist, grade correctness, safety and clarity out of 10 with evidence, and improve for at most three rounds until each area reaches 9.5, then list what is still open.

**Done when:** each area reaches 9.5, or three rounds are done and what's still open is listed in my step 19 `NOTES.md`; and `npm test` and `npm run typecheck` pass.

**Out of bounds this session:** live models; a deploy or any Cloudflare resource; any change to my tests in `test/` that I committed (changes to them are proposed in my NOTES); any new package; my own items (the talk-through, the practice questions, my "Done when", my reflection); the commit and the tag. I was away and told my co-founder to run the commands itself, so it applies a new migration to Neon's dev branch, an exception to `CLAUDE.md`.

**At the end** (25 December 2026; I was away, and had told my co-founder to go on with its recommended options and run the commands itself):

- **Done when met?** Yes, by its second half: three rounds are done, and what's still open is listed in my step 19 `NOTES.md`. Correctness and safety reached 9.5 in round 3. Clarity was 8.5 there; the nine mismatches it named are fixed, but no fourth round graded it again, so that gap is mine to accept or not. `npm test` and `npm run typecheck` pass.
- **What changed** (the main files; every fix is listed in my step 19 `NOTES.md`): round 1: `migrations/0003_field_decision.sql` (the worker's decision to fill fields), `src/tools/check-week.ts`, `src/process/records.ts`, `src/process/case-file.ts`, `src/process/coordinator.ts`, `src/process/feed.ts` and `src/week-worker.ts`; round 2: `src/tools/send-back-week.ts`, `src/week-worker.ts`, `src/process/feed.ts` and `src/process/week-check.ts`, with comments in `src/tools/index.ts`, `src/process/coordinator.ts` and `src/week/check.ts`; round 3: `src/week-worker.ts` (the relay's check of a `process-recorded` row, and a test hold where the export is recorded), with comments in `src/process/records.ts` and `src/tools/record-answer.ts`. Tests, all my co-founder's drafts: `test/case-file.spec.ts`, `test/process-edges.spec.ts`, `test/coordinator.spec.ts`, and a test's name in `test/web-events.spec.ts`. Words: `spec.md` (sections 11 and 12, and "Mine to decide"), `CLAUDE.md`, `venture/docs/decision-log.md` and my step 19 `NOTES.md`. None of my committed tests changed.
- **The rounds:** round 1: correctness 8.5, safety 9, clarity 6.5 (seven agents); round 2: 9, 9 and 8 (nine agents, 35 findings); round 3: 9.5, 9.5 and 8.5 (four agents, 18 small findings). My co-founder checked each finding in the code before fixing it, and broke each fixed rule on purpose to see its test fail.
- **Decisions:** the rows dated 2026-12-25 in `venture/docs/decision-log.md` that name the end-of-step review, each marked as taken while I was away, mine to confirm: four from round 1, three from round 2, and two from round 3 (the relay's check of a `process-recorded` row, and three small edges left as built and written in the spec).
- **Assumptions not yet checked:** a deployed Workflow names, saves and retries its steps as the local one does; Cloudflare keeps a Workflow's saved results only as long as its retention says, so the words in them wait for step 30's deletion; a real bank's feed sends its body well within 10 seconds.
- **Tests:** `npx vitest run`: 35 files, 762 tests: 760 pass, 1 expected fail, 1 skipped, exit 0. `npm run typecheck`: no errors.
- **Commands run on my instruction** (an exception to `CLAUDE.md`, which says I run the database scripts): `npm run db:migrate`, in round 1, which applied migration 0003 to Neon's dev branch. Everything else ran locally, on the recorded models: no model cost, no deploy and no Cloudflare resource.
- **Scope or architecture touched?** No: every fix keeps the process that `CLAUDE.md`'s "Where each job runs" describes.
- **Left open for next time:** everything under "Waiting for me" in my step 19 `NOTES.md`: my choices to confirm, the items still open (three of them small edges round 3 left as built), instruction 6 (my talk-through), the practice questions, my "Done when", my reflection, and the commit, with `.claude/settings.json` left out of it. Nothing was committed, tagged, pushed or deployed.

## 2026-12-26: step 20, instructions 2 to 5: the customer door

**Tool:** Claude Code. **Step:** 20

**Read first, in this order:**
1. venture/CLAUDE.md, then venture/product/CLAUDE.md
2. venture/docs/scope.md
3. venture/product/docs/architecture.md
4. venture/product/spec.md
5. The last three entries of this log
6. step-20-the-customer-door/README.md, and my step 19 NOTES.md

**Goal:** the customer door, tests first: the cross-tenant tests (instruction 2); Better Auth with emailed codes, the organization plugin, roles and invitations, and the tenant module (instruction 3); a role check before every tool and Workflow start, approval links that need the named reviewer signed in, and `/api/v1` (instruction 4); and my messaging channel, the chat inside Ledger Desk's own page (instruction 5, my choice of 26 December 2026).

**Done when:** every cross-tenant test and every chat test passes, `npm test` and `npm run typecheck` pass, and my step 20 `NOTES.md` shows which code made each tenant test pass and what waits for me.

**Out of bounds this session:** live models; a deploy or any Cloudflare resource; applying a migration or a seed to Neon's dev branch (I run them); any change to my committed tests in `test/`, except the `review()` helper in `test/helpers/worker.ts`, which I allowed on 26 December 2026 so the made-up reviewer signs in before a click; any new package beyond `better-auth` (my yes of 26 December 2026); choosing the email service; my own items (the "Done when", my three break attempts, the talk-through, the practice questions, the reflection); the commit and the tag.

**At the end** (28 December 2026)

- **Done when met?** Yes for the tests, the typecheck and the notes. The pages haven't been used against the real Worker, because migration 0004 isn't on Neon's dev branch yet.
- **What changed:** sign-in, companies, roles and invitations (`src/auth.ts`, `src/limits.ts`, `src/roles.ts`, `src/tenant.ts`, `src/email.ts`, `migrations/0004_customer_door.sql`); the API and the two pages (`src/api.ts`, `src/pages/`); the review link's signed-in reviewer (`src/review.ts`); the week's check told to read messages (`src/week-worker.ts`, `src/process/case-file.ts`); a new command, `npm run dev:pages`; `spec.md`, section 13.
- **The rounds:** round 1: not graded (eight agents, 29 findings, 24 confirmed); round 2: correctness 7.5, safety 7.5, clarity 7 (three agents, 20 findings); round 3: 7.5, 8.5 and 7.5 (three agents, 14 findings). Nobody has reviewed round 3's own fixes; the tests and a browser check on the mock server cover them.
- **Decisions:** the rows dated 2026-12-26 and 2026-12-28 in `venture/docs/decision-log.md` that start with "Step 20".
- **Assumptions not yet checked:** that the pages, `npm run dev:pages`, `npm run db:check` and the changed seed work on Neon's dev branch, and that the dev server listens on the address `AUTH_BASE_URL` names.
- **Tests:** the full suite, run in three parts at once, has 800 tests: 798 pass, 1 expected fail, 1 skipped. The typecheck has no errors in its eight projects.
- **Commands run on my instruction:** the install of `better-auth`, with my yes. The tests ran on a local database and recorded models.
- **Scope or architecture touched?** Yes: the builder signs in instead of opening a signed link, and the chat is in Ledger Desk's own page (my choices of 26 December).
- **Left open for next time:** everything under "Waiting for me" in my step 20 `NOTES.md`, my own parts there, and the commit, with `.claude/settings.json` left out of it.

## 2026-12-29: step 21, the connector's design (instructions 1 and 2)

**Tool:** Claude Code. **Step:** 21

**Goal:** my choices for the connector, and its tools on paper (`docs/mcp-tools.md`), then the failing tests and the server, once I've said yes to its packages.

**Done when:** `docs/mcp-tools.md` covers every tool's description, inputs, output, errors and hints, and my choices are in the decision log. For the build: the tests in `test/mcp/`, `npm test` and `npm run typecheck` pass.

**Out of bounds this session, unless I say yes:** any new package; a deploy or any Cloudflare resource; a migration on Neon; live models; my own items.

**At the end of the build** (instruction 4, 29 December 2026)

- **Done when met?** For the build, yes. Instructions 5 to 8 are still to do.
- **What changed:** AI apps' sign-in (`src/auth.ts`, `migrations/0005_connector.sql`), the connector (`src/mcp.ts`, `src/tools/for-people.ts`), the receipt link (`src/receipt-link.ts`, `src/api.ts`), two pages, `spec.md` section 14, `docs/mcp-tools.md`.
- **Assumptions not yet checked:** that Claude and ChatGPT connect. (Both pages were tried in a browser and migration 0005 applied on Neon's dev branch, the same day.)
- **Tests:** in my step 21 `NOTES.md`.
- **Left open for next time:** the MCP Inspector, then a deploy, Claude and ChatGPT, each with my yes.

## 2026-12-30: sending the sign-in emails with Resend

**Tool:** Claude Code. **Step:** 20's email service, needed by step 21

**Goal:** sign-in codes and invitations sent by a real email service, my choice.

**Done when:** `npm test` and `npm run typecheck` pass, `venture/docs/data-permission.md` names the service, and a code reaches my own inbox.

**Out of bounds this session, unless I say yes:** a new package; a deploy; an email to anyone but me.

**So far** (30 December 2026)

- **What changed:** `src/email.ts` has a `resend` mode, with `EMAIL_FROM` and the secret `RESEND_API_KEY`; `npm run dev:email`; eleven tests in `cofounder-tests/email.spec.ts`; `spec.md`, section 13.2. No new package.
- **Checked for real** (30 December 2026, on my computer, `npm run dev:email`): I was invited as a builder of the made-up company, asked for a code, signed in with it and accepted. Resend took both emails, and the log had no error.
- **Tests:** 840 pass, 1 expected fail, 1 skipped, in four parts. Three in `test/sdk-model.spec.ts` failed when all four ran at once (a 5-second limit), and passed when that part ran alone. The typecheck has no errors in its nine projects.
- **Left on Neon's dev branch:** my own address, as a builder of the made-up company `demo-process`.
- **The tool-choice check** still has no score: refused for lack of credits on two accounts. It waits.

## 2026-12-30: step 21, instruction 5: the Inspector, online, Claude and ChatGPT

**Tool:** Claude Code. **Step:** 21

**Goal:** the connector tested in the MCP Inspector, then in Claude and ChatGPT, for a made-up company.

**Done when:** each of the three answers from a tool, with `claude.png` and `chatgpt.png` in the step's folder.

**Out of bounds this session, unless I say yes:** any deploy; live models; a paid plan; real data.

**Result:** done, 30 December 2026

- **What changed:** `cloudflare.config.ts` has a `staging` mode (recorded models, a public address, emails on once the address is given in `LEDGER_DESK_URL`). Without `--mode staging`, nothing changes.
- **Created on Cloudflare:** the Worker `ledger-desk-staging`, one bucket, one queue and five secrets, by my own upload; the second upload with my yes.
- **Checked:** the Inspector, Claude and ChatGPT (step 21's `NOTES.md`). Both apps gave the same right total.
- **Tests:** 840 pass, 1 expected fail, 1 skipped, the main part with `--testTimeout 30000`. With the usual 5 seconds, four in `test/sdk-model.spec.ts` failed on a slow start. The typecheck has no errors.
- **Left open:** in both apps, answering an open question, spend by category and a receipt link; the tool-choice score, which waits for AI credits.

## 2026-12-30: step 21, instruction 8: the end-of-step review

**Tool:** Claude Code. **Step:** 21

**Goal:** the connector reviewed for correctness, safety and clarity, and what is real fixed.

**Done when:** every finding is fixed or named as open, and every test and typecheck passes.

**Out of bounds this session, unless I say yes:** any deploy; live models; a migration.

**Result:** done, 30 December 2026

- **What changed:** `src/tools/for-people.ts`, `src/mcp.ts`, `src/auth.ts`, `src/api.ts`, `src/process/records.ts`, `src/pages/receipt-js.ts`, twelve tests in `cofounder-tests/connector.spec.ts`, and `spec.md`, `docs/mcp-tools.md` and `docs/architecture.md`.
- **Grades after three rounds:** correctness 8.7, safety 9.3, clarity 8.5 (step 21's `NOTES.md`).
- **Tests:** 852 pass, 1 expected fail, 1 skipped, in five parts side by side (the two largest with `--testTimeout 30000`). The typecheck has no errors in its nine projects.
- **Uploaded** to the staging Worker with my yes, and checked from outside only.
- **Left open:** items 5 to 7 under "Waiting for me" in step 21's `NOTES.md`.

## 2026-12-30: step 22, instructions 1 to 4: the first screen

**Tool:** Claude Code. **Step:** 22

**Goal:** the week's open questions as a screen inside Claude and ChatGPT, with a complete text answer behind it.

**Done when:** the screen tests in `test/screens/` pass, and so do `npm test` and `npm run typecheck`.

**Out of bounds this session, unless I say yes:** any deploy; live models; a migration; approving a week in the chat.

**Result:** built, 30 December 2026

- **What changed:** new `screens/`, `src/screens/data.ts`, `src/review-draft.ts`, `src/tools/for-the-screen.ts`, `scripts/screens.ts`, `test/screens/`, `vitest.screens.config.mts` and `docs/screens.md`; `src/mcp.ts`, `src/review.ts`, `src/tools/for-people.ts`, `src/week-worker.ts` and the review page; a new Durable Object, `ReviewDraft`, in `cloudflare.config.ts`.
- **Packages, with my yes:** `@modelcontextprotocol/ext-apps` 2.2.0, `react` and `react-dom` 19.3.1; for building and testing only, `esbuild`, `jsdom`, Testing Library and React's types.
- **Decisions:** three rows in `venture/docs/decision-log.md`.
- **Tests:** 870 passed, 1 expected fail, 1 skipped, run in parts; all ten typechecks clean. 18 of the 870 are new for the screen.
- **Left open:** the upload, which also creates the new Durable Object; Claude and ChatGPT with their screenshots; the end-of-step review.
- **After the first upload (31 December 2026):** the screen opened in Claude once Ledger Desk was added again. The staging version got a fixed check (`src/fixed-check.ts`, `RECORDED_CHECK`), because a week's check could never have finished there; its test is `cofounder-tests/fixed-check.spec.ts`.

## 2026-12-31: the review of steps 0 to 22 and its fixes

**Tool:** Claude Code, with AI readers that could only read files. **Step:** 0 to 22

**Goal:** find what is wrong in every step so far, and fix what my co-founder can fix.

**Done when:** every step has been reviewed, each real fault is fixed or on my list, and `npm test` and `npm run typecheck` pass.

**Out of bounds this session, unless I say yes:** any deploy; live models; a migration; my tests in `test/`, my golden answers, rule approvals, my decisions and my own words.

**The plan:** none was written down and approved before the changes, as this template asks. I asked for the review and its fixes in one sentence, and my co-founder worked from its own list of findings.

**Result:** 31 December 2026

- **What changed, in this folder:**
  - The bank file (`src/week/import.ts`, new `src/week/text.ts`): stricter reading, and a question about the day and the month.
  - The week's process (`src/process/`, `src/tools/check-week.ts`, `src/model-calls.ts`, new `src/tries.ts`): a check that runs again, longer retries, and an end for a week that can't be finished.
  - The pages (`src/pages/`, `src/review.ts`, `src/api.ts`, `src/auth.ts`, `src/ledger/records.ts`, new `src/read-body.ts` and `src/screens/for-review.ts`).
  - The connector and the screen (`src/mcp.ts`, `src/tools/for-people.ts`, `src/tools/for-the-screen.ts`, new `src/screens/words.ts`, `screens/week/`).
  - The spreadsheet (`src/sheet/week-sheet.ts`): why each question is asked, in plain words.
  - Settings and runners (`cloudflare.config.ts`, `scripts/db.ts`, `jobs/`, `evals/tool-selection.ts`): the Worker on this Mac is now called `ledger-desk-local`, and its Workflow, Queue and bucket have names of their own.
  - The rules (`src/rules/load.ts`): a Bank words table outside `rules/` stops the build.
  - The spending desk's check on figures (`src/core.ts`): it reads "250,000 Rs", "Rupees 250,000", "2.5 lakh rupees", "Rs 250k", Urdu digits, and a minus sign in front of the "Rs".
  - The documents: `spec.md` (a new title, a table of contents and lines marked as drafts), `CLAUDE.md` and `docs/`.
- **What changed outside it:** the review desk (`venture/prototype/review-desk/`), the toolkit, `venture/ksor/` (its first page and its build), `venture/docs/` and the notes of the steps. The whole list is in `venture/docs/review-steps-00-21.md`.
- **Decisions:** none of mine. My co-founder's six defaults are under "Mine to decide" in `spec.md`, for me to confirm, with their row of 31 December in `venture/docs/decision-log.md`.
- **Assumptions not yet checked:** the fixes ran in tests and in a browser on my Mac, not on Cloudflare, and no live model was called.
- **Tests:** the last run, on 1 January 2027. `npm test`: 1,206 passed, in 65 files, with 1 expected fail and 1 skipped (both step 16's, as before). `npm run typecheck` and the types of every other part: no errors. The review desk: 714 passed.
- **Scope or architecture touched?** The scope's list didn't change. `docs/architecture.md` was corrected to say what the code does.
- **Left open:** a new upload, with my yes. One made-up week still waits online, and `src/process/week-check.ts` changed under it: the names and the order of its steps on the normal path are the same, but one step saves something new. So by `spec.md`, section 11.1, the upload waits until that week has ended, about 2 January 2027, unless I say yes earlier. Then the screenshots of step 22.

## 2027-01-01: the review's fixes online, and a week that opens faster

**Tool:** Claude Code, with AI readers that could only read files. **Step:** 22

**Goal:** put the review's fixes on the online test version, and make a week open faster there.

**Done when:** the online version has both, the made-up week 2026-W52 still waits there with its questions, and `npm test` and `npm run typecheck` pass.

**Out of bounds this session, unless I say yes:** any deploy; live models; a migration; my tests in `test/`, my decisions and my own words.

**The plan:** none was written down and approved before the change, as this template asks. My co-founder found the slowness while it checked the first upload, and told me in the chat that it would fix it before step 22's pictures.

**Result:** 1 January 2027

- **Done when met?** Yes.
- **What changed:**
  - Where the product runs: new `src/where.ts`; `cloudflare.config.ts`; and every call that can be the first to reach a week's object, its Workflow, a person's half-finished answers or the coordinator (`src/api.ts`, `src/jobs-door.ts`, `src/mcp.ts`, `src/review.ts`, `src/week-worker.ts`, `src/process/`). No step of a week's process changed its name, its order or what it saves.
  - Fewer questions to the database, and side by side: `src/week-worker.ts`, `src/tools/for-people.ts`, `src/tools/for-the-screen.ts`.
  - Tests, in `cofounder-tests/`: `week-words.spec.ts`, `worker.spec.ts` and `screens/settings.spec.tsx`. Each new one was seen to fail without its change.
  - `spec.md` (sections 6 and 11.1, and "Mine to decide") and `docs/architecture.md`.
- **Online:** two uploads, each with my yes, at 11:45 and 13:13. The times before and after are in `venture/docs/review-steps-00-21.md`, "Online, on 1 January 2027".
- **Decisions:** the two rows of 1 January 2027 in `venture/docs/decision-log.md`.
- **Assumptions not yet checked:** how fast a new week with questions in it opens, since the one that was timed had nothing in it. Online, no week has been checked since the two uploads, and no file or receipt was sent there.
- **Tests:** everything `npm test` runs, in parts side by side: 1,215 passed, in 65 files, with 1 expected fail and 1 skipped (both step 16's, as before). The types of every part: no errors.
- **Scope or architecture touched?** Where the product runs: the second of those two rows.
- **Step 22's pictures,** the same day, with my yes: my co-founder took them in my own Claude and ChatGPT on 2026-W52, between 14:51 and 22:22. Three made-up answers were recorded online: one in words in Claude, one from the screen in ChatGPT and one from the screen in Claude. What was seen is in step 22's `NOTES.md`, "Instruction 5" and "Known limits".
- **Left open for next time:** whether 2026-W52's second check ran by itself online, after its wait ended on 2 January 2027, 00:35, my time; and the same review in words in an app without screens.

## 2027-01-01: step 23, instructions 1 to 4: long work in the chat

**Tool:** Claude Code, with AI readers that could only read files and public pages. **Step:** 23

**Read first, in this order:**
1. venture/CLAUDE.md, then venture/product/CLAUDE.md
2. venture/docs/scope.md
3. venture/product/docs/architecture.md
4. venture/product/spec.md
5. The last three entries of this log
6. step-23-long-work-in-the-chat/README.md and my NOTES.md for step 22

**Goal:** a builder can start a week's check from Claude or ChatGPT, follow it there, and be told when a week needs someone.

**Done when:** the failing tests in `test/long-work/` pass, no test that passed before fails, and `npm test` and `npm run typecheck` pass.

**Out of bounds this session, unless I say yes:** any deploy; the migration on Neon's dev branch, which I run myself; a new package; live models; my tests in `test/`, except the connector's list of tools, which I said may change; and my own words.

**The plan:** from my four choices of 1 January 2027 (`venture/docs/decision-log.md`).
1. `docs/long-work.md`: the long work, the moments worth telling people about, and what can't be undone.
2. Failing tests in `test/long-work/`, my co-founder's drafts.
3. The build, in parts, with the tests run after each: the sealed states, `start_week_check`, the job's status, `get_job_status`, the question before the review page, the notices, and the person's role checked again while a week runs.
4. Migration 0006, `spec.md` section 16 and the other documents.
5. A review by AI readers who didn't write the code.

**Result:** 2 January 2027

- **Done when met?** Yes. Of the 64 tests, 51 had failed before any code; all pass now, with those added since.
- **What changed:**
  - New: `src/long-work/` (the seal, the question, the job, Tasks, Events, who asked to be told, and the sending), `src/tools/long-work.ts`, `migrations/0006_notices.sql`, `docs/long-work.md`, `test/long-work/`, `test/helpers/modern.ts`, `test/helpers/notices.ts` and `cofounder-tests/long-work-words.spec.ts`.
  - Changed: the connector (`src/mcp.ts`, `src/tools/for-people.ts`, `src/tools/index.ts`), the week's process and its records (`src/process/`, `src/week-worker.ts`, `src/ledger/records.ts`), the Queue's consumer (`src/index.ts`), the page (`src/pages/app-js.ts`, `src/pages/connect-js.ts`, `src/api.ts`), `cloudflare.config.ts` (one more Durable Object, `Subscribers`), the tool-choice eval's requests, and my co-founder's tests. My connector test changed as I had allowed.
  - Documents: `spec.md` (section 16, and dated notes in sections 6, 11 and 14), `docs/mcp-tools.md`, `docs/architecture.md`, `CLAUDE.md`, and in `venture/docs/` the decision log, `scope.md` and `data-permission.md`.
  - No step of a week's process changed its name or its order. One saves a new third value, which older saved values don't touch (`spec.md`, section 11.1).
- **The plan:** followed. Two things came in addition: the AI review of the first build found 13 faults in the code and 6 gaps in the tests, and the end-of-step review ran its three rounds. Both are in the step's `NOTES.md`.
- **Online:** nothing of this step yet. Seen there by reading only: the made-up week 2026-W52 checked itself a second time on 2 January 2027, from 00:35:52 to 00:36:33, after its wait for answers had ended, and then asked our reviewer. That was open since the session before this one. It waits for them until 3 January, 00:36, and then ends by itself.
- **Decisions:** my four choices of 1 January 2027, and three rows of 2 January with my co-founder's defaults, in `venture/docs/decision-log.md`. One of them changes an earlier choice of mine: a builder can now say "I've sent everything" in the chat too.
- **Assumptions not yet checked:** which of Tasks, forms and links the real Claude and ChatGPT say they can do, and whether their answers have the shape the tests use; that ChatGPT's address for notices proves itself as MCP's page says; and how the step runs next to the real database.
- **Tests:** everything `npm test` runs, in parts side by side: 1,329 passed, in 71 files, with 1 expected fail and 1 skipped (both step 16's, as before). The types of every part: no errors. A build of the online version, without sending it: no errors.
- **Scope or architecture touched?** Yes: step 23's four rows of 1 January and three of 2 January 2027.
- **Left open for next time:** the migration, which I run myself; then, with my yes, the upload, two more made-up weeks, and the pictures `claude.png` and `chatgpt.png`. Then "Instruction 5" in the step's notes.

## 2027-01-02: step 23, instruction 5: long work online, in Claude and ChatGPT

**Tool:** Claude Code, with Claude in Chrome for the two apps. **Step:** 23

*(Opened after the try, not before it. Its plan was agreed in that day's question dialogs, and the work went straight on from the entry above.)*

**Read first, in this order:** the files of the entry above, then MCP's pages on signing in, and Anthropic's and OpenAI's pages for makers of connectors.

**Goal:** a made-up week's check is started, followed and told about in my own Claude and ChatGPT.

**Done when:** `claude.png` and `chatgpt.png` show it, the step's `NOTES.md` says which fallback each app needed, and `npm test` and `npm run typecheck` pass.

**Out of bounds this session, unless I say yes:** each upload; a live model; a real builder's data. And nobody but me answers a question or an "Allow" that Claude shows me.

**The plan:**
1. I run migration 0006 on the online database. Then the upload.
2. Two new made-up weeks, 2026-W50 for ChatGPT and 2026-W49 for Claude, because a week's check starts only once.
3. Each app is asked to start one, and then whether it's done. The pictures.
4. What the try shows to be wrong is fixed, with a test, and goes online too.

**Result:** 2 January 2027

- **Done when met?** In ChatGPT, yes, all of it. In Claude only in part: it never showed the question, so nothing started from there. The check was started on Ledger Desk's page, and `claude.png` shows that.
- **What changed:** the sign-in (`src/auth.ts`, `src/pages/connect-js.ts`), the connector (`src/mcp.ts`, `src/tools/for-people.ts`, `src/tools/long-work.ts`), the question, the job and the notices (`src/long-work/confirm.ts`, `job.ts`, `protocol.ts` and `deliver.ts`), the list of weeks and their status (`src/process/records.ts`), the week's screen (`screens/week/WeekScreen.tsx`) and one line of the builder's page (`src/pages/app-js.ts`). Their tests: `test/long-work/confirm.spec.ts`, `events.spec.ts` and `start.spec.ts`, and `connector.spec.ts`, `week-words.spec.ts`, `long-work-words.spec.ts`, `screens/week.spec.tsx` and `screens/pages.spec.tsx` in `cofounder-tests/`. Documents: `spec.md` (sections 14 and 16), `docs/mcp-tools.md`, `docs/long-work.md`, and in `venture/docs/` the decision log, `data-permission.md` and `review-steps-00-21.md`.
- **The plan:** followed. What the try found, and what each thing changed, is in the step's `NOTES.md`, "Instruction 5". A small check of those changes the same evening found 31 more things, all small, and their fixes were the fifth upload, at 21:12.
- **Decisions:** three rows of 2 January 2027 in `venture/docs/decision-log.md`: the uploads and the try, apps that stay connected, and my co-founder's defaults after the try.
- **Assumptions not yet checked:** why Claude didn't show the question, and whether it does on the phone, in the desktop app or in another permission mode; whether Claude follows a job by itself; whether an app gives its connection back when a person disconnects it; the other three notices online; and the way in two calls, which neither app needed.
- **Tests:** everything `npm test` runs, in parts side by side, at 19:33: 1,331 passed, in 71 files, with 1 expected fail and 1 skipped (both step 16's, as before). The types of every part: no errors.
- **Scope or architecture touched?** The scope, no. The sign-in, yes: the row on apps that stay connected.
- **Left open for next time:** my own items in the step's `NOTES.md`, "Waiting for me". Online, 2026-W49 and 2026-W50 wait for answers until 4 January and then check themselves again, and 2026-W52 waits for our reviewer until 3 January, 00:36, and then ends by itself.
