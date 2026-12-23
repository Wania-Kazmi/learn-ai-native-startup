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

## Still mine

- Confirm the "Done when" sentence in my own words.
- Write my reasons in the decision log's five step 18 rows.
- Read, change and commit the spec and its failing tests before any worker code, and tick or change the 22 open choices at the end of the spec.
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
