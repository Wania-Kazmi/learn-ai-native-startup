# AGENTS.md

Guidance for AI coding agents (Claude Code, Codex, Cursor and others) working in this repository. Read it before making changes. Where it conflicts with a direct instruction from a maintainer, the maintainer wins.

## What this repo is

**The AI-Native Founders Academy: Build a Universal AI Application, Become a One-Person Unicorn** (repo `learn-ai-native-startup`) is a structured venture-building academy for the AI Worker economy, in which a founder, or a founding pair, takes one startup through the four stages of an AI-native startup (Idea, MVP, Launch and Scale) and builds its product on the open AI Worker stack of Part IV of [The AI Agent Factory](https://agentfactory.panaversity.org/).

- **Main focus: building a Universal AI Application (Zia, 30 November 2026):** the academy's main focus is that each founder builds a **Universal AI Application**. Use this framing in the README, the About text, the hero, Step 00, the capstone and announcements: "This is not merely a program for building an AI-native startup. It teaches founders how to build companies that can participate in the emerging ecosystem of universal AI applications while retaining ownership of their business logic, knowledge, infrastructure and customer relationships." In this academy a Universal AI Application is one product with a shared core the founder owns and two faces: a standalone AI Worker and MCP Apps inside Claude, ChatGPT and other AI apps.
- **Explaining it (Zia, 30 November 2026):** `docs/universal-ai-application.md` is the in-depth guide (definition, why now, what you own versus the host, the five tests, the four-layer architecture with the ownership line and its mapping onto the book's six layers, one Ledger Desk request traced through it, the steps that build each part, common mistakes, honest limits). The README's "What is a Universal AI Application?" and "The architecture: one product, two faces, one core you own" sections summarize it with the `diagram-universal-ai-app-concept` and `diagram-universal-ai-app-architecture` images (the two-faces diagram lives in the guide and step 17), and the capstone rubric scores the five tests. Step 17 builds `venture/product/docs/architecture.md` on the four layers, and step 51 shows the five tests. Every `> ✨` callout links the guide. The guide's "The Universal AI Application stack" section (four rules, and a table of layer, part, reference choice, why, alternatives and steps, with `diagram-universal-ai-app-stack`) is the source for the README's Tech stack table, which is grouped by the same layers; change them together. Evals (Zia, 1 December 2026): **Vitest** (in the Workers runtime, from recorded model answers) proves the code and **Promptfoo** measures the AI's behaviour (golden sets as plain files the founder owns, code assertions first and a model judge second, trajectory assertions for tool choice and arguments, the MCP connector, side-by-side models, red teaming in step 24), with OpenTelemetry traces and GitHub Actions for CI; the guide's "Evals: how you know it works" table lists the seven questions every eval answers. Steps 6, 16, 24, 32, 34, 35, 38, 43 and 44 use them. The book's six layers and three records (Zia, 1 December 2026): the academy uses the book's architecture names ([4.1 Six layers, six verbs](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/five-layers/): channels connect, runtime executes, memory remembers, KSoR knows, SSoR tracks, DSoR acts) and the guide's "In the book's words" table maps the four-layer drawing onto them; keep the two consistent with the book. **KSoR**: the expert's approved rules live in a [ksor](https://github.com/panaversity/ksor) record at `venture/ksor/` (`npx @panaversity/ksor@latest init ksor`, step 8); only documents `ksor build` admitted reach the worker (step 18) or search (step 32, a read-only `knowledge_passages` table), cited by document and version; Claude never records an approval; skills name the KSoR document and version they encode (step 45). ksor is pre-1.0 and `ksor serve` runs on Node, not Workers, so the product indexes admitted documents itself and `ksor serve` is for the founder's coding agent; check ksor's `docs/status.md` before promising a feature. **SSoR**: one append-only case file per matter (`matters` and `case_records`, step 19), following the core rules of the [SSoR design](https://github.com/panaversity/ssor) (idea stage, no spec or code, so never depend on it): episodes, claims and decisions, each with an origin the server assigns (observed, confirmed, reported, inferred) and two times; corrections supersede; decisions recorded before the action with the KSoR versions relied on; DSoR evidence referenced by ID; the case file never authorizes a DSoR action; observed procedures reach the KSoR only as drafts the expert approves (step 43). **DSoR**: the governed door to the customer's own records (for Ledger Desk, the books), following the [DSoR specification](https://github.com/panaversity/dsor) v1.4.0 (only `@panaversity/dsor-spec` schemas exist; `@panaversity/dsor` is not started, so never depend on a DSoR package): every command runs the section 21 pipeline in order (identity, tenant, authority re-checked in the database, permission denied by default, idempotency claim, fresh state, controls compiled from KSoR policies, the decision recorded before any answer, refusals included, an intent record before any side effect, `OUTCOME_UNKNOWN` never reported as success or failure and settled by reconciliation, never by the agent; money as exact decimals with a currency); the guide maps DSoR's five learning-path stages to steps 18, 19, 20, 30, 33 and 45 (masking and formal delegations are not taught), and door tests are named after DSoR requirement IDs, without claiming full conformance; then calls a port in `src/dsor/` with swappable adapters (`native-neon`, `fake`, then external systems such as QuickBooks Online or Xero), chosen per company from its settings and held to one contract test suite; tools never query the database or a vendor API directly. Step 17 defines it, step 18 builds it with the native and fake adapters, step 45 builds the first external adapter in a vendor sandbox. The founder's own records (companies, roles, approvals, audit, usage, memory, case files) always stay in Neon. The README's "The three records you own" section and the guide show `diagram-three-records` (generator in the maintainers' scratch scripts, sources in `assets/src/`); the hero carries "KSoR knows · SSoR tracks · DSoR acts". Keep them, the architecture diagram and the guide's tables in step when a record's steps change. When a step that builds a layer is added, renumbered or changed, update the guide's step numbers, the architecture diagram (`assets/src/diagram-universal-ai-app-architecture-*.svg`, re-rendered at 2x) and the README's five tests together.
- **Positioning (Zia, 30 November 2026):** describe and market this program as **a structured venture-building academy for the AI Worker economy**, never merely as an AI bootcamp. Its central message (Zia, "very important"), in the title, the README, the hero, the About text, every step and the book, is that **one human and AI (Claude or ChatGPT) can build a startup**, which taken to its limit is the **one-person unicorn** ([docs/one-person-unicorn.md](docs/one-person-unicorn.md)). Present the unicorn as a direction, never a promise or a graded outcome: no solo company has yet been widely confirmed at $1 billion, and the academy never grades a valuation. **The learner's AI teammate, Claude Code (in Claude Desktop) or Codex (in the Codex app), whichever they choose, plays three roles: the founder's co-founder** (it discusses and challenges), **developer** (it does all the development, testing and deployment) **and its domain expert** (it teaches the field and drafts rules, cases and answers; either half of a founding pair can therefore start with no background in the other's field). The founder decides, approves each deploy and commits. Its domain knowledge is a draft, not evidence: a qualified professional checks and signs what customers rely on. Every step opens its build section with a `> 🦄 **One human and AI: the three roles Claude Code or Codex plays in this step.**` note naming what each role does in that step; keep it when editing a step. Its name is **The AI-Native Founders Academy: Build a Universal AI Application, Become a One-Person Unicorn** (Zia chose it on a decision card on 30 November 2026, replacing "Build a One-Person Unicorn with Claude and ChatGPT"), and it calls itself "this academy"; every entry point (the README's opening, the hero image, the repo's About text, Step 00, SUBMITTING, the guides in `docs/` and step 51) leads with the academy positioning. Its measure of success is graduates who can build sustainable AI-native companies that deliver valuable work to real customers, not certificates issued.
- **Reference stack and production stack (30 November 2026):** steps teach on the reference stack (Pi Durable, Cloudflare Workflows, Neon). A founder whose step 16 memo chooses Claude Managed Agents or the OpenAI Agents SDK may build on it, keeping each step's tests; grading checks behaviour and reasoning, never the library. Steps 18 and 19 carry a `🔁` note saying so.
- **Both faces, one core (Zia, 30 November 2026):** every learner builds both the standalone AI Worker (Pi Durable) and the MCP connectors and apps, because they overlap heavily. They share one core (sign-in and tenant module, Neon under row-level security, Workflows, Queues, Durable Objects, role contract, skills, search, evals, paid check) in one codebase and one Cloudflare Worker. Never write a step as if only one face exists, and keep the README section "One product, two faces" in sync with the steps.
- **The promise (Zia, 30 November 2026):** learners build and distribute their product through **MCP connectors and interactive apps inside Claude and ChatGPT** (steps 21, 22, 23, 34 and 38 to 40) and also as **standalone AI Workers** that do the work for customers (step 18). Both channels get real steps: the connector (21), an MCP App in the MVP (22), long work with Tasks, Events and confirmations (23), privacy filter (31), search by meaning (32), connector evals across clients (34), generative UI (38), skills over MCP (39) and the directories (40). Keep this line in the root README, and the `> ✨ **Your Universal AI Application:**` callout after the `🚀 For your venture` line in steps 00, 16, 17, 18, 20, 21, 22, 23, 32, 34, 38, 39, 40 and 51.

- **Name:** call it an **academy** ("The AI-Native Founders Academy"), never a course, workbook or lab. It is one of the Panaversity bootcamps, and the other three keep that word. "Lab" is reserved for the book's in-chapter exercises (for example Lab 33). Use "repo" only for the Git repository itself.
- **The family:** [Put AI Workers to Work: The CCAO-F Bootcamp](https://github.com/panaversity/learn-ai-at-work), [Build and Sell MCP Apps: The CCDV-F Bootcamp Part I](https://github.com/panaversity/learn-mcp), [Build and Sell Self Improving AI Workers: The CCDV-F Bootcamp Part II](https://github.com/panaversity/learn-self-improving-workers), then this one. Keep them consistent in shape and tone.
- **Self-contained.** Many learners take this as their first Panaversity bootcamp. Assume none of the other bootcamps and no prior reading: the Founder's Toolkit (steps 1 to 6) and each step teach what they use. Other bootcamps may be linked only as optional further reading. Step 00 lets graduates of the other bootcamps test out of the toolkit.
- **Certification:** the academy prepares for **Panaversity Certified Startup Founders Fundamentals (PCSF-F)**, a Panaversity certification, and for no Claude certification. PCSF-F is Panaversity's own exam (Zia, 4 December 2026: no Claude exam covers these topics), standalone with no prerequisite: 105 questions in 180 minutes (Zia, 4 December 2026: more questions so every domain is tested in depth), eight domains and 34 objectives, pass mark 72 percent (76 of 105; Zia, 4 December 2026). Domain 4, Building Universal AI Applications, carries about half the exam (52 of 105 questions; Zia, 4 December 2026) and its objectives name the reference stack (Cloudflare Workers, Durable Objects with Pi Durable, Workflows, Queues, Cron Triggers, Neon with row-level security and pgvector, Better Auth, `createMcpHandler`, MCP Apps, AI Gateway, Workers AI, R2). `docs/pcsf-f-exam-guide.md` is its study guide and blueprint, modelled on Anthropic's certification exam guides, and `docs/pcsf-f-skills-map.md` maps each objective to its steps and evidence. See **Practice questions and mock exams** below.
- **MCP and skills are core** (Zia, 30 November 2026): Agent Skills (step 4), MCP concepts (step 2), the product as an MCP connector (step 21), MCP Apps (steps 22 and 38), long work with MCP Tasks, Events and confirmations (step 23), connector evals across clients (step 34), search by meaning with pgvector (step 32), Skills over MCP (step 39), plugins and the directories (step 40), and the expert's knowledge as skills in the moat (step 45) are taught in depth, not only linked.
- **Learn by building, and by selling.** Every step ends with something the learner builds or does with real people, and can show. No step is only reading.
- **Aim: self-directed learners.** Beyond the skills and the exam, the aim is learners who take responsibility for their own learning: curious, reflective and persevering, driven by passion and purpose (the Self-Directed Learner outcome in Singapore MOE's [Desired Outcomes of Education](https://www.moe.gov.sg/education-in-sg/desired-outcomes); the book's version is [Take charge of your own learning](https://agentfactory.panaversity.org/how-to-use-this-book/#take-charge-of-your-own-learning)). Keep `docs/take-charge-of-your-own-learning.md` (the learner-facing guide, the same in all four programs apart from each one's examples) and the README's short "Take charge of your own learning" section that links it, and keep the **Reflection** item (what I learned, what was hard and how I got past it, what I will learn next on my own) as the last item before the tag in every step's submission checklist, including new steps. Write steps that leave the learner to decide, check and explain, rather than hand them a finished answer to copy.
- **Desired outcomes.** The book and all four programs share four desired outcomes, modelled on Singapore MOE's Desired Outcomes of Education: a self-directed learner, a confident AI-native professional, a builder who contributes, and a responsible steward of AI. They are in `docs/desired-outcomes.md` (with how this program builds each one and a stage table of all five stages) and, word for word, in the book's [The outcomes this book aims for](https://agentfactory.panaversity.org/how-to-use-this-book/#the-outcomes-this-book-aims-for); change them everywhere together. Every new step should serve at least one outcome, and its evidence should show it.
- **Status:** every step is ready to build, meaning its instructions are complete. It does not mean a reference implementation has been built and tested, so never claim that. **No starter or solution code**, and no "under development" or "coming soon" banners.

## Sources

- **Strategy:** Anthropic's [*The Founder's Playbook: Building an AI-Native Startup*](https://claude.com/resources/guides/the-founders-playbook-building-an-ai-native-startup). Summarize its ideas in the academy's own words, link it, quote at most a sentence or two, and never copy its exercises or tables. Its customer stories are claims, not evidence. Restate its advice on Claude surfaces in the book's terms: learners work in Claude Code in Claude Desktop, with Claude Code as their co-founder, and Cowork is part of Claude. `docs/playbook-map.md` maps the playbook to the steps.
- **Technology and economics:** the book's Part IV, Chapters 32 to 37 (`https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/`).
- **Book links.** `Learn first` links come from Part IV, from any published Part III lesson (Chapters 12 to 31, `https://agentfactory.panaversity.org/building-ai-workers/`), and from other published pages that apply (From Skills to Income, *Sell the work, not the software* and the three pages after it, How the Panaversity team works, the four-part brief and review contract pages). Each step still explains what it uses. **Never name, cite or link a chapter or part of the book beyond Part IV.** The book's planned founder material (choosing a vertical, the founding pair, the first complete slice, the sponsor and contract of success, charging for access, publishing to directories, payments from abroad, earning routes) is taught in the steps themselves (7, 8, 15, 17, 26, 37, 40 and 49). Link only to `agentfactory.panaversity.org`, **never `agentfactory1.panaversity.org`**, and check that every link loads. The book's source is the maintainers' local clone of `agentfactory-v2`.
- **Host versus application.** Claude, ChatGPT and other general-purpose AI apps are the *hosts* (research may call one a Universal AI Host). "Universal AI Application" always means the founder-owned product, never the host. Don't claim exactly-once actions or free model switching: the door never blindly retries, and a switch reruns the evals (see the guide's Honest limits).
- **Audience includes FDEs (Zia, 1 December 2026).** The academy is for AI-native startup founders, but much of it also applies to Forward Deployed Engineers who go into companies to solve problems with AI. The README's "For Forward Deployed Engineers" section (under Who it is for) maps FDE work to steps and names what is for founders only; keep it in sync when steps change. Don't rename or reposition the academy for FDEs: it stays a venture-building academy.
- **The three questions (Zia, 1 December 2026, "emphasise this extremely and in depth").** The academy answers three questions: 1. What should an AI-native startup build? A Universal AI Application. 2. How should it build it? With durable AI Workers, MCP Apps and the three governed systems of record. 3. How does a new AI-native startup enter an established market dominated by incumbents? The PPP strategy: the Piggyback Protocol Pivot. It combines product architecture, engineering methodology, entrepreneurship and competitive market-entry strategy, and the three answers together are presented as **a roadmap for AI-native startups in 2027 and beyond**. The README section "Three questions, one academy" (with `assets/diagram-three-questions-*`, generated by the maintainers' diagram script) is their home; the top callout, Step 00, both guides, the skills map and step 51 (`three-questions.md`, which opens Demo Day) point to it. Keep the three answers worded the same everywhere.
- **Entry strategy (Zia, 1 December 2026).** The Piggyback Protocol Pivot (PPP) is the academy's own market-entry strategy (Panaversity's work: never cite, credit or link a separate paper for it; integrate it as the academy's own), explained in `docs/piggyback-protocol-pivot.md`: piggyback on the platforms customers already use (AI apps' directories and incumbents' marketplaces), standardize behind one contract (the DSoR port and its adapters), pivot to independence on evidence. Step 7 records the route (piggyback first or native first), step 18 has a 🔁 note for piggyback first, step 41 counts an incumbent marketplace as a channel, step 45 sets the pivot triggers as measures with the founder's own thresholds. The pivot is optional: staying the expert-in-the-middle is a valid end state, and a customer's records never become shared knowledge (only expert-approved, de-identified KSoR drafts do). State no CAC reductions or speed-up figures as facts; learners measure their own.
- **MCP and skills as distribution (Zia, 1 December 2026).** The README bullet "MCP and skills, in depth, as a distribution strategy" names the first part of Part III, [Chapters 12 to 20](https://agentfactory.panaversity.org/building-ai-workers/overview/), as where the book teaches it in depth. Keep that pointer there, in the roadmap introduction, in the guide's Layer 1 and in the Learn first of steps 4 and 21.
- **Official docs** (Cloudflare, Neon, Better Auth, MCP, Anthropic, OpenAI, Stripe, GitHub) for what neither source covers. Prefer deep links, and check each one loads.

## Real people and evidence

- Learners work with real people from step 11 on. **Never put a real person's name, email, phone or other personal details in the repo**, and never put a customer's data in it. Interview notes are anonymized; tests use synthetic data and recorded model answers. `docs/privacy-and-evidence.md` is the learner-facing rule set.
- Prompts that touch interviews, pilots or payments remind Claude of this rule.
- Fabricated evidence (an interview, a user, a letter of intent, a pilot, a payment) fails a step outright. An honest "pivot", "adjust", "go back", "start as a service first" or "park", argued from evidence, passes a gate. Where revenue is out of reach, a signed letter of intent, a written pilot agreement or a paid pilot invoice counts, as the step says.

## How learners work

The Panaversity AI Method, local first, with a human in the loop: a fork cloned with GitHub Desktop, opened in **Claude Code in Claude Desktop** (the Code tab) **or Codex in the Codex app** (Zia, 30 November 2026: the academy supports both equally; every prompt must work in both, and neither is called the default), one session per step, least access, and Dr. Gilsdorf rounds before each commit. **The learner's AI tool is their AI co-founder** (Zia, 30 November 2026): learners use it extensively, to discuss, challenge and decide as well as to build. Every step from 2 on has a "Talk it through with your co-founder" instruction before "Improve, check and commit", with a discussion prompt for the step's most important decision (questions one at a time, role-play of a customer, investor, competitor or attacker where it helps, disagreement stated plainly, no file changes unless asked, decisions recorded in `venture/docs/decision-log.md`). Keep adding such prompts wherever a founder would benefit from thinking out loud. The co-founder never invents evidence, never contacts a real person, and never makes a decision for the founder. **The AI never commits or pushes.** Instructions live in `AGENTS.md` (read by Codex) with `CLAUDE.md` importing it (for Claude Code); the learner's `venture/CLAUDE.md` has a `venture/AGENTS.md` pointer for Codex; skills go in both `.claude/skills/` and `.agents/skills/`. The second AI review uses the other company's tool. A founding pair shares one fork; each partner works on a branch and opens a pull request inside the fork, and the fork's owner reviews and merges. The root README's "How we work" section and `docs/panaversity-ai-method.md` are the learner-facing versions; keep them in sync with the book's [How the Panaversity team works](https://agentfactory.panaversity.org/claude-and-chatgpt-2/new-way-of-working/how-the-panaversity-team-works/) page.

**The agent runs the Cloudflare CLI, the learner doesn't.** Learners never type `cf` or `wrangler` commands: prompts ask Claude Code or Codex to run them, and the learner approves each one and asks for an explanation. The exception is a secret value: the agent writes the `cf workers secrets update <NAME>` command, and the learner runs it in their own terminal and pastes the value, so no key enters a chat. `docs/cloudflare-cli-with-your-agent.md` is the learner-facing guide (agent rules for Claude Code, Codex and OpenCode, and prompts that teach each command).

## Tech stack

| Area | Choice |
| --- | --- |
| Language | TypeScript (strict mode), Node 24, Vitest. The default everywhere: the work is harness engineering, not model engineering |
| Schemas and validation | Zod 4: one schema for every tool input, output, structured result and API body, giving the TypeScript type, the runtime check and the JSON Schema |
| Harness and runtime | Pi Durable in Cloudflare Durable Objects, one object per conversation (Part IV, Chapter 33), pinned to `agents` 0.35.x with `@earendil-works/pi-durable` and `@earendil-works/pi-ai` 1.8.x, the latest pairing (checked 7 December 2026: `agents` 0.35.0 is the first release that supports Pi 1.8; 0.34.x supports Pi 1.6 only). Pi 1.8's SQLite storage migrates to a new schema when it opens, one way, so never move a worker with stored conversations between Pi versions except on a dev branch first. Pi's own docs are the installed package README and its spec (`docs/spec.md` in Pi's repo) |
| Business processes | Cloudflare Workflows, with Queues and Cron Triggers (Chapter 34) |
| Model access | Any model through Cloudflare AI Gateway, Claude by default, routed by activity and data class (Chapters 32 and 35) |
| Records, memory, usage | Neon serverless Postgres, shared tables with forced row-level security, the company set per transaction; pgvector for memory (book Chapters 19, 35 and 36) |
| Customer sign-in, companies and roles | Better Auth with the organization plugin, its tables in Neon; the SSO plugin for enterprise (book Chapter 18) |
| Payments | Stripe, test mode while building, or the official sandbox of a processor available in the learner's country |
| How customers reach it | A stateless, multi-tenant remote MCP server (Cloudflare's `createMcpHandler`, never the deprecated `McpAgent`) with Better Auth OAuth, MCP Apps screens through `@modelcontextprotocol/ext-apps`, Skills over MCP and a plugin; standard MCP APIs only, so it works in Claude and ChatGPT (book Chapters 16, 17, 18 and 20) |
| Know-how | Agent Skills (`SKILL.md`), from step 4 |
| Personal data | OpenAI Privacy Filter (open-weight, Apache 2.0, a preview) through Transformers.js in a Cloudflare Container beside the Worker, from step 31, because its weights don't fit in a Worker. It is a measured layer, never described as anonymization or a guarantee; the academy doesn't fine-tune it (its tools are in Python) |
| Tests | Recorded model answers; no key in any test |

Tell Claude Code or Codex to read the installed Pi Durable and `agents` documentation before using an API: Pi Durable is experimental and changes in minor releases. Don't introduce another language, host, harness, auth library or database without a maintainer asking.

## Who decides

The aim is founders who are the **architects of their product, not their AI's orchestrators**. If a program makes every key decision and the AI builds it, the learner only checks (Zia, 3 December 2026). The academy avoids that by separating three kinds of decision. **Rails** are fixed because breaking one hurts a customer: the rules under **Multi-tenancy** and **The build method** (company from the sign-in, never from input; forced row-level security; side effects replay-safe and approved; authority checked in code), privacy and real-evidence rules, and a qualified professional signing domain rules. The founder explains rails but doesn't choose them. **Defaults** are the reference stack, names, layouts and the mechanisms a prompt suggests; the founder may change one with a reason in the decision log if the tests still pass. **Everything else is the founder's decision.** The decision log (`venture/docs/decision-log.md`, created in step 1) has columns for date, decision, options considered, who decided (me, an academy rail, an academy default I kept, or the co-founder's suggestion I accepted), why, evidence and what would change it. In the build steps, the founder makes the main design choice first and the co-founder argues for an alternative (the pattern of step 16's memo and of the talk-it-through prompts in steps 18, 19, 20, 29 and 44); in steps 30, 37, 38, 41 and 43 the founder logs the choice first; in step 17 the founder sketches the slice candidates and the architecture before the AI completes them; keep that pattern when you add or edit a step, and never write a prompt that has the AI make a design choice the founder should make.

This file is also read by the founder's own Claude Code or Codex in their fork, so this rule is for you as their co-founder and developer: when the founder asks you to challenge a choice, don't make it for them. Name the options they missed, what each costs and how theirs could fail, ask one question at a time, never recommend before they have chosen, and never quietly build a different choice from the one they recorded. If a choice breaks a rail, say which rail and ask them to choose again. Record their final choice in the decision log with who decided, honestly.

## The build method

For every technical step, as in Part IV: the learner writes the spec and the failure tests; Claude Code or Codex writes the code until the tests pass; the learner reviews with the chapter's "when Claude Code gets it wrong" checklist. Side effects are replay-safe with an idempotency key saved with `api.memo()` before the outside call. Authority comes from the signed-in company and the role contract, checked in code, never from the model.

## Multi-tenancy

The startup is multi-tenant from its first pilot, with Better Auth companies and Neon row-level security. A customer company always comes from the signed-in user or the assignment, never from tool input, a document or the model. Step 5 introduces isolation; step 20 builds it into the customer door; step 30 proves it in every store with a cross-tenant suite that runs in CI and must keep passing in every later step. Every step from 19 that changes the product has a `Tenant isolation:` checklist item. A cross-tenant leak of data, memory or a lesson fails a step.

## Repository layout

```
.
├── AGENTS.md                 # this file
├── CLAUDE.md                 # imports AGENTS.md
├── README.md                 # overview, the four stages, roadmap, milestones, stack, how we work
├── SUBMITTING.md             # fork, work, tag, submit, rubric, defences, getting help
├── LICENSE                   # MIT
├── .gitignore
├── assets/                   # hero, Panaversity AI Method diagrams and step diagrams (two faces, long work in the chat, generative UI, distribution), light and dark PNGs from assets/src/*.svg
├── docs/                     # pcsf-f-exam-guide.md (the PCSF-F study guide), panaversity-ai-method.md, desired-outcomes.md (the four shared outcomes and this program's stage), take-charge-of-your-own-learning.md (how to be a self-directed learner, linked from the README, the method page and every step's Reflection item), privacy-and-evidence.md, costs.md, quratulain-zero-cost-ai-workflow.md (the Quratulain Zero-Cost AI Workflow, written for this program only: it covers how to reach zero cost here and never mentions the other Panaversity programs), playbook-map.md, pcsf-f-skills-map.md, becoming-an-fde.md (How to Become a Forward Deployed Engineer: adapted with permission from Muhammad Usman Akbar's seminar, credited at the top, rewritten for the reference stack with each idea mapped to steps; outside numbers cited as the sources' claims; linked from the README's For Forward Deployed Engineers section and Guides; keep its step mappings in sync when steps change), founding-across-borders.md, one-person-unicorn.md, universal-ai-application.md, piggyback-protocol-pivot.md, finding-your-domain-switch-fork.md (the Domain Discovery Framework, Zia, 8 December 2026: how to choose a domain before the switch, in six stages, founder fit, problem discovery, build to discover, company design, adversarial review and evidence gates, with an anchored scoring rubric, a customer evidence ladder, go or no-go points, a separate AI's critique, a worksheet and an anonymized worked example whose every step is labelled discussed, planned, built, done, validated or hypothesis; recommended reading before step 3 of the switch guide's Before you switch; keep its step numbers in sync with domain-switch-fork.md and update the example's labels only when something really happens), student-guide.md (the Student Guide for learners taking the academy in a class: 31 classes, or 17 on the fast track, mapped to the steps, with an FDE lane (an As an FDE note in twelve classes and an optional client engagement sprint after class 30, all ungraded), a start-early plan for real people, objectives, deliverables, in-class and at-home work, and the reading for the next class; its diagrams are assets/class-*-light/-dark.png from assets/src/class-*.svg. It is kept in sync with an instructor-only Instructor Guide and must never link instructor material or slide decks. When steps change, update the affected classes)
└── step-NN-<name>/README.md  # one folder per step; step-54-timed-practice/ also holds mock-a/ and mock-b/ (questions.md, answers.md)
```

A learner's fork adds one `venture/` folder that evolves across the steps (`CLAUDE.md`, `docs/`, `evidence/`, `skills/`, `toolkit/`, `prototype/`, `product/`, `plugin/`), and a `NOTES.md` plus screenshots in each step folder. **One company, one codebase:** unlike the other bootcamps, steps don't copy code into a new folder; the `step-NN-done` tag is the snapshot graded. Production and staging are two Workers (`<venture>-prod`, `<venture>-staging`); Neon has `production` and `dev` branches and short-lived branches.

### The steps

The default venture is **Ledger Desk** (working name): bookkeeping and the monthly close for small businesses and retailers. Ledger Desk has a **conversational interface** (Zia, 1 December 2026: running a company becomes as easy as talking to the worker on WhatsApp or similar apps): a WhatsApp channel in step 20 (Cloud API, number linked to one verified member by a one-time code, company and role from the link, approvals only by signed link, opt-in, 24-hour window and templates, Meta business verification); owners tell it an expense with a receipt photo and the worker records it (`record_expense`, step 18, receipts in R2 as evidence), and owners and managers ask financial questions answered from the books (`ask_books`, step 21: typed queries computed in code, cited, as-of dated, role-gated; charts in step 38). Each step README has a `> 🚀 **For your venture:**` blockquote after the summary, with a Ledger Desk example.

**A structured way of starting your own AI-native startup** (Zia, 1 December 2026, "emphasise this"): the academy's promise is a path in two stages: learn the whole company on Ledger Desk in 51 steps, then switch it to your own domain or a client problem with the Domain Switch Fork, never starting from a blank page. It is an IMPORTANT callout near the top of the README, a bullet in "Why a venture-building academy", and in Step 00, step 51 and the switch guide; keep them consistent.

**The Domain Switch Fork** (Zia, 1 December 2026; the switch fork is standalone and never synced with the academy or the first fork; Zia chose on a card that Ledger Desk first is recommended and a founder with a tested idea may still start with it from step 7): learners build Ledger Desk through all 51 steps, then copy their finished fork into a new repository and rewrite it with Claude Code or Codex into their own domain or a client's problem. `docs/domain-switch-fork.md` is the guide: keep (domain-neutral core, its tests keep passing), rewrite with AI (domain layer), redo with real people (evidence, the expert's rules, golden cases, pilot); AI never rewrites evidence; Ledger Desk customers' data never moves; eight switch stages tagged `switch-NN-done`; a list of domains and of problem types mapped to the Ledger Desk patterns. It comes after step 51, isn't graded and isn't needed for PCSF-F. Keep its keep/rewrite/redo table in sync when steps change, and keep it linked from the README (opening, Your first day, roadmap row, Guides, FDE note), Step 00 check C, step 51 and SUBMITTING section 4.

0. `step-00-readiness-check`: founder checks and seven toolkit tests (not graded)

**Milestone 1, the Founder's Toolkit:**

1. `step-01-your-founder-workspace`
2. `step-02-how-ai-workers-work`
3. `step-03-code-you-can-direct`
4. `step-04-agent-skills`
5. `step-05-the-cloud-in-an-afternoon`
6. `step-06-measure-an-ai-worker` (Defence 1)

**Milestone 2, Idea:**

7. `step-07-choose-your-vertical`
8. `step-08-the-founding-pair`
9. `step-09-a-problem-you-can-test`
10. `step-10-market-and-competitors`
11. `step-11-plan-customer-discovery`
12. `step-12-talk-to-real-people`
13. `step-13-price-it-before-you-build`
14. `step-14-the-prototype-as-a-prop`
15. `step-15-the-idea-gate` (Defence 2, Idea gate)

**Milestone 3, Build the MVP:**

16. `step-16-choose-the-foundation`
17. `step-17-architecture-scope-and-claude-md`
18. `step-18-build-the-durable-worker`
19. `step-19-workers-delegate-workflows-execute`
20. `step-20-the-customer-door`
21. `step-21-your-product-as-an-mcp-connector`
22. `step-22-your-first-mcp-app`
23. `step-23-long-work-in-the-chat`
24. `step-24-security-review-before-any-user` (Defence 3)

**Milestone 4, First users:**

25. `step-25-measure-before-launch`
26. `step-26-first-users`
27. `step-27-the-pmf-verdict` (Defence 4, MVP gate)

**Milestone 5, Hardened for many customers:**

28. `step-28-pay-down-the-debt`
29. `step-29-the-worker-platform`
30. `step-30-tenant-walls-and-deletion`
31. `step-31-keep-personal-data-in-its-place`
32. `step-32-search-by-meaning`
33. `step-33-security-and-compliance-as-product`
34. `step-34-every-client-every-release`
35. `step-35-production-ready` (Defence 5)

**Milestone 6, A business that grows:**

36. `step-36-know-your-numbers`
37. `step-37-get-paid`
38. `step-38-generative-ui`
39. `step-39-skills-over-mcp`
40. `step-40-plugins-and-the-directories`
41. `step-41-a-repeatable-channel`
42. `step-42-the-founder-operating-system` (Defence 6, Launch gate)

**Milestone 7, Scale:**

43. `step-43-the-worker-that-learns`
44. `step-44-releases-and-typed-tools`
45. `step-45-your-moat`
46. `step-46-the-company-runs-on-workers`
47. `step-47-enterprise-ready`
48. `step-48-build-go-to-market`
49. `step-49-the-financial-model`
50. `step-50-the-company-story`
51. `step-51-capstone-demo-day` (Defence 7, Scale gate, capstone)

**Exam preparation (PCSF-F):**

52. `step-52-know-the-exam`
53. `step-53-revise-weak-domains`
54. `step-54-timed-practice`

Never rename a step folder without asking.

## Founding across borders

The academy is international and country-neutral (Zia, 30 November 2026). Never write guidance for one particular country, name one country as the default, or assume where a learner or their customers live. `docs/founding-across-borders.md` names the questions (registration, payments, contracts, tax, data protection, supported regions and sanctions, trust) and the steps that answer them; steps send learners to official sources and a qualified local adviser, never to rules stated from memory.

## Writing step READMEs

Every step README follows the same structure:

1. `# Step N: <Title>`
2. A one-paragraph summary
3. `> 🚀 **For your venture:** …`, with a Ledger Desk example, then a `**Time:**` line (hours of work, and waiting time where real people set the pace)
4. An optional client-support note (for extensions still rolling out, as in step 39)
5. `## Learn first`: book lessons, each with a one-line reason, then **Official docs** where the step needs them
6. `## Why this step matters`
7. For technical steps, `## Why this technology for a startup: <technology>` (bullets: **What it is**, **Why a founder uses it**, **What it solves**, **Alternatives**); for founder steps, `## The trap to avoid`, naming the playbook's challenge for that moment in the academy's own words. Gate steps add a table of the gate's parts
8. `## What you will learn`
9. `## What you will build`
10. `## Key concepts`
11. `## Outline`
12. `## Prerequisites`
13. `## Build it with Claude Code or Codex`: a `> 🧭` line linking `docs/panaversity-ai-method.md`, then numbered instructions, each with a prompt in a ```` ```text ```` block. The first starts a new session in Claude Code or Codex and writes the "Done when" sentence; the one before the last is "Talk it through with your co-founder"; the last is "Improve, check and commit" with the end-of-step prompt, GitHub Desktop, the tag and the push
14. `## Testing targets`
15. `## Practice questions` (steps 1 to 51; see **Practice questions and mock exams**)
16. `## Submission checklist`: the standard opening items (fork synced; work in `venture/` and notes in the step's `NOTES.md`; no secrets, personal details or customer data), the step's own items, a `Tenant isolation:` item where the step changes the product, the defence item for milestone steps, a `Practice questions:` item before the `Decision log:` item, and the standard closing items (`NOTES.md` with the "Done when" sentence and Gilsdorf grades; tagged and pushed)
17. `## References`
18. Footer navigation: previous step · Roadmap · next step

Step 00 is the exception: summary, the venture line, `## How it works`, the four founder checks, the seven toolkit tests (each with "You're ready if", a test and "If not"), then `## Why this step matters`, `## What you will build`, `## Prerequisites`, `## Build it with Claude Code`, `## Submission checklist`, `## References` and the footer.

Steps 52 to 54 (exam preparation) follow the same structure without `## Why this technology` or `## Practice questions`, with a `> 🧭` note after the **Time:** line saying the step deploys nothing; they keep the decision log and Reflection items, and their work goes in the step's own `exam/` (52, 53) or `work/` (54) folder.

## Practice questions and mock exams

- **Practice questions.** Every step from 1 to 51 has a `## Practice questions` section after `## Testing targets`: ten to twelve PCSF-F-style questions (at least ten, with more where they are needed so that together they cover most of what the step teaches, its outline above all; 540 in all) with a `> 📝` note (not graded, answered without AI, score and missed domains recorded in `NOTES.md`). Most are short scenarios about another startup at a moment of decision, in the style of Anthropic's exams; each step also has at least one choose-two question and at least one exhibit, calculation or sequence question. Options are labelled A to D and each question ends "*Choose one.*" or "*Choose two.*". The answers are collected at the end of the section in a `<details>` block, never beside their question, each as `**N. K.**` (or `**N. B, D.**`) with why it is right, why each wrong option is wrong, the domain and objective as `*Domain d, <domain> (x.y <objective>).*` (the form step 52's scorer parses) and a re-read link to a section of a step. Spread the right answers across A to D, keep the right answer from being the longest or shortest option (about one question in four at most, measured with the length checker), make every wrong option something a real founder might do, and don't let a word give the answer away (for example, a reason after "since" or "because" that only wrong options have). Questions must be fair to both Claude Code and Codex, and never depend on a product's screens, version numbers or command flags; Domain 4 questions may name the reference stack and should test what each part is for and how it fails.
- **The mocks.** `step-54-timed-practice/mock-a/` and `mock-b/` each hold 105 questions in the guide's domain counts (7, 12, 7, 52, 8, 6, 9 and 4 for domains 1 to 8), covering all 34 objectives, with no domain three times in a row, a key table, explanations and a score-by-domain table in `answers.md`. They share no question with each other, the step practice questions or the guide's sample questions, so their scores can be compared; keep them fixed. If you change a question, keep its domain and objective and update the tables.
- **Readiness gate** (step 54): Mock A 75 percent or better, then Mock B 80 percent or better with no domain below 70 percent, finished inside 180 minutes, set before Mock B is sat.
- **Keys.** Claude wrote every question, and a second AI answered all 640 without seeing the keys; the disagreements were fixed. The 23 mock questions added or changed for the 50 percent Domain 4 weighting, and the 70 added when the exam grew to 105 questions, were answered blind by two more agents each, who agreed with every key. Domain 4 practice questions should name the reference stack where it fits, as the exam does; 52 were reworded that way and 18 Domain 3 questions added in December 2026 (all blind-checked). In December 2026, after a ChatGPT review, option lengths were evened out across the bank (the right answer is now the longest option in about a quarter of questions, as chance would have it), 25 easier questions in each mock were replaced with multi-constraint scenarios on the same objectives and keys, and all 710 keys were answered blind again (708 agreed; the 2 disagreements were checked and kept). A human expert has not yet reviewed the keys, so never describe them as verified. No prompt in any step may show an AI a mock question.

Style: plain, friendly English in full sentences; explain jargon the first time. Prompts are written as the learner would type them, specific and self-contained, and ask Claude to plan or explain before big changes. **Prompts never ask Claude to commit, push, or write or edit a step's `README.md`.** Learners' notes go in the step's `NOTES.md`. Git work is described as GitHub Desktop actions.

## Keeping things in sync

When you add, rename or reorder a step, update together: the step folder name; the roadmap and milestones tables in `README.md`; the previous and next links in the neighbouring step READMEs; the step list in this file; `SUBMITTING.md` (defences, gates, capstone); `docs/pcsf-f-skills-map.md`; `docs/playbook-map.md`; `docs/panaversity-ai-method.md` (milestone steps); `docs/costs.md`; `docs/pcsf-f-exam-guide.md` (each objective's steps) and the practice questions of any step whose content changes; and the hero image (`assets/src/hero-light.svg` and `hero-dark.svg`: the step count and the gate steps), re-rendered to both PNGs at 2560×1280.

## Students and submissions

Students fork, work in their fork, tag each finished step `step-NN-done`, and submit once through a form (the link is a placeholder until Panaversity supplies one). Grading follows the rubric in `SUBMITTING.md`, section 9; defences are at steps 6, 15, 24, 27, 35, 42 and 51 (section 10). Keep the step checklists consistent with both.

- **Never open pull requests to `panaversity/learn-ai-native-startup` on a student's behalf**, and never suggest it.
- **Questions go in an issue**, never with secrets or personal details.
- If you are helping a student in their fork, don't commit or push: they review, commit and push in GitHub Desktop.
- Students shouldn't edit academy-owned files (`README.md`, `AGENTS.md`, `SUBMITTING.md`, `docs/`, step `README.md` files).

## Git

- Small, focused commits with descriptive messages, for example `step-18: add the durable worker`.
- Never commit build output, `node_modules/`, `.cloudflare/`, `.wrangler/`, `.dev.vars`, `.env` or secrets.
- Don't rewrite published history.
