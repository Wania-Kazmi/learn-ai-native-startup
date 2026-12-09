# Step 45: Your Moat

If a well-funded rival copied your product today, would your users stay? That is the Scale stage's hardest question, and this step answers it with evidence. You build an edge-case suite from real scenarios your expert has seen, each one a case a generic competitor would get wrong, and it grows every time a new one appears: it is a map of your moat. You put the expert's knowledge into the product as Agent Skills and approved procedures, feed users' accept and reject signals into the learning loop, audit what your customers have built on you, add one deep integration they can build on, check whether your growth compounds, test what survives if your biggest platform shuts you out, and write a one-page moat narrative.

> 🚀 **For your venture:** a generic AI bookkeeper can categorize a coffee. Ledger Desk knows that a supplier's credit note in one format reverses last month's invoice, that a market stall's cash takings need a different close, and that one bank's feed duplicates refunds. Two hundred such cases, each from a real close, are what a copycat doesn't have.

**Time:** about 15 hours.

## Learn first

- [*The Founder's Playbook*](https://claude.com/resources/guides/the-founders-playbook-building-an-ai-native-startup), the Scale stage: turning domain expertise and institutional knowledge into AI context, compounding the data users generate, and creating workflow lock-in.
- [36.6 From reasoning to code](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/from-reasoning-to-code/). Expertise that becomes code is expertise a rival must rebuild.
- [16.3 Writing a skill with the expert](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/writing-a-skill-with-the-expert/). Growing the skills of steps 4 and 39.

**Official docs:**

- [QuickBooks Online: get started](https://developer.intuit.com/app/developer/qbo/docs/get-started) and [sandbox companies](https://developer.intuit.com/app/developer/qbo/docs/develop/sandboxes). The API and test companies for your first external adapter.
- [Xero: getting started](https://developer.xero.com/documentation/getting-started-guide/). A second accounting system to adapt to, with its own demo company.

## Why this step matters

Building is cheap now for everyone, including your competitors. What isn't cheap is what you learned doing the work: the edge cases, the expert's judgment, the corrections thousands of jobs produced, and the places your customers have woven you into their own work. A moat you can test is one you can defend to customers and investors, and one you know how to deepen every week.

## The trap to avoid

Mistaking features for a moat. Anything you can describe in a feature list, a funded rival can build in weeks with the same AI tools you use. A moat is what they can't copy quickly: your expert's judgment on the hard cases, the corrections thousands of real jobs produced, and the work your customers have built on top of you. If your moat page names features rather than evidence, the answer to the copycat question is "no".

## What you will learn

- Build an edge-case suite as a map of your moat
- Put the expert's knowledge into the product as skills and approved procedures
- Feed users' accept and reject signals into learning
- Audit your customers' integrations and switching cost
- Serve your governed door (DSoR) from a customer's own system, such as QuickBooks, with an adapter that passes the contract tests
- Build one integration customers build on
- Name the growth loops and network effects your product has, with a measure for each, and the ones it doesn't have yet
- Run the platform cut-off test: what survives if your biggest distribution platform shuts you out
- Write a moat narrative that answers the copycat question

## What you will build

- `venture/product/test/edge-cases/`: an edge-case suite from real scenarios your expert has seen (anonymized, with synthetic data), each with why a generic competitor would get it wrong, run like the golden set, growing with every new case. At least twenty to start, with a process in `docs/edge-cases.md` for adding each new one.
- The expert's knowledge in the product: each edge case the worker got wrong becomes an approved document in your KSoR (`venture/ksor/`), and the skills of steps 4 and 39 grow with it, each naming the KSoR document and version it encodes, so a changed rule shows which skills are now stale.
- Accept and reject signals: every correction a reviewer makes recorded with its reason, feeding the experience records of step 43.
- `venture/docs/integration-audit.md`: what each customer has built on you (reports they rely on, processes that start from your events, people trained on your screens), what they depend on, and their switching cost, from your usage data and conversations.
- **Your first external adapter**: the governed door (DSoR) from step 18 served by the system your customers already use (for Ledger Desk, QuickBooks Online first, then Xero), built against the vendor's sandbox. Each company connects its own account with OAuth (tokens encrypted and refreshed, never in tool input); the adapter declares what the vendor can't do, respects its rate limits, never posts twice, and re-reads before acting, because the accountant may change records there directly. A timeout is `OUTCOME_UNKNOWN`, as [DSoR section 25](https://github.com/panaversity/dsor/blob/main/specs/dsor/03-execution.md#25-in-flight-exclusivity-unknown-outcomes-and-reconciliation) requires: it is never retried blindly, a reconciliation looks the entry up by its idempotency key (QuickBooks accepts one per request), and whatever it can't settle goes to a person, never the agent. The adapter declares, as a [DSoR connector](https://github.com/panaversity/dsor/blob/main/specs/dsor/05-bindings.md#35-connector-contract), whether the vendor supports a downstream idempotency key and an outcome lookup. It passes the same contract tests as `native-neon`, and a company's adapter is switched in its settings with no tool changed. Customers keep their books where they are; your worker does the work in them.
  - **Isolation without row-level security.** Row-level security protects only your Neon adapter. Here isolation rests on the OAuth tokens: each company's token is stored under its own key (`org:<orgId>:...`), looked up only from the verified company, and the external account it points to is checked on every call, so a mix-up can't post into another company's books. The cross-tenant suite runs against this adapter too.
  - **What you mirror, and what you read live.** Write down the rule in `docs/architecture.md`: the vendor's records are the truth and are read live before any write; you keep in Neon only what your product needs to work and prove itself (your audit log of every action, the embeddings that step 32's search by meaning uses, with a source ID and a "last synced" time, and the golden-set fixtures). Refresh the mirror from the vendor's change notifications (webhooks or a change feed) plus a nightly check, and mark anything older than your limit as stale rather than answer from it.
  - **Going live takes more than a sandbox.** Intuit and Xero review an app before it gets production access or a marketplace listing, and the review can take weeks, so start it as soon as the adapter passes in the sandbox. Run the contract tests against the vendor's sandbox nightly or by hand, not on every push, because they need the network and count against its rate limits; the fake adapter keeps CI fast.
- One deep integration on your step 29 public API: a webhook, export or endpoint that customers build on (for Ledger Desk, a webhook that tells a customer's accountant when a month is ready to sign), with documentation and tests.
- `venture/docs/growth-and-platform-risk.md`, in two parts:
  - **Growth loops and network effects.** For each loop you claim (for Ledger Desk: an accountant who receives the month-end webhook brings other clients; each correction makes the next close better for that customer; usage lifts your directory listing), write its steps, the measure that shows it turning (for example the share of new customers referred by existing ones), and its value today from your data. Say plainly which effects you don't have. A learning advantage counts only for what your customers allowed you to learn ([what the worker may learn](../docs/piggyback-protocol-pivot.md#what-the-worker-may-learn-and-what-it-may-not)), never by pooling one company's records with another's. Most young companies have no network effect yet: "none yet, and this is what would create one" is an honest answer.
  - **The platform cut-off test.** Suppose your biggest distribution platform (a marketplace, an AI app directory or an incumbent's API) shut you out tomorrow. From your own data, answer four questions: can the product still run (which hosts, adapters and accounts are yours); can you legally reach your customers (whose contact list and billing relationship it is, and what the platform's terms allow); what share of revenue would survive after 30 and 90 days; and what you would do in the first week. Then rehearse one part: switch the platform off for one made-up company in staging and run its work end to end through your direct channel. What you learn feeds your pivot triggers below.
- `venture/docs/moat.md`: one page answering, with evidence, "if a well-funded rival copied the product today, would your users stay?", ending with your **pivot triggers** from the [Piggyback Protocol Pivot](../docs/piggyback-protocol-pivot.md#when-to-pivot-and-whether-to): the evidence (validation across vendors, domain coverage, scale, incumbent pressure) that would move you from depending on a vendor's platform to your own channel and records, each as a measure with a threshold you set (for example direct-channel CAC against marketplace CAC, the share of revenue that depends on one incumbent, the cost of each adapter), where each stands today, and whether you pivot at all: staying the expert-in-the-middle is a valid answer.

## Key concepts

- **Moat**: What makes your customers stay, and rivals struggle, even if your product is copied.
- **Edge case**: A real situation that generic software gets wrong and your expert gets right.
- **Workflow lock-in**: Customers' own work built around yours, so switching costs them.
- **Switching cost**: What a customer would lose, redo or retrain to leave you.
- **Growth loop**: A cycle in which using the product brings new customers or makes the product better, shown by a measure, not assumed.
- **Network effect**: The product becomes more valuable to each customer as more customers use it.
- **Platform cut-off test**: A rehearsal of losing your biggest platform, to see what of your product, customers and revenue survives.

## Outline

1. What a copycat can't copy
2. The edge-case suite
3. The expert's knowledge, in the product
4. Signals from every review
5. What customers build on you
6. Your first external adapter
7. One integration to build on
8. Growth loops and the platform cut-off test
9. The moat narrative

## Prerequisites

- [Step 44](../step-44-releases-and-typed-tools/)

## Build it with Claude Code or Codex

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** The edge cases come from your expert's experience, not from Claude's imagination.

> 🦄 **One human and AI: the three roles Claude Code or Codex plays in this step.** As your **co-founder**, it argues that your moat is weaker than you think. As your **developer**, it builds the edge-case suite and the integrations. As your **domain expert**, it writes the hard edge cases a professional in the field meets, for your expert to confirm. Its domain knowledge is a draft, not evidence: a qualified professional checks anything a customer relies on.

**1. Start a new session for this step.** Open your local `learn-ai-native-startup` folder in Claude Code (the **Code** tab of Claude Desktop) or in Codex (the Codex app), start a new session for step 45, and write your "Done when" sentence at the top of `step-45-your-moat/NOTES.md`.

```text
You are my co-founder for this step. Read AGENTS.md, step-45-your-moat/README.md, venture/CLAUDE.md, venture/product/CLAUDE.md and my NOTES.md from the previous step. Tell me in a few lines what this step asks of me and of you, what you need from me first, and which commands you will need my permission to run. Don't change any files yet.
```

**2. The edge-case suite.** In sessions with your expert, collect real situations a generic competitor would get wrong. Write rough notes outside the repo.

```text
Here are anonymized notes on edge cases from our expert: [paste]. For each, write a test case in venture/product/test/edge-cases/ with synthetic data shaped like the real situation, the right answer as the expert gives it, and one line on why a generic competitor would get it wrong. Don't invent cases or answers. Then run the suite on our worker and on a plain model with no skills or memory, and show me where each fails.
```

**3. Knowledge in the product, and signals.**

```text
For every edge case the worker failed, propose the smallest addition to our skills or approved procedures that would fix it, with its source from the expert. I and the expert approve each. Then make sure every reviewer correction is recorded with its reason in the experience records, and that the edge-case suite runs in CI.
```

**4. Integrations.**

```text
From usage data and my notes on customer conversations (anonymized), draft venture/docs/integration-audit.md: what each customer segment has built on us, what they depend on, and their switching cost. Then help me spec one integration customers would build on, and build it with tests first: documented, versioned, signed where it sends events, and scoped to the customer's company.
```

Then build your first external adapter:

```text
Read the vendor's developer docs for [QuickBooks Online, or the system most of my customers use] and my port in src/dsor/ and test/contract/. In the vendor's sandbox, build an adapter for the port: OAuth per company (tokens encrypted, refreshed, never logged), its rate limits, a timeout treated as OUTCOME_UNKNOWN and reconciled by looking the entry up by its idempotency key (never retried blindly, and settled by a person if the lookup can't), a declared list of what it can't do, and a re-read before every write. Store each company's tokens under its own key, look them up only from the verified company, check the connected account on every call, and run the cross-tenant suite against this adapter. Write the mirror rule in docs/architecture.md: what we keep in Neon (audit log, search embeddings with source ID and last-synced time, golden-set fixtures), how webhooks and a nightly check refresh it, and when data counts as stale. Run the contract tests against it, and list every test it fails and why. Don't touch any tool. Then switch one made-up company to it in its settings and run a close end to end.
```

**5. Growth loops and the cut-off test.** First write in `NOTES.md`, on your own, the loop you believe drives your growth and the platform you would least like to lose.

```text
Read my NOTES.md guess, venture/docs/integration-audit.md, my funnel and channel records from step 41 and my usage data. Help me write venture/docs/growth-and-platform-risk.md. Part 1: for each growth loop I claim, its steps, the measure that shows it turning and its value today, and say plainly where the data shows no loop or no network effect. Part 2: the platform cut-off test for the platform I named: what still runs, whether we can legally reach our customers, what share of revenue survives after 30 and 90 days, and our first week's plan. Then help me rehearse it in staging: switch that platform off for one made-up company and run its work through our direct channel. Tell me what broke.
```

**6. The narrative.**

```text
Read the edge-case results, integration-audit.md, growth-and-platform-risk.md, learning-report.md and my unit economics. Help me write venture/docs/moat.md: one page that answers "if a well-funded rival copied the product today, would our users stay?" with evidence for and against. Then argue as the rival: how would you beat us, and what would it cost you? Add my answer.
```

**7. Talk it through with your co-founder.** Let a rival copy you. Claude Code or Codex is your co-founder: it asks, challenges and proposes, and you decide.

```text
Be the well-funded rival who has just copied our product. Tell me your plan to win our customers within six months. Then step out of the role and tell me which part of our moat that plan can't touch, and which part it beats. Ask one question at a time, say plainly when you disagree, and don't change any files unless I ask you to. Record any decision we make in venture/docs/decision-log.md.
```

**8. Improve, check and commit.** Paste the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step) and let Claude improve the work in rounds. Then, in GitHub Desktop, read the whole diff (no secrets, no personal details, no customer data), commit it as `step-45: <what you did>`, tag it `step-45-done` in **History**, and click **Push origin**.

## Testing targets

- The external adapter passes the same contract tests as `native-neon` in the vendor's sandbox, with any gaps declared, in a nightly or manual job
- The cross-tenant suite passes against the external adapter: one company's token never reaches another company's books
- Search and audit still work for a company on the external adapter, from the mirror, with stale entries marked

- At least twenty edge cases in CI, with the worker's and a plain model's results compared
- The integration's tests pass
- The cut-off rehearsal: with the platform switched off, a made-up company's work runs end to end through the direct channel, or what broke is recorded

## Practice questions

> 📝 **Practice in the PCSF-F style.** Twelve questions written like the exam's: most are short scenarios about another startup at a moment of decision, and some show an exhibit, ask for a calculation or ask for the right order. Each says how many answers to choose. Answer on your own, without AI, in under two minutes each, then check all twelve against the answers at the end. They were written for this academy, not taken from the exam, and they aren't graded. Record your score and the domains of your misses in `NOTES.md` ([step 52](../step-52-know-the-exam/) brings the scores together), and for every miss re-read the section the answer names. The [PCSF-F exam guide](../docs/pcsf-f-exam-guide.md) explains the domains.

**1.** A rival with more money copies a startup's product feature for feature. What is most likely to keep customers? *Choose one.*

- **A.** The expert's judgment on hard cases, corrections from real work, and work built on it
- **B.** A larger marketing budget than the rival's, spent on brand awareness in the market
- **C.** A lower price than the rival's, cut again every time the rival cuts theirs
- **D.** A longer feature list than the rival's, built faster with AI coding tools

**2.** What is an edge case in the moat sense? *Choose one.*

- **A.** A hypothetical case the founder invented just to trip up the competitors
- **B.** The most common case that customers ask the worker about
- **C.** Any bug the startup's own product has had in production so far
- **D.** A real situation generic software gets wrong and the expert gets right

**3.** Which TWO are switching costs a product earns by serving customers well? *Choose two.*

- **A.** A private file format that customers can't export elsewhere
- **B.** Customers' own workflows built around the startup's product
- **C.** Years of corrections that tuned the worker to the customer's ways
- **D.** A contract clause that charges customers a fee for leaving

**4.** Under the PPP strategy, when should a startup pivot to independence? *Choose one.*

- **A.** As soon as a rival pivots away from the same incumbent and its marketplace
- **B.** When the incumbent first raises its marketplace fees
- **C.** When its pivot triggers are met, measured against the founder's own thresholds
- **D.** As soon as it has its first ten paying customers, whatever the numbers say

**5.** A startup builds its first external adapter for an accounting system. What must it pass? *Choose one.*

- **A.** The vendor's certification review, which tests the integration
- **B.** A separate set of tests written for that vendor only
- **C.** Only the vendor's sandbox tests; its API is already tested
- **D.** The same contract test suite every adapter passes

**6.** A startup piggybacks on a marketplace. What does the academy say about customers' records? *Choose one.*

- **A.** They never become shared knowledge; only approved, de-identified drafts do
- **B.** They can be pooled to train a better worker, once each customer's name is removed
- **C.** They belong to the marketplace, which decides how they may be used
- **D.** They can be used freely once the startup pivots off the marketplace for good

**7.** Exhibit: a moat narrative draft.

"Our moat: AI-powered matching, a beautiful dashboard, and fast support."

What is wrong with it? *Choose one.*

- **A.** It should open with the startup's mission statement and values
- **B.** It names features, not evidence a rival can't copy
- **C.** It should cite customer satisfaction scores instead
- **D.** It doesn't mention the price

**8.** How does the edge-case suite grow? *Choose one.*

- **A.** Once a year, when the founder reviews the market and competitors
- **B.** When the coding agent invents new cases to test the worker against
- **C.** Each time a real case appears that a generic competitor gets wrong
- **D.** When customers complain about the competitors they left

**9.** A founder adds a deep integration customers can build on. Why? *Choose one.*

- **A.** It gives the startup access to the data in customers' other systems
- **B.** Customers' own work built on it raises the cost of switching
- **C.** It lets the founder charge for every API call
- **D.** It makes the product run faster for customers who use it

**10.** Put these in order: (1) write the moat narrative; (2) build the edge-case suite from the expert's real cases; (3) put the expert's knowledge in the product as skills and approved procedures; (4) set pivot triggers. *Choose one.*

- **A.** 2, 3, 4, 1
- **B.** 1, 2, 3, 4
- **C.** 4, 1, 2, 3
- **D.** 3, 1, 2, 4

**11.** In the platform cut-off test, the founder rehearses one part in staging. What does that rehearsal do? *Choose one.*

- **A.** Asks the marketplace's partner team how much notice it would give before a removal
- **B.** Estimates the revenue lost from the platform's share and adds it to the model's risks
- **C.** Switches the platform off for one made-up company and runs its work through the direct channel
- **D.** Moves every customer to the direct channel now, so the platform can never cut them off

**12.** Every time a reviewer accepts or rejects a worker's draft, the product records it. How does the academy use these signals? *Choose one.*

- **A.** As a score shown to customers, so they can see how often the worker was right
- **B.** As a reason to retrain the base model on each customer's data every weekend
- **C.** As a ranking of reviewers, so the strictest ones can be moved to other work
- **D.** As evidence for experience records, so learning and the edge-case suite grow

### Answers

<details>
<summary>Open the answers only after you have answered all twelve</summary>

**1. A.** A moat is what can't be copied quickly. (B) a richer rival outspends the startup; (C) a richer rival wins a price war; (D) features are easy to copy. *Domain 3, Market Entry and Defensibility (3.2 The Moat).* Re-read: [Key concepts](#key-concepts)

**2. D.** The edge-case suite maps the moat. (A) the cases must be real; (B) common cases are what generic software handles; (C) bugs aren't a moat. *Domain 3, Market Entry and Defensibility (3.2 The Moat).* Re-read: [Key concepts](#key-concepts)

**3. B, C.** Leaving means rebuilding them. Leaving loses that tuning. (A) locking in data is a trap the academy rejects; (D) a penalty breeds resentment, not loyalty. *Domain 3, Market Entry and Defensibility (3.2 The Moat).* Re-read: [Key concepts](#key-concepts)

**4. C.** The pivot is optional and evidence-based. (A) a rival's move isn't the founder's trigger; (B) a fee rise is one pressure, measured against the founder's own threshold; (D) a count alone isn't the trigger the founder set. *Domain 3, Market Entry and Defensibility (3.1 Market Entry with the PPP Strategy).* Re-read: [Key concepts](#key-concepts)

**5. D.** One contract, many adapters. (A) the vendor checks its own rules; the adapter must pass the startup's contract suite; (B) separate tests let adapters drift; (C) the adapter is the startup's code. *Domain 4, Building Universal AI Applications (4.6 The Three Governed Records).* Re-read: [Key concepts](#key-concepts)

**6. A.** Customers' records stay theirs. (B) pooling records breaks tenant isolation; (C) they belong to the customer; (D) a pivot doesn't change ownership. *Domain 3, Market Entry and Defensibility (3.1 Market Entry with the PPP Strategy).* Re-read: [Key concepts](#key-concepts)

**7. B.** A moat page should cite edge cases, corrections and lock-in. (A) a mission isn't a moat; it needs evidence a rival can't copy quickly; (C) satisfaction is welcome but copyable; edge cases, corrections and lock-in are the evidence; (D) price isn't a moat. *Domain 3, Market Entry and Defensibility (3.2 The Moat).* Re-read: [Key concepts](#key-concepts)

**8. C.** It is a living map of the moat. (A) it grows from real cases as they appear; (B) the cases must be real; (D) complaints aren't the suite. *Domain 3, Market Entry and Defensibility (3.2 The Moat).* Re-read: [Key concepts](#key-concepts)

**9. B.** Integration creates workflow lock-in. (A) the integration serves the customer's own work; access isn't the aim; (C) charging isn't the reason; (D) speed isn't the reason. *Domain 3, Market Entry and Defensibility (3.2 The Moat).* Re-read: [Key concepts](#key-concepts)

**10. A.** Evidence, then product, then triggers, then the story. (B) a narrative before the evidence is a claim; (C) triggers before any evidence have nothing to measure; (D) the story before the suite has no map. *Domain 3, Market Entry and Defensibility (3.2 The Moat).* Re-read: [Key concepts](#key-concepts)

**11. C.** The rehearsal proves the product still runs and reaches customers without the platform. (A) the platform's promise isn't evidence of what survives; (B) an estimate is one of the test's four answers, not the rehearsal; (D) the test prepares for a cut-off; it doesn't abandon a channel that works. *Domain 3, Market Entry and Defensibility (3.1 Market Entry with the PPP Strategy).* Re-read: [What you will build](#what-you-will-build)

**12. D.** Accept and reject signals feed the learning loop and the moat's edge cases. (A) a public score isn't their purpose, and it would mix companies' data; (B) the startup doesn't train base models, and customer data stays inside its wall; (C) they measure the worker, not the reviewers. *Domain 4, Building Universal AI Applications (4.13 Improving the Worker Safely).* Re-read: [What you will build](#what-you-will-build)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the academy repo.

- [ ] Your fork is synced with the academy repo
- [ ] This step's work is committed in `venture/`, with your notes in `step-45-your-moat/NOTES.md`
- [ ] No secrets, no real person's personal details and no customer data are committed
- [ ] An edge-case suite of at least twenty real scenarios, synthetic data only, run in CI, with a process for adding new ones
- [ ] The expert's knowledge added as skills or procedures for each failed case, approved by the expert
- [ ] `integration-audit.md` and one integration customers build on, documented and tested
- [ ] `moat.md` answers the playbook's question with evidence: if a well-funded rival copied the product today, would your users stay? It ends with your pivot triggers as measures with your own thresholds, where each stands, and your decision whether to pivot at all
- [ ] Tenant isolation: the integration sends each company only its own events, signed, with a test
- [ ] `growth-and-platform-risk.md` names each growth loop with its measure and today's value (or says there is none yet), and answers the platform cut-off test from your data, with the rehearsal's result
- [ ] An external DSoR adapter (for Ledger Desk, QuickBooks Online) passing the contract tests in the vendor's sandbox, switched per company with no tool changed
- [ ] Tenant isolation: each company's vendor tokens stored under its own key and the cross-tenant suite passing against the external adapter
- [ ] The mirror rule written in `docs/architecture.md`, and the vendor's production review and, where it runs one, its marketplace listing started (or a date set to start them)
- [ ] `NOTES.md` starts with your "Done when" sentence, and records what you did, your Gilsdorf grades with their evidence, and what you would do differently
- [ ] **Practice questions:** your score out of ten and the domains of any misses are in `NOTES.md`, from answering the ten questions on your own before opening the answers
- [ ] **Decision log:** this step's main decision is in `venture/docs/decision-log.md`, with the options you weighed and who decided it; the step's main decision is yours, made before your AI argued the other side
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-45-done` and pushed

## References

- [*The Founder's Playbook*](https://claude.com/resources/guides/the-founders-playbook-building-an-ai-native-startup)
- [36.6 From reasoning to code](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/from-reasoning-to-code/)

---

← [Step 44: Releases and Typed Tools](../step-44-releases-and-typed-tools/) · [Roadmap](../README.md#roadmap) · [Step 46: The Company Runs on Workers](../step-46-the-company-runs-on-workers/) →
