# Step 16: Choose the Foundation

The MVP stage starts with a choice you will live with for years: what your AI Workers run on. Part IV of the book weighs the foundations. Claude Managed Agents rents you a complete hosted harness. The open stack (Pi Durable in Cloudflare Durable Objects, with Workflows and Neon) is cheaper per job and lets you use any model, but you run more of it yourself, and the OpenAI Agents SDK is the fair open alternative. In this step you do Part IV's one-time setup, then build one small worker for your venture with one read-only tool on the two open harnesses (Pi Durable and the OpenAI Agents SDK), price the same job on Claude Managed Agents from its published rates, kill each one mid-run, move one to an economy model and score it, and write a foundation memo priced with your own numbers from step 13.

> 🚀 **For your venture:** a bookkeeping firm closes many small months, so a cent saved per transaction is a real margin. For Ledger Desk the open stack is the book's default, but the memo, not the book, decides: if your numbers say rent, rent.

> ✨ **Your Universal AI Application:** your product reaches customers two ways, as a standalone AI Worker that does the work and as a connector and apps inside Claude and ChatGPT. The foundation you choose here runs both, so price it for both. See [where this fits in the architecture](../docs/universal-ai-application.md#the-architecture).

**Time:** about 8 hours.

## Learn first

- [Chapter 32. Choosing the Foundation](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/overview/), all of it, above all [32.1 The foundation, not the platform](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-foundation-not-the-platform/), [32.2 Claude Managed Agents first](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/claude-managed-agents-first/), [32.5 Why this open stack](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/why-this-open-stack/), [32.6 The fair alternative: the OpenAI Agents SDK](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-fair-alternative/), [32.7 When each foundation fits](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/when-each-fits/) and [32.8 Set up once, and build with Claude Code](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/set-up-once-with-claude-code/).
- [Lab 32: One worker, two foundations, one memo](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/lab/). The book's version of this step, on its AP worker.
- [Chapter 23. Hosted agents](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/overview/). The Claude Managed Agents side of the comparison, from zero.
- [Chapter 22. Agent SDKs](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/overview/) and [22.9 What an SDK still leaves to you](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/what-an-sdk-still-leaves-to-you/). What the OpenAI Agents SDK gives you, and what it doesn't.

**Official docs:**

- [Pi harness on Cloudflare](https://developers.cloudflare.com/agents/harnesses/pi/). Pi Durable in a Durable Object.
- [Claude Managed Agents](https://platform.claude.com/docs/en/managed-agents/overview). The hosted alternative.
- [OpenAI Agents SDK (TypeScript)](https://openai.github.io/openai-agents-js/). The SDK in the fair comparison.
- [Cloudflare: Vitest integration](https://developers.cloudflare.com/workers/testing/vitest-integration/). Tests that run inside the Workers runtime, Durable Objects included.

## Why this step matters

A foundation chosen by habit costs you twice: once in the bill, every month, and again when you move. Building the same small worker twice, crashing both, and pricing both with your own job mix is a day's work that tells you, with numbers, what each choice costs your company.

## Why this technology for a startup: a harness and a durable home for it

- **What it is.** A harness runs the agent loop for you: model calls, tools, context and session state. Pi Durable is an open-source harness whose every turn is saved in a Durable Object, so a worker survives a crash and picks up where it stopped. Claude Managed Agents hosts a harness and its sessions for you.
- **Why a founder uses it.** You need workers that don't lose work when something fails, and that cost as little as possible per job.
- **What it solves.** Crashes mid-job, double side effects, and lock-in to one model's prices.
- **Alternatives.** Claude Managed Agents (least to run, Claude only, priced per session hour and tokens), or the OpenAI Agents SDK in a Durable Object (fair, but you add durability yourself).

**In the Agent Factory Stack.** The open stack is this academy's reference stack from step 18 on.

> 🧭 **The reference stack and your stack.** The academy teaches on one **reference stack** (the open stack: Pi Durable, Cloudflare Workflows and Neon), so every learner gets the same prompts, tests and grading. Your memo chooses your **production stack**. If it chooses Claude Managed Agents or the OpenAI Agents SDK, you may build on that instead: from step 18 on, ask your AI to do each step's work on your chosen foundation, and keep the step's tests (a crash after a side effect, two messages at once, a wait for a person that costs nothing, one company per call). Graders grade the behaviour the tests prove and your reasoning in the memo, never the library, and a well-argued choice of either foundation passes.

## What you will learn

- Do Part IV's one-time setup, with versions pinned and a `CLAUDE.md` that stops Claude Code or Codex guessing APIs
- Build one worker on two foundations from one spec
- Kill a worker mid-run and see what each foundation does
- Move a worker to an economy model and score it on golden questions
- Price both foundations with your own job mix

## What you will build

`venture/product/`, the one codebase your company will run, starting with:

- Part IV's setup: Cloudflare (with its billing notification from step 5), the Cloudflare CLI (`cf`), a Neon project for the company with `production` and `dev` branches, Node 24, and `venture/product/CLAUDE.md` pinning `agents` 0.35.x, `@earendil-works/pi-durable` 1.8.x and `@earendil-works/pi-ai` 1.8.x, and telling Claude Code or Codex to read the installed Pi Durable docs before using any API.
- `spec.md` for one small worker for your venture with **one read-only tool** (for Ledger Desk: answer "what did this shop spend on supplies last month?" from made-up records), and its failure tests.
- The worker built twice, in Durable Objects: on Pi Durable, and on the OpenAI Agents SDK. Each killed mid-run in a test, with what happened recorded.
- The Pi worker moved to an economy model through its model setting, scored on five golden questions from step 6's method.
- `venture/docs/foundation-memo.md`: cost per job on each foundation with your step 13 job mix (Pi Durable and the OpenAI Agents SDK measured, Claude Managed Agents priced from its published session and token rates), what each crash did, the economy model's score, your choice, and what would change it.

## Key concepts

- **Harness**: The code that runs the agent loop, tools and session for you.
- **Durable**: Saved as it goes, so a crash doesn't lose work.
- **Foundation**: What your workers run on; not yet the platform that manages them (step 29).
- **Economy model**: A cheaper model that may be good enough for some jobs.
- **Version pin**: An exact version range, so an update can't change your worker without your knowing.

## Outline

1. Set up once
2. One spec, one read-only tool
3. On Pi Durable
4. On the OpenAI Agents SDK
5. Kill both
6. An economy model, scored
7. The memo

## Prerequisites

- [Step 15](../step-15-the-idea-gate/), with a decision to proceed or to start as a service first
- Your step 13 cost model and step 6 eval method
- Retake [Step 00](../step-00-readiness-check/)'s tests 1, 2 and 4 (direct Claude Code or Codex from a spec, read a short TypeScript file, deploy a Worker that reads Neon). If one fails, repeat that toolkit step first: from here on you must be able to check the code Claude writes

## Build it with Claude Code or Codex

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** From this step on, use Part IV's build method: you write the spec and failure tests, Claude Code or Codex writes the code, you review with the chapter's checklist.

> 🦄 **One human and AI: the three roles Claude Code or Codex plays in this step.** As your **co-founder**, it challenges your foundation choice on cost and lock-in. As your **developer**, it builds the slice twice, tests both and writes the comparison. As your **domain expert**, it says which parts of the work need the stronger model. Its domain knowledge is a draft, not evidence: a qualified professional checks anything a customer relies on.

> 🔁 **Building with Codex?** This step's book lessons are written for Claude Code. [This table](../docs/panaversity-ai-method.md#if-you-build-with-codex) maps each Claude Code setting they use to its Codex equivalent.

**1. Start a new session for this step.** Open your local `learn-ai-native-startup` folder in Claude Code (the **Code** tab of Claude Desktop) or in Codex (the Codex app), start a new session for step 16, and write your "Done when" sentence at the top of `step-16-choose-the-foundation/NOTES.md`.

```text
You are my co-founder for this step. Read AGENTS.md, step-16-choose-the-foundation/README.md, venture/CLAUDE.md and my NOTES.md from the previous step. Tell me in a few lines what this step asks of me and of you, what you need from me first, and which commands you will need my permission to run. Don't change any files yet.
```

**2. Set up once.**

```text
Read book lesson 32.8. Set up venture/product/ as in its setup section: TypeScript strict, Node 24, the Cloudflare CLI (cf 1.0) with a typed cloudflare.config.ts in place of the lesson's wrangler.jsonc (Durable Objects declared with exports.durableObject), Vitest with Cloudflare's Workers pool (so tests run in the Workers runtime), Promptfoo for evals, and these versions: agents 0.35.x, @earendil-works/pi-durable 1.8.x, @earendil-works/pi-ai 1.8.x and @openai/agents 0.23.x. If the lesson still shows older versions (agents 0.34.x with Pi 1.6.x, or @openai/agents 0.22.x), use these: agents 0.35 is the first release that supports Pi 1.8. Write venture/product/CLAUDE.md with those pins and the rules: read node_modules/@earendil-works/pi-durable/README.md before using any Pi API, never guess an API, tools with side effects save their idempotency key with api.memo() first, keys never go in files. Also write a one-line venture/product/AGENTS.md telling Codex to read and follow venture/product/CLAUDE.md. Create a Neon project for my company with production and dev branches, and put the dev connection string in .dev.vars only. Ask me before creating any cloud resource.
```

> 📌 **Versions, checked 7 December 2026.** Pi Durable 1.8.0 (3 December) is the latest, and Cloudflare's `agents` 0.35.0 (4 December) is the first release that supports it; `agents` 0.34.x supports Pi 1.6 only, so move both together. The OpenAI Agents SDK you compare it with is at 0.23.1 (1 December), a release of fixes over 0.22. If you already built on Pi 1.6.x, upgrade on a branch and a dev Durable Object first: Pi 1.8's SQLite storage migrates its stored data to a new schema the first time it opens, and there is no way back. Pi's own docs are the installed `README.md` and the normative spec, [`docs/spec.md`](https://github.com/earendil-works/pi/blob/main/packages/durable/docs/spec.md). Pi names a repeated submission's key `requestId`; Cloudflare's Pi harness calls the same idea `operationId`.

**3. Write the spec and tests yourself.** Write `venture/product/spec.md` for one small worker with one read-only tool, and three failure tests (it answers from the tool, it refuses a question outside its job, it survives being killed mid-run). Commit them before any code.

**4. Build it twice.**

```text
Read venture/product/spec.md and the tests, and Lab 32's tasks. Build the worker on Pi Durable in a Durable Object, in src/pi-worker.ts, until the tests pass. Then, from the same spec, build src/sdk-worker.ts on @openai/agents in a Durable Object, adding no durability of your own. Run the same tests on both, including the kill test, and show me what each did after the kill. Use made-up data only.
```

**5. Try an economy model.**

```text
Move the Pi worker to an economy model through its model setting only. Score both models side by side in Promptfoo on five golden questions written in the style of step 6, with code checks first. Record each one's score and cost per job.
```

**6. Write the memo.**

```text
Help me write venture/docs/foundation-memo.md: the cost per job on Pi Durable, the SDK and Claude Managed Agents, priced with my job mix from venture/toolkit/cost-model/ and today's published prices (with the date); what each crash did; the economy model's score; my choice; and what would change it. Use book lessons 32.3, 32.4 and 32.7. Mark every number as measured or estimated.
```

**7. Review with the checklist.** Read [33.8 When Claude Code gets it wrong](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/when-claude-code-gets-it-wrong/) and check your code against its review checklist yourself. Write what you found in `NOTES.md`.

**8. Talk it through with your co-founder.** Debate the foundation. Claude Code or Codex is your co-founder: it asks, challenges and proposes, and you decide.

```text
Argue for the foundation my memo didn't choose, as well as you can, with our own numbers. Then tell me what result in the next three months would make us regret the choice, and suggest it as a line for the memo's 'what would change it'. Ask one question at a time, say plainly when you disagree, and don't change any files unless I ask you to. Record any decision we make in venture/docs/decision-log.md.
```

**9. Improve, check and commit.** Paste the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step) and let Claude improve the work in rounds. Then, in GitHub Desktop, read the whole diff (no secrets, no personal details, no customer data), commit it as `step-16: <what you did>`, tag it `step-16-done` in **History**, and click **Push origin**.

## Testing targets

- The same tests pass on both foundations, including the kill test (or record honestly how one failed it)
- The economy model is scored on five golden questions, with cost per job

## Practice questions

> 📝 **Practice in the PCSF-F style.** Eleven questions written like the exam's: most are short scenarios about another startup at a moment of decision, and some show an exhibit, ask for a calculation or ask for the right order. Each says how many answers to choose. Answer on your own, without AI, in under two minutes each, then check all eleven against the answers at the end. They were written for this academy, not taken from the exam, and they aren't graded. Record your score and the domains of your misses in `NOTES.md` ([step 52](../step-52-know-the-exam/) brings the scores together), and for every miss re-read the section the answer names. The [PCSF-F exam guide](../docs/pcsf-f-exam-guide.md) explains the domains.

**1.** A startup must choose what its AI Workers run on. Its jobs are long, wait days for people, and the founder wants to be free to use any model. Which foundation fits these needs best? *Choose one.*

- **A.** A plain agent loop inside each web request: requests are simple to build and easy to test
- **B.** A queue of jobs on one server, with each job's state held in the server's memory
- **C.** An open harness whose every turn is saved in durable storage, run on the startup's own cloud account
- **D.** A hosted harness tied to one model vendor; it needs the least work from the founder to run

**2.** A founder's foundation memo compares two options on features alone. What does the academy expect the memo to include? *Choose one.*

- **A.** A list of every feature each option offers, scored from one to five against the other
- **B.** Each option's cost per job and what a crash does, from the founder's own runs
- **C.** The view of a respected engineer who has run both options in production for years
- **D.** Each option's licence terms and pricing page, copied in full so nothing is missed

**3.** A founder's memo chooses a hosted managed-agent service for production, while the academy's steps teach an open reference stack. What does the academy allow? *Choose one.*

- **A.** Nothing: the product must run on the reference stack in production, so all are graded equally
- **B.** Using the service only for the demo, while the graded product stays on the reference stack
- **C.** Using the service, with the step's tests replaced by the vendor's own test reports
- **D.** Building on the chosen service with each step's tests, since grading checks behaviour, not the library

**4.** A founder kills a Pi Durable worker, running in a Cloudflare Durable Object, mid-run during a test. Which result shows the foundation is durable? *Choose one.*

- **A.** After restart, the worker continues from its last saved turn without repeating a side effect it already made
- **B.** After the restart, the worker starts the job again from the beginning and finishes it correctly
- **C.** After restart, the worker continues from its last saved turn and repeats the last tool call to be sure
- **D.** After restart, the logs show exactly where it stopped, so the founder can resume it by hand

**5.** A founder moves one Pi Durable worker to a cheaper "economy" model through its model setting, to save money. Which TWO steps make the move safe? *Choose two.*

- **A.** Switch every worker to the economy model at once, to get all the savings now
- **B.** Score the economy model on the same golden set before switching
- **C.** Compare cost per successful job, not just price per token
- **D.** Compare the economy model's public benchmark score with the bigger model's

**6.** A founder's `CLAUDE.md` pins `@earendil-works/pi-durable` to the 1.8.x range. Why? *Choose one.*

- **A.** So an update can't change the worker's behaviour without the founder knowing
- **B.** So every machine that installs the project gets exactly the same build of it
- **C.** So the host caches the library between requests and the worker starts faster
- **D.** So the version matches the one in the academy's step, which the grader requires

**7.** Exhibit: a founder's priced comparison for 1,000 jobs a month.

| Foundation | Model and runtime | Session or hosting fees | Survives a crash |
| --- | --- | --- | --- |
| Open stack | $60 | $5 | Yes |
| Hosted managed agents | $60 | $90 | Yes |
| Plain loop in a request | $60 | $0 | No |

What does the comparison support? *Choose one.*

- **A.** The plain loop for now, adding durability once the startup has paying customers
- **B.** The open stack: it is cheapest and the fees are the only cost that differs
- **C.** The hosted option; higher fees buy a more reliable service in every case that matters
- **D.** The open stack is cheapest of the options that survive a crash; hosted buys less work, at a cost

**8.** A founder asks their co-founder (the coding agent) to choose the foundation for them. What does the academy expect instead? *Choose one.*

- **A.** The founder lets two coding agents vote, and takes whichever option wins
- **B.** The founder chooses first and says why; the co-founder argues for another option
- **C.** The founder copies the choice of a well-known startup in the same market
- **D.** The co-founder chooses: it knows far more about harnesses than the founder does yet

**9.** A founder runs workers on Pi Durable in Durable Objects, and plans a control plane for later. What is the difference between a foundation and the platform that manages workers? *Choose one.*

- **A.** The foundation is the cloud account; the platform is the code deployed to it
- **B.** The foundation is for development and tests; the platform runs in production for customers
- **C.** The foundation is what each worker runs on; the platform registers, routes and governs many
- **D.** The foundation is the model the workers use; the platform is the code that calls it

**10.** Put these in order for choosing a foundation: (1) write a priced memo with the choice and why; (2) build one small worker on two harnesses; (3) kill each mid-run and record what happens; (4) price each option with your cost model's numbers. *Choose one.*

- **A.** 2, 3, 4, 1
- **B.** 4, 1, 2, 3
- **C.** 2, 4, 1, 3
- **D.** 1, 2, 3, 4

**11.** A founder builds the same small worker on Pi Durable and on the OpenAI Agents SDK to compare them. Which setup makes the comparison fair? *Choose one.*

- **A.** Each version gets the prompt and tools its framework's examples recommend, to show each at its best
- **B.** The version the founder finishes first is measured, and the other is estimated from its documentation
- **C.** Each runs on the cheapest model its framework supports, so the cost comparison reflects real budgets
- **D.** One spec, one read-only tool and the same cases for both, each crashed and priced the same way

### Answers

<details>
<summary>Open the answers only after you have answered all eleven</summary>

**1. C.** Durability, waiting cheaply and any model are what the open stack offers, at the price of running more yourself. (A) a request dies with its connection, so days-long work and crash recovery fail; (B) state in memory is lost when the server restarts, so days-long jobs fail; (D) it saves effort but gives up the free choice of model the founder wants. *Domain 4, Building Universal AI Applications (4.3 Foundation, Architecture and Scope on the Reference Stack).* Re-read: [Key concepts](#key-concepts)

**2. B.** The memo is priced with the founder's own numbers and tested with a crash. (A) the memo already compares features; it needs the founder's own cost per job and crash results; (C) experience helps, but this company's jobs need its own numbers and crash test; (D) terms matter, but the founder's own cost per job and crash runs are what the memo needs. *Domain 4, Building Universal AI Applications (4.3 Foundation, Architecture and Scope on the Reference Stack).* Re-read: [Key concepts](#key-concepts)

**3. D.** The reference stack is a default; a reasoned production choice passes if the tests do. (A) grading checks behaviour and reasoning, not the library; (B) the founder may build the product on the chosen foundation; (C) the vendor's reports don't test this product; the step's tests still prove its behaviour. *Domain 4, Building Universal AI Applications (4.3 Foundation, Architecture and Scope on the Reference Stack).* Re-read: [Key concepts](#key-concepts)

**4. A.** Durable means saved as it goes, so a crash loses no work and repeats nothing. (B) starting over can repeat side effects already made; (C) repeating a call that already ran can repeat its side effect, such as a payment; (D) logs help, but a durable foundation resumes by itself from saved state. *Domain 4, Building Universal AI Applications (4.3 Foundation, Architecture and Scope on the Reference Stack).* Re-read: [Key concepts](#key-concepts)

**5. B, C.** The same set shows whether quality holds on this work. A cheaper model that fails more can cost more per job done right. (A) one worker on trial first limits the damage if quality drops; (D) a public benchmark isn't this company's work; the golden set is. *Domain 4, Building Universal AI Applications (4.12 Running Workers as a Platform with AI Gateway).* Re-read: [Key concepts](#key-concepts)

**6. A.** A version pin keeps updates deliberate, which matters for experimental libraries. (B) the lockfile keeps installs identical; the pin limits which updates are allowed at all; (C) pinning doesn't change caching or start time; (D) graders check behaviour, not exact versions; the pin keeps updates deliberate. *Domain 4, Building Universal AI Applications (4.3 Foundation, Architecture and Scope on the Reference Stack).* Re-read: [Key concepts](#key-concepts)

**7. D.** The plain loop fails the crash test; between the durable two, the trade is cost against effort. (A) a crash after a side effect can repeat it from the first job; durability is a requirement, not a later upgrade; (B) it is the cheapest durable option, but the founder's operating time is a cost too, and hosted buys less of it; (C) reliability here is equal; the fee buys less operating work. *Domain 4, Building Universal AI Applications (4.3 Foundation, Architecture and Scope on the Reference Stack).* Re-read: [Key concepts](#key-concepts)

**8. B.** Founders make design calls; the AI challenges but never picks. (A) it hands the decision to AIs instead of the founder; (C) another company's context isn't this company's evidence; (D) knowing more doesn't make it the founder's decision. *Domain 4, Building Universal AI Applications (4.3 Foundation, Architecture and Scope on the Reference Stack).* Re-read: [Key concepts](#key-concepts)

**9. C.** The foundation runs one worker; the platform's control plane manages many. (A) both are code the founder deploys; the foundation runs one worker, the platform manages many; (B) both run in production; they do different jobs; (D) the harness runs the loop; the model is one part. *Domain 4, Building Universal AI Applications (4.3 Foundation, Architecture and Scope on the Reference Stack).* Re-read: [Key concepts](#key-concepts)

**10. A.** Build on both, crash each, price each with your numbers, then decide in the memo. (B) pricing and deciding before building anything has no runs behind it; (C) deciding before the crash test skips the evidence durability needs; (D) writing the choice first turns the tests into a formality. *Domain 4, Building Universal AI Applications (4.3 Foundation, Architecture and Scope on the Reference Stack).* Re-read: [Key concepts](#key-concepts)

**11. D.** The same work, the same failures and the same costing mean the numbers differ only by foundation. (A) different prompts and tools compare the authors, not the foundations; (B) an estimate from documentation isn't a measurement; (C) different models make the cost difference the models', not the foundations'. *Domain 4, Building Universal AI Applications (4.3 Foundation, Architecture and Scope on the Reference Stack).* Re-read: [What you will build](#what-you-will-build)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the academy repo.

- [ ] Your fork is synced with the academy repo
- [ ] This step's work is committed in `venture/`, with your notes in `step-16-choose-the-foundation/NOTES.md`
- [ ] No secrets, no real person's personal details and no customer data are committed
- [ ] `venture/product/CLAUDE.md` pins the versions and tells your AI to read the installed Pi Durable docs, and `venture/product/AGENTS.md` points Codex to it
- [ ] One spec, its failure tests committed before the code, and the worker built on two foundations
- [ ] Both workers were killed mid-run in a test, and `NOTES.md` records what each did
- [ ] `foundation-memo.md` is priced with your step 13 numbers and says what would change your choice (choosing Claude Managed Agents is allowed if the numbers say so)
- [ ] `NOTES.md` starts with your "Done when" sentence, and records what you did, your Gilsdorf grades with their evidence, and what you would do differently
- [ ] **Practice questions:** your score out of ten and the domains of any misses are in `NOTES.md`, from answering the ten questions on your own before opening the answers
- [ ] **Decision log:** this step's main decision is in `venture/docs/decision-log.md`, with the options you weighed and who decided it; the step's main decision is yours, made before your AI argued the other side
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-16-done` and pushed

## References

- [Chapter 32. Choosing the Foundation](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/overview/)
- [Lab 32](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/lab/)
- [Pi harness on Cloudflare](https://developers.cloudflare.com/agents/harnesses/pi/)

---

← [Step 15: The Idea Gate](../step-15-the-idea-gate/) · [Roadmap](../README.md#roadmap) · [Step 17: Architecture, Scope and CLAUDE.md](../step-17-architecture-scope-and-claude-md/) →
