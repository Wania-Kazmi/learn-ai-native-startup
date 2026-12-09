# Step 37: Get Paid

A company is a business when customers pay it. In this step you put your price live in Stripe (test mode while you build), charging per accepted result, metered from your usage rows, with disputes and credits. Every call to your product checks, on your server, who the caller is and whether their company has paid; payment always happens outside the AI, never through a checkout inside a chat screen. You set plans by seat, organization, subscription or use, with limits per customer, write an order form and terms, turn the contract of success into a renewal, and work out how you will receive payments from abroad.

> 🚀 **For your venture:** Ledger Desk charges each shop a monthly fee per closed month, by volume band, invoiced when the accountant signs the close. A month the accountant rejected isn't charged. A shop that hasn't paid can still read its books, but no new close starts.

**Time:** about 10 hours.

## Learn first

- [37.4 Pay for accepted work](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/pay-for-accepted-work/). Charging for results a person accepted, and what to do about disputes.
- [From Skills to Income](https://agentfactory.panaversity.org/from-skills-to-income/overview/) and its page [Why the value stays on your server](https://agentfactory.panaversity.org/from-skills-to-income/why-the-value-stays-on-your-server/). Why your paid check lives on your server, not in a prompt or a skill file.
- [17.9 How do you charge for a connector?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/charging-for-a-connector/). Payment around an MCP connector, done outside the AI.

**Official docs:**

- [Stripe: usage-based billing](https://docs.stripe.com/billing/subscriptions/usage-based). Metering usage and billing for it.
- [Stripe: test mode](https://docs.stripe.com/test-mode). Building without real money.
- [MCP: Elicitation, URL mode](https://modelcontextprotocol.io/specification/2026-07-28/client/elicitation#url-mode-elicitation-requests). Sending a person from the chat to your own payment page, without card details passing through the AI.
- [Stripe: global availability](https://stripe.com/global). Whether Stripe is available where your company is registered; if not, use the payment processors available in your country, from their official documentation.
- [Founding across borders](../docs/founding-across-borders.md). Getting paid by customers in other countries, merchant of record or your own account, currency and tax.

## Why this step matters

Getting paid tests everything before it: whether the value is real, whether the price is right, and whether your product can tell a paying customer from one who hasn't paid. Charging per accepted result also keeps you honest: you earn only when your worker's output was good enough for a person to accept.

## Why this technology for a startup: metered billing with a paid check on the server

- **What it is.** Stripe holds your prices, customers and subscriptions, and charges from usage you report. Your server checks, on every call, whether the caller's company has an active plan and is within its limits.
- **Why a founder uses it.** Your price is per result, which needs metering; your customers are companies, which need plans and limits per company.
- **What it solves.** Revenue that depends on trust; customers who keep using without paying; prices that can't follow usage.
- **Alternatives.** Manual invoices (fine for the first five customers, then a burden), or a marketplace's billing (convenient, with their fee and their rules).

## What you will learn

- Model plans by seat, organization, subscription or use, and choose one
- Meter accepted results from usage rows, with disputes and credits
- Check payment status on the server on every call, outside the AI
- Write an order form and terms, and turn a contract of success into a renewal
- Receive payments from abroad, with the processors available to you

## What you will build

In `venture/product/`:

- Stripe in test mode: products and prices for your plans, customers per company, and usage reported per accepted result from usage rows (accepted means a person approved it), with idempotency keys so a result is never charged twice.
- A paid check in the tenant module: every API call, MCP call and process start checks the company's plan and limits on the server. Unpaid companies can read but not start new work. No payment ever happens inside a chat screen: the connector sends people to a payment page on your own site.
- Disputes and credits: a customer can dispute a result; an upheld dispute issues a credit and marks the result rejected.
- Tests: a rejected result is never charged; a repeated usage report charges once; an unpaid company can't start new work; one company's usage never appears on another's invoice.

In `venture/docs/`:

- `pricing.md`: the plan you chose and why (from step 36's floor), the limits per plan, and what happens at each limit.
- `order-form.md` and `terms.md`: plain-words drafts, with a note that a lawyer reviews them before use.
- `renewal.md`: how each pilot's contract of success becomes a paid renewal.
- `payments-from-abroad.md`: how you receive payments from customers in other countries, using the processors available where your company is registered, from their official documentation.

If a pilot customer pays for real, a redacted invoice in `venture/evidence/payments/` is the evidence.

## Key concepts

- **Accepted result**: A piece of work a person approved; the unit you charge for.
- **Metered billing**: Charging from usage reported as it happens.
- **Paid check**: A server-side check of a company's plan and limits on every call.
- **Credit**: Money returned against a disputed result.
- **Order form**: The document a customer signs to buy a plan.

## Outline

1. What you charge for
2. Plans and limits
3. Metering accepted results
4. The paid check on every call
5. Disputes and credits
6. Order forms, terms and renewals
7. Payments from abroad

## Prerequisites

- [Step 36](../step-36-know-your-numbers/)
- A Stripe account in test mode, or the official sandbox of the processor available to you

## Build it with Claude Code or Codex

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** Treat this step as high-risk work: it moves money. Test mode only until you have reviewed it.

> 🦄 **One human and AI: the three roles Claude Code or Codex plays in this step.** As your **co-founder**, it asks what you will do when a customer pays late. As your **developer**, it builds billing tests first, with payment outside the AI. As your **domain expert**, it explains how clients in the field expect to be invoiced and to pay. Its domain knowledge is a draft, not evidence: a qualified professional checks anything a customer relies on.

**1. Start a new session for this step.** Open your local `learn-ai-native-startup` folder in Claude Code (the **Code** tab of Claude Desktop) or in Codex (the Codex app), start a new session for step 37, and write your "Done when" sentence at the top of `step-37-get-paid/NOTES.md`.

```text
You are my co-founder for this step. Read AGENTS.md, step-37-get-paid/README.md, venture/CLAUDE.md, venture/product/CLAUDE.md and my NOTES.md from the previous step. Tell me in a few lines what this step asks of me and of you, what you need from me first, and which commands you will need my permission to run. Don't change any files yet.
```

**2. Choose the plan.** Decide first, yourself: write in `venture/docs/decision-log.md` which pricing model you would choose (by seat, by organization, by subscription or by use) and why, and commit it before you ask your AI.

```text
Read venture/docs/unit-economics.md, my pilots' contracts of success and book lesson 37.4. Lay out plans by seat, by organization, by subscription and by use for my product, with what each would have charged my pilot customers last month and the margin at each. Don't recommend one: compare the numbers with the choice I logged in venture/docs/decision-log.md, tell me where they argue against it, and ask me one question at a time. I decide. Write my choice and its limits in venture/docs/pricing.md.
```

**3. Tests first, then billing.**

```text
Read the Stripe usage-based billing docs. Write failing tests: a rejected result is never charged; the same usage report sent twice charges once; an unpaid company can read but can't start new work through the API, the MCP server or a schedule; one company's usage never appears on another's invoice; an upheld dispute issues a credit. Then build it in Stripe test mode: products and prices from pricing.md, a Stripe customer per company, usage reported per accepted result with an idempotency key, and the paid check in the tenant module. Keep Stripe keys in .dev.vars and Wrangler secrets only.
```

**4. Payment stays outside the AI.**

```text
Make sure no payment can be made inside a chat: when an unpaid company's user calls the MCP connector, the tool asks the person to pay through MCP URL-mode elicitation, which opens the payment page on our own site outside the chat, and returns a clear message with the same link for apps without elicitation. No card details ever pass through the chat or the model. Add a test. Then show me the whole flow in test mode: sign up, pay, run a job, have it accepted, see it metered, dispute it, see the credit.
```

**5. The paperwork.**

```text
Draft venture/docs/order-form.md, terms.md and renewal.md in plain words, from pricing.md and my contracts of success, with a note that a lawyer reviews them before use. Then help me write payments-from-abroad.md: for the country where my company is registered, which processors can receive payments from customers abroad, their fees and payout times, from their official docs (link each). Don't guess availability; say where I must check.
```

**6. Talk it through with your co-founder.** Handle a disputed invoice. Claude Code or Codex is your co-founder: it asks, challenges and proposes, and you decide.

```text
Play a customer disputing an invoice: 'Your worker's result was wrong, so we won't pay for it.' Let me respond. Then tell me what our terms, our acceptance check and our records say, and whether I kept the customer while keeping the rule. Ask one question at a time, say plainly when you disagree, and don't change any files unless I ask you to. Record any decision we make in venture/docs/decision-log.md.
```

**7. Improve, check and commit.** Paste the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step) and let Claude improve the work in rounds. Then, in GitHub Desktop, read the whole diff (no secrets, no personal details, no customer data), commit it as `step-37: <what you did>`, tag it `step-37-done` in **History**, and click **Push origin**.

## Testing targets

- The billing tests pass in test mode, including never charging twice and never charging a rejected result
- The whole flow, from sign-up to credit, run in test mode

## Practice questions

> 📝 **Practice in the PCSF-F style.** Ten questions written like the exam's: most are short scenarios about another startup at a moment of decision, and some show an exhibit, ask for a calculation or ask for the right order. Each says how many answers to choose. Answer on your own, without AI, in under two minutes each, then check all ten against the answers at the end. They were written for this academy, not taken from the exam, and they aren't graded. Record your score and the domains of your misses in `NOTES.md` ([step 52](../step-52-know-the-exam/) brings the scores together), and for every miss re-read the section the answer names. The [PCSF-F exam guide](../docs/pcsf-f-exam-guide.md) explains the domains.

**1.** A startup charges per accepted result. A customer rejects a report the worker drafted, and a person rewrites it. What should be billed? *Choose one.*

- **A.** The cost of the model calls, passed on to the customer at cost
- **B.** Nothing for the rejected draft; only results a person accepted are charged
- **C.** The full price: a person had to finish a result the worker started
- **D.** Half the price; the draft gave the reviewer a starting point

**2.** Where must the check that a company has paid happen? *Choose one.*

- **A.** In the AI app's billing settings, which block calls from unpaid workspaces
- **B.** Once a month, when the invoice is sent, for all usage at once
- **C.** On the server, on every call to the product, whatever the channel
- **D.** In the plugin, which refuses to install for unpaid companies

**3.** A founder wants customers to pay inside a chat screen in an AI app. What does the academy say? *Choose one.*

- **A.** Payment always happens outside the AI, never through a checkout inside a chat screen
- **B.** It is fine if a person confirms the amount through elicitation first
- **C.** It is the best option: customers who stay in the chat complete payment more often
- **D.** It is fine if the screen is built with the standard MCP Apps API

**4.** Which TWO make metered billing reliable? *Choose two.*

- **A.** Usage reported from the usage rows each job writes
- **B.** A monthly invoice built from the payment processor's own usage estimate
- **C.** An estimate of each customer's usage, billed in advance
- **D.** A way to issue credits against disputed results

**5.** A pilot ends with its contract of success met. What should the founder turn it into? *Choose one.*

- **A.** A free extension until the customer decides to pay
- **B.** A renewal on an order form, at the price the contract named
- **C.** A case study, without any change to the commercial terms
- **D.** A new pilot with a fresh contract, to learn a little more

**6.** A founder sells to customers abroad. What should they work out before the first invoice? *Choose one.*

- **A.** The tax rules of the customer's country, taken from a detailed founders' forum post
- **B.** Nothing yet; the payment processor handles every country's rules for them
- **C.** A clause promising to absorb any foreign fees, so customers abroad aren't put off
- **D.** How they will receive payments from abroad, checked with official sources and an adviser

**7.** Exhibit: a plan design.

| Plan | Price | Limit |
| --- | --- | --- |
| Starter | $49/month | 20 accepted results |
| Growth | $199/month | 100 accepted results |
| Over the limit | $3 per result | — |

A Starter customer has 26 accepted results this month. What do they pay? *Choose one.*

- **A.** $49
- **B.** $67
- **C.** $78
- **D.** $199

**8.** A customer disputes a result that turned out wrong. How should the system respond? *Choose one.*

- **A.** Give the customer a free month of service, whatever the size of the error
- **B.** Delete the usage row, so the result was never counted
- **C.** Issue a credit against that result, recorded so meter and books agree
- **D.** Refuse: the customer accepted the result at the time it was delivered

**9.** A startup offers four plan shapes: per seat, per organization, subscription and per use. What should decide which a customer gets? *Choose one.*

- **A.** How the customer values the work, with limits per customer, recorded as a decision
- **B.** Whichever shape the main competitor uses, so that buyers can compare like with like
- **C.** Whichever the coding agent recommends after reading the code and the costs
- **D.** Whichever earns the startup the most revenue in the first month of sales

**10.** Put these in order for getting paid: (1) check payment on the server on every call; (2) put the price live in test mode; (3) meter from usage rows; (4) write the order form and terms. *Choose one.*

- **A.** 3, 2, 4, 1
- **B.** 4, 1, 2, 3
- **C.** 1, 3, 2, 4
- **D.** 2, 3, 1, 4

### Answers

<details>
<summary>Open the answers only after you have answered all ten</summary>

**1. B.** The accepted result is the unit of charge. (A) the customer buys results, not model calls; (C) the customer buys accepted results; a rejected draft isn't one; (D) partial charges for rejected work blur the unit of charge. *Domain 7, Unit Economics, Pricing and Growth (7.1 Pricing per Result and Getting Paid).* Re-read: [Key concepts](#key-concepts)

**2. C.** A paid check on the server can't be skipped by a client. (A) the AI app's billing covers its own plan, not the startup's; (B) a monthly check lets unpaid use run all month; (D) installing is free; the work is checked on the server. *Domain 7, Unit Economics, Pricing and Growth (7.1 Pricing per Result and Getting Paid).* Re-read: [Key concepts](#key-concepts)

**3. A.** The paid check is on the server; payment is a separate, trusted flow. (B) a confirmation doesn't make a checkout in the chat appropriate; payment is a separate, trusted flow; (C) payment inside the chat isn't how the academy handles money; (D) a standard screen doesn't make an in-chat checkout appropriate. *Domain 7, Unit Economics, Pricing and Growth (7.1 Pricing per Result and Getting Paid).* Re-read: [Key concepts](#key-concepts)

**4. A, D.** Billing from the product's own usage rows ties charges to delivered work. Credits handle disputes without breaking the meter. (B) the processor doesn't know what work was delivered; the usage rows do; (C) an estimate isn't metering. *Domain 7, Unit Economics, Pricing and Growth (7.1 Pricing per Result and Getting Paid).* Re-read: [Key concepts](#key-concepts)

**5. B.** The contract of success becomes the renewal. (A) it trains the customer not to pay; (C) the case study can follow; the renewal comes first; (D) a met contract should convert, not restart. *Domain 7, Unit Economics, Pricing and Growth (7.1 Pricing per Result and Getting Paid).* Re-read: [Key concepts](#key-concepts)

**6. D.** Payments from abroad depend on the country; the academy sends founders to proper sources. (A) forums aren't official sources or qualified advice; (B) processors don't settle tax and receiving rules for the founder; (C) that is a pricing choice, not working out how to get paid. *Domain 7, Unit Economics, Pricing and Growth (7.1 Pricing per Result and Getting Paid).* Re-read: [Key concepts](#key-concepts)

**7. B.** $49 plus 6 results over the limit at $3 each, $18. (A) it ignores the 6 results over the limit; (C) it charges all 26 results at $3 each; (D) it moves the customer to Growth without their choice. *Domain 7, Unit Economics, Pricing and Growth (7.1 Pricing per Result and Getting Paid).* Re-read: [Key concepts](#key-concepts)

**8. C.** Credits handle disputes cleanly. (A) a credit should match the disputed result; (B) deleting records breaks the audit trail; (D) a wrong result accepted in good faith still deserves review. *Domain 7, Unit Economics, Pricing and Growth (7.1 Pricing per Result and Getting Paid).* Re-read: [Key concepts](#key-concepts)

**9. A.** Plans follow how customers buy, with the founder's reasoning logged. (B) copying a rival ignores how this startup's customers value the work; (C) the founder decides; the agent can challenge; (D) short-term revenue ignores how customers value the work. *Domain 7, Unit Economics, Pricing and Growth (7.1 Pricing per Result and Getting Paid).* Re-read: [Key concepts](#key-concepts)

**10. D.** Price live in test mode, meter it, enforce it on every call, then the contract. (A) terms before enforcement is fine, but metering needs the price first; (B) checking payment before any price exists checks nothing; (C) the meter needs a price to charge. *Domain 7, Unit Economics, Pricing and Growth (7.1 Pricing per Result and Getting Paid).* Re-read: [Key concepts](#key-concepts)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the academy repo.

- [ ] Your fork is synced with the academy repo
- [ ] This step's work is committed in `venture/`, with your notes in `step-37-get-paid/NOTES.md`
- [ ] No secrets, no real person's personal details and no customer data are committed
- [ ] Prices in Stripe test mode (or your processor's sandbox), charging per accepted result, metered from usage rows with idempotency keys
- [ ] The paid check runs on the server on every API call, MCP call and process start; payment never happens inside a chat
- [ ] `pricing.md`, `order-form.md`, `terms.md`, `renewal.md` and `payments-from-abroad.md` are written
- [ ] If a customer paid for real, a redacted invoice is in `venture/evidence/payments/`
- [ ] Tenant isolation: one company's usage never appears on another's invoice, with a test
- [ ] `NOTES.md` starts with your "Done when" sentence, and records what you did, your Gilsdorf grades with their evidence, and what you would do differently
- [ ] **Practice questions:** your score out of ten and the domains of any misses are in `NOTES.md`, from answering the ten questions on your own before opening the answers
- [ ] **Decision log:** this step's main decision is in `venture/docs/decision-log.md`, with the options you weighed and who decided it; the step's main decision is yours, made before your AI argued the other side
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-37-done` and pushed

## References

- [37.4 Pay for accepted work](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/pay-for-accepted-work/)
- [Stripe: usage-based billing](https://docs.stripe.com/billing/subscriptions/usage-based)
- [17.9 How do you charge for a connector?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/charging-for-a-connector/)

---

← [Step 36: Know Your Numbers](../step-36-know-your-numbers/) · [Roadmap](../README.md#roadmap) · [Step 38: Generative UI: The Screen Your Customer Asks For](../step-38-generative-ui/) →
