# Step 48: Build Go-to-Market

One working channel got you through the Launch stage. Scaling needs a go-to-market function: knowing your segments, saying the right thing to each audience, selling the same way every time, and a pipeline that keeps running when you are busy. In this step you build it, with Claude doing much of the recurring work on a schedule, measured against the channel from step 41.

> 🚀 **For your venture:** Ledger Desk now sells to three segments (independent retailers, small service businesses, and accounting firms that resell it), each with its own message, its own proof and its own path to a signed order form.

**Time:** about 10 hours.

## Learn first

- [*The Founder's Playbook*](https://claude.com/resources/guides/the-founders-playbook-building-an-ai-native-startup), the Scale stage: building a real go-to-market function, and why founders find it hard.
- [Two ways customers use your product](https://agentfactory.panaversity.org/from-skills-to-income/two-ways-customers-use-your-product/). Direct customers, and customers who reach you through their AI app.
- [docs/privacy-and-evidence.md](../docs/privacy-and-evidence.md). Prospect lists, contact details and case results stay out of Git, and companies are named only with written permission. Follow the rules on unsolicited messages where you and your prospects live.

## Why this step matters

Founder-led selling works until the founder is the limit. A go-to-market function written down (who you sell to, what you say, how a deal moves, what you measure) is what lets a first salesperson, a partner, or a scheduled worker sell as well as you do. It is also what investors look at when they ask how you will grow.

## The trap to avoid

Expanding before you are ready. A channel that worked for one segment tempts you to open five more at once, with five messages and no proof for any of them. The playbook warns against this at Launch, and it gets more expensive at Scale. Add a segment only when you have its proof, its message and its numbers, and let each new channel beat the step 41 baseline before it gets more money or time. Automation makes the same mistake faster, so every message to a real person is still approved by a person.

## What you will learn

- Define market segments from your own customer data
- Write a message for each audience: buyers, users, partners and investors
- Set a brand voice that Claude and new people can follow
- Write a sales playbook from first contact to signed order form
- Run a content and outbound pipeline on a schedule, and report on it

## What you will build

In `venture/docs/gtm/`:

- `segments.md`: your segments from customer and pipeline data, each with its size, its buyer, its proof (anonymized case results) and its contribution.
- `messages.md`: for buyers, users, partners and investors in each segment, the problem in their words, the result you deliver, the proof and the next step.
- `brand-voice.md`: how the company sounds, with examples of right and wrong, written so Claude can follow it (make it a skill in `venture/skills/`).
- `sales-playbook.md`: each stage from first contact to signed order form, its exit criteria, the materials used, and the objections you hear with your answers.
- A content and outbound pipeline: content drafted by Claude in the brand voice and approved by you, outbound from step 41 extended to each segment, run on a schedule, with every message to a real person approved before it is sent.
- `pipeline-report.md`: a weekly report of the pipeline by segment and stage, and CAC by channel against step 41.

## Key concepts

- **Go-to-market**: How a company finds, wins and keeps customers, written down and repeatable.
- **Segment**: A group of customers with the same problem, buyer and proof.
- **Message**: What you say to one audience in one segment.
- **Brand voice**: How the company sounds, in a form others can follow.
- **Pipeline**: Deals in progress, by stage.

## Outline

1. Segments from your own data
2. A message for each audience
3. A brand voice others can follow
4. The sales playbook
5. A pipeline that runs on schedule
6. Measured against your channel

## Prerequisites

- [Step 47](../step-47-enterprise-ready/)

## Build it with Claude Code or Codex

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** Content and messages go out only after you approve them.

> 🦄 **One human and AI: the three roles Claude Code or Codex plays in this step.** As your **co-founder**, it challenges each message as a sceptical buyer. As your **developer**, it builds the pipeline on a schedule. As your **domain expert**, it writes messages in the words your buyers use, for your expert to check. Its domain knowledge is a draft, not evidence: a qualified professional checks anything a customer relies on.

**1. Start a new session for this step.** Open your local `learn-ai-native-startup` folder in Claude Code (the **Code** tab of Claude Desktop) or in Codex (the Codex app), start a new session for step 48, and write your "Done when" sentence at the top of `step-48-build-go-to-market/NOTES.md`.

```text
You are my co-founder for this step. Read AGENTS.md, step-48-build-go-to-market/README.md, venture/CLAUDE.md, venture/product/CLAUDE.md and my NOTES.md from the previous step. Tell me in a few lines what this step asks of me and of you, what you need from me first, and which commands you will need my permission to run. Don't change any files yet.
```

**2. Segments and messages.**

```text
From my customer and pipeline data (aggregated, no names) and venture/docs/unit-economics.md, help me define two or three segments in venture/docs/gtm/segments.md, each with size, buyer, proof and contribution. Then draft messages.md: for buyers, users, partners and investors in each segment, the problem in their words (quote anonymized interview lines), the result, the proof and the next step. Flag any claim we can't prove.
```

**3. Voice and playbook.**

```text
From my best existing writing (the security page, the case results, my emails, anonymized), draft brand-voice.md with rules and right and wrong examples, and turn it into a skill in venture/skills/brand-voice/. Then draft sales-playbook.md from my pilots and step 41 funnel: each stage, its exit criteria, materials and the objections we hear with our answers.
```

**4. The pipeline on a schedule.**

```text
Extend the step 41 outreach to each segment, and add a content pipeline: each week, Claude drafts content in the brand voice from our real results, and I approve before anything is published or sent. Then build a weekly pipeline report by segment and stage, with CAC by channel compared with step 41. Run it once and show me.
```

**5. Talk it through with your co-founder.** Hand the playbook to a first salesperson. Claude Code or Codex is your co-founder: it asks, challenges and proposes, and you decide.

```text
Play our first salesperson on their first day, with only our go-to-market documents. Ask me the questions you would need answered to sell well, and tell me which of them the documents should have answered. Ask one question at a time, say plainly when you disagree, and don't change any files unless I ask you to. Record any decision we make in venture/docs/decision-log.md.
```

**6. Improve, check and commit.** Paste the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step) and let Claude improve the work in rounds. Then, in GitHub Desktop, read the whole diff (no secrets, no personal details, no customer data), commit it as `step-48: <what you did>`, tag it `step-48-done` in **History**, and click **Push origin**.

## Testing targets

- Every claim in the messages has proof, or is flagged
- The pipeline report runs on schedule

## Practice questions

> 📝 **Practice in the PCSF-F style.** Eleven questions written like the exam's: most are short scenarios about another startup at a moment of decision, and some show an exhibit, ask for a calculation or ask for the right order. Each says how many answers to choose. Answer on your own, without AI, in under two minutes each, then check all eleven against the answers at the end. They were written for this academy, not taken from the exam, and they aren't graded. Record your score and the domains of your misses in `NOTES.md` ([step 52](../step-52-know-the-exam/) brings the scores together), and for every miss re-read the section the answer names. The [PCSF-F exam guide](../docs/pcsf-f-exam-guide.md) explains the domains.

**1.** A channel works for independent shops. A founder wants to add hotels, restaurants and clinics next month. What does the academy advise? *Choose one.*

- **A.** Add all three, but spend less on each, so the total cost stays the same as now
- **B.** Add whichever segment has the biggest market size, and work out the message later
- **C.** Add all three; one channel has proven the product works for every business
- **D.** Add a segment only with its own proof, message and numbers, beating the step 41 baseline

**2.** Which TWO belong in a go-to-market function? *Choose two.*

- **A.** Segments, each with its problem, buyer and proof
- **B.** A rule that the founder personally closes every deal
- **C.** A repeatable sales playbook and a pipeline that runs on schedule
- **D.** A different product for each segment, built by separate teams

**3.** The coding agent drafts outreach for a new segment on a schedule. What must happen before messages reach real people? *Choose one.*

- **A.** The agent sends them once a sample of ten has been approved
- **B.** A person approves every message to a real person
- **C.** The agent checks them against the brand voice guide and sends them if they pass
- **D.** The messages are sent to a small test group of real people without review first

**4.** A founder expands into a new segment. Which go-to-market choice also deepens the moat? *Choose one.*

- **A.** Copying the previous segment's message word for word to save time
- **B.** Adding a feature the new segment asked for that every rival already has
- **C.** Offering the new segment a lower price than any rival can match
- **D.** Building the segment's own edge cases into the suite as deals come in

**5.** Exhibit: two segments after a quarter.

| Segment | Deals in pipeline | Won | CAC | Baseline CAC (step 41) |
| --- | --- | --- | --- | --- |
| Independent shops | 30 | 8 | $350 | $410 |
| Hotels | 12 | 1 | $1,900 | $410 |

What does the evidence support? *Choose one.*

- **A.** Keep growing shops; rethink the hotel message or offer before more spend
- **B.** Move all spending to hotels: hotel deals are probably larger contracts
- **C.** Treat both alike for now; a quarter is too short to compare segments
- **D.** Stop selling to shops: their pipeline is already full

**6.** A startup's marketplace channel works well for firms on one vendor. The founder wants to reach firms on a second vendor. What does the PPP strategy suggest? *Choose one.*

- **A.** Wait until the first vendor buys the second, so both share one API
- **B.** Add an adapter behind the same port that passes the same contract tests
- **C.** Ask those firms to switch to the first vendor, so one adapter covers them all
- **D.** Build a separate product for the second vendor's firms, with its own rules

**7.** A founder writes different messages for owners, accountants and staff in the same segment. Why? *Choose one.*

- **A.** So the founder can test which audience replies fastest
- **B.** So the messages avoid looking like mass email to spam filters
- **C.** Each audience has a different problem and reason to care
- **D.** So each message can be shorter and cover a single feature

**8.** A new channel's CAC is worse than the step 41 channel after two months. What should happen? *Choose one.*

- **A.** The baseline is lowered so the new channel passes
- **B.** It gets no more money or time until it beats the baseline
- **C.** It gets two more months; new channels start slowly
- **D.** The old channel is stopped to focus on the new one fully

**9.** Which work in go-to-market can run on a schedule without the founder? *Choose one.*

- **A.** Setting prices for new segments from competitors' price pages
- **B.** Choosing which segment to enter next, worked out from the weekly pipeline data
- **C.** Signing contracts with new customers once they accept a quote
- **D.** Drafting follow-ups and updating the pipeline, with sends approved by a person

**10.** Put these in order: (1) build the pipeline on a schedule; (2) define segments with proof; (3) write messages per audience and the sales playbook; (4) measure against the step 41 baseline. *Choose one.*

- **A.** 3, 2, 1, 4
- **B.** 2, 1, 4, 3
- **C.** 2, 3, 1, 4
- **D.** 1, 2, 3, 4

**11.** A founder's coding agent drafts content for three segments, and the messages read like three different companies. What fixes this? *Choose one.*

- **A.** One message for every segment, so all audiences hear exactly the same words
- **B.** A written brand voice with examples, which the agent and new people both follow
- **C.** The founder rewriting every draft by hand before it goes out to anyone
- **D.** A different AI tool for each segment, chosen for the tone that suits it

### Answers

<details>
<summary>Open the answers only after you have answered all eleven</summary>

**1. D.** Expand one proven segment at a time. (A) spreading thin hides which works; (B) size without proof or message is a guess; (C) proof for shops isn't proof for clinics. *Domain 7, Unit Economics, Pricing and Growth (7.3 Channels and Go-to-Market).* Re-read: [Key concepts](#key-concepts)

**2. A, C.** Segments define who to sell to and why. The way of selling is written down and keeps running. (B) it makes the founder the bottleneck; (D) go-to-market sells one product to segments. *Domain 7, Unit Economics, Pricing and Growth (7.3 Channels and Go-to-Market).* Re-read: [Key concepts](#key-concepts)

**3. B.** Automation makes mistakes faster; a person approves. (A) approving a sample lets the rest go unchecked; each message to a real person is approved; (C) a style check isn't a person's approval; (D) a test group is still real people. *Domain 7, Unit Economics, Pricing and Growth (7.3 Channels and Go-to-Market).* Re-read: [Key concepts](#key-concepts)

**4. D.** Each segment's hard cases add judgment a rival lacks. (A) it weakens the go-to-market and adds nothing to the moat; (B) a feature rivals already have isn't a moat; (C) price can be matched; judgment can't. *Domain 3, Market Entry and Defensibility (3.2 The Moat).* Re-read: [Key concepts](#key-concepts)

**5. A.** Hotels haven't beaten the baseline. (B) CAC is nearly five times the baseline, with one win; (C) the difference is large enough to act on; (D) a working segment should keep growing. *Domain 7, Unit Economics, Pricing and Growth (7.3 Channels and Go-to-Market).* Re-read: [Key concepts](#key-concepts)

**6. B.** One protocol over many vendors is the second move. (A) waiting on vendors' deals isn't a plan; (C) asking customers to switch systems is what PPP avoids; (D) that multiplies the product instead of standardizing it. *Domain 3, Market Entry and Defensibility (3.1 Market Entry with the PPP Strategy).* Re-read: [Key concepts](#key-concepts)

**7. C.** Message per audience in a segment. (A) reply speed isn't the reason; each audience has its own problem; (B) deliverability isn't the reason; each audience cares about different things; (D) the split is by audience and problem, not by feature. *Domain 7, Unit Economics, Pricing and Growth (7.3 Channels and Go-to-Market).* Re-read: [Key concepts](#key-concepts)

**8. B.** The baseline is the bar. (A) moving the bar defeats it; (C) a slow start isn't evidence; until it beats the baseline it gets no more money or time; (D) stopping what works is backwards. *Domain 7, Unit Economics, Pricing and Growth (7.3 Channels and Go-to-Market).* Re-read: [Key concepts](#key-concepts)

**9. D.** Recurring work runs; people approve messages. (A) pricing is a founder decision; (B) that is a founder decision; (C) signing needs a person. *Domain 7, Unit Economics, Pricing and Growth (7.3 Channels and Go-to-Market).* Re-read: [Key concepts](#key-concepts)

**10. C.** Segments, messages, pipeline, measure. (A) messages need their segment first; (B) messages come before the pipeline runs; (D) a pipeline without segments has nothing to track. *Domain 7, Unit Economics, Pricing and Growth (7.3 Channels and Go-to-Market).* Re-read: [Key concepts](#key-concepts)

**11. B.** A brand voice written down, with examples, keeps drafts consistent while messages still differ by audience. (A) audiences need different messages, in one voice; (C) that makes the founder the bottleneck again; (D) more tools make the voice less consistent. *Domain 7, Unit Economics, Pricing and Growth (7.3 Channels and Go-to-Market).* Re-read: [What you will build](#what-you-will-build)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the academy repo.

- [ ] Your fork is synced with the academy repo
- [ ] This step's work is committed in `venture/`, with your notes in `step-48-build-go-to-market/NOTES.md`
- [ ] No secrets, no real person's personal details and no customer data are committed
- [ ] Segments, messages for each audience, a brand voice skill and a sales playbook in `venture/docs/gtm/`
- [ ] A content and outbound pipeline on a schedule, with every message to a real person approved by you
- [ ] A weekly pipeline report by segment and stage, with CAC by channel against step 41
- [ ] No prospect's or customer's personal details in Git, no company named without written permission, and outreach follows the unsolicited-message rules where you and your prospects live ([privacy and evidence](../docs/privacy-and-evidence.md))
- [ ] `NOTES.md` starts with your "Done when" sentence, and records what you did, your Gilsdorf grades with their evidence, and what you would do differently
- [ ] **Practice questions:** your score out of ten and the domains of any misses are in `NOTES.md`, from answering the ten questions on your own before opening the answers
- [ ] **Decision log:** this step's main decision is in `venture/docs/decision-log.md`, with the options you weighed and who decided it; the step's main decision is yours, made before your AI argued the other side
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-48-done` and pushed

## References

- [*The Founder's Playbook*](https://claude.com/resources/guides/the-founders-playbook-building-an-ai-native-startup)
- [Two ways customers use your product](https://agentfactory.panaversity.org/from-skills-to-income/two-ways-customers-use-your-product/)

---

← [Step 47: Enterprise Ready](../step-47-enterprise-ready/) · [Roadmap](../README.md#roadmap) · [Step 49: The Financial Model](../step-49-the-financial-model/) →
