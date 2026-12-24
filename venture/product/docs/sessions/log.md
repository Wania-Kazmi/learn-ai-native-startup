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
