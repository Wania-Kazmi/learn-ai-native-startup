# Step 50: The Company Story

Everything you have built is evidence. In this step you turn it into the story of your company, for the people who will decide its future: customers, partners, investors and future colleagues. You write a case study of your first client, with their written permission; an investor or partner memo built only from your own evidence, improved in Gilsdorf rounds and reviewed by a second AI; a data room; and a portfolio a stranger can check. And you choose where to go next.

> 🚀 **For your venture:** "A three-shop retailer used to close its books six weeks late; with Ledger Desk it closes by the fifth working day, signed by a qualified accountant, for less than its part-time bookkeeper cost." That sentence, with the client's permission and the numbers behind it, is worth more than any pitch deck.

**Time:** about 10 hours.

## Learn first

- [Sell the work, not the software](https://agentfactory.panaversity.org/from-skills-to-income/sell-the-work-not-the-software/) and [Starting an AI-native services firm](https://agentfactory.panaversity.org/from-skills-to-income/starting-an-ai-native-services-firm/). The story an AI-native services firm tells.
- [From Skills to Income](https://agentfactory.panaversity.org/from-skills-to-income/overview/). Where your skills, product and company lead next.
- [*The Founder's Playbook*](https://claude.com/resources/guides/the-founders-playbook-building-an-ai-native-startup), its closing section on how a founder's job changes as the company grows, and its resources.

## Why this step matters

A founder is always telling the company's story: to the next customer, a partner, an investor, a first hire. A story built only from evidence you can show is persuasive and safe. A story that runs ahead of the evidence wins a meeting and loses the relationship. Building it from your own files, with a second AI checking every claim, keeps you on the right side of that line.

## The trap to avoid

Claims your evidence doesn't support. Under pressure to impress, numbers round up, pilots become customers, and "a shop said it would pay" becomes revenue. Every claim in this step links to its evidence, and Claude and a second AI check each link.

## What you will learn

- Write a case study a client approves
- Write an investor or partner memo only from your own evidence
- Build a data room someone else can navigate
- Build a portfolio a stranger can check
- Choose your next step: programmes, incubators, partners or investors

## What you will build

In `venture/docs/story/`:

- `case-study.md`: your first client's problem, what you did, and the result in numbers, approved in writing by the client (a redacted approval in `venture/evidence/`). If they won't be named, anonymize it and say so.
- `memo.md`: a two-page memo for an investor or partner (whichever you need next): the problem, the evidence, the product, the numbers (contribution, price, CAC, LTV, payback, runway), the moat, the team, and what you are asking for. Every claim links to its evidence. Improved in Dr. Gilsdorf rounds and reviewed by a second AI.
- `data-room.md`: an index of the documents an investor or enterprise buyer would ask for (the gate documents, metrics, contribution statements, the security pack, redacted contracts), with where each lives and who may see it. Sensitive originals stay outside the public repo.
- `portfolio.md`: what a stranger can check about you and the company: your certifications, the product (the directory listing or a demo link), the case study, a reference (by role, with permission), and your public work.
- `next.md`: where you go next (founder programmes, incubators, the startup programmes of the model providers, partners or investors), with why each fits, from their official pages.

## Key concepts

- **Case study**: A client's story with real numbers, approved by the client.
- **Memo**: A short written argument for your company, built from evidence.
- **Data room**: The organized set of documents a serious buyer or investor reviews.
- **Portfolio**: What a stranger can verify about you without taking your word.

## Outline

1. Your first client's story
2. A memo from evidence only
3. A second AI checks every claim
4. The data room
5. A portfolio a stranger can check
6. Where you go next

## Prerequisites

- [Step 49](../step-49-the-financial-model/)
- Your first client's agreement to a case study (or to an anonymized one)

## Build it with Claude Code or Codex

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** Every claim links to evidence; a claim with no evidence comes out.

> 🦄 **One human and AI: the three roles Claude Code or Codex plays in this step.** As your **co-founder**, it asks which claim you can't prove. As your **developer**, it assembles the data room from your evidence. As your **domain expert**, it checks that the case study reads true to a professional in the field. Its domain knowledge is a draft, not evidence: a qualified professional checks anything a customer relies on.

**1. Start a new session for this step.** Open your local `learn-ai-native-startup` folder in Claude Code (the **Code** tab of Claude Desktop) or in Codex (the Codex app), start a new session for step 50, and write your "Done when" sentence at the top of `step-50-the-company-story/NOTES.md`.

```text
You are my co-founder for this step. Read AGENTS.md, step-50-the-company-story/README.md, venture/CLAUDE.md, venture/product/CLAUDE.md and my NOTES.md from the previous step. Tell me in a few lines what this step asks of me and of you, what you need from me first, and which commands you will need my permission to run. Don't change any files yet.
```

**2. The case study.**

```text
From venture/evidence/pilots/, my contribution statements and the client's contract of success, draft venture/docs/story/case-study.md: the client's problem, what we did, and the result in numbers, each number linked to its evidence. Use roles, not names, until the client approves. Flag any claim the evidence doesn't fully support.
```

Send it to the client for written approval, and save a redacted copy of their approval.

**3. The memo, from evidence only.**

```text
Draft venture/docs/story/memo.md, two pages, for [an investor / a partner]: problem, evidence, product, numbers (contribution, price, CAC, LTV, payback, runway), moat, team and the ask. Every claim must link to a file in venture/docs/ or venture/evidence/. Then grade it out of 10 in three areas (every claim evidenced, clear to a stranger, persuasive without overstating) and improve it for at most three rounds. Remove anything you can't link to evidence.
```

Give the memo and the evidence it links to a second AI, as the [method](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step) describes, and ask it specifically to find claims the evidence doesn't support. Let Claude weigh its review.

**4. Data room, portfolio and next steps.**

```text
Draft venture/docs/story/data-room.md: an index of the documents an investor or enterprise buyer would ask for, where each lives, and who may see it, keeping sensitive originals outside the public repo. Then portfolio.md: what a stranger can verify about me and the company. Then next.md: founder programmes, incubators, model providers' startup programmes, partners or investors that fit my company, from their official pages (link each), with why each fits.
```

**5. Talk it through with your co-founder.** Hear your story as a sceptic. Claude Code or Codex is your co-founder: it asks, challenges and proposes, and you decide.

```text
Hear my pitch as a sceptical investor. After I paste it, ask me the three hardest questions you can, and for each answer tell me whether I backed it with evidence. Then list every claim in the memo that runs ahead of the evidence. Ask one question at a time, say plainly when you disagree, and don't change any files unless I ask you to. Record any decision we make in venture/docs/decision-log.md.
```

**6. Improve, check and commit.** Paste the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step) and let Claude improve the work in rounds. Then, in GitHub Desktop, read the whole diff (no secrets, no personal details, no customer data), commit it as `step-50: <what you did>`, tag it `step-50-done` in **History**, and click **Push origin**.

## Testing targets

- Every claim in the memo and the case study links to evidence
- The client approved the case study in writing

## Practice questions

> 📝 **Practice in the PCSF-F style.** Ten questions written like the exam's: most are short scenarios about another startup at a moment of decision, and some show an exhibit, ask for a calculation or ask for the right order. Each says how many answers to choose. Answer on your own, without AI, in under two minutes each, then check all ten against the answers at the end. They were written for this academy, not taken from the exam, and they aren't graded. Record your score and the domains of your misses in `NOTES.md` ([step 52](../step-52-know-the-exam/) brings the scores together), and for every miss re-read the section the answer names. The [PCSF-F exam guide](../docs/pcsf-f-exam-guide.md) explains the domains.

**1.** A founder's investor memo says "we have five customers". Two are paying, two are in free pilots and one signed a letter of intent. What should the memo say? *Choose one.*

- **A.** "Five customers": pilots and letters of intent usually convert
- **B.** Exactly that: two paying, two pilots and one letter of intent, each linked
- **C.** "Five customers, two paying", which mentions the pilots without listing them
- **D.** "Two customers", leaving out the pilots and the letter of intent to be safe

**2.** A founder wants to publish a case study of their first client. What must they have? *Choose one.*

- **A.** The client's written permission to the case study and its numbers
- **B.** The coding agent's check that all the numbers in it look reasonable
- **C.** A verbal yes from the client's staff on a call
- **D.** A screenshot of the client's dashboard, with the figures blurred

**3.** Which TWO make a data room useful? *Choose two.*

- **A.** Samples of customers' raw data, to prove they exist
- **B.** The founder's personal financial and tax records
- **C.** An organized set of the documents a serious buyer reviews
- **D.** Every claim in the memo traceable to a document in it

**4.** The memo goes through Gilsdorf rounds and a second AI's review. What should the second AI check? *Choose one.*

- **A.** That the memo is shorter than two pages
- **B.** That the memo is as persuasive as possible
- **C.** That the grade from the first AI was high enough to submit
- **D.** That each claim links to evidence and isn't overstated

**5.** A founder writes the moat section of the investor memo. Which claim is in the form the academy asks for? *Choose one.*

- **A.** "Our moat is our features: we have 40 and rivals have 25"
- **B.** "Rival workers fail 41 of our 60 edge cases" (suite results linked)
- **C.** "Customers love us and will never leave" (team survey linked)
- **D.** "Our moat is our AI, which is smarter than rivals'" (no link)

**6.** Exhibit: a claim and its link in a memo.

| Claim | Link |
| --- | --- |
| "Customers cut their close from 10 days to 3" | Pilot report: one customer, from 10 to 5 days |

What should the founder do? *Choose one.*

- **A.** Keep the claim; other customers probably did even better
- **B.** Keep the claim, and add the pilot report as one of several sources
- **C.** Change the claim to what the evidence shows: one customer, 10 to 5 days
- **D.** Claim "up to 70 percent faster", which covers the best case

**7.** The company story says the startup will "pivot to independence next quarter". Its own pivot triggers are mostly far from their thresholds. What should change? *Choose one.*

- **A.** Say where each trigger stands, and that staying in the middle is today's choice
- **B.** Keep the claim: investors prefer an ambitious independence story
- **C.** Lower the thresholds until the triggers are met, so the claim is true
- **D.** Remove the pivot triggers from the data room, so investors don't compare the two

**8.** A founder is tempted to call a paid pilot "revenue". What does the academy say? *Choose one.*

- **A.** Leave it out entirely; pilots aren't real money
- **B.** Calling it revenue is fine if the pilot is likely to convert
- **C.** Calling it revenue is fine: money came in
- **D.** Say what it is: a paid pilot, with its amount and terms

**9.** At the end of the story step, the founder chooses where to go next. What should the choice rest on? *Choose one.*

- **A.** The evidence: what worked, what didn't, and what the numbers support
- **B.** Whichever path the coding agent recommends after reading the evidence
- **C.** Whichever path keeps the most options open for later
- **D.** Whichever path will make the most exciting story for the judges at Demo Day

**10.** Put these in order: (1) assemble the data room index from the finished memo and case study; (2) write the case study with the client's permission; (3) write the memo, every claim linked; (4) improve the memo in Gilsdorf rounds and a second AI's review. *Choose one.*

- **A.** 1, 3, 2, 4
- **B.** 2, 3, 4, 1
- **C.** 3, 4, 2, 1
- **D.** 4, 3, 2, 1

### Answers

<details>
<summary>Open the answers only after you have answered all ten</summary>

**1. B.** Every claim links to evidence, without rounding up. (A) it overstates the evidence; (C) it still calls pilots and a letter customers; (D) it hides real evidence. *Domain 7, Unit Economics, Pricing and Growth (7.4 The Financial Model and the Company Story).* Re-read: [Key concepts](#key-concepts)

**2. A.** Case studies are approved by the client. (B) a check isn't permission; (C) verbal agreement isn't written permission; (D) blurring isn't permission, and the client's numbers still need approval. *Domain 5, Trust: Security, Compliance and Honest Evidence (5.3 Real People, Privacy and Honest Evidence).* Re-read: [Key concepts](#key-concepts)

**3. C, D.** It saves their time and shows the company is run well. Claims are backed by evidence. (A) customer data never goes in; (B) personal records don't belong. *Domain 7, Unit Economics, Pricing and Growth (7.4 The Financial Model and the Company Story).* Re-read: [Key concepts](#key-concepts)

**4. D.** The review checks claims against evidence. (A) length isn't evidence; (B) persuasion without evidence is the trap; (C) the review is independent. *Domain 7, Unit Economics, Pricing and Growth (7.4 The Financial Model and the Company Story).* Re-read: [Key concepts](#key-concepts)

**5. B.** Every moat claim links its evidence. (A) features can be copied; (C) the team's belief isn't evidence; (D) an unlinked claim isn't evidence. *Domain 3, Market Entry and Defensibility (3.2 The Moat).* Re-read: [Key concepts](#key-concepts)

**6. C.** Claims match their evidence. (A) "probably" isn't evidence; (B) the linked source contradicts the claim; adding sources doesn't fix that; (D) "up to" still overstates what one customer showed. *Domain 7, Unit Economics, Pricing and Growth (7.4 The Financial Model and the Company Story).* Re-read: [Key concepts](#key-concepts)

**7. A.** The story tells the truth the evidence supports; the pivot is optional. (B) claims must match the evidence; (C) moving thresholds to fit a story is moving the goalposts; (D) hiding evidence breaks the data room's purpose. *Domain 3, Market Entry and Defensibility (3.1 Market Entry with the PPP Strategy).* Re-read: [Key concepts](#key-concepts)

**8. D.** Precise words for evidence. (A) a paid pilot is real evidence; (B) likely isn't done; (C) the terms differ from recurring revenue. *Domain 7, Unit Economics, Pricing and Growth (7.4 The Financial Model and the Company Story).* Re-read: [Key concepts](#key-concepts)

**9. A.** The next move follows the evidence. (B) the founder decides; (C) keeping options open isn't evidence about what worked; (D) excitement isn't evidence. *Domain 7, Unit Economics, Pricing and Growth (7.4 The Financial Model and the Company Story).* Re-read: [Key concepts](#key-concepts)

**10. B.** Case study, memo, review, then the room that backs it all. (A) the room is assembled before the case study it should hold; (C) the memo is written before its main evidence; (D) a memo can't be reviewed before it is written. *Domain 7, Unit Economics, Pricing and Growth (7.4 The Financial Model and the Company Story).* Re-read: [Key concepts](#key-concepts)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the academy repo.

- [ ] Your fork is synced with the academy repo
- [ ] This step's work is committed in `venture/`, with your notes in `step-50-the-company-story/NOTES.md`
- [ ] No secrets, no real person's personal details and no customer data are committed
- [ ] `case-study.md`, approved by the client in writing (redacted approval in `venture/evidence/`), or anonymized and said so
- [ ] `memo.md` with every claim linked to evidence, improved in Gilsdorf rounds and reviewed by a second AI for unsupported claims
- [ ] `data-room.md` and `portfolio.md`, with sensitive originals kept outside the public repo
- [ ] `next.md` names where you go next and why
- [ ] `NOTES.md` starts with your "Done when" sentence, and records what you did, your Gilsdorf grades with their evidence, and what you would do differently
- [ ] **Practice questions:** your score out of ten and the domains of any misses are in `NOTES.md`, from answering the ten questions on your own before opening the answers
- [ ] **Decision log:** this step's main decision is in `venture/docs/decision-log.md`, with the options you weighed and who decided it; the step's main decision is yours, made before your AI argued the other side
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-50-done` and pushed

## References

- [Sell the work, not the software](https://agentfactory.panaversity.org/from-skills-to-income/sell-the-work-not-the-software/)
- [From Skills to Income](https://agentfactory.panaversity.org/from-skills-to-income/overview/)
- [*The Founder's Playbook*](https://claude.com/resources/guides/the-founders-playbook-building-an-ai-native-startup)

---

← [Step 49: The Financial Model](../step-49-the-financial-model/) · [Roadmap](../README.md#roadmap) · [Step 51: Capstone, Demo Day](../step-51-capstone-demo-day/) →
