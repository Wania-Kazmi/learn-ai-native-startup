# Step 13: Price It Before You Build

Most founders set a price after they build, and find out too late that each job costs more than they charge. In this step you build a small cost model in TypeScript, with tests, before any product exists: model tokens per job by kind of work, runtime, and the minutes a person spends reviewing each job. You set a first price per result from what your interviewees say they spend today, work out the contribution for one customer on paper, and find the line that matters most.

> 🚀 **For your venture:** a shop owner told you they pay a bookkeeper a fixed amount a month, or lose a weekend to it. If Ledger Desk charges less than that, and each closed month costs it a fraction in model calls and accountant review, there is a business. If not, better to know now.

**Time:** about 5 hours.

## Learn first

- [32.3 The model is the biggest bill](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-model-is-the-biggest-bill/). Why tokens, not servers, decide what a worker costs.
- [32.4 Price your own worker](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/price-your-own-worker/). The cost model this step is modelled on.
- [37.1 Contribution, not profit](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/contribution-not-profit/). What a worker earns after the costs it causes.
- [The numbers and the risks](https://agentfactory.panaversity.org/from-skills-to-income/the-numbers-and-the-risks/). The economics of a services firm that sells the work.

## Why this step matters

A price is a hypothesis too, and the cheapest time to test it is before you build. A cost model with honest labels (measured, quoted by an interviewee, or guessed) shows which guess your business depends on, so you can check it in the next conversation instead of discovering it in your first month's bill.

## Why this technology for a startup: a cost model as code

- **What it is.** A small TypeScript module that computes the cost of one job from its parts (tokens per kind of work, model prices, runtime, review minutes) and the contribution at a given price, with tests.
- **Why a founder uses it.** Numbers in code can be tested, changed in one place and run for many scenarios, and steps 16, 18 and 36 replace its guesses with measurements.
- **What it solves.** Prices set by feel, and costs nobody added up.
- **Alternatives.** A spreadsheet (fine for a first look, but hard to test and easy to break), or no model at all.

## What you will learn

- Break one job into its costs: model calls, runtime and a person's review
- Label every number as measured, quoted or guessed
- Set a first price per result from what buyers spend today
- Work out contribution for one customer
- Find the line that matters most, and how to test it

## What you will build

`venture/toolkit/cost-model/`:

- `model.ts`: the kinds of work in one job (for Ledger Desk: categorizing transactions, matching bank lines, chasing exceptions, preparing the month's reports), each with tokens in and out per item, items per job, and the model it runs on; runtime per job; review minutes per job and the reviewer's hourly cost; prices in one place with the date you read them.
- `model.test.ts`: tests that a job's cost is the sum of its parts, that a price below cost shows a negative contribution, and that changing one assumption changes only what it should.
- `venture/docs/first-price.md`: the first price per result and how you set it (what interviewees spend today, quoted from your interview files), Contribution I for one customer for one month, the line that matters most, and every assumption labelled **measured**, **quoted** or **guessed**.

## Key concepts

- **Cost per job**: Model calls, runtime and review time for one finished result.
- **Price per result**: What the customer pays for one finished result, not for seats or hours.
- **Contribution I**: Revenue from a customer minus the costs that customer causes.
- **Sensitivity**: How much the contribution moves when one assumption changes.

## Outline

1. One job, broken into its parts
2. Tokens, runtime and review minutes
3. Labels: measured, quoted, guessed
4. A first price from what buyers spend
5. Contribution for one customer
6. The line that matters most

## Prerequisites

- [Step 12](../step-12-talk-to-real-people/), at least five interviews in (you may start this step while waiting for the rest)

## Build it with Claude Code or Codex

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** Write the tests in the spec before Claude writes `model.ts`, as in step 3.

> 🦄 **One human and AI: the three roles Claude Code or Codex plays in this step.** As your **co-founder**, it plays a buyer who thinks your price is too high. As your **developer**, it builds the cost model to your tests. As your **domain expert**, it explains how the work is priced and billed in your field today. Its domain knowledge is a draft, not evidence: a qualified professional checks anything a customer relies on.

**1. Start a new session for this step.** Open your local `learn-ai-native-startup` folder in Claude Code (the **Code** tab of Claude Desktop) or in Codex (the Codex app), start a new session for step 13, and write your "Done when" sentence at the top of `step-13-price-it-before-you-build/NOTES.md`.

```text
You are my co-founder for this step. Read AGENTS.md, step-13-price-it-before-you-build/README.md, venture/CLAUDE.md and my NOTES.md from the previous step. Tell me in a few lines what this step asks of me and of you, what you need from me first, and which commands you will need my permission to run. Don't change any files yet.
```

**2. Break the job down.**

```text
Read book lessons 32.3 and 32.4, venture/docs/problem.md and my interview files. Help me list the kinds of work in one job of my venture [for Ledger Desk: one month of books kept and closed for one small shop], with how many items of each a typical customer has, which need a model and which can be plain code, and which a person reviews. Ask me, rather than guess, where my interviews or my expert have the answer. Don't write code yet.
```

**3. Specify and test, then let Claude build.** Write `SPEC.md` in `venture/toolkit/cost-model/` with the parts of a job and three tests you want, and commit it. Then:

```text
Read venture/toolkit/cost-model/SPEC.md. Write model.test.ts from it first and show me the tests failing, then model.ts until they pass. Keep prices in one object with the date read, and label every input as measured, quoted or guessed. Use the step 6 eval report for the tokens per item where it applies, and label those as measured. Don't change my spec.
```

**4. Price it and find the line that matters.**

```text
Run the model for one typical customer for one month. Then help me write venture/docs/first-price.md: a first price per result based on what my interviewees said they spend now (quote the interview IDs), Contribution I at that price, and a sensitivity table that changes each assumption by half and by double. Tell me which line moves the contribution most, and the question I should ask in my next interview to test it.
```

**5. Talk it through with your co-founder.** Defend your price. Claude Code or Codex is your co-founder: it asks, challenges and proposes, and you decide.

```text
Negotiate with me: you are a buyer from my target profile who thinks my price is too high, and you push back with what you pay today. Then step out of the role and tell me which line of my cost model you would attack as an investor, and whether my price still leaves a margin if that line is wrong. Ask one question at a time, say plainly when you disagree, and don't change any files unless I ask you to. Record any decision we make in venture/docs/decision-log.md.
```

**6. Improve, check and commit.** Paste the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step) and let Claude improve the work in rounds. Then, in GitHub Desktop, read the whole diff (no secrets, no personal details, no customer data), commit it as `step-13: <what you did>`, tag it `step-13-done` in **History**, and click **Push origin**.

## Testing targets

- The cost model's tests pass, including a negative contribution below cost
- Every assumption is labelled measured, quoted or guessed

## Practice questions

> 📝 **Practice in the PCSF-F style.** Eleven questions written like the exam's: most are short scenarios about another startup at a moment of decision, and some show an exhibit, ask for a calculation or ask for the right order. Each says how many answers to choose. Answer on your own, without AI, in under two minutes each, then check all eleven against the answers at the end. They were written for this academy, not taken from the exam, and they aren't graded. Record your score and the domains of your misses in `NOTES.md` ([step 52](../step-52-know-the-exam/) brings the scores together), and for every miss re-read the section the answer names. The [PCSF-F exam guide](../docs/pcsf-f-exam-guide.md) explains the domains.

**1.** A founder plans to set the price after building the product. What does the academy say goes wrong? *Choose one.*

- **A.** Each job may turn out to cost more than they can charge, once it is costly to change
- **B.** Customers anchor on the first price they hear, so it must be set high from the start
- **C.** The cost of building will be unknown, so the price can't recover the development spend
- **D.** Competitors will copy the price as soon as it is published, so it must be kept secret

**2.** Which TWO lines belong in a cost model for one job of an AI Worker that reviews contracts? *Choose two.*

- **A.** The cost of the office the startup plans to rent once it raises money
- **B.** Model tokens per job, by kind of work, at the model's prices
- **C.** The founder's salary for the year, divided equally across all expected jobs
- **D.** The minutes a person spends reviewing each contract, at their hourly cost

**3.** A worker prepares payroll for small firms. The interviews show firms pay a bookkeeper about $120 a month for payroll. A founder sets the first price at $25 a payroll run, monthly. How did the founder anchor the price? *Choose one.*

- **A.** On the cost of the model calls plus a fixed 20 percent margin on top
- **B.** On what the largest competitor charges for a full payroll software suite
- **C.** On what buyers spend today for the same result, and below it to make switching easy
- **D.** On the founder's own judgment of what feels fair to charge a small business for the work

**4.** A worker costs $0.40 in model calls and $0.10 in runtime per job, plus 6 minutes of review at $30 an hour. The price per accepted job is $8. What is Contribution I per job? *Choose one.*

- **A.** $2.00
- **B.** $4.50
- **C.** $5.00
- **D.** $7.50

**5.** A founder's cost model shows the review line is 70 percent of the cost of a job. What does a sensitivity check of this line tell the founder? *Choose one.*

- **A.** How much the contribution moves as review minutes change, showing where improving pays most
- **B.** How many customers the startup needs to break even on its fixed costs
- **C.** Whether the model's price will change next year, so the founder can switch providers in time
- **D.** Whether customers will accept the price, which only a sensitivity check of the price can show

**6.** Why does the academy build the cost model as code with tests rather than in a spreadsheet? *Choose one.*

- **A.** So the coding agent can maintain it; agents edit code more reliably than spreadsheets
- **B.** Code recalculates faster than a spreadsheet, which matters as the model is rerun after interviews
- **C.** Code is tested, changed in one place and rerun for scenarios, and later guesses become measurements
- **D.** So the model can read live model prices from the provider's API each time it runs

**7.** Exhibit: a founder's first contribution on paper for one customer, per month.

| Line | Amount |
| --- | --- |
| Revenue: 40 results × $15 | $600 |
| Model and runtime | $40 |
| Review: 40 × 10 min at $36/h | $240 |

What is the biggest risk this table shows? *Choose one.*

- **A.** Revenue is too low for this customer, so the founder should find larger customers first
- **B.** Model costs are too high, so the founder should move to a cheaper model before the pilot
- **C.** Model and runtime will grow fastest as usage grows, so they are the line to watch
- **D.** Review is the biggest cost, so the margin depends on cutting review minutes without losing quality

**8.** A founder sets a price "per seat per month" for a worker that files customs declarations. Interviews show customers think in declarations filed. What does the academy suggest? *Choose one.*

- **A.** Charge by the hour of the worker's running time, which is the fairest measure of effort
- **B.** Price per accepted result, a declaration filed, since customers buy the work, not seats
- **C.** Keep per seat, and add a cap on declarations per seat to protect the margin
- **D.** Charge a flat monthly fee for unlimited declarations, so the bill is predictable

**9.** A founder's cost model has no tests. Which test is most valuable to write first? *Choose one.*

- **A.** That the model runs in under a second on the founder's laptop, whatever inputs it is given
- **B.** A random set of inputs never makes the model throw an error
- **C.** One job with known inputs gives a known cost and contribution, worked out by hand
- **D.** The model's output is formatted with two decimal places in every field

**10.** A founder's paper contribution is negative at the price customers pay today. What is the honest conclusion at this stage? *Choose one.*

- **A.** Find what must change (review time, model, price or buyer) and test it before building
- **B.** Build anyway: costs fall as the product grows and the margin will appear with volume
- **C.** Cut the review line in half on paper; the worker will improve before launch
- **D.** Raise the price to whatever makes the contribution positive, whatever buyers pay today

**11.** In a founder's cost model, review takes 6 minutes per job (timed on the prototype), model calls cost $0.30 per job (an interviewee's figure for a similar tool), and the price is $25 (the founder's own estimate). Which labels are honest, in that order? *Choose one.*

- **A.** Measured, quoted and guessed
- **B.** Measured, measured and quoted
- **C.** Quoted, measured and guessed
- **D.** Guessed, quoted and measured

### Answers

<details>
<summary>Open the answers only after you have answered all eleven</summary>

**1. A.** Pricing before building shows whether a margin is possible while the idea is still cheap to change. (B) anchoring matters, but the reason to price first is checking a margin while the idea is cheap to change; (C) development is a fixed cost for the company model; the risk is each job costing more than it earns; (D) competition doesn't explain why pricing comes first. *Domain 7, Unit Economics, Pricing and Growth (7.1 Pricing per Result and Getting Paid).* Re-read: [Key concepts](#key-concepts)

**2. B, D.** Model calls are one direct cost of a job. Review time is often the biggest line in an AI Worker's cost. (A) future fixed costs don't belong in a job's direct cost; (C) fixed costs belong in the company's model, not the cost of one job. *Domain 7, Unit Economics, Pricing and Growth (7.1 Pricing per Result and Getting Paid).* Re-read: [Key concepts](#key-concepts)

**3. C.** Anchoring on today's spend gives a price buyers recognize. (A) cost-plus ignores what the work is worth to the buyer; (B) a software suite isn't the same result, and the buyer may not use it; (D) feel isn't evidence; today's spend is. *Domain 7, Unit Economics, Pricing and Growth (7.1 Pricing per Result and Getting Paid).* Re-read: [Key concepts](#key-concepts)

**4. B.** Review is 0.1 hour × $30 = $3.00; cost is $0.40 + $0.10 + $3.00 = $3.50; $8.00 − $3.50 = $4.50. (A) this prices the review at a full hour's work rather than 6 minutes; (C) this leaves out the model and runtime costs; (D) this leaves out the review time entirely. *Domain 7, Unit Economics, Pricing and Growth (7.2 Unit Economics).* Re-read: [Key concepts](#key-concepts)

**5. A.** Sensitivity shows which assumption moves the result most, so effort goes there. (B) break-even needs fixed costs and volume, not one line's sensitivity; (C) provider price changes are a different assumption; (D) acceptance comes from evidence about buyers, not sensitivity. *Domain 7, Unit Economics, Pricing and Growth (7.2 Unit Economics).* Re-read: [Key concepts](#key-concepts)

**6. C.** A tested cost model stays correct as it changes, and measurements slot in later. (A) agents can edit either; the reason is tests, one place to change and reruns; (B) speed isn't the reason; correctness and reuse are; (D) live prices are one input; the reason is tests, reuse and swapping guesses for measurements. *Domain 7, Unit Economics, Pricing and Growth (7.1 Pricing per Result and Getting Paid).* Re-read: [Key concepts](#key-concepts)

**7. D.** Review at $240 dwarfs model cost at $40; it is the line that matters most. (A) volume helps, but each result carries the same review cost; the margin depends on review minutes; (B) model cost is the smallest line here; (C) they grow with jobs, as review does, but they are a sixth of review's cost. *Domain 7, Unit Economics, Pricing and Growth (7.1 Pricing per Result and Getting Paid).* Re-read: [Key concepts](#key-concepts)

**8. B.** Price per result matches what the customer values and what the company delivers. (A) customers don't buy hours of running; they buy results; (C) a cap protects cost but still charges for access, not the work customers think in; (D) a flat fee doesn't track the work, so heavy users can sink the margin. *Domain 7, Unit Economics, Pricing and Growth (7.1 Pricing per Result and Getting Paid).* Re-read: [Key concepts](#key-concepts)

**9. C.** A hand-worked example catches formula mistakes in the core calculation. (A) speed isn't what goes wrong in a cost model; (B) a model that never crashes can still compute the wrong number; (D) formatting doesn't catch wrong numbers. *Domain 7, Unit Economics, Pricing and Growth (7.1 Pricing per Result and Getting Paid).* Re-read: [Key concepts](#key-concepts)

**10. A.** A negative margin found early is cheap to act on. (B) hope isn't a plan; the assumption must be tested; (C) cutting a real cost on paper hides the problem; the improvement must be tested; (D) a price above what buyers spend needs evidence that they would pay it. *Domain 7, Unit Economics, Pricing and Growth (7.1 Pricing per Result and Getting Paid).* Re-read: [Key concepts](#key-concepts)

**11. A.** A number is measured when you timed or counted it, quoted when someone else gave it to you, and guessed otherwise. (B) an interviewee's figure is quoted, and the price is a guess until buyers confirm it; (C) the review time was timed on the prototype, so it is measured; (D) it reverses the first and last labels. *Domain 7, Unit Economics, Pricing and Growth (7.1 Pricing per Result and Getting Paid).* Re-read: [What you will build](#what-you-will-build)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the academy repo.

- [ ] Your fork is synced with the academy repo
- [ ] This step's work is committed in `venture/`, with your notes in `step-13-price-it-before-you-build/NOTES.md`
- [ ] No secrets, no real person's personal details and no customer data are committed
- [ ] `venture/toolkit/cost-model/` has `SPEC.md`, `model.ts` and passing tests
- [ ] `first-price.md` sets a price per result from what interviewees spend today, with interview IDs
- [ ] Every assumption is labelled as measured, quoted by an interviewee, or guessed
- [ ] The line that matters most is named, with how you will test it
- [ ] `NOTES.md` starts with your "Done when" sentence, and records what you did, your Gilsdorf grades with their evidence, and what you would do differently
- [ ] **Practice questions:** your score out of ten and the domains of any misses are in `NOTES.md`, from answering the ten questions on your own before opening the answers
- [ ] **Decision log:** this step's main decision is in `venture/docs/decision-log.md`, with the options you weighed and who decided it; the step's main decision is yours, made before your AI argued the other side
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-13-done` and pushed

## References

- [32.4 Price your own worker](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/price-your-own-worker/)
- [37.1 Contribution, not profit](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/contribution-not-profit/)
- [The numbers and the risks](https://agentfactory.panaversity.org/from-skills-to-income/the-numbers-and-the-risks/)

---

← [Step 12: Talk to Real People](../step-12-talk-to-real-people/) · [Roadmap](../README.md#roadmap) · [Step 14: The Prototype as a Prop](../step-14-the-prototype-as-a-prop/) →
