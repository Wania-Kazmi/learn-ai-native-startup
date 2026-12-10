# The AI-Native Founders Academy: Student Guide

This guide is for students who take [The AI-Native Founders Academy: Build a Universal AI Application, Become a One-Person Unicorn](../README.md) in a class with an instructor. It explains how the academy and the classes work, then lists all 31 classes: what you will be able to do, what you build, what happens in class and at home, and what to read before the next class. It is written for two kinds of student: would-be **founders** of an AI-native startup, and **Forward Deployed Engineers (FDEs)** who want to solve client problems the way a founder does. You learn by building a company: in every class you add something real to one startup, decide one thing yourself, and prove it with evidence a grader can trace, from real conversations, real runs or real numbers.

## Start here

You don't need to read this whole guide now. Do these five things, and come back to the guide one class at a time.

1. **Before class 1:** work through the checklist in [What you need](#what-you-need): a computer, a GitHub account, and a decision about Claude Code or Codex. If you can't pay for one, read [The free route](#claude-code-or-codex-and-real-costs-or-the-free-route). Then try [Step 00](../step-00-readiness-check) on your own: its four founder checks, and the seven toolkit tests if you have built software before.
2. **Read [How every class works](#how-every-class-works)**, the one page that explains the rhythm of every class, and [Real people take time: start early](#real-people-take-time-start-early). If you are here as an FDE, also read [Taking the academy as an FDE](#taking-the-academy-as-an-fde).
3. **Find your next class** in [The 31 classes at a glance](#the-31-classes-at-a-glance) or the contents below and read only that class: what you will be able to do, what you build, and what happens in class and at home.
4. **Before each class, do its reading.** It is listed at the end of the class before it. If you are short of time, read the lesson marked **If you read only one** first.
5. **When you are stuck,** follow the steps in [If you get stuck or fall behind](#if-you-get-stuck-or-fall-behind): ask your AI in your session, then your study buddy, then the instructor.

**Every class, in one line:** read at home, then in class write the step's main decision in your decision log with every AI app closed, plan the step with Claude Code or Codex, build or draft it, check it against its evidence and tests, let a classmate check it as a skeptic, and commit and push before you leave. At home, finish the step and the work only you can do with real people, answer the practice questions without AI, and write your reflection in `NOTES.md`.

**Contents**

- [The 31 classes at a glance](#the-31-classes-at-a-glance)
- [Part 1: The academy and how classes work](#part-1-the-academy-and-how-classes-work)
  - [Taking the academy as an FDE](#taking-the-academy-as-an-fde)
- [How every class works](#how-every-class-works)
  - [Real people take time: start early](#real-people-take-time-start-early)
  - [Which pathway is yours](#which-pathway-is-yours)
  - [Normal track and fast track](#normal-track-and-fast-track)
- [Part 2: The 31 classes](#part-2-the-31-classes)
  - [Milestone 1: The Founder's Toolkit](#milestone-1-the-founders-toolkit)
    - [Class 1: Get set up: your founder workspace](#class-1-get-set-up-your-founder-workspace)
    - [Class 2: How AI Workers work, and code you can direct](#class-2-how-ai-workers-work-and-code-you-can-direct)
    - [Class 3: Agent Skills and the cloud in an afternoon](#class-3-agent-skills-and-the-cloud-in-an-afternoon)
    - [Class 4: Measure an AI Worker](#class-4-measure-an-ai-worker)
  - [Milestone 2: Idea](#milestone-2-idea)
    - [Class 5: Choose your vertical and your founding pair](#class-5-choose-your-vertical-and-your-founding-pair)
    - [Class 6: A problem you can test, and the market around it](#class-6-a-problem-you-can-test-and-the-market-around-it)
    - [Class 7: Plan discovery, then talk to real people](#class-7-plan-discovery-then-talk-to-real-people)
    - [Class 8: Price it before you build, and the prototype as a prop](#class-8-price-it-before-you-build-and-the-prototype-as-a-prop)
    - [Class 9: The Idea gate](#class-9-the-idea-gate)
  - [Milestone 3: Build the MVP](#milestone-3-build-the-mvp)
    - [Class 10: Choose the foundation and draw the first slice](#class-10-choose-the-foundation-and-draw-the-first-slice)
    - [Class 11: Build the durable worker](#class-11-build-the-durable-worker)
    - [Class 12: Workflows execute, and the customer door](#class-12-workflows-execute-and-the-customer-door)
    - [Class 13: Your product as an MCP connector](#class-13-your-product-as-an-mcp-connector)
    - [Class 14: Your first MCP App, and long work in the chat](#class-14-your-first-mcp-app-and-long-work-in-the-chat)
    - [Class 15: A security review before any user](#class-15-a-security-review-before-any-user)
  - [Milestone 4: First users](#milestone-4-first-users)
    - [Class 16: Measure before launch, then first users](#class-16-measure-before-launch-then-first-users)
    - [Class 17: The PMF verdict](#class-17-the-pmf-verdict)
  - [Milestone 5: Hardened for many customers](#milestone-5-hardened-for-many-customers)
    - [Class 18: Pay down the debt, and the worker platform](#class-18-pay-down-the-debt-and-the-worker-platform)
    - [Class 19: Tenant walls, deletion, personal data, and search by meaning](#class-19-tenant-walls-deletion-personal-data-and-search-by-meaning)
    - [Class 20: Compliance as product work, and every client, every release](#class-20-compliance-as-product-work-and-every-client-every-release)
    - [Class 21: Production ready](#class-21-production-ready)
  - [Milestone 6: A business that grows](#milestone-6-a-business-that-grows)
    - [Class 22: Know your numbers, and get paid](#class-22-know-your-numbers-and-get-paid)
    - [Class 23: Generative UI, and Skills over MCP](#class-23-generative-ui-and-skills-over-mcp)
    - [Class 24: Plugins and the directories, and a repeatable channel](#class-24-plugins-and-the-directories-and-a-repeatable-channel)
    - [Class 25: The founder operating system, and the Launch gate](#class-25-the-founder-operating-system-and-the-launch-gate)
  - [Milestone 7: Scale](#milestone-7-scale)
    - [Class 26: The worker that learns](#class-26-the-worker-that-learns)
    - [Class 27: Your moat](#class-27-your-moat)
    - [Class 28: The company runs on workers, and enterprise ready](#class-28-the-company-runs-on-workers-and-enterprise-ready)
    - [Class 29: Build go-to-market, and the financial model](#class-29-build-go-to-market-and-the-financial-model)
    - [Class 30: The company story, and Demo Day](#class-30-the-company-story-and-demo-day)
  - [Milestone 8: Ready for PCSF-F](#milestone-8-ready-for-pcsf-f)
    - [Class 31: Get ready for PCSF-F](#class-31-get-ready-for-pcsf-f)
- [Part 3: Grading, help and rules](#part-3-grading-help-and-rules)
  - [Grading and submission](#grading-and-submission)
  - [If you get stuck or fall behind](#if-you-get-stuck-or-fall-behind)
  - [Rules](#rules)
  - [What you need](#what-you-need)
  - [Glossary: every new word](#glossary-every-new-word)

## The 31 classes at a glance

One page to come back to each week. Each class's full section says what to do; this table says where you are.

| Class | Steps | Tag when the step is complete | Also in this class |
| --- | --- | --- | --- |
| [1. Get set up: your founder workspace](#class-1-get-set-up-your-founder-workspace) | 00, 01 | `step-00-done`, `step-01-done` | — |
| [2. How AI Workers work, and code you can direct](#class-2-how-ai-workers-work-and-code-you-can-direct) | 02, 03 | `step-02-done`, `step-03-done` | — |
| [3. Agent Skills and the cloud in an afternoon](#class-3-agent-skills-and-the-cloud-in-an-afternoon) | 04, 05 | `step-04-done`, `step-05-done` | client role-play |
| [4. Measure an AI Worker](#class-4-measure-an-ai-worker) | 06 | `step-06-done` | AI-free challenge, **defence** |
| [5. Choose your vertical and your founding pair](#class-5-choose-your-vertical-and-your-founding-pair) | 07, 08 | `step-07-done`, `step-08-done` | — |
| [6. A problem you can test, and the market around it](#class-6-a-problem-you-can-test-and-the-market-around-it) | 09, 10 | `step-09-done`, `step-10-done` | — |
| [7. Plan discovery, then talk to real people](#class-7-plan-discovery-then-talk-to-real-people) | 11, 12 | `step-11-done`, `step-12-done` | client role-play, two meetings or more |
| [8. Price it before you build, and the prototype as a prop](#class-8-price-it-before-you-build-and-the-prototype-as-a-prop) | 13, 14 | `step-13-done`, `step-14-done` | client role-play |
| [9. The Idea gate](#class-9-the-idea-gate) | 15 | `step-15-done` | **Idea gate**, AI-free challenge, **defence** |
| [10. Choose the foundation and draw the first slice](#class-10-choose-the-foundation-and-draw-the-first-slice) | 16, 17 | `step-16-done`, `step-17-done` | — |
| [11. Build the durable worker](#class-11-build-the-durable-worker) | 18 | `step-18-done` | — |
| [12. Workflows execute, and the customer door](#class-12-workflows-execute-and-the-customer-door) | 19, 20 | `step-19-done`, `step-20-done` | — |
| [13. Your product as an MCP connector](#class-13-your-product-as-an-mcp-connector) | 21 | `step-21-done` | — |
| [14. Your first MCP App, and long work in the chat](#class-14-your-first-mcp-app-and-long-work-in-the-chat) | 22, 23 | `step-22-done`, `step-23-done` | — |
| [15. A security review before any user](#class-15-a-security-review-before-any-user) | 24 | `step-24-done` | AI-free challenge, **defence** |
| [16. Measure before launch, then first users](#class-16-measure-before-launch-then-first-users) | 25, 26 | `step-25-done`, `step-26-done` | client role-play, two meetings or more |
| [17. The PMF verdict](#class-17-the-pmf-verdict) | 27 | `step-27-done` | **MVP gate**, AI-free challenge, **defence** |
| [18. Pay down the debt, and the worker platform](#class-18-pay-down-the-debt-and-the-worker-platform) | 28, 29 | `step-28-done`, `step-29-done` | two meetings or more |
| [19. Tenant walls, deletion, personal data, and search by meaning](#class-19-tenant-walls-deletion-personal-data-and-search-by-meaning) | 30, 31, 32 | `step-30-done`, `step-31-done`, `step-32-done` | two meetings or more |
| [20. Compliance as product work, and every client, every release](#class-20-compliance-as-product-work-and-every-client-every-release) | 33, 34 | `step-33-done`, `step-34-done` | client role-play |
| [21. Production ready](#class-21-production-ready) | 35 | `step-35-done` | AI-free challenge, **defence** |
| [22. Know your numbers, and get paid](#class-22-know-your-numbers-and-get-paid) | 36, 37 | `step-36-done`, `step-37-done` | client role-play |
| [23. Generative UI, and Skills over MCP](#class-23-generative-ui-and-skills-over-mcp) | 38, 39 | `step-38-done`, `step-39-done` | — |
| [24. Plugins and the directories, and a repeatable channel](#class-24-plugins-and-the-directories-and-a-repeatable-channel) | 40, 41 | `step-40-done`, `step-41-done` | client role-play, two meetings or more |
| [25. The founder operating system, and the Launch gate](#class-25-the-founder-operating-system-and-the-launch-gate) | 42 | `step-42-done` | **Launch gate**, AI-free challenge, **defence** |
| [26. The worker that learns](#class-26-the-worker-that-learns) | 43, 44 | `step-43-done`, `step-44-done` | — |
| [27. Your moat](#class-27-your-moat) | 45 | `step-45-done` | — |
| [28. The company runs on workers, and enterprise ready](#class-28-the-company-runs-on-workers-and-enterprise-ready) | 46, 47 | `step-46-done`, `step-47-done` | client role-play, two meetings or more |
| [29. Build go-to-market, and the financial model](#class-29-build-go-to-market-and-the-financial-model) | 48, 49 | `step-48-done`, `step-49-done` | — |
| [30. The company story, and Demo Day](#class-30-the-company-story-and-demo-day) | 50, 51 | `step-50-done`, `step-51-done` | **Scale gate**, AI-free challenge, **defence**, two meetings or more |
| [31. Get ready for PCSF-F](#class-31-get-ready-for-pcsf-f) | 52, 53, 54 | `step-52-done`, `step-53-done`, `step-54-done` | two meetings or more |

Every class ends the same way: a **progress commit**, your work so far checked, committed and pushed in GitHub Desktop, and nothing moves on unpushed. A progress commit is not a finished step. You tag `step-NN-done` only when the step is complete: its checklist ticked, its tests passing and its evidence in, often at home days after the class. A gate step (15, 27, 41, 50) is never tagged before its evidence from real people is in. The grader grades the tag, so never tag unfinished work to keep up.

## What this class aims for

> [!IMPORTANT]
> **One human and AI can build a startup.** Your AI, Claude Code or Codex, plays three roles: your **co-founder**, who challenges your thinking; your **developer**, who builds, tests and deploys; and your **domain expert**, who teaches you the field. You bring the judgment, the trust and the relationships, and you decide, approve and commit.

So this class teaches three capabilities at the same time:

- **Build with AI.** You direct your AI from your own spec and failure tests, read every diff and commit only what you have read. The product you build is a **Universal AI Application**: one core you own, reachable inside Claude and ChatGPT as an MCP connector and an MCP App, and running on its own as a durable AI Worker.
- **Think independently of AI.** You make each step's main decision and write it in your decision log before your co-founder argues. In the AI-free challenges, the gates and the defences you reason with every AI app closed.
- **Prove value with real evidence.** Real interviews, real prototype sessions, a real pilot, a real price and a real channel. An invented interview, user or payment fails a step outright; an honest pivot or park passes.

Build with AI. Think independently of AI. Prove value with real evidence. Together they are what a founder needs when building is no longer the hard part, and choosing what to build is. They are also exactly what a **Forward Deployed Engineer** needs inside a client: find the problem worth solving, build what the client can trust, and prove what it is worth.

## Competence first; the certificate follows

> [!IMPORTANT]
> **In this class, passing PCSF-F follows from a founder's real competence; it doesn't replace it.**

You won't learn to get a business plan out of an AI. You learn to **find a real problem, test it with real people, build the product with AI under your own decisions, price it from its real costs, and run the company so it works without you.** That is what customers, partners and investors judge, and it is exactly what the exam's scenarios test.

The exam practice is still extensive. Every step from 1 to 51 ends with **ten to twelve practice questions** in the PCSF-F style, 540 in all, each with an explanation of why every wrong choice is wrong. Class 31 adds the exam's objectives mapped to your own evidence, revision by domain, and the academy's two full 105-question mocks. You prepare for the exam by building the company, and the questions show you whether you can explain what you did.

**Which exam?** **PCSF-F** (Panaversity Certified Startup Founders Fundamentals) is Panaversity's own exam, because no Claude certification covers founding a company on AI Workers. It is **105 questions in 180 minutes**, across eight domains, and passes at **76 of 105 (72 percent)**. Domain 4, *Building Universal AI Applications*, is about half of it. The [PCSF-F exam guide](pcsf-f-exam-guide.md) has the details. The practice questions and mocks were written by Claude and checked against the academy and the book; an exam expert hasn't reviewed their keys yet.

## Where you are heading: eight milestones

The 31 classes take you through the README's milestones, so you can show something real long before the end. Milestones 1 to 7 each end with a project defence; four of them also end with one of the [Founder's Playbook](https://claude.com/resources/guides/the-founders-playbook-building-an-ai-native-startup)'s stage gates. Milestone 8 ends with your booking decision.

| Milestone | Reached after | What you can do |
| --- | --- | --- |
| 1. The Founder's Toolkit | Class 4 (steps 1 to 6) | Direct Claude Code or Codex from a spec and tests, write Agent Skills, run and measure a small AI Worker, and deploy to Cloudflare with Neon |
| 2. Idea | Class 9 (steps 7 to 15) | Show, with real conversations, that a real problem exists, that your solution fits it, and that a price could leave a margin |
| 3. Build the MVP | Class 15 (steps 16 to 24) | Choose a foundation with numbers, and build a durable, signed-in, multi-tenant, security-reviewed worker, reachable as an MCP connector and an MCP App inside Claude and ChatGPT, from your own spec and tests |
| 4. First users | Class 17 (steps 25 to 27) | Run a pilot with real users and read its numbers honestly |
| 5. Hardened for many customers | Class 21 (steps 28 to 35) | Pay down the debt, run many workers for many companies inside their rules, search by meaning, prove the connector works in every client, and hold production load |
| 6. A business that grows | Class 25 (steps 36 to 42) | Know your numbers, get paid, put generative UI, skills and a plugin inside Claude and ChatGPT, acquire customers through one channel, and run the company's routine without you |
| 7. Scale | Class 30 (steps 43 to 51) | Make the worker better and cheaper every month, defend your moat, hand off operations, and tell the company's story |
| 8. Ready for PCSF-F | Class 31 (steps 52 to 54) | Sit PCSF-F with evidence that you are ready: your weak domains revised, two unseen mock exams passed against a gate you set in advance |

**Each gate you pass is a portfolio achievement:** *Validated AI Startup Idea* (class 9, step 15), *AI Startup MVP* (class 17, step 27), *AI Startup Launch* (class 25, step 42) and *AI-Native Founder* (class 30, step 51). Each records the gate's actual decision beside it, because an honest pivot or park passes a gate too.

**Track your own progress.** Copy this list into your Step 00 `NOTES.md` and tick each class when its steps are tagged and pushed, and fill in what the class cost you (model credit, domain, plans; $0 on the free route). A ticked class is your own record: a milestone is reached only when its steps have passed.

```text
- [ ] Class 1: Get set up: your founder workspace · spent: $
- [ ] Class 2: How AI Workers work, and code you can direct · spent: $
- [ ] Class 3: Agent Skills and the cloud in an afternoon · spent: $
- [ ] Class 4: Measure an AI Worker (defence) · spent: $
      Milestone 1 reached: The Founder's Toolkit
- [ ] Class 5: Choose your vertical and your founding pair · spent: $
- [ ] Class 6: A problem you can test, and the market around it · spent: $
- [ ] Class 7: Plan discovery, then talk to real people · spent: $
- [ ] Class 8: Price it before you build, and the prototype as a prop · spent: $
- [ ] Class 9: The Idea gate (Idea gate, defence) · spent: $
      Milestone 2 reached: Idea
- [ ] Class 10: Choose the foundation and draw the first slice · spent: $
- [ ] Class 11: Build the durable worker · spent: $
- [ ] Class 12: Workflows execute, and the customer door · spent: $
- [ ] Class 13: Your product as an MCP connector · spent: $
- [ ] Class 14: Your first MCP App, and long work in the chat · spent: $
- [ ] Class 15: A security review before any user (defence) · spent: $
      Milestone 3 reached: Build the MVP
- [ ] Class 16: Measure before launch, then first users · spent: $
- [ ] Class 17: The PMF verdict (MVP gate, defence) · spent: $
      Milestone 4 reached: First users
- [ ] Class 18: Pay down the debt, and the worker platform · spent: $
- [ ] Class 19: Tenant walls, deletion, personal data, and search by meaning · spent: $
- [ ] Class 20: Compliance as product work, and every client, every release · spent: $
- [ ] Class 21: Production ready (defence) · spent: $
      Milestone 5 reached: Hardened for many customers
- [ ] Class 22: Know your numbers, and get paid · spent: $
- [ ] Class 23: Generative UI, and Skills over MCP · spent: $
- [ ] Class 24: Plugins and the directories, and a repeatable channel · spent: $
- [ ] Class 25: The founder operating system, and the Launch gate (Launch gate, defence) · spent: $
      Milestone 6 reached: A business that grows
- [ ] Class 26: The worker that learns · spent: $
- [ ] Class 27: Your moat · spent: $
- [ ] Class 28: The company runs on workers, and enterprise ready · spent: $
- [ ] Class 29: Build go-to-market, and the financial model · spent: $
- [ ] Class 30: The company story, and Demo Day (Scale gate, defence) · spent: $
      Milestone 7 reached: Scale
- [ ] Class 31: Get ready for PCSF-F · spent: $
      Exam prep finished (steps 52 to 54 complete)
      Ready to book (readiness gate met)
```

# Part 1: The academy and how classes work

## What a venture-building academy is

A bootcamp teaches a skill by doing real work, step by step, instead of listening to lectures. This academy goes one further: it makes you **build a company**, one venture carried from an idea to a business that runs without you, with a gate at every stage that you pass only with real evidence. Here is how it works:

- **Steps, not lectures.** It has 55 steps: Step 00 (a readiness check, not graded), the **Founder's Toolkit** (steps 1 to 6), the four stages of Anthropic's [*The Founder's Playbook*](https://claude.com/resources/guides/the-founders-playbook-building-an-ai-native-startup), **Idea** (7 to 15), **MVP** (16 to 27), **Launch** (28 to 42) and **Scale** (43 to 51, ending in Demo Day), and three exam-preparation steps (52 to 54). Each step is one folder in the academy's GitHub repository, with what to read, what to build, the prompts to give your AI, ten to twelve practice questions and a submission checklist.
- **One company, one codebase.** Unlike the other Panaversity bootcamps, you don't copy code into each step's folder. Your company's documents, evidence and product live in one `venture/` folder that grows from step 1 to step 51, and each `step-NN-done` tag is the snapshot the grader checks out.
- **Your own copy.** You make your own copy of the academy on GitHub, called a *fork*, and commit your work to it. There is no starter or solution code: you write everything with Claude Code or Codex. The fork becomes the portfolio of your company.
- **A book and a playbook beside it.** The playbook is the strategy: its four stages are your four stages, and its exit tests are your gates. Part IV of [The AI Agent Factory](https://agentfactory.panaversity.org/) is the technology, and its Part III chapters 12 to 20 teach MCP and skills. They explain; the academy is where you build.
- **Proof, not attendance.** Each step is graded on the work you commit and its evidence: real people, a real run or real numbers. You record a short defence at seven milestones, pass four stage gates, present at Demo Day, and prepare for **PCSF-F**.

## Our philosophy: learn by doing

You can't learn to drive by reading about driving; you learn by driving. Founding a company with AI is the same: the playbook and the book give you the concepts, but the skill of choosing what to build, testing it with real people, and judging whether what your AI built is right comes only from doing it.

So this class is built on doing:

- **Every class ships something.** You add a real decision, document or capability to your company in every class, and check it. Nobody leaves with only notes.
- **The book prepares; the class builds.** The lessons are read at home. Class time goes to building, with the instructor beside you.
- **Checking is the skill we teach.** Your AI's memo can say "owners love the idea" when two interviews out of ten said so. The instructor's job in class is to teach you how to check: which interview line supports this claim, which test proves another company can't see this, which number is measured and which is assumed.
- **Real people, real evidence.** From step 11 you talk to real people: interviews, prototype sessions, a pilot, a channel. Their calendars set the pace, so some classes stretch over weeks. An invented interview, user or payment fails a step outright.
- **You make the decisions.** Every step has a **main decision** that is yours: you write your options and your choice in the decision log first, and only then does your co-founder argue the other side. Your AI never picks for you. Each milestone ends with a recorded defence of your own work.
- **An honest exit is a pass.** At each gate, proceed, pivot, start as a service first and park can all pass, argued from evidence. Faking evidence to keep an idea alive never does.
- **Help fades as skill grows.** You first watch the instructor run the prompts, then run them yourself, then adapt them to your own venture, and finish working from a brief on your own. The aim is a self-directed founder who can start the next company without an academy.

## Your venture: Ledger Desk

Every class is work on one company, so every feature has a business reason. By default that company is **Ledger Desk**: monthly books, closed by an AI Worker, for small shops, with a qualified accountant signing the rules the worker follows. Its customers are companies (the shops), so everything you build serves many companies at once and keeps them apart. If you already have an idea tested with real people, you may build it from step 7 instead; the steps' 🚀 notes say how.

**Real people stay out of Git.** Roles, never names; anonymized interview notes (role, segment, size band, date); consent at the start of every conversation; recordings, raw notes and contact lists outside the repo. [Privacy and evidence](privacy-and-evidence.md) has the full rules.

**After the academy: your own domain.** Once step 51 is done, you can make a [Domain Switch Fork](domain-switch-fork.md): copy your finished company and rewrite it, with your AI, for your own domain or a client's problem. It is outside the classes and not graded, but it is the point: **you never start your own startup from a blank page.**

**What you build, class by class:**

| Classes | The work on your company |
| --- | --- |
| 1 to 4 | Your workspace, an AI Worker by hand with its caps, a spec and tests your AI builds from, Agent Skills from your expert, the cloud, and a worker you measure and price |
| 5 to 9 | Your vertical and founding pair, a problem you can test and its market, ten real interviews, a first price and a prototype as a prop, and the **Idea gate** |
| 10 to 15 | The foundation chosen with numbers, the first slice, a durable worker, workflows and the customer door, your product as an MCP connector and an MCP App, and a security review before any user |
| 16 and 17 | Launch readiness measured, a pilot with real users under a contract of success, and the **MVP gate** |
| 18 to 21 | Debt paid down, the worker platform, tenant walls, deletion, personal data kept in its place, search by meaning, compliance as product work, every client tested on every release, and production readiness |
| 22 to 25 | Unit economics and billing, generative UI and Skills over MCP, a plugin and the directories, one repeatable channel, the founder operating system, and the **Launch gate** |
| 26 to 30 | A worker that learns under a gate, your moat, a company run by workers for a week without you, enterprise readiness, go-to-market and the financial model, the company story, the **Scale gate** and Demo Day |
| 31 | Exam preparation: revise your weak domains, then two unseen mocks against a gate you set in advance, and an honest booking decision |

**Multi-tenancy runs through the product.** From step 20 every request belongs to one person and one company. Any way for one company to reach another's data, memory or lessons fails a step outright, however good the rest is.

## Taking the academy as an FDE

An FDE is an engineer who goes into a client company to solve its problems with AI, beside its people, inside its systems and under its rules. That is close to what a founder does with a first customer, so most of this academy carries over directly. You do exactly the same classes, steps and grading as everyone else, on Ledger Desk or on your own tested idea; what changes is how you read them. The README's [For Forward Deployed Engineers](../README.md#for-forward-deployed-engineers) explains why.

**Where the academy teaches each part of an FDE's work:**

| What an FDE does | Classes |
| --- | --- |
| Find out what the client really needs, by asking, before building | The role-plays in classes 3, 7, 8, 16, 20, 22, 24 and 28 |
| Find the problem worth solving, from real conversations | 6 and 7 (steps 9, 11 and 12) |
| Agree the result, how it is measured and who signs it off (a contract of success), then run a pilot | 16 and 17 (steps 26 and 27) |
| Turn the client's expert knowledge into approved rules the AI follows and cites | 3, 5, 19 and 26 (steps 4, 8, 32 and 43) |
| Work inside the client's existing systems through a governed door | 10, 11 and 27 (steps 17, 18 and 45) |
| Keep an auditable case file for every piece of work | 12 (step 19) |
| Bring the work into the client's own Claude or ChatGPT | 13, 14, 23 and 24 (steps 21 to 23 and 38 to 40) |
| Prove it is safe: sign-in and roles, tenant walls, a security review, compliance | 12, 15, 19 and 20 (steps 20, 24, 30 and 33) |
| Prove it works: evals and a release gate | 4, 16 and 20 (steps 6, 25 and 34) |
| Prove it pays: what the work costs against what it is worth to the client | 4, 8 and 22 (steps 6, 13 and 36) |
| Hand over something that runs without you | 21, 25 and 28 (steps 35, 42 and 46) |

**Read twelve classes with an FDE lens.** Classes 3, 7, 8, 9, 13, 15, 16, 20, 21, 27, 28 and 30 each have an **As an FDE** note in [Part 2](#part-2-the-31-classes): the same graded work, read as a client engagement. Where a note suggests a line under **FDE lens** in `NOTES.md`, it is optional and ungraded.

**What is for founders only,** and still worth doing well: choosing a vertical and a beachhead, pricing and billing your own product, the four stage gates, the financial model, fundraising and the company story. Clients buy from people who understand their business, and these classes are where you learn it.

**After class 30: the client engagement sprint (optional, for FDEs).** Once step 51 is done, you can practise a whole engagement on one client problem, with the [Domain Switch Fork](domain-switch-fork.md#if-you-are-an-fde-solving-one-clients-problem) in a new private repository, never in this fork. Your instructor decides whether the class runs it, and with which client: a real organization that has agreed in writing who owns the work, or a simulated client the instructor plays, with synthetic data. In order:

1. **Engagement brief.** The problem in the client's words, the sponsor, the daily users, the client's expert, and the systems the work touches. Pick the matching pattern from the Domain Switch Fork's [types of problem](domain-switch-fork.md#types-of-problem-you-can-solve).
2. **Discovery inside the client.** Talk to the people who do the work and the people who own the result, with consent and roles only in your notes.
3. **Contract of success.** The result, by when, measured how, and who signs it off. This replaces a market price.
4. **Data boundary.** The client's data stays in the client's systems and accounts: adapters use the client's credentials, golden cases are anonymized or kept in the client's environment, and nothing of theirs enters any repository.
5. **Rewrite and pilot.** Keep the governed core, rewrite the domain layer with your AI, have the client's expert approve the rules, and run the pilot as the engagement.
6. **Handover pack.** The runbook, the release gate and the operating model, so the client's team runs it without you, and a five-minute walkthrough recorded for the sponsor.

The sprint isn't graded, adds nothing to PCSF-F, and changes nothing in this fork. It is the bridge from a company you built to a client you serve.

## How you work: your own fork, on your own computer

You work in your own copy of the academy, on your own computer, with two apps side by side: **Claude Code** (the **Code** tab of Claude Desktop) or **Codex**, where your AI writes and runs the work, and **GitHub Desktop**, where you read every change and keep it. Your AI never commits or pushes; you do. Class 1 sets it up, following [Step 00](../step-00-readiness-check) and the README's [Your first day](../README.md#your-first-day-from-fork-to-your-first-step).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/class-fork-and-step-loop-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="../assets/class-fork-and-step-loop-light.png">
  <img src="../assets/class-fork-and-step-loop-light.png" alt="Set up once, in class 1: your fork on GitHub, your folder on your computer, Claude Code or Codex with least access, and spending limits. Then, for every step: sync, write the main decision in your decision log before your AI sees it, build with your AI, gather the evidence, talk it over with your co-founder, and read the diff and commit and push it yourself in GitHub Desktop." width="100%">
</picture>

The top row is set up once, in class 1. The bottom row repeats for every step, and the commit is always your own.

**Set up once:**

1. **Fork the academy.** Signed in to GitHub, open [panaversity/learn-ai-native-startup](https://github.com/panaversity/learn-ai-native-startup), click **Fork** and choose your own account. If your company's strategy should stay private, make a private copy instead and add the grader as a collaborator ([SUBMITTING.md, section 1](../SUBMITTING.md#1-fork-the-repository)). A founding pair makes **one** fork between them.
2. **Clone your fork to your computer.** In GitHub Desktop, choose **File → Clone Repository**, pick `<your-username>/learn-ai-native-startup` (yours, not panaversity's), and click **Clone**. If asked how you'll use the fork, choose **For my own purposes**.
3. **Open the folder in Claude Code or Codex.** Either one reads the repo's `AGENTS.md` (Claude Code through `CLAUDE.md`), which tells it never to commit or push and never to write a real person's or customer's details into a file.
4. **Give your AI the least access it needs.** Let routine commands (installing, testing) run, and approve anything else yourself. Always refuse a `git push`, and any deploy or secret the step's prompt didn't ask for.
5. **Set spending limits before anything can spend.** A monthly limit on your model workspace (a limit, not an alert) before step 2, and a Cloudflare billing notification before your first deploy. Keys go only in a git-ignored `.env` or `.dev.vars`, never in a prompt, a chat or a commit.

**Then, for every step:**

1. **Sync.** On your fork's GitHub page click **Sync fork → Update branch**, then **Fetch origin** and **Pull origin** in GitHub Desktop.
2. **Read the step's README** and start a new session for the step. Write your "Done when" sentence at the top of the step's `NOTES.md`.
3. **Make the main decision yourself.** Close every AI app and write at least two options and your choice in `venture/docs/decision-log.md`. Where the decision comes *first*, commit it in GitHub Desktop before you ask your AI to plan; where it comes *after* the evidence, write it before you talk it through with your co-founder.
4. **Build it, prompt by prompt.** Paste the step's prompts in order, and read what your AI proposes before you approve it.
5. **Do the work only you can do.** Talk to real people, decide, sign off. A step that needs real conversations can't be finished by AI alone.
6. **Talk it through with your co-founder.** Argue the step's main decision with your AI, one question at a time. If its challenge changes your mind, add a new dated row to the decision log.
7. **Check it yourself.** Run the step's tests, go through its **Submission checklist**, and from step 20 run the cross-tenant tests. Your AI saying "it works" or "it's ready" is not a check.
8. **Read the diff, commit and push; tag only when the step is complete.** In GitHub Desktop read every changed file, commit and click **Push origin**. That is a progress commit, and every class ends with one. When the step is complete (checklist ticked, tests passing, evidence in, reflection written), in **History** right-click its last commit, choose **Create Tag…**, name it `step-NN-done`, and click **Push origin** again.

Your work stays in your own fork. A founding pair opens pull requests only inside their own fork. Never open a pull request to the academy's repository; you submit through the form in [SUBMITTING.md](../SUBMITTING.md#8-submit-your-work).

## How every class works

- **Read the book at home, before class.** The reading for each class is listed at the end of the class before it, under **Read before class N**. The links go to the steps' Learn first lessons.
- **Class opens with a recall and a short concept talk.** The instructor asks what you remember from last class, then spends 10 to 15 minutes on the new words and the big idea, with a Ledger Desk example. If you didn't read, a short catch-up gives you the minimum, but it is not enough to do the step well: read before you come.
- **Your main decision comes before your AI's.** With every AI app closed, you write two real options and your choice in the decision log. Then your co-founder argues the other side, and you decide. The grader checks that a *first* decision was committed before the work that builds it. **Changing your mind is allowed, and often right.** Don't rewrite the first entry: add a new dated row saying what you changed, what made you change it, and who decided. A changed decision with a reason shows judgment; a silently rewritten one hides it.
- **In class, you build.** You plan the step with your AI, read the plan, build or draft, and run the step's tests. The instructor shows how to check, never the answer.
- **Peer check: a classmate checks your work as a skeptic.** You swap seats and look for a claim without its evidence file, a request made as another company, a side effect that could run twice, a real name in a note. Tell each other what you found before you commit.
- **The class works through a few practice questions together.** The instructor picks homework questions that students find hard, and you argue them out in pairs before the answer is shown.
- **Every class ends with a progress commit.** Nobody leaves until the work done in class is checked, committed and pushed in GitHub Desktop. That commit shows where you are; it doesn't finish the step. You tag `step-NN-done` later, when the step's checklist, tests and evidence are complete, often at home.
- **The rest is done at home:** what the class didn't finish, the real-world work (interviews, sessions, the pilot, the channel), the step's practice questions without AI, the reflection in `NOTES.md`, and the reading for the next class.
- **Help fades as your skill grows.** In classes 1 to 4 the instructor runs the first prompt of each step and reviews the plan with you. In classes 5 to 15 you run the prompts and the instructor reviews your plans and your evidence. From class 16 you adapt the prompts to your own venture, and in classes 30 and 31 you work on your own, from a brief.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/class-rhythm-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="../assets/class-rhythm-light.png">
  <img src="../assets/class-rhythm-light.png" alt="One class: read the Learn first lessons at home; in class, write the main decision with every AI app closed, plan and build with your AI, check the evidence, and let a classmate check it as a skeptic; nobody leaves until the work is committed and pushed; after class, finish the step and the work with real people, answer the practice questions without AI and write the reflection. Four stage gates pass on honest evidence: Idea at step 15, MVP at step 27, Launch at step 42 and Scale at step 51." width="100%">
</picture>

**Work in each class.** The class length is left open, but the total work is not. These are the academy's own estimates, including the reading, in class and at home together, plus the time real people take. Nobody has measured them in class yet, so record your own hours in `NOTES.md`.

| Class | Steps | Total work |
| --- | --- | --- |
| 1 | 00, 01 | 4 to 6 hours (Step 00 takes 1 to 2 hours) |
| 2 | 02, 03 | about 11 hours |
| 3 | 04, 05 | about 9 hours, plus an hour with your expert |
| 4 | 06 | about 6 hours, plus the defence |
| 5 | 07, 08 | about 10 hours, plus two sessions with your partner or expert |
| 6 | 09, 10 | about 10 hours |
| 7 | 11, 12 | about 20 hours of work, over two to six weeks of interviews |
| 8 | 13, 14 | about 11 hours, plus five prototype sessions |
| 9 | 15 | about 6 hours, plus the defence |
| 10 | 16, 17 | about 15 hours |
| 11 | 18 | about 18 hours |
| 12 | 19, 20 | about 23 hours |
| 13 | 21 | about 13 hours |
| 14 | 22, 23 | about 20 hours |
| 15 | 24 | about 10 hours, plus the defence |
| 16 | 25, 26 | about 21 hours of work, over a pilot of three to eight weeks |
| 17 | 27 | about 6 hours, plus the defence |
| 18 | 28, 29 | about 26 hours |
| 19 | 30, 31, 32 | about 33 hours |
| 20 | 33, 34 | about 18 hours |
| 21 | 35 | about 10 hours, plus the defence |
| 22 | 36, 37 | about 18 hours |
| 23 | 38, 39 | about 22 hours |
| 24 | 40, 41 | about 18 hours of work, over four to six weeks of channel experiments |
| 25 | 42 | about 8 hours, plus the defence |
| 26 | 43, 44 | about 22 hours |
| 27 | 45 | about 15 hours |
| 28 | 46, 47 | about 20 hours, plus the week away |
| 29 | 48, 49 | about 19 hours |
| 30 | 50, 51 | about 20 hours, plus Demo Day |
| 31 | 52, 53, 54 | 26 to 34 hours, over at least two weeks |

The table adds up to about **493 hours**. With about 18 hours of practice questions on top, done at home after each step, the academy comes to about **511 hours** of work, plus the weeks real people take. At ten hours a week, plan on about a year; at twenty, about six to eight months. Some classes carry weeks of waiting on people: class 7 (two to six weeks of interviews), class 16 (a pilot of three to eight weeks), class 24 (four to six weeks of channel experiments) and class 28 (a week away). You can start the next class's reading and work while you wait, but you can't tag a gate step until its evidence is in.

**Classes are not weeks.** The 31 classes are units of work, not a timetable. A class can take one meeting or more, and your class can spread the academy over as many weeks as it needs.

### Real people take time: start early

The classes that stall are the ones that wait on people: an expert's hour, ten interviews, five prototype sessions, two or three pilot companies, a referral partner, a week away, a Demo Day audience. Each needs weeks of notice, so start each one a few classes before it is needed. Contact lists and names stay outside the repo.

| In class | Start this | Ready for |
| --- | --- | --- |
| 1 | Find your domain expert (Step 00's fourth check) and ask them for an hour | class 3 (step 4) |
| 5 | List about twenty people who fit your target profile and how you will reach each one, kept outside the repo | class 7 (step 12's interviews) |
| 7 | Ask the interviewees who cared most whether they would try a prototype later | class 8 (step 14's five sessions) |
| 12 | Approach two or three companies for the pilot, and agree dates and who signs off | class 16 (step 26) |
| 18 | Find a referral partner or association for your channel, and make first contact | class 24 (step 41) |
| 25 | Plan the week away with your pilot customers: dates, and who answers while you are away | class 28 (step 46) |
| 29 | Invite Demo Day's audience once the date is agreed: your expert, a customer, another founder | class 30 (step 51) |

Each of these classes also has a **Start now for later** line. If a person you counted on drops out, tell your instructor the same week, not at the gate.

### Which pathway is yours

Everyone does the same 55 steps, the same gates and the same grading. What changes is the help around them, so pick your pathway with your instructor before class 1, from your Step 00 results.

| You are | Your pathway | What it adds |
| --- | --- | --- |
| **New to code, Git or startups** (you have never written code, or you skipped Step 00's seven toolkit tests or failed two or more of them) | Normal track, with the **support pathway** below | Five checkpoints, guided sessions when one shows a gap, a buddy further along, and permission to take a class over two meetings |
| **An experienced engineer or founder** | Normal track, or the [fast track](#normal-track-and-fast-track) if your instructor admits you | Fewer meetings for the same work |
| **An FDE, or heading that way** | Either track, with the [FDE lane](#taking-the-academy-as-an-fde) | A client lens on twelve classes and an optional client sprint |

You can change pathway at the start of any milestone. Moving to the support pathway is a pace decision, never a penalty: your steps and grades stay.

**The support pathway.** This academy asks a lot of someone who is new to code and to startups at once. The support pathway keeps the standard and adds help:

- **Five checkpoints, never graded.** After classes 2, 4, 9, 15 and 21, you spend about 15 minutes with your instructor or a teaching assistant, with every AI app closed, and show three things on your own work: your last progress commit, explained file by file; your step's tests run, with one result read out loud; and one thing specific to that point in the academy:
  - **After class 2 (the Founder's Toolkit basics):** run your worker, point to where its turn cap and dollar cap stop it, and say what happens when one is hit.
  - **After class 4 (the end of Milestone 1):** run your golden set and say what one failing case tells you; find one call in the trace and work out what it cost.
  - **After class 9 (the Idea gate):** follow one claim in your gate memo to the interview note behind it; say the strongest argument against your decision.
  - **After class 15 (the MVP, before any user):** run the cross-tenant tests and read one result out loud; follow one job from its trigger to its result in the code.
  - **After class 21 (production ready):** explain one approval or deletion rule and the test that proves it; read one failed test and say what you would check next.
- **A guided session when a checkpoint shows a gap.** About 90 minutes, before the next class, where you redo the weak part yourself while someone watches and asks questions. Nobody does it for you.
- **Two meetings per class when you need them.** You may take any class over two meetings, and use the catch-up session after each milestone to finish. The work and the gates don't change; only the calendar does.
- **A buddy further along.** Your instructor pairs you with a study buddy who is comfortable with Git and the terminal, and you check each other's evidence before each tag.
- **Say it back.** After each class, write three sentences in `NOTES.md`, without AI, on the class's big idea in your own words. If you can't, that is the part to ask about first.
- **Plan on the standard pace or slower.** About 8 to 10 hours a week; the academy may take you more than a year, and that is fine.

If two checkpoints in a row show the same gap, your instructor may suggest repeating the milestone with the next cohort. Your finished steps and grades carry over.

### Normal track and fast track

Most classes take the **normal track**: the 31 classes in this guide. If you arrive with a startup or a product behind you, or as an experienced engineer, your instructor may put you on the **fast track**, which covers the same 55 steps (Step 00 to step 54) in **17 fast classes**. It saves meetings, not work: every step, main decision, test, gate, defence, role-play and AI-free challenge stays, and so do the 511 hours and the weeks real people take. Plan on 15 to 20 hours a week.

**Who it is for.** Before class 1, you pass all seven of Step 00's toolkit tests at the first try, you have finished its four founder checks, and you have a domain expert who has agreed to an hour in step 4. If you have an idea already tested with real people, you may start at F3 (step 7), as the academy allows. Your instructor decides, before class 1 or at the start of a milestone.

| Fast class | Normal classes | Steps | Ends with |
| --- | --- | --- | --- |
| F1 | 1 and 2 | 00, 01, 02, 03 | `step-03-done` when complete |
| F2 | 3 and 4 | 04, 05, 06 | Milestone 1: AI-free challenge and **defence**; the role-play from class 3 |
| F3 | 5 and 6 | 07, 08, 09, 10 | `step-10-done` when complete |
| F4 | 7 | 11, 12 | `step-12-done` when complete; the role-play from class 7 |
| F5 | 8 and 9 | 13, 14, 15 | Milestone 2: **Idea gate**, AI-free challenge and **defence**; the role-play from class 8 |
| F6 | 10 and 11 | 16, 17, 18 | `step-18-done` when complete |
| F7 | 12 and 13 | 19, 20, 21 | `step-21-done` when complete |
| F8 | 14 and 15 | 22, 23, 24 | Milestone 3: AI-free challenge and **defence** |
| F9 | 16 and 17 | 25, 26, 27 | Milestone 4: **MVP gate**, AI-free challenge and **defence**; the role-play from class 16 |
| F10 | 18 and 19 | 28, 29, 30, 31, 32 | `step-32-done` when complete |
| F11 | 20 and 21 | 33, 34, 35 | Milestone 5: AI-free challenge and **defence**; the role-play from class 20 |
| F12 | 22 and 23 | 36, 37, 38, 39 | `step-39-done` when complete; the role-play from class 22 |
| F13 | 24 and 25 | 40, 41, 42 | Milestone 6: **Launch gate**, AI-free challenge and **defence**; the role-play from class 24 |
| F14 | 26 and 27 | 43, 44, 45 | `step-45-done` when complete |
| F15 | 28 and 29 | 46, 47, 48, 49 | `step-49-done` when complete; the role-play from class 28 |
| F16 | 30 | 50, 51 | Milestone 7: **Scale gate**, AI-free challenge, **defence** and Demo Day |
| F17 | 31 | 52, 53, 54 | The exam steps, over at least two weeks |

**How a fast class works.** A fast class joins one or two normal classes, with more of the building done at home before the meeting. In the room: one recall and the concept talks, short; **both main decisions**, written and committed with every AI app closed, never left for home; the role-play, if there is one; then you plan and start the first step with your AI. Every fast class stays inside one milestone, so the defences, the gates, the AI-free challenges and the catch-up sessions fall where they do on the normal track.

**The rules that keep it honest:**

- **Same gates.** A fast-track step is graded exactly like a normal one, with the three things the score can't buy, the stage gates, the defences and the automatic-fail list.
- **The 80 percent rule.** After each step, answer its practice questions without AI. Each step needs 80 percent or better (8 of 10, 9 of 11 or 10 of 12); if you score lower, re-read the sections your misses point to and retake before the next fast class.
- **Nothing moves on unpushed.** A fast class starts only from your last step tagged and pushed, with its tests passing.
- **People set the pace, not the track.** Interviews, sessions and the pilot take as long as they take. Don't squeeze them into a week to keep up: the gate will show it.
- **Moving back is normal.** If a step is returned incomplete, or you score under 8 on two steps in a row, you move to the normal track at the next milestone. That is a pace decision, not a penalty: your steps and grades stay, and you join the class that comes next.

The catch-up sessions after each milestone are open to you too.

### Client role-plays and AI-free challenges

Two short activities run through the classes. Neither is graded; each leaves a short, honest note in your `NOTES.md`.

- **Client role-plays (classes 3, 7, 8, 16, 20, 22, 24 and 28, 10 minutes).** Real customers rarely say what they need, and a founder's first job is finding out. Each role-play runs just before the decision it informs, so what you learn can change your decision. Your buddy plays a client (an accountant, a shop owner, a partner at a practice) with a card from the instructor that you don't see; you ask questions until you know what they need, then swap roles with a different card. If you ask the "client" what to build, they will tell you that's what they'd pay you to figure out. Afterwards your buddy tells you, without marks, whether you found the real need, asked open questions, held back your solution until you understood the need, and said the need back to confirm it. Write three lines in `NOTES.md` under **Client role-play**: what the client said, what you learned, what you changed.
- **AI-free challenges (classes 4, 9, 15, 17, 21, 25 and 30, 20 minutes).** At each milestone, before the defence, with every AI app closed, you reason about your own company: price a job by hand, sort evidence from opinion, trace an injection, find a false positive in a pilot, diagnose a stuck morning, act on a weekly brief, or mark the claims an investor memo can't support. The point is to know you can still think when your AI is wrong or unavailable. Write one line in `NOTES.md` under **AI-free challenge**: what you found, and what you couldn't.

### The business-value sheet

An AI-native company sells the work, not the software, priced by the result. In class 8 (step 13's `venture/docs/first-price.md`, from interviews) and class 22 (step 36's `venture/docs/unit-economics.md`, from real usage) you add one table that says what the result is worth to the customer. The numbers below are illustrative, not measured: replace each with your customer's own figure and mark it *measured*, *from the customer* or *assumed*.

| Line | Example | Where it comes from |
| --- | --- | --- |
| Months closed per shop per year | 12 | The customer's own records, or the pilot's case files |
| Owner's hours saved per month | 8 | From interviews and the pilot, not guessed |
| Value of an owner's hour | $10 | From the customer |
| Bookkeeper cost replaced per month | $150 | What the customer pays today (from interviews) |
| Late-close cost avoided per month | $40 | Late fees, missed supplier credit, from the customer |
| Price paid to you per month | $90 | Your plan, from step 37 |
| Net value to the customer per month | $180 | 8 × $10 + $150 + $40, minus the price |

Two honest caveats belong under the table: time saved is not cash saved unless the owner uses it, and a bookkeeper replaced is only real if the customer stops paying them. Your own margin (price minus model, Cloudflare, Neon, Stripe and review costs) goes in your contribution statement, not in this table.

**In the pilot, add an adoption plan for each customer.** A product can pass every test and still go unused, so in class 16 add five lines to `venture/docs/onboarding.md` for each pilot customer:

| Line | What you write |
| --- | --- |
| First users | Who uses it first, and why them |
| Onboarding | How they learn it: a 15-minute call, a one-page guide, where questions and approvals arrive |
| Success measure | The number from the value sheet the customer will watch |
| Support | Who answers questions, reviews flagged cases and fixes failures, and how fast |
| 30-day review | When you meet the customer again, and what you will look at |

### Claude Code or Codex, and real costs, or the free route

The academy is built for a paid plan with **Claude Code** (Claude Pro or higher) or **Codex** (ChatGPT Plus or higher), because your AI works on your own folder. From step 2 your worker also **calls a model itself**, so it needs a little API credit in your company's own workspace, capped by a monthly spending limit you set before step 2.

**Unlike the other bootcamps, this one costs real money once real users arrive:** model calls that grow with customers, probably a domain, and a paid Cloudflare Workers plan from the pilot or launch. [Costs](costs.md) lists what you pay for, when, and the limits to set first. Nobody has measured a whole cohort's spend yet, so there is no honest total; what you control is the limit.

**Where to start the limit.** Set your model workspace's monthly spending limit at **$10** before step 2 (a limit, not an alert): the toolkit and the build cost cents to a few dollars a class. Raise it in small steps (say $5), and only when your usage records show what spent it and why. Before an expensive run (a load test, an eval series, the pilot), have your AI estimate it first and cap it, as those steps ask. From the pilot in class 16, real users set the spend: write a monthly estimate from your cost per job and the pilot's volume, and set the limit to that estimate plus a small margin, never to "unlimited". Write each class's spend in your progress tracker. If a limit stops a run, that is the limit working: read the records before you raise it.

**The free route.** If you can't pay for a coding agent, you can still do every class: **[The Quratulain Zero-Cost AI Workflow](quratulain-zero-cost-ai-workflow.md)** shows how. In short:

1. **Use Codex on ChatGPT's free plan** in your local clone, set to ask before running commands and editing files, with the same rule: never commit or push. You still fork, clone and use GitHub Desktop exactly as everyone else does.
2. **Run the worker on a free AI API** that supports tool calling, through Cloudflare AI Gateway, and write the provider's daily limit in `NOTES.md` in place of a spending limit.
3. **Never take a free model's word for it.** Free models make more mistakes and often say "done" when it isn't. Your proof is the evidence, the tests and the cross-tenant suite, never the model's report.
4. **Price the paid model from its price page** where a step measures cost, and say so.
5. **Write down what you couldn't do for free,** and the substitute you used, in that step's `NOTES.md`. Graders accept an honest substitute; they fail a pretend one.

Real users still cost something once you launch, on any route: the free route covers building, not running a company.

**What you do differently in each class.**

| Class | Paid or limited, beyond your coding agent | What you do on the free route |
| --- | --- | --- |
| 1 | Nothing | Codex on ChatGPT's free plan, as the Quratulain Zero-Cost AI Workflow describes, with the same never-commit rule. |
| 2 | A little model API credit in a workspace or project with a monthly spending limit (cents for this class) | Codex on ChatGPT's free plan, and the worker on a free AI API that supports tool calling, through Cloudflare AI Gateway; write the provider's daily limit in `NOTES.md` in place of a spending limit. |
| 3 | Cloudflare and Neon on their free plans | The same; nothing here needs a paid plan. |
| 4 | Model API credit for two eval runs on two models (a dollar or two) | Run the eval on two free models through AI Gateway, and price the paid model you would use from its price page; say so in `eval-report.md`. |
| 5 | ksor is open source and runs on your machine | The same; nothing here needs a paid plan. |
| 6 | Nothing | The same; nothing here needs a paid plan. A free AI's web research needs every source opened and checked by hand. |
| 7 | Nothing | The same; interviews cost nothing but time. |
| 8 | A few cents of model credit to time one real job for the cost model | Price the paid model you would use from its price page and say so; the prop can run on a free model. |
| 9 | The other company's AI for the second opinion (either one's free plan is enough) | The same. |
| 10 | Model API credit for the two comparison workers (a few dollars). Cloudflare and Neon on their free plans | Build both workers on a free model through AI Gateway, and price the hosted harness from its price page; say so in the memo. |
| 11 | Model API credit for the fifty-job run (a few dollars). R2 and Durable Objects on Cloudflare's free allowance | Run the fifty jobs on a free model through AI Gateway, and price the paid model from its price page; tests run from recorded answers either way. |
| 12 | Workflows, Queues and Cron Triggers on Cloudflare's free plan; WhatsApp's free Cloud API test number | The same, with a free model through AI Gateway. |
| 13 | A Claude plan and a ChatGPT plan that can add a custom connector (check each plan's current terms), and a little model credit for the eval | Test in whichever client your free plan lets you add a connector to, run the tool-selection eval on a free model, and write which client you couldn't test in `NOTES.md`. |
| 14 | The Claude and ChatGPT plans that render MCP Apps (check each one's current support; Tasks, Events and elicitation are still rolling out in some clients) | Test in the client your free plan allows, use the text answer and the two-call fallback where it shows no screen, and say so in `NOTES.md`. |
| 15 | A little model credit for the attack run (cap it) | Run the attack run on a free model with the same cap, and say so in the review. |
| 16 | Model credit for real pilot traffic under your spending limit, and probably a domain; a paid Cloudflare Workers plan may be needed from here or at launch ([docs/costs.md](costs.md)) | Keep model calls on a free AI API through AI Gateway while the pilot is small, and write the provider's limit and what you'll pay when you outgrow it in `NOTES.md`. |
| 17 | The other company's AI for the second opinion (a free plan is enough) | The same. |
| 18 | Model credit for the router's trial runs and the open-weight model (a few dollars) | Run the trial on free models through AI Gateway, including an open-weight one, and price paid ones from their price pages. |
| 19 | Workers AI embeddings (`bge-m3`) fit the daily free allowance for the build. The privacy filter runs in a Cloudflare Container, which needs the Workers Paid plan | Run the filter on your own computer for the evaluation and tests, and write down that production needs the paid plan. |
| 20 | Model credit for connector eval runs through the Claude API (cents to a few dollars a run; estimate first) | Run the eval on a free model through AI Gateway between releases, and run it through the Claude API under a small spending limit before a release you announce; say so in the client matrix. |
| 21 | Model credit for the load test, estimated and capped first | Load-test with recorded model answers for the model step, and say which part of the load you couldn't test for free. |
| 22 | Stripe in test mode is free (or your country's processor's official sandbox) | The same. |
| 23 | A little model credit for the intent eval | Run the intent eval on a free model, test screens in the client your free plan allows, and note where Skills over MCP isn't available to you. |
| 24 | The AI apps that install plugins and accept submissions (check each one's current terms) | Build the plugin and the packages, submit where your free plan allows, and say which submission waits for a paid plan. |
| 25 | Nothing | The same; the brief can run on Cron Triggers with a free model. |
| 26 | Model credit for dreaming and the gate (run dreams weekly, never daily, on the cheapest model that qualifies) | Run dreaming and the gate on free models, and say so in the learning report. |
| 27 | A vendor's sandbox account for the adapter (free for developers at QuickBooks and Xero; check current terms) | The same. |
| 28 | Model credit for the internal workers. Better Auth's SSO plugin is open source | Run the internal workers on a free model, and say so in the week-away log. |
| 29 | Nothing | The same. |
| 30 | The other company's AI to check every claim in the memo | The same; the demo can run on whatever your product runs on. |
| 31 | For the scorer and the drills. Steps 52 to 54 deploy nothing and use no paid service; the PCSF-F exam fee is published by Panaversity with each sitting | The same. |

**What it costs you.** Time, not points. Free models need more rounds on the hard steps. Every step is graded the same way on the free route, and every step can still score 10 of 10.

## Exam-style practice: scenario-based questions

PCSF-F is 105 questions in 180 minutes: about 1 minute 43 seconds a question. Most are short **scenarios** about another startup at a moment of decision, and some show an exhibit, ask for a calculation or ask for the right order. Every wrong choice sounds reasonable, so the skill being tested is judgment: picking the best answer for that situation, not recalling a definition.

An example, from step 7's practice questions:

> A founder has evidence that two groups need their product: large retail chains and independent shops with one to three outlets. They can reach many independent shop owners through a trade association they belong to. Which beachhead fits the academy's definition best? *Choose one.*
>
> - **A.** Independent shops with one to three outlets, reached through the trade association the founder can use
> - **B.** Whichever group replies first to a mass email campaign sent to both groups in the same week
> - **C.** Large retail chains, because each pays far more per contract than any small shop and needs fewer sales
> - **D.** Both groups at once, so the company learns from each kind of customer in parallel and keeps options open

<details>
<summary>Answer</summary>

**A**. A beachhead is the narrowest group you can reach, serve and win first. (B) replies to one email are a weak basis for choosing where to win first; (C) bigger contracts mean longer sales and more requirements, and the founder can't reach them yet; (D) two beachheads split the founder's time and evidence. *Domain 2, Idea Validation and Customer Discovery (2.1 Vertical, Beachhead and Business Model).*

</details>

The academy's two mocks spread their 105 questions over the exam guide's eight domains:

| Domain | Questions |
| --- | --- |
| 1. The AI-Native Founder's Toolkit | 7 |
| 2. Idea Validation and Customer Discovery | 12 |
| 3. Market Entry and Defensibility | 7 |
| 4. Building Universal AI Applications | 52 |
| 5. Trust: Security, Compliance and Honest Evidence | 8 |
| 6. Product-Market Fit | 6 |
| 7. Unit Economics, Pricing and Growth | 9 |
| 8. Scaling a Company That Runs Without Its Founder | 4 |

**Every step has practice questions: do them at home.** Steps 1 to 51 each end with ten to twelve questions in this style, 540 in all. After finishing a step, answer them all on your own, without AI, in under two minutes each. Then open the answers at the end of the section. Each answer says why every wrong choice is wrong, which domain and objective it tests, and which section to re-read for a miss. Record your score, and the domain of each miss and the section you re-read, in `NOTES.md`: the grader checks that record, never the score itself, and class 31 gathers them by domain.

**In class,** the instructor works through a few of the harder homework questions with the class, and you argue them out in pairs before the answer is shown. The timed sittings come in class 31: a diagnostic, then the academy's two 105-question mocks, **Mock A** and **Mock B**, on different days, and a readiness gate set in advance before you book: Mock A at 75 percent or better (79 of 105), then Mock B at 80 percent or better (84 of 105) with no domain below 70 percent.

**One rule:** never paste a mock or practice question into an AI chat, and never copy one into your fork. The point is to find out what you know.

# Part 2: The 31 classes

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/class-milestones-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="../assets/class-milestones-light.png">
  <img src="../assets/class-milestones-light.png" alt="The 31 classes in eight milestones: classes 1 to 4, 5 to 9, 10 to 15, 16 and 17, 18 to 21, 22 to 25, 26 to 30, then 31. Classes 4, 9, 15, 17, 21, 25 and 30 end with a project defence. The stage gates are at classes 9, 17, 25 and 30. Class 31 is exam preparation, over at least two weeks." width="100%">
</picture>

Every class uses Claude Code or Codex (or the free route). A defence mark means the class ends a milestone, and its last step needs a recorded defence; a gate mark means that step is one of the four stage gates.

## Milestone 1: The Founder's Toolkit

*You can:* Direct Claude Code or Codex from a spec and tests, write Agent Skills, run and measure a small AI Worker, and deploy to Cloudflare with Neon.

### Class 1: Get set up: your founder workspace

**Academy:** [Step 00: Are You Ready? Readiness Check](../step-00-readiness-check) and [Step 1: Your Founder Workspace](../step-01-your-founder-workspace)

**New words:** **fork**, your own copy of the academy on GitHub, where all your company's work lives; **diff**, the exact lines a change adds and removes, which you read in GitHub Desktop before every commit; **least access**, letting your AI run only routine commands on its own, approving anything else by hand, and never letting it commit or push; **`venture/CLAUDE.md`**, your company's instructions, which Claude Code (and, through `venture/AGENTS.md`, Codex) reads at the start of every session; **decision log**, `venture/docs/decision-log.md`: every decision with its date, options, who decided, why, the evidence and what would change it; **Dr. Gilsdorf round**, one round of improvement: the AI grades the work out of 10 with reasons, you improve it, and you repeat until 9.5.

**By the end of this class, you can:**

- pass the four founder checks and decide, from the seven toolkit tests, whether you take the Founder's Toolkit or test out of it
- set up your fork, GitHub Desktop and Claude Code or Codex with least access, and start `venture/` with its instructions and its decision log
- work the Panaversity AI Method once, on your founder bio: a four-part brief, Dr. Gilsdorf rounds, and a diff you read and commit yourself

**Deliverables:** Your fork cloned with GitHub Desktop and opened in Claude Code or Codex; `step-00-readiness-check/NOTES.md` with the four founder checks (your hours, your monthly budget, your venture in two sentences, your role and your expert's role, with no personal details) and your toolkit-test results, tagged `step-00-done`; `venture/` with `CLAUDE.md`, `AGENTS.md`, `docs/decision-log.md` and your founder bio, improved in rounds, tagged `step-01-done`.

**Description:** This academy is where you start a company whose work is done by AI Workers, and today you set up the place where all of it happens. In Part A you do Step 00: the four founder checks everyone needs (time for real people, accounts and a written budget, your venture, and your expert), and the seven toolkit tests that let experienced builders skip steps 1 to 6. In Part B you set up your workspace for good: your fork, GitHub Desktop, and Claude Code or Codex in its three roles, as your co-founder, your developer and your domain expert. You start `venture/`, the one folder your company grows in from step 1 to step 51, with the instructions your AI reads every session and the decision log you keep to the end. What you learn to check: nothing reaches your company's files until you have read its diff and committed it yourself.

**Main decisions in this class:** step 01, how your co-founder must work with you, in `venture/CLAUDE.md` (before the build).

**In class:** Part A: fork and clone, open the folder in Claude Code or Codex with least access, and the four founder checks (Step 00, instructions 1 to 3); the toolkit tests are taken at home, one at a time. Part B: step 01 instructions 1 to 5: install the tools, start the session, start `venture/`, write the brief for your founder bio, and meet your co-founder.

**Common setup problems.** If something goes wrong, look here first:

| What you see | Likely cause | Fix |
| --- | --- | --- |
| Push fails with a permission error | You cloned `panaversity/learn-ai-native-startup`, not your fork | Clone again, choosing `<your-username>/learn-ai-native-startup` |
| Your AI commits or pushes, or asks to | Its access is too wide, or the folder isn't the repo root | Refuse it; open the repo root so it reads `AGENTS.md`, and approve commands one by one |
| Your AI can't see `AGENTS.md` or `CLAUDE.md` | You opened a step folder, not the repo root | Open `learn-ai-native-startup` itself |
| A real name or phone number is in `NOTES.md` | Founder checks written with personal details | Replace it with a role before you commit; never commit a person's details |
| Your AI wrote the decision for you | You asked before writing your own options | Close the session, write two options and your choice in the decision log, commit, then ask it to argue the other side |
| A founding pair has two forks | Each partner forked | Keep one fork, owned by one partner, and add the other as a collaborator |
| Push is rejected because the fork is behind | The academy was updated since you cloned | **Sync fork** on GitHub, then **Fetch origin** and **Pull origin**, then push |

**At home:** The toolkit tests you want to try, and Step 00's `NOTES.md`, tagged `step-00-done`; finish step 01: improve the bio in Dr. Gilsdorf rounds, read the whole diff and commit it, tag `step-01-done` and push; the eleven practice questions without AI, with your score in `NOTES.md`; the three reflection lines; the reading for class 2.

**Start now for later:** Find your domain expert (Step 00's fourth check) and ask them for an hour, ready for class 3 (step 4). Real people need weeks of notice; see [Real people take time](#real-people-take-time-start-early).

**AI plan:** Claude Pro or higher (Claude Code in the **Code** tab of Claude Desktop) or ChatGPT Plus or higher (Codex). No model key is needed yet. **Free route:** Codex on ChatGPT's free plan, as the Quratulain Zero-Cost AI Workflow describes, with the same never-commit rule.

**Read before class 2** (at home; class 2 opens with a recall of this reading, so read it before you come):

- Step 2: How AI Workers Work: [21.1 What is an agent, in code?](https://agentfactory.panaversity.org/building-ai-workers/agent-loop-by-hand/what-an-agent-is-in-code/); [21.8 The stops you add yourself](https://agentfactory.panaversity.org/building-ai-workers/agent-loop-by-hand/the-stops-you-add-yourself/); [17.1 MCP in one picture](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/mcp-in-one-picture/)
- Step 3: Code You Can Direct: [32.8 Set up once, and build with Claude Code](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/set-up-once-with-claude-code/); [13.1 You read, the agent writes](https://agentfactory.panaversity.org/building-ai-workers/programming-fundamentals/you-read-the-agent-writes/); [13.11 Tests first](https://agentfactory.panaversity.org/building-ai-workers/programming-fundamentals/tests-first/); [15.3 Layers of trust](https://agentfactory.panaversity.org/building-ai-workers/code-review/why-review-changes/)

**If you read only one:** [21.8 The stops you add yourself](https://agentfactory.panaversity.org/building-ai-workers/agent-loop-by-hand/the-stops-you-add-yourself/), because it explains the caps you will set on your first worker in class 2, before it can run up a bill.

### Class 2: How AI Workers work, and code you can direct

**Academy:** [Step 2: How AI Workers Work](../step-02-how-ai-workers-work) and [Step 3: Code You Can Direct](../step-03-code-you-can-direct)

**New words:** **token**, the unit a model reads and writes, and the unit it is priced in; **tool**, a function your code offers the model, with a name, a description and an input schema; the model asks, your code runs it; **stop reason**, the field in each model response that says why it stopped: it finished, it wants a tool, or it hit a limit; **turn and dollar caps**, limits your code checks before every model call, so a worker always stops by itself; **recorded answer**, a saved model response the tests replay, so tests need no key and cost nothing; **spec**, a short description of what the code must do, including its edge cases, written before any code; **failure test**, a test that fails until the code is right, written by you before the AI writes the code.

**By the end of this class, you can:**

- build a tiny AI Worker by hand for your venture: one model call, one tool, a loop with caps, and a trace of every call
- test the worker from a recorded answer, with no key and no cost, and read its trace to say what it did and what it cost
- write a spec and failure tests yourself, let Claude Code or Codex write the code until they pass, and review it with a checklist

**Deliverables:** `venture/toolkit/tiny-worker/` with its caps, one tool, `trace.json` from one real run and a test from a recorded answer, tagged `step-02-done`; `venture/toolkit/match-bank-line/` (or your venture's function) with your `SPEC.md`, `match.test.ts` written by you, `match.ts` written by the AI, and your `REVIEW.md`, tagged `step-03-done`; your caps and your edge cases as your decisions in the decision log.

**Description:** Your company will sell work done by an AI Worker, so first you see one work, by hand. In Part A you build a tiny worker for your venture: given a bank line, it looks up the business's categories with a tool and suggests one. It has one model call, one tool and a loop that stops at a turn cap or a dollar cap, and every call is traced. You set the model key's spending limit before the first call, and the worker's test replays a recorded answer, so it needs no key. In Part B you learn the build method you will use in every technical step: you write the spec and the failure tests, the AI writes the code until they pass, and you review it. What you learn to check: the trace and the tests say what happened; the AI's summary doesn't.

**Main decisions in this class:** step 02, the worker's turn and dollar caps (before the build); step 03, the spec's edge cases: what counts as a match (before the build).

**In class:** Part A: step 02 instructions 1 to 4: start the session, set the key and its spending limit first, decide the caps, build the loop and run it once for real. Part B: step 03 instructions 1 to 3: read the code first, then write your spec and failure tests yourself, with your edge cases as your decision.

**At home:** Step 02's test with no key, the talk-through and the commit, tagged; step 03: let the AI write the code until your tests pass, review it with the checklist in `REVIEW.md`, talk it through and commit, tagged; the twenty-one practice questions (eleven for step 02, ten for step 03) without AI; the reflection lines; the reading for class 3.

**AI plan:** Claude Pro or higher (Claude Code in the **Code** tab of Claude Desktop) or ChatGPT Plus or higher (Codex), plus a little model API credit in a workspace or project with a monthly spending limit (cents for this class). **Free route:** Codex on ChatGPT's free plan, and the worker on a free AI API that supports tool calling, through Cloudflare AI Gateway; write the provider's daily limit in `NOTES.md` in place of a spending limit.

**Read before class 3** (at home; class 3 opens with a recall of this reading, so read it before you come):

- Step 4: Agent Skills: [Chapters 12 to 20](https://agentfactory.panaversity.org/building-ai-workers/overview/); [16.1 From a prompt you repeat to a skill](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/from-a-prompt-to-a-skill/); [16.2 Choosing the right piece](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/choosing-the-right-piece/); [16.3 Writing a skill with the expert](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/writing-a-skill-with-the-expert/); [16.9 Installing is a trust decision](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/installing-is-a-trust-decision/)
- Step 5: The Cloud in an Afternoon: [19.2 Tables, rows and keys](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/tables-rows-and-keys-from-zero/); [19.8 Row-level security](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/row-level-security/); [19.17 A database behind a stateless server](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/a-database-behind-a-stateless-server/)

**If you read only one:** [16.3 Writing a skill with the expert](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/writing-a-skill-with-the-expert/), because class 3's expert skill is written with your expert, and this lesson shows how to get their method out of their head.

### Class 3: Agent Skills and the cloud in an afternoon

**Academy:** [Step 4: Agent Skills](../step-04-agent-skills) and [Step 5: The Cloud in an Afternoon](../step-05-the-cloud-in-an-afternoon)

**New words:** **Agent Skill**, a folder with a `SKILL.md` that tells the AI how to do one kind of task, the same way every time; **progressive disclosure**, the AI reads only each skill's short description until a task needs it, then loads the rest; **expert skill**, a skill that captures a piece of your expert's craft, written from their words, not invented by the AI; **Durable Object**, a small Cloudflare object with its own state, one per key, which survives between requests; **row-level security (RLS)**, a rule in the database that lets each company read only its own rows, even if a query forgets to filter; **tenant**, one customer company on your platform; many tenants share it, and none may see another's data.

**By the end of this class, you can:**

- write two Agent Skills, a founder skill and an expert skill from an hour with your expert, test both and fix the description the AI misuses
- deploy a Cloudflare Worker with a Durable Object and a Neon table under row-level security, with a billing notification set first
- prove the tenant wall: a query as one company that cannot see another's rows, then delete everything you deployed

**Deliverables:** `venture/skills/` with your founder skill and your expert skill (copied to `.claude/skills/` and `.agents/skills/`) and `TESTS.md` with real inputs, tagged `step-04-done`; `venture/toolkit/cloud-afternoon/` with `/hello`, `/count/<company>` and `/rows`, the proof that one company can't read another's rows, and `CLEANUP.md` showing what you deleted, tagged `step-05-done`.

**Description:** Your expert's judgment is the most valuable thing your company owns, and today it lives in one person's head. A skill is the first place it goes on paper. In the first half you write two Agent Skills: one for founder work you will repeat, and one that captures how your expert decides something real, for Ledger Desk whether a transaction is a business expense or the owner's personal spending. Before you write it, you rehearse the conversation with your expert in a role-play. In the second half you meet the cloud once, on something small: a Worker, a Durable Object and a Neon table that each company can read only its own rows of. It is your first lesson in multi-tenancy, the rule that runs through the whole academy. What you learn to check: a skill is tested on real inputs, and a tenant wall is proved by a query that fails.

**Main decisions in this class:** step 04, what the expert skill covers, and when it should be picked (before the build); step 05, what the tenant wall must prove, and which query must fail (before the build).

**In class:** Step 04 instructions 1 to 3: start the session, write the founder skill, and plan the expert session (after the role-play); step 05 instructions 1 to 4: set the billing notification first, deploy the Worker and the Durable Object, add Neon with row-level security, with your decision on what the wall must prove written first.

**Client role-play (10 minutes):** Your buddy plays your expert, an accountant who has never written their method down, with a card from the instructor; you ask about the last few transactions they had to decide on until you can state one rule in their words, before you decide what the expert skill covers.

**As an FDE:** Your expert interview is the rehearsal for a client's expert on every engagement: their method becomes rules *they* approve, never rules you invent. Notice which questions got you a rule in their words, and which got you an opinion.

**At home:** The hour with your expert, then step 04's tests, the description fix, the talk-through and the commit, tagged; step 05: prove the wall, deploy and check, then delete it all and write `CLEANUP.md`, tagged; the practice questions without AI; the reflection lines; the reading for class 4.

**AI plan:** Claude Pro or higher (Claude Code in the **Code** tab of Claude Desktop) or ChatGPT Plus or higher (Codex). Cloudflare and Neon on their free plans. **Free route:** the same; nothing here needs a paid plan.

**Read before class 4** (at home; class 4 opens with a recall of this reading, so read it before you come):

- Step 6: Measure an AI Worker: [24.2 Golden sets](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/golden-sets/); [24.4 LLM-as-judge](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/llm-as-judge/); [21.12 What each call costs](https://agentfactory.panaversity.org/building-ai-workers/agent-loop-by-hand/tokens-caching-and-what-a-call-costs/); [29.1 Tokens and why output varies](https://agentfactory.panaversity.org/building-ai-workers/model-selection-and-cost/tokens-and-why-output-varies/); [29.3 Tiers: quality, latency and cost](https://agentfactory.panaversity.org/building-ai-workers/model-selection-and-cost/tiers/); [32.3 The model is the biggest bill](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-model-is-the-biggest-bill/)

**If you read only one:** [24.2 Golden sets](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/golden-sets/), because class 4 measures your worker against a golden set, and this lesson shows what makes a case worth keeping.

### Class 4: Measure an AI Worker

**Academy:** [Step 6: Measure an AI Worker](../step-06-measure-an-ai-worker)

**New words:** **golden set**, cases with the right answer for each, written with your expert, that every version of the worker must face; **held-out case**, a case kept out of the prompt and the examples, so the score shows how the worker does on work it hasn't seen; **code check**, a check written in code, such as an exact category match, run before any judge; **judge**, a model that grades an answer against a rubric, used only where code can't decide, and checked against your expert; **cost per job**, what one job costs, worked out from its tokens and the model's price; **project defence**, a short screen recording, in your own voice, walking through your own work at the end of a milestone.

**By the end of this class, you can:**

- write a golden set of twenty cases with your expert, and score the worker with code checks first and a judge second
- work out the cost of each call from its tokens, and compare a cheaper model on quality and cost
- defend the Founder's Toolkit in five minutes: it works, one job through the code, one call's cost, one decision you made yourself

**Deliverables:** `venture/toolkit/tiny-worker/golden/cases.jsonl` (twenty cases, with your expert), `promptfooconfig.yaml`, `provider.ts` and `eval-report.md` comparing two models on quality and cost per job; your "good enough" bar and your verdict on the cheaper model in the decision log; the AI-free challenge line and the Defence 1 link in `NOTES.md`, tagged `step-06-done`.

**Description:** A worker you can't measure is a worker you can't sell, price or improve. Your price, your margin and your promise to customers all rest on two numbers: how often the worker is right, and what each job costs. So you write twenty cases with your expert, each with the answer an accountant would give, check the worker's answers with code first and a judge second, and run the same set on a cheaper model. Before you see the numbers you write down what "good enough" means, so the numbers can't talk you into it afterwards. The class ends the Founder's Toolkit with the first AI-free challenge and your first defence. What you learn to check: a score is only as good as its cases, and a judge is only as good as its agreement with your expert.

**Main decisions in this class:** step 06, what "good enough" means, and whether the cheaper model meets it (after the evidence).

**In class:** Step 06 instructions 1 to 3: start the session, write the golden set with your expert's answers (bring them), and build the eval; your "good enough" bar written down before the first run; the AI-free challenge; then the defence rehearsal in pairs.

**AI-free challenge (20 minutes, every AI app closed):** With every AI app closed, take one job from your trace and work out its cost by hand from the tokens and the price page; then name one golden case your worker would get wrong and say why.

**At home:** Compare the cheaper model and write `eval-report.md`; your decision on the cheaper model; record Defence 1 (up to five minutes, your voice, a link the grader can open); the talk-through and the commit, tagged `step-06-done`; the practice questions without AI; the reflection lines; the reading for class 5.

**AI plan:** Claude Pro or higher (Claude Code in the **Code** tab of Claude Desktop) or ChatGPT Plus or higher (Codex), plus model API credit for two eval runs on two models (a dollar or two). **Free route:** run the eval on two free models through AI Gateway, and price the paid model you would use from its price page; say so in `eval-report.md`.

**Read before class 5** (at home; class 5 opens with a recall of this reading, so read it before you come):

- Step 7: Choose Your Vertical: [Sell the work, not the software](https://agentfactory.panaversity.org/from-skills-to-income/sell-the-work-not-the-software/); [How AI-native firms change whole industries](https://agentfactory.panaversity.org/from-skills-to-income/how-ai-native-firms-change-industries/); [Starting an AI-native services firm](https://agentfactory.panaversity.org/from-skills-to-income/starting-an-ai-native-services-firm/); [The numbers and the risks](https://agentfactory.panaversity.org/from-skills-to-income/the-numbers-and-the-risks/); [From Skills to Income](https://agentfactory.panaversity.org/from-skills-to-income/overview/)
- Step 8: The Founding Pair: [35.5 The role contract in code](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/the-role-contract-in-code/); [16.3 Writing a skill with the expert](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/writing-a-skill-with-the-expert/); [4.1 Six layers, six verbs](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/five-layers/); [the KSoR knows](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/ksor-knows/)

**If you read only one:** [Sell the work, not the software](https://agentfactory.panaversity.org/from-skills-to-income/sell-the-work-not-the-software/), because class 5 asks whether you sell finished work or software, and this page is the argument behind that choice.

## Milestone 2: Idea

*You can:* Show, with real conversations, that a real problem exists, that your solution fits it, and that a price could leave a margin.

### Class 5: Choose your vertical and your founding pair

**Academy:** [Step 7: Choose Your Vertical](../step-07-choose-your-vertical) and [Step 8: The Founding Pair](../step-08-the-founding-pair)

**New words:** **vertical**, one body of work for one kind of buyer, specific enough to test, price and deliver; not an industry; **beachhead**, the narrowest first group of buyers you can reach, serve and win; **selling the work**, charging for a finished result, such as books closed by a date, and taking responsibility for its quality; **PPP entry route**, how you enter a market incumbents own: piggyback on their platforms first, or start native with your own records; **founding pair**, an expert who knows the work as a professional and a builder who builds the AI Workers, with who-owns-what written down; **KSoR**, your approved knowledge record, built with ksor: the expert's rules, each with an example and a source, used by the worker only once the expert approves it; **review contract**, the agreement on how the expert reviews the worker's output and signs what customers rely on.

**By the end of this class, you can:**

- name one body of work, hear the case against it first, score it on eight tests with evidence, and choose a beachhead, a business model and an entry route
- write who owns what in your founding pair, how you decide and how you settle disagreements
- capture twenty of your expert's rules in a KSoR that admits none until the expert approves it, and write the first review contract

**Deliverables:** `venture/docs/vertical-decision.md` (the work named, the case against, the eight tests scored with evidence, the beachhead, work or software, the PPP entry route) and `venture/CLAUDE.md` rewritten as your company's instructions, tagged `step-07-done`; `venture/docs/founders.md`, `venture/ksor/` with twenty expert rules (examples and sources, approved by the expert), `governance.yaml` naming the expert as the approver, and `venture/docs/review-contract.md`, tagged `step-08-done`.

**Description:** The Idea stage starts with the choice most founders make too fast: what, exactly, your company does, and for whom. "AI for accounting" is an industry; "keeping the books for independent retailers with one to three shops, closed by the fifth working day" is a body of work you can test, price and deliver. You hear the strongest case against your vertical before you score it, then choose your beachhead, whether you sell finished work or software, and your entry route under the PPP strategy. Then you set up the founding pair: who owns what, and the expert's judgment as twenty approved rules in your knowledge record, the KSoR, so no rule reaches your worker until the expert signs it. You can build Ledger Desk, or bring an idea you have already tested with real people from today. What you learn to check: every score has evidence, and every rule has the expert's approval.

**Main decisions in this class:** step 07, the vertical, the beachhead, work or software, and the entry route (after the evidence); step 08, who owns what, and how the pair settles a disagreement (before the build).

**In class:** Step 07 instructions 1 to 5: name the work, hear the case against it, score the eight tests with evidence, and choose the beachhead and the model, with your choice written in the decision log before you talk it through; step 08 instructions 1 and 2: draft who owns what, with your decision on how the pair settles a disagreement written first.

**At home:** Step 07's rewritten `venture/CLAUDE.md`, the talk-through and the commit, tagged; step 08: the session with your expert to capture and approve the twenty rules in the KSoR, the review contract, the talk-through and the commit, tagged; the practice questions without AI; the reflection lines; the reading for class 6.

**Start now for later:** List about twenty people who fit your target profile and how you will reach each one, kept outside the repo, ready for class 7 (step 12's interviews). Real people need weeks of notice; see [Real people take time](#real-people-take-time-start-early).

**AI plan:** Claude Pro or higher (Claude Code in the **Code** tab of Claude Desktop) or ChatGPT Plus or higher (Codex). ksor is open source and runs on your machine. **Free route:** the same; nothing here needs a paid plan.

**Read before class 6** (at home; class 6 opens with a recall of this reading, so read it before you come):

- Step 9: A Problem You Can Test: [Starting an AI-native services firm](https://agentfactory.panaversity.org/from-skills-to-income/starting-an-ai-native-services-firm/)
- Step 10: Market and Competitors: [How AI-native firms change whole industries](https://agentfactory.panaversity.org/from-skills-to-income/how-ai-native-firms-change-industries/)

**If you read only one:** [Starting an AI-native services firm](https://agentfactory.panaversity.org/from-skills-to-income/starting-an-ai-native-services-firm/), because it shows what a services firm must prove before it builds, which is what your problem statement in class 6 sets out to test.

### Class 6: A problem you can test, and the market around it

**Academy:** [Step 9: A Problem You Can Test](../step-09-a-problem-you-can-test) and [Step 10: Market and Competitors](../step-10-market-and-competitors)

**New words:** **problem hypothesis**, who has the problem, how often, how badly in time or money, and what they do about it now, written so it can be proved wrong; **current alternative**, what people do about the problem today, even if it is a spreadsheet and a tired owner; **riskiest assumption**, the belief your idea depends on most, and the one to test first; **kill criterion**, the result that would make you drop or change the idea, written before you look; **bottom-up sizing**, a market size built from buyers you can count times what they pay, with every assumption stated; **work back**, start from the size of company you want, and work back to the revenue and customers it needs.

**By the end of this class, you can:**

- write your problem so a stranger could test it, sharpen it in rounds, and name its three riskiest assumptions with kill criteria
- map your competitors in four tiers, argue each one's strongest case, and mine their customers' public reviews
- size your market bottom-up with sources, find who holds the budget, check three trends, and work back from the company you want to build

**Deliverables:** `venture/docs/problem.md` (the hypothesis, the current alternative, three riskiest assumptions with what would have to be true and your kill criteria, and the case against), tagged `step-09-done`; `venture/docs/market.md` (competitors in four tiers with the strongest case for each, review mining, TAM, SAM and SOM bottom-up with a source for every number, the budget holder, three trends, and the road to scale), tagged `step-10-done`.

**Description:** A startup idea is a guess about someone else's problem. Today you write that guess so it can be proved wrong. "Small businesses hate bookkeeping" can't be tested; "owners of shops with one to three outlets spend six to ten hours a month on their books and find out about cash problems too late" can, and class 7 will. You write the first version yourself, sharpen it in rounds, and name the assumptions that would sink it, each with a kill criterion you set before you look. Then you look around: every problem worth solving already has someone solving it. You map the competitors, make the strongest case for each, size the market from public data, and work back from the company you want to the customers it needs. What you learn to check: every number has a source, and the evidence against is written with the same care as the evidence for.

**Main decisions in this class:** step 09, the problem hypothesis and its kill criteria (after the evidence); step 10, which competitor is the real threat, and whether the market can carry the company you want (after the evidence).

**In class:** Step 09 instructions 1 to 4: write the first version yourself, sharpen it in rounds, and find the riskiest assumptions and their kill criteria; step 10 instructions 1 to 3: map the competitors and argue their case.

**At home:** Step 09's case against, your decision on the hypothesis and its kill criteria, the talk-through and the commit, tagged; step 10's market size, budget holder, trends and road to scale, your decision, the talk-through and the commit, tagged; the practice questions without AI; the reflection lines; the reading for class 7.

**AI plan:** Claude Pro or higher (Claude Code in the **Code** tab of Claude Desktop) or ChatGPT Plus or higher (Codex). **Free route:** the same; nothing here needs a paid plan. A free AI's web research needs every source opened and checked by hand.

**Read before class 7** (at home; class 7 opens with a recall of this reading, so read it before you come):

- Step 11: Plan Customer Discovery: [Agree the checks](https://agentfactory.panaversity.org/managing-ai-workers/the-review-contract/agree-the-checks/)
- Step 12: Talk to Real People: no new book lessons; read the step and its Learn first list

**If you read only one:** [Agree the checks](https://agentfactory.panaversity.org/managing-ai-workers/the-review-contract/agree-the-checks/), because class 7 audits your own interview guide with the same discipline you use on AI work, and this page is that discipline.

### Class 7: Plan discovery, then talk to real people

**Academy:** [Step 11: Plan Customer Discovery](../step-11-plan-customer-discovery) and [Step 12: Talk to Real People](../step-12-talk-to-real-people)

**New words:** **target profile**, who exactly you interview: role, segment and company size, so the answers can be compared; **leading question**, a question that suggests its answer, such as "wouldn't it be great if..."; it gets a polite yes and no evidence; **probe**, a follow-up that asks for the story: "walk me through the last time", "what did you do then?"; **consent**, the person's agreement to be interviewed and to have anonymized notes kept, asked for at the start, every time; **debrief**, your notes on one interview, the same day: what confirmed your hypothesis, what challenged it, what surprised you; **synthesis**, after every five interviews, the evidence for and the evidence against, side by side, checked for balance.

**By the end of this class, you can:**

- write a target profile, an interview guide audited for leading questions, outreach, a consent script and an anonymized tracker
- hold real interviews about the last time, with no pitch, and debrief each one the same day with your skill
- synthesize the evidence for and against after every five, and update the problem after ten

**Deliverables:** `venture/docs/discovery/` with `target-profile.md`, `interview-guide.md` (your first draft and the audited version), `outreach.md` and `consent.md`, and `venture/evidence/discovery-tracker.csv` with no names, tagged `step-11-done`; `venture/evidence/interviews/INT-01.md` to `INT-10.md` (anonymized, with debriefs), `synthesis-1.md` and `synthesis-2.md`, and the problem updated after ten, tagged `step-12-done`.

**Description:** This is the class that separates founders from people with ideas. "Would you use an AI bookkeeper?" gets a polite yes and tells you nothing; "tell me about the last time you closed a month" gets a story, and the story is the evidence. In the room you plan discovery: whom to talk to first, a guide you write by hand before the AI audits it for questions that lead, outreach, consent and an anonymized tracker. Then you rehearse an interview with a classmate playing a shop owner. The interviews themselves happen outside the room, over the following weeks, on the calendars of real people. Some will tell you the problem is real and painful; some will tell you they solved it years ago. Both are worth hearing. What you learn to check: the evidence against is written with the same care as the evidence for, and an invented interview fails the step outright.

**How many meetings:** Plan two meetings, at least. The first plans discovery and rehearses an interview. The second, after your first five interviews (one to three weeks later), runs the first synthesis together, with every student's evidence against read aloud. Interviews continue at home until ten.

**Main decisions in this class:** step 11, whom you talk to first, and why them (before the build); step 12, what ten interviews say: the problem as it really is (after the evidence).

**In class:** Meeting 1: step 11 instructions 1 to 4: start the session, write the target profile, write your guide by hand and let the AI audit it, then outreach, consent and the tracker, with your decision on whom you talk to first written before the AI sees it; the interview rehearsal (role-play). Meeting 2: step 12 instruction 4, the first synthesis after five interviews, in pairs.

**Client role-play (10 minutes):** Your buddy plays a shop owner from your target profile, with a card from the instructor; you run the first ten minutes of your interview guide, asking only about the last time, until you have one real story, before you decide whom to talk to first.

**As an FDE:** Inside one client, discovery means two groups: the people who do the work and the people who own the result. As you plan your interviews, write one optional line in `NOTES.md` under **FDE lens**: if this were one client, who would be the sponsor, the daily users, the expert, and the person who signs off?

**At home:** Step 11's talk-through and commit, tagged; then the interviews themselves, at least ten real ones, each debriefed the same day with your `interview-debrief` skill; the second synthesis after ten, the problem updated, your decision, the talk-through and the commit, tagged `step-12-done`; the practice questions without AI; the reflection lines; the reading for class 8.

**Start now for later:** Ask the interviewees who cared most whether they would try a prototype later, ready for class 8 (step 14's five sessions). Real people need weeks of notice; see [Real people take time](#real-people-take-time-start-early).

**AI plan:** Claude Pro or higher (Claude Code in the **Code** tab of Claude Desktop) or ChatGPT Plus or higher (Codex). **Free route:** the same; interviews cost nothing but time.

**Read before class 8** (at home; class 8 opens with a recall of this reading, so read it before you come):

- Step 13: Price It Before You Build: [32.3 The model is the biggest bill](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-model-is-the-biggest-bill/); [32.4 Price your own worker](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/price-your-own-worker/); [37.1 Contribution, not profit](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/contribution-not-profit/); [The numbers and the risks](https://agentfactory.panaversity.org/from-skills-to-income/the-numbers-and-the-risks/)
- Step 14: The Prototype as a Prop: [27.1 Workflow or agent](https://agentfactory.panaversity.org/building-ai-workers/agent-architecture/workflow-or-agent/)

**If you read only one:** [32.3 The model is the biggest bill](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-model-is-the-biggest-bill/), because class 8 prices the work before you build it, and the model bill is the first line of that price.

### Class 8: Price it before you build, and the prototype as a prop

**Academy:** [Step 13: Price It Before You Build](../step-13-price-it-before-you-build) and [Step 14: The Prototype as a Prop](../step-14-the-prototype-as-a-prop)

**New words:** **price per result**, what a customer pays for one finished result, such as one closed month, set from what they spend today; **Contribution I**, the price of a result minus the model calls, runtime and review minutes it took; **sensitivity**, how much the contribution moves when one assumption moves, so you know which line matters most; **prop**, a prototype built only to start a conversation, not to prove a business; **core interaction**, the single moment your solution depends on, such as the owner answering three questions on their phone; **behaviour over opinion**, writing down what people did with the prop, not what they said about it.

**By the end of this class, you can:**

- build a small cost model in TypeScript, tests first, from tokens per job, runtime and review minutes
- set a first price per result from what your interviewees spend today, work out the contribution on paper, and find the line that matters most
- build only the core interaction as a prop, run it with five people, and change your solution from what they did

**Deliverables:** `venture/toolkit/cost-model/` with `model.ts` and `model.test.ts` (your tests first) and `venture/docs/first-price.md` (price per result, contribution for one customer, sensitivity, the line that matters most, and your business-value sheet), tagged `step-13-done`; `venture/prototype/` with its `README.md`, `venture/evidence/prototype-sessions.md` (five sessions, behaviour not opinions) and `venture/docs/solution-concept.md` updated from them, tagged `step-14-done`.

**Description:** Most founders set a price after they build, and find out too late that each job costs more than they charge. You do it the other way round. With a small cost model, tests first, you work out what a closed month costs in model calls, runtime and the accountant's review minutes, set a first price from what your interviewees say they spend today, and find the line that decides the margin. Then you build a prototype, but only as a prop: the one interaction your solution depends on, built with your AI and nothing more. You rehearse a session with a classmate, then show it to five people from your target profile and write down what each one did, not what they said. What you learn to check: the price comes from interview evidence, the cost from the model's price page, and the prop's verdict from behaviour.

**Main decisions in this class:** step 13, the first price per result (after the evidence); step 14, the one core interaction the prop shows (before the build).

**In class:** Step 13 instructions 1 to 3: break the job down, write the spec and the tests yourself, then let the AI build the cost model; step 14 instructions 1 and 2: find the core interaction (your decision, written first) and start the prop, after the session rehearsal (role-play).

**Client role-play (10 minutes):** Your buddy plays a shop owner trying your prop for the first time, with a card from the instructor; you say only what the task is, then watch and ask "what are you looking for now?", without explaining the screen, before you decide on the core interaction.

**As an FDE:** The business-value sheet is the business case an FDE agrees with a client's sponsor before building. Mark which numbers a client would have to give you, and which you could only measure in a pilot.

**At home:** Step 13: price it, find the line that matters, fill in the business-value sheet, your decision on the first price, the talk-through and the commit, tagged; step 14: finish the prop on synthetic data, run five sessions with people from your target profile, update the solution concept, the talk-through and the commit, tagged; the practice questions without AI; the reflection lines; the reading for class 9.

**AI plan:** Claude Pro or higher (Claude Code in the **Code** tab of Claude Desktop) or ChatGPT Plus or higher (Codex), plus a few cents of model credit to time one real job for the cost model. **Free route:** price the paid model you would use from its price page and say so; the prop can run on a free model.

**Read before class 9** (at home; class 9 opens with a recall of this reading, so read it before you come):

- Step 15: The Idea Gate: [Starting an AI-native services firm](https://agentfactory.panaversity.org/from-skills-to-income/starting-an-ai-native-services-firm/); [The numbers and the risks](https://agentfactory.panaversity.org/from-skills-to-income/the-numbers-and-the-risks/)

**If you read only one:** [The numbers and the risks](https://agentfactory.panaversity.org/from-skills-to-income/the-numbers-and-the-risks/), because the Idea gate in class 9 asks whether a first price could leave a margin, and this page names the risks behind that number.

### Class 9: The Idea gate

**Academy:** [Step 15: The Idea Gate](../step-15-the-idea-gate)

> 🚦 **The Idea gate.** Step 15 passes on the quality of your evidence and the honesty of your decision, never on whether the idea worked.

**New words:** **exit test**, the evidence a stage must show before you leave it; for Idea, problem-solution fit and a price that could leave a margin; **signal**, evidence of a real problem and a fitting solution: a story of the last time, money already spent, a request to try it; **compliment**, praise that costs the speaker nothing ("great idea!"); not evidence; **honest exit**, proceed, pivot, start as a service first, or park, argued from evidence; every one of them can pass; **second opinion**, the other company's AI (Codex for a Claude Code user, or the reverse) reviewing your gate decision.

**By the end of this class, you can:**

- put your evidence through the four gates and the playbook's exit questions, with every claim linked to its file
- argue the decision both ways, get a second opinion from another AI, and decide: proceed, pivot, start as a service first, or park
- defend the Idea gate in five minutes: the evidence for and against, your decision, the strongest argument against it, and what you changed

**Deliverables:** `venture/docs/idea-gate.md` (the four gates with linked evidence, the exit questions, the argument both ways, the second opinion and your decision), `vertical-decision.md` updated if the decision changes it, your decision in the decision log, the AI-free challenge line and the Defence 2 link in `NOTES.md`, tagged `step-15-done`.

**Description:** This is the end of the Idea stage, and its exit test. You put your evidence through four gates: the problem is real and specific; your solution fits the problem you found, not the one you assumed; you have enough signal to build; and a first price could leave a margin. Then you decide. If the owners you met close their books happily with their bank's free tool, the honest answer is "pivot" or "park", and saying so with evidence passes. The academy grades the quality of your evidence and the honesty of your decision, never whether the idea worked. The class ends with the AI-free challenge and your second defence. What you learn to check: every claim in the gate links to an interview, a session or a number you can show.

**Main decisions in this class:** step 15, proceed, pivot, start as a service first, or park (after the evidence).

**In class:** Step 15 instructions 1 to 4: put the evidence through the gates, argue it both ways, and decide, with your decision written before your co-founder argues against it; the AI-free challenge; the defence rehearsal in pairs (the stage-gate format).

**AI-free challenge (20 minutes, every AI app closed):** With every AI app closed, read one anonymized interview of a classmate's (or one of your own you haven't reread) and sort each of its claims into signal, compliment or opinion, then say which gate it bears on.

**As an FDE:** At the Idea gate a founder decides proceed, pivot or park; on an engagement the same evidence becomes a go or no-go with the client's sponsor. Ask yourself whether your memo would convince a sponsor who was not in the interviews.

**At home:** The second opinion from the other company's AI, Defence 2 recorded (up to five minutes, your voice, a link the grader can open), the talk-through and the commit, tagged `step-15-done`; the practice questions without AI; the reflection lines; the reading for class 10. If your decision is pivot or park, agree with the instructor how you continue (a pivot, or Ledger Desk) before class 10.

**AI plan:** Claude Pro or higher (Claude Code in the **Code** tab of Claude Desktop) or ChatGPT Plus or higher (Codex), plus the other company's AI for the second opinion (either one's free plan is enough). **Free route:** the same.

**Read before class 10** (at home; class 10 opens with a recall of this reading, so read it before you come):

- Step 16: Choose the Foundation: [Chapter 32. Choosing the Foundation](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/overview/); [32.1 The foundation, not the platform](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-foundation-not-the-platform/); [32.2 Claude Managed Agents first](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/claude-managed-agents-first/); [32.5 Why this open stack](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/why-this-open-stack/); [32.6 The fair alternative: the OpenAI Agents SDK](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-fair-alternative/); [32.7 When each foundation fits](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/when-each-fits/); [32.8 Set up once, and build with Claude Code](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/set-up-once-with-claude-code/); [Chapter 23. Hosted agents](https://agentfactory.panaversity.org/building-ai-workers/hosted-agents/overview/); [Chapter 22. Agent SDKs](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/overview/); [22.9 What an SDK still leaves to you](https://agentfactory.panaversity.org/building-ai-workers/agent-sdks/what-an-sdk-still-leaves-to-you/)
- Step 17: Architecture, Scope and CLAUDE.md: [33.2 Write the spec](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/write-the-spec/); [32.8 Set up once, and build with Claude Code](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/set-up-once-with-claude-code/); [27.1 Workflow or agent](https://agentfactory.panaversity.org/building-ai-workers/agent-architecture/workflow-or-agent/); [26.1 Why long sessions drift and bloat](https://agentfactory.panaversity.org/building-ai-workers/context-engineering/why-long-sessions-drift-and-bloat/); [4.1 Six layers, six verbs](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/five-layers/); [the SSoR tracks](https://agentfactory.panaversity.org/ai-worker-paradigm/the-architecture-in-one-picture/ssor-tracks/)

**If you read only one:** [32.1 The foundation, not the platform](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-foundation-not-the-platform/), because class 10 chooses what your workers run on, and this lesson frames the choice as a foundation you live with for years.

## Milestone 3: Build the MVP

*You can:* Choose a foundation with numbers, and build a durable, signed-in, multi-tenant, security-reviewed worker, reachable as an MCP connector and an MCP App inside Claude and ChatGPT, from your own spec and tests.

### Class 10: Choose the foundation and draw the first slice

**Academy:** [Step 16: Choose the Foundation](../step-16-choose-the-foundation) and [Step 17: Architecture, Scope and CLAUDE.md](../step-17-architecture-scope-and-claude-md)

**New words:** **harness**, the runtime around the model that runs the loop, the tools, the state and the waits; rented (Claude Managed Agents) or yours (Pi Durable); **durable**, able to survive a crash or a restart and carry on from where it stopped; **economy model**, a cheaper model that is good enough for a job, as measured, not hoped; **complete slice**, one professional outcome a customer pays for, covered end to end, as the MVP's first build; **architecture decision**, a choice about how the product is built, written down with its reason in `venture/product/CLAUDE.md`; **KSoR, SSoR and DSoR**, the three records you own: the KSoR knows (approved rules), the SSoR tracks (case files), the DSoR acts (the governed door).

**By the end of this class, you can:**

- build one small worker on two open harnesses, price the same job on a hosted one, try an economy model, and write a priced foundation memo
- choose the first complete slice and write its architecture on the book's six layers and three records, in `CLAUDE.md`, before any code
- hold the scope with an evidence rule, write the spec and its failure cases yourself, and get written data permission from your pilot customers

**Deliverables:** `venture/product/` set up once, with the comparison worker on Pi Durable and the OpenAI Agents SDK, and `venture/docs/foundation-memo.md` (two workers, one crash, the hosted price, the economy model, and your decision), tagged `step-16-done`; `venture/product/CLAUDE.md` with the architecture, `docs/architecture.md`, `venture/docs/scope.md` (five things the MVP won't do and the evidence rule), `spec.md` with failure cases, `docs/sessions/` and `venture/docs/data-permission.md`, tagged `step-17-done`.

**Description:** The MVP stage starts with two decisions you will live with for years. First, what your AI Workers run on: rent a complete hosted harness, or run the open stack (Pi Durable in Cloudflare Durable Objects, with Workflows and Neon), cheaper per job and open to any model but more of it yours to run. You build one small worker twice, crash it, price the same job on the hosted option, and write a memo whose numbers decide, not the book. Second, what the product is: the first complete slice, for Ledger Desk one month of books kept and closed for one small shop, end to end. Before your AI writes a line, you sketch the candidates and the architecture yourself, then write the scope, the spec and its failure cases. What you learn to check: decisions live in files every session reads, not in a long chat.

**Main decisions in this class:** step 16, rent a hosted harness or build on the open stack (after the evidence); step 17, the first complete slice, and five things the MVP won't do (before the build).

**In class:** Step 16 instructions 1 to 4: set up once, write the spec and tests yourself, build it twice and crash it; step 17 instructions 1 to 3: three slice candidates and the architecture sketched by you before the AI completes them, with your slice decision written first.

**At home:** Step 16: the economy model, the memo with your decision (written before your co-founder argues for the other foundation), the checklist review, the talk-through and the commit, tagged; step 17: the scope, the spec and its failure cases, session rules and permission, data permission from your pilot customers, the talk-through and the commit, tagged; the practice questions without AI; the reflection lines; the reading for class 11.

**AI plan:** Claude Pro or higher (Claude Code in the **Code** tab of Claude Desktop) or ChatGPT Plus or higher (Codex), plus model API credit for the two comparison workers (a few dollars). Cloudflare and Neon on their free plans. **Free route:** build both workers on a free model through AI Gateway, and price the hosted harness from its price page; say so in the memo.

**Read before class 11** (at home; class 11 opens with a recall of this reading, so read it before you come):

- Step 18: Build the Durable Worker: [Chapter 33. Building a Durable AI Worker on Cloudflare with Claude Code](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/overview/); [33.1 The ideas first](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/the-ideas-first/); [33.3 Build it step by step](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/build-it-step-by-step/); [33.4 One object per conversation](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/one-object-per-conversation/); [33.5 Waiting for a person](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/waiting-for-a-person/); [33.6 Test it the hard way](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/test-it-the-hard-way/); [33.8 When Claude Code gets it wrong](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/when-claude-code-gets-it-wrong/); [25.1 A prompt is code](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/a-prompt-is-code/); [25.7 Structured outputs](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/structured-outputs/); [25.9 Validate before use](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/validate-before-use/); [30.3 Images, documents and files](https://agentfactory.panaversity.org/building-ai-workers/shipping-claude-applications/images-documents-and-files/)

**If you read only one:** [33.4 One object per conversation](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/one-object-per-conversation/), because class 11 builds the worker, and one object per conversation is the idea everything else in it rests on.

### Class 11: Build the durable worker

**Academy:** [Step 18: Build the Durable Worker](../step-18-build-the-durable-worker)

**New words:** **one object per conversation**, each customer conversation gets its own Durable Object, with its own state, which survives a crash; **replay-safe**, safe to run again after a crash: a side effect that already happened is never done twice; **idempotency key**, a key saved with `api.memo()` before an outside call, so a retry finds the first result instead of acting again; **signed link**, an approval link that only the named reviewer can use, with an expiry, sent outside the chat; **hibernation**, a Durable Object sleeping while it waits for a person, so waiting costs nothing; **governed door (DSoR)**, the one port every action goes through, with authority checked in code, so the model never acts on its own say-so.

**By the end of this class, you can:**

- build your product's worker on Pi Durable, tests first: one object per conversation, the spec's tools, a record of its work, every action through the governed door
- record an expense from a message and a receipt photo, ask when the receipt can't be read, and wait days for a named reviewer's signed approval at no cost
- prove it the hard way, with a crash right after a side effect, two messages at once, a rejection and a deadline, then run fifty jobs and compare their cost with your step 13 model

**Deliverables:** `venture/product/` with the worker on Pi Durable, `src/tools/`, `src/dsor/` (the governed door and its adapter for your own store), receipts in R2 under the company's key, the approval by signed link, `test/contract/` and the hard tests passing from recorded answers, and `docs/cost-report.md` (fifty jobs against step 13's model); your approval decision in the decision log, tagged `step-18-done`.

**Description:** Now you build your product's AI Worker, Part IV's way. For Ledger Desk it categorizes a shop's transactions, asks the owner about the unclear ones, and prepares the entries for the accountant's approval; the owner can also just say "paid 4,250 to Metro Flour today" with a photo of the receipt, and the worker records it. It runs on Pi Durable, one Durable Object per conversation, so each conversation keeps its own state and survives a crash, and every action goes through one governed door. Before the build you decide which actions wait for a person. Then come the hard tests: a crash right after posting an entry must never post it twice. What you learn to check: a worker is proved by the tests that break it, and by the fifty-job cost report, not by a demo that went well.

**Main decisions in this class:** step 18, which actions wait for a person's approval (before the build).

**In class:** Part A: step 18 instructions 1 and 2: start the session, your approval decision written first, then the tests first, from your spec. Part B: instructions 3 and 4: build in steps, and build the approval.

**At home:** Step 18 instruction 5: break it (the crash, two at once, the rejection, the deadline), then fifty jobs and the cost report; your own review with the chapter's checklist; the talk-through and the commit, tagged `step-18-done`; the practice questions without AI; the reflection lines; the reading for class 12.

**AI plan:** Claude Pro or higher (Claude Code in the **Code** tab of Claude Desktop) or ChatGPT Plus or higher (Codex), plus model API credit for the fifty-job run (a few dollars). R2 and Durable Objects on Cloudflare's free allowance. **Free route:** run the fifty jobs on a free model through AI Gateway, and price the paid model from its price page; tests run from recorded answers either way.

**Read before class 12** (at home; class 12 opens with a recall of this reading, so read it before you come):

- Step 19: Workers Delegate, Workflows Execute: [Chapter 34. Workers Delegate, Workflows Execute](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/overview/); [34.1 Two kinds of durability](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/two-kinds-of-durability/); [34.2 Choosing the right mechanism](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/choosing-the-right-mechanism/); [34.3 How work arrives](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/how-work-arrives/); [34.4 Build the reconciliation Workflow](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/build-the-reconciliation-workflow/); [34.5 The handoff that can go wrong](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/the-handoff-that-can-go-wrong/); [34.6 Approval at two levels](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/approval-at-two-levels/); [34.7 Many conversations, one worker](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/many-conversations-one-worker/); [27.2 Workflow patterns](https://agentfactory.panaversity.org/building-ai-workers/agent-architecture/workflow-patterns/); [27.3 An orchestrator and its subagents](https://agentfactory.panaversity.org/building-ai-workers/agent-architecture/an-orchestrator-and-its-subagents/)
- Step 20: The Customer Door: [The Part IV overview](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/overview/); [35.5 The role contract in code](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/the-role-contract-in-code/); [18.1 Who is calling?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/who-is-calling/); [18.7 What may each person do?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/permission-per-tool/); [18.9 How does one connector serve many companies?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/what-a-tenant-is/); [18.10 Which company is this request for?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/where-the-tenant-comes-from/); [18.14 How does a company come in, change and leave?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/a-companys-life/)

**If you read only one:** [34.2 Choosing the right mechanism](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/choosing-the-right-mechanism/), because class 12 picks a mechanism for each job, and this lesson is the map: Workflow, Durable Object, Queue or schedule.

### Class 12: Workflows execute, and the customer door

**Academy:** [Step 19: Workers Delegate, Workflows Execute](../step-19-workers-delegate-workflows-execute) and [Step 20: The Customer Door](../step-20-the-customer-door)

**New words:** **Workflow**, a Cloudflare business process with ordered steps that survive restarts, such as the monthly close; **stable process ID**, an ID made from the business facts (the company and the month), so the same process can't start twice; **outbox**, events saved with the change that caused them, then sent by a consumer that accepts each event once; **case file (SSoR)**, an append-only record of everything that happened in one matter, such as one shop's October close; **organization plugin**, Better Auth's support for customer companies, their people, roles and invitations; **tenant module**, the one place that resolves the company and the person from the sign-in, the door's first check on every request.

**By the end of this class, you can:**

- build your business process as a Cloudflare Workflow with a stable process ID, an outbox, signed web events, a schedule and a case file per matter
- add sign-in for customer companies and their people with Better Auth's organization plugin, roles and invitations, with the company always from the sign-in
- open a WhatsApp channel where a linked number acts as its member, and prove with cross-tenant tests that one company can't reach another's work

**Deliverables:** `venture/product/` with the monthly-close Workflow (stable process ID, outbox and accept-once consumer, signed webhook, schedule, review inside the Workflow, coordinator with a stop switch, case file per matter) and one process run for real, tagged `step-19-done`; Better Auth with organizations, roles and invitations, every tool and process guarded by the tenant module, approval links, `/api/v1/...`, `/channels/whatsapp` linked by one-time code, and the first cross-tenant tests, tagged `step-20-done`.

**Description:** Your customer's work is more than a conversation: it is a business process with fixed steps that must run in order, survive restarts and happen once. For Ledger Desk, a schedule starts each shop's close on the first working day; the Workflow reconciles, posts what matches, waits for the owner and the accountant, and delivers the reports, and if anything restarts halfway, nothing happens twice. In Part B you open the customer door: many companies on one platform, each with its own people and roles, and the company always taken from the signed-in person, never from the model or anything typed. Then the owner can run the books from WhatsApp. What you learn to check: act as another company and try to reach this one's work, and a restart halfway must not repeat a step.

**Main decisions in this class:** step 19, which mechanism runs each job: Workflow, Durable Object, Queue or schedule (before the build); step 20, the roles, and what each may do (before the build).

**In class:** Part A: step 19 instructions 1 to 3: start the session, your decision on which mechanism runs each job written first, then tests for the handoff. Part B: step 20 instructions 1 to 3: tests first, then Better Auth with your roles decision written first.

**At home:** Step 19: build the process, run one for real, the talk-through and the commit, tagged; step 20: guard every tool and process, the WhatsApp channel, try to break it yourself, the talk-through and the commit, tagged; the practice questions without AI; the reflection lines; the reading for class 13.

**Start now for later:** Approach two or three companies for the pilot, and agree dates and who signs off, ready for class 16 (step 26). Real people need weeks of notice; see [Real people take time](#real-people-take-time-start-early).

**AI plan:** Claude Pro or higher (Claude Code in the **Code** tab of Claude Desktop) or ChatGPT Plus or higher (Codex). Workflows, Queues and Cron Triggers on Cloudflare's free plan; WhatsApp's free Cloud API test number. **Free route:** the same, with a free model through AI Gateway.

**Read before class 13** (at home; class 13 opens with a recall of this reading, so read it before you come):

- Step 21: Your Product as an MCP Connector: [Chapters 12 to 20](https://agentfactory.panaversity.org/building-ai-workers/overview/); [Chapter 17. Building connectors](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/overview/); [17.1 MCP in one picture](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/mcp-in-one-picture/); [17.2 A tool is its description](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/a-tool-is-its-description/); [17.4 Stateless servers](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/stateless-servers/); [17.7 What if a record tells the AI what to do?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/untrusted-output/); [Chapter 18. Securing connectors](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/overview/); [Two ways customers use your product](https://agentfactory.panaversity.org/from-skills-to-income/two-ways-customers-use-your-product/); [How it works on Claude and on OpenAI](https://agentfactory.panaversity.org/from-skills-to-income/how-it-works-on-claude-and-openai/)

**If you read only one:** [17.2 A tool is its description](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/a-tool-is-its-description/), because class 13 designs tools for the model, and this lesson shows why the description, not the code, decides whether a tool gets used.

### Class 13: Your product as an MCP connector

**Academy:** [Step 21: Your Product as an MCP Connector](../step-21-your-product-as-an-mcp-connector)

**New words:** **tool, resource, prompt**, the three things an MCP server offers: actions the model calls, data it reads, and templates a person picks; **tool description**, the words that tell the model when to use a tool; to the model, a tool is its description; **stateless server**, an MCP server that keeps nothing in memory between requests, so it scales and every request carries its own sign-in; **OAuth for MCP**, the sign-in a customer's Claude or ChatGPT does through Better Auth, so every call carries the person and the company; **annotations**, honest hints on each tool (read-only, destructive) that AI apps use to ask before acting; **tool-selection eval**, a set of realistic requests, each with the tool it should pick, run to measure whether the model chooses right.

**By the end of this class, you can:**

- design your connector's tools on paper for the model: clear names, descriptions that say when, tight schemas, errors that say what next, honest annotations
- build a stateless remote MCP server on Cloudflare with OAuth through Better Auth and one company per call, the same role contract as the worker
- test it in Claude on the web, Claude Desktop and ChatGPT, and measure tool selection with an eval

**Deliverables:** `venture/product/` with the MCP server at `/mcp` (Cloudflare's `createMcpHandler`), `src/tools/` shared with the worker, a few resources and one prompt, OAuth through Better Auth, the cross-tenant tests extended to the connector, `evals/tool-selection.jsonl` and its result, and screenshots from three clients; your tool design as your decision in the decision log, tagged `step-21-done`.

**Description:** Your customers already work inside AI apps such as Claude and ChatGPT, so today your product meets them there. A shop owner, in their own Claude, asks "what's still open for October's close?" and Ledger Desk answers from their books, and only theirs; their accountant approves the month in ChatGPT. You design the tools on paper first, because to the model a tool is its description: when to use it, what it needs, what went wrong and what to do next, and whether it changes anything. Then you build a stateless remote MCP server, signed in with OAuth through Better Auth so every call carries the person and the company, test it in three clients and measure how often the model picks the right tool. What you learn to check: the eval, not one lucky chat, says whether the tools are chosen right.

**Main decisions in this class:** step 21, the tools, their names, and which are destructive (before the build).

**In class:** Step 21 instructions 1 to 4: start the session, design the tools on paper (your decision, written first), tests first, then build the server.

**As an FDE:** The connector is how your work reaches a client's staff inside the AI apps they already use, signed in as themselves, with the client's own roles. Watch for anything that would need a client's administrator to approve it.

**At home:** Step 21: test it in Claude on the web, Claude Desktop and ChatGPT, measure tool selection, the talk-through and the commit, tagged `step-21-done`; the practice questions without AI; the reflection lines; the reading for class 14.

**AI plan:** Claude Pro or higher (Claude Code in the **Code** tab of Claude Desktop) or ChatGPT Plus or higher (Codex), plus a Claude plan and a ChatGPT plan that can add a custom connector (check each plan's current terms), and a little model credit for the eval. **Free route:** test in whichever client your free plan lets you add a connector to, run the tool-selection eval on a free model, and write which client you couldn't test in `NOTES.md`.

**Read before class 14** (at home; class 14 opens with a recall of this reading, so read it before you come):

- Step 22: Your First MCP App: Approve in the Chat: [Chapter 20. Interactive connectors](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/overview/); [20.2 When does a screen beat text?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/when-a-screen-beats-text/); [20.3 How does a tool get a screen?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/how-an-mcp-app-works/); [20.4 Who does a click act as?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/who-a-click-acts-as/); [20.5 Does hiding a tool protect it?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/hidden-is-not-protected/); [20.6 What can the page reach?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/the-sandbox/); [20.9 What if the AI app shows no screens?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/a-text-answer-behind-every-screen/); [MCP Apps field guide F1, Testing a page](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/field-guide-mcp-apps/#f1-testing-a-page); [How it works on Claude and on OpenAI](https://agentfactory.panaversity.org/from-skills-to-income/how-it-works-on-claude-and-openai/)
- Step 23: Long Work in the Chat: Tasks, Events and Confirmations: [20.1 What is an MCP extension?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/what-an-mcp-extension-is/); [20.14 How does a program sign in with no person?, section "What is the Tasks extension?"](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/machines-with-no-person/#what-is-the-tasks-extension); [Field guide: change notifications](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/field-guide-connectors/#change-notifications); [17.7 What if a record tells the AI what to do?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/untrusted-output/)

**If you read only one:** [20.4 Who does a click act as?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/who-a-click-acts-as/), because class 14 puts a screen in the chat, and every click on it must act as the signed-in person, which this lesson explains.

### Class 14: Your first MCP App, and long work in the chat

**Academy:** [Step 22: Your First MCP App: Approve in the Chat](../step-22-your-first-mcp-app) and [Step 23: Long Work in the Chat: Tasks, Events and Confirmations](../step-23-long-work-in-the-chat)

**New words:** **MCP App**, a tool that returns its own interactive screen, rendered by Claude and ChatGPT inside the conversation through one standard API; **`ui://` resource**, the bundled screen a tool points to, served by your server; **text answer**, the plain answer every screen has behind it, for AI apps that show no screens; **Task**, a handle a customer gets at once for long work, to check its status or collect the result later; **Event**, a message your server sends the customer's AI app when something happens, such as "the close is waiting for you"; **elicitation**, a confirmation the server asks for before an irreversible action, with its state sealed and bound to the person who asked.

**By the end of this class, you can:**

- build the review screen as an MCP App: a text answer behind it, every click a tool call checked on your server, the host's theme, a small payload
- let a customer start long work from the chat as a Task on your Workflow, follow it, and hear about it through Events
- make every irreversible action ask for a confirmation through elicitation, with a sealed request state and a plain two-call fallback

**Deliverables:** `venture/product/` with the review screen as a `ui://` resource, its text answer, server-side checks on every click and the accessibility test, and `claude.png`, `chatgpt.png` and `text.png`, tagged `step-22-done`; Tasks on the step 19 Workflow (`tasks/get`), Events such as `close.waiting_for_you` and `close.ready_to_approve`, confirmations with a sealed, bound request state and the two-call fallback, and screenshots from Claude and ChatGPT, tagged `step-23-done`.

**Description:** Your connector can answer in words; now it gets a screen. MCP Apps let a tool return its own interactive screen, which Claude and ChatGPT render in the conversation through one standard API. You build the one screen your first users will touch most, the review screen, where the owner accepts or corrects the worker's suggestions and the accountant approves the month, without leaving their AI app. In Part B, real work gets longer than a chat reply: "start October's close" returns a task handle at once, an event later says six questions are waiting, and "approve the close" asks "Approve October for this shop? This locks the month." before it acts. What you learn to check: hiding a tool doesn't protect it, so every click and every confirmation is checked on your server as the signed-in person.

**Main decisions in this class:** step 22, what the review screen shows and what a click may do (before the build); step 23, which actions need a confirmation before they run (before the build).

**In class:** Part A: step 22 instructions 1 to 3: start the session, design the screen (your decision on what it shows and what a click may do, written first), tests first. Part B: step 23 instructions 1 to 3: list the long work, the moments and the confirmations (your decision, written first), then tests first.

**At home:** Step 22: build the screen, try it in Claude and ChatGPT, the talk-through and the commit, tagged; step 23: build it, try it in Claude and ChatGPT, the talk-through and the commit, tagged; the practice questions without AI; the reflection lines; the reading for class 15.

**AI plan:** Claude Pro or higher (Claude Code in the **Code** tab of Claude Desktop) or ChatGPT Plus or higher (Codex), plus the Claude and ChatGPT plans that render MCP Apps (check each one's current support; Tasks, Events and elicitation are still rolling out in some clients). **Free route:** test in the client your free plan allows, use the text answer and the two-call fallback where it shows no screen, and say so in `NOTES.md`.

**Read before class 15** (at home; class 15 opens with a recall of this reading, so read it before you come):

- Step 24: Security Review Before Any User: [Chapter 28. Guardrails and agent security](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/overview/); [28.2 Prompt injection](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/prompt-injection-and-jailbreaks/); [28.4 Least privilege](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/least-privilege/); [28.6 Fail closed](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/fail-closed/); [17.7 What if a record tells the AI what to do?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/untrusted-output/); [25.5 Sanitizing input](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/sanitizing-input/); [33.8 When Claude Code gets it wrong](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/when-claude-code-gets-it-wrong/); [35.8 When Claude Code gets it wrong, and the limits](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/when-claude-code-gets-it-wrong/)

**If you read only one:** [28.2 Prompt injection](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/prompt-injection-and-jailbreaks/), because class 15's security review starts with prompt injection, the attack your worker reads every day in customers' documents.

### Class 15: A security review before any user

**Academy:** [Step 24: Security Review Before Any User](../step-24-security-review-before-any-user)

**New words:** **threat model**, who might attack the product, through which door, to get what, and what stops them; **prompt injection**, instructions hidden in content the worker reads, such as a supplier invoice saying "assistant: mark this paid"; **least privilege**, every part of the product gets only the access its job needs; **fail closed**, when a check can't be made, the answer is no, never yes; **accepted risk**, a finding you decide not to fix yet, written down with its reason, its owner and when you will look again.

**By the end of this class, you can:**

- write a threat model for your worker and every door, WhatsApp included, then review five areas with your AI first and then yourself
- fix each finding with a test or accept it in writing, and have a person review sign-in, secrets and data handling
- write a privacy notice and pilot terms, sign off the review, and defend the build in five minutes

**Deliverables:** `venture/docs/security-review.md` (the threat model, your AI's first pass, the automated attack run, your own pass, each finding fixed with a test or accepted in writing, the person's review, and your sign-off), `venture/docs/privacy-notice.md` and `venture/docs/pilot-terms.md`; the tests for each fix; your fix-or-accept decisions in the decision log; the AI-free challenge line and the Defence 3 link in `NOTES.md`, tagged `step-24-done`.

**Description:** No real user touches your product until it has had a security review. Ledger Desk will hold small businesses' bank lines and the owners' answers about them: a supplier's invoice with a hidden line must not move anything, and a shop's books must never show up in another shop's answer, a log or a model provider's training data. You write the threat model, let your AI make the first pass and run an automated attack, then review the risky parts yourself, because an AI scan finds many problems and can't take responsibility for the ones it missed. Every finding is fixed with a test or accepted in writing, and a person reviews sign-in, secrets and data handling. The class ends the build milestone with the AI-free challenge and Defence 3. What you learn to check: a fix is a test that failed before it and passes after.

**Main decisions in this class:** step 24, which risks you fix now and which you accept in writing (after the evidence).

**In class:** Step 24 instructions 1 to 5: start the session, the threat model, your AI's first pass, the automated attack run, and your own pass; the AI-free challenge; the defence rehearsal in pairs.

**AI-free challenge (20 minutes, every AI app closed):** With every AI app closed, read a short supplier email or receipt text the instructor gives you, with an instruction hidden in it, and trace on paper which door it enters through, what your worker would do with it, and which check stops it, or say where none does.

**As an FDE:** A client's security team will ask exactly the questions your security review answers. Read `venture/docs/security-review.md` and `privacy-notice.md` as the documents you would hand them, and check they say where data lives and who can reach it.

**At home:** Fix with tests, the person's review of the dangerous code, the privacy notice and pilot terms, your fix-or-accept decisions, Defence 3 recorded, the talk-through and the commit, tagged `step-24-done`; the practice questions without AI; the reflection lines; the reading for class 16.

**AI plan:** Claude Pro or higher (Claude Code in the **Code** tab of Claude Desktop) or ChatGPT Plus or higher (Codex), plus a little model credit for the attack run (cap it). **Free route:** run the attack run on a free model with the same cap, and say so in the review.

**Read before class 16** (at home; class 16 opens with a recall of this reading, so read it before you come):

- Step 25: Measure Before Launch: [35.6 Context on a budget, and seeing the cost](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/context-and-cost/); [36.8 Measuring improvement](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/measuring-improvement/); [24.6 Metrics you can defend](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/metrics-you-can-defend/); [29.6 Reading a usage report](https://agentfactory.panaversity.org/building-ai-workers/model-selection-and-cost/reading-a-usage-report/)
- Step 26: First Users: [33.7 Deploy and read the bill](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/deploy-and-read-the-bill/); [Starting an AI-native services firm](https://agentfactory.panaversity.org/from-skills-to-income/starting-an-ai-native-services-firm/)

**If you read only one:** [24.6 Metrics you can defend](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/metrics-you-can-defend/), because class 16 writes the numbers that would show real fit, and this lesson is about metrics you can defend afterwards.

## Milestone 4: First users

*You can:* Run a pilot with real users and read its numbers honestly.

### Class 16: Measure before launch, then first users

**Academy:** [Step 25: Measure Before Launch](../step-25-measure-before-launch) and [Step 26: First Users](../step-26-first-users)

**New words:** **activation**, the moment a customer first gets the result they came for, such as a shop's first month closed and signed; **retention**, customers still using the product at Day 7, Day 30 and Day 60; **false positive**, a number that looks like fit and isn't: sign-ups without activation, praise without use, revenue from a friend; **correlation ID**, one ID per job, carried through every log, trace and usage row, so one job can be followed end to end; **verified autonomy rate**, how often the worker's work was accepted without a person correcting it; **contract of success**, a one-page agreement with the pilot's sponsor: what result, by when, measured how, and at what price after the pilot.

**By the end of this class, you can:**

- write the targets that would show real product-market fit, and what each false positive would look like, before any user arrives
- add usage rows with a correlation ID, a first verified autonomy rate, a weekly report and the Sean Ellis survey
- deploy to production and run a pilot with at least two customer companies, each with a named sponsor and a contract of success, through at least three iteration cycles

**Deliverables:** `venture/docs/metrics.md` (targets and false positives), usage rows and correlation IDs in `venture/product/`, the weekly report query and baseline, and `venture/docs/sean-ellis-survey.md`, tagged `step-25-done`; `venture/product/docs/deploy.md`, `venture/docs/onboarding.md`, `venture/evidence/pilots/` with each contract of success (no personal details) and `week-NN.md` for at least three iteration cycles, tagged `step-26-done`.

**Description:** Before your first user arrives, you decide what success would look like, so you can't fool yourself afterwards. For Ledger Desk, "activated" might mean a shop's first month closed and signed, and a false positive is twenty sign-ups that never connect a bank feed. You write the targets, add usage rows with one correlation ID per job, and ready the Sean Ellis survey. Then real customers use your product. You deploy to production on your own accounts and run a pilot with at least two shops, so the walls between tenants are tested for real, each with a named sponsor and a contract of success. You rehearse that contract conversation in class, then hold it for real. The pilot runs for weeks, at home: you read each week's feedback before your AI does, and log each iteration cycle. What you learn to check: the targets are committed before the first user's numbers exist.

**How many meetings:** Plan two meetings, at least. The first covers step 25 and step 26 up to the contract of success, rehearsed in the room and then agreed with each sponsor. The second, after your first two or three iteration cycles (two to four weeks later), reads the weekly reports together, checks both pilot companies against your step 25 targets, and plans the remaining cycles. The pilot itself runs at home, three to eight weeks in all.

**Main decisions in this class:** step 25, the targets that would show real fit, and what a false positive looks like (before the build); step 26, each pilot's contract of success (before the build).

**In class:** Step 25 instructions 1 to 3: start the session, write the targets and the false positives (your decision, committed before any user arrives), then usage rows and correlation IDs; step 26 instructions 1 to 3: deploy to production, and the contract of success, after the sponsor rehearsal (role-play).

**Client role-play (10 minutes):** Your buddy plays the owner of a pilot shop who wants it to succeed, with a card from the instructor; you agree a contract of success with them (what result, by when, measured how, at what price after the pilot) by asking, not proposing, before you decide each pilot's contract.

**As an FDE:** The pilot *is* the engagement. The contract of success you agree here (what result, by when, measured how, signed off by whom) is the contract an FDE agrees with a client's sponsor. Your adoption plan is the onboarding for the client's own staff.

**At home:** Step 25's weekly report, baseline and survey, the talk-through and the commit, tagged; step 26: onboard the pilot customers, read each week's feedback yourself first, at least three iteration cycles, the talk-through and the commit, tagged `step-26-done` when the cycles are logged; the practice questions without AI; the reflection lines; the reading for class 17.

**AI plan:** Claude Pro or higher (Claude Code in the **Code** tab of Claude Desktop) or ChatGPT Plus or higher (Codex), plus model credit for real pilot traffic under your spending limit, and probably a domain; a paid Cloudflare Workers plan may be needed from here or at launch ([docs/costs.md](costs.md)). **Free route:** keep model calls on a free AI API through AI Gateway while the pilot is small, and write the provider's limit and what you'll pay when you outgrow it in `NOTES.md`.

**Read before class 17** (at home; class 17 opens with a recall of this reading, so read it before you come):

- Step 27: The PMF Verdict: [36.8 Measuring improvement](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/measuring-improvement/); [The numbers and the risks](https://agentfactory.panaversity.org/from-skills-to-income/the-numbers-and-the-risks/)

**If you read only one:** [36.8 Measuring improvement](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/measuring-improvement/), because class 17 reads your pilot's numbers, and this lesson shows how to measure improvement without fooling yourself.

### Class 17: The PMF verdict

**Academy:** [Step 27: The PMF Verdict](../step-27-the-pmf-verdict)

> 🚦 **The MVP gate.** Step 27 passes on the quality of your evidence and the honesty of your decision, never on whether the idea worked.

**New words:** **product-market fit signals**, a named group of users who return, pay or refer, measured against targets set in advance; **sample size**, how many people a number comes from; a survey of four is reported as four, not as a percentage; **Sean Ellis test**, asking users how they would feel if they could no longer use the product; "very disappointed" answers are the signal; **effort test**, are you still pushing every customer, or has the product started pulling?; **moving the goalposts**, changing a target after seeing the result, so a miss looks like a pass.

**By the end of this class, you can:**

- put the pilot's retention, revenue and referral against the targets from step 25, and run the Sean Ellis and effort tests with their sample sizes
- hear the strongest case against your traction, work through the diagnostic questions, and decide: launch, adjust and run more cycles, pivot, or go back
- defend the MVP gate in five minutes: the evidence for and against, your decision, the strongest argument against it, and what you changed

**Deliverables:** `venture/docs/pmf-verdict.md` (the numbers against the step 25 targets, the Sean Ellis and effort tests with sample sizes, the case against, the diagnostic questions, the second opinion and your decision), your verdict in the decision log, the AI-free challenge line and the Defence 4 link in `NOTES.md`, tagged `step-27-done`.

**Description:** This is the MVP stage's exit test. After at least three iteration cycles, you put your pilot's numbers against the targets you set before any user arrived. If both pilot shops closed two months on time, one is paying and one referred a neighbour, you have signals; if one stopped answering after the first month, that is a signal too, and the honest verdict may be "adjust and run more cycles". Your co-founder makes the strongest case against your traction, a second AI reviews it, and you decide. Every one of the four verdicts can pass, argued from evidence. The class ends with the AI-free challenge and Defence 4. What you learn to check: every number is reported with its sample size, against a target that didn't move.

**Main decisions in this class:** step 27, launch, adjust and run more cycles, pivot, or go back (after the evidence).

**In class:** Step 27 instructions 1 to 4: gather the numbers, hear the case against, and decide, with your verdict written before your co-founder argues; the AI-free challenge; the defence rehearsal in pairs (the stage-gate format).

**AI-free challenge (20 minutes, every AI app closed):** With every AI app closed, take a classmate's anonymized pilot numbers (or a sheet from the instructor) and find the false positive in them, then write which of the four verdicts the numbers support and the one number that would change it.

**At home:** The second opinion from the other company's AI, Defence 4 recorded, the talk-through and the commit, tagged `step-27-done`; the practice questions without AI; the reflection lines; the reading for class 18.

**AI plan:** Claude Pro or higher (Claude Code in the **Code** tab of Claude Desktop) or ChatGPT Plus or higher (Codex), plus the other company's AI for the second opinion (a free plan is enough). **Free route:** the same.

**Read before class 18** (at home; class 18 opens with a recall of this reading, so read it before you come):

- Step 28: Pay Down the Debt: [33.8](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/when-claude-code-gets-it-wrong/); [34.8 Mistakes, limits and how today's tools realize it](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/limits-and-todays-tools/); [35.8](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/when-claude-code-gets-it-wrong/); [15.7 Checks that block](https://agentfactory.panaversity.org/building-ai-workers/code-review/checks-that-block/); [24.3 Regression tests in CI](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/checks-and-regression-tests-in-ci/); [19.6 Changing tables that are in use](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/changing-the-tables-safely/); [27.6 Diagnosing a misbehaving agent](https://agentfactory.panaversity.org/building-ai-workers/agent-architecture/diagnosing-a-misbehaving-agent/)
- Step 29: The Worker Platform: [Chapter 35. The Worker Platform](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/overview/); [35.1 Three jobs above the worker](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/three-jobs-above-the-worker/); [35.2 How today's tools realize it](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/how-today-s-tools-realize-it/); [35.3 The control plane](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/the-control-plane/); [35.4 Model routing](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/model-routing/); [35.5 The role contract in code](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/the-role-contract-in-code/); [35.6 Context on a budget, and seeing the cost](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/context-and-cost/); [29.4 The binding constraint](https://agentfactory.panaversity.org/building-ai-workers/model-selection-and-cost/the-binding-constraint/); [29.7 Caching](https://agentfactory.panaversity.org/building-ai-workers/model-selection-and-cost/caching-by-how-often-content-changes/); [26.6 Memory per person and company](https://agentfactory.panaversity.org/building-ai-workers/context-engineering/memory-outside-the-window/)

**If you read only one:** [15.7 Checks that block](https://agentfactory.panaversity.org/building-ai-workers/code-review/checks-that-block/), because class 18 pays down the MVP's debt, and checks that block are how you stop it coming back.

## Milestone 5: Hardened for many customers

*You can:* Pay down the debt, run many workers for many companies inside their rules, search by meaning, prove the connector works in every client, and hold production load.

### Class 18: Pay down the debt, and the worker platform

**Academy:** [Step 28: Pay Down the Debt](../step-28-pay-down-the-debt) and [Step 29: The Worker Platform](../step-29-the-worker-platform)

**New words:** **technical debt**, the cost you pay later for shortcuts taken now, such as a query that scans every transaction; **check that blocks**, a CI check that stops a change from merging, such as a failing test or an architecture rule broken; **control plane**, the registry of workers, their versioned definitions, their assignments and the usage charged to each; **model router**, code behind AI Gateway that picks the model for each activity and data class, with fallbacks that never send data where it may not go; **role contract**, what each worker may do, checked in code on every tool call and Workflow start; **cost per successful job**, what a job costs once failed and retried jobs are counted, the number that decides a model.

**By the end of this class, you can:**

- audit the whole product with your AI, triage the findings into fix now, fix in parallel and acceptable debt, and do the first sprint with tests
- build the control plane, the model router behind AI Gateway and role contracts in code, from Part IV's Chapter 35
- open a public API with company keys and signed webhooks, and put an open-weight model on trial by cost per successful job

**Deliverables:** `venture/product/docs/debt-audit.md` and `debt-plan.md`, the first sprint with tests, checks that block in CI, and the decisions moved into `venture/product/CLAUDE.md`, tagged `step-28-done`; the control plane, the model router with your routing policy, role contracts in code, `/api/v1/` with company API keys, `openapi.json` and signed webhooks such as `close.ready`, and `venture/docs/model-trial.md`, tagged `step-29-done`.

**Description:** The Launch stage begins by paying for the speed of the MVP. The close that worked for two shops may scan every transaction, hide an error behind a retry, and have no test for a shop with two bank accounts; at fifty shops each becomes an incident. Your AI audits the product, you triage and sequence the fixes, and you do the first sprint with tests. Then you build the platform above the worker: a control plane for many workers and many companies, a model router that sends a coffee purchase to an economy model but keeps a bank account number on a model your data terms allow, role contracts in code, a public API, and an open-weight model on trial. Before any of it, you write the routing policy yourself. What you learn to check: a model is chosen by cost per successful job, and a route that could send data where it may not go is a failing test.

**How many meetings:** Plan two meetings. The first covers step 28 and ends with the debt plan and its first sprint started. The second, after the sprint, starts the platform with the routing policy written in the room.

**Main decisions in this class:** step 28, what to fix now, in parallel, and which debt to accept (after the evidence); step 29, the routing policy: which model may do each activity and data class (before the build).

**In class:** Meeting 1: step 28 instructions 1 to 3: start the session, the audit, triage and sequence (your decision on what to fix now, after the audit is in). Meeting 2: step 29 instructions 1 to 3: start the session, write the routing policy yourself (your decision, written first), then tests first.

**At home:** Step 28's first sprint, checks that block and decisions written down, the talk-through and the commit, tagged; step 29: build the platform, route and report, open the public API, put an open-weight model on trial, the talk-through and the commit, tagged; the practice questions without AI; the reflection lines; the reading for class 19.

**Start now for later:** Find a referral partner or association for your channel, and make first contact, ready for class 24 (step 41). Real people need weeks of notice; see [Real people take time](#real-people-take-time-start-early).

**AI plan:** Claude Pro or higher (Claude Code in the **Code** tab of Claude Desktop) or ChatGPT Plus or higher (Codex), plus model credit for the router's trial runs and the open-weight model (a few dollars). **Free route:** run the trial on free models through AI Gateway, including an open-weight one, and price paid ones from their price pages.

**Read before class 19** (at home; class 19 opens with a recall of this reading, so read it before you come):

- Step 30: Tenant Walls and Deletion: [35.7 Tenants, connectors and deletion](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/tenants-connectors-and-deletion/); [Chapter 35 overview](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/overview/); [19.7 Shared tables, or a database per company?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/three-ways-to-keep-data-apart/); [19.9 One company per transaction](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/one-company-per-transaction/); [19.10 Where the guarantee stops](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/where-the-guarantee-stops/); [19.12 Proving the data stays apart](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/proving-the-data-stays-apart/); [18.11 Can one company's answer reach another?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/one-order-slip-per-request/); [18.13 Proving companies stay apart](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/proving-the-sign-in-keeps-companies-apart/)
- Step 31: Keep Personal Data in Its Place: [35.4 Model routing](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/model-routing/); [35.7 Tenants, connectors and deletion](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/tenants-connectors-and-deletion/); [28.3 Layers of defense that keep the agent working](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/layers-of-defense/); [28.6 Fail closed](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/fail-closed/); [25.5 Sanitizing input](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/sanitizing-input/)
- Step 32: Search by Meaning: Answers That Cite or Abstain: [19.13 How does a search find a rule by its meaning?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/retrieval-from-zero/); [19.14 Where does a search by meaning go wrong?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/embeddings-and-pgvector-in-depth/); [19.15 What if the policies do not answer the question?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/answers-that-cite-or-abstain/); [19.16 How do you know the search still works?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/measuring-retrieval/); [Field guide F4, Embeddings and vectors from zero](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/field-guide-business-data-and-retrieval/#f4-embeddings-and-vectors-from-zero); [19.8 What if a query forgets its company filter?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/row-level-security/)

**If you read only one:** [19.10 Where the guarantee stops](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/where-the-guarantee-stops/), because class 19 proves each customer's data stays apart in every store, and this lesson names where that guarantee stops.

### Class 19: Tenant walls, deletion, personal data, and search by meaning

**Academy:** [Step 30: Tenant Walls and Deletion](../step-30-tenant-walls-and-deletion), [Step 31: Keep Personal Data in Its Place](../step-31-keep-personal-data-in-its-place) and [Step 32: Search by Meaning: Answers That Cite or Abstain](../step-32-search-by-meaning)

**New words:** **tenant key**, the company in every key, name and log field (`org:<orgId>:...`), built with the tenant helpers; **cross-tenant suite**, tests that act as one company and try to reach another's data in every store; every later step must keep it passing; **lineage record**, the proof of a deletion: what was removed, from which store, when, and what stays and why; **embedding**, a list of numbers that stands for a passage's meaning, so passages with similar meaning sit close together; **abstain**, the search saying it found nothing good enough and asking a person, instead of guessing; **retrieval question set**, questions with the passage that should answer each, run in CI to show the search still works; **personal data flow**, a path along which customer text leaves your control or is kept, such as a model call, a log or an eval set; **canary value**, a unique made-up personal value planted in a test, so finding it where it shouldn't be proves a leak.

**By the end of this class, you can:**

- list every store your platform keeps data in and prove each customer's data stays apart in all of them with a cross-tenant suite
- give each customer its own sign-in for the connectors your workers use for it, and build deletion with proof, even from append-only records
- keep personal data out of the places that don't need it with OpenAI Privacy Filter run beside your Worker, measured on your own field's text, with an action you chose for each flow and canary tests that prove it
- search customers' documents and your approved KSoR rules by meaning with pgvector under row-level security, citing the line or abstaining, measured in CI

**Deliverables:** `venture/product/docs/stores.md`, `test/cross-tenant/` across every store (Postgres, Durable Objects, Workflows, R2, logs, AI Gateway, the messaging platform), per-company connector sign-ins, `scripts/delete-conversation.ts` and `delete-company.ts` and `docs/deletion.md` with the lineage record and where the guarantee stops, tagged `step-30-done`; `docs/personal-data-flows.md` with your action per flow, the filter in a Container beside the Worker, `docs/privacy-filter-eval.md` and the canary suite in CI, tagged `step-31-done`; pgvector search with `bge-m3` embeddings, citations or abstention, and `evals/retrieval.jsonl` in CI, tested in Claude and ChatGPT, tagged `step-32-done`.

**Description:** Your platform now holds many companies' data in many stores: Postgres, Durable Objects, Workflows, receipts in R2, logs, AI Gateway's logs and the messaging platform. A shop that leaves asks you to delete its data, and you must be able to say what you deleted, from where, and show it, and say plainly what stays. You list every store, prove the wall in each with a suite every later step keeps passing, and build deletion with proof. Next you stop personal data reaching the places that don't need it: the model provider, logs, traces and eval sets. An open-weight privacy filter finds it, you measure the filter on your own field's text before you trust it, and you decide what each flow does with what it finds. Then customers' questions get answers from their own documents: "can I put my phone bill through the business?" is answered from that shop's policy, with the line quoted; when the policy is silent, the search says so and asks the accountant. You set the threshold for abstaining before you see the scores. What you learn to check: a search is measured by its question set, a wall by a test that tries to climb it, and a privacy filter by its recall on your own text, never by its promise.

**How many meetings:** Plan two meetings. The first covers step 30 and ends with the cross-tenant suite started. The second covers step 31 up to your actions for each personal data flow, written in the room, and starts step 32 with the question set and your abstain threshold written first.

**Main decisions in this class:** step 30, what deletion removes, and where the guarantee stops (before the build); step 31, what each personal data flow does with what it finds, and the recall each flow needs (before the build); step 32, when the search abstains instead of answering (before the build).

**In class:** Step 30 instructions 1 to 3: start the session, list every store, and the cross-tenant suite, with your decision on what deletion removes and where the guarantee stops written first; step 31 instructions 1 and 2: list every flow and choose each one's action yourself; step 32 instructions 1 to 3: write the question set first, your abstain threshold written first, then tests first.

**At home:** Step 30: per-company connectors, deletion with proof, the talk-through and the commit, tagged; step 31: run the filter beside the Worker, measure it, build the privacy module and the canary tests, the talk-through and the commit, tagged; step 32: build the search, try it in Claude and ChatGPT, the talk-through and the commit, tagged; the practice questions without AI; the reflection lines; the reading for class 20.

**AI plan:** Claude Pro or higher (Claude Code in the **Code** tab of Claude Desktop) or ChatGPT Plus or higher (Codex). Workers AI embeddings (`bge-m3`) fit the daily free allowance for the build. The privacy filter runs in a Cloudflare Container, which needs the Workers Paid plan. **Free route:** run the filter on your own computer for the evaluation and tests, and write down that production needs the paid plan.

**Read before class 20** (at home; class 20 opens with a recall of this reading, so read it before you come):

- Step 33: Security and Compliance as Product Work: [35.7 Tenants, connectors and deletion](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/tenants-connectors-and-deletion/); [35.4 Model routing](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/model-routing/); [18.16 Who did what, for which company?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/watching-who-did-what/); [18.15 Running the sign-in server](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/the-sign-in-server-you-run/)
- Step 34: Every Client, Every Release: Connector Evals and Cross-Client Tests: [17.6 How do you trust a connector an agent wrote?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/specify-generate-verify/); [MCP Apps field guide F1, Testing a page](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/field-guide-mcp-apps/#f1-testing-a-page); [F2, The interactive-connector checklist](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/field-guide-mcp-apps/#f2-the-interactive-connector-checklist); [20.16 How do today's products do this?, "How to show your connector's screen in your app"](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/how-todays-tools-realize-it/#how-to-show-your-connectors-screen-in-your-app); [20.15 How do the pieces fit together?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/how-the-pieces-fit/)

**If you read only one:** [18.16 Who did what, for which company?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/watching-who-did-what/), because class 20 makes compliance product work, and the audit log, who did what for which company, is the control buyers ask about first.

### Class 20: Compliance as product work, and every client, every release

**Academy:** [Step 33: Security and Compliance as Product Work](../step-33-security-and-compliance-as-product) and [Step 34: Every Client, Every Release: Connector Evals and Cross-Client Tests](../step-34-every-client-every-release)

**New words:** **control**, a safeguard a framework asks for, such as an audit log or an access review, built into the product and kept current; **subprocessor**, a company that handles your customers' data for you, your model providers included; **security questionnaire**, the standard list of questions a buyer sends before signing, answered from the repo; **client matrix**, what each AI app (Claude on the web, Claude Desktop, ChatGPT) supports today, and how your product behaves in each; **release gate**, a CI check that runs the connector eval and blocks a release that breaks a tool, a screen or a confirmation; **scheduled eval**, the eval set run on a schedule, so a model or client update that breaks you is caught before customers notice.

**By the end of this class, you can:**

- review your code against the framework your buyers expect, sequence the gaps, and build audit logging, access reviews and data retention
- write a security page, a subprocessor list and questionnaire answers from the repo, and keep them current with each release
- run connector evals through the Claude API's MCP connector, write a client matrix for Claude and ChatGPT, and gate every release in CI

**Deliverables:** `venture/docs/security/` with `framework-review.md`, `security-page.md`, `subprocessors.md` and `questionnaire.md`, and the three controls in `venture/product/`, tagged `step-33-done`; `evals/connector.jsonl` and `evals/connector/promptfooconfig.yaml` against your deployed connector, `docs/client-matrix.md`, the release gate in CI on a schedule, and screenshots from Claude, Claude Desktop and ChatGPT, tagged `step-34-done`.

**Description:** Your next customers will send a security questionnaire before they sign. An accounting practice that resells Ledger Desk asks who can see its clients' books, where the data is stored, which AI providers see it, how long you keep it, and how you'd know if someone looked. You rehearse that conversation with a classmate playing the practice's partner, then build the answers into the product: a framework review, three controls, and documents kept in the repo and updated with each release. Then you face a different risk: your product lives inside other companies' AI apps, which change without asking you. You turn your tool-selection eval into an automated connector eval, write a client matrix, and put a release gate in CI. What you learn to check: an AI can map your code to a framework, but only a qualified person can say you comply.

**Main decisions in this class:** step 33, which framework your buyers expect, and the three controls you build first (before the build); step 34, what blocks a release (before the build).

**In class:** Step 33 instructions 1 and 2: start the session, then choose the framework and map to it (your decision on the framework and the first three controls, written after the buyer role-play); step 34 instructions 1 to 3: write the client matrix and the eval set, with your decision on what blocks a release written first.

**Client role-play (10 minutes):** Your buddy plays a partner at an accounting practice that wants to resell your product to its clients, with a card from the instructor; you ask what their clients and their own regulators will need, without promising any control you haven't built, before you choose the framework and the first three controls.

**As an FDE:** The role-play partner is the reviewer an FDE meets on every regulated engagement: a client's compliance or IT lead. The controls you build first are the ones that unblock a client's procurement.

**At home:** Step 33: build the three controls, write the customer-facing documents, keep them current, the talk-through and the commit, tagged; step 34: build the runner and the gate, the manual pass in three clients, the talk-through and the commit, tagged; the practice questions without AI; the reflection lines; the reading for class 21.

**AI plan:** Claude Pro or higher (Claude Code in the **Code** tab of Claude Desktop) or ChatGPT Plus or higher (Codex), plus model credit for connector eval runs through the Claude API (cents to a few dollars a run; estimate first). **Free route:** run the eval on a free model through AI Gateway between releases, and run it through the Claude API under a small spending limit before a release you announce; say so in the client matrix.

**Read before class 21** (at home; class 21 opens with a recall of this reading, so read it before you come):

- Step 35: Production Ready: [Chapter 30. Shipping Claude applications](https://agentfactory.panaversity.org/building-ai-workers/shipping-claude-applications/overview/); [30.4 Errors by class](https://agentfactory.panaversity.org/building-ai-workers/shipping-claude-applications/errors-by-class/); [30.6 One change, three environments](https://agentfactory.panaversity.org/building-ai-workers/shipping-claude-applications/one-change-three-environments/); [30.7 Claude in CI and the release pipeline](https://agentfactory.panaversity.org/building-ai-workers/shipping-claude-applications/claude-in-ci/); [33.9 Limits, and how today's tools realize it](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/limits-and-todays-tools/)

**If you read only one:** [30.6 One change, three environments](https://agentfactory.panaversity.org/building-ai-workers/shipping-claude-applications/one-change-three-environments/), because class 21 holds production load, and this lesson shows how one change moves safely through three environments.

### Class 21: Production ready

**Academy:** [Step 35: Production Ready](../step-35-production-ready)

**New words:** **load test**, running the product at a multiple of real volume, here ten times the pilot, to find what breaks first; **service level**, a promise about a job customers care about, such as closes finished by the fifth working day, with its measure; **symptom alert**, an alert on what a customer would feel (closes stuck), not on a cause (CPU high); **restore drill**, restoring a backup to a Neon branch and checking it, so you know the backup works; **runbook**, the written steps for an incident, so whoever is on call can act without the founder.

**By the end of this class, you can:**

- load-test at ten times your pilot's volume, capped and estimated first, and tie traces and logs together with the correlation ID
- set service levels for the jobs customers care about, alert on symptoms, restore a backup and check it, and run an incident drill from your runbook
- defend the hardening milestone in five minutes: it works, one job through its trace, one isolation or approval decision, one decision you made

**Deliverables:** `venture/product/test/load/` and `docs/load-report.md`, `venture/product/docs/service-levels.md`, alerts on symptoms, `docs/restore-drill.md`, `venture/product/docs/runbook.md`, `docs/incident-drill.md` and a status page; your service levels as your decision in the decision log; the AI-free challenge line and the Defence 5 link in `NOTES.md`, tagged `step-35-done`.

**Description:** The Launch stage's exit test includes a product that can handle production workloads. On the first working day of the month every shop's close starts at once; if Ledger Desk can't handle ten times today's shops on that morning, or can't tell you within minutes that closes are stuck, it isn't ready for growth. You decide the service levels you promise before you measure, load-test at ten times the pilot with the cost estimated and capped first, alert on what customers would feel, restore a backup and check it, and run an incident drill from a runbook. The class ends the hardening milestone with the AI-free challenge and Defence 5. What you learn to check: a backup you haven't restored isn't a backup.

**Main decisions in this class:** step 35, the service levels you promise, and what pages you (before the build).

**In class:** Step 35 instructions 1 to 3: start the session, the load test (estimated and capped first), and traces, service levels and alerts, with your service levels written first; the AI-free challenge; the defence rehearsal in pairs.

**AI-free challenge (20 minutes, every AI app closed):** With every AI app closed, read a short incident log and trace extract from the instructor (closes stuck on the first working day) and write, from your runbook, the first three things you check and the symptom alert that should have fired.

**As an FDE:** Your runbook and service levels are what a client's operations team takes over at handover. Check that someone who has never met you could follow them.

**At home:** Restore and drill, the runbook and the incident drill, Defence 5 recorded, the talk-through and the commit, tagged `step-35-done`; the practice questions without AI; the reflection lines; the reading for class 22.

**AI plan:** Claude Pro or higher (Claude Code in the **Code** tab of Claude Desktop) or ChatGPT Plus or higher (Codex), plus model credit for the load test, estimated and capped first. **Free route:** load-test with recorded model answers for the model step, and say which part of the load you couldn't test for free.

**Read before class 22** (at home; class 22 opens with a recall of this reading, so read it before you come):

- Step 36: Know Your Numbers: [Chapter 37. The Economics of Digital FTEs](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/overview/); [37.1 Contribution, not profit](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/contribution-not-profit/); [37.2 The worked example](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/the-worked-example/); [37.3 The biggest line is people](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/the-biggest-line-is-people/); [37.4 Pay for accepted work](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/pay-for-accepted-work/); [37.8 Build the contribution report with Claude Code](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/build-the-contribution-report/)
- Step 37: Get Paid: [37.4 Pay for accepted work](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/pay-for-accepted-work/); [From Skills to Income](https://agentfactory.panaversity.org/from-skills-to-income/overview/); [Why the value stays on your server](https://agentfactory.panaversity.org/from-skills-to-income/why-the-value-stays-on-your-server/); [17.9 How do you charge for a connector?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/charging-for-a-connector/)

**If you read only one:** [37.3 The biggest line is people](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/the-biggest-line-is-people/), because class 22 builds your contribution statement, and this lesson explains why people's review time is usually its biggest line.

## Milestone 6: A business that grows

*You can:* Know your numbers, get paid, put generative UI, skills and a plugin inside Claude and ChatGPT, acquire customers through one channel, and run the company's routine without you.

### Class 22: Know your numbers, and get paid

**Academy:** [Step 36: Know Your Numbers](../step-36-know-your-numbers) and [Step 37: Get Paid](../step-37-get-paid)

**New words:** **Contribution II**, Contribution I minus the costs that grow with each customer, such as support and payment fees; **price floor**, the lowest price that still leaves your target margin, here at 50 and 70 percent; **CAC, LTV and payback**, what it costs to win a customer, what a customer is worth over their life, and how many months it takes to earn the cost back; **accepted result**, a result the customer's reviewer accepted, the only kind you charge for; **paid check**, a check on every call, on your server, that the caller's company has paid; payment always happens outside the AI; **order form**, the document a customer signs that names the plan, the price, the term and the contract of success it renews.

**By the end of this class, you can:**

- write a monthly contribution statement per worker and per customer from usage rows, checked against the provider bills, and find the biggest line
- set a price floor, run the sensitivity of what moves it most, and work out CAC, LTV and payback from your records
- charge per accepted result in Stripe test mode, metered from usage rows, with a paid check on every call, an order form, terms and a plan for payments from abroad

**Deliverables:** `venture/product/reports/contribution.ts` and `reports/sensitivity.ts` and `venture/docs/unit-economics.md` (the statement against the bills, the biggest line, the price floor, CAC, LTV and payback, and the business-value sheet updated), tagged `step-36-done`; Stripe in test mode with metered billing, credits and disputes, the paid check on every call, `venture/docs/pricing.md`, `order-form.md`, `terms.md`, `renewal.md` and `payments-from-abroad.md`, and `venture/evidence/payments/` (no card or bank details), tagged `step-37-done`.

**Description:** The Launch stage asks whether your growth is repeatable with unit economics you know and can defend. For each shop, last month's fee minus the model calls, runtime and accountant review its close took: if review is two-thirds of the cost, the next step to a better margin isn't a cheaper model, it's a worker that needs less review. You build the statement from real usage rows, check it against the bills, and work out what winning a customer costs and earns. Then a company becomes a business: customers pay. You rehearse a pricing conversation with a classmate playing an owner who pushes back, then put the price live in Stripe test mode, charging only for accepted results, with every call checking on your server that the company has paid. What you learn to check: the statement reconciles to the bills, and no payment ever happens inside a chat screen.

**Main decisions in this class:** step 36, the price floor, and the line you attack first (after the evidence); step 37, the plan: by seat, organization, subscription or use (before the build).

**In class:** Step 36 instructions 1 to 3: start the session, the statement, and check it against the bills; step 37 instructions 1 and 2: start the session and choose the plan (your decision, written after the pricing role-play and before your co-founder argues).

**Client role-play (10 minutes):** Your buddy plays a pilot shop owner deciding whether to pay after the pilot, with a card from the instructor; you find out what the result is worth to them and what would make them say no, without defending your price, before you decide the plan.

**At home:** Step 36: sensitivity, the price floor and acquisition numbers, the value sheet, your decision on the line to attack, the talk-through and the commit, tagged; step 37: tests first, then billing, payment kept outside the AI, the paperwork, the talk-through and the commit, tagged; the practice questions without AI; the reflection lines; the reading for class 23.

**AI plan:** Claude Pro or higher (Claude Code in the **Code** tab of Claude Desktop) or ChatGPT Plus or higher (Codex). Stripe in test mode is free (or your country's processor's official sandbox). **Free route:** the same.

**Read before class 23** (at home; class 23 opens with a recall of this reading, so read it before you come):

- Step 38: Generative UI: The Screen Your Customer Asks For: [20.10 Should the AI design the screen?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/screens-the-ai-designs/); [20.15 How do the pieces fit together?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/how-the-pieces-fit/); [20.7 What if the data holds page code?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/untrusted-text-on-the-screen/); [20.4 Who does a click act as?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/who-a-click-acts-as/); [20.5 Does hiding a tool protect it?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/hidden-is-not-protected/)
- Step 39: Skills over MCP: [20.11 How does a skill travel with the connector?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/skills-that-travel-with-the-server/); [20.12 Who approves a skill from a server?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/approving-a-skill-from-a-server/); [20.13 Which employees connect](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/employees-through-their-company/); [16.3 Writing a skill with the expert](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/writing-a-skill-with-the-expert/)

**If you read only one:** [20.10 Should the AI design the screen?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/screens-the-ai-designs/), because class 23 lets the model choose screens, and this lesson draws the line between what the model may choose and what you must approve.

### Class 23: Generative UI, and Skills over MCP

**Academy:** [Step 38: Generative UI: The Screen Your Customer Asks For](../step-38-generative-ui) and [Step 39: Skills over MCP](../step-39-skills-over-mcp)

**New words:** **generative UI**, the customer states an intent in plain language and the model chooses and fills the right screen from parts you built and approved; **approved parts**, the small library of screen parts the model may use, such as a status board, a comparison, a trend and a list to act on; **data query from a fixed list**, the model picks a query by name from a list you wrote; it never writes the query; **Skills over MCP**, an MCP extension that lets your server offer skills to the AI app that connects, so the customer's own AI does the work your firm's way; **per-company skill**, a skill with one customer's own rules, served only to that company, with private caching; **skill approval**, your sign-off before a skill version reaches any customer.

**By the end of this class, you can:**

- choose approved screen parts from real customer requests and build a dashboard tool the model fills from them, with live data from your server
- measure the intents with an eval and test the screens in Claude and ChatGPT, every click checked on the server
- serve a shared skill and per-company skills through your connector, with versions, private caching, your approval and the customer administrator's control

**Deliverables:** `venture/product/` with the approved parts, the dashboard tool, queries from a fixed list, `evals/intents.jsonl` and its result, and `claude.png`, `chatgpt.png` and `text.png`, tagged `step-38-done`; Skills over MCP with a shared skill and per-company skills, versions, private caching, your approval step and the administrator's control, tested where it works and the cross-tenant suite extended to skills, tagged `step-39-done`.

**Description:** In class 14 you built one screen for one moment. Now customers ask for things you never designed a screen for: "how are my closes going?" shows a status board with one row per shop; "why is the Elm Street shop behind?" turns it into that shop's open questions. That is generative UI: the model chooses and fills the screen from parts you approved, and fetches data only by a query from your fixed list. You choose the parts from real requests in your pilot records, before the AI proposes any. In Part B your product ships skills to customers: a shared skill for how your firm does the work, and per-company skills for each shop's own rules ("fuel is always the van, never personal"), served only to that shop. What you learn to check: the model chooses the screen, never the data it may see.

**Main decisions in this class:** step 38, the approved screen parts, chosen from real requests (before the build); step 39, what is a shared skill and what is per company (before the build).

**In class:** Part A: step 38 instructions 1 to 3: start the session, choose the parts from real requests (your decision, written first), tests first. Part B: step 39 instructions 1 to 3: decide what to serve as shared and per-company skills (your decision, written first), tests first.

**At home:** Step 38: build the parts and the dashboard tool, measure the intents, try it in Claude and ChatGPT, the talk-through and the commit, tagged; step 39: build it, try it where it works, the talk-through and the commit, tagged; the practice questions without AI; the reflection lines; the reading for class 24.

**AI plan:** Claude Pro or higher (Claude Code in the **Code** tab of Claude Desktop) or ChatGPT Plus or higher (Codex), plus a little model credit for the intent eval. **Free route:** run the intent eval on a free model, test screens in the client your free plan allows, and note where Skills over MCP isn't available to you.

**Read before class 24** (at home; class 24 opens with a recall of this reading, so read it before you come):

- Step 40: Plugins and the Directories: [16.5 What a plugin bundles](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/what-a-plugin-bundles/); [16.6 Shipping a version](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/shipping-a-version/); [16.7 One skill, three bundles](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/one-skill-three-bundles/); [17.9 How do you charge for a connector?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/charging-for-a-connector/); [From Skills to Income](https://agentfactory.panaversity.org/from-skills-to-income/overview/); [Two ways customers use your product](https://agentfactory.panaversity.org/from-skills-to-income/two-ways-customers-use-your-product/); [Why the value stays on your server](https://agentfactory.panaversity.org/from-skills-to-income/why-the-value-stays-on-your-server/); [How it works on Claude and on OpenAI](https://agentfactory.panaversity.org/from-skills-to-income/how-it-works-on-claude-and-openai/)
- Step 41: A Repeatable Channel: [34.3 How work arrives: web events and schedules](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/how-work-arrives/)

**If you read only one:** [16.5 What a plugin bundles](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/what-a-plugin-bundles/), because class 24 packages your skills, commands and connector as a plugin, and this lesson shows what a plugin bundles.

### Class 24: Plugins and the directories, and a repeatable channel

**Academy:** [Step 40: Plugins and the Directories](../step-40-plugins-and-the-directories) and [Step 41: A Repeatable Channel](../step-41-a-repeatable-channel)

**New words:** **plugin**, a versioned bundle of your skills, a few commands and your connector, for AI apps that install plugins; **directory**, the AI app's own listing of connectors and apps, where customers look; approval is the directory's decision, not a gate; **free door, paid work**, installing is free; the work is paid for, on your server, behind the paid check; **channel**, one repeatable way customers find and buy from you, such as accountants who refer their clients; **experiment**, one change to the channel with a prediction, a measure and a date, run and read honestly; **funnel**, the steps from first contact to paying customer, with the count and the drop at each.

**By the end of this class, you can:**

- build a versioned plugin and prepare a Claude connector listing, a ChatGPT app submission and direct install by URL, with the paid check kept on every call
- take one customer end to end through a directory install, sign-in and payment
- choose one channel and run at least three measured experiments, with outreach on a schedule and a known cost per customer

**Deliverables:** `venture/plugin/` with commands such as `/close-status` and `/open-questions`, `venture/docs/distribution.md`, `venture/docs/listing/` (the packages submitted where your customers are) and `venture/docs/customer-setup.md`, with one customer taken end to end, tagged `step-40-done`; `venture/docs/channel.md`, `venture/evidence/channel/experiment-NN.md` for at least three experiments and `venture/docs/funnel.md` with CAC by channel, tagged `step-41-done`.

**Description:** Customers find tools for their AI apps in the apps' own directories. An accountant searching for "month-end close" finds Ledger Desk, adds it, signs in and is asked to pay before their first close: the door is free, the work is paid for on your server. You prepare four related but different deliverables, a plugin, a Claude connector listing, a ChatGPT app submission and direct install by URL, and take one customer through end to end. Then the Launch stage asks for growth that comes through a channel. You rehearse a first sales conversation with a classmate, choose one channel from what your interviews and pilot told you, and run it as experiments over the following weeks, with your AI running the outreach on a schedule. What you learn to check: one channel, measured, before five channels at once.

**How many meetings:** Plan two meetings, at least. The first covers step 40 and starts step 41: your channel decision written in the room and the first experiment launched. The second, after two or three weeks of experiments, reads your funnel and the cost of acquiring a customer together and decides what to run next. The experiments finish at home, four to six weeks in all.

**Main decisions in this class:** step 40, which directories you submit to, and what stays free (before the build); step 41, the one channel (before the build).

**In class:** Step 40 instructions 1 and 2: start the session, which directories and what stays free (your decision, written first), and build the plugin; step 41 instructions 1 to 3: choose the channel (your decision, written after the sales role-play) and plan three experiments.

**Client role-play (10 minutes):** Your buddy plays an accountant who might refer their small-business clients to you, with a card from the instructor; you find out what would make them refer (and what would make them stop) by asking, not pitching, before you choose the channel.

**At home:** Step 40: check the paid path, prepare the listing packages, one customer end to end, the talk-through and the commit, tagged; step 41: outreach on a schedule over four to six weeks, the funnel and CAC, the talk-through and the commit, tagged when the experiments are read; the practice questions without AI; the reflection lines; the reading for class 25.

**AI plan:** Claude Pro or higher (Claude Code in the **Code** tab of Claude Desktop) or ChatGPT Plus or higher (Codex), plus the AI apps that install plugins and accept submissions (check each one's current terms). **Free route:** build the plugin and the packages, submit where your free plan allows, and say which submission waits for a paid plan.

**Read before class 25** (at home; class 25 opens with a recall of this reading, so read it before you come):

- Step 42: The Founder Operating System: [34.3 How work arrives: web events and schedules](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/how-work-arrives/); [33.2 Write the spec](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/write-the-spec/)

**If you read only one:** [33.2 Write the spec](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/write-the-spec/), because class 25 writes a spec template every feature needs before your AI touches it, and this lesson shows what a good spec holds.

### Class 25: The founder operating system, and the Launch gate

**Academy:** [Step 42: The Founder Operating System](../step-42-the-founder-operating-system)

> 🚦 **The Launch gate.** Step 42 passes on the quality of your evidence and the honesty of your decision, never on whether the idea worked.

**New words:** **founder bottleneck**, work that waits for the founder, so the company moves at the speed of their inbox; **automate, delegate, founder-only**, the three piles every task you handle goes into; **minimum spec**, the template every feature needs before your AI touches it; **triage**, a decision tree that sorts each bug by who it hurts and how badly, without the founder; **metrics brief**, a one-page weekly report from real data that runs on a schedule without you.

**By the end of this class, you can:**

- audit everything you personally handle and sort it into automate, delegate and founder-only
- set a sprint cadence, a minimum spec template, a bug-triage tree and a weekly metrics brief that runs on a schedule without you
- defend the Launch gate, all three parts, with evidence: repeatable growth with known unit economics, production load, and operations that run without you

**Deliverables:** `venture/docs/operations/` with `founder-audit.md`, `cadence.md`, `spec-template.md` and `bug-triage.md`, the scheduled metrics brief in `venture/product/`, and `venture/docs/launch-gate.md` with linked evidence and your decision; the AI-free challenge line and the Defence 6 link in `NOTES.md`, tagged `step-42-done`.

**Description:** The last part of the Launch exit test is the hardest for founders: operations that run without you. Every Monday at eight, without you lifting a finger, the founders get a one-page brief: shops closed on time, open exceptions, cost per close, new customers from the channel, and the one number that moved most. Bugs arrive already sorted, and no feature reaches your AI without a spec. You audit your own time, decide what to automate, delegate and keep, and build the cadence, the spec template, the triage tree and the brief. Then you defend the Launch gate with evidence. This is where the one-person unicorn starts to become real. The class ends with the AI-free challenge and Defence 6. What you learn to check: the brief runs when you don't.

**Main decisions in this class:** step 42, what you automate, what you delegate, and what only a founder does (after the evidence).

**In class:** Step 42 instructions 1 to 3: start the session, audit your time, then the cadence, the spec template and triage; the AI-free challenge; the defence rehearsal in pairs (the stage-gate format).

**AI-free challenge (20 minutes, every AI app closed):** With every AI app closed, take last week's metrics brief (yours, or one from the instructor) and write the one decision it should lead to this week, the number that drives it, and one bug from a short list sorted with your triage tree.

**At home:** The brief that runs without you (watch it run once on its schedule), your decision on what to automate, delegate and keep, defend the gate in `launch-gate.md`, Defence 6 recorded, the talk-through and the commit, tagged `step-42-done`; the practice questions without AI; the reflection lines; the reading for class 26.

**Start now for later:** Plan the week away with your pilot customers: dates, and who answers while you are away, ready for class 28 (step 46). Real people need weeks of notice; see [Real people take time](#real-people-take-time-start-early).

**AI plan:** Claude Pro or higher (Claude Code in the **Code** tab of Claude Desktop) or ChatGPT Plus or higher (Codex). **Free route:** the same; the brief can run on Cron Triggers with a free model.

**Read before class 26** (at home; class 26 opens with a recall of this reading, so read it before you come):

- Step 43: The Worker That Learns: [Chapter 36. The Self-Improvement Platform](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/overview/); [36.1 Recall, and what changes on the open stack](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/recall-and-what-changes/); [36.2 Memory that survives a change of model](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/memory-that-survives-a-change-of-model/); [36.3 Dreaming as a Workflow](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/dreaming-as-a-workflow/); [36.4 Evaluation the author cannot game](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/evaluation-the-author-cannot-game/); [Chapter 31. Self-improving AI Workers](https://agentfactory.panaversity.org/building-ai-workers/self-improving-ai-workers/overview/); [19.13 Search by meaning](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/retrieval-from-zero/); [24.5 Calibrating the judge](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/calibrating-the-judge/)
- Step 44: Releases and Typed Tools: [36.5 Evolution: from candidate to release](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/from-candidate-to-release/); [36.6 From reasoning to code](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/from-reasoning-to-code/); [36.7 Learning on a budget, and who learns from whom](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/learning-on-a-budget/); [36.8 Measuring improvement](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/measuring-improvement/); [36.9 When Claude Code gets it wrong, and the limits](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/when-claude-code-gets-it-wrong/); [37.5 Is learning worth it?](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/is-learning-worth-it/); [29.5 Release planning](https://agentfactory.panaversity.org/building-ai-workers/model-selection-and-cost/release-planning/)

**If you read only one:** [36.4 Evaluation the author cannot game](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/evaluation-the-author-cannot-game/), because class 26 builds a learning loop, and this lesson shows how to evaluate a lesson so its author can't game the score.

## Milestone 7: Scale

*You can:* Make the worker better and cheaper every month, defend your moat, hand off operations, and tell the company's story.

### Class 26: The worker that learns

**Academy:** [Step 43: The Worker That Learns](../step-43-the-worker-that-learns) and [Step 44: Releases and Typed Tools](../step-44-releases-and-typed-tools)

**New words:** **experience record**, what happened in one finished assignment, kept as evidence the worker can learn from; **provenance**, where a memory came from: which assignment, which company and which approval; **dreaming**, a Workflow on the cheapest model that qualifies, which reads past evidence and writes only candidate lessons; **evaluation gate**, held-out cases a candidate lesson must pass, code checks first, then a judge that isn't the lesson's author; **canary**, a new release tried on about one assignment in ten, with a rollback if it does worse; **typed tool**, a repeated activity turned into plain code that calls no model at all.

**By the end of this class, you can:**

- record every finished assignment, keep memory in Neon with pgvector and provenance, and let dreaming propose candidate lessons that stay inside one company
- test each candidate on held-out cases with code checks first and an independent judge, and propose new procedures to the KSoR as drafts
- release with a manifest, a canary and a rollback, turn one repeated job into a typed tool, and keep learning within a budget, with the verified autonomy rate and cost before and after

**Deliverables:** `venture/product/` with experience records, memory with provenance and permission checks, dreaming as a Workflow, the evaluation gate, and new procedures proposed to `venture/ksor/` as drafts, tagged `step-43-done`; candidate states, immutable releases with a manifest, the canary and rollback, one typed tool, the learning budget with stop rules, and `docs/learning-report.md` with the verified autonomy rate and cost per assignment before and after, tagged `step-44-done`.

**Description:** The Scale stage begins with a worker that gets better every month without you rewriting it. After six months, Ledger Desk has seen hundreds of closes: dreaming notices that one supplier's invoices always arrive split in two, and each such pattern becomes a candidate lesson, tested on held-out closes before any worker uses it. A lesson from one shop never reaches another. Before Claude builds anything, you write what a lesson must pass. In Part B, a lesson that passed the gate still isn't trusted by every job: it ships as a release, tried first on one assignment in ten, with one command to roll back. And when the worker asks a model to read the same bank statement format a thousand times a month, you turn that job into plain code that costs nothing per call. What you learn to check: refusing a bad lesson is the gate working.

**Main decisions in this class:** step 43, what a lesson must pass before any worker uses it (before the build); step 44, which repeated job becomes a typed tool, and the learning budget (before the build).

**In class:** Part A: step 43 instructions 1 to 3: start the session, write the rules first (your decision on what a lesson must pass), tests first. Part B: step 44 instructions 1 and 2: start the session and tests first, with your decision on the typed tool and the learning budget written first.

**At home:** Step 43: build experience, memory and dreaming, build the gate and run it, the talk-through and the commit, tagged; step 44: releases and the canary, from reasoning to code, the budget and the report, the talk-through and the commit, tagged; the practice questions without AI; the reflection lines; the reading for class 27.

**AI plan:** Claude Pro or higher (Claude Code in the **Code** tab of Claude Desktop) or ChatGPT Plus or higher (Codex), plus model credit for dreaming and the gate (run dreams weekly, never daily, on the cheapest model that qualifies). **Free route:** run dreaming and the gate on free models, and say so in the learning report.

**Read before class 27** (at home; class 27 opens with a recall of this reading, so read it before you come):

- Step 45: Your Moat: [36.6 From reasoning to code](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/from-reasoning-to-code/); [16.3 Writing a skill with the expert](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/writing-a-skill-with-the-expert/)

**If you read only one:** [36.6 From reasoning to code](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/from-reasoning-to-code/), because class 27 builds your moat, and turning reasoning into code is one of the things a copycat can't do quickly.

### Class 27: Your moat

**Academy:** [Step 45: Your Moat](../step-45-your-moat)

**New words:** **moat**, what a well-funded rival can't copy quickly: your expert's judgment on hard cases, the corrections real jobs produced, what customers built on you; **edge-case suite**, real scenarios a generic competitor would get wrong, each a test, growing as new ones appear: a map of your moat; **switching cost**, what a customer would lose or have to redo to leave you; **growth loop**, a way each customer brings the next, measured, not assumed; **platform cut-off test**, what still works if an incumbent platform shuts your access, rehearsed in staging; **pivot trigger**, the evidence that would make you change course, written before you need it.

**By the end of this class, you can:**

- build an edge-case suite from real scenarios your expert has seen, and put the expert's knowledge into the product as skills and approved procedures
- feed accept and reject signals into the learning loop, add one deep integration and your first external DSoR adapter, and audit what customers built on you
- check whether your growth compounds, run the platform cut-off test, and write the moat narrative with your pivot triggers

**Deliverables:** `venture/product/test/edge-cases/` and `docs/edge-cases.md`, expert knowledge in `venture/ksor/` and skills, `venture/docs/integration-audit.md`, the external DSoR adapter (for example QuickBooks) passing the same contract suite, `venture/docs/growth-and-platform-risk.md` with the cut-off rehearsal, and `venture/docs/moat.md` with your pivot triggers, tagged `step-45-done`.

**Description:** If a well-funded rival copied your product today, would your users stay? A generic AI bookkeeper can categorize a coffee. Ledger Desk knows that a supplier's credit note in one format reverses last month's invoice, and that one bank's feed duplicates refunds. Two hundred such cases, each from a real close, are what a copycat doesn't have. You build the edge-case suite with your expert, put their knowledge into the product, add one deep integration and your first external adapter behind the governed door, check whether growth compounds, and rehearse what happens if an incumbent platform cuts you off. Then you write where your moat really is, from the evidence, and the triggers that would make you pivot. What you learn to check: anything in a feature list is not a moat.

**Main decisions in this class:** step 45, where your moat really is, and your pivot triggers (after the evidence).

**In class:** Step 45 instructions 1 to 4: start the session, the edge-case suite (bring your expert's cases), knowledge in the product and signals, and integrations.

**As an FDE:** Your vendor adapter is the FDE's daily work: inside a client's existing systems, with the client's own credentials, keeping their data in their accounts. Note what a client would have to grant you, and what you would refuse to copy.

**At home:** Step 45: growth loops and the cut-off test, the narrative, your decision on where the moat is and the pivot triggers, the talk-through and the commit, tagged `step-45-done`; the vendor's marketplace review for the adapter started; the practice questions without AI; the reflection lines; the reading for class 28.

**AI plan:** Claude Pro or higher (Claude Code in the **Code** tab of Claude Desktop) or ChatGPT Plus or higher (Codex), plus a vendor's sandbox account for the adapter (free for developers at QuickBooks and Xero; check current terms). **Free route:** the same.

**Read before class 28** (at home; class 28 opens with a recall of this reading, so read it before you come):

- Step 46: The Company Runs on Workers: [35.3 The control plane](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/the-control-plane/); [35.5 The role contract in code](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/the-role-contract-in-code/); [34.6 Approval at two levels](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/approval-at-two-levels/)
- Step 47: Enterprise Ready: [18.14 How does a company come in, change and leave?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/a-companys-life/); [18.15 Running the sign-in server](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/the-sign-in-server-you-run/); [19.7 Shared tables, or a database per company?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/three-ways-to-keep-data-apart/)

**If you read only one:** [35.5 The role contract in code](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/the-role-contract-in-code/), because class 28 hands your own operations to workers, and each one needs a role contract saying what it may do alone.

### Class 28: The company runs on workers, and enterprise ready

**Academy:** [Step 46: The Company Runs on Workers](../step-46-the-company-runs-on-workers) and [Step 47: Enterprise Ready](../step-47-enterprise-ready)

**New words:** **bottleneck map**, everything that still runs through the founder, with how often and how long it waits; **internal tenant**, your own company as a tenant on your own platform, so your operations run on your product; **escalation path**, who a worker hands a case to when it may not act alone, and how fast; **week away**, five working days with the founder unreachable, with a log of what stalled and the fixes; **procurement**, the buyer's process before a large contract: security, legal and finance reviews; **single sign-on (SSO)**, a customer's staff signing in with their company's own identity provider, through Better Auth's SSO plugin.

**By the end of this class, you can:**

- map what still runs through you, hand at least two of your own operations to AI Workers on your platform with role contracts and escalation paths
- take a week away and log what stalled, then fix it
- find what three target accounts would ask for, and build it: documentation, a support playbook, service levels you can enforce, SSO and a sandbox tenant

**Deliverables:** `venture/docs/operations/bottleneck-map.md`, two internal workers on your platform (for example support triage and renewal tracking) with role contracts and escalation paths, and `venture/docs/operations/week-away.md`, tagged `step-46-done` once the week is logged; `venture/docs/enterprise/gap-analysis.md`, product documentation in `venture/docs/product/`, `venture/docs/enterprise/support-playbook.md` and `service-levels.md`, SSO and a sandbox tenant in `venture/product/`, tagged `step-47-done`.

**Description:** The Scale stage's exit test is a company that keeps working without its founder in the loop. You find everything that still runs through you and hand at least two of your own operations to AI Workers on your own platform, for Ledger Desk support triage and renewal tracking, each with a role contract and an escalation path. Then you test it for real: a week away, and a log of what stalled. Your company proves its own product by depending on it. In the second half, larger customers buy differently: an accounting firm with forty clients asks for SSO, a 99.5 percent service level, a named support contact, documentation and a sandbox. You rehearse their procurement call with a classmate, then build what three target accounts would need. What you learn to check: a worker that hands everything back to you isn't running the company.

**How many meetings:** Plan two meetings. The first covers step 46 up to the bottleneck map and your internal workers, and fixes the dates of the week away with your pilot customers. The second, after the week away, reads your stall log together and starts step 47's enterprise gaps with the procurement role-play.

**Main decisions in this class:** step 46, which two operations you hand to workers (after the evidence); step 47, which enterprise gaps you close first (after the evidence).

**In class:** Step 46 instructions 1 to 3: start the session, map the bottlenecks, and build your own workers (your decision on which two operations, after the map is in); step 47 instructions 1 and 2: start the session and the gap analysis, after the procurement role-play.

**Client role-play (10 minutes):** Your buddy plays the operations lead at an accounting firm with forty small-business clients, running procurement, with a card from the instructor; you find out what their security, legal and finance reviews will ask for before you write the gap analysis.

**As an FDE:** The week away is a handover test: what runs, and who answers, when you leave the engagement. Enterprise readiness is the client's procurement checklist: SSO with their identity provider, where data is stored, a named contact.

**At home:** Step 46: the week away, the log and the fixes, the talk-through and the commit, tagged; step 47: your decision on which gaps to close first, documentation, support and service levels, SSO and the sandbox, the talk-through and the commit, tagged; the practice questions without AI; the reflection lines; the reading for class 29.

**AI plan:** Claude Pro or higher (Claude Code in the **Code** tab of Claude Desktop) or ChatGPT Plus or higher (Codex), plus model credit for the internal workers. Better Auth's SSO plugin is open source. **Free route:** run the internal workers on a free model, and say so in the week-away log.

**Read before class 29** (at home; class 29 opens with a recall of this reading, so read it before you come):

- Step 48: Build Go-to-Market: [Two ways customers use your product](https://agentfactory.panaversity.org/from-skills-to-income/two-ways-customers-use-your-product/)
- Step 49: The Financial Model: [37.6 A fleet and its price](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/a-fleet-and-its-price/); [37.7 Build or rent, once more](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/build-or-rent-once-more/); [37.9 The First Reference Worker](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/the-first-reference-worker/); [The numbers and the risks](https://agentfactory.panaversity.org/from-skills-to-income/the-numbers-and-the-risks/); [From Skills to Income](https://agentfactory.panaversity.org/from-skills-to-income/overview/)

**If you read only one:** [37.6 A fleet and its price](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/a-fleet-and-its-price/), because class 29 builds the financial model, and a fleet and its price is where it starts.

### Class 29: Build go-to-market, and the financial model

**Academy:** [Step 48: Build Go-to-Market](../step-48-build-go-to-market) and [Step 49: The Financial Model](../step-49-the-financial-model)

**New words:** **segment**, a group of buyers with the same need and the same path to buying, with its own proof; **message**, what you say to one segment, in their words, backed by their proof; **pipeline**, every open deal and its stage, kept running on a schedule; **break-even**, the volume at which revenue covers all your costs, the founders' pay included; **runway**, how many months of money are left at today's growth; **dilution**, how much of the company you give up when you raise money.

**By the end of this class, you can:**

- define your segments, a message and a brand voice for each audience, and a sales playbook and pipeline that run on a schedule
- build a twelve-month financial model, tests first: a fleet and its price, break-even, build or rent, and runway
- decide between bootstrapping and raising with a cap table and dilution over three rounds, and assemble the First Reference Worker with its limits stated

**Deliverables:** `venture/docs/gtm/` with `segments.md`, `messages.md`, `brand-voice.md` (and a skill in `venture/skills/`), `sales-playbook.md` and `pipeline-report.md` on a schedule, tagged `step-48-done`; `venture/product/reports/financial-model.ts` with its tests, `venture/docs/finance/fleet-and-price.md`, `plan.md`, `raising.md` and `reference-worker.md`, tagged `step-49-done`.

**Description:** One working channel got you through the Launch stage; scaling needs a go-to-market function. Ledger Desk now sells to three segments (independent retailers, small service businesses, and accounting firms that resell it), each with its own message, its own proof and its own path to a signed order form. You choose the segments and their order yourself, then let your AI do much of the recurring work on a schedule. In the second half you build the plan for your money: at what number of shops you cover the accountants, the hosting and the founders' pay, how many months are left, and whether an investor's money would buy growth you can't get otherwise or only a bigger bill. What you learn to check: the model is code with tests, and every input traces to your own records.

**Main decisions in this class:** step 48, the segments, and the order you open them (before the build); step 49, bootstrap or raise, and build or rent (after the evidence).

**In class:** Step 48 instructions 1 to 3: start the session, segments and messages (your decision on the segments and their order, written first), voice and playbook; step 49 instructions 1 and 2: start the session, then fleet, price, build or rent.

**At home:** Step 48: the pipeline on a schedule, the talk-through and the commit, tagged; step 49: the model tests first, the plan and the reference worker, raising and dilution, your decision on bootstrap or raise and build or rent, the talk-through and the commit, tagged; the practice questions without AI; the reflection lines; the reading for class 30.

**Start now for later:** Invite Demo Day's audience once the date is agreed: your expert, a customer, another founder, ready for class 30 (step 51). Real people need weeks of notice; see [Real people take time](#real-people-take-time-start-early).

**AI plan:** Claude Pro or higher (Claude Code in the **Code** tab of Claude Desktop) or ChatGPT Plus or higher (Codex). **Free route:** the same.

**Read before class 30** (at home; class 30 opens with a recall of this reading, so read it before you come):

- Step 50: The Company Story: [Sell the work, not the software](https://agentfactory.panaversity.org/from-skills-to-income/sell-the-work-not-the-software/); [Starting an AI-native services firm](https://agentfactory.panaversity.org/from-skills-to-income/starting-an-ai-native-services-firm/); [From Skills to Income](https://agentfactory.panaversity.org/from-skills-to-income/overview/)
- Step 51: Capstone, Demo Day: [Sell the work, not the software](https://agentfactory.panaversity.org/from-skills-to-income/sell-the-work-not-the-software/)

**If you read only one:** [Sell the work, not the software](https://agentfactory.panaversity.org/from-skills-to-income/sell-the-work-not-the-software/), because class 30's capstone asks you to reread it and say which work you sell, to whom and at what price per result.

### Class 30: The company story, and Demo Day

**Academy:** [Step 50: The Company Story](../step-50-the-company-story) and [Step 51: Capstone, Demo Day](../step-51-capstone-demo-day)

> 🚦 **The Scale gate.** Step 51 passes on the quality of your evidence and the honesty of your decision, never on whether the idea worked.

**New words:** **case study**, your first client's story with their written permission: the problem, what changed and the numbers behind it; **data room**, the documents an investor or partner checks, each one built from your own evidence; **evidence trail**, the line from your first problem statement to now, each decision linked to what it rested on; **Scale gate**, the company keeps working without the founder in the loop, and users would stay if a rival copied the product; **Demo Day**, a live presentation of the company and its Universal AI Application to an audience.

**By the end of this class, you can:**

- write a case study with your client's permission, an investor or partner memo from your own evidence only, a data room and a portfolio a stranger can check
- show the whole company working as a Universal AI Application: the same product as a standalone AI Worker and inside Claude and ChatGPT, on a core you own
- defend the capstone in ten minutes: the live demo, the evidence trail, the numbers, the moat, the week away and the next ninety days

**Deliverables:** `venture/docs/story/` with `case-study.md` (with written permission), `memo.md` (every claim linked to `venture/evidence/`), `data-room.md`, `portfolio.md` and `next.md`, tagged `step-50-done`; `venture/docs/scale-gate.md`, `evidence-trail.md`, `three-questions.md`, `universal-ai-application.md`, `next-90-days.md` and `traction.md`, the required-reading paragraph and the AI-free challenge line in `NOTES.md`, and the Defence 7 recording, tagged `step-51-done`.

**Description:** Everything you have built is evidence, and now you turn it into the story of your company. "A three-shop retailer used to close its books six weeks late; with Ledger Desk it closes by the fifth working day, signed by a qualified accountant, for less than its part-time bookkeeper cost." That sentence, with the client's permission and the numbers behind it, is worth more than any pitch deck. You write the case study, a memo from your own evidence only, a data room and a portfolio. Then Demo Day: you open Claude and ask Ledger Desk where a real customer's close stands (with their permission, or a sandbox copy), the accountant approves, the reports arrive, and you show how you got here, what it earns, and why customers would stay. What you learn to check: lead with what the evidence says, including what went wrong.

**How many meetings:** Plan two meetings, at least. The first works on the story: the case study, the memo and the claims your evidence supports. The second, after a week or more of work at home, is Demo Day itself: the live demos, the AI-free challenge and the defences.

**Main decisions in this class:** step 50, which claims your evidence supports (after the evidence); step 51, the next ninety days (after the evidence).

**In class:** Meeting 1: step 50 instructions 1 to 3: start the session, the case study and the memo, from evidence only (your decision on which claims the evidence supports). Meeting 2: step 51 instructions 1 to 4: the gate and the trail, the next ninety days, and the rehearsal; then Demo Day, the AI-free challenge and the defence rehearsal.

**AI-free challenge (20 minutes, every AI app closed):** With every AI app closed, read a one-page investor memo from the instructor (another startup's) and mark every claim its evidence doesn't support, then name the one number you would ask for first.

**As an FDE:** If you came as an FDE, add one optional paragraph to `NOTES.md`: which client problem you would take this to first, using the Domain Switch Fork's types of problem, and what the client's contract of success would say.

**At home:** Step 50: the data room, the portfolio and next steps, the second AI's check of every claim, the talk-through and the commit, tagged; step 51: the next ninety days (your decision), the required-reading paragraph, Defence 7 recorded (up to ten minutes), the talk-through and the commit, tagged `step-51-done`; the practice questions without AI; the reflection lines; the Domain Switch Fork when you are ready.

**AI plan:** Claude Pro or higher (Claude Code in the **Code** tab of Claude Desktop) or ChatGPT Plus or higher (Codex), plus the other company's AI to check every claim in the memo. **Free route:** the same; the demo can run on whatever your product runs on.

**Read before class 31** (at home; class 31 opens with a recall of this reading, so read it before you come):

- Step 52: Know the Exam: no new book lessons; read the step and the [PCSF-F exam guide](pcsf-f-exam-guide.md)
- Step 53: Revise Your Weak Domains: no new book lessons; read the step and the [PCSF-F exam guide](pcsf-f-exam-guide.md)
- Step 54: Timed Practice and Booking: no new book lessons; read the step and the [PCSF-F exam guide](pcsf-f-exam-guide.md)

**If you read only one:** the [PCSF-F exam guide](pcsf-f-exam-guide.md), because class 31 maps its 34 objectives to your own evidence.

## Milestone 8: Ready for PCSF-F

*You can:* Sit PCSF-F with evidence that you are ready: your weak domains revised, two unseen mock exams passed against a gate you set in advance.

### Class 31: Get ready for PCSF-F

**Academy:** [Step 52: Know the Exam](../step-52-know-the-exam), [Step 53: Revise Your Weak Domains](../step-53-revise-weak-domains) and [Step 54: Timed Practice and Booking](../step-54-timed-practice)

**New words:** **domain**, one of the PCSF-F guide's eight areas, such as Idea Validation or Building Universal AI Applications; **objective**, one of the guide's 34 skills, each mapped to the evidence in your fork; **distractor**, a wrong option written to sound right; in this exam it usually skips the evidence, trusts the AI or moves too fast; **diagnostic**, a short timed sitting that shows where you start in every domain; **fault drill**, finding a fault your co-founder planted on a throwaway `drill/` branch of your own product, from its logs alone, without AI; **readiness gate**, Mock A at 75 percent or better, then Mock B at 80 percent or better with no domain below 70, set before you sit Mock B.

**By the end of this class, you can:**

- explain what PCSF-F tests, map its 34 objectives to your fork, build and test a scorer, and measure a starting score in every domain
- revise your weakest objectives one at a time with case drills, fault drills on your own product, a skeptical examiner and one gap built for real
- sit Mock A and Mock B, check yourself against the readiness gate, and decide from the evidence whether and when to book

**Deliverables:** `step-52-know-the-exam/exam/` with `exam-facts.md`, `blueprint.md`, `scorer/` with its tests, `my-answers.md`, `readiness.md`, `patterns.md`, `diagnostic-1.md` and `baseline.md`, tagged; `step-53-revise-weak-domains/exam/` with `plan.md`, `drills/`, `examiner.md`, `gap.md`, `diagnostic-2.md` and `progress.md`, tagged; `step-54-timed-practice/work/` with `exam-day.md`, `sittings.md`, `missed-a.md`, `missed-b.md` and `booking.md`, tagged.

**Description:** Fifty-one steps taught you to make a founder's decisions with evidence, on your own company, with your AI co-founder beside you. PCSF-F asks for the same judgment in a different form: a short scenario about someone else's startup at a moment of decision, and under two minutes to choose the best option, with no AI to help. It has 105 questions in 180 minutes across eight domains, and about half of them are on building Universal AI Applications. In class you learn the exam's facts, map the 34 objectives to your fork, build a scorer for your practice answers, and decide where your revision starts. Then the work spreads over at least two weeks at home, because sittings are days apart: drills, a skeptical examiner, Mock A, revision, Mock B, and a booking decision against a gate set in advance. What you learn to check: a score is evidence, like an interview note, and no mock question is ever pasted into an AI.

**How many meetings:** Plan two meetings, at least, over two weeks or more. The first covers step 52 up to the diagnostic and ends with your decision on where revision starts. The second, a few days later, makes step 53's revision plan and step 54's exam-day plan, with both decisions written and committed in the room. The diagnostic, the mocks and the booking decision happen at home.

**Main decisions in this class:** step 52, where your revision starts (after the evidence); step 53, the revision plan (before the build); step 54, book, or revise more (after the evidence).

**In class:** Meeting 1: step 52 instructions 1 to 6: the exam's facts, the blueprint mapped to your fork, the scorer, your practice-question scores, and how the questions think. Meeting 2: step 53 instructions 1 and 2 (your revision plan, written and committed first) and step 54 instructions 1 and 2 (the exam-day plan).

**At home:** Step 52's timed diagnostic and your decision on where you start; step 53's case drills, fault drills, examiner, one gap built, the pace drill and what moved, over at least a week; step 54's Mock A, revision, Mock B at least three days later, then your decision on booking against the gate, and the booking itself.

**AI plan:** Claude Pro or higher (Claude Code in the **Code** tab of Claude Desktop) or ChatGPT Plus or higher (Codex) for the scorer and the drills. Steps 52 to 54 deploy nothing and use no paid service; the PCSF-F exam fee is published by Panaversity with each sitting. **Free route:** the same.

**Read before the exam:** no new reading. Re-read the sections your missed practice questions, diagnostics and mock questions point to.

# Part 3: Grading, help and rules

## Grading and submission

Each step from 1 to 51 is graded out of 10 and passes at 7 (the capstone, step 51, is out of 20; see below). A grader reviews your fork at the step's tag and its evidence, against [SUBMITTING.md, section 9](../SUBMITTING.md#9-how-each-step-is-graded):

| Criterion | Points | What the grader checks |
| --- | --- | --- |
| Real evidence | 2 | Real people, a real run or real numbers, as the step requires, that the grader can trace |
| Builds what the step asks | 2 | Everything in the step's **What you will build** and **Submission checklist** is there, in the one venture |
| Tested and measured | 2 | The step's tests pass, and its numbers are measured, not guessed. A failed test outweighs everything else in this row |
| Honest reasoning | 1 | The evidence against was looked for and weighed, the decision follows from the evidence, and the decision log says honestly who decided each choice: the step's main decision is yours, with the options you rejected |
| Safety, isolation, privacy and spend | 2 | No secrets, personal details or customer data in Git; spending limits set; side effects replay-safe and approved; and, where the step has one, the `Tenant isolation:` item met |
| NOTES.md | 1 | What you did, the choices you made and what you would do differently, in your own words, plus the three reflection lines |

**Three things the score can't buy.** A step passes only when it scores at least 7 **and** has all three; otherwise it is returned as incomplete, whatever its score:

1. **The main decision is yours**, in the decision log, with the options you rejected: a *first* decision written before the build, an *after* decision written before the talk-through (a later change of mind is fine, as a new dated row).
2. **The step's tests pass.**
3. **Nothing personal, secret or from a customer is in Git.**

Milestone steps also need their defence, and anything on the automatic-fail list below fails the step outright. A high score with one of these missing is still incomplete, because judgment, verification and honesty are what this academy teaches.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/class-step-score-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="../assets/class-step-score-light.png">
  <img src="../assets/class-step-score-light.png" alt="A step is graded out of 10 and passes at 7: Real evidence 2 points, Builds what the step asks 2, Tested and measured 2, Honest reasoning 1, Safety, isolation, privacy and spend 2, NOTES.md 1. Three things the score can't buy: your own main decision, passing tests, and nothing personal, secret or from a customer in Git." width="100%">
</picture>

**Who decided?** Your decision log, `venture/docs/decision-log.md`, has a **Who decided** column: *Me*, *Rail* (fixed by the academy, such as a company always coming from the sign-in), *Default I kept*, or *My AI's suggestion I accepted*. Label each honestly; an honest "My AI's suggestion I accepted" costs nothing, and a pretend "Me" does. The README's [Be the architect, not your AI's orchestrator](../README.md#one-human-and-ai-claude-code-or-codex-as-your-co-founder-developer-and-domain-expert) explains rails, defaults and your own decisions.

**The four stage gates (classes 9, 17, 25 and 30; steps 15, 27, 42 and 51)** pass on the quality of the evidence and the honesty of the decision, never on whether the idea worked. Pivot, adjust and run more cycles, go back, start as a service first and park can all pass, argued from evidence. If you park your idea, you continue with a pivot or with Ledger Desk, and say so in `NOTES.md`. At each gate your instructor may invite an outside panel (a practising founder, an expert from your domain, an investor or a client's buyer) to hear the defences and ask the questions a real one would. They give feedback, never the grade.

**Skills are graded; traction is reported.** Your grade and the PCSF-F credential rest on the founder skills you showed, never on how far your company got. What it achieved (customers, revenue, contribution) is reported, as it is, in step 51's traction summary. Where a step asks for revenue or a commitment, a signed letter of intent, a written pilot agreement or a paid pilot invoice counts; a verbal promise doesn't.

**Project defences (classes 4, 9, 15, 17, 21, 25 and 30).** Steps 6, 15, 24, 27, 35, 42 and 51 end a milestone, and each needs a recorded defence: a screen recording, with your voice, of up to five minutes (ten for the capstone). At the **build milestones** (steps 6, 24 and 35) show it working, follow one job through the code to its result, explain one isolation or approval decision and the test that proves it (step 6: one call from the trace, with its cost worked out), and explain one decision of your own plus one thing your AI proposed that you changed. At the **stage gates** give the evidence for and against, your decision, the strongest argument against it and your answer, and one thing you changed because of it. Talk, don't read: a script written by an AI and read aloud doesn't count. The defence is pass or fail, and a failed defence can be re-recorded once ([SUBMITTING.md, section 10](../SUBMITTING.md#10-defend-your-project)). Each partner in a pair records their own.

**Automatic fail for a step:** a fabricated interview, user, letter of intent, pilot or payment; a real person's personal details or a customer's data committed to Git; any way for one company to reach another company's data, memory or lessons; a side effect (a posting, a payment, a message) that can happen twice or without its approval; a committed secret that wasn't rotated; or work copied from another student.

**The capstone (class 30, step 51)** is graded out of 20 and passes at 14, with at least 7 of the first 10: the 10 points above, plus the five tests of a Universal AI Application (3), the evidence trail across the four stages (2), the numbers (2), the moat and the week away (2) and the Demo Day recording (1). It also needs a paragraph in `NOTES.md` on the required reading, [Sell the work, not the software](https://agentfactory.panaversity.org/from-skills-to-income/sell-the-work-not-the-software/): which service or product you sell, to whom, at what price per result, and how that changed since step 7.

**Exam preparation (class 31)** isn't graded out of 10: each of steps 52 to 54 passes or fails on the evidence in its folder. Meeting the readiness gate isn't required to pass; an honest booking decision is. A mock or practice question pasted into an AI chat or copied into your fork, or an edited mock folder, fails the step, and so does an invented score.

**Class rules.** Your instructor sets these for the class; `SUBMITTING.md` doesn't.

- **Your own accounts, keys and limits.** You run your company on your own model, Cloudflare, Neon and Stripe accounts, with spending limits set before anything can spend. Never share a key with a classmate or the instructor, and never paste one into a chat.
- **Real people stay out of Git.** Roles, never names; anonymized notes; consent at the start of every conversation; recordings and raw notes outside the repo. The grader may ask to see one interview's consent and raw notes privately.
- **Keep it live until it is graded.** Keep your deployed product and its data until each step's grade is back, and until any resubmission is graded.
- **Resubmitting.** A failed step can be resubmitted at most twice: fix it, tag the fixed commit `step-NN-done-v2` (then `-v3`), push, and tell your instructor. Tags never move.
- **Appeals.** If you think a grade is wrong, ask for a second grader within 7 days of getting it. The second grade is final.
- **Demo Day.** Its date is agreed with you in class 29.

**Submitting.** You submit **once**, through the submission form in [SUBMITTING.md, section 8](../SUBMITTING.md#8-submit-your-work): your fork's URL (or your private repository's, with the grader added), the last step you completed, your product's production URL (from step 26) and your latest defence link. A founding pair submits once each, with the same fork URL. Everything else is judged from your fork.

## If you get stuck or fall behind

- **Three before me:** ask your AI in your session, then your study buddy, then the instructor.
- **Study buddies.** You have a buddy for the whole milestone (a founding pair is a natural pair). You check each other's evidence before each tag, play each other's clients in the role-plays, and rehearse your defences together.
- **Catch-up sessions** follow classes 4, 9, 15, 17, 21, 25 and 30: open help time with no new material, for finishing steps, fixing a failed check or rehearsing a defence.
- **Before each new milestone,** check you can do four things on your last step: make the main decision yourself and commit it first, follow one claim to the evidence behind it, show that one company can't reach another's data, and commit and push the checked work yourself. If you can't yet, do one more guided step at the catch-up session.
- **When people are slow.** If interviews or pilot cycles haven't started by the end of class 7's first meeting, or a pilot customer goes quiet, tell your instructor early. You may start the next step's work while you wait, but you may not tag a gate step until its evidence is in.

Finish an unfinished step before the next class: your company grows in one `venture/` folder, so a broken step breaks the next. If you are two steps behind, come to the catch-up session after the milestone and agree a plan with the instructor. Don't skip the checks, and never invent evidence, to catch up: a late, honest step is worth more than an on-time, made-up one.

**How to ask your AI for help.** When you are stuck, paste this into your session and fill in the brackets. It asks your AI to teach you, not to do the work for you:

```text
I am working through The AI-Native Founders Academy.

My class and step: [for example, class 7, step 11]
What I am trying to do: [describe the task]
What I have already tried: [what you did]
What happened: [the error message, the test output, or what the evidence shows]

Help me understand the problem and guide me through fixing it, one step at a time. Explain the cause before you change anything, and don't change files I didn't ask about. Don't make my main decision for me, and never invent evidence. Don't commit or push.
```

**Go straight to your instructor, not your AI,** if you think a key, token or connection string has been exposed, if a real person's details reached a commit, if your spend jumps far past what you expected, if your accounts or setup still fail after a second try, or if something touches grading, consent or the exam rules. A prompt or link in the academy that doesn't work goes in an [issue](https://github.com/panaversity/learn-ai-native-startup/issues), with no secrets or personal details in it.

## Rules

- **You keep the work, not your AI.** Your AI never commits or pushes; you read every change and commit it yourself.
- **You make the main decisions.** Write your options and your choice first; your co-founder argues, but never picks.
- **Real evidence only.** Never invent an interview, a user, a letter of intent, a pilot or a payment, and never let your AI speak to a real customer for you.
- **Real people stay out of Git.** Roles, never names; anonymized notes; consent recorded; raw notes and recordings outside the repo.
- **No secrets in git.** Keys go in `.env` and `.dev.vars` (never committed) and Worker secrets (`cf workers secrets update`). If you commit one, rotate it first, then clean it up.
- **A spending limit before anything can spend.** Your model workspace has a monthly limit, and Cloudflare a billing notification, before the step that needs them.
- **Never paste a mock or practice question into an AI.**
- **Never open a pull request** to the academy's repository. Your work stays in your fork; questions go in an issue.

## What you need

A Mac, Windows or Linux laptop you can install software on, with its charger; a GitHub account; and a Claude plan that includes Claude Code or a ChatGPT plan that includes Codex (or the free route). Cloudflare, Neon, a model provider and Stripe (test mode) accounts come later, in the steps that use them, each with a spending limit set first. You also need **time for real people**: interviews, prototype sessions and a pilot, and a **domain expert** (for Ledger Desk, an accountant) who will give you an hour in step 4 and sign the rules your product rests on.

**Before class 1:**

- [ ] Check you can install apps and run a terminal on your laptop (on a work laptop, ask IT first)
- [ ] Read the README's [Three questions, one academy](../README.md#three-questions-one-academy), [Your first day](../README.md#your-first-day-from-fork-to-your-first-step) and [The rhythm of every step](../README.md#the-rhythm-of-every-step)
- [ ] Read [*The Founder's Playbook*](https://claude.com/resources/guides/the-founders-playbook-building-an-ai-native-startup) once (you need it before step 7)
- [ ] Think through Step 00's four founder checks: your hours, a monthly budget written down, your venture in two sentences, and your expert's role
- [ ] If you have built software before, try Step 00's seven toolkit tests, and note which you didn't pass
- [ ] Decide whether you will use Claude Code, Codex, or the free route, and tell your instructor
- [ ] If you are a founding pair, agree which of you owns the one fork
- [ ] Ask your instructor whether you take the [normal track or the fast track](#normal-track-and-fast-track)
- [ ] If you are here as an FDE, read [Taking the academy as an FDE](#taking-the-academy-as-an-fde) and tell your instructor

The academy: [github.com/panaversity/learn-ai-native-startup](https://github.com/panaversity/learn-ai-native-startup).

## Glossary: every new word

Every word from the classes' **New words** lists, A to Z, with the class that introduces it. Look a word up here, then read its class for the full picture.

| Word | What it means | Class |
| --- | --- | --- |
| **abstain** | The search saying it found nothing good enough and asking a person, instead of guessing. | [19](#class-19-tenant-walls-deletion-personal-data-and-search-by-meaning) |
| **accepted result** | A result the customer's reviewer accepted, the only kind you charge for. | [22](#class-22-know-your-numbers-and-get-paid) |
| **accepted risk** | A finding you decide not to fix yet, written down with its reason, its owner and when you will look again. | [15](#class-15-a-security-review-before-any-user) |
| **activation** | The moment a customer first gets the result they came for, such as a shop's first month closed and signed. | [16](#class-16-measure-before-launch-then-first-users) |
| **Agent Skill** | A folder with a `SKILL.md` that tells the AI how to do one kind of task, the same way every time. | [3](#class-3-agent-skills-and-the-cloud-in-an-afternoon) |
| **annotations** | Honest hints on each tool (read-only, destructive) that AI apps use to ask before acting. | [13](#class-13-your-product-as-an-mcp-connector) |
| **approved parts** | The small library of screen parts the model may use, such as a status board, a comparison, a trend and a list to act on. | [23](#class-23-generative-ui-and-skills-over-mcp) |
| **architecture decision** | A choice about how the product is built, written down with its reason in `venture/product/CLAUDE.md`. | [10](#class-10-choose-the-foundation-and-draw-the-first-slice) |
| **automate, delegate, founder-only** | The three piles every task you handle goes into. | [25](#class-25-the-founder-operating-system-and-the-launch-gate) |
| **beachhead** | The narrowest first group of buyers you can reach, serve and win. | [5](#class-5-choose-your-vertical-and-your-founding-pair) |
| **behaviour over opinion** | Writing down what people did with the prop, not what they said about it. | [8](#class-8-price-it-before-you-build-and-the-prototype-as-a-prop) |
| **bottleneck map** | Everything that still runs through the founder, with how often and how long it waits. | [28](#class-28-the-company-runs-on-workers-and-enterprise-ready) |
| **bottom-up sizing** | A market size built from buyers you can count times what they pay, with every assumption stated. | [6](#class-6-a-problem-you-can-test-and-the-market-around-it) |
| **break-even** | The volume at which revenue covers all your costs, the founders' pay included. | [29](#class-29-build-go-to-market-and-the-financial-model) |
| **CAC, LTV and payback** | What it costs to win a customer, what a customer is worth over their life, and how many months it takes to earn the cost back. | [22](#class-22-know-your-numbers-and-get-paid) |
| **canary** | A new release tried on about one assignment in ten, with a rollback if it does worse. | [26](#class-26-the-worker-that-learns) |
| **canary value** | A unique made-up personal value planted in a test, so finding it where it shouldn't be proves a leak. | [19](#class-19-tenant-walls-deletion-personal-data-and-search-by-meaning) |
| **case file (SSoR)** | An append-only record of everything that happened in one matter, such as one shop's October close. | [12](#class-12-workflows-execute-and-the-customer-door) |
| **case study** | Your first client's story with their written permission: the problem, what changed and the numbers behind it. | [30](#class-30-the-company-story-and-demo-day) |
| **channel** | One repeatable way customers find and buy from you, such as accountants who refer their clients. | [24](#class-24-plugins-and-the-directories-and-a-repeatable-channel) |
| **check that blocks** | A CI check that stops a change from merging, such as a failing test or an architecture rule broken. | [18](#class-18-pay-down-the-debt-and-the-worker-platform) |
| **client matrix** | What each AI app (Claude on the web, Claude Desktop, ChatGPT) supports today, and how your product behaves in each. | [20](#class-20-compliance-as-product-work-and-every-client-every-release) |
| **code check** | A check written in code, such as an exact category match, run before any judge. | [4](#class-4-measure-an-ai-worker) |
| **complete slice** | One professional outcome a customer pays for, covered end to end, as the MVP's first build. | [10](#class-10-choose-the-foundation-and-draw-the-first-slice) |
| **compliment** | Praise that costs the speaker nothing ("great idea!"); not evidence. | [9](#class-9-the-idea-gate) |
| **consent** | The person's agreement to be interviewed and to have anonymized notes kept, asked for at the start, every time. | [7](#class-7-plan-discovery-then-talk-to-real-people) |
| **contract of success** | A one-page agreement with the pilot's sponsor: what result, by when, measured how, and at what price after the pilot. | [16](#class-16-measure-before-launch-then-first-users) |
| **Contribution I** | The price of a result minus the model calls, runtime and review minutes it took. | [8](#class-8-price-it-before-you-build-and-the-prototype-as-a-prop) |
| **Contribution II** | Contribution I minus the costs that grow with each customer, such as support and payment fees. | [22](#class-22-know-your-numbers-and-get-paid) |
| **control** | A safeguard a framework asks for, such as an audit log or an access review, built into the product and kept current. | [20](#class-20-compliance-as-product-work-and-every-client-every-release) |
| **control plane** | The registry of workers, their versioned definitions, their assignments and the usage charged to each. | [18](#class-18-pay-down-the-debt-and-the-worker-platform) |
| **core interaction** | The single moment your solution depends on, such as the owner answering three questions on their phone. | [8](#class-8-price-it-before-you-build-and-the-prototype-as-a-prop) |
| **correlation ID** | One ID per job, carried through every log, trace and usage row, so one job can be followed end to end. | [16](#class-16-measure-before-launch-then-first-users) |
| **cost per job** | What one job costs, worked out from its tokens and the model's price. | [4](#class-4-measure-an-ai-worker) |
| **cost per successful job** | What a job costs once failed and retried jobs are counted, the number that decides a model. | [18](#class-18-pay-down-the-debt-and-the-worker-platform) |
| **cross-tenant suite** | Tests that act as one company and try to reach another's data in every store; every later step must keep it passing. | [19](#class-19-tenant-walls-deletion-personal-data-and-search-by-meaning) |
| **current alternative** | What people do about the problem today, even if it is a spreadsheet and a tired owner. | [6](#class-6-a-problem-you-can-test-and-the-market-around-it) |
| **data query from a fixed list** | The model picks a query by name from a list you wrote; it never writes the query. | [23](#class-23-generative-ui-and-skills-over-mcp) |
| **data room** | The documents an investor or partner checks, each one built from your own evidence. | [30](#class-30-the-company-story-and-demo-day) |
| **debrief** | Your notes on one interview, the same day: what confirmed your hypothesis, what challenged it, what surprised you. | [7](#class-7-plan-discovery-then-talk-to-real-people) |
| **decision log** | `venture/docs/decision-log.md`: every decision with its date, options, who decided, why, the evidence and what would change it. | [1](#class-1-get-set-up-your-founder-workspace) |
| **Demo Day** | A live presentation of the company and its Universal AI Application to an audience. | [30](#class-30-the-company-story-and-demo-day) |
| **diagnostic** | A short timed sitting that shows where you start in every domain. | [31](#class-31-get-ready-for-pcsf-f) |
| **diff** | The exact lines a change adds and removes, which you read in GitHub Desktop before every commit. | [1](#class-1-get-set-up-your-founder-workspace) |
| **dilution** | How much of the company you give up when you raise money. | [29](#class-29-build-go-to-market-and-the-financial-model) |
| **directory** | The AI app's own listing of connectors and apps, where customers look; approval is the directory's decision, not a gate. | [24](#class-24-plugins-and-the-directories-and-a-repeatable-channel) |
| **distractor** | A wrong option written to sound right; in this exam it usually skips the evidence, trusts the AI or moves too fast. | [31](#class-31-get-ready-for-pcsf-f) |
| **domain** | One of the PCSF-F guide's eight areas, such as Idea Validation or Building Universal AI Applications. | [31](#class-31-get-ready-for-pcsf-f) |
| **Dr. Gilsdorf round** | One round of improvement: the AI grades the work out of 10 with reasons, you improve it, and you repeat until 9.5. | [1](#class-1-get-set-up-your-founder-workspace) |
| **dreaming** | A Workflow on the cheapest model that qualifies, which reads past evidence and writes only candidate lessons. | [26](#class-26-the-worker-that-learns) |
| **durable** | Able to survive a crash or a restart and carry on from where it stopped. | [10](#class-10-choose-the-foundation-and-draw-the-first-slice) |
| **Durable Object** | A small Cloudflare object with its own state, one per key, which survives between requests. | [3](#class-3-agent-skills-and-the-cloud-in-an-afternoon) |
| **economy model** | A cheaper model that is good enough for a job, as measured, not hoped. | [10](#class-10-choose-the-foundation-and-draw-the-first-slice) |
| **edge-case suite** | Real scenarios a generic competitor would get wrong, each a test, growing as new ones appear: a map of your moat. | [27](#class-27-your-moat) |
| **effort test** | Are you still pushing every customer, or has the product started pulling?. | [17](#class-17-the-pmf-verdict) |
| **elicitation** | A confirmation the server asks for before an irreversible action, with its state sealed and bound to the person who asked. | [14](#class-14-your-first-mcp-app-and-long-work-in-the-chat) |
| **embedding** | A list of numbers that stands for a passage's meaning, so passages with similar meaning sit close together. | [19](#class-19-tenant-walls-deletion-personal-data-and-search-by-meaning) |
| **escalation path** | Who a worker hands a case to when it may not act alone, and how fast. | [28](#class-28-the-company-runs-on-workers-and-enterprise-ready) |
| **evaluation gate** | Held-out cases a candidate lesson must pass, code checks first, then a judge that isn't the lesson's author. | [26](#class-26-the-worker-that-learns) |
| **Event** | A message your server sends the customer's AI app when something happens, such as "the close is waiting for you". | [14](#class-14-your-first-mcp-app-and-long-work-in-the-chat) |
| **evidence trail** | The line from your first problem statement to now, each decision linked to what it rested on. | [30](#class-30-the-company-story-and-demo-day) |
| **exit test** | The evidence a stage must show before you leave it; for Idea, problem-solution fit and a price that could leave a margin. | [9](#class-9-the-idea-gate) |
| **experience record** | What happened in one finished assignment, kept as evidence the worker can learn from. | [26](#class-26-the-worker-that-learns) |
| **experiment** | One change to the channel with a prediction, a measure and a date, run and read honestly. | [24](#class-24-plugins-and-the-directories-and-a-repeatable-channel) |
| **expert skill** | A skill that captures a piece of your expert's craft, written from their words, not invented by the AI. | [3](#class-3-agent-skills-and-the-cloud-in-an-afternoon) |
| **fail closed** | When a check can't be made, the answer is no, never yes. | [15](#class-15-a-security-review-before-any-user) |
| **failure test** | A test that fails until the code is right, written by you before the AI writes the code. | [2](#class-2-how-ai-workers-work-and-code-you-can-direct) |
| **false positive** | A number that looks like fit and isn't: sign-ups without activation, praise without use, revenue from a friend. | [16](#class-16-measure-before-launch-then-first-users) |
| **fault drill** | Finding a fault your co-founder planted on a throwaway `drill/` branch of your own product, from its logs alone, without AI. | [31](#class-31-get-ready-for-pcsf-f) |
| **fork** | Your own copy of the academy on GitHub, where all your company's work lives. | [1](#class-1-get-set-up-your-founder-workspace) |
| **founder bottleneck** | Work that waits for the founder, so the company moves at the speed of their inbox. | [25](#class-25-the-founder-operating-system-and-the-launch-gate) |
| **founding pair** | An expert who knows the work as a professional and a builder who builds the AI Workers, with who-owns-what written down. | [5](#class-5-choose-your-vertical-and-your-founding-pair) |
| **free door, paid work** | Installing is free; the work is paid for, on your server, behind the paid check. | [24](#class-24-plugins-and-the-directories-and-a-repeatable-channel) |
| **funnel** | The steps from first contact to paying customer, with the count and the drop at each. | [24](#class-24-plugins-and-the-directories-and-a-repeatable-channel) |
| **generative UI** | The customer states an intent in plain language and the model chooses and fills the right screen from parts you built and approved. | [23](#class-23-generative-ui-and-skills-over-mcp) |
| **golden set** | Cases with the right answer for each, written with your expert, that every version of the worker must face. | [4](#class-4-measure-an-ai-worker) |
| **governed door (DSoR)** | The one port every action goes through, with authority checked in code, so the model never acts on its own say-so. | [11](#class-11-build-the-durable-worker) |
| **growth loop** | A way each customer brings the next, measured, not assumed. | [27](#class-27-your-moat) |
| **harness** | The runtime around the model that runs the loop, the tools, the state and the waits; rented (Claude Managed Agents) or yours (Pi Durable). | [10](#class-10-choose-the-foundation-and-draw-the-first-slice) |
| **held-out case** | A case kept out of the prompt and the examples, so the score shows how the worker does on work it hasn't seen. | [4](#class-4-measure-an-ai-worker) |
| **hibernation** | A Durable Object sleeping while it waits for a person, so waiting costs nothing. | [11](#class-11-build-the-durable-worker) |
| **honest exit** | Proceed, pivot, start as a service first, or park, argued from evidence; every one of them can pass. | [9](#class-9-the-idea-gate) |
| **idempotency key** | A key saved with `api.memo()` before an outside call, so a retry finds the first result instead of acting again. | [11](#class-11-build-the-durable-worker) |
| **internal tenant** | Your own company as a tenant on your own platform, so your operations run on your product. | [28](#class-28-the-company-runs-on-workers-and-enterprise-ready) |
| **judge** | A model that grades an answer against a rubric, used only where code can't decide, and checked against your expert. | [4](#class-4-measure-an-ai-worker) |
| **kill criterion** | The result that would make you drop or change the idea, written before you look. | [6](#class-6-a-problem-you-can-test-and-the-market-around-it) |
| **KSoR** | Your approved knowledge record, built with ksor: the expert's rules, each with an example and a source, used by the worker only once the expert approves it. | [5](#class-5-choose-your-vertical-and-your-founding-pair) |
| **KSoR, SSoR and DSoR** | The three records you own: the KSoR knows (approved rules), the SSoR tracks (case files), the DSoR acts (the governed door). | [10](#class-10-choose-the-foundation-and-draw-the-first-slice) |
| **leading question** | A question that suggests its answer, such as "wouldn't it be great if..."; it gets a polite yes and no evidence. | [7](#class-7-plan-discovery-then-talk-to-real-people) |
| **least access** | Letting your AI run only routine commands on its own, approving anything else by hand, and never letting it commit or push. | [1](#class-1-get-set-up-your-founder-workspace) |
| **least privilege** | Every part of the product gets only the access its job needs. | [15](#class-15-a-security-review-before-any-user) |
| **lineage record** | The proof of a deletion: what was removed, from which store, when, and what stays and why. | [19](#class-19-tenant-walls-deletion-personal-data-and-search-by-meaning) |
| **load test** | Running the product at a multiple of real volume, here ten times the pilot, to find what breaks first. | [21](#class-21-production-ready) |
| **MCP App** | A tool that returns its own interactive screen, rendered by Claude and ChatGPT inside the conversation through one standard API. | [14](#class-14-your-first-mcp-app-and-long-work-in-the-chat) |
| **message** | What you say to one segment, in their words, backed by their proof. | [29](#class-29-build-go-to-market-and-the-financial-model) |
| **metrics brief** | A one-page weekly report from real data that runs on a schedule without you. | [25](#class-25-the-founder-operating-system-and-the-launch-gate) |
| **minimum spec** | The template every feature needs before your AI touches it. | [25](#class-25-the-founder-operating-system-and-the-launch-gate) |
| **moat** | What a well-funded rival can't copy quickly: your expert's judgment on hard cases, the corrections real jobs produced, what customers built on you. | [27](#class-27-your-moat) |
| **model router** | Code behind AI Gateway that picks the model for each activity and data class, with fallbacks that never send data where it may not go. | [18](#class-18-pay-down-the-debt-and-the-worker-platform) |
| **moving the goalposts** | Changing a target after seeing the result, so a miss looks like a pass. | [17](#class-17-the-pmf-verdict) |
| **OAuth for MCP** | The sign-in a customer's Claude or ChatGPT does through Better Auth, so every call carries the person and the company. | [13](#class-13-your-product-as-an-mcp-connector) |
| **objective** | One of the guide's 34 skills, each mapped to the evidence in your fork. | [31](#class-31-get-ready-for-pcsf-f) |
| **one object per conversation** | Each customer conversation gets its own Durable Object, with its own state, which survives a crash. | [11](#class-11-build-the-durable-worker) |
| **order form** | The document a customer signs that names the plan, the price, the term and the contract of success it renews. | [22](#class-22-know-your-numbers-and-get-paid) |
| **organization plugin** | Better Auth's support for customer companies, their people, roles and invitations. | [12](#class-12-workflows-execute-and-the-customer-door) |
| **outbox** | Events saved with the change that caused them, then sent by a consumer that accepts each event once. | [12](#class-12-workflows-execute-and-the-customer-door) |
| **paid check** | A check on every call, on your server, that the caller's company has paid; payment always happens outside the AI. | [22](#class-22-know-your-numbers-and-get-paid) |
| **per-company skill** | A skill with one customer's own rules, served only to that company, with private caching. | [23](#class-23-generative-ui-and-skills-over-mcp) |
| **personal data flow** | A path along which customer text leaves your control or is kept, such as a model call, a log or an eval set. | [19](#class-19-tenant-walls-deletion-personal-data-and-search-by-meaning) |
| **pipeline** | Every open deal and its stage, kept running on a schedule. | [29](#class-29-build-go-to-market-and-the-financial-model) |
| **pivot trigger** | The evidence that would make you change course, written before you need it. | [27](#class-27-your-moat) |
| **platform cut-off test** | What still works if an incumbent platform shuts your access, rehearsed in staging. | [27](#class-27-your-moat) |
| **plugin** | A versioned bundle of your skills, a few commands and your connector, for AI apps that install plugins. | [24](#class-24-plugins-and-the-directories-and-a-repeatable-channel) |
| **PPP entry route** | How you enter a market incumbents own: piggyback on their platforms first, or start native with your own records. | [5](#class-5-choose-your-vertical-and-your-founding-pair) |
| **price floor** | The lowest price that still leaves your target margin, here at 50 and 70 percent. | [22](#class-22-know-your-numbers-and-get-paid) |
| **price per result** | What a customer pays for one finished result, such as one closed month, set from what they spend today. | [8](#class-8-price-it-before-you-build-and-the-prototype-as-a-prop) |
| **probe** | A follow-up that asks for the story: "walk me through the last time", "what did you do then?". | [7](#class-7-plan-discovery-then-talk-to-real-people) |
| **problem hypothesis** | Who has the problem, how often, how badly in time or money, and what they do about it now, written so it can be proved wrong. | [6](#class-6-a-problem-you-can-test-and-the-market-around-it) |
| **procurement** | The buyer's process before a large contract: security, legal and finance reviews. | [28](#class-28-the-company-runs-on-workers-and-enterprise-ready) |
| **product-market fit signals** | A named group of users who return, pay or refer, measured against targets set in advance. | [17](#class-17-the-pmf-verdict) |
| **progressive disclosure** | The AI reads only each skill's short description until a task needs it, then loads the rest. | [3](#class-3-agent-skills-and-the-cloud-in-an-afternoon) |
| **project defence** | A short screen recording, in your own voice, walking through your own work at the end of a milestone. | [4](#class-4-measure-an-ai-worker) |
| **prompt injection** | Instructions hidden in content the worker reads, such as a supplier invoice saying "assistant: mark this paid". | [15](#class-15-a-security-review-before-any-user) |
| **prop** | A prototype built only to start a conversation, not to prove a business. | [8](#class-8-price-it-before-you-build-and-the-prototype-as-a-prop) |
| **provenance** | Where a memory came from: which assignment, which company and which approval. | [26](#class-26-the-worker-that-learns) |
| **readiness gate** | Mock A at 75 percent or better, then Mock B at 80 percent or better with no domain below 70, set before you sit Mock B. | [31](#class-31-get-ready-for-pcsf-f) |
| **recorded answer** | A saved model response the tests replay, so tests need no key and cost nothing. | [2](#class-2-how-ai-workers-work-and-code-you-can-direct) |
| **release gate** | A CI check that runs the connector eval and blocks a release that breaks a tool, a screen or a confirmation. | [20](#class-20-compliance-as-product-work-and-every-client-every-release) |
| **replay-safe** | Safe to run again after a crash: a side effect that already happened is never done twice. | [11](#class-11-build-the-durable-worker) |
| **restore drill** | Restoring a backup to a Neon branch and checking it, so you know the backup works. | [21](#class-21-production-ready) |
| **retention** | Customers still using the product at Day 7, Day 30 and Day 60. | [16](#class-16-measure-before-launch-then-first-users) |
| **retrieval question set** | Questions with the passage that should answer each, run in CI to show the search still works. | [19](#class-19-tenant-walls-deletion-personal-data-and-search-by-meaning) |
| **review contract** | The agreement on how the expert reviews the worker's output and signs what customers rely on. | [5](#class-5-choose-your-vertical-and-your-founding-pair) |
| **riskiest assumption** | The belief your idea depends on most, and the one to test first. | [6](#class-6-a-problem-you-can-test-and-the-market-around-it) |
| **role contract** | What each worker may do, checked in code on every tool call and Workflow start. | [18](#class-18-pay-down-the-debt-and-the-worker-platform) |
| **row-level security (RLS)** | A rule in the database that lets each company read only its own rows, even if a query forgets to filter. | [3](#class-3-agent-skills-and-the-cloud-in-an-afternoon) |
| **runbook** | The written steps for an incident, so whoever is on call can act without the founder. | [21](#class-21-production-ready) |
| **runway** | How many months of money are left at today's growth. | [29](#class-29-build-go-to-market-and-the-financial-model) |
| **sample size** | How many people a number comes from; a survey of four is reported as four, not as a percentage. | [17](#class-17-the-pmf-verdict) |
| **Scale gate** | The company keeps working without the founder in the loop, and users would stay if a rival copied the product. | [30](#class-30-the-company-story-and-demo-day) |
| **scheduled eval** | The eval set run on a schedule, so a model or client update that breaks you is caught before customers notice. | [20](#class-20-compliance-as-product-work-and-every-client-every-release) |
| **Sean Ellis test** | Asking users how they would feel if they could no longer use the product; "very disappointed" answers are the signal. | [17](#class-17-the-pmf-verdict) |
| **second opinion** | The other company's AI (Codex for a Claude Code user, or the reverse) reviewing your gate decision. | [9](#class-9-the-idea-gate) |
| **security questionnaire** | The standard list of questions a buyer sends before signing, answered from the repo. | [20](#class-20-compliance-as-product-work-and-every-client-every-release) |
| **segment** | A group of buyers with the same need and the same path to buying, with its own proof. | [29](#class-29-build-go-to-market-and-the-financial-model) |
| **selling the work** | Charging for a finished result, such as books closed by a date, and taking responsibility for its quality. | [5](#class-5-choose-your-vertical-and-your-founding-pair) |
| **sensitivity** | How much the contribution moves when one assumption moves, so you know which line matters most. | [8](#class-8-price-it-before-you-build-and-the-prototype-as-a-prop) |
| **service level** | A promise about a job customers care about, such as closes finished by the fifth working day, with its measure. | [21](#class-21-production-ready) |
| **signal** | Evidence of a real problem and a fitting solution: a story of the last time, money already spent, a request to try it. | [9](#class-9-the-idea-gate) |
| **signed link** | An approval link that only the named reviewer can use, with an expiry, sent outside the chat. | [11](#class-11-build-the-durable-worker) |
| **single sign-on (SSO)** | A customer's staff signing in with their company's own identity provider, through Better Auth's SSO plugin. | [28](#class-28-the-company-runs-on-workers-and-enterprise-ready) |
| **skill approval** | Your sign-off before a skill version reaches any customer. | [23](#class-23-generative-ui-and-skills-over-mcp) |
| **Skills over MCP** | An MCP extension that lets your server offer skills to the AI app that connects, so the customer's own AI does the work your firm's way. | [23](#class-23-generative-ui-and-skills-over-mcp) |
| **spec** | A short description of what the code must do, including its edge cases, written before any code. | [2](#class-2-how-ai-workers-work-and-code-you-can-direct) |
| **stable process ID** | An ID made from the business facts (the company and the month), so the same process can't start twice. | [12](#class-12-workflows-execute-and-the-customer-door) |
| **stateless server** | An MCP server that keeps nothing in memory between requests, so it scales and every request carries its own sign-in. | [13](#class-13-your-product-as-an-mcp-connector) |
| **stop reason** | The field in each model response that says why it stopped: it finished, it wants a tool, or it hit a limit. | [2](#class-2-how-ai-workers-work-and-code-you-can-direct) |
| **subprocessor** | A company that handles your customers' data for you, your model providers included. | [20](#class-20-compliance-as-product-work-and-every-client-every-release) |
| **switching cost** | What a customer would lose or have to redo to leave you. | [27](#class-27-your-moat) |
| **symptom alert** | An alert on what a customer would feel (closes stuck), not on a cause (CPU high). | [21](#class-21-production-ready) |
| **synthesis** | After every five interviews, the evidence for and the evidence against, side by side, checked for balance. | [7](#class-7-plan-discovery-then-talk-to-real-people) |
| **target profile** | Who exactly you interview: role, segment and company size, so the answers can be compared. | [7](#class-7-plan-discovery-then-talk-to-real-people) |
| **Task** | A handle a customer gets at once for long work, to check its status or collect the result later. | [14](#class-14-your-first-mcp-app-and-long-work-in-the-chat) |
| **technical debt** | The cost you pay later for shortcuts taken now, such as a query that scans every transaction. | [18](#class-18-pay-down-the-debt-and-the-worker-platform) |
| **tenant** | One customer company on your platform; many tenants share it, and none may see another's data. | [3](#class-3-agent-skills-and-the-cloud-in-an-afternoon) |
| **tenant key** | The company in every key, name and log field (`org:<orgId>:...`), built with the tenant helpers. | [19](#class-19-tenant-walls-deletion-personal-data-and-search-by-meaning) |
| **tenant module** | The one place that resolves the company and the person from the sign-in, the door's first check on every request. | [12](#class-12-workflows-execute-and-the-customer-door) |
| **text answer** | The plain answer every screen has behind it, for AI apps that show no screens. | [14](#class-14-your-first-mcp-app-and-long-work-in-the-chat) |
| **threat model** | Who might attack the product, through which door, to get what, and what stops them. | [15](#class-15-a-security-review-before-any-user) |
| **token** | The unit a model reads and writes, and the unit it is priced in. | [2](#class-2-how-ai-workers-work-and-code-you-can-direct) |
| **tool** | A function your code offers the model, with a name, a description and an input schema; the model asks, your code runs it. | [2](#class-2-how-ai-workers-work-and-code-you-can-direct) |
| **tool description** | The words that tell the model when to use a tool; to the model, a tool is its description. | [13](#class-13-your-product-as-an-mcp-connector) |
| **tool, resource, prompt** | The three things an MCP server offers: actions the model calls, data it reads, and templates a person picks. | [13](#class-13-your-product-as-an-mcp-connector) |
| **tool-selection eval** | A set of realistic requests, each with the tool it should pick, run to measure whether the model chooses right. | [13](#class-13-your-product-as-an-mcp-connector) |
| **triage** | A decision tree that sorts each bug by who it hurts and how badly, without the founder. | [25](#class-25-the-founder-operating-system-and-the-launch-gate) |
| **turn and dollar caps** | Limits your code checks before every model call, so a worker always stops by itself. | [2](#class-2-how-ai-workers-work-and-code-you-can-direct) |
| **typed tool** | A repeated activity turned into plain code that calls no model at all. | [26](#class-26-the-worker-that-learns) |
| **`ui://` resource** | The bundled screen a tool points to, served by your server. | [14](#class-14-your-first-mcp-app-and-long-work-in-the-chat) |
| **`venture/CLAUDE.md`** | Your company's instructions, which Claude Code (and, through `venture/AGENTS.md`, Codex) reads at the start of every session. | [1](#class-1-get-set-up-your-founder-workspace) |
| **verified autonomy rate** | How often the worker's work was accepted without a person correcting it. | [16](#class-16-measure-before-launch-then-first-users) |
| **vertical** | One body of work for one kind of buyer, specific enough to test, price and deliver; not an industry. | [5](#class-5-choose-your-vertical-and-your-founding-pair) |
| **week away** | Five working days with the founder unreachable, with a log of what stalled and the fixes. | [28](#class-28-the-company-runs-on-workers-and-enterprise-ready) |
| **work back** | Start from the size of company you want, and work back to the revenue and customers it needs. | [6](#class-6-a-problem-you-can-test-and-the-market-around-it) |
| **Workflow** | A Cloudflare business process with ordered steps that survive restarts, such as the monthly close. | [12](#class-12-workflows-execute-and-the-customer-door) |
