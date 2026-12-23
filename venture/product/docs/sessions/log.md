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
