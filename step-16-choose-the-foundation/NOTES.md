# Step 16: Choose the Foundation

**Done when** *(Claude's draft, mine to confirm in my own words)*: `venture/product/` is set up with the step's pinned versions and a `CLAUDE.md` that stops my AI guessing APIs. One small Ledger Desk worker, with one read-only tool that answers what a builder spent from made-up records, is built from one spec twice, each in a Durable Object: on Pi Durable and on the OpenAI Agents SDK. The same three tests ran on both, including one that kills the worker mid-run, and these notes say what each did. The Pi worker is scored on five golden questions on an economy model beside the main one, with the cost per job. `venture/docs/foundation-memo.md` prices all three foundations with my step 13 job mix, marks every number measured or estimated, and records my choice and what would change it.

## What this step asks

- **Of me:**
  - write the spec and its three failure tests myself, and commit them before any code exists (instruction 3);
  - write the right answers to the five golden questions;
  - review the code with the book's checklist (lesson 33.8);
  - choose the foundation in the memo, before my co-founder argues for the other one;
  - and do the practice questions and my reflection.
- **Of my co-founder:**
  - the one-time setup;
  - building the worker twice and running the tests;
  - the paid runs, each only with my OK;
  - the memo's numbers.

## Where it stands (20 December 2026)

- **Started before my step 15 decision.** This step's prerequisite is a decision to proceed or to start as a service first, and that decision is still mine to write in `venture/docs/idea-gate.md`. Everything here uses made-up data. If my decision is neither to proceed nor to start as a service first, this work waits or is redone.
- **Instruction 3 asks me to write the spec and tests myself.** My co-founder drafted them instead, on 19 and 20 December 2026. I made their two main choices in a question dialog. I read, change and commit them myself before any code, and the other open choices are listed at the end of the spec.
- **Versions.** The step pins `agents` 0.35.x, `@earendil-works/pi-durable` and `@earendil-works/pi-ai` 1.8.x, and `@openai/agents` 0.23.x. On 19 December 2026, npm's newest releases inside those pins are 0.35.1, 1.8.0, 1.8.0 and 0.23.2. Newer ones exist outside them (`agents` 0.37.1, Pi 1.10.0, `@openai/agents` 0.24.0), but the step hasn't checked them, so my co-founder follows the step's pins.
- **Nothing is deployed in this step.** The workers, the tests and the kill test run on my Mac in Cloudflare's local runtime. Only the live runs reach a cloud: the model's API.

## Setup (instruction 2), 19 and 20 December 2026

- **Packages installed** with my OK, at the step's pins: `agents` 0.35.1, Pi Durable, pi-ai, pi-schema and chord 1.8.0, `@openai/agents` 0.23.2, Zod 4.6.7, `cf` 1.2.0, Wrangler 4.176.0, Vitest 5.1.2 with Cloudflare's Workers pool (`@cloudflare/vitest-plugin` 1.13.0), TypeScript 5.9.3, Promptfoo 0.128.0, and Node 24's type definitions (`@types/node` 24.19.5, swapped in on 20 December 2026 so they match Node 24). npm warned that one package it pulled in is deprecated, and that four install scripts aren't allowed to run yet (esbuild, protobufjs, workerd, core-js-pure). The tests run anyway.
- **Neon project `ledger-desk`**, made with my OK by Neon's CLI, with my step 5 sign-in: Postgres 18, in the same region as step 5's project.
  - Its first branch came named `main`, so my co-founder renamed it `production` and made `dev` from it.
  - `venture/product/` is linked to `dev` in `.neon`, which is git-ignored. No connection string was written anywhere by my co-founder.
  - On 20 December 2026 I put the dev branch's connection string (`DATABASE_URL`) into `.dev.vars` myself, with Neon's CLI in my own Terminal window. Git ignores that file, and nobody opened it.
- **Files:** `venture/product/CLAUDE.md` (the pins and the rules), a one-line `AGENTS.md` for Codex, `cloudflare.config.ts` (the two Durable Objects, no public address), the TypeScript and Vitest settings, `.gitignore` and `.dev.vars.example` (names only).

## The spec and the three failure tests (instruction 3)

- **Drafted by my co-founder, mine to read, change and commit before any code:** `venture/product/spec.md`, `test/worker.spec.ts`, the made-up records in `data/demo-builder.json` and the test models in `src/recorded.ts`. The choices still open are listed at the end of the spec.
- **Two choices I made on 20 December 2026,** in a question dialog, both in the decision log:
  - the worker adds up money spent, in the eight spending categories;
  - a figure the tool didn't return for this question is replaced by the "couldn't check" sentence.
- **Reviewed before I read it, in two rounds.** Claude agents read the spec, the tests and the setup files, without changing anything: three agents listed 31 problems, then two more re-read the fixes and listed 25 smaller ones. My co-founder checked each one and fixed those that held up. For example:
  - test 3 now also checks what the model was sent after the kill, so a worker that started the question over couldn't pass;
  - test 1 has five more cases: the right total written other ways, a made-up figure with no tool call written five ways, a wrong figure after the tool, a figure from an earlier question, and a company with no records;
  - test 2 now checks the instructions without the tool list, and finds the job named apart from the refusal sentence;
  - the spec now says each worker keeps its conversation across questions, and which ways of writing a figure the check reads.
- **Checked before I commit:** my co-founder ran the tests against a throwaway worker outside the repo, only to make sure the tests themselves can run. That code isn't in the repo; the real worker is written after I commit.
  - Result: 28 passed, 1 expected failure (the SDK's kill test) and 1 skipped (Pi's "as it happened" test, which runs only for a worker that doesn't survive the kill). The type check passed too.
  - My co-founder also broke the throwaway worker eight ways on purpose. Each time, the test meant to catch it failed.
  - Pi, after the kill: it answered Rs 187,500.00, checked, with the tool's one total, after three model calls. The model was sent the same conversation again, so Pi picked the run up from where it stopped, after its retry wait of about two seconds.
  - The SDK, after the kill: `unknown`. The run was lost, and the model had been called twice.
- **Until the worker exists,** `npm test` in the repo stops at once with "Cannot find module" for `src/index.ts`, which `cloudflare.config.ts` names. That's expected when the tests come first.
- **One thing it taught us:** the first version of the kill test froze the test runner. When the test waited on a promise that the worker itself resolved, killing the worker left the test stuck. The tests now watch the model's call count, which the recorded model updates, and never wait on a promise a worker made.

## Waiting for my OK

- Each paid run: the workers on a real model, and the Promptfoo eval. Each is asked separately, with its cost.

## Still to do

- [x] Instruction 2: set up once
- [ ] Instruction 3: the spec and three failure tests, drafted; committed before any code *(mine to read, change and commit)*
- [ ] Instruction 4: build it twice, with the kill test on both
- [ ] Instruction 5: the economy model on five golden questions *(the right answers are mine)*
- [ ] Instruction 6: the memo; the choice, and what would change it, are mine
- [ ] Instruction 7: review the code with the 33.8 checklist *(mine)*
- [ ] Instruction 8: talk it through with my co-founder *(mine)*
- [ ] Instruction 9: the end-of-step rounds, then I commit and push
- [ ] Prerequisite: retake Step 00's tests 1, 2 and 4 *(mine)*
- [ ] Practice questions: my score out of 11 (the checklist says ten, but the step has eleven) and the domains I missed *(mine)*
- [ ] Decision log: the foundation, chosen by me before my co-founder argues the other side *(mine)*
- [ ] Gilsdorf grades with their evidence, and what I would do differently *(mine)*
- [ ] Reflection: what I learned, what was hard and how I got past it, what I will learn next on my own *(mine)*
