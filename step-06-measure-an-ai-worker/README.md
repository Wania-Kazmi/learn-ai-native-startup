# Step 6: Measure an AI Worker

A worker you can't measure is a worker you can't sell, price or improve. In this step you measure the tiny worker from step 2: you write a golden set of twenty cases from your venture with the right answer for each, check its answers with code first and a model judge second, work out the cost of each call from its tokens, and run the same set on a cheaper model to compare quality and cost. These are the words Part IV of the book assumes you know. This step ends the Founder's Toolkit with your first project defence.

> 🚀 **For your venture:** your price, your margin and your promise to customers all rest on two numbers: how often the worker is right, and what each job costs. For Ledger Desk: twenty bank lines, the category an accountant would choose for each, and the cost of categorizing all twenty on two models.

**Time:** about 6 hours, plus the defence.

## Learn first

- [24.2 Golden sets](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/golden-sets/). Cases with known right answers, and how to pick them.
- [24.4 LLM-as-judge](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/llm-as-judge/). When a model may grade a model, and when code must.
- [21.12 What each call costs](https://agentfactory.panaversity.org/building-ai-workers/agent-loop-by-hand/tokens-caching-and-what-a-call-costs/). Tokens in, tokens out, and the price of a call.
- [29.1 Tokens and why output varies](https://agentfactory.panaversity.org/building-ai-workers/model-selection-and-cost/tokens-and-why-output-varies/) and [29.3 Tiers: quality, latency and cost](https://agentfactory.panaversity.org/building-ai-workers/model-selection-and-cost/tiers/). Why the same job costs more on one model than another.
- [32.3 The model is the biggest bill](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-model-is-the-biggest-bill/). Why model choice, not hosting, decides a worker's cost.

**Official docs:**

- [Define success criteria and build evaluations](https://platform.claude.com/docs/en/test-and-evaluate/develop-tests). Writing tests for a model's output.
- [Pricing](https://platform.claude.com/docs/en/about-claude/pricing). The prices you use for the cost of each call.
- [Promptfoo: getting started](https://www.promptfoo.dev/docs/intro/). The academy's eval framework: test cases, providers, assertions, a report and side-by-side models.
- [Promptfoo: assertions](https://www.promptfoo.dev/docs/configuration/expected-outputs/) and [model-graded checks](https://www.promptfoo.dev/docs/configuration/expected-outputs/model-graded/). Code checks first, a judge only where code can't decide.
- [Promptfoo: custom providers](https://www.promptfoo.dev/docs/providers/custom-api/). Calling your own TypeScript worker from an eval.

## Why this step matters

"It seems to work" is how founders end up with a product that is right 80 percent of the time and priced as if it were right every time. A golden set and a cost per job turn opinions into numbers you can defend to a customer, an investor and yourself. You will build on them in steps 13, 16, 25 and 36.

## Why this technology for a startup: evaluation and cost per job

- **What it is.** A golden set is a fixed list of cases with known right answers. Code checks catch what can be checked exactly; a judge model grades what can't, against a rubric. The cost per job is the sum of each call's input and output tokens times the model's prices.
- **Why a founder uses it.** It is how you know whether a change made the worker better, and whether a cheaper model is good enough.
- **What it solves.** Guessing at quality and cost; choosing a model by fashion.
- **Alternatives.** Trying a few examples by hand (you see what you hope to see), or trusting a public benchmark (it isn't your work).

## What you will learn

- Write twenty cases that cover the common, the awkward and the dangerous
- Check with code first, and use a judge only where code can't
- Keep some cases held out, so you don't tune the worker to the test
- Work out the cost of a call and of a job from its tokens
- Compare two models on the same set, on quality and cost

## What you will build

In `venture/toolkit/tiny-worker/`:

- `golden/cases.jsonl`: twenty cases from your venture (made up, or anonymized and approved by your expert), each with an input and the right answer; five marked held out.
- `promptfooconfig.yaml` and `provider.ts`, in [Promptfoo](https://www.promptfoo.dev/docs/intro/), the academy's eval framework: the worker as a custom TypeScript provider, run on every case, checked with code where it can (the category is exactly right) and by a judge model only where it can't (is the reason sound?). It writes `eval-report.md` with the score, the failures, and the tokens and cost of each case. The cases stay in your own `golden/cases.jsonl`, so you could move them to another framework unchanged.
- The same eval on a cheaper model, and a short comparison: quality, cost per job, and which you would choose and why.

## Key concepts

- **Golden set**: Cases with right answers, fixed before you start improving.
- **Held-out cases**: Cases you never look at while improving, so the score stays honest.
- **Code check**: A check written in code; exact, cheap and always preferred.
- **Judge**: A model grading another model's answer against a rubric, used only where code can't check.
- **Cost per job**: What one complete piece of work costs in model calls.

## Outline

1. Twenty cases, with your expert
2. Code checks first
3. A judge for what code can't check
4. The cost of each call
5. A cheaper model, compared
6. Your defence

## Prerequisites

- [Step 5](../step-05-the-cloud-in-an-afternoon/)

## Build it with Claude Code or Codex

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** This is a milestone step: ask a second AI to review your work before you commit.

> 🦄 **One human and AI: the three roles Claude Code or Codex plays in this step.** As your **co-founder**, it challenges whether a cheaper model is good enough. As your **developer**, it builds and runs the eval. As your **domain expert**, it drafts golden-set cases and the expected answers for your expert to correct. Its domain knowledge is a draft, not evidence: a qualified professional checks anything a customer relies on.

**1. Start a new session for this step.** Open your local `learn-ai-native-startup` folder in Claude Code (the **Code** tab of Claude Desktop) or in Codex (the Codex app), start a new session for step 6, and write your "Done when" sentence at the top of `step-06-measure-an-ai-worker/NOTES.md`.

```text
You are my co-founder for this step. Read AGENTS.md, step-06-measure-an-ai-worker/README.md, venture/CLAUDE.md and my NOTES.md from the previous step. Tell me in a few lines what this step asks of me and of you, what you need from me first, and which commands you will need my permission to run. Don't change any files yet.
```

**2. Write the golden set with your expert.**

```text
Help me write venture/toolkit/tiny-worker/golden/cases.jsonl: twenty cases for my worker's job [for Ledger Desk: categorize a bank line], with fifteen common cases, three awkward ones and two that would be costly to get wrong. All data must be made up or anonymized. Leave the "expected" field empty: my expert and I fill in every right answer ourselves. Mark five cases held_out: true.
```

Fill in every expected answer with your expert. Don't let Claude fill them.

**3. Build the eval.**

```text
Read the evaluation docs and book lesson 24.4. Read the Promptfoo getting-started, custom-provider and assertion docs. Set up Promptfoo in venture/toolkit/tiny-worker/ with promptfooconfig.yaml and provider.ts (the worker as a custom TypeScript provider), loading the cases that aren't held out from golden/cases.jsonl. Check the category with a code assertion, and only for the reason use a model-graded rubric (sound, weak, wrong). Work out each case's cost from its input and output tokens and the published prices, kept in one prices.ts file with the date you read them. Have a small script turn Promptfoo's results into eval-report.md with the score, each failure with the worker's answer and the right one, and the total and per-case cost. Run it once with npx promptfoo eval, and show me the results view.
```

**4. Compare a cheaper model.**

```text
Add a cheaper model from the pricing page as a second provider, so Promptfoo runs both side by side on the same cases, then run the held-out cases for both models. Add a comparison to eval-report.md: score, cost per job, and the failures the cheaper model added. Tell me which you would choose for this job and what evidence would change your mind, but let me decide.
```

**5. Prepare your defence.** Read [SUBMITTING.md, section 10](../SUBMITTING.md#10-defend-your-project). Record up to five minutes: the worker runs; one call from its trace, with its cost worked out aloud; one test or case that failed and what you changed; and one thing Claude wrote that you changed or refused, and why. Put the link at the top of `NOTES.md`.

**6. Talk it through with your co-founder.** Decide what quality is good enough to charge for. Claude Code or Codex is your co-founder: it asks, challenges and proposes, and you decide.

```text
Look at our golden-set scores and our price per job with me. Which number would worry an investor, and which would worry a customer? Ask me what quality bar we need before we charge, and challenge me if I set it by what we got rather than what customers need. Ask one question at a time, say plainly when you disagree, and don't change any files unless I ask you to. Record any decision we make in venture/docs/decision-log.md.
```

**7. Improve, check and commit.** Paste the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step) and let Claude improve the work in rounds. Then, in GitHub Desktop, read the whole diff (no secrets, no personal details, no customer data), commit it as `step-06: <what you did>`, tag it `step-06-done` in **History**, and click **Push origin**. Make sure the defence link is at the top of `NOTES.md` before you tag.

## Testing targets

- The eval runs on both models and writes `eval-report.md`
- The held-out score is reported separately from the rest

## Practice questions

> 📝 **Practice in the PCSF-F style.** Ten questions written like the exam's: most are short scenarios about another startup at a moment of decision, and some show an exhibit, ask for a calculation or ask for the right order. Each says how many answers to choose. Answer on your own, without AI, in under two minutes each, then check all ten against the answers at the end. They were written for this academy, not taken from the exam, and they aren't graded. Record your score and the domains of your misses in `NOTES.md` ([step 52](../step-52-know-the-exam/) brings the scores together), and for every miss re-read the section the answer names. The [PCSF-F exam guide](../docs/pcsf-f-exam-guide.md) explains the domains.

**1.** A founder improves their worker's prompt for two weeks, checking it each day against the same twenty cases, and the score climbs from 70 to 95 percent. A new customer's jobs score 72 percent. What most likely happened? *Choose one.*

- **A.** The new customer's jobs use a different invoice layout, so the prompt needs their cases too
- **B.** The prompt was tuned to the twenty cases; a held-out set the founder never looked at would have shown the real score
- **C.** The new customer's jobs are harder than average, so the score will settle back near 95 percent over time
- **D.** The model provider quietly changed the model during the two weeks, which made the founder's tuned prompt work less well

**2.** A worker extracts the invoice number, date and total from supplier invoices. Which checking approach is best? *Choose one.*

- **A.** Check a random handful of invoices by eye each week; the fields are simple enough to spot errors at a glance
- **B.** Ask the worker to rate its own confidence for each field, and treat any rating above 90 as correct
- **C.** Use a model judge for all three fields: a judge can read invoices the same way that a person does
- **D.** Check the three fields in code against known answers; use a judge only for what code can't check

**3.** A worker drafts replies to customer complaints. Which TWO make its model judge trustworthy? *Choose two.*

- **A.** The judge grades against a written rubric with clear criteria for a good reply
- **B.** The judge returns only a score with no reasons, so its decisions are quick to read and easy to sort
- **C.** A person grades a sample of replies too, and the founder checks how often the judge agrees with the person
- **D.** The judge is the same model as the worker, so that it understands exactly what the worker was trying to say

**4.** A golden set for a worker that categorizes bank transactions has twenty cases, all ordinary purchases. What is the main weakness? *Choose one.*

- **A.** The cases should be written by the model rather than by the founder, so they are free of the founder's bias
- **B.** It has no awkward or dangerous cases, such as refunds, transfers between accounts or personal spending
- **C.** Twenty cases are too few for any useful measurement, so it should have at least five hundred cases
- **D.** The set has expected answers for the categories but none for the worker's explanations

**5.** Exhibit: results on the same 20-case golden set.

| Model | Cases right | Cost per job |
| --- | --- | --- |
| Frontier | 19 | $0.040 |
| Economy | 16 | $0.008 |

Each wrong job costs $2.00 of a person's time to catch and fix. Which model costs less per job overall? *Choose one.*

- **A.** The economy model: about $0.11 per job against about $0.14 for the frontier model
- **B.** It can't be worked out; a golden set of twenty cases is too small to compare two models
- **C.** The economy model: its cost per job is a fifth of the frontier model's cost
- **D.** The frontier model: about $0.14 per job against about $0.41 for the economy model

**6.** A worker's job uses four model calls. A founder wants the cost per job. Which approach is right? *Choose one.*

- **A.** Add up the input and output tokens of all four calls, each priced at its model's rates
- **B.** Take the cost of the first call and multiply it by four; the calls in one job are about the same
- **C.** Divide the month's whole model bill by the number of customers, which gives the cost of each job directly
- **D.** Use the output tokens only: input tokens are cheap enough that they make little difference

**7.** A founder's golden set scores 90 percent. The founder then changes the cases' expected answers wherever the worker's answer "seemed reasonable too". What is wrong? *Choose one.*

- **A.** The founder should have had a second person agree before each answer was changed
- **B.** Nothing is wrong; a reasonable answer should count as correct, so the founder improved the set
- **C.** Right answers are fixed before improving; changing them after seeing output makes the score meaningless
- **D.** The set should be thrown away and rewritten by a different founder who hasn't seen the worker's answers

**8.** Put these in the right order for comparing two models on a worker: (1) compare quality and cost per job together; (2) fix the golden set and its right answers; (3) run both models on the same cases; (4) record each run's tokens and cost. *Choose one.*

- **A.** 3, 2, 4, 1
- **B.** 2, 4, 3, 1
- **C.** 3, 4, 2, 1
- **D.** 2, 3, 4, 1

**9.** An investor asks a founder how good their worker is. Which answer shows the most evidence? *Choose one.*

- **A.** "It scored 97 percent on a public benchmark, which puts it in the top tier of AI systems available today"
- **B.** "It is right almost all of the time, and our early users have told us that it saves them a great many hours every week"
- **C.** "On 40 held-out cases fixed with our expert, it is right 36 times, at $0.02 a job; here are the cases it misses"
- **D.** "It uses the most capable model on the market today, so its answers are as good as any worker can give"

**10.** A worker's judge model costs more per check than the worker costs per job. How should the founder keep evaluation affordable? *Choose one.*

- **A.** Check everything code can check first, and send only the remaining cases to the judge
- **B.** Run the judge on every case, but only once a month, so the cost is spread over fewer runs
- **C.** Judge a random 10 percent of jobs, and assume the rest score the same as the sample
- **D.** Ask the worker to grade its own output, which costs nothing extra per job

### Answers

<details>
<summary>Open the answers only after you have answered all ten</summary>

**1. B.** Improving against the same cases every day fits the prompt to them; held-out cases keep the score honest. (A) possible, but a climb from 70 to 95 on the same twenty cases is the classic sign of tuning to them; held-out cases show it; (C) possible, but the pattern is the classic sign of tuning to the test set; (D) nothing points to a model change; the method explains the drop. *Domain 1, The AI-Native Founder's Toolkit (1.3 Measuring and Costing an AI Worker).* Re-read: [Key concepts](#key-concepts)

**2. D.** Exact fields can be checked exactly and cheaply in code; a judge is for qualities code can't measure. (A) spot checks by eye see what you hope to see and miss rare errors; (B) a model's confidence isn't a check against the right answer; (C) a judge adds cost and its own errors where an exact comparison works. *Domain 1, The AI-Native Founder's Toolkit (1.3 Measuring and Costing an AI Worker).* Re-read: [Key concepts](#key-concepts)

**3. A, C.** A rubric turns "good" into criteria the judge applies the same way each time. Checking the judge against a person's grades shows whether the judge can be trusted. (B) without reasons, nobody can check why the judge passed or failed a reply; (D) a model grading its own kind of output shares its blind spots. *Domain 1, The AI-Native Founder's Toolkit (1.3 Measuring and Costing an AI Worker).* Re-read: [Key concepts](#key-concepts)

**4. B.** A useful golden set covers the common, the awkward and the dangerous; ordinary cases alone hide where the worker fails. (A) model-written answers aren't the right answers; the expert's judgment is; (C) size matters, but twenty well-chosen cases beat five hundred ordinary ones; (D) the category is what customers rely on; the missing awkward and dangerous cases are the weakness. *Domain 1, The AI-Native Founder's Toolkit (1.3 Measuring and Costing an AI Worker).* Re-read: [Key concepts](#key-concepts)

**5. D.** Frontier: $0.040 + (1/20 × $2.00) = $0.14. Economy: $0.008 + (4/20 × $2.00) = $0.408. (A) this counts one wrong economy job instead of four; 4/20 × $2.00 is $0.40; (B) twenty cases give a rough comparison; the numbers are enough to decide here; (C) this ignores the cost of the extra wrong jobs, which dominates here. *Domain 1, The AI-Native Founder's Toolkit (1.3 Measuring and Costing an AI Worker).* Re-read: [Key concepts](#key-concepts)

**6. A.** The cost per job is the sum over every call in the job, input and output, at each model's prices. (B) later calls usually carry more context, so they cost more than the first; (C) per customer is not per job, and the bill mixes in tests and failures; (D) input often dominates in loops that resend the conversation. *Domain 1, The AI-Native Founder's Toolkit (1.3 Measuring and Costing an AI Worker).* Re-read: [Key concepts](#key-concepts)

**7. C.** A golden set measures the worker against answers decided in advance; editing answers to match the output measures nothing. (A) a second opinion doesn't fix the timing; answers changed after seeing the output still measure nothing; (B) accepting reasonable answers is done by agreeing a rubric beforehand, not by editing answers after; (D) a fresh writer helps, but the fix is answers fixed in advance and agreed with the expert. *Domain 1, The AI-Native Founder's Toolkit (1.3 Measuring and Costing an AI Worker).* Re-read: [Key concepts](#key-concepts)

**8. D.** Fix the set first, run both models on it, record their tokens and cost, then compare quality and cost together. (A) running the models before the answers are fixed lets the answers drift toward the outputs; (B) tokens and cost come from runs, so they can't be recorded before the runs; (C) fixing the answers after seeing both models' output is the bias the set exists to avoid. *Domain 1, The AI-Native Founder's Toolkit (1.3 Measuring and Costing an AI Worker).* Re-read: [Key concepts](#key-concepts)

**9. C.** A held-out score, its cost and the known failures is evidence a stranger can check. (A) a public benchmark isn't this company's work; (B) "almost all" isn't a measure, and users' praise isn't a test; (D) model choice isn't a measure of this worker's quality on this work. *Domain 1, The AI-Native Founder's Toolkit (1.3 Measuring and Costing an AI Worker).* Re-read: [Key concepts](#key-concepts)

**10. A.** Code checks are cheap and exact; reserving the judge for what code can't check keeps evals affordable. (B) a monthly run lets a month of bad work through, and still pays the judge for cases code could check; (C) sampling helps, but it still spends the judge on cases code could check exactly; (D) a model grading its own output shares its blind spots, and the extra call still costs tokens. *Domain 1, The AI-Native Founder's Toolkit (1.3 Measuring and Costing an AI Worker).* Re-read: [Key concepts](#key-concepts)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the academy repo.

- [ ] Your fork is synced with the academy repo
- [ ] This step's work is committed in `venture/`, with your notes in `step-06-measure-an-ai-worker/NOTES.md`
- [ ] No secrets, no real person's personal details and no customer data are committed
- [ ] `golden/cases.jsonl` has twenty cases with answers set by you and your expert, five held out
- [ ] Code checks are used wherever the answer can be checked exactly; the judge only for the rest
- [ ] `eval-report.md` gives the score, each failure, and the cost per case and per job on two models
- [ ] `NOTES.md` says which model you would choose for this job, and why
- [ ] Defence 1 recorded and linked at the top of `NOTES.md`; a second AI reviewed the work without Claude's grades
- [ ] `NOTES.md` starts with your "Done when" sentence, and records what you did, your Gilsdorf grades with their evidence, and what you would do differently
- [ ] **Practice questions:** your score out of ten and the domains of any misses are in `NOTES.md`, from answering the ten questions on your own before opening the answers
- [ ] **Decision log:** any decision this step asked of you is in `venture/docs/decision-log.md`, with the options you weighed and who decided it, and the main one is yours
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-06-done` and pushed

## References

- [24.2 Golden sets](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/golden-sets/)
- [32.3 The model is the biggest bill](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-model-is-the-biggest-bill/)
- [Define success criteria and build evaluations](https://platform.claude.com/docs/en/test-and-evaluate/develop-tests)

---

← [Step 5: The Cloud in an Afternoon](../step-05-the-cloud-in-an-afternoon/) · [Roadmap](../README.md#roadmap) · [Step 7: Choose Your Vertical](../step-07-choose-your-vertical/) →
