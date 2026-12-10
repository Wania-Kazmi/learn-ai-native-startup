# Step 26: First Users

Now real customers use your product. You deploy to production on your own accounts and run a pilot with at least two customer companies, so the walls between tenants are tested for real. Each pilot has a named sponsor inside the customer (the person who wants it to succeed and can say yes to paying) and a written contract of success: what result, by when, measured how, and at what price after the pilot. You onboard them, set up a feedback loop with structured intake, read each week's feedback before Claude does, and log at least three iteration cycles.

> 🚀 **For your venture:** two shops let Ledger Desk keep and close their books for a month, each with the owner as sponsor and a one-page contract of success: "October closed and signed by the fifth working day, with fewer than ten questions to the owner, then a monthly fee per shop."

**Time:** about 15 hours of work, over three to eight weeks of pilot.

## Learn first

- [33.7 Deploy and read the bill](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/deploy-and-read-the-bill/). Deploying to production, and reading what it costs.
- [*The Founder's Playbook*](https://claude.com/resources/guides/the-founders-playbook-building-an-ai-native-startup), the MVP stage: managing discovery and user feedback logistics.
- [Starting an AI-native services firm](https://agentfactory.panaversity.org/from-skills-to-income/starting-an-ai-native-services-firm/). How a services firm runs its first engagements.
- [docs/privacy-and-evidence.md](../docs/privacy-and-evidence.md). Pilot data stays in production, never in Git.
- [Founding across borders](../docs/founding-across-borders.md). The company, contract and data questions to settle before you sign a pilot with a customer in another country.

## Why this step matters

A pilot is where your product meets the mess of a real customer's work, and where your first revenue and your first reference come from. A sponsor makes the pilot matter inside the customer; a contract of success turns "let's try it" into a decision at the end. Structured feedback and logged cycles make step 27's verdict something you can defend.

## The sponsor and the contract of success

- **The sponsor** is the person at the customer who wants the result, will make time for it, and can say yes to paying. A pilot without one drifts.
- **The contract of success** is one page, agreed before the pilot starts: the result (in the customer's terms), the date, how it will be measured, who signs it off, and the price after the pilot if it succeeds. If the customer won't agree to one, that is evidence too.

## What you will learn

- Deploy to production with staging in front, and secrets set
- Find a sponsor and agree a contract of success
- Onboard a customer company and its people
- Run a feedback loop: structured intake, a weekly synthesis, logged cycles
- Keep pilot data in production and out of Git

## What you will build

- A production deploy: your Worker as `<venture>-prod` with the `production` Neon branch, `<venture>-staging` in front of it, secrets set with `cf workers secrets update`, and a deploy checklist in `venture/product/docs/deploy.md`.
- A pilot with **at least two customer companies** (proxy evidence is allowed only as the academy's rules say: a written pilot agreement counts, a verbal "sure" doesn't), each with a named sponsor (by role) and a signed contract of success. Redacted copies in `venture/evidence/pilots/`.
- Onboarding: the steps a new company goes through (invitation, sign-in, data permission, bringing in their existing records, first job, connecting the MCP connector in Claude or ChatGPT if they use one), in `venture/docs/onboarding.md`. If you chose native first in step 7, bringing in their records is an import of what their current system exports (for Ledger Desk, the bank statements and the chart of accounts from the shop's accounting software), validated and written through the governed door with its evidence, never a hand edit in the database; if you chose piggyback first, it is connecting their own account to your adapter.
- A feedback loop: an intake form or address that records bugs and requests as structured items (no personal details in Git), a weekly synthesis in `venture/evidence/pilots/week-NN.md` that you write first and Claude checks second, and an iteration log of at least three cycles (what you heard, what you changed, what happened).

## Key concepts

- **Pilot**: A limited, real use of the product by a customer, with an agreed end and decision.
- **Sponsor**: The person at the customer who wants the result and can say yes to paying.
- **Contract of success**: The result, date, measure, sign-off and price, agreed before the pilot.
- **Iteration cycle**: Hear, change, measure, in one loop, logged.
- **Staging**: A copy of production where every change goes first.

## Outline

1. Production, with staging in front
2. A sponsor for each pilot
3. The contract of success
4. Onboarding
5. Feedback, read by you first
6. Three cycles

## Prerequisites

- [Step 25](../step-25-measure-before-launch/), with `metrics.md` committed
- At least two customer companies from your interviews willing to pilot

## Build it with Claude Code or Codex

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** Real customers' data from here on: every prompt that touches it reminds Claude of the privacy rule.

> 🦄 **One human and AI: the three roles Claude Code or Codex plays in this step.** As your **co-founder**, it asks what each pilot must prove. As your **developer**, it deploys to production with your approval and fixes what users find. As your **domain expert**, it answers users' domain questions in your onboarding material, with your expert checking it. Its domain knowledge is a draft, not evidence: a qualified professional checks anything a customer relies on.

**1. Start a new session for this step.** Open your local `learn-ai-native-startup` folder in Claude Code (the **Code** tab of Claude Desktop) or in Codex (the Codex app), start a new session for step 26, and write your "Done when" sentence at the top of `step-26-first-users/NOTES.md`.

```text
You are my co-founder for this step. Read AGENTS.md, step-26-first-users/README.md, venture/CLAUDE.md, venture/product/CLAUDE.md and my NOTES.md from the previous step. Tell me in a few lines what this step asks of me and of you, what you need from me first, and which commands you will need my permission to run. Don't change any files yet.
```

**2. Deploy to production.**

```text
Read book lesson 33.7. Prepare a production deploy of venture/product/: a staging Worker [venture]-staging on the dev branch and a production Worker [venture]-prod on the production Neon branch, secrets set with cf workers secrets update (list the commands; I run them), migrations run on production, and a deploy checklist in venture/product/docs/deploy.md that runs all tests and the cross-tenant suite first. Ask me before each deploy.
```

**3. Agree the contracts of success.** With each sponsor, agree the one-page contract of success. Then:

```text
Draft a one-page contract of success template in venture/docs/contract-of-success.md: the result in the customer's words, the date, how it is measured (using my metrics.md), who signs it off, and the price after the pilot. I will fill it in with each sponsor. Leave fields for roles, not names.
```

Save a redacted copy of each signed contract in `venture/evidence/pilots/`.

**4. Onboard and listen.**

```text
Write venture/docs/onboarding.md: every step a new pilot company goes through, from invitation to its first finished job, including connecting our MCP connector if they use Claude or ChatGPT. Then set up structured intake for feedback: each item recorded with company ID, kind (bug, request, praise, confusion), the job's correlation ID and a short description, with no names or contact details, in a production table, not in Git.
```

**5. Each week.** Write your own synthesis of the week's feedback and usage in `venture/evidence/pilots/week-NN.md` first. Then:

```text
Here is my synthesis for this week: [paste]. Read this week's feedback items and weekly report (anonymized output only). Tell me what I missed, what I overweighted, and which single change would most help the contract of success. Add the cycle to venture/evidence/pilots/iteration-log.md: what we heard, what I changed, and what happened, once I tell you.
```

**6. Talk it through with your co-founder.** Hold a weekly pilot review. Claude Code or Codex is your co-founder: it asks, challenges and proposes, and you decide.

```text
Run our weekly pilot review as my co-founder, from the anonymized feedback and the metrics: what did we learn, what are we avoiding, and what one change will we make next week? Push back if the change isn't supported by the feedback. Ask one question at a time, say plainly when you disagree, and don't change any files unless I ask you to. Record any decision we make in venture/docs/decision-log.md.
```

**7. Improve, check and commit.** Paste the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step) and let Claude improve the work in rounds. Then, in GitHub Desktop, read the whole diff (no secrets, no personal details, no customer data), commit it as `step-26: <what you did>`, tag it `step-26-done` in **History**, and click **Push origin**.

## Testing targets

- The cross-tenant suite passes against production with two real companies' accounts (using test users, never reading their data)
- At least three iteration cycles logged

## Practice questions

> 📝 **Practice in the PCSF-F style.** Eleven questions written like the exam's: most are short scenarios about another startup at a moment of decision, and some show an exhibit, ask for a calculation or ask for the right order. Each says how many answers to choose. Answer on your own, without AI, in under two minutes each, then check all eleven against the answers at the end. They were written for this academy, not taken from the exam, and they aren't graded. Record your score and the domains of your misses in `NOTES.md` ([step 52](../step-52-know-the-exam/) brings the scores together), and for every miss re-read the section the answer names. The [PCSF-F exam guide](../docs/pcsf-f-exam-guide.md) explains the domains.

**1.** A founder starts a pilot with a logistics company. Who should be the named sponsor? *Choose one.*

- **A.** The founder's contact at the company, whoever that happens to be at the time
- **B.** The company's IT contractor, who must approve any new software
- **C.** The operations manager who wants the result and can approve paying for it
- **D.** The junior clerk who will use it most; they know the daily work best

**2.** Which TWO belong in a pilot's contract of success? *Choose two.*

- **A.** A list of every feature the pilot will include, with a date for each
- **B.** The result, the date and how it will be measured
- **C.** The number of support hours the founder will give each week
- **D.** Who signs off, and the price after the pilot if it succeeds

**3.** A pilot customer sends ten feedback messages in a week. How should the founder use them? *Choose one.*

- **A.** Read them before the agent does, log them through intake, and choose changes in a cycle
- **B.** Reply to each with a thank-you, and file them to review at the monthly planning
- **C.** Have the agent read and act on each one at once, so the customer sees fast changes every day
- **D.** Wait until the pilot ends, then read them all together and plan the next version

**4.** What is one iteration cycle in a pilot? *Choose one.*

- **A.** One meeting with the sponsor to review how the pilot is going so far
- **B.** One release of the product to production, with any changes it contains
- **C.** One week of the pilot, with whatever the founder shipped during that week
- **D.** Hear feedback, change the product, measure the effect, and log all three

**5.** Why does the academy want the first pilot to have at least two customer companies? *Choose one.*

- **A.** So the walls between tenants are tested with real use
- **B.** So the founder can charge the second company a lower price as a test
- **C.** So each company can compare its results with the other's
- **D.** So the founder earns twice as much revenue in the pilot

**6.** Where should every change go before it reaches a pilot customer? *Choose one.*

- **A.** Straight to production, so the customer gets fixes faster
- **B.** A staging copy of production, where it is checked first
- **C.** A separate production for each customer, updated in turn
- **D.** A preview deployment per change, shared with the customer to approve

**7.** Exhibit: a pilot's iteration log.

| Cycle | Heard | Changed | Measured |
| --- | --- | --- | --- |
| 1 | Matching misses split payments | Added split-payment matching | Misses down from 9 to 2 a week |
| 2 | Review screen is slow | — | — |

What is missing from cycle 2? *Choose one.*

- **A.** The customer's satisfaction score for cycle 2
- **B.** Nothing: a heard problem is enough for one cycle
- **C.** The change made and its measured effect
- **D.** The name of the person who complained

**8.** A pilot customer asks for a large feature outside the slice. The scope document's evidence rule isn't met. What should the founder do? *Choose one.*

- **A.** Build it at once; a pilot customer's request outweighs the scope rule
- **B.** Build a smaller version of it now, so the customer sees progress without a full build
- **C.** Promise it for next month, whether or not other customers have asked for it too
- **D.** Log the request as evidence, explain the scope, and add it only when the rule is met

**9.** A pilot customer agrees to a case study. The founder wants to put their real numbers in the repository. What is the rule? *Choose one.*

- **A.** No customer data in the repository; the case study waits for written approval
- **B.** Real numbers are fine because the customer already agreed to the pilot
- **C.** Real numbers are fine if they are kept in a private branch of the repository
- **D.** Real numbers are fine in the repository if the customer's name is removed

**10.** Put these in order to start a pilot: (1) onboard the customer; (2) agree the contract of success with the sponsor; (3) deploy to production on your own accounts; (4) set up the feedback loop. *Choose one.*

- **A.** 2, 1, 3, 4
- **B.** 3, 1, 4, 2
- **C.** 2, 3, 1, 4
- **D.** 1, 2, 3, 4

**11.** A new pilot company on a native-first product wants to bring in last year's bank statements and chart of accounts. How should onboarding do it? *Choose one.*

- **A.** The founder loads the files straight into Neon with SQL, to save the customer the effort
- **B.** The customer pastes each statement into the chat, and the worker records lines one by one
- **C.** As an import of the export, validated and written through the governed door with its evidence
- **D.** As a fresh start with no history, as imported records can't be trusted until a person re-checks them

### Answers

<details>
<summary>Open the answers only after you have answered all eleven</summary>

**1. C.** A sponsor wants the result and can say yes to paying. (A) a contact without authority can't make the pilot a sale; (B) IT can block, but doesn't own the result or the budget; (D) users matter, but they can't approve paying. *Domain 6, Product-Market Fit (6.2 Pilots and the Product-Market Fit Verdict).* Re-read: [Key concepts](#key-concepts)

**2. B, D.** A contract of success names what success is and how it is measured. Sign-off and the post-pilot price turn success into a sale. (A) features aren't success; the result, its measure and the price after are; (C) support is a service term; the contract of success is result, measure, sign-off and price. *Domain 6, Product-Market Fit (6.2 Pilots and the Product-Market Fit Verdict).* Re-read: [Key concepts](#key-concepts)

**3. A.** The founder reads first, then hear, change, measure in a logged cycle. (B) thanking isn't iterating; (C) acting on every message at once loses the measure and the founder's judgment; (D) feedback is for iterating during the pilot. *Domain 6, Product-Market Fit (6.2 Pilots and the Product-Market Fit Verdict).* Re-read: [Key concepts](#key-concepts)

**4. D.** An iteration cycle is hear, change, measure, in one logged loop. (A) a meeting can be part of hearing, not the whole cycle; (B) a release without hearing and measuring isn't a cycle; (C) a week isn't a cycle unless it heard, changed and measured. *Domain 6, Product-Market Fit (6.2 Pilots and the Product-Market Fit Verdict).* Re-read: [Key concepts](#key-concepts)

**5. A.** Two real companies test isolation for real. (B) price tests aren't the reason; real use by two tenants tests the walls; (C) companies must never see each other's results; (D) revenue isn't the reason. *Domain 4, Building Universal AI Applications (4.7 Multi-Tenant Data on Neon and Better Auth).* Re-read: [Key concepts](#key-concepts)

**6. B.** Staging catches problems before customers see them. (A) untested changes reach customers first; (C) separate productions break the one core; (D) customers shouldn't be the testers; staging is checked first. *Domain 4, Building Universal AI Applications (4.14 Production Readiness and Release Gates).* Re-read: [Key concepts](#key-concepts)

**7. C.** A cycle is only complete when it changes something and measures it. (A) satisfaction isn't the cycle's measure; (B) hearing alone isn't a cycle; (D) personal details don't belong in the log. *Domain 6, Product-Market Fit (6.2 Pilots and the Product-Market Fit Verdict).* Re-read: [Key concepts](#key-concepts)

**8. D.** The evidence rule protects the slice during the pilot. (A) it lets scope creep take over the pilot; (B) it still builds outside the slice before the evidence rule is met; (C) promises outside scope commit the company without evidence. *Domain 6, Product-Market Fit (6.2 Pilots and the Product-Market Fit Verdict).* Re-read: [Key concepts](#key-concepts)

**9. A.** The repository holds no customer data, and case studies need permission. (B) a pilot isn't permission to publish data; (C) private branches still hold the data in history; (D) numbers can identify a customer and are still their data. *Domain 5, Trust: Security, Compliance and Honest Evidence (5.3 Real People, Privacy and Honest Evidence).* Re-read: [Key concepts](#key-concepts)

**10. C.** Agree success first, deploy, onboard, then start listening in a loop. (A) onboarding before production is deployed can't work; (B) agreeing success after onboarding risks moving the goalposts; (D) onboarding before deploying has nothing to onboard to. *Domain 6, Product-Market Fit (6.2 Pilots and the Product-Market Fit Verdict).* Re-read: [Key concepts](#key-concepts)

**11. C.** Existing records enter through the same governed door as everything else, with their evidence. (A) a hand edit in the database skips validation and the record of where the data came from; (B) it is slow and error-prone for a year of records; (D) history is part of the product's value, and the door's checks are what make imported records trustworthy. *Domain 4, Building Universal AI Applications (4.6 The Three Governed Records).* Re-read: [What you will build](#what-you-will-build)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the academy repo.

- [ ] Your fork is synced with the academy repo
- [ ] This step's work is committed in `venture/`, with your notes in `step-26-first-users/NOTES.md`
- [ ] No secrets, no real person's personal details and no customer data are committed
- [ ] Production and staging deployed on your own accounts, with the deploy checklist
- [ ] At least two pilot companies, each with a named sponsor (by role) and a signed contract of success (redacted copies committed)
- [ ] Pilot data stays in production, never in Git; the intake holds no personal details
- [ ] Each pilot company's existing records came in through the governed door (an import or their own connected account), with a test that a malformed import is refused
- [ ] At least three iteration cycles in `iteration-log.md`, each with what you heard, changed and saw
- [ ] Tenant isolation: two real companies run on one production platform, and the cross-tenant suite passes against production with test users
- [ ] `NOTES.md` starts with your "Done when" sentence, and records what you did, your Gilsdorf grades with their evidence, and what you would do differently
- [ ] **Practice questions:** your score out of ten and the domains of any misses are in `NOTES.md`, from answering the ten questions on your own before opening the answers
- [ ] **Decision log:** this step's main decision is in `venture/docs/decision-log.md`, with the options you weighed and who decided it; the step's main decision is yours, made before your AI argued the other side
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-26-done` and pushed

## References

- [33.7 Deploy and read the bill](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/deploy-and-read-the-bill/)
- [*The Founder's Playbook*](https://claude.com/resources/guides/the-founders-playbook-building-an-ai-native-startup)
- [docs/privacy-and-evidence.md](../docs/privacy-and-evidence.md)

---

← [Step 25: Measure Before Launch](../step-25-measure-before-launch/) · [Roadmap](../README.md#roadmap) · [Step 27: The PMF Verdict](../step-27-the-pmf-verdict/) →
