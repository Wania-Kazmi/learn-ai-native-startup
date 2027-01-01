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

- **Drafted by my co-founder, mine to read, change and commit before any code:** `venture/product/spec.md`, `test/worker.spec.ts`, the made-up records in `data/demo-builder.json` and the test models in `src/recorded.ts`. The choices still open are listed at the end of the spec. *(Since step 18, that spec is `venture/product/docs/spending-desk-spec.md`: read that file wherever these notes say `spec.md`. `venture/product/spec.md` is now the spec for one checked week.)*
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
- **No live model yet.** I haven't decided how the real models are reached (spec.md, section 6). Until I do, a live question ends unanswered (`no_model`) on both workers, and costs nothing. *(Instruction 5 changed this: both workers now reach the real models, see below.)*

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
  - Some ways of writing money aren't read at all, so a made-up figure written that way gets through: "2.5 lakh rupees", "250k", amounts in words, Urdu digits, "rupay". One option is to replace any reply with a rupee word the check can't tie to a number it read. *(31 December 2026: "2.5 lakh rupees", "Rs 250k", "rupay" and the rupee signs are read now, and so are "250,000 Rs", "Rupees 250,000", Urdu digits, other spellings such as "rupiye", and a minus sign in front of the rupee word, which got through too: `venture/product/docs/spending-desk-spec.md`, section 4, and `venture/product/cofounder-tests/figures.spec.ts`. What still gets through: a figure with no rupee word, such as "250k" alone, amounts in words, and a short form such as "2.5L rupees".)*
  - If the model repeats a figure from my question ("did we pay Rs 90,000?"), the reply is replaced, even when it's right. Letting such figures through would also let the model confirm a wrong one.
  - `ask` and `result` throw an error for a conversation whose name has no company. My spec lists only their answers.
  - Pi sets a conversation's model and turn limit when the conversation starts. A switch to the economy model (instruction 5) made through Pi's defaults reaches new conversations only.
  - My records hold only amounts ending in .00 or .50, which floating point stores exactly, so the paisa test can't prove the adding is done in paisa. Two records such as 0.10 and 0.20 would.

## The economy model on five golden questions (instruction 5), 20 December 2026

- **What I decided** (decision log, 20 December 2026):
  - the main model is Claude Haiku 5.5;
  - the economy model is DeepSeek V4.1 Flash on Workers AI, which costs three times Haiku 5.5's price per token, as I knew when I chose it *(corrected 31 December 2026: three times for tokens in, 2.4 times for tokens out. So this run can't show whether a cheaper model is good enough. Whether it also scores one, such as GLM 4.7 Flash, is mine to decide before I pay for it)*;
  - both are reached through AI Gateway, with Unified Billing;
  - the SDK worker is measured too.
- **One setting moves the Pi worker.** Each worker's model is one setting in `cloudflare.config.ts`, `PI_MODEL` or `SDK_MODEL`, and both are the main model unless changed (`src/models.ts`).
  - The eval moves the Pi worker to the economy model by starting a second local dev server with `PI_MODEL` set to it. Nothing else differs.
  - Each golden question is asked in a new conversation, so the setting reaches it: Pi fixes a conversation's model when the conversation starts (instruction 4's review).
- **The five golden questions** are in `venture/product/eval/golden/cases.jsonl`, in the style of step 6: two common, one awkward and two costly. Each line's `about` says what to look up in the records, never the answer.
  - **Every right answer is empty, for me to write** from `data/demo-builder.json`. `eval/golden/README.md` says how.
  - Until all five are written, the eval refuses to run.
  - After the review below, q01 asks about House 3's cement and steel in October and November. It used to ask my spec's worked example, whose total my spec and tests already state. The README's example total is now a made-up 12345.00, and the notes of q04 and q05 no longer hint at their answers.
- **How a run works** (`npm run eval`, in `eval/run.ts`):
  1. It refuses to start while any right answer is missing.
  2. It starts two dev servers on this Mac with `cf dev`: port 8787 runs both workers on the main model, and port 8788 runs the Pi worker on the economy model. Each has the eval's door open and its own throwaway storage.
  3. Before asking anything, it checks that each server runs the live models it should.
  4. Promptfoo asks each golden question of Pi on the main model, Pi on the economy model and the SDK worker on the main model. That's 15 jobs, each one a live model run.
  5. Code checks each answer, first and only (`eval/checks.ts`); no model judges.
     - A total must be one the tool returned, and the reply must state it.
     - `REFUSE` must be the fixed sentence, with no tool call, not even one that failed.
     - `NO_FIGURE` must give no figure next to Rs, PKR or rupees, and mustn't be the refusal. A figure written another way, such as "about 54,000", isn't read, so I read every reply in the report.
  6. It stops both servers, deletes their storage and writes `eval/report.md`. For each worker and model, the report shows:
     - its right answers, and how many runs gave no answer;
     - its cost per job and per right answer;
     - its model calls and tokens per job;
     - every answer, with the check's reason, and every reply word for word.
- **Measured or estimated.**
  - Measured: the right answers, the model calls and the tokens.
  - Estimated: every cost. It's the measured tokens at the prices published on 20 December 2026, as pi-ai's model catalog has them:
    - Claude Haiku 5.5: $0.10 in and $0.50 out, per million tokens;
    - DeepSeek V4.1 Flash: $0.30 in and $1.20 out, per million tokens.
  - The 5% Unified Billing fee isn't included.
  - **A job** is a question the worker answered. A run that ends without an answer counts as not right, and what it used still counts, so it adds to the cost per job. If the eval's door doesn't answer at all, nothing is measured for that run, and the report says so.
- **The eval's door** (`src/eval-door.ts`) is how the eval asks the workers.
  - It's shut unless a dev server opens it, and only `npm run eval` does.
  - When open, it:
    - answers only requests made to this Mac;
    - refuses any request from a web page;
    - takes questions only as JSON;
    - asks only the made-up builder.
  - A deployed Worker has no door at all until step 20's sign-in.
- **The SDK worker on a live model.** The SDK reaches models through OpenAI's own service by default. A bridge (`src/sdk-model.ts`) lets it reach the same models through pi-ai and Cloudflare instead, so both workers use each model the same way.
  - It sends each of the model's replies back to it whole, thinking included.
  - It refuses what it can't carry (pictures, handoffs, streaming) before any call is made.
  - It hands the SDK each reply as Pi takes it: all its text as one answer, and an empty reply as an empty answer. As on Pi, a tool call never runs from a reply cut off at its length limit, or when its input couldn't be read.
  - When the model sends input the tool's schema rejects, both workers tell it what was wrong. Pi names each problem. The SDK keeps the model's input out of the error by default, a privacy setting my co-founder kept, so the SDK worker says what input the tool needs.
- **Tests first.** My co-founder wrote four test files of its own and watched each fail before writing its code. My own tests weren't changed.
  - `test/eval-golden.spec.ts` (65 tests): the golden file, the code checks and the report's sums.
  - `test/eval-door.spec.ts` (30 tests): the door, and what each worker used for each job, tool calls included.
  - `test/sdk-model.spec.ts` (17 tests): the bridge and the meter.
  - `test/eval-provider.spec.ts` (14 tests): the code that asks the door for Promptfoo, and Promptfoo's check.
- **Result:** `npm test` gives 249 passed, 1 expected failure and 1 skipped, and `npm run typecheck` passes. After the review's fixes, my co-founder broke the new code 37 ways on purpose, and the tests caught all 37.
- **A practice run with no model.** In a scratch folder outside the repo, the whole flow ran against stand-in servers, with made-up practice questions rather than my golden set. It ran again after the review's fixes. The report and its sums came out right: a refusal after a failed tool call was marked not right, a run with no answer was counted as one, and a server's error page wasn't copied into the report.
  - Seven failure cases each stopped cleanly, and nothing was left running:
    - a port already in use;
    - the recorded test answers instead of the live models;
    - the wrong model;
    - a crash at start;
    - Ctrl-C during a run;
    - the Terminal window closed during a run;
    - a server that ignores the stop signal.
  - Nothing can catch a forced kill (`kill -9`). If one ever leaves a server running, the next run finds its port busy and refuses to start until it's stopped.
  - `cf dev` gets its options from Wrangler, which it runs underneath. Wrangler's own parser accepted every option the eval passes, and `--var` overrides the config's settings. On 20 December 2026 I chose to keep Wrangler as the dev server for now (decision log).
- **The live eval hasn't run yet.** It's waiting for me:
  1. I write the five right answers *(mine)*.
  2. I buy Unified Billing credits in the Cloudflare dashboard *(mine)*.
  3. I sign in to Cloudflare with `cf auth login`. If that login reaches more than one Cloudflare account, the run needs `CLOUDFLARE_ACCOUNT_ID` set to the one with my credits. An account ID isn't a secret.
  4. I OK the run. Its estimated cost is about half a US cent: 15 jobs of about two model calls each, from the instructions' real size and today's prices.
     - While it runs, the dev servers reach Cloudflare for the model calls. That may set up a short-lived link on my account, and the calls go through my account's AI Gateway.

### Reviewed after the tests passed, 20 December 2026

- **How:** Claude agents read the new code, my spec and the libraries' installed docs, without changing anything. They listed 20 findings. My co-founder checked each one by running code: 18 were real, and 2 would only matter after a future change. The tests for each fix came first, and each failed before its fix.
- **Fixed:**
  - A refusal that came after a tool call that failed passed as "no tool called", because only the tool's totals were counted. Each worker now counts every tool call the model asks for, failed ones included.
  - A run that ended with no answer was counted as a job, which made a worker that fails more often look cheaper. Now a job is an answered question.
  - On the SDK worker, an empty reply made the SDK ask the model again, and pay again, and a reply in two parts kept only its last part. Pi takes both as they are, and now so does the SDK worker.
  - On the SDK worker, input the tool's schema rejects got only "The tool failed.", while Pi tells the model what was wrong. A tool call whose input couldn't be read ran with no input, and the SDK ran the tool calls of a reply cut off at its length limit, which Pi never does. All three now match Pi.
  - In "187,500.00 PKR 999", the 999 wasn't checked. Now both numbers beside one marker are read.
  - A question that took longer than five minutes would have dropped out of the results, and its cost with it. The eval now waits for it, up to 20 minutes, without asking the model again.
  - An error page from a dev server, which can name folders on my Mac, would have been copied into the report. Now the report gives only its status.
  - Closing the Terminal window during a run left both dev servers running, with the door open. Now they stop, as on Ctrl-C, and a second Ctrl-C can't cut the cleanup short.
  - A test of a failed model call's cost didn't check the cost, and the code that asks the door for Promptfoo, and Promptfoo's check, had no tests. Both are tested now.
  - q01 repeated my spec's worked example, and the notes of q04 and q05 hinted at their answers (see above).
  - My Claude Code settings now ask me before any command that runs the eval or touches the golden answers. They aren't committed.
- **Answered, not changed:** why Wrangler shows up when every command is `cf`: `cf dev` runs it underneath. I chose to keep it for now (decision log).
- **Mine to decide:**
  - A figure written without Rs, PKR or rupees, such as "about 54,000", isn't read, so a `NO_FIGURE` question can pass with a figure in its reply. The report shows every reply word for word, so I can check.
  - A year or house number written just before PKR ("November 2026 PKR 187,500.00") counts as a figure under my spec's rule, so that reply is replaced. The instructions ask for "Rs 187,500.00", which avoids it.
  - My co-founder made the SDK worker never run a tool call from a reply cut off at its length limit, to match Pi. It's mine to keep or change.

## The memo (instruction 6), 21 December 2026

- **Drafted by my co-founder** in `venture/docs/foundation-memo.md`, with my step 13 job mix and prices it read on 21 December 2026. My choice, what it gives up, what would change it, my data rule and how much I want to run myself are left for me.
- **How it was priced.**
  - It used the cost model's own `jobCost`, so the model calls, WhatsApp and review lines match step 13 to the paisa.
  - It re-read today's pages: Anthropic's prices and Managed Agents docs; Cloudflare's prices for Workers, Durable Objects, Workers AI and Unified Billing; and the AI Gateway logging and model pages for the data question. It also re-read lessons 32.3, 32.4 and 32.7.
  - A second, separate sum checked every number, and found one rounding slip, now fixed.
  - Three reviewers then checked the memo against the step, its sources and the rule that the choice is mine. They found 35 problems, and the real ones are fixed. Among them: step 13 counts items, not model calls; I had understated what Managed Agents keeps; and the two cost gaps were measured with different yardsticks.
  - Two more reviewers checked the rewrite and found 17 more, among them that Anthropic's 30-day rule doesn't cover a Managed Agents session, and that question 4 listed my own work on Pi and the SDK but not on Managed Agents. Those are fixed too.
- **What it shows** *(estimated: my step 13 inputs are mostly guesses)*:
  - At my base guesses, a job costs about Rs 1,519 on Pi Durable or the SDK and Rs 1,520 on Claude Managed Agents. Across my guesses, Managed Agents is Rs 0.43 to Rs 2.65 a job dearer than Pi Durable inside Cloudflare's allowances, and from Rs 0.07 cheaper to Rs 2.32 dearer past them.
  - My accountant's review is Rs 1,500 of it.
  - My economy model costs Rs 11.48 a job more than Haiku 5.5.
- **What the live run adds.** The step asks for Pi Durable and the SDK to be measured: that's the eval's cost per golden question, priced from the run's measured tokens, and the economy model's score comes from the same run. The week stays estimated, because no golden question reads a receipt or categorizes a payment.
- **Three findings.**
  - These workers set no reasoning level, and DeepSeek's default is high, so its output tokens may be well above the estimate.
  - Every model call through AI Gateway is logged by default, so the data question needs my answer before any real builder's data.
  - My Haiku calls are paid through Unified Billing, on Cloudflare's credential, and the pages read don't say whether Anthropic's retention terms cover calls made that way. That needs checking before any real builder's data too.

## Waiting for my OK

- Each paid run: the workers on a real model, and the Promptfoo eval. Each is asked separately, with its cost.

## Still to do

- [x] Instruction 2: set up once
- [x] Instruction 3: the spec and three failure tests, committed before any code (`53accf3`)
- [x] Instruction 4: built twice, with the kill test on both, then reviewed and fixed (`2ebf77f`)
- [ ] Instruction 5: the economy model on five golden questions. Built and tested; the live run waits for my right answers, my credits and my OK *(the right answers are mine)*
- [ ] Instruction 6: the memo. Drafted and reviewed with today's prices on 21 December 2026; its score table fills in after the live run. My choice, what it gives up, what would change it, my data rule and how much I want to run myself are mine *(mine)*
- [ ] Instruction 7: review the code with the 33.8 checklist *(mine)*
- [ ] Instruction 8: talk it through with my co-founder *(mine)*
- [x] Instruction 9, the end-of-step rounds: my co-founder ran them with AI readers on 31 December 2026; the grades are under "Gilsdorf grades", for me to accept or change
- [ ] Instruction 9: I commit and push
- [ ] Prerequisite: retake Step 00's tests 1, 2 and 4 *(mine)*
- [ ] Practice questions: my score out of 11 and the domains I missed *(mine)*
- [ ] Decision log: the foundation, chosen by me before my co-founder argues the other side *(mine)*
- [ ] What I would do differently *(mine)*
- [ ] Reflection: what I learned, what was hard and how I got past it, what I will learn next on my own *(mine)*

## Gilsdorf grades *(mine, with evidence)*

*My co-founder's end-of-step review of 31 December 2026, for me to read and to accept or change. It ran with the review of steps 0 to 22 (`venture/docs/review-steps-00-21.md`). In each of three rounds, AI readers that could only read files graded this step, and my co-founder checked each finding against the files and fixed what was real. No person has graded it.*

| Area | Round 1 | Round 2 | Round 3 |
| --- | --- | --- | --- |
| Correctness | 8.3 | 8.9 | 9.3 |
| Safety and privacy | 9.4 | 9.5 | 9.5 |
| Clarity for a reader | 8.3 | 9.2 | 9.4 |

The last round, in the academy's words: correctness 9.3/10, safety 9.5/10, clarity 9.4/10. Each round graded the work as it stood when the round began, so what was fixed after round 3 isn't graded: the academy allows three rounds.

- **Correctness.** The memo's costs were worked out again from the tokens, the prices and the rate, and agree to the paisa. Eleven cases of the check on figures were traced by hand, and each gives what its test expects.
- **Safety.** The company comes from the object's name, never from the question, and a test tries another company. Any error but a refusal reaches the model only as "The tool failed."
- **Clarity.** These notes list what the check on figures reads, and what still gets through.
- **What held it below 9.5.** The spec said that a minus sign is always seen, and two ways of writing one weren't: both are read since round 3, each with a test that failed first. The rest is mine: my five right answers, the paid live run, the choice with its reasons, and two old comments in my own files.
