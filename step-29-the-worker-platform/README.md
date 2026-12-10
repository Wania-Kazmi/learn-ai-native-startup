# Step 29: The Worker Platform

One worker for two pilots is a product. Many workers for many companies is a platform, and it needs three jobs done above the worker. In this step you build them, from Part IV's Chapter 35: a **control plane** (a registry of workers with versioned definitions, their lifecycle, assignments routed to the right worker, and usage charged to each); a **model router** behind Cloudflare AI Gateway (a model registry with prices, limits and allowed data classes, routing by activity and data class, and fallbacks that never send data where it may not go); and **governance** (role contracts checked in code on every tool call and Workflow start). You add a context planner and a routing report. Then you open the platform's third door, a **public API** with a key per company, an OpenAPI description generated from your one tool layer, and signed webhooks, so customers' own software and other agents can use your product too. And you put an **open-weight model** on trial against the frontier model your worker uses today, on the same golden set, to find the cheapest model that does the job inside the rules.

> 🚀 **For your venture:** Ledger Desk now runs a categorizing worker, a close worker and an owner-questions worker, for many shops. Categorizing a coffee purchase can go to an economy model; anything with a bank account number stays on a model your data terms allow; and only the close worker may post entries. A bookkeeping firm's own software pulls each shop's closed month through Ledger Desk's API with its company key, and is told by a signed webhook when a month is ready. An open-weight model on Workers AI turns out to categorize as well as the frontier model for a fraction of the cost, so routine categorizing moves to it.

**Time:** about 16 hours.

## Learn first

- [Chapter 35. The Worker Platform](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/overview/), sections [35.1 Three jobs above the worker](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/three-jobs-above-the-worker/), [35.2 How today's tools realize it](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/how-today-s-tools-realize-it/), [35.3 The control plane](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/the-control-plane/), [35.4 Model routing](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/model-routing/), [35.5 The role contract in code](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/the-role-contract-in-code/) and [35.6 Context on a budget, and seeing the cost](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/context-and-cost/).
- [Lab 35: Two companies, two workers, one platform](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/lab/).
- [29.4 The binding constraint](https://agentfactory.panaversity.org/building-ai-workers/model-selection-and-cost/the-binding-constraint/), [29.7 Caching](https://agentfactory.panaversity.org/building-ai-workers/model-selection-and-cost/caching-by-how-often-content-changes/) and [26.6 Memory per person and company](https://agentfactory.panaversity.org/building-ai-workers/context-engineering/memory-outside-the-window/).

**Official docs:**

- [Cloudflare AI Gateway](https://developers.cloudflare.com/ai-gateway/) and its [providers](https://developers.cloudflare.com/ai-gateway/usage/providers/). One gateway in front of every model provider, with logs, limits and caching.
- [Workers AI models](https://developers.cloudflare.com/workers-ai/models/). Open-weight models (DeepSeek, Qwen, Kimi, Llama and others) that run on Cloudflare, so a trial needs no new data processor.
- [Promptfoo providers](https://www.promptfoo.dev/docs/providers/). Running the same golden set against several models side by side.
- [The OpenAPI Specification](https://spec.openapis.org/oas/latest.html). The standard description of an HTTP API, which developers and agents read to call yours.
- [Web Crypto in Workers](https://developers.cloudflare.com/workers/runtime-apis/web-crypto/). Hashing API keys and signing webhooks.

## Why this step matters

Without a platform, each new worker or customer is a copy of code with its own rules, and each copy drifts. With one, a new worker is a definition, a new model is a registry entry, and a rule written once is enforced everywhere. This is also where your margin is made: the router sends each piece of work to the cheapest model that does it well, inside the rules.

## Why this technology for a startup: a control plane and a model router

- **What it is.** A control plane is the registry and lifecycle of your workers and their assignments. A model router picks a model for each request by what the work is and what data it carries, through AI Gateway, which logs, limits and caches calls to any provider.
- **Why a founder uses it.** You will run more workers, for more companies, on more models, and each must stay inside its rules and its budget.
- **What it solves.** Copies that drift, model bills nobody can explain, and sensitive data sent to a model whose terms don't allow it.
- **Alternatives.** Hard-coding one model per worker (simple, costly, and stuck when prices change), or a hosted agent platform (less to build, less control over routing and data).

## What you will learn

- Register workers as versioned definitions, and create, suspend, resume and retire them
- Route assignments to the right worker, and charge usage to each
- Keep a model registry with prices, limits and allowed data classes
- Route by activity and data class, with fallbacks that respect the rules
- Check a role contract in code on every tool call and Workflow start
- Plan context per assignment, and report on routing and cost
- Open a public API with company keys, an OpenAPI description from the same tool layer, and signed webhooks
- Put an open-weight model on trial against a frontier model, and decide by cost per successful job

## What you will build

In `venture/product/`:

- **Control plane**: a `workers` registry with versioned definitions (instructions, tools, role contract, model policy); create, suspend, resume and retire; an assignment router; usage charged per worker and per company.
- **Model router**: a model registry (provider, model, prices, limits, allowed data classes such as `public`, `customer-financial`, `personal`), routes by activity and data class, all calls through your AI Gateway, and fallbacks that never send data to a model not allowed for its class.
- **Governance**: role contracts per worker in code (which tools, which processes, which data classes), checked on every tool call and every Workflow start, with a test per contract.
- **Context planner**: what each assignment loads (instructions, the company's memory, the case), within a token budget, with one correlation ID per assignment.
- **Routing report**: per week, calls and cost by worker, model, activity and data class, and every fallback taken.
- **Public API**: HTTP endpoints at `/api/v1/` that call the same tool layer as the worker and the MCP server, with the same role and tenant checks; API keys issued per company by its owner in your site, scoped to roles, stored only as hashes, shown once and revocable; a rate limit per key; an `openapi.json` generated from the tools' schemas; and signed, retried webhooks for the events customers ask for (for Ledger Desk, `close.ready`), with a test that a key for company A can never read company B.
- **Open-weight trial** (`venture/docs/model-trial.md`): one open-weight model (on Workers AI, or another provider your policy allows for the data class) run against your current frontier model on the same golden set in Promptfoo, compared on task success, tool calls, rule-following (approvals, roles, data classes), cost per **successful** job and time per job. The decision, and the router entry if you adopt it for some activities.

## Key concepts

- **Control plane**: The registry, lifecycle and routing of workers and assignments.
- **Worker definition**: A versioned description of a worker: instructions, tools, role contract and model policy.
- **Model router**: Code that picks a model per request by activity and data class.
- **Data class**: A label on data that decides which models may see it.
- **Role contract**: What a worker may do, checked in code, never left to the model.
- **Public API**: Your product's HTTP door for customers' software and other agents, described in OpenAPI and calling the same tools as the other faces.
- **API key**: A secret that identifies one company (and a role) to the API, stored only as a hash and revocable.
- **Open-weight model**: A model whose weights are published, which many providers (or you) can host, often at a much lower price.
- **Cost per successful job**: The cost of the work divided by the jobs done right; the number a cheaper model must win on.

## Outline

1. Three jobs above the worker
2. A registry of workers
3. Routing assignments
4. Models by activity and data class
5. Role contracts in code
6. Context on a budget
7. The routing report
8. A public API: the third door
9. An open-weight model on trial

## Prerequisites

- [Step 28](../step-28-pay-down-the-debt/)

## Build it with Claude Code or Codex

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** Write the role contracts and data classes yourself: they are policy, not code.

> 🦄 **One human and AI: the three roles Claude Code or Codex plays in this step.** As your **co-founder**, it asks which rule a worker must never break. As your **developer**, it builds the platform tests first. As your **domain expert**, it turns the expert's review contract into rules the platform can enforce. Its domain knowledge is a draft, not evidence: a qualified professional checks anything a customer relies on.

**1. Start a new session for this step.** Open your local `learn-ai-native-startup` folder in Claude Code (the **Code** tab of Claude Desktop) or in Codex (the Codex app), start a new session for step 29, and write your "Done when" sentence at the top of `step-29-the-worker-platform/NOTES.md`.

```text
You are my co-founder for this step. Read AGENTS.md, step-29-the-worker-platform/README.md, venture/CLAUDE.md, venture/product/CLAUDE.md and my NOTES.md from the previous step. Tell me in a few lines what this step asks of me and of you, what you need from me first, and which commands you will need my permission to run. Don't change any files yet.
```

**2. Write the policy.** In `venture/product/docs/platform-policy.md`, write yourself: each worker's job, tools and allowed data classes; your data classes; and which models each class may go to, from each provider's data terms, including whether an open-weight model may see it and on which host. Add which API scopes each role may hold, and which events a customer may subscribe to.

**3. Tests first.**

```text
Read Chapter 35 and Lab 35, and my platform-policy.md. Write failing tests: a suspended worker takes no assignments; an assignment for company A never runs on a worker instance or memory of company B; a request carrying customer-financial data never goes to a model not allowed for it, even on fallback; a worker calling a tool outside its role contract is refused in code; every assignment has one correlation ID and charges its usage to one worker and one company; an API key for company A gets nothing from company B, a revoked key is refused at once, and a key without a role's scope can't call that tool; a webhook is signed, and a retried delivery is not acted on twice. Show me them failing.
```

**4. Build the platform.**

```text
Build the control plane, the model router and governance in venture/product/ in the order Chapter 35 builds them, running the tests after each: a workers registry with versioned definitions and lifecycle; an assignment router; a model registry with prices, limits and allowed data classes; routing by activity and data class through my AI Gateway (created with npx cf ai-gateway gateways create if I don't have one yet), with fallbacks inside the policy; role contracts from platform-policy.md checked on every tool call and Workflow start; and a context planner with a token budget per assignment. Keep my existing workers working; migrate them to definitions one at a time.
```

**5. Route and report.**

```text
Add the weekly routing report: calls and cost by worker, model, activity and data class, and every fallback with its reason. Run a week of made-up work on staging and show me the report. Then propose one routing change that would cut cost without lowering quality, with the eval result that supports it. I'll decide.
```

**6. Open the public API.**

```text
Read the OpenAPI Specification and my tool layer in venture/product/src/tools/. Add HTTP endpoints at /api/v1/ that call the same tool definitions as the worker and the MCP server, through the same tenant module and role checks: never a second copy of a rule. Let a company owner create, name, scope and revoke API keys on my site (shown once, stored as a hash), add a rate limit per key, generate openapi.json from the tools' schemas, and send signed, retried webhooks for the events in platform-policy.md. Run the API tests, then show me a call with curl as a made-up company.
```

**7. Put an open-weight model on trial.**

```text
From the Workers AI model list (or another provider my platform-policy.md allows for this data class), propose two open-weight models for my routine activity [for Ledger Desk: categorizing bank lines], with their prices. I'll pick one. Then add it as a second provider in my Promptfoo golden set and run both models side by side: task success, correct tool calls, approvals and data classes respected, cost per successful job and time per job, on the held-out cases too. Draft venture/docs/model-trial.md with the results and a recommendation, but let me decide. If I adopt it, add it to the model registry for that activity only, with a fallback.
```

**8. Talk it through with your co-founder.** Defend your policy, then say what the platform lets you promise. Claude Code or Codex is your co-founder: it asks, challenges and proposes, and you decide.

```text
Argue against one choice in my platform-policy.md (which model may see which data class, or what a worker may do alone) as well as you can, with our costs and the objection a careful customer would raise. I decide whether to keep or change it. Then explain what the control plane lets us promise a customer: which model sees which data, what a worker may do alone, and who is told when it can't. Ask me to say it back in a customer's words, and correct me. Ask one question at a time, say plainly when you disagree, and don't change any files unless I ask you to. Record any decision we make in venture/docs/decision-log.md, with who decided.
```

**9. Improve, check and commit.** Paste the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step) and let Claude improve the work in rounds. Then, in GitHub Desktop, read the whole diff (no secrets, no personal details, no customer data), commit it as `step-29: <what you did>`, tag it `step-29-done` in **History**, and click **Push origin**.

## Testing targets

- The platform tests pass, including the data-class fallback test
- A week's routing report on staging
- The API tests pass, including the cross-company key test, and `openapi.json` matches the tool layer
- The open-weight trial ran on the same golden set as the current model, held-out cases included

## Practice questions

> 📝 **Practice in the PCSF-F style.** Eleven questions written like the exam's: most are short scenarios about another startup at a moment of decision, and some show an exhibit, ask for a calculation or ask for the right order. Each says how many answers to choose. Answer on your own, without AI, in under two minutes each, then check all eleven against the answers at the end. They were written for this academy, not taken from the exam, and they aren't graded. Record your score and the domains of your misses in `NOTES.md` ([step 52](../step-52-know-the-exam/) brings the scores together), and for every miss re-read the section the answer names. The [PCSF-F exam guide](../docs/pcsf-f-exam-guide.md) explains the domains.

**1.** A startup runs twelve Pi Durable workers for thirty companies, all calling models through AI Gateway. What does a control plane give it? *Choose one.*

- **A.** One model chosen automatically for every worker, so all twelve behave the same
- **B.** A registry of workers with versioned definitions, assignments and usage charged to each
- **C.** A chat interface customers use to talk to all twelve workers from one place
- **D.** An hourly backup of every company's data, kept separately for each of the thirty

**2.** A model router, sending every call through Cloudflare AI Gateway, must never send medical records to a model that may not see them. What does the router check? *Choose one.*

- **A.** Which model is cheapest at the moment the request arrives, within the quality bar
- **B.** Whether the primary model is up, falling back to any available model if it is not
- **C.** Each request's data class against the models allowed to see it, fallbacks included
- **D.** The customer's chat history, to judge from the words how sensitive the request is

**3.** A worker definition changes its tools. What does the platform keep? *Choose one.*

- **A.** Nothing; the code in the repository is the only record
- **B.** A note in the deploy log of which tools were added or removed
- **C.** Only the newest version, so the registry stays small
- **D.** The previous version, so assignments know which version ran

**4.** Where must a worker's role contract be enforced? *Choose one.*

- **A.** In code, on every tool call and workflow start
- **B.** In AI Gateway, which blocks model calls that break a role's rules
- **C.** In the worker's instructions, which the model reads first
- **D.** In a nightly job that reviews each worker's calls against its role

**5.** A founder trials an open-weight model on Workers AI against the frontier model on the same golden set. What decides which to use? *Choose one.*

- **A.** Which model scores higher on the golden set, whatever the cost
- **B.** Cost per successful job on this work
- **C.** Price per million tokens alone
- **D.** Which model has the longer support window from its provider

**6.** A startup opens a public API beside its connector. Which TWO keep it consistent and safe? *Choose two.*

- **A.** It calls the same tool layer as the connector
- **B.** It has its own copy of the business logic, tuned for developers
- **C.** It accepts the company ID as a parameter on each request
- **D.** Each company has its own revocable key, stored only as a hash

**7.** Exhibit: open-weight model trial on 100 held-out cases.

| Model | Right | Cost per job | Review per wrong job |
| --- | --- | --- | --- |
| Frontier | 94 | $0.05 | $1.50 |
| Open-weight | 90 | $0.01 | $1.50 |

Which costs less per job, including review of wrong jobs? *Choose one.*

- **A.** The open-weight model: about $0.01 per job against about $0.05 for the frontier model
- **B.** Neither: they cost the same, about $0.15 per job each, once review is counted
- **C.** The frontier model: about $0.14 per job against about $0.16 for the open-weight model
- **D.** The open-weight model: about $0.10 per job against about $0.14 for the frontier model

**8.** A public API on the startup's Worker sends events to customers' systems. How should it prove an event came from the startup? *Choose one.*

- **A.** Send events from a fixed IP address the customer can allow-list
- **B.** Send events over HTTPS, so they can't be altered on the way
- **C.** Include a fixed secret token in each event's header
- **D.** Sign each webhook, so the receiver can verify it

**9.** Why does the platform route models by activity? *Choose one.*

- **A.** Each activity needs different capability, so it gets the cheapest model that qualifies
- **B.** So customers can pick a different model for each message they send to a worker
- **C.** So the founder can drop quality checks; each model suits its activity by design
- **D.** So every activity uses the single strongest model, keeping quality the same everywhere

**10.** Put these in order for adding a worker to the platform: (1) route assignments to it; (2) register its versioned definition; (3) charge its usage to each company; (4) check its role contract on every call. *Choose one.*

- **A.** 1, 2, 4, 3
- **B.** 2, 4, 1, 3
- **C.** 2, 1, 3, 4
- **D.** 3, 2, 4, 1

**11.** A platform assembles context for each assignment. One worker's prompts have grown to include every rule, every past job and the whole customer file. What does the academy's design do? *Choose one.*

- **A.** Plans context per assignment: the rules and records it needs, within a token budget
- **B.** Moves to a model with a larger window, so all of the context still fits every time
- **C.** Caches the whole prompt, so the repeated context costs less on every later call
- **D.** Lets the worker decide each turn which records to load, with no set limit on size

### Answers

<details>
<summary>Open the answers only after you have answered all eleven</summary>

**1. B.** The control plane registers, routes and charges workers. (A) routing is one part; the plane's job is registry, versions, assignment and usage; (C) that is a face, not the control plane behind it; (D) backups matter but aren't what a control plane gives. *Domain 4, Building Universal AI Applications (4.12 Running Workers as a Platform with AI Gateway).* Re-read: [Key concepts](#key-concepts)

**2. C.** Routing by data class keeps data where it may go. (A) cost comes after the data rule, never before it; (B) a fallback must obey the same data rule; (D) guessing from words is not a rule; the data class decides. *Domain 4, Building Universal AI Applications (4.12 Running Workers as a Platform with AI Gateway).* Re-read: [Key concepts](#key-concepts)

**3. D.** Versioned definitions make changes traceable and reversible. (A) the platform records which version each assignment used; (B) a log line doesn't let assignments say which version ran, or roll back; (C) without versions nobody knows what ran. *Domain 4, Building Universal AI Applications (4.12 Running Workers as a Platform with AI Gateway).* Re-read: [Key concepts](#key-concepts)

**4. A.** Role contracts are checked in code, never left to the model. (B) the gateway sees model calls, not tool calls and workflow starts; (C) instructions ask; code enforces; (D) a nightly review finds a breach after it happened. *Domain 4, Building Universal AI Applications (4.12 Running Workers as a Platform with AI Gateway).* Re-read: [Key concepts](#key-concepts)

**5. B.** The cheaper model must win on cost per job done right. (A) the higher score may still cost more per job done right; (C) it ignores failures and their cost; (D) support matters, but cost per successful job decides here. *Domain 4, Building Universal AI Applications (4.12 Running Workers as a Platform with AI Gateway).* Re-read: [Key concepts](#key-concepts)

**6. A, D.** One tool layer means one set of rules. Keys identify the company and can be withdrawn. (B) a second copy drifts from the first; (C) the key, not a parameter, decides the company. *Domain 4, Building Universal AI Applications (4.8 The Product as an MCP Connector).* Re-read: [Key concepts](#key-concepts)

**7. C.** Frontier: $0.05 + 6/100 × $1.50 = $0.14. Open-weight: $0.01 + 10/100 × $1.50 = $0.16, so the frontier model costs less per job here. (A) it ignores the review cost of the wrong jobs; (B) the totals differ by about two cents a job; (D) it gives the open-weight model the frontier model's error rate. *Domain 4, Building Universal AI Applications (4.12 Running Workers as a Platform with AI Gateway).* Re-read: [Key concepts](#key-concepts)

**8. D.** Signed webhooks prove their origin. (A) IP addresses change and can be shared; a signature proves origin; (B) HTTPS protects the trip, not who sent it; (C) a fixed token can leak and be replayed; a signature over each event proves it. *Domain 4, Building Universal AI Applications (4.8 The Product as an MCP Connector).* Re-read: [Key concepts](#key-concepts)

**9. A.** Routing by activity matches model to job. (B) customers don't route; the platform does, by rule; (C) each route still needs its quality measured; (D) that overpays for simple activities. *Domain 4, Building Universal AI Applications (4.12 Running Workers as a Platform with AI Gateway).* Re-read: [Key concepts](#key-concepts)

**10. B.** Register it, guard it, route work to it, and charge what it uses. (A) routing work to an unregistered worker has no definition to run; (C) adding the role check last lets it run unguarded; (D) there is no usage to charge before it runs. *Domain 4, Building Universal AI Applications (4.12 Running Workers as a Platform with AI Gateway).* Re-read: [Key concepts](#key-concepts)

**11. A.** Context is planned per assignment and kept to a budget, so cost and accuracy stay under control. (B) a larger window raises cost and buries what matters; (C) caching lowers the price of a bloated prompt but keeps it bloated; (D) no limit means no budget. *Domain 4, Building Universal AI Applications (4.12 Running Workers as a Platform with AI Gateway).* Re-read: [What you will build](#what-you-will-build)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the academy repo.

- [ ] Your fork is synced with the academy repo
- [ ] This step's work is committed in `venture/`, with your notes in `step-29-the-worker-platform/NOTES.md`
- [ ] No secrets, no real person's personal details and no customer data are committed
- [ ] Workers are versioned definitions in a registry with a lifecycle, and assignments are routed and charged
- [ ] A model registry with prices, limits and data classes; all calls through AI Gateway
- [ ] Role contracts are checked in code on every tool call and Workflow start, with a test per contract
- [ ] `NOTES.md` has the routing report and the routing change you made or refused
- [ ] A public API on the same tool layer, with company API keys (hashed, scoped, revocable), an OpenAPI description and signed webhooks
- [ ] `model-trial.md` compares one open-weight model with the current one on the same golden set, by cost per successful job and rule-following, with your decision
- [ ] Tenant isolation: no assignment, context, fallback, API key or webhook crosses companies, and the data-class test proves data never reaches a model its class forbids
- [ ] `NOTES.md` starts with your "Done when" sentence, and records what you did, your Gilsdorf grades with their evidence, and what you would do differently
- [ ] **Practice questions:** your score out of ten and the domains of any misses are in `NOTES.md`, from answering the ten questions on your own before opening the answers
- [ ] **Decision log:** this step's main decision is in `venture/docs/decision-log.md`, with the options you weighed and who decided it; the step's main decision is yours, made before your AI argued the other side
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-29-done` and pushed

## References

- [Chapter 35](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/overview/)
- [Lab 35](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/lab/)
- [Cloudflare AI Gateway](https://developers.cloudflare.com/ai-gateway/)

---

← [Step 28: Pay Down the Debt](../step-28-pay-down-the-debt/) · [Roadmap](../README.md#roadmap) · [Step 30: Tenant Walls and Deletion](../step-30-tenant-walls-and-deletion/) →
