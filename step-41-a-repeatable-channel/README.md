# Step 41: A Repeatable Channel

The Launch stage's exit test asks for growth that is repeatable and comes through a channel. In this step you choose one acquisition channel, from what your interviews and pilots told you about where your buyers are, and run it as at least three measured experiments. Claude runs the outreach and follow-ups on a schedule from your tracker. You work out the cost of winning a customer through that channel, and build a funnel from first contact to paying customer.

> 🚀 **For your venture:** for Ledger Desk, the strongest channel might be accountants who refer their small clients, or a local retailers' association, or the directory listing, or a listing in the QuickBooks or Xero app store once step 45's adapter passes the vendor's review (the piggyback move of the [Piggyback Protocol Pivot](../docs/piggyback-protocol-pivot.md)). Pick one, run it properly for a month, and know what each new shop cost you.

**Time:** about 8 hours of work, over four to six weeks.

## Learn first

- [*The Founder's Playbook*](https://claude.com/resources/guides/the-founders-playbook-building-an-ai-native-startup), the Launch stage: growth that is repeatable and channel-driven, and its warning against expanding before you are ready.
- [34.3 How work arrives: web events and schedules](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/how-work-arrives/). The schedule your outreach runs on.
- [docs/privacy-and-evidence.md](../docs/privacy-and-evidence.md). Outreach lists with real names stay outside Git; follow your country's rules on unsolicited messages.

## Why this step matters

Many startups grow their first customers through the founder's own network and then stall, because nothing they did can be repeated. One channel you understand (what it costs, how long it takes, what converts) is worth more than five you tried once. It is also what lets you tell an investor how money becomes customers.

## The trap to avoid

Expanding before you are ready, as the playbook warns: five channels at once, new segments, new countries, before one channel works. Each looks like growth, and together they hide whether anything is working. One channel, measured, first.

## What you will learn

- Choose a channel from evidence, not fashion
- Run it as experiments, each with a hypothesis and a measure
- Run outreach and follow-ups on a schedule, with Claude, from an anonymized tracker
- Work out CAC by channel
- Build a funnel from first contact to paying customer

## What you will build

- `venture/docs/channel.md`: the channel you chose and why (with evidence from your interviews and pilots), and the ones you didn't.
- `venture/evidence/channel/experiment-NN.md`: at least three experiments, each with a hypothesis ("accountants who already serve retailers will refer at least two shops each"), what you did, the numbers, and what you learned.
- Outreach on a schedule: messages and follow-ups drafted by Claude from your templates and sent on a schedule (a Cron Trigger in your product, or a scheduled Claude task), from a tracker that holds no personal details in Git. You approve each batch before it goes.
- `venture/docs/funnel.md`: each stage from first contact to paying customer, with numbers and conversion rates, and CAC for the channel (what you spent, including your own time at a stated rate, divided by customers won).

## Key concepts

- **Channel**: A repeatable way buyers find you: referrals, outbound, a directory, an incumbent's marketplace, a community, content.
- **Experiment**: A small, measured test of a channel, with a hypothesis written first.
- **Funnel**: The stages from first contact to paying customer, with the numbers at each.
- **CAC by channel**: What it costs to win one customer through one channel.

## Outline

1. Choose one channel
2. Three experiments
3. Outreach on a schedule
4. The funnel
5. CAC by channel

## Prerequisites

- [Step 40](../step-40-plugins-and-the-directories/)

## Build it with Claude Code or Codex

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** Every message to a real person is approved by you before it is sent.

> 🦄 **One human and AI: the three roles Claude Code or Codex plays in this step.** As your **co-founder**, it argues against the channel you prefer. As your **developer**, it builds the funnel and the outreach schedule. As your **domain expert**, it explains where professionals in the field look for tools and who they trust. Its domain knowledge is a draft, not evidence: a qualified professional checks anything a customer relies on.

**1. Start a new session for this step.** Open your local `learn-ai-native-startup` folder in Claude Code (the **Code** tab of Claude Desktop) or in Codex (the Codex app), start a new session for step 41, and write your "Done when" sentence at the top of `step-41-a-repeatable-channel/NOTES.md`.

```text
You are my co-founder for this step. Read AGENTS.md, step-41-a-repeatable-channel/README.md, venture/CLAUDE.md, venture/product/CLAUDE.md and my NOTES.md from the previous step. Tell me in a few lines what this step asks of me and of you, what you need from me first, and which commands you will need my permission to run. Don't change any files yet.
```

**2. Choose the channel.** Decide first, yourself: write in `venture/docs/decision-log.md` the channel you would bet on and why, from your interviews and pilots, and commit it before you ask your AI.

```text
Read my interview syntheses, my pilot iteration log and venture/docs/unit-economics.md. List the channels my buyers could be reached through, with the evidence for each from my own files, what each would cost, and how fast it would show results. Don't recommend one: compare them with the choice I logged in venture/docs/decision-log.md, tell me where the evidence argues against it, and ask me one question at a time. I decide, and write my choice in venture/docs/channel.md.
```

**3. Plan three experiments.**

```text
Help me design three experiments for my channel, each with a hypothesis, what I will do, the number that would confirm or refute it, and the time it takes. Write experiment-01.md to -03.md in venture/evidence/channel/ with the plan sections only.
```

**4. Outreach on a schedule.**

```text
Set up outreach for the channel: message templates, a follow-up cadence of at most two follow-ups, and a schedule (a Cron Trigger in venture/product/ or a scheduled Claude task, whichever I choose) that drafts each batch from my tracker and waits for my approval before anything is sent. The tracker in Git holds IDs, segments and status only; contact details stay outside the repo. Follow the rules on unsolicited messages in my country; tell me where I must check them.
```

**5. The funnel and CAC.** After the experiments:

```text
Fill in the results of each experiment from my tracker and usage data, then write venture/docs/funnel.md: each stage from first contact to paying customer with its numbers and conversion rate, and CAC for this channel, counting my own time at the rate I give you. Tell me honestly whether the channel looks repeatable, and what would make it so.
```

**6. Talk it through with your co-founder.** Keep the channel honest. Claude Code or Codex is your co-founder: it asks, challenges and proposes, and you decide.

```text
Before each experiment, ask me for my hypothesis and the number that would prove it wrong, and write them in this step's NOTES.md. After it, compare the result with the prediction, and tell me honestly whether to stop, double down or change the channel. Ask one question at a time, say plainly when you disagree, and don't change any files unless I ask you to. Record any decision we make in venture/docs/decision-log.md.
```

**7. Improve, check and commit.** Paste the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step) and let Claude improve the work in rounds. Then, in GitHub Desktop, read the whole diff (no secrets, no personal details, no customer data), commit it as `step-41: <what you did>`, tag it `step-41-done` in **History**, and click **Push origin**.

## Testing targets

- Three experiments, each with a hypothesis written before it ran
- CAC for the channel, with its calculation

## Practice questions

> 📝 **Practice in the PCSF-F style.** Ten questions written like the exam's: most are short scenarios about another startup at a moment of decision, and some show an exhibit, ask for a calculation or ask for the right order. Each says how many answers to choose. Answer on your own, without AI, in under two minutes each, then check all ten against the answers at the end. They were written for this academy, not taken from the exam, and they aren't graded. Record your score and the domains of your misses in `NOTES.md` ([step 52](../step-52-know-the-exam/) brings the scores together), and for every miss re-read the section the answer names. The [PCSF-F exam guide](../docs/pcsf-f-exam-guide.md) explains the domains.

**1.** A founder plans to run five acquisition channels at once. What does the academy advise? *Choose one.*

- **A.** Whichever channels competitors use
- **B.** One channel, measured, before adding a second
- **C.** Five channels: more channels bring more customers
- **D.** Three channels, as a balance between risk and speed

**2.** Which TWO belong in a channel experiment? *Choose two.*

- **A.** Messages sent to real people without a person approving them
- **B.** Changing the message halfway to see what works
- **C.** A hypothesis written before it runs
- **D.** A measure and a result that would count as success

**3.** A channel brought 5 customers for $2,000 of spend and time. What is CAC for this channel? *Choose one.*

- **A.** $40
- **B.** $400
- **C.** $2,000
- **D.** $10,000

**4.** Exhibit: a funnel.

| Stage | Count |
| --- | --- |
| First contact | 400 |
| Reply | 60 |
| Call | 20 |
| Pilot | 6 |
| Paying | 3 |

Where is the biggest drop? *Choose one.*

- **A.** From first contact to reply: 85 percent don't reply
- **B.** From pilot to paying: half don't pay
- **C.** From call to pilot: 70 percent of callers don't start a pilot
- **D.** From reply to call: two thirds don't book

**5.** Under the PPP strategy, which counts as a channel? *Choose one.*

- **A.** The model provider whose model runs the worker
- **B.** The incumbent's public API the product connects to
- **C.** An incumbent's marketplace where buyers find add-ons
- **D.** The open protocol the product is built on

**6.** A startup sells through a vendor's marketplace and also runs outreach of its own. After two months, marketplace CAC is $300 and direct CAC is $900. What does this tell the founder? *Choose one.*

- **A.** The marketplace is cheaper for now; track the gap as a pivot measure
- **B.** Pivot now; a startup should never depend on a marketplace for its customers
- **C.** Marketplace customers are worth more: the vendor vouches for them
- **D.** The direct channel is failing, so its budget should move to the marketplace

**7.** A founder chooses their channel. What should it come from? *Choose one.*

- **A.** The channel the largest competitor gets most of its customers from
- **B.** The cheapest channel to try first, whatever the buyers use
- **C.** The channel the founder is most comfortable working in
- **D.** Where interviews and pilots showed the buyers already are

**8.** After three experiments, a channel's CAC is twice the customer's LTV. What should the founder do? *Choose one.*

- **A.** Change the channel, message or buyer; at this CAC each customer loses money
- **B.** Double the price; that alone brings LTV above CAC
- **C.** Spend more on the channel: the cost per customer falls as a channel grows
- **D.** Keep going; early customers are always expensive to win

**9.** Under the PPP strategy, which is the expert-in-the-middle? *Choose one.*

- **A.** The marketplace's review team, which checks every startup listing
- **B.** The customer's accountant, who decides which software the firm uses
- **C.** The AI Worker doing the professional's work inside the customer's systems
- **D.** A consultant hired to negotiate with the incumbents on the startup's behalf

**10.** Put these in order for a channel experiment: (1) run it; (2) write the hypothesis and success measure; (3) compute CAC and the funnel; (4) decide to keep, change or drop the channel. *Choose one.*

- **A.** 1, 2, 3, 4
- **B.** 2, 1, 3, 4
- **C.** 1, 3, 2, 4
- **D.** 2, 3, 1, 4

### Answers

<details>
<summary>Open the answers only after you have answered all ten</summary>

**1. B.** Five at once hides whether any works. (A) competitors' channels may not suit these buyers; (C) more channels split time and evidence; (D) the advice is one, until it works. *Domain 7, Unit Economics, Pricing and Growth (7.3 Channels and Go-to-Market).* Re-read: [Key concepts](#key-concepts)

**2. C, D.** The experiment tests something stated first. Success is decided in advance. (A) messages to real people are approved by a person; (B) changes halfway muddle the result. *Domain 7, Unit Economics, Pricing and Growth (7.3 Channels and Go-to-Market).* Re-read: [Key concepts](#key-concepts)

**3. B.** $2,000 / 5 = $400. (A) it misplaces a decimal; (C) it is the total, not per customer; (D) it multiplies instead of divides. *Domain 7, Unit Economics, Pricing and Growth (7.3 Channels and Go-to-Market).* Re-read: [Key concepts](#key-concepts)

**4. A.** 340 of 400 drop before replying. (B) half is a large share of a small number; (C) a big share, but fewer people than at the first stage; (D) large, but smaller than the first drop. *Domain 7, Unit Economics, Pricing and Growth (7.3 Channels and Go-to-Market).* Re-read: [Key concepts](#key-concepts)

**5. C.** Marketplaces are a piggyback channel. (A) a model provider isn't where buyers find the product; (B) that is the piggyback's integration, not the channel; (D) that is the protocol in PPP, not a channel. *Domain 3, Market Entry and Defensibility (3.1 Market Entry with the PPP Strategy).* Re-read: [Key concepts](#key-concepts)

**6. A.** CAC by channel shows when, if ever, the direct channel pays. (B) the numbers say piggybacking pays today; (C) CAC says what winning a customer costs, not what they are worth; (D) a direct channel is kept for independence, and its CAC can fall. *Domain 3, Market Entry and Defensibility (3.1 Market Entry with the PPP Strategy).* Re-read: [Key concepts](#key-concepts)

**7. D.** The evidence points to the channel. (A) a competitor's buyers may differ; evidence of where these buyers are decides; (B) cheap and wrong is still wrong; (C) comfort isn't evidence of where buyers are. *Domain 7, Unit Economics, Pricing and Growth (7.3 Channels and Go-to-Market).* Re-read: [Key concepts](#key-concepts)

**8. A.** CAC above LTV means growth loses money. (B) the price must match what buyers will pay; (C) more spend at a loss loses more; (D) a CAC twice LTV isn't a start-up cost to wait out. *Domain 7, Unit Economics, Pricing and Growth (7.3 Channels and Go-to-Market).* Re-read: [Key concepts](#key-concepts)

**9. C.** It sits between the customer and their systems, working like an experienced professional. (A) reviewers approve listings; they don't do the work; (B) the accountant is a buyer or user, not the worker; (D) negotiation isn't the expert-in-the-middle's job. *Domain 3, Market Entry and Defensibility (3.1 Market Entry with the PPP Strategy).* Re-read: [Key concepts](#key-concepts)

**10. B.** Hypothesis, run, measure, decide. (A) a hypothesis written after the run fits the result; (C) the measure is decided after seeing it; (D) there is nothing to compute before it runs. *Domain 7, Unit Economics, Pricing and Growth (7.3 Channels and Go-to-Market).* Re-read: [Key concepts](#key-concepts)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the academy repo.

- [ ] Your fork is synced with the academy repo
- [ ] This step's work is committed in `venture/`, with your notes in `step-41-a-repeatable-channel/NOTES.md`
- [ ] No secrets, no real person's personal details and no customer data are committed
- [ ] `channel.md` explains the choice of one channel from your own evidence
- [ ] At least three experiments, each with a hypothesis, numbers and what you learned
- [ ] Outreach runs on a schedule, and you approve each batch; no contact details in Git
- [ ] `funnel.md` gives each stage's numbers and CAC by channel, with the calculation
- [ ] `NOTES.md` starts with your "Done when" sentence, and records what you did, your Gilsdorf grades with their evidence, and what you would do differently
- [ ] **Practice questions:** your score out of ten and the domains of any misses are in `NOTES.md`, from answering the ten questions on your own before opening the answers
- [ ] **Decision log:** this step's main decision is in `venture/docs/decision-log.md`, with the options you weighed and who decided it; the step's main decision is yours, made before your AI argued the other side
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-41-done` and pushed

## References

- [*The Founder's Playbook*](https://claude.com/resources/guides/the-founders-playbook-building-an-ai-native-startup)
- [34.3 How work arrives](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/how-work-arrives/)

---

← [Step 40: Plugins and the Directories](../step-40-plugins-and-the-directories/) · [Roadmap](../README.md#roadmap) · [Step 42: The Founder Operating System](../step-42-the-founder-operating-system/) →
