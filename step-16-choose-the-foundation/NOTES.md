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
- **Until the worker existed,** `npm test` in the repo stopped at once with "Cannot find module" for `src/index.ts`, which `cloudflare.config.ts` names. That's expected when the tests come first.
- **Committed before any worker code:** I committed the spec, the tests, the records and the test models on 20 December 2026 (`53accf3`), before any worker code was in the repo.
- **One thing it taught us:** the first version of the kill test froze the test runner. When the test waited on a promise that the worker itself resolved, killing the worker left the test stuck. The tests now watch the model's call count, which the recorded model updates, and never wait on a promise a worker made.

## Built twice (instruction 4), 20 December 2026

- **What my co-founder built** from my committed spec and tests, after reading Pi's installed docs and the SDK's installed types. I didn't change my tests to make the code pass.
  - `src/core.ts`: what both workers share. It holds the made-up records, the tool `sum_payments`, the instructions, the turn limit and the check on figures.
  - `src/pi-worker.ts`: the worker on Pi Durable, in a Durable Object.
  - `src/sdk-worker.ts`: the same worker on the OpenAI Agents SDK, in a Durable Object. It adds no durability of its own: everything it knows is in memory.
  - `src/index.ts`: the Worker itself, with no public door.
- **Tests first.** Before writing that code, my co-founder added two test files of its own and watched them fail. Both are mine to read, and to keep or drop. My three failure tests weren't changed.
  - `test/core.spec.ts` has 64 tests: the tool's totals in exact paisa, every input it refuses, the company in a conversation's name, the instructions, and the check on figures.
  - `test/conversation.spec.ts` has 31 tests, most of them run on each worker: questions answered one after another, the turn limit, a house or category left out, the same question ID sent twice, an ID never sent, asking again after a kill, a model that fails or is busy, a wrong tool name, another company's conversation, and a conversation whose name has no company. Two are for Pi only, and one checks that both workers send the model the same words.
  - 17 of the core tests and 21 of the conversation tests came after the review below, each written and failing before its fix.
- **Result:** `npm test` gives 123 passed, 1 expected failure (the SDK's kill test) and 1 skipped (Pi's "as it happened" test). Three full runs after the review all gave the same result, with no stray errors. `npm run typecheck` passes.
- **Broken on purpose, 24 ways:** my co-founder broke the real code 24 ways, 8 before the review and 16 after it, and each time the test meant to catch the break failed.
  - One break wasn't caught at first: going back to Pi's default for a question queued behind a failed one. In the test, the second question reached the worker after the first had already failed, so it never waited in the queue.
  - The test now holds the first question at its first model call until the second one is waiting.
- **What each did after the kill** (test 3, as the test printed it):
  - **Pi Durable:** `{"status":"done","text":"House 2 spent Rs 187,500.00 on cement and steel from 1 to 30 November 2026, in 3 payments.","figuresChecked":true,"toolTotals":["187500.00"]}`. The model was called 3 times, 2 of them before the kill. The third call was sent the same conversation as the second. So Pi went on from where it stopped: the question wasn't asked again, and the model got the tool's result once.
  - **OpenAI Agents SDK:** `{"status":"unknown"}`. The model was called 2 times, both before the kill. The question, the tool's result and the conversation were all in memory, and the kill lost them. The worker can't even tell that the question was ever asked.
- **Two things my co-founder set that my spec doesn't mention yet.** Both are mine to keep or change, and I can add them to the spec.
  - **A turn limit.** One question may take at most 10 tool rounds, on both workers. Ten is the SDK's own default; Pi has no limit unless one is set. A question that reaches the limit ends unanswered, with reason `turn_limit`.
  - **No question left waiting.** On Pi, a question queued behind one that failed now gets its own run, as on the SDK worker. Pi's default would leave it waiting until the next question came.
- **No live model yet.** I haven't decided how the real models are reached (spec.md, section 6). Until I do, a live question ends unanswered (`no_model`) on both workers, and costs nothing.

### Reviewed after the tests passed, 20 December 2026

- **How:** seven Claude agents read the code, my spec and the libraries' installed docs, without changing anything. They listed 28 findings. My co-founder checked each one by running code: 19 were real, 4 were limits my spec already admits, 3 repeated others, and 2 were wrong. The tests for each fix came first: 23 new tests failed before any fix.
- **Fixed:**
  - The SDK worker refused a house or category left out, which my spec allows. Both workers now take one left out, or null, as all.
  - A made-up figure in bold, italics, strikethrough or code marks, the way Markdown and WhatsApp write them, or after "Rs:", got past the check. Now the check reads it.
  - In "For November 2026, PKR 187,500.00", the year was read as an amount, so a right answer was replaced. Not any more.
  - After a reset or a compaction of a long conversation, Pi said `unknown` for a question it had answered. The worker now reads Pi's whole transcript, not just what the model sees.
  - The two workers didn't send the model quite the same words: Pi wrapped the instructions in `<job>` tags, and the tool's inputs were described differently. Now the words are the same, so the golden questions compare like with like.
  - Another company's conversation was told demo-builder's houses and record dates. The instructions are now made for each company from its own records.
  - On the SDK worker, a wrong tool name ended the question, and a failure's own words, which can name a request or a key, went back as the reason. Now the model is told and goes on, as on Pi, and the reason is `model_error`.
  - The instructions asked for amounts "as the tool gives it", which has no commas, but showed `Rs 187,500.00`. Now they ask for a comma every three digits.
  - An error about a bad record would have put the record's amount in the logs. It now names the payment instead.
- **Tests added for things that already worked:** the same question ID sent while it's still being answered, the same ID asked again after a kill, and each way of writing a figure, now checked to be really read.
- **A difference for the memo, now shown by a test:** Pi asks a busy model service again, up to three times, after a wait that starts at two seconds. The SDK worker never does: the SDK asks again only when told to. A live run would count that against the SDK, though it's a setting, not the foundation.
- **Mine to decide, since my spec doesn't say yet:**
  - When the check replaces a reply, the model's own copy of the conversation keeps its reply, unchecked figure and all. It may build on that figure next time.
  - A question that fails leaves nothing in the SDK worker's conversation, while Pi keeps what was done.
  - Some ways of writing money aren't read at all, so a made-up figure written that way gets through: "2.5 lakh rupees", "250k", amounts in words, Urdu digits, "rupay". One option is to replace any reply with a rupee word the check can't tie to a number it read.
  - If the model repeats a figure from my question ("did we pay Rs 90,000?"), the reply is replaced, even when it's right. Letting such figures through would also let the model confirm a wrong one.
  - `ask` and `result` throw an error for a conversation whose name has no company. My spec lists only their answers.
  - Pi sets a conversation's model and turn limit when the conversation starts. A switch to the economy model (instruction 5) made through Pi's defaults reaches new conversations only.
  - My records hold only amounts ending in .00 or .50, which floating point stores exactly, so the paisa test can't prove the adding is done in paisa. Two records such as 0.10 and 0.20 would.

## Waiting for my OK

- Each paid run: the workers on a real model, and the Promptfoo eval. Each is asked separately, with its cost.

## Still to do

- [x] Instruction 2: set up once
- [x] Instruction 3: the spec and three failure tests, committed before any code (`53accf3`)
- [x] Instruction 4: built twice, with the kill test on both (my commit still to do)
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
