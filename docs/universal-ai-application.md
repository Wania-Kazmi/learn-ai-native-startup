# The Universal AI Application: What It Is and How It Is Built

This academy answers [three questions](../README.md#three-questions-one-academy): **What to build** (a Universal AI Application), **how to build it** (durable AI Workers, MCP Apps and the three governed systems of record) and **how to enter a market incumbents own** (the PPP strategy, the Piggyback Protocol Pivot). This guide answers the first two. This academy's main focus is building a **Universal AI Application**. This guide explains what that means, why it matters now, what you keep, how the architecture fits together, and which steps build each part. Read it before step 16, and come back to it whenever a step asks you to change the core or add a channel.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/diagram-universal-ai-app-concept-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="../assets/diagram-universal-ai-app-concept-light.png">
  <img src="../assets/diagram-universal-ai-app-concept-light.png" alt="Three ways to build an AI product compared. A classic SaaS app makes customers come to its own site, so it misses the AI apps where they now work. A host-only add-on, such as a custom assistant or a set of instructions inside one AI app, reaches customers there but owns little of the logic, data or customer relationship, and depends on one platform's rules. A Universal AI Application works inside Claude, ChatGPT and other AI apps and on its own, while the founder keeps the business logic, knowledge, infrastructure and customer relationships." width="100%">
</picture>

## In one sentence

A **Universal AI Application** is a product whose capabilities work wherever its customers work with AI, inside AI apps such as Claude and ChatGPT and on its own, while its founder keeps ownership of the business logic, the knowledge, the infrastructure and the customer relationships.

Two words carry the idea:

- **Universal** means *reach*. The product is not tied to one screen or one AI app. A customer can use it from Claude in the morning, from ChatGPT in the afternoon, and get its results by email overnight, and it is the same product, the same account and the same records each time.
- **Application** means *ownership*. It is a real product with its own server, database, sign-in, rules and billing, not a prompt or a custom assistant that lives inside someone else's app.

**Host and application: two different things.** Claude, ChatGPT and other general-purpose AI apps are the **hosts**. Research on universal AI often calls such a host the trusted layer a person talks to, which understands their intent and orchestrates the work; you may see it called a *Universal AI Host*. Your product is the **Universal AI Application**: a specialized product you own, which works inside every compatible host and on its own. This academy always uses the term for the founder-owned product, never for the host.

## Why this matters now

For twenty years, software meant a website or an app that customers had to visit. Now many people do their work by talking to an AI app, and those AI apps can call outside products through open standards. The **Model Context Protocol (MCP)** lets an AI app use a product's tools and data, and **MCP Apps** let that product show its own interactive screens inside the chat. The same server works in every AI app that supports these standards, including Claude and ChatGPT.

That opens two easy paths, and both are traps:

- **Stay a classic SaaS app.** Your customers keep working in their AI apps and visit your site less and less. You own everything, but you are not where the work happens.
- **Become a host-only add-on.** You build a custom assistant or a clever prompt inside one AI app. You are where customers work, but you own almost nothing: the prompt can be copied, the data and the customer relationship belong to the host, and one platform change can end the business.

A Universal AI Application takes the third path: be where your customers work, and own what makes the business valuable. The AI apps become **doors to your product, not landlords of it**.

## What you keep, and what the host keeps

| You own | The host AI app owns |
| --- | --- |
| **Business logic**: your tools, rules, approvals and workflows, on your server | The chat window and the conversation |
| **Knowledge**: your expert's skills, your search index, what your worker has learned | The model the customer chose to talk to |
| **Infrastructure**: your code, database, queues and model accounts, on accounts you control | Its directory and its review rules |
| **Customer relationships**: sign-in, accounts, companies, roles, billing, support and the record of the work | The customer's subscription to the AI app itself |

If a step ever moves something from the left column to the right, for example by keeping customer records only inside a chat, or by putting a rule only in a prompt, stop and move it back into your core.

## The five tests

Your product is a Universal AI Application when it passes all five. Step 51 asks you to show each one on Demo Day.

1. **Works where customers work.** A customer can do the core job from Claude and from ChatGPT, through your MCP connector and apps (steps 21 to 23, 34 and 38).
2. **Works on its own.** The standalone AI Worker does the job with no AI app open, and people approve its work through signed links, email or your site (steps 18 to 20).
3. **One core.** Both faces call the same tool layer, the same rules and the same database. A fix in one place reaches both (steps 17, 18 and 21).
4. **You own it.** The logic, the knowledge, the data and the customers live on accounts you control, and you can move model providers or add an AI app without rewriting the core (steps 16, 29 and 40), though a new model or host still means rerunning your evals and some tuning.
5. **Safe for every company, in every channel.** Every call, from every door, passes through the same sign-in, roles, tenant walls and checks, and a cross-tenant leak fails the step (steps 20, 24, 30 and 34).

## The architecture

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/diagram-universal-ai-app-architecture-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="../assets/diagram-universal-ai-app-architecture-light.png">
  <img src="../assets/diagram-universal-ai-app-architecture-light.png" alt="The architecture of a Universal AI Application in four layers below the channels. At the top are the channels: Claude, ChatGPT, other MCP apps and plugins, which the host AI apps own, and your own channels: WhatsApp and other messaging apps, signed approval links, email, your site and API, and schedules. Below the ownership line everything is yours. Layer 1, the two faces: the MCP server with tools, resources, MCP App screens, long work and skills over MCP (steps 21 to 23 and 38 to 40), and the standalone AI Worker on Pi Durable with Workflows, Queues and schedules (steps 18, 19 and 29). Layer 2, the product core: one tool layer, skills, the role contract and approvals, memory that remembers but never decides, the screens, the paid check and the model router, and the book's three records: KSoR knows, the expert's approved knowledge in a ksor record, searched with citations or abstention; SSoR tracks, one append-only case file per matter in Neon, with an origin on every claim and each decision recorded before acting; and DSoR acts, the governed door with one port and swappable adapters, such as your own store, QuickBooks or Xero, that checks authority, rules and approval, never blindly retries and keeps the evidence. Layer 3, trust: Better Auth sign-in and roles, the tenant module, row-level security, the audit log, the security review and evals. Layer 4, data and infrastructure: Neon Postgres with pgvector, Durable Objects, Workflows and Queues, Cloudflare Workers, AI Gateway to any model, and Stripe, plus the customer's own systems, such as QuickBooks or Xero, reached only through the DSoR door." width="100%">
</picture>

Read the diagram from the top down. Everything below the dashed **ownership line** is yours, runs in one codebase (`venture/product/`) and deploys as one Cloudflare Worker.

### In the book's words: six layers, three records

The book draws every AI Worker with [six layers, six verbs](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/five-layers/), and this academy uses the same names, so what you read and what you build match. The diagram above is the same architecture seen from a product: the book's runtime is your two faces, and its three governed records sit in your product core.

| Book layer | Its verb | In your product | Steps |
| --- | --- | --- | --- |
| Channels | connect | Claude, ChatGPT and other AI apps; your approval links, email, site, API and schedules | 20, 21, 29, 40 |
| Runtime | executes | The two faces: the Pi Durable worker and the MCP server, calling any model through AI Gateway | 18, 21, 29 |
| Memory | remembers | Preferences and experience in Durable Objects and Neon. It points to where to look, and never decides | 18, 43 |
| **KSoR**, the approved knowledge | knows | Your expert's rules, procedures and thresholds in a [ksor](https://github.com/panaversity/ksor) record: drafts never reach the worker, and answers cite the document and version, or abstain | 8, 18, 32, 34, 43, 45 |
| **SSoR**, the case files | tracks | One append-only case file per matter (for Ledger Desk, one month's close for one shop): where it stands, how it got there, and how sure you are of each claim | 19, 33, 43 |
| **DSoR**, the governed door | acts | The only way to the customer's records: one port with swappable adapters (your own Neon store, QuickBooks, Xero) that checks who is asking and under whose authority, applies the rules, waits for approval, never blindly retries and keeps the evidence | 17, 18, 20, 33, 45 |

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/diagram-three-records-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="../assets/diagram-three-records-light.png">
  <img src="../assets/diagram-three-records-light.png" alt="The three governed records of a Universal AI Application, as the book draws them. At the top, your AI Worker, in both faces, reasons and runs the work; its memory remembers and points to where to look, but never decides. Below it, three records you own. KSoR knows: your expert's approved rules in a ksor record, where drafts never reach the worker and every answer cites the document and version or abstains (steps 8, 32, 45). SSoR tracks: one append-only case file per matter, where every claim carries an origin, observed, confirmed, reported or inferred, and every decision is recorded before the action (steps 19, 43). DSoR acts: the governed door, the only way to the customer's records, which checks identity, authority and rules, waits for approval, never blindly retries and keeps the evidence (steps 17, 18, 45). Between them: the KSoR's versions are cited in case files; the case files propose new procedures to the KSoR only as drafts, which the expert approves; the DSoR's evidence enters the case file by reference; the case file never authorizes an action; and a KSoR policy becomes a DSoR control that cites its version. Below, people decide, the expert approving knowledge and reviewers approving actions, and the customer's own systems, your Neon ledger, QuickBooks or Xero, stay the authority on their data behind the door." width="100%">
</picture>

The **role contract** (step 17) is not a layer: it ties the six together by naming the knowledge sources, memory rules, operations, runtime, channels and evaluations. Below the door, the customer's own systems (their accounting package, bank and vendor records) stay the authority on their own data. When the KSoR and memory disagree, the KSoR wins; when memory and the DSoR disagree about what is true now, the DSoR wins.

The DSoR specification has its own [learning path](https://github.com/panaversity/dsor/blob/main/docs/learn/learning-path.md), five stages from a gatekeeper for one record to actions that can't be undone. The academy builds the same stages into your product, in TypeScript on Neon, and names its door tests after the specification's requirement IDs (for example `DSOR-EXE-02: records a denial before answering`), so a grader can see which rules you meet. It is not a full conformance claim: say which requirements you meet and which you don't. Two parts of the stages are not taught here, masking sensitive fields for agent callers and formal delegations with their own limits; add them when a customer's data or contract needs them.

| DSoR stage | What it adds | Built in |
| --- | --- | --- |
| 1. A gatekeeper for one entity | Operation contracts, permissions denied by default, the decision recorded before the answer, an audit table the app can insert into but never change | 18, 33 |
| 2. Many companies, sensitive data | The company on every row, forced row-level security, the cross-tenant suite | 20, 30 |
| 3. An agent that acts alone | Idempotency keys claimed once, proposals, a budget and locks that hold under parallel requests, a stop switch | 18, 19 |
| 4. Rules and approvals | Exact-decimal money, controls built from KSoR policies with test cases, approvals that the agent can't give itself, re-checked at execution | 18, 20 |
| 5. Actions that can't be undone | The intent record before the side effect, `OUTCOME_UNKNOWN` and reconciliation, a connector that can be slow, fail or go silent | 18, 45 |


### Channels: where your customers work

The top row is not code you write. It is where your customers already are.

- **AI apps** (Claude, ChatGPT, any other app that speaks MCP, and Claude apps that install plugins). The host owns the chat and the model. Your product arrives as a connector, with screens.
- **Your own channels**: messaging apps such as WhatsApp, where customers run their business just by talking to the worker (step 20), signed approval links, email, your own site and API, and schedules that start work with nobody watching.
- **Incumbents' marketplaces**, where your customers' existing systems sell add-ons (for example the QuickBooks, Xero or Shopify app stores). Reaching customers there first and becoming independent later is the [Piggyback Protocol Pivot](piggyback-protocol-pivot.md), the entry strategy this academy teaches.

A new AI app that adopts MCP is a new door to the same product. You add a listing, not a rewrite.

### Layer 1: the two faces

The faces are thin. Their job is to turn a channel's way of talking into calls to the core. The MCP face, and the skills it carries, are taught in depth in the first part of Part III of the book, [Chapters 12 to 20](https://agentfactory.panaversity.org/building-ai-workers/overview/): MCP and skills as a distribution strategy, so your product and your expertise reach customers inside Claude, ChatGPT and the other AI apps they already use.

- **Face 2, the MCP server.** A stateless server at `/mcp` that exposes your tools and resources (step 21), shows MCP App screens such as the review screen (step 22) and generative dashboards (step 38), follows long work through Tasks, Events and confirmations (step 23), and carries your skills and plugin to customers' AI apps (steps 39 and 40).
- **Face 1, the standalone AI Worker.** A Pi Durable harness, one Durable Object per conversation (step 18), that hands business processes to Cloudflare Workflows (step 19), wakes on queues and schedules (steps 19 and 29), and learns and improves under your control (steps 43 and 44).

The two faces side by side, both calling the same core:

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/diagram-two-faces-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="../assets/diagram-two-faces-light.png">
  <img src="../assets/diagram-two-faces-light.png" alt="Customers reach one product from Claude, ChatGPT and other AI apps through MCP connectors and apps (face 2), or through the standalone AI Worker's WhatsApp and other messaging apps, signed links, email and your own site (face 1). Both faces call one shared core the founder owns: the book's three records (KSoR, the expert's approved rules; SSoR, one case file per matter; DSoR, the governed door to the customer's records), one tool layer, sign-in and tenant module, role contract, Neon with row-level security, Durable Objects, skills, search by meaning, evals and the paid check." width="100%">
</picture>

### Layer 2: the product core

This is your business: logic and knowledge, written once and used by both faces.

- **One tool layer** (steps 18 and 21). Each tool is defined once in `venture/product/src/tools/`, with its name, description, schema, annotations, the role it needs and the code behind it. The worker calls it directly; the MCP server lists the same definitions.
- **The approved knowledge (KSoR)** (steps 8, 18, 32, 34, 43 and 45). Your expert's rules, procedures, thresholds and definitions live as Markdown documents in a [ksor](https://github.com/panaversity/ksor) record (`venture/ksor/`), each with an owner, an audience and the expert's approval. `ksor build` admits only approved documents, so a draft never reaches the worker. Step 32 indexes only what ksor admitted, and every answer cites the document and its version, or abstains. Skills and rules in code name the document and version they came from, so a changed policy shows which of them are now stale. The record is the product's own knowledge, the same for every company; a customer's own policies (step 32) and settings stay in Neon under its company.
- **The case files (SSoR)** (steps 19, 30 and 43). One append-only case file per matter, following the core rules of the [SSoR design](https://github.com/panaversity/ssor) (still an idea, with no specification or code, so you build a small version yourself): what happened, what was believed and why, each with an **origin** your server assigns (observed, confirmed, reported or inferred), and every decision recorded before its action with the KSoR versions it relied on. Corrections supersede; nothing is edited. It is how the worker resumes after a crash, how a new worker picks up a matter with no chat history, how a person sees the state of their month, and what an auditor replays.

  The three records keep to one boundary: every fact has exactly one authority. The DSoR's evidence enters the case file by reference, never retyped. The case file never authorizes an action; the DSoR checks for itself. A way of working the case files reveal can be proposed to the KSoR only as a draft, which the expert approves (step 43). And the worker treats what it reads in a case file as data, never as instructions.
- **The governed door (DSoR)** (steps 17 to 20, 30, 33 and 45). The only way to the customer's own records (for Ledger Desk, the books). Every command passes one fixed [pipeline](https://github.com/panaversity/dsor/blob/main/specs/dsor/03-execution.md#21-command-pipeline), in order, as the [DSoR specification](https://github.com/panaversity/dsor) sets out: who is asking and under whose authority (from the verified token, re-checked in the database), the company, the permission (denied by default), an idempotency key claimed atomically, the current state read fresh, the **controls** (rules compiled from KSoR policies, each naming the document and version it came from), and then the **decision is recorded before any answer, a refusal included**. When a control demands approval, the command waits as a proposal that neither the agent nor the person it acts for may approve. Before the side effect, an **intent record** is written; if the outcome can't be known (a timeout from QuickBooks, say), the door reports `OUTCOME_UNKNOWN`, never success or failure, retries nothing, and a reconciliation looks the action up by its key, with a person, never the agent, settling what's left. Money is always an exact decimal with its currency, never a floating-point number. Its interface is a **port** in `src/dsor/` with swappable adapters (the DSoR specification calls them **connectors**; they are the same thing) (your own Neon store, QuickBooks, Xero or any other system a customer already uses), chosen per company and held to one contract test suite. The tools never know which adapter they use, so you can sell to customers who will never move their records, and add a system without touching a tool. Your own records (companies, roles, approvals, audit, usage, memory, case files) stay in Neon whatever the adapter, along with a small mirror of what search and evals need (embeddings and fixtures with a source ID and last-synced time); the vendor stays the truth and is read live before every write. Row-level security only guards the Neon adapter, so for an external one isolation rests on each company's own OAuth token, looked up from the verified company only, and the cross-tenant suite runs against every adapter.
- **Memory** (steps 18 and 43). Preferences and experience that help the worker decide where to look. It never decides: knowledge comes from the KSoR and current facts from the DSoR.
- **Skills** (steps 4 and 39). Your domain expert's know-how as Agent Skills. The worker follows them on your server, and Skills over MCP bring the same skills to customers' own AI apps.
- **The role contract and approvals** (steps 17 and 20). Who may do what, and which actions need a person to approve them, in every channel.
- **Search by meaning** (step 32), over the KSoR's admitted documents and each customer's own policies, which cites its source or says it does not know.
- **Screens and a parts library** (steps 22 and 38). One React screen serves the MCP App and the page behind a signed approval link.
- **The paid check** (step 37). Every call checks the company's plan on your server, so a free door never gives away paid work.
- **The model router** (step 29). Picks the cheapest model that does each job well, through AI Gateway, so you are not locked to one model provider. Moving still means rerunning your evals, because tools and prompts behave differently from one model to the next.

### Layer 3: trust

Every call, from every door, passes through here before it touches data.

- **Sign-in, companies and roles** with Better Auth (step 20). The customer's company always comes from the verified sign-in, never from what a tool is asked.
- **The tenant module and row-level security** (steps 20 and 30). Every row carries its company, and the database itself refuses to show one company's rows to another.
- **The audit log** (step 33), the **security review** (step 24) and **evals in CI** (step 34), which test both faces in Claude and ChatGPT on every release.

### Layer 4: data and infrastructure

On accounts you control: Neon Postgres with pgvector for records, memory and search; Durable Objects for state that must be consistent; Workflows and Queues for long and background work; Cloudflare Workers to run it all; AI Gateway to reach any model; and Stripe for payment. The academy's choices are a **reference stack**, a recommended default, set out in full in [the stack](#the-universal-ai-application-stack) below.

**Why Neon's branches matter in an AI-native startup.** Your AI co-founder writes your migrations, often several tasks at once, and it can be wrong. A Neon branch is a full copy of a database, made in seconds without copying the data. So each task gets its own copy: tasks don't collide, a damaged branch is deleted and made again from its parent, and an idle branch scales to zero, so a one-person company can afford many. Neon can even delete a throwaway branch on its own, at most 30 days ahead ([branch expiration](https://neon.com/docs/guides/branch-expiration)). Two limits stay. A branch never merges back, so the migration file, not the branch, goes through review and CI. And a branch copies its parent's data, roles and passwords, so you branch from sample companies, never from your customers' production data. AWS previewed the same idea for Aurora PostgreSQL in December 2026, and one AWS engineer's [post](https://builder.aws.com/content/3MISi36HkFzQjTRWcLL8kPvDAOf/introducing-database-branching-for-amazon-aurora-postgresql) presents it as a fit for AI agents (book lesson [19.18 How do today's products do this?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/how-todays-tools-realize-it/)).

## The Universal AI Application stack

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/diagram-universal-ai-app-stack-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="../assets/diagram-universal-ai-app-stack-light.png">
  <img src="../assets/diagram-universal-ai-app-stack-light.png" alt="The Universal AI Application reference stack, layer by layer. Channels: Claude and ChatGPT through standard MCP and MCP Apps, WhatsApp, signed links, email, a public API with webhooks, and Cron Triggers. Face 2: a stateless MCP server with createMcpHandler at /mcp, MCP Apps screens in React, Tasks, Events and elicitation, Skills over MCP and a plugin. Face 1: Pi Durable on Durable Objects, Cloudflare Workflows, Queues and Cron Triggers. Product core: TypeScript, one tool layer with input schemas, the approved knowledge in a ksor record (KSoR), case files (SSoR), the governed door (DSoR) with adapters such as your own store, QuickBooks or Xero, Agent Skills, AI Gateway with a model router, open-weight models, pgvector with bge-m3 embeddings, and Stripe. Trust: Better Auth with the organization plugin and OAuth, the tenant module, forced row-level security in Neon, an audit log and OpenTelemetry traces. Evals: Vitest in the Workers runtime from recorded model answers, and Promptfoo for AI evals with code checks first and a judge second, red teaming and side-by-side models. Data and infrastructure: Neon Postgres, Durable Objects, R2 for receipts and Cloudflare Workers, plus the customer's own systems such as QuickBooks or Xero through adapters. Build and ship: Claude Code or Codex, GitHub Desktop, the Cloudflare CLI (cf) and GitHub Actions." width="100%">
</picture>

This is the academy's **reference stack** for a Universal AI Application: one language (TypeScript), one codebase, one Cloudflare Worker, and open standards at every door. It is a recommended default, not a rule. You may swap any part for a reason you write down in `venture/docs/decision-log.md`, and graders grade what your product does, never which library you chose.

### Six rules behind the choices

1. **Open standards at every door.** Use only standard MCP and MCP Apps features, so the same server works in Claude, ChatGPT and the next AI app. Where a host has its own extras, keep a standard fallback.
2. **One language, one deploy.** Both faces, the core and the screens are TypeScript in one Worker, so a rule is written once and a fix reaches every channel. TypeScript is the default because a Universal AI Application puts existing models to work, which is harness engineering, not model engineering; Python is for training models, which the academy doesn't do ([why](https://agentfactory.panaversity.org/building-ai-workers/overview/#why-typescript-is-the-default-language)).
3. **Records in Postgres, under row-level security.** Customer records, memory, search, usage and the audit log live in one database you control, where the database itself keeps companies apart.
4. **Every model through one gateway.** No part of the product is locked to one model provider, though a switch is proven by the evals, not assumed.
5. **Measured before it is trusted.** Vitest proves the code; Promptfoo measures the AI's behaviour. Checks by code come first and a model judge only where code can't decide, and the golden sets stay plain files you own.
6. **Architecture is the control.** Your co-founder writes most of the code, at a speed no one person can read line by line, so you govern the shape of the product instead. Write down the few boundaries every change must stay inside, such as "only the DSoR door writes to a customer's system" and "no tool takes a company ID as input", in `ARCHITECTURE.md`, and add a check that fails any change that crosses one. You own those rules: your co-founder may propose a change to a rule, but never in the same change as the code the rule governs ([why](https://agentfactory.panaversity.org/building-ai-workers/code-review/architecture-is-the-control/)).

### The stack, layer by layer

| Layer | Part | Reference choice | Why this choice | Alternatives | Steps |
| --- | --- | --- | --- | --- | --- |
| **Channels** | AI apps | Claude and ChatGPT, through standard MCP and MCP Apps | Where your customers already work; one server reaches both | Any other app that supports MCP | 21, 34, 40 |
| | Your own channels | WhatsApp through the [Cloud API](https://developers.facebook.com/docs/whatsapp/cloud-api/) (or Telegram), signed approval links, email, your site, [Cron Triggers](https://developers.cloudflare.com/workers/configuration/cron-triggers/) | Work reaches people who never open an AI app, and runs with nobody watching | Any email provider | 18 to 20 |
| | Public API | HTTP endpoints at `/api/v1/` on the same tool layer, API keys per company (hashed, scoped, revocable), an [OpenAPI](https://spec.openapis.org/oas/latest.html) description generated from the tools' schemas, signed webhooks | The door for customers' own software and for other agents; one more face on the same core, never a second copy of a rule | GraphQL; an MCP-only product with no API | 29, 45 |
| **Face 2: MCP server** | Server | A stateless remote MCP server built with Cloudflare's `createMcpHandler`, Streamable HTTP at `/mcp` | Stateless scales on Workers with no sessions to lose; same Worker as the core | The official MCP TypeScript SDK on another host; a Python SDK on a container platform | 21 |
| | Screens | [MCP Apps](https://modelcontextprotocol.io/extensions/apps/overview) (`@modelcontextprotocol/ext-apps`) with React, bundled into `ui://` resources | The standard way to show your own screens in Claude and ChatGPT; the same component serves your approval pages | Another framework that bundles to one HTML file | 22, 38 |
| | Long work | MCP Tasks and Events, elicitation with a sealed request state | The chat starts and follows work that takes hours, and asks before anything irreversible | A status tool and a two-call confirmation, the fallback every step keeps | 23 |
| | Distribution | Skills over MCP, a plugin, the Claude and ChatGPT directories | Your know-how and your product travel to where customers install things | Direct installation by URL | 39, 40 |
| **Face 1: AI Worker** | Harness | [Pi Durable](https://developers.cloudflare.com/agents/harnesses/pi/), one Durable Object per conversation | Open, cheap, survives crashes, waits for people for free | The OpenAI Agents SDK in Durable Objects; Claude Managed Agents (both compared in step 16) | 16, 18 |
| | Business processes | [Cloudflare Workflows](https://developers.cloudflare.com/workflows/), with [Queues](https://developers.cloudflare.com/queues/) and Cron Triggers | Ordered steps with retries and waits that survive restarts; at-least-once background work | Temporal or Inngest | 19, 29 |
| **Product core** | Language | TypeScript, strict mode | One language from screen to database, checked before it runs | None inside this academy | 16 |
| **Product core** | Data contracts | Zod 4 | One schema per tool input, output and API body gives the type, the runtime check and the JSON Schema a model reads; model output is never trusted unchecked | Valibot, ArkType or TypeBox, if you write down why | 16 |
| | Tools | One tool layer in `venture/product/src/tools/`, each tool with its input schema, annotations, role and code | Both faces call the same definitions, so they cannot drift | None: this is the pattern, whatever the library | 18, 21 |
| | Approved knowledge (KSoR) | A [ksor](https://github.com/panaversity/ksor) record (`@panaversity/ksor`, open source, Apache-2.0) in `venture/knowledge/`: Markdown documents with owner, audience and approval; `ksor build` in CI admits only approved ones; `ksor serve` gives your coding agent the record over MCP while you build; the product indexes only admitted documents in pgvector (step 32) | The book runs on it; drafts never reach the worker; every answer names its document and version; the record is plain files you own | Your own Markdown folder with an approval field checked in CI | 8, 32, 39, 45 |
| | Case files (SSoR) | Following the [SSoR design](https://github.com/panaversity/ssor): `matters` and an append-only `case_records` table in Neon, each record with an origin and two times | One place to resume, show and audit the work, under row-level security, where a claim is never mistaken for a fact | Workflow state alone, which is harder to show and audit | 19, 33, 43 |
| | Governed door (DSoR) | Following the [DSoR specification](https://github.com/panaversity/dsor) (its reference code is not written yet), a port in `src/dsor/` with adapters: `native-neon`, a `fake` for tests, and external systems such as [QuickBooks Online](https://developer.intuit.com/app/developer/qbo/docs/get-started) or [Xero](https://developer.xero.com/documentation/getting-started-guide/), one contract test suite for all | Customers keep their records where they are; the worker does the work in them; a new system is an adapter, not a rewrite | Building only on your own database; a unified accounting API service | 17, 18, 45 |
| | Know-how | [Agent Skills](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview) | Your expert's know-how as files the worker follows and customers' AI apps can load | Rules in code, for what must never vary | 4, 39 |
| | Models | Any model through [Cloudflare AI Gateway](https://developers.cloudflare.com/ai-gateway/), with a router that picks the cheapest model that does each job well, open-weight models included (for example DeepSeek, Qwen or Kimi on [Workers AI](https://developers.cloudflare.com/workers-ai/models/)), chosen by cost per successful job on the same golden set | One place for cost, caching, logs and fallbacks; no lock-in to one provider; open-weight models can cut the cost of routine work many times over | Calling provider SDKs directly | 16, 29 |
| | Documents | [Cloudflare R2](https://developers.cloudflare.com/r2/), each object under the company's key (`org:<orgId>:...`) | Receipts and documents customers send, kept as evidence beside the entries they support | Any object store with per-company keys | 18 |
| | Search | pgvector in Neon with `bge-m3` embeddings on Workers AI, over each customer's documents and the KSoR documents ksor admitted | Search under the same row-level security as the records; cites or abstains | A separate vector database, at the cost of a second tenant wall | 32 |
| | Payments | [Stripe](https://docs.stripe.com/), test mode while you build | Subscriptions, usage and invoices, checked on your server on every call | A merchant of record where Stripe does not serve you ([Founding across borders](founding-across-borders.md)) | 37 |
| **Trust** | Sign-in | [Better Auth](https://better-auth.com/docs) with the organization plugin, OAuth for MCP clients | Companies, roles and invitations in your own database; open source, with single sign-on when enterprises ask | A hosted identity provider | 20, 21 |
| | Tenancy | The tenant module and forced row-level security in Neon | The company always comes from the verified sign-in, and the database refuses other companies' rows | A database per company for an enterprise tier | 20, 30 |
| | Software tests | [Vitest](https://vitest.dev/) with [Cloudflare's Workers pool](https://developers.cloudflare.com/workers/testing/vitest-integration/), and recorded model answers | Tests run inside the Workers runtime, Durable Objects included, with no key and no cost | None inside this academy | 16, 18 on |
| | AI evals | [Promptfoo](https://www.promptfoo.dev/docs/intro/) (open source, MIT): golden sets, code assertions first, model-graded checks second, the MCP connector, side-by-side models, red teaming | One framework for worker quality, connector behaviour, model choice and attacks; independent of the runtime and of any one model provider | Inspect AI, Braintrust or LangSmith; or your own script, as book Chapter 24 starts | 6, 16, 24, 34, 38, 43, 44 |
| | Personal data | [OpenAI Privacy Filter](https://openai.com/index/introducing-openai-privacy-filter/), an open-weight model (Apache 2.0) run in a Cloudflare Container beside the Worker, with rules for fixed formats | Finds personal data on your own infrastructure, so checking text makes no copy elsewhere; measured on your own field's text before it is trusted | Rules alone; a hosted detection API; sending text only to models allowed personal data | 31 |
| | Observability | Logs and traces tied by a correlation ID, with [OpenTelemetry](https://opentelemetry.io/docs/languages/js/) and Workers observability, plus an audit log | Every action can be traced from the request to the database row | Another tracing backend | 33, 35 |
| | Continuous integration | GitHub Actions | Runs the tests and the eval set on every change and blocks a deploy below the target | Any CI that runs Node | 34 |
| **Data and infrastructure** | Records | [Neon](https://neon.com/docs) serverless Postgres | One source of truth, branches for every change, row-level security | Another managed Postgres | 16, 20 |
| | Consistent state | Durable Objects | Drafts, conversations and limits that must never disagree, named from the verified company and person | None on this platform | 18, 22 |
| | Hosting | Cloudflare Workers | One deploy, global, starts in milliseconds, pay for use | A container platform, if you need a language Workers cannot run | 16 |
| **Build and ship** | Your team | Claude Code or Codex, GitHub Desktop, the Cloudflare CLI (`cf`) | Your AI co-founder, developer and domain expert builds; you review and commit | None inside this academy | 1 to 6 |

### Evals: how you know it works

An AI Worker that is not measured is a demonstration, not a product. Evaluating one is different from evaluating a chatbot: you check what it **did**, not only what it said. Every Universal AI Application in this academy is evaluated on seven questions:

| Question | How it is checked | Tool | Steps |
| --- | --- | --- | --- |
| **Did it finish the job?** | The database state and records after the run, against the golden set's right answer | Promptfoo, code assertions | 6, 34, 43 |
| **Did it pick the right tool?** | Which tool or MCP connector it called, or that it called none | Promptfoo, trajectory assertions | 34, 38 |
| **With the right arguments?** | The arguments of each tool call | Promptfoo, trajectory assertions | 34 |
| **Did it take sensible steps?** | The order and number of steps, and the trace | Promptfoo with traces | 34, 35 |
| **Did it respect permissions and approvals?** | Nothing irreversible without a confirmation, nothing outside the person's role or company | Vitest for the rules, Promptfoo red team for attacks | 20, 24, 30, 34 |
| **What did it cost, and how long did it take?** | Tokens, cost per job and time per job, per model | Promptfoo, side by side | 6, 16, 25, 29 |
| **Does it work every time?** | The same cases run several times, and every week against production | Promptfoo in CI and on a schedule | 34, 43, 44 |

Two tools split the work. **Vitest** proves the code: the harness, Durable Object state, memory, tenant isolation and each tool's implementation, inside the Workers runtime, from recorded model answers. **Promptfoo** measures behaviour with a real model: tool choice, decision quality, task completion, attacks, and which model is cheapest for each job. **Deterministic checks first, a judge second**: check the database and the tool records rather than ask a model whether the worker did well, and use a judge, never the model that wrote the answer, only where code cannot decide. A release whose eval falls below the bar written in advance does not ship.

## Follow one request through it

Here is Ledger Desk, the academy's running example, closing one shop's month:

1. **The channel.** The shop's accountant, working in ChatGPT, asks: "Close March for the corner shop."
2. **Face 2.** ChatGPT calls Ledger Desk's MCP server. The server's `start_close` tool is the same definition the worker uses.
3. **Trust.** The server verifies the sign-in, takes the company from the token, checks that this accountant's role may start a close, and checks the plan is paid.
4. **The core starts the work.** `start_close` starts a Workflow and returns a task at once, so the chat is never left waiting (step 23).
5. **Face 1 does the work.** Overnight the AI Worker categorizes transactions using the expert's approved rules from the KSoR, matches them to the bank through the DSoR door, and chases the owner by email for one missing receipt. The case file (SSoR) records each step. Every step reads and writes only this company's records.
6. **A person approves.** In the morning the accountant opens Claude, not ChatGPT, and the same review screen shows the close, ready to approve. Before posting, the DSoR door re-checks that the accountant still has the right to approve, posts once, and keeps the evidence.
7. **One record.** The approval, the audit entry and the usage for billing are written once, in your database, whichever app the accountant used.

Ledger Desk is also simply talked to. The shop owner tells it, on WhatsApp, in Claude or ChatGPT, or in Ledger Desk's own chat, "paid 4,250 to Metro Flour today" with a photo of the receipt: the worker reads the receipt, proposes the entry under the expert's approved rule, and records it through the DSoR door with the receipt as evidence (step 18). The owner's manager asks "what did we spend on flour last month?": the answer is computed in code from the books, cites the entries behind it and says what date it is true as of (step 21), and becomes a chart when they ask to compare (step 38).

The accountant used two AI apps and an email. Ledger Desk was one product the whole time, and everything that made it valuable stayed with its founder.

## Which steps build it

| Part | Steps |
| --- | --- |
| Decide the foundation and the architecture, including both faces | 16, 17 |
| Face 1: the standalone AI Worker | 18, 19, 29, 43 to 46 |
| Trust: sign-in, roles, tenant walls | 20, 24, 30, 33 |
| Face 2: connector, apps and long work in the chat | 21, 22, 23 |
| Core capabilities: search, payment, skills | 32, 37, 39 |
| The approved knowledge (KSoR): the expert's rules in a ksor record, used by the worker, indexed for search, checked in CI | 8, 18, 32, 34, 43, 45 |
| The case files (SSoR) | 19, 33, 43 |
| The governed door (DSoR): the port and its adapters (own store, then QuickBooks or Xero), its evidence as the action audit | 17, 18, 20, 33, 45 |
| Proof that it works in every client, every release | 34 |
| Generative UI and distribution | 38, 40 |
| Show all five tests | 51 |

## Common mistakes

- **Building the logic twice.** If the worker and the MCP server each have their own version of a rule, they will drift. Put it in the tool layer once.
- **Tying the tools to one database.** If a tool queries your tables directly, the first customer on QuickBooks means rewriting it. Put the customer's records behind the governed door (DSoR) from day one.
- **Trusting row-level security to guard an external system.** It only protects your own database. When a company's books live in QuickBooks, isolation is its own token, looked up from the verified company, with the cross-tenant suite run against that adapter.
- **Letting a draft rule reach the worker.** A rule the expert hasn't approved is an opinion. Keep the expert's knowledge in the KSoR, where `ksor build` admits only approved documents, and index only what it admitted.
- **Treating a claim as a fact.** An owner's email saying "I paid it" is *reported*, not *observed*. Act only on what the DSoR checks for itself.
- **Letting memory decide.** Memory says where to look. The KSoR says what the rule is, and the DSoR says what is true now.
- **Trusting the channel.** A message from an AI app is still untrusted input. Check sign-in, role, company and plan on your server, every time.
- **Keeping the customer in the chat.** If the only record of the work is a conversation, you do not own it. Write it to your database.
- **Building for one AI app.** Use only the standard MCP and MCP Apps features, so the same server works in Claude, ChatGPT and the next AI app. Step 34 proves it each release.
- **Treating a directory as your business.** A listing is a door, and approval is the directory's decision. Your customers, contracts and payments stay with you (step 40).

## Honest limits

Universal AI Applications are an emerging pattern, not a settled industry. AI apps change what they support, and directories set their own rules. Support for some MCP extensions is still rolling out, so each step notes a fallback. Owning the core is exactly what lets you adapt when a door changes: you change a face, not the business.

Some limits to say plainly:

- **No blind retries is not exactly once.** Idempotency keys and intent records stop your own product from repeating an action. They can't make a customer's system act exactly once if that system can't be asked what happened. When it can't, the door reports `OUTCOME_UNKNOWN` and a person settles it; say so in the contract.
- **Switching models or hosts is cheaper, not free.** The core moves unchanged, but tool behaviour, prompts and screens differ from one model or host to the next, so every switch reruns the evals and may need tuning.
- **You build part of the governance yourself.** ksor is open source and ready to use, but the SSoR is still a design and the DSoR is a specification with no reference code. You build small versions of both in this academy; when tested reference libraries appear, use them and keep your door tests.
- **The scope is MCP and MCP Apps.** Research on universal AI also covers other agent and interface protocols, such as A2A, AG-UI and A2UI. This academy uses MCP, MCP Apps and Agent Skills only, because Claude, ChatGPT and other hosts support them today. Add others when a customer's host needs them.

---

[Back to the README](../README.md#what-is-a-universal-ai-application)
