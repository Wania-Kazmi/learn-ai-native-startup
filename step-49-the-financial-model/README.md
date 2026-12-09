# Step 49: The Financial Model

A company needs a plan for its money as much as for its product. In this step you build a twelve-month financial model from your own numbers: a fleet of workers and its price, your fixed costs and the volume at which you break even, when building your own platform pays and when renting one is better, your runway, and the choice between bootstrapping and raising money, with what a round would cost you in ownership. You assemble the First Reference Worker from your own platform, with its limits stated. And you plan the three ways an AI-native firm earns, and when each pays.

> 🚀 **For your venture:** at what number of shops does Ledger Desk cover its accountants, its hosting and its founders' pay? How many months of money are left at today's growth? Would an investor's money buy growth you can't get otherwise, or only a bigger bill?

**Time:** about 9 hours.

## Learn first

- [37.6 A fleet and its price](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/a-fleet-and-its-price/), [37.7 Build or rent, once more](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/build-or-rent-once-more/) and [37.9 The First Reference Worker](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/the-first-reference-worker/).
- [The numbers and the risks](https://agentfactory.panaversity.org/from-skills-to-income/the-numbers-and-the-risks/). The economics and risks of an AI-native services firm.
- [From Skills to Income](https://agentfactory.panaversity.org/from-skills-to-income/overview/). The routes from skills to income, and when each pays.
- [Founding across borders](../docs/founding-across-borders.md). Where your company is registered, and the taxes and currency costs your model must include.

## Why this step matters

Most startups don't fail because the product is bad. They run out of money before the good product finds enough customers. A model built from your own contribution statements and funnel, with its assumptions labelled, tells you how long you have, what has to go right, and whether outside money would speed you up or only make the stakes higher.

## The three earning routes

An AI-native firm can earn in three ways, and they pay at different times:

1. **Services** earn soonest: the work done for customers, priced per result.
2. **Recurring revenue** builds over time: subscriptions, plans and renewals as customers stay.
3. **Training and enablement** follow deployments: teaching customers' and partners' teams to work with your workers, once you have deployments to teach from.

Your model shows which you rely on, when, and how they add up.

## What you will learn

- Price a fleet of workers, and see how fixed costs spread
- Find your break-even volume
- Decide when to build your own platform and when to rent
- Build a twelve-month model with runway
- Weigh bootstrapping against raising
- Read a cap table, work out dilution over several rounds, and know when not to raise
- Assemble a reference worker from your platform, with its limits

## What you will build

- `venture/product/reports/financial-model.ts` (or a spreadsheet exported to CSV, if you prefer, with its formulas explained): twelve months of customers, revenue by earning route, contribution from your step 36 statements, fixed costs (founders, the expert's review time, hosting, tools), break-even volume, cash and runway, with tests on the core calculations and every assumption labelled measured or assumed.
- `venture/docs/finance/fleet-and-price.md`: your fleet of workers, its price as 37.6 works it out, and build or rent as 37.7 does, for your numbers.
- `venture/docs/finance/plan.md`: three scenarios (slow, expected, fast), runway in each, the earning routes and their timing, and the bootstrapping or raising decision with its reasons and what would change it.
- `venture/docs/finance/raising.md`, whether or not you plan to raise: the milestone outside money would buy that your own revenue can't, and by when; a cap table before and after one round from assumptions you set and label (pre-money valuation, amount raised, an option pool for future hires); each owner's share after that round and after two more; and the signs you shouldn't raise (the model reaches break-even within its runway, the money would buy only a bigger bill, or step 10's road to scale says the market can't carry the return investors need). Instruments and terms differ by country and change over time, so a qualified adviser checks any real term sheet; nothing is signed in this step.
- `venture/docs/finance/reference-worker.md`: the First Reference Worker assembled from your own platform, as 37.9 describes, with what it can and can't do yet stated plainly.

## Key concepts

- **Fleet**: The set of workers a company runs, priced together.
- **Break-even**: The volume at which contribution covers fixed costs.
- **Runway**: How many months of cash are left at the current rate.
- **Build or rent**: Whether to run your own platform or pay for a hosted one, decided by numbers.
- **Reference worker**: A worker you can show as the standard of what your platform produces.
- **Cap table**: A table of who owns what share of the company.
- **Dilution**: The share each owner gives up when new shares are issued, to investors or to an option pool.
- **Pre-money valuation**: What the company is valued at just before new money comes in; the post-money valuation adds the new money.

## Outline

1. A fleet and its price
2. Fixed costs and break-even
3. Build or rent, with your numbers
4. Twelve months, three scenarios
5. Runway, bootstrapping or raising
6. Three earning routes
7. Raising: dilution, and when not to
8. Your reference worker

## Prerequisites

- [Step 48](../step-48-build-go-to-market/)

## Build it with Claude Code or Codex

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** Label every assumption; a model is only as honest as its labels.

> 🦄 **One human and AI: the three roles Claude Code or Codex plays in this step.** As your **co-founder**, it challenges each assumption as an investor would. As your **developer**, it builds the model tests first. As your **domain expert**, it checks that your assumptions match how the field works. Its domain knowledge is a draft, not evidence: a qualified professional checks anything a customer relies on.

**1. Start a new session for this step.** Open your local `learn-ai-native-startup` folder in Claude Code (the **Code** tab of Claude Desktop) or in Codex (the Codex app), start a new session for step 49, and write your "Done when" sentence at the top of `step-49-the-financial-model/NOTES.md`.

```text
You are my co-founder for this step. Read AGENTS.md, step-49-the-financial-model/README.md, venture/CLAUDE.md, venture/product/CLAUDE.md and my NOTES.md from the previous step. Tell me in a few lines what this step asks of me and of you, what you need from me first, and which commands you will need my permission to run. Don't change any files yet.
```

**2. Fleet, price, build or rent.**

```text
Read book lessons 37.6 and 37.7, venture/docs/unit-economics.md and the contribution statements. Help me write venture/docs/finance/fleet-and-price.md: my fleet, its price worked out as 37.6 does, and build or rent as 37.7 does, with my numbers, every assumption labelled measured or assumed.
```

**3. The model, tests first.**

```text
Write venture/product/reports/financial-model.ts, tests first on the core calculations (contribution, fixed costs, break-even, cash and runway): twelve months of customers from my funnel, revenue by the three earning routes, contribution from my statements, fixed costs I give you, break-even volume, and runway. Run three scenarios (slow, expected, fast) from assumptions I set, and show me each month's cash in a table.
```

**4. The plan and the reference worker.**

```text
Help me write venture/docs/finance/plan.md: the three scenarios, runway in each, the earning routes and when each pays, and the case for bootstrapping and for raising, with what would change the decision. I decide. Then, from book lesson 37.9 and my platform, draft venture/docs/finance/reference-worker.md: the First Reference Worker assembled from our platform, with what it can and can't do yet.
```

**5. Raising: dilution, and when not to.** First write in `NOTES.md`, on your own, the milestone you would raise money for, if any, and the share of the company you would accept giving up for it.

```text
Read my NOTES.md answer, venture/docs/finance/plan.md and section 6 of venture/docs/market.md. Add a dilution calculation to financial-model.ts, tests first: a cap table before and after a round from a pre-money valuation, an amount raised and an option pool I give you, then after two more rounds on assumptions I set. Help me write venture/docs/finance/raising.md: the milestone the money buys, the cap tables, each owner's share after every round, and the signs we shouldn't raise. Show me where my NOTES.md answer and the numbers disagree. Don't give me legal or tax advice; mark where a qualified adviser is needed.
```

**6. Talk it through with your co-founder.** Challenge the model before you choose how to fund it. Claude Code or Codex is your co-founder: it asks, challenges and proposes, and you decide.

```text
Challenge our financial model as an investor who has seen many. Ask which assumption the whole model rests on, show me the slow scenario if that assumption is wrong, and only then ask me whether we should bootstrap or raise. Don't let me answer before the numbers. Ask one question at a time, say plainly when you disagree, and don't change any files unless I ask you to. Record any decision we make in venture/docs/decision-log.md.
```

**7. Improve, check and commit.** Paste the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step) and let Claude improve the work in rounds. Then, in GitHub Desktop, read the whole diff (no secrets, no personal details, no customer data), commit it as `step-49: <what you did>`, tag it `step-49-done` in **History**, and click **Push origin**.

## Testing targets

- The financial model's tests pass
- Three scenarios with runway, from labelled assumptions
- The dilution calculation's tests pass, across one round and two more

## Practice questions

> 📝 **Practice in the PCSF-F style.** Twelve questions written like the exam's: most are short scenarios about another startup at a moment of decision, and some show an exhibit, ask for a calculation or ask for the right order. Each says how many answers to choose. Answer on your own, without AI, in under two minutes each, then check all twelve against the answers at the end. They were written for this academy, not taken from the exam, and they aren't graded. Record your score and the domains of your misses in `NOTES.md` ([step 52](../step-52-know-the-exam/) brings the scores together), and for every miss re-read the section the answer names. The [PCSF-F exam guide](../docs/pcsf-f-exam-guide.md) explains the domains.

**1.** A startup's fixed costs are $9,000 a month. Each accepted job contributes $6. How many jobs a month does it need to break even? *Choose one.*

- **A.** 900
- **B.** 1,500
- **C.** 6,000
- **D.** 54,000

**2.** A startup has $120,000 in the bank and loses $15,000 a month. What is its runway? *Choose one.*

- **A.** 6 months
- **B.** 8 months
- **C.** 12 months
- **D.** 15 months

**3.** When does building your own worker platform pay, rather than renting a hosted one? *Choose one.*

- **A.** When the numbers show your own is cheaper at your volume, running costs included
- **B.** Always: owning everything costs less than renting at any volume
- **C.** As soon as the hosted platform's fees pass what the servers alone would cost
- **D.** Never; a hosted platform is cheaper at every volume

**4.** Which TWO should decide between bootstrapping and raising money? *Choose two.*

- **A.** Whether a well-known investor has shown interest in the company
- **B.** Whether raising would make the company look more credible to customers
- **C.** Whether the company's own contribution can fund the growth it needs
- **D.** What the founder gives up by raising, such as control and a target

**5.** Exhibit: a twelve-month model.

| Month | Revenue | Costs | Cash at end |
| --- | --- | --- | --- |
| 1 | $4,000 | $14,000 | $90,000 |
| 6 | $9,000 | $15,000 | $45,000 |
| 12 | $16,000 | $16,000 | $20,000 |

What does the model show? *Choose one.*

- **A.** Cash runs out between months 6 and 12, before break-even
- **B.** The company must raise money before month 12 to survive
- **C.** Break-even around month 6, when revenue first passes $9,000
- **D.** Break-even around month 12, with about $20,000 of cash left

**6.** A founder's financial model shows marketplace fees rising to 30 percent of revenue next year. How should the model inform the PPP strategy? *Choose one.*

- **A.** Raise prices for marketplace customers only, so the fees are passed on
- **B.** Leave fees out of the model: they are the marketplace's cost, not the startup's
- **C.** Model a direct channel's cost against the fees, and set where the pivot pays
- **D.** Pivot immediately; any marketplace fee above 20 percent of revenue is too high

**7.** The founder assembles a First Reference Worker. What must the founder include with it? *Choose one.*

- **A.** Its limits, stated honestly beside what it does
- **B.** A demo recorded on its best day, edited to show only successes
- **C.** A guarantee of the results customers will see with it
- **D.** Benchmark scores against the leading general-purpose model

**8.** A founder's financial model assumes customers stay three years on average. Which evidence should that assumption rest on? *Choose one.*

- **A.** The industry's average customer life, taken from a report about software firms
- **B.** Retention so far, and the switching costs found in the integration audit
- **C.** The pipeline's size: more deals mean customers stay longer
- **D.** The length of the longest contract signed so far

**9.** A founder's model assumes revenue doubles every month for a year. What should they do? *Choose one.*

- **A.** Base growth on the measured channel, and show a slower case
- **B.** Keep it; ambitious models attract more investors' interest
- **C.** Keep it, but start the doubling only after the next funding round
- **D.** Keep it, but add a footnote that it is a stretch goal

**10.** Put these in order: (1) choose bootstrapping or raising; (2) price the fleet and list fixed costs; (3) work out break-even and runway; (4) decide build or rent from the numbers. *Choose one.*

- **A.** 2, 4, 1, 3
- **B.** 1, 2, 3, 4
- **C.** 2, 3, 4, 1
- **D.** 3, 2, 4, 1

**11.** A founder owns 100 percent of the company, sells 20 percent in a first round, then 25 percent in a second round. What share does the founder own after both? *Choose one.*

- **A.** 55 percent
- **B.** 60 percent
- **C.** 64 percent
- **D.** 75 percent

**12.** A new AI-native firm plans its first year's income. In which order do its three earning routes usually start to pay? *Choose one.*

- **A.** Recurring revenue first, then services, then training and enablement
- **B.** Training first, then recurring revenue, then services once trust is built
- **C.** Services first, then recurring revenue, then training and enablement
- **D.** All three together from the first month, if the pricing is set up well

### Answers

<details>
<summary>Open the answers only after you have answered all twelve</summary>

**1. B.** $9,000 / $6 = 1,500 jobs. (A) it divides by $10 rather than $6; (C) it multiplies the wrong figures; (D) it multiplies $9,000 by $6. *Domain 7, Unit Economics, Pricing and Growth (7.4 The Financial Model and the Company Story).* Re-read: [Key concepts](#key-concepts)

**2. B.** $120,000 / $15,000 = 8 months. (A) it assumes $20,000 a month; (C) it assumes $10,000 a month; (D) it confuses the monthly loss with months. *Domain 7, Unit Economics, Pricing and Growth (7.4 The Financial Model and the Company Story).* Re-read: [Key concepts](#key-concepts)

**3. A.** Build or rent is decided by numbers. (B) running costs can make your own dearer; (C) the cost of running it must be counted too; (D) at high volume your own can pay. *Domain 7, Unit Economics, Pricing and Growth (7.4 The Financial Model and the Company Story).* Re-read: [Key concepts](#key-concepts)

**4. C, D.** The numbers show whether outside money is needed. Raising has costs beyond money. (A) interest isn't a reason; the company's numbers and the trade-offs decide; (B) customers buy results; funding doesn't decide that. *Domain 7, Unit Economics, Pricing and Growth (7.4 The Financial Model and the Company Story).* Re-read: [Key concepts](#key-concepts)

**5. D.** Revenue meets costs at month 12. (A) cash is $20,000 at month 12; it doesn't run out; (B) the model ends month 12 at break-even with $20,000 left; no raise is needed on these numbers; (C) costs are $15,000 at month 6; break-even comes at month 12. *Domain 7, Unit Economics, Pricing and Growth (7.4 The Financial Model and the Company Story).* Re-read: [Key concepts](#key-concepts)

**6. C.** Pivot triggers are measures with thresholds, and the model supplies the numbers. (A) it hides the dependence instead of measuring it; (B) fees come out of the startup's revenue and belong in the model; (D) there are no universal thresholds. *Domain 3, Market Entry and Defensibility (3.1 Market Entry with the PPP Strategy).* Re-read: [Key concepts](#key-concepts)

**7. A.** A reference worker is shown with what it can't do. (B) it is shown as it is, limits included; (C) it can't promise results; it is shown with its limits; (D) benchmarks aren't what customers rely on; its limits must be stated. *Domain 7, Unit Economics, Pricing and Growth (7.4 The Financial Model and the Company Story).* Re-read: [Key concepts](#key-concepts)

**8. B.** The moat is what makes long customer lives believable. (A) another industry's average says nothing about this startup's moat; (C) the pipeline says nothing about how long customers stay; (D) one contract isn't how long customers stay on average. *Domain 3, Market Entry and Defensibility (3.2 The Moat).* Re-read: [Key concepts](#key-concepts)

**9. A.** Assumptions come from evidence, with sensitivity. (B) it isn't supported by evidence; (C) shifting the start doesn't make the growth rate evidence-based; (D) a footnote doesn't fix an unsupported number. *Domain 7, Unit Economics, Pricing and Growth (7.4 The Financial Model and the Company Story).* Re-read: [Key concepts](#key-concepts)

**10. C.** Costs and prices, then break-even and runway, then build or rent, then the funding choice. (A) funding before runway is known decides blind; (B) choosing funding before the numbers decides blind; (D) break-even needs the costs first. *Domain 7, Unit Economics, Pricing and Growth (7.4 The Financial Model and the Company Story).* Re-read: [Key concepts](#key-concepts)

**11. B.** Each round dilutes what is left: 100 × 0.8 × 0.75 = 60 percent. (A) subtracting both percentages ignores that the second round dilutes the first investors too; (C) it applies the 20 percent round twice; (D) it counts only the second round. *Domain 7, Unit Economics, Pricing and Growth (7.4 The Financial Model and the Company Story).* Re-read: [What you will build](#what-you-will-build)

**12. C.** Services pay soonest, recurring revenue builds as customers stay, and training follows deployments. (A) recurring revenue needs customers who have stayed; (B) training needs deployments to teach from; (D) they pay at different times, whatever the pricing. *Domain 7, Unit Economics, Pricing and Growth (7.4 The Financial Model and the Company Story).* Re-read: [The three earning routes](#the-three-earning-routes)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the academy repo.

- [ ] Your fork is synced with the academy repo
- [ ] This step's work is committed in `venture/`, with your notes in `step-49-the-financial-model/NOTES.md`
- [ ] No secrets, no real person's personal details and no customer data are committed
- [ ] A tested twelve-month model with break-even and runway, every assumption labelled
- [ ] `fleet-and-price.md` with build or rent decided by your numbers
- [ ] `plan.md` with three scenarios, the three earning routes and their timing, and the bootstrapping or raising decision
- [ ] `raising.md` with the milestone money would buy, cap tables before and after one round and two more, and the signs you shouldn't raise, from labelled assumptions
- [ ] `reference-worker.md` states the reference worker's limits plainly
- [ ] `NOTES.md` starts with your "Done when" sentence, and records what you did, your Gilsdorf grades with their evidence, and what you would do differently
- [ ] **Practice questions:** your score out of ten and the domains of any misses are in `NOTES.md`, from answering the ten questions on your own before opening the answers
- [ ] **Decision log:** this step's main decision is in `venture/docs/decision-log.md`, with the options you weighed and who decided it; the step's main decision is yours, made before your AI argued the other side
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-49-done` and pushed

## References

- [37.6 A fleet and its price](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/a-fleet-and-its-price/)
- [37.9 The First Reference Worker](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/the-first-reference-worker/)
- [The numbers and the risks](https://agentfactory.panaversity.org/from-skills-to-income/the-numbers-and-the-risks/)

---

← [Step 48: Build Go-to-Market](../step-48-build-go-to-market/) · [Roadmap](../README.md#roadmap) · [Step 50: The Company Story](../step-50-the-company-story/) →
