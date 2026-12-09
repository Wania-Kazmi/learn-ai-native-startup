# Step 27: The PMF Verdict

This is the MVP stage's exit test. After at least three iteration cycles, you put your pilot's numbers against the targets you wrote in step 25: retention, revenue and referral. You run the Sean Ellis survey and report it with its sample size, and the effort test: are you still pushing every customer, or has the product started pulling? Claude makes the strongest case against your traction. If the numbers miss, you work through three diagnostic questions. Then you decide: **launch**, **adjust and run more cycles**, **pivot**, or **return to the Idea stage**. Every one of them can pass.

> 🚀 **For your venture:** if both pilot shops closed two months on time, one is paying and one referred a neighbour, you have signals. If one stopped answering after the first month, that is a signal too, and the honest verdict may be "adjust and run more cycles".

**Time:** about 6 hours, plus the defence.

## Learn first

- [*The Founder's Playbook*](https://claude.com/resources/guides/the-founders-playbook-building-an-ai-native-startup), the MVP stage: iterating toward evidence rather than completeness, and pivoting when the evidence demands it; and its exit criteria, the product-market fit signals of retention, revenue and referral.
- [36.8 Measuring improvement](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/measuring-improvement/). Reading your verified autonomy rate honestly.
- [The numbers and the risks](https://agentfactory.panaversity.org/from-skills-to-income/the-numbers-and-the-risks/). What the numbers must say before you grow.

## Why this step matters

The Launch stage spends money on growth. Growing a product that hasn't found its fit is the most expensive mistake a startup can make, because each new customer makes the problem bigger. A verdict written against targets you set before the pilot, with the case against it in the same document, is the cheapest protection there is.

## The three diagnostic questions

If the numbers miss, ask before you decide:

1. **Is one segment responding differently?** Maybe one kind of customer is pulling and the others aren't.
2. **Is it a positioning problem or a product problem?** Do they not understand what it does, or does it not do enough?
3. **What would have to be true** for the next cycles to reach the targets, and is that plausible?

## What you will learn

- Compare results with targets set in advance, without moving the targets
- Run and report the Sean Ellis test honestly, with its sample size
- Judge whether the product pushes or pulls
- Diagnose a miss before deciding
- Make and defend a decision from evidence

## What you will build

`venture/docs/pmf-verdict.md`:

1. **The numbers against the targets**: activation, Day 7 and Day 30 retention, revenue and referral, each against its step 25 target, with any false positive called out.
2. **The Sean Ellis result** with its sample size (a small sample is reported as small, not as a percentage alone).
3. **The effort test**: what you still do by hand to keep each customer, and whether it is shrinking.
4. **The verified autonomy rate** from the pilot, against the step 25 baseline.
5. **The case against**: Claude's strongest argument that you don't have fit, and your answer.
6. **The diagnosis**, if the numbers miss: the three questions answered.
7. **The decision**: launch, adjust and run more cycles, pivot, or return to the Idea stage, with what would reverse it.

Improved in Gilsdorf rounds, reviewed by a second AI, and defended in **Defence 4**.

## Key concepts

- **Product-market fit signals**: A named group that returns, pays or refers without being pushed.
- **Sample size**: How many people answered; it decides how much a percentage means.
- **Effort test**: Whether you are still pushing the product, or it has started pulling.
- **Moving the goalposts**: Changing a target after seeing the result. Not allowed here.

## Outline

1. Numbers against targets
2. The survey and its sample
3. Push or pull
4. The case against
5. If the numbers miss
6. The decision
7. Defence 4

## Prerequisites

- [Step 26](../step-26-first-users/), with at least three iteration cycles logged

## Build it with Claude Code or Codex

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** This is a milestone step: a second AI reviews the verdict before you decide.

> 🦄 **One human and AI: the three roles Claude Code or Codex plays in this step.** As your **co-founder**, it argues the verdict both ways. As your **developer**, it has no code to write in this step. As your **domain expert**, it checks whether the results would matter to a professional in the field. Its domain knowledge is a draft, not evidence: a qualified professional checks anything a customer relies on.

**1. Start a new session for this step.** Open your local `learn-ai-native-startup` folder in Claude Code (the **Code** tab of Claude Desktop) or in Codex (the Codex app), start a new session for step 27, and write your "Done when" sentence at the top of `step-27-the-pmf-verdict/NOTES.md`.

```text
You are my co-founder for this step. Read AGENTS.md, step-27-the-pmf-verdict/README.md, venture/CLAUDE.md, venture/product/CLAUDE.md and my NOTES.md from the previous step. Tell me in a few lines what this step asks of me and of you, what you need from me first, and which commands you will need my permission to run. Don't change any files yet.
```

**2. Gather the numbers.** Send the Sean Ellis survey to every pilot user who has completed two jobs, then run the weekly report for the whole pilot.

```text
Read venture/docs/metrics.md (with its date), the pilot's weekly reports, the survey answers (anonymized) and venture/evidence/pilots/. Create venture/docs/pmf-verdict.md with sections 1 to 4 from this step's README. Compare each number with its target exactly as written in metrics.md; don't reinterpret a target. Report the survey with its sample size, and call out any false positive described in metrics.md.
```

**3. Hear the case against.**

```text
Make the strongest case that my product does not have product-market fit, from my evidence only, as a sceptical investor would. Then, if any number missed its target, help me answer the three diagnostic questions from this step's README in section 6, with evidence. Add your case to section 5 and help me write an honest answer.
```

**4. Decide and improve.** Write the decision yourself in section 7, with what would reverse it. Then:

```text
Grade pmf-verdict.md out of 10 in three areas: the numbers are real and against targets set in advance, the case against is weighed fairly, and the decision follows from the evidence. Give evidence for each grade and improve it for at most three rounds. Don't change my decision; tell me plainly if you think it doesn't follow.
```

**5. A second opinion.** Give the verdict and the anonymized evidence to a second AI, as the [method](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step) describes, without Claude's grades. Paste its review back and let Claude weigh it.

**6. Record Defence 4.** Up to five minutes (see [SUBMITTING.md, section 10](../SUBMITTING.md#10-defend-your-project)): the numbers against the targets, your decision, the strongest argument against it, and one thing you changed because of it. Put the link at the top of `NOTES.md`.

**7. Talk it through with your co-founder.** Argue the other verdict. Claude Code or Codex is your co-founder: it asks, challenges and proposes, and you decide.

```text
Argue for the opposite of the verdict I'm leaning towards, with our own evidence, as strongly as you can. Then tell me which number in metrics.md would have to change for you to agree with me, and whether you think I'm deciding from evidence or from hope. Ask one question at a time, say plainly when you disagree, and don't change any files unless I ask you to. Record any decision we make in venture/docs/decision-log.md.
```

**8. Improve, check and commit.** Paste the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step) and let Claude improve the work in rounds. Then, in GitHub Desktop, read the whole diff (no secrets, no personal details, no customer data), commit it as `step-27: <what you did>`, tag it `step-27-done` in **History**, and click **Push origin**. Make sure the defence link is at the top of `NOTES.md` before you tag.

## Testing targets

- Every number is compared with a target committed before the pilot
- The decision states what would reverse it

## Practice questions

> 📝 **Practice in the PCSF-F style.** Eleven questions written like the exam's: most are short scenarios about another startup at a moment of decision, and some show an exhibit, ask for a calculation or ask for the right order. Each says how many answers to choose. Answer on your own, without AI, in under two minutes each, then check all eleven against the answers at the end. They were written for this academy, not taken from the exam, and they aren't graded. Record your score and the domains of your misses in `NOTES.md` ([step 52](../step-52-know-the-exam/) brings the scores together), and for every miss re-read the section the answer names. The [PCSF-F exam guide](../docs/pcsf-f-exam-guide.md) explains the domains.

**1.** A founder's step 25 target was 60 percent Day 30 retention. The pilot reached 45 percent. The founder now says 40 percent was "always the real bar". What is this? *Choose one.*

- **A.** A pivot, which is an honest exit if argued from evidence
- **B.** Moving the goalposts, which the verdict doesn't allow
- **C.** A sensitivity analysis, which is part of a normal verdict
- **D.** A reasonable update: the founder has learned more since launch

**2.** Which TWO count as product-market fit signals? *Choose two.*

- **A.** Sign-ups that doubled after a newsletter mentioned the product
- **B.** An expert's written review calling the product the best in its field
- **C.** A named group of customers who return each week without reminders
- **D.** Customers who pay the full price after the pilot ends

**3.** What does the effort test ask? *Choose one.*

- **A.** Whether the founder still pushes every customer, or the product pulls
- **B.** Whether the product needs much effort from customers to set it up
- **C.** How much effort the worker saves each customer per week, in hours
- **D.** Whether the team could keep up the pilot's pace of releases after launch

**4.** Retention, revenue and referral all miss their targets. What should the founder do before deciding? *Choose one.*

- **A.** Decide to launch anyway; missing targets in a first pilot is quite normal
- **B.** Run the same pilot again with the same customers, unchanged, to confirm the result
- **C.** Ask the agent to rewrite the targets so that they match what the pilot achieved
- **D.** Use the diagnostic questions to find whether the problem, product or buyer is wrong

**5.** Why does the academy have the coding agent make the strongest case against the founder's traction? *Choose one.*

- **A.** To give investors a balanced view in the founder's memo
- **B.** To test the evidence before deciding, while changing course is still cheap
- **C.** To lower the founder's confidence a little, so they don't launch too early
- **D.** To find the customers at risk of leaving, so the founder can call them first

**6.** Exhibit: pilot results against targets.

| Measure | Target | Result |
| --- | --- | --- |
| Day 30 retention | 60% | 72% (13 of 18) |
| Paying after pilot | 2 companies | 1 company |
| Referral | 1 | 2 |

What is the most defensible verdict? *Choose one.*

- **A.** Adjust and run more cycles: retention and referral are strong, payment fell short
- **B.** Launch: two of the three targets were beaten clearly and by a wide margin
- **C.** Return to the Idea stage; the pilot was too small to show anything at all
- **D.** Pivot: one of the three targets was missed, which shows the fit is weak

**7.** Which verdicts can pass the MVP gate? *Choose one.*

- **A.** Any verdict at all, as long as the founder records it in the decision log
- **B.** Only launch or adjust; a pivot means the MVP has already failed the gate
- **C.** Launch, adjust, pivot or return to the Idea stage, each argued from evidence
- **D.** Only launch: the gate exists to approve the product for a public launch

**8.** A Sean Ellis survey of six users shows four "very disappointed". The founder writes "67 percent very disappointed: product-market fit confirmed." What is wrong? *Choose one.*

- **A.** 67 percent is below the 70 percent mark the survey requires
- **B.** The survey should only be sent to users who pay
- **C.** Nothing; the survey is the standard test of fit
- **D.** It hides a sample of six and treats one signal as proof

**9.** A founder's pilot customers pay but say they would switch to a cheaper rival tomorrow. What should the verdict note? *Choose one.*

- **A.** That loyalty can be fixed after launch with a discount for annual plans
- **B.** That payment proves fit, and talk of switching is normal negotiating
- **C.** Payment is a signal, but weak loyalty is a risk to test before launch
- **D.** That the price must be cut below the rival's at once

**10.** Put these in order for the verdict: (1) decide launch, adjust, pivot or go back; (2) compare the numbers with the step 25 targets; (3) hear the strongest case against the traction; (4) run the diagnostic questions if targets were missed. *Choose one.*

- **A.** 2, 1, 4, 3
- **B.** 2, 4, 3, 1
- **C.** 1, 2, 3, 4
- **D.** 3, 1, 2, 4

**11.** Which observation shows a product starting to pull rather than being pushed? *Choose one.*

- **A.** The founder still reminds each pilot customer every week to upload their documents
- **B.** Customers start jobs without being asked, and one asks to add a colleague's company
- **C.** Pilot customers reply politely to every check-in and say the product looks promising
- **D.** Usage rises in the week after each email from the founder, then falls back again

### Answers

<details>
<summary>Open the answers only after you have answered all eleven</summary>

**1. B.** Targets set before launch stand; changing them after the result defeats them. (A) a pivot changes the product or market, not the target; (C) sensitivity is for models, not pass marks; (D) learning changes next steps, not the bar for this verdict. *Domain 6, Product-Market Fit (6.2 Pilots and the Product-Market Fit Verdict).* Re-read: [Key concepts](#key-concepts)

**2. C, D.** Returning without being pushed is a signal. Paying at full price is a strong signal. (A) attention and sign-ups aren't use or payment; (B) praise, however expert, isn't customers using and paying. *Domain 6, Product-Market Fit (6.2 Pilots and the Product-Market Fit Verdict).* Re-read: [Key concepts](#key-concepts)

**3. A.** Pull without pushing is a sign of fit. (B) setup effort matters, but it isn't the test; (C) time saved is value, but the test asks whether the founder still pushes or the product pulls; (D) release pace isn't the test; pull without pushing is. *Domain 6, Product-Market Fit (6.2 Pilots and the Product-Market Fit Verdict).* Re-read: [Key concepts](#key-concepts)

**4. D.** The diagnostics show which part to change. (A) launching on missed targets ignores the evidence; (B) repeating it unchanged won't explain the miss; (C) that is moving the goalposts. *Domain 6, Product-Market Fit (6.2 Pilots and the Product-Market Fit Verdict).* Re-read: [Key concepts](#key-concepts)

**5. B.** The strongest objection, heard early, keeps the verdict honest. (A) the case is for the founder's decision; (C) the aim is honest evidence, not low confidence; (D) the case tests the evidence for the decision; it isn't a customer list. *Domain 6, Product-Market Fit (6.2 Pilots and the Product-Market Fit Verdict).* Re-read: [Key concepts](#key-concepts)

**6. A.** A mixed result supports more cycles aimed at the weak measure. (B) payment is the measure that makes it a business; (C) the sample is small, but the evidence points to adjusting; (D) one miss with strong retention doesn't justify a pivot. *Domain 6, Product-Market Fit (6.2 Pilots and the Product-Market Fit Verdict).* Re-read: [Key concepts](#key-concepts)

**7. C.** Every honest verdict passes; the evidence and its honesty are graded. (A) a verdict must be argued from evidence, not merely recorded; (B) a pivot argued from evidence is a valid verdict; (D) the gate can send the founder back, not only forward. *Domain 6, Product-Market Fit (6.2 Pilots and the Product-Market Fit Verdict).* Re-read: [Key concepts](#key-concepts)

**8. D.** Report the sample size and weigh it with retention and payment. (A) the common signal is 40 percent; (B) paying users are one group; the problem is the claim; (C) it is one signal, not proof. *Domain 6, Product-Market Fit (6.2 Pilots and the Product-Market Fit Verdict).* Re-read: [Key concepts](#key-concepts)

**9. C.** Signals and risks are weighed together. (A) a discount may help, but the risk must be tested before launch, not assumed fixed; (B) it may be negotiating, but weak loyalty is a risk to test, not explain away; (D) a price cut is one option, not the verdict. *Domain 6, Product-Market Fit (6.2 Pilots and the Product-Market Fit Verdict).* Re-read: [Key concepts](#key-concepts)

**10. B.** Compare with targets, diagnose misses, hear the case against, then decide. (A) deciding before the diagnosis skips what it would show; (C) deciding first makes the rest a formality; (D) deciding before comparing with targets ignores them. *Domain 6, Product-Market Fit (6.2 Pilots and the Product-Market Fit Verdict).* Re-read: [Key concepts](#key-concepts)

**11. B.** Pull is customers acting without being chased. (A) weekly reminders are push; (C) polite replies are opinions, not behaviour; (D) usage that follows the founder's emails is push. *Domain 6, Product-Market Fit (6.2 Pilots and the Product-Market Fit Verdict).* Re-read: [What you will build](#what-you-will-build)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the academy repo.

- [ ] Your fork is synced with the academy repo
- [ ] This step's work is committed in `venture/`, with your notes in `step-27-the-pmf-verdict/NOTES.md`
- [ ] No secrets, no real person's personal details and no customer data are committed
- [ ] `pmf-verdict.md` has all seven sections, with each number against its step 25 target
- [ ] The Sean Ellis result is reported with its sample size
- [ ] The case against is in the document, with your answer, and a second AI reviewed it
- [ ] The decision follows from the evidence and says what would reverse it; if you adjust, pivot or go back, `NOTES.md` says how you continue
- [ ] Defence 4 recorded and linked at the top of `NOTES.md`
- [ ] `NOTES.md` starts with your "Done when" sentence, and records what you did, your Gilsdorf grades with their evidence, and what you would do differently
- [ ] **Practice questions:** your score out of ten and the domains of any misses are in `NOTES.md`, from answering the ten questions on your own before opening the answers
- [ ] **Decision log:** this step's main decision is in `venture/docs/decision-log.md`, with the options you weighed and who decided it; the step's main decision is yours, made before your AI argued the other side
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-27-done` and pushed

## References

- [*The Founder's Playbook*](https://claude.com/resources/guides/the-founders-playbook-building-an-ai-native-startup)
- [36.8 Measuring improvement](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/measuring-improvement/)

---

← [Step 26: First Users](../step-26-first-users/) · [Roadmap](../README.md#roadmap) · [Step 28: Pay Down the Debt](../step-28-pay-down-the-debt/) →
