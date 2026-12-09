# Step 25: Measure Before Launch

Before your first user arrives, you decide what success would look like, so you can't fool yourself afterwards. In this step you write the numbers that would show real product-market fit for your product (activation, Day 7 and Day 30 retention, revenue and referral) and what a false positive would look like. You add usage rows with one correlation ID per job, a first measure of how often a person had to correct the worker (the baseline for your verified autonomy rate), a weekly report query, and the Sean Ellis survey, ready to send.

> 🚀 **For your venture:** for Ledger Desk, "activated" might mean a shop's first month closed and signed; "retained" means it is still closing with you at Day 30 and Day 60; and a false positive is twenty sign-ups that never connect a bank feed.

**Time:** about 6 hours.

## Learn first

- [*The Founder's Playbook*](https://claude.com/resources/guides/the-founders-playbook-building-an-ai-native-startup), the MVP stage: building your measurement framework before launch, and falling for false product-market fit.
- [35.6 Context on a budget, and seeing the cost](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/context-and-cost/). One correlation ID per assignment, and cost you can see per job.
- [36.8 Measuring improvement](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/measuring-improvement/). The verified autonomy rate: how much work the worker finished that a person accepted without correcting.
- [24.6 Metrics you can defend](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/metrics-you-can-defend/) and [29.6 Reading a usage report](https://agentfactory.panaversity.org/building-ai-workers/model-selection-and-cost/reading-a-usage-report/).

**Official docs:**

- [The Sean Ellis test](https://pmfsurvey.com/). The question "How would you feel if you could no longer use this product?" and why 40 percent "very disappointed" is a common bar.

## Why this step matters

After launch, every number looks like good news if you want it to. Targets written before the first user, with a definition of a false positive, make your step 27 verdict honest. And usage rows built in now become your contribution statement (step 36) and your learning loop (step 43).

## The trap to avoid

False product-market fit, named in the playbook: sign-ups without activation, activation without retention, revenue from a friend, praise without use. Write down now what each would look like for your product, so you recognize it in step 27.

## What you will learn

- Define activation, retention, revenue and referral for your product
- Set targets before the first user, and write what a false positive looks like
- Record usage per job with one correlation ID
- Measure how often a person corrected the worker
- Write a weekly report and get the Sean Ellis survey ready

## What you will build

- `venture/docs/metrics.md`: the definition and target for activation, Day 7 and Day 30 retention, revenue and referral; what a false positive looks like for each; and the date written (before any user).
- In `venture/product/`: a `usage` table in Neon (company, job, correlation ID, kind of work, model, tokens in and out, cost, review minutes, accepted or corrected), written by the worker and the Workflow for every job, under row-level security; and a correlation ID that follows each job through the worker, the Workflow, the MCP server and the logs.
- A query and a script for the weekly report: active companies, activation, retention by weekly cohort, jobs, cost per job, and the share of jobs a person accepted without correcting (your verified autonomy rate's baseline).
- `venture/docs/sean-ellis-survey.md`: the survey, when it is sent (after a customer's second completed job), and how answers are stored without personal details.

## Key concepts

- **Activation**: The first moment a customer gets the value they came for.
- **Retention**: Whether they keep getting it, by cohort, at Day 7, Day 30 and later.
- **False positive**: A number that looks like product-market fit and isn't.
- **Correlation ID**: One ID that follows a job through every part of the system.
- **Verified autonomy rate**: The share of work a person accepted without correcting it.
- **Sean Ellis test**: Asking users how they would feel without the product; 40 percent "very disappointed" is a common signal.

## Outline

1. What success means for your product
2. Targets, before the first user
3. What a false positive looks like
4. Usage per job, one correlation ID
5. How often a person corrected the worker
6. The weekly report
7. The survey, ready

## Prerequisites

- [Step 24](../step-24-security-review-before-any-user/)

## Build it with Claude Code or Codex

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** Commit `metrics.md` before any user arrives: its date is part of the evidence.

> 🦄 **One human and AI: the three roles Claude Code or Codex plays in this step.** As your **co-founder**, it asks which number would make you change course. As your **developer**, it builds the usage rows, the report and the survey. As your **domain expert**, it says which outcome a professional in the field would measure. Its domain knowledge is a draft, not evidence: a qualified professional checks anything a customer relies on.

**1. Start a new session for this step.** Open your local `learn-ai-native-startup` folder in Claude Code (the **Code** tab of Claude Desktop) or in Codex (the Codex app), start a new session for step 25, and write your "Done when" sentence at the top of `step-25-measure-before-launch/NOTES.md`.

```text
You are my co-founder for this step. Read AGENTS.md, step-25-measure-before-launch/README.md, venture/CLAUDE.md, venture/product/CLAUDE.md and my NOTES.md from the previous step. Tell me in a few lines what this step asks of me and of you, what you need from me first, and which commands you will need my permission to run. Don't change any files yet.
```

**2. Write the targets.**

```text
Read the playbook's MVP-stage advice on measurement as I describe it, book lesson 24.6, and venture/docs/idea-gate.md. Help me draft venture/docs/metrics.md: a definition and target for activation, Day 7 and Day 30 retention, revenue and referral for my product, each with what a false positive would look like. Challenge any target that is too easy to hit. Date it today.
```

Commit `metrics.md` on its own now.

**3. Usage rows and correlation IDs.**

```text
Read book lesson 35.6. Add a usage table to venture/product/ (company, job, correlation ID, kind of work, model, tokens in and out, cost, review minutes, accepted or corrected) under forced row-level security, written by the worker and the Workflow for every job. Generate one correlation ID per job and carry it through the worker, the Workflow, the MCP server and every log line. Write tests: every job writes exactly one usage row per model call, and a company can only read its own rows.
```

**4. The weekly report and the baseline.**

```text
Write a query and a script for the weekly report: active companies, activation, retention by weekly cohort, jobs, cost per job, and the share of jobs accepted without correction, as in book lesson 36.8. Run it on fifty made-up jobs on the dev branch and show me the report. Record the made-up baseline separately; the real one starts in step 26.
```

**5. The survey.**

```text
Draft venture/docs/sean-ellis-survey.md: the main question and two follow-ups (what is the main benefit, what would you use instead), when it is sent, and how answers are stored without names or contact details.
```

**6. Talk it through with your co-founder.** Commit to predictions before the data arrives. Claude Code or Codex is your co-founder: it asks, challenges and proposes, and you decide.

```text
Ask me to predict our activation, retention, revenue and referral numbers for the pilot before we see any data, and write my predictions in this step's NOTES.md. Then show me what a false positive would look like for each target, so I recognise it if it happens. Ask one question at a time, say plainly when you disagree, and don't change any files unless I ask you to. Record any decision we make in venture/docs/decision-log.md.
```

**7. Improve, check and commit.** Paste the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step) and let Claude improve the work in rounds. Then, in GitHub Desktop, read the whole diff (no secrets, no personal details, no customer data), commit it as `step-25: <what you did>`, tag it `step-25-done` in **History**, and click **Push origin**.

## Testing targets

- Every job writes its usage rows with one correlation ID, with tests
- The weekly report runs on the dev branch

## Practice questions

> 📝 **Practice in the PCSF-F style.** Eleven questions written like the exam's: most are short scenarios about another startup at a moment of decision, and some show an exhibit, ask for a calculation or ask for the right order. Each says how many answers to choose. Answer on your own, without AI, in under two minutes each, then check all eleven against the answers at the end. They were written for this academy, not taken from the exam, and they aren't graded. Record your score and the domains of your misses in `NOTES.md` ([step 52](../step-52-know-the-exam/) brings the scores together), and for every miss re-read the section the answer names. The [PCSF-F exam guide](../docs/pcsf-f-exam-guide.md) explains the domains.

**1.** Why does the academy ask founders to write product-market fit targets before the first user arrives? *Choose one.*

- **A.** So the founder can't fool themselves by picking targets after seeing the numbers
- **B.** So the dashboard can show progress from the very first day, before any user arrives
- **C.** So customers know what the product promises them in its first month
- **D.** So investors can see the targets before they decide to invest

**2.** Which TWO are false positives for product-market fit? *Choose two.*

- **A.** A named group of customers who keep using it and pay without being pushed
- **B.** Customers who refer others without being asked
- **C.** Many sign-ups, few of whom ever get the value they came for
- **D.** Revenue from a friend of the founder who pays to be supportive

**3.** A worker drafts customs declarations. What is the best activation event? *Choose one.*

- **A.** The customer inviting a colleague to the account
- **B.** The first declaration the customer accepts and files
- **C.** The customer's first sign-in to the connected AI app
- **D.** The customer finishing the welcome tour and video

**4.** Exhibit: usage over 30 days.

| Jobs | Accepted without correction | Corrected |
| --- | --- | --- |
| 200 | 130 | 70 |

What is the verified autonomy rate? *Choose one.*

- **A.** 35 percent
- **B.** 54 percent
- **C.** 65 percent
- **D.** 70 percent

**5.** Why does every job get one correlation ID? *Choose one.*

- **A.** It lets the customer find the job again later in the AI app's conversation history
- **B.** It lets the founder delete all of one job's data in a single step when asked
- **C.** It lets billing count how many jobs each customer runs per month against their plan
- **D.** It follows the job through every part, so usage, cost and trace can be joined

**6.** A founder sends the Sean Ellis survey to eight users and five say "very disappointed". How should they report it? *Choose one.*

- **A.** 63 percent very disappointed, which clearly passes the 40 percent signal
- **B.** 5 of 8 very disappointed, with the sample size stated, as one signal among others
- **C.** Not at all: a survey of fewer than twenty people means nothing
- **D.** As 5 of 8, and, being above 40 percent, as product-market fit reached

**7.** Which retention measure tells a founder most about product-market fit? *Choose one.*

- **A.** Cohort retention at Day 7 and Day 30
- **B.** The number of features used per session
- **C.** Total active users this month
- **D.** The time each session lasts

**8.** A founder wants a weekly report of the product's numbers. Where should the data come from? *Choose one.*

- **A.** The model provider's bill, divided by the number of customers
- **B.** Usage rows the product writes as jobs happen
- **C.** A weekly email asking customers how much they used it
- **D.** A weekly export of the AI app's conversation history

**9.** Put these in order before launch: (1) write what a false positive would look like; (2) add usage rows with correlation IDs; (3) write the targets for activation, retention, revenue and referral; (4) prepare the weekly report and the survey. *Choose one.*

- **A.** 1, 2, 4, 3
- **B.** 2, 4, 3, 1
- **C.** 4, 2, 1, 3
- **D.** 3, 1, 2, 4

**10.** A founder's dashboard shows 400 sign-ups in the first month. What should they check before celebrating? *Choose one.*

- **A.** How many sign-ups used a company email address
- **B.** How many sign-ups said they liked the website
- **C.** How many activated and came back, by cohort
- **D.** How many came from paid ads versus free channels

**11.** Before launch, a founder adds a measure of how often a person had to correct the worker's output. What does it become in the Scale stage? *Choose one.*

- **A.** The verified autonomy rate: work a person accepted without correcting it
- **B.** The activation rate: the share of new companies that finish a first job
- **C.** The Day 30 retention rate: companies still using the product a month later
- **D.** The refund rate: jobs credited back because a customer disputed them

### Answers

<details>
<summary>Open the answers only after you have answered all eleven</summary>

**1. A.** Targets set in advance can't be bent to fit the result. (B) the dashboard needs targets, but honesty is the reason; (C) targets are internal measures, not customer promises; (D) investors may see them, but that isn't the reason. *Domain 6, Product-Market Fit (6.1 Measures Before Launch).* Re-read: [Key concepts](#key-concepts)

**2. C, D.** Sign-ups without activation look like demand and aren't. Revenue from a friend isn't evidence the market wants it. (A) that is a real signal; (B) referral without pushing is a real signal. *Domain 6, Product-Market Fit (6.1 Measures Before Launch).* Re-read: [Key concepts](#key-concepts)

**3. B.** Activation is the first moment a customer gets the value they came for. (A) inviting can come before any value; (C) signing in isn't getting value; (D) finishing a tour isn't value delivered. *Domain 6, Product-Market Fit (6.1 Measures Before Launch).* Re-read: [Key concepts](#key-concepts)

**4. C.** 130 accepted without correction out of 200 jobs is 65 percent. (A) this is the share corrected, not accepted without correction; (B) this divides 70 by 130, which mixes the two counts; (D) this reads the corrected count as a percentage. *Domain 6, Product-Market Fit (6.1 Measures Before Launch).* Re-read: [Key concepts](#key-concepts)

**5. D.** One ID ties together everything a job touched. (A) it is for the startup's systems; (B) deletion works by company and person; the ID's job is to join usage, cost and trace; (C) counting uses usage rows; the ID joins them. *Domain 6, Product-Market Fit (6.1 Measures Before Launch).* Re-read: [Key concepts](#key-concepts)

**6. B.** A percentage from eight people means little without its sample size. (A) it hides that eight people answered; (C) report it honestly with its size; (D) eight answers can't settle it; report the size, as one signal among others. *Domain 6, Product-Market Fit (6.1 Measures Before Launch).* Re-read: [Key concepts](#key-concepts)

**7. A.** Retention by cohort shows whether each group keeps getting value. (B) feature counts aren't retention; (C) totals mix new sign-ups with churned users; (D) long sessions can mean confusion. *Domain 6, Product-Market Fit (6.1 Measures Before Launch).* Re-read: [Key concepts](#key-concepts)

**8. B.** Usage rows are the measured record of what happened. (A) the bill isn't a measure of value delivered; (C) self-reports are inaccurate and late; (D) chat history isn't a usage record, and the product doesn't own it. *Domain 6, Product-Market Fit (6.1 Measures Before Launch).* Re-read: [Key concepts](#key-concepts)

**9. D.** Targets, then false positives, then the data to measure them, then the reports. (A) false positives are defined against targets, which come first; (B) building reports before deciding what they measure risks measuring the wrong things; (C) targets come last here, after the data could shape them. *Domain 6, Product-Market Fit (6.1 Measures Before Launch).* Re-read: [Key concepts](#key-concepts)

**10. C.** Sign-ups alone are a classic false positive. (A) email type doesn't show value; (B) liking isn't use; (D) source matters, but activation comes first. *Domain 6, Product-Market Fit (6.1 Measures Before Launch).* Re-read: [Key concepts](#key-concepts)

**11. A.** Work accepted without correction is what the self-improvement platform later measures as verified autonomy. (B) activation is about first use; (C) retention is about staying; (D) disputes are billing events, a narrower signal. *Domain 6, Product-Market Fit (6.1 Measures Before Launch).* Re-read: [What you will build](#what-you-will-build)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the academy repo.

- [ ] Your fork is synced with the academy repo
- [ ] This step's work is committed in `venture/`, with your notes in `step-25-measure-before-launch/NOTES.md`
- [ ] No secrets, no real person's personal details and no customer data are committed
- [ ] `metrics.md` defines activation, retention, revenue and referral, with targets and false positives, committed before any user
- [ ] Usage rows with one correlation ID per job, from the worker, the Workflow and the MCP server
- [ ] The weekly report runs and shows the share of jobs accepted without correction
- [ ] The Sean Ellis survey is ready, with answers stored without personal details
- [ ] Tenant isolation: usage rows are under forced row-level security, and a test proves a company reads only its own
- [ ] `NOTES.md` starts with your "Done when" sentence, and records what you did, your Gilsdorf grades with their evidence, and what you would do differently
- [ ] **Practice questions:** your score out of ten and the domains of any misses are in `NOTES.md`, from answering the ten questions on your own before opening the answers
- [ ] **Decision log:** this step's main decision is in `venture/docs/decision-log.md`, with the options you weighed and who decided it; the step's main decision is yours, made before your AI argued the other side
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-25-done` and pushed

## References

- [36.8 Measuring improvement](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/measuring-improvement/)
- [35.6 Context on a budget, and seeing the cost](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/context-and-cost/)
- [*The Founder's Playbook*](https://claude.com/resources/guides/the-founders-playbook-building-an-ai-native-startup)

---

← [Step 24: Security Review Before Any User](../step-24-security-review-before-any-user/) · [Roadmap](../README.md#roadmap) · [Step 26: First Users](../step-26-first-users/) →
