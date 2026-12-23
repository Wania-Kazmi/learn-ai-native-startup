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
