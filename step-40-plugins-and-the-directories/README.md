# Step 40: Plugins and the Directories

Customers find tools for their AI apps in the apps' own directories. In this step you prepare four distinct deliverables, because they are related but not interchangeable: a versioned **plugin** (your skills, a few commands and your connector) for Claude apps that install plugins; a **Claude connector directory listing** for your remote MCP server; a **ChatGPT app submission** for the same server and its screens; and **direct installation** for customers who add your connector by its URL. You keep the paid check from step 37 on every connector call so the value stays on your server, and prepare the listing package for the Claude directory and the ChatGPT apps directory, meeting each one's rules on design, privacy and testing. Then you walk one customer company through setup, administrator approval and an update.

> 🚀 **For your venture:** an accountant searching the directory for "month-end close" finds Ledger Desk, adds it (the plugin in Claude, the app in ChatGPT, or the connector by its URL), signs in, and is asked to pay before their first close. The plugin is free to install; the work is what they pay for, on your server.

> ✨ **Your Universal AI Application:** here you distribute what you built: the connector and apps listed in the Claude and ChatGPT directories, packaged as a plugin, with your standalone AI Worker still doing the paid work on your server. See [where this fits in the architecture](../docs/universal-ai-application.md#the-architecture).

**Time:** about 10 hours, plus the directories' review time.

## Learn first

- [16.5 What a plugin bundles](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/what-a-plugin-bundles/), [16.6 Shipping a version](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/shipping-a-version/) and [16.7 One skill, three bundles](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/one-skill-three-bundles/). What goes in a plugin, and how to version it.
- [17.9 How do you charge for a connector?](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/charging-for-a-connector/).
- [From Skills to Income](https://agentfactory.panaversity.org/from-skills-to-income/overview/), with its pages [Two ways customers use your product](https://agentfactory.panaversity.org/from-skills-to-income/two-ways-customers-use-your-product/), [Why the value stays on your server](https://agentfactory.panaversity.org/from-skills-to-income/why-the-value-stays-on-your-server/) and [How it works on Claude and on OpenAI](https://agentfactory.panaversity.org/from-skills-to-income/how-it-works-on-claude-and-openai/). The four things you can build and sell, and why a plugin is a free door to paid work.

**Official docs:**

- [Claude Code plugins](https://code.claude.com/docs/en/plugins). The plugin format: skills, commands, agents and MCP servers in one package.
- [Anthropic: connectors directory](https://support.claude.com/en/articles/11596036-anthropic-connectors-directory-faq) and the submission guide it links. How a connector is listed in Claude, and what Anthropic reviews.
- [OpenAI: Apps SDK, submitting your app](https://developers.openai.com/apps-sdk/deploy/submission). How an app is listed in ChatGPT, and OpenAI's rules.

Directory rules change often. Read the current submission guide of each directory before you prepare your package, and record the date you read it.

## Why this step matters

A directory listing is a channel: customers who already use Claude or ChatGPT find you while looking for the work you do. A plugin makes installing your product one step instead of five. But neither may give away what you sell: the paid check stays on your server, so the plugin is a free door to work customers pay for.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../assets/diagram-distribution-dark.png">
  <source media="(prefers-color-scheme: light)" srcset="../assets/diagram-distribution-light.png">
  <img src="../assets/diagram-distribution-light.png" alt="One product core with the paid check on the server reaches customers through four different deliverables: a plugin, a Claude connector directory listing, a ChatGPT app submission and direct installation by URL. Each has its own rules and review. Free door, paid work." width="100%">
</picture>

## Why this technology for a startup: plugins and directories

- **What it is.** A plugin bundles skills, commands, agents and MCP connectors into one versioned package a customer installs. A directory is an AI app's catalogue of reviewed connectors and apps.
- **Why a founder uses it.** One install gives a customer your whole product; a listing puts you where buyers look.
- **What it solves.** Setup that takes a customer an afternoon; being invisible to buyers who search inside their AI app.
- **Alternatives.** Sending setup instructions by email (works for five customers, not fifty), or no listing (you rely on your own channels only).

## What you will learn

- Package skills, commands and a connector as a versioned plugin
- Keep the paid value on your server
- Prepare a listing package that meets each directory's rules on design, privacy and testing
- Take a customer through setup, administrator approval and an update

## What you will build

- `venture/plugin/`: a plugin with your shared skill, two or three commands for your customers' common requests (for Ledger Desk, `/close-status` and `/open-questions`), and your connector, with a version number and a changelog.
- The paid check from step 37 on every connector call, unchanged: the plugin itself carries no paid content.
- **Four host-specific deliverables**, listed in `venture/docs/distribution.md`: what each one ships (the plugin; the connector listing; the ChatGPT app submission; direct installation by URL), which customers it reaches, its own rules and review, and what it does not include. Never assume one package serves every host.
- `venture/docs/listing/`: for each directory, the listing text, screenshots, the privacy and data-use statements (from your step 33 documents), the test account and test steps the reviewers will use (a made-up company, never a customer's), and a checklist of that directory's current rules, with the date you read them.
- `venture/docs/customer-setup.md`: how one customer company installs your product on its host (the plugin, the ChatGPT app or the connector by URL), how its administrator approves it for their organization, and how an update reaches them; walked through with one pilot customer or a made-up company.

**If your customers use neither Claude nor ChatGPT**, you still build and test the plugin, and you may skip the directory submission, with the reason in `NOTES.md`.

## Key concepts

- **Plugin**: A versioned package of skills, commands, agents and connectors.
- **Directory**: An AI app's catalogue of reviewed connectors and apps.
- **Listing package**: Everything a directory's reviewers need: text, screenshots, privacy statements, a test account and test steps.
- **Free door, paid work**: The plugin is free to install; the work behind it is paid for on your server.

## Outline

1. What a plugin bundles
2. Your plugin, versioned
3. The value stays on your server
4. Each directory's rules
5. The listing package
6. One customer: setup, approval, update

## Prerequisites

- [Step 39](../step-39-skills-over-mcp/)

## Build it with Claude Code or Codex

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** Submitting to a directory is outward-facing: you do it yourself, after review.

> 🦄 **One human and AI: the three roles Claude Code or Codex plays in this step.** As your **co-founder**, it asks what a stranger needs to trust your listing. As your **developer**, it builds the plugin and the listing packages. As your **domain expert**, it writes listing examples in the words people in the field use. Its domain knowledge is a draft, not evidence: a qualified professional checks anything a customer relies on.

**1. Start a new session for this step.** Open your local `learn-ai-native-startup` folder in Claude Code (the **Code** tab of Claude Desktop) or in Codex (the Codex app), start a new session for step 40, and write your "Done when" sentence at the top of `step-40-plugins-and-the-directories/NOTES.md`.

```text
You are my co-founder for this step. Read AGENTS.md, step-40-plugins-and-the-directories/README.md, venture/CLAUDE.md, venture/product/CLAUDE.md and my NOTES.md from the previous step. Tell me in a few lines what this step asks of me and of you, what you need from me first, and which commands you will need my permission to run. Don't change any files yet.
```

**2. Build the plugin.**

```text
Read the Claude Code plugins docs and book lessons 16.5 to 16.7. Package venture/plugin/ with my shared skill, two or three commands for my customers' most common requests, and my production connector, with a version number and a CHANGELOG. Make sure it carries no paid content: every paid action goes through the connector and its server-side paid check. Show me how to install it locally and test each command against staging with a made-up company.
```

**3. Check the paid path.**

```text
Write a test that installing the plugin and calling every command and tool as an unpaid made-up company does no paid work and returns the payment link, and that the same calls as a paid company work. Check that nothing in the plugin's files would let someone do the paid work without the connector.
```

**4. Prepare the listing packages.** Read each directory's current submission guide yourself first.

```text
Here are the current submission rules I read today for the Claude directory and the ChatGPT apps directory: [paste the key rules]. For each, draft venture/docs/listing/<directory>/: the listing text, the list of screenshots to take, privacy and data-use statements from venture/docs/security/, a test account for a made-up company with test steps, and a checklist of every rule with where my product meets it. Mark any rule I don't meet yet.
```

**5. One customer, end to end.**

```text
Draft venture/docs/customer-setup.md: how a customer company installs the plugin, how its administrator approves it for the organization, how its people connect, and how an update reaches them. I'll walk through it with one customer or a made-up company and tell you where it broke.
```

Submit to each directory yourself, if your customers use it. Record the submission dates and the outcome in `NOTES.md`.

**6. Talk it through with your co-founder.** Read your listing as a stranger. Claude Code or Codex is your co-founder: it asks, challenges and proposes, and you decide.

```text
Read our directory listing as a sceptical customer comparing three similar plugins. Tell me why you would skip ours, and the one change to the listing or the first-run experience that would make you try it. Ask one question at a time, say plainly when you disagree, and don't change any files unless I ask you to. Record any decision we make in venture/docs/decision-log.md.
```

**7. Improve, check and commit.** Paste the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step) and let Claude improve the work in rounds. Then, in GitHub Desktop, read the whole diff (no secrets, no personal details, no customer data), commit it as `step-40: <what you did>`, tag it `step-40-done` in **History**, and click **Push origin**.

## Testing targets

- The plugin installs and its commands work against staging
- An unpaid company gets no paid work through any part of the plugin

## Practice questions

> 📝 **Practice in the PCSF-F style.** Eleven questions written like the exam's: most are short scenarios about another startup at a moment of decision, and some show an exhibit, ask for a calculation or ask for the right order. Each says how many answers to choose. Answer on your own, without AI, in under two minutes each, then check all eleven against the answers at the end. They were written for this academy, not taken from the exam, and they aren't graded. Record your score and the domains of your misses in `NOTES.md` ([step 52](../step-52-know-the-exam/) brings the scores together), and for every miss re-read the section the answer names. The [PCSF-F exam guide](../docs/pcsf-f-exam-guide.md) explains the domains.

**1.** A founder prepares to distribute through AI apps. Which TWO options list only real deliverables, each prepared on its own? *Choose two.*

- **A.** A plugin, plus a directory listing for the connector
- **B.** A connector listing in one directory, reused unchanged as the plugin
- **C.** An app submission for another AI app, plus direct installation by URL
- **D.** A single package that every AI app accepts without changes

**2.** A founder lists the connector in one accounting vendor's marketplace and in the Claude and ChatGPT directories. Under the PPP strategy, why also keep direct installation by URL? *Choose one.*

- **A.** Because direct installs convert better than marketplace listings in most markets
- **B.** Because a URL install lets the startup skip the directory's review of each update
- **C.** Because marketplaces forbid startups from listing in more than one place
- **D.** Piggybacking is a dependency; a direct channel keeps it in business if a listing changes

**3.** What goes in a listing package for a directory? *Choose one.*

- **A.** The source code of the product, for reviewers to read
- **B.** Text, screenshots, privacy statements, a test account and test steps
- **C.** A sample of real customer records, so reviewers can test with real data
- **D.** The startup's incorporation papers, to prove the company is real

**4.** A directory hasn't approved the startup's listing after six weeks. Has the step failed? *Choose one.*

- **A.** Yes; the step passes only once the directory has listed the connector
- **B.** Yes, unless the founder escalates to the directory's partner team
- **C.** No; approval is the directory's decision, and the step grades the submission
- **D.** No, but the connector must be offline until the listing is approved

**5.** Why does the academy keep direct installation by URL as a route? *Choose one.*

- **A.** A connector installed by URL gets more tool calls from the model
- **B.** Because directories require connectors to be installable by URL as well
- **C.** Because only URL installs can be configured separately for each company
- **D.** Customers needn't wait for a directory, and the founder keeps the relationship

**6.** Exhibit: a founder's setup walk-through with a customer.

| Stage | Result |
| --- | --- |
| Install | Done |
| Administrator approval | Done |
| First job | Done |
| Update to new version | Customer saw an error, then it worked |

What should the founder do? *Choose one.*

- **A.** Find and fix the update error, then walk through an update again
- **B.** Release updates less often so customers meet the error less
- **C.** Ask customers to reinstall the connector from scratch instead of updating it
- **D.** Nothing: the update worked in the end after a retry

**7.** A vendor's marketplace changes its terms to take a larger share of revenue. Which pivot trigger has this touched? *Choose one.*

- **A.** Market validation; the startup has now proved demand across several vendors
- **B.** Pressure: an incumbent changed its terms; check that trigger's threshold
- **C.** Domain expertise: the edge-case suite now covers more of the hard cases
- **D.** None; pivot triggers cover only the startup's own numbers

**8.** Which test of a Universal AI Application does distribution through several AI apps support? *Choose one.*

- **A.** Works where customers work
- **B.** You own it
- **C.** One core
- **D.** Works on its own, without an AI app

**9.** A directory's rules ask for a privacy statement. The founder's statement doesn't mention model providers. What should change? *Choose one.*

- **A.** Nothing; model providers are part of the AI app, not the startup
- **B.** Remove model use from the connector until approved
- **C.** Link to each model provider's own privacy policy instead
- **D.** Name the model providers as processors of customer data

**10.** Put these in order: (1) submit listings where customers are; (2) build the plugin; (3) walk a customer through setup and an update; (4) fix the errors the walk-through found. *Choose one.*

- **A.** 2, 1, 3, 4
- **B.** 1, 2, 3, 4
- **C.** 2, 3, 4, 1
- **D.** 3, 2, 4, 1

**11.** A founder builds a plugin for Claude apps. What should it bundle, and what should stay on the server? *Choose one.*

- **A.** The skills, a few commands and the connector; the rules and data stay on the server
- **B.** Everything, including the expert's rules and a copy of customers' data for offline use
- **C.** Only the connector's address; skills and commands go in a separate download per user
- **D.** The skills and the worker's full code, so the plugin runs even when the server is down

### Answers

<details>
<summary>Open the answers only after you have answered all eleven</summary>

**1. A, C.** They are related but not interchangeable. Each host has its own route. (B) a listing and a plugin are separate deliverables, each prepared on its own; (D) each app has its own deliverable. *Domain 4, Building Universal AI Applications (4.11 Search with pgvector, Skills over MCP and Distribution).* Re-read: [Key concepts](#key-concepts)

**2. D.** The academy keeps a direct channel from day one. (A) the numbers differ by venture; the reason is independence; (B) updates still need the same care; the reason is not depending on one channel; (C) they don't; the reason is dependency. *Domain 3, Market Entry and Defensibility (3.1 Market Entry with the PPP Strategy).* Re-read: [Key concepts](#key-concepts)

**3. B.** Reviewers need all of these. (A) directories don't need source code; (C) never share customer data; (D) identity checks are separate. *Domain 4, Building Universal AI Applications (4.11 Search with pgvector, Skills over MCP and Distribution).* Re-read: [Key concepts](#key-concepts)

**4. C.** Directory approval isn't a gate. (A) approval is outside the founder's control; (B) the step grades the submission; approval is the directory's call; (D) direct installation still serves customers. *Domain 4, Building Universal AI Applications (4.11 Search with pgvector, Skills over MCP and Distribution).* Re-read: [Key concepts](#key-concepts)

**5. D.** It keeps the founder in control of the channel. (A) the model treats both the same; (B) that isn't why the academy keeps it; (C) per-company setup works on either route. *Domain 4, Building Universal AI Applications (4.1 The Universal AI Application).* Re-read: [Key concepts](#key-concepts)

**6. A.** The walk-through exists to find gaps. (B) the error remains for every update; (C) a reinstall hides the error and loses settings; (D) customers would meet the same error. *Domain 4, Building Universal AI Applications (4.11 Search with pgvector, Skills over MCP and Distribution).* Re-read: [Key concepts](#key-concepts)

**7. B.** Pressure from an incumbent is one of the four triggers, measured against a threshold. (A) terms changing isn't evidence of validation; (C) the change isn't about expertise; (D) incumbent pressure is a named trigger. *Domain 3, Market Entry and Defensibility (3.1 Market Entry with the PPP Strategy).* Re-read: [Key concepts](#key-concepts)

**8. A.** The core job runs from Claude and ChatGPT. (B) that is about accounts and data; (C) that is about shared tools and data; (D) that test is about the standalone worker. *Domain 4, Building Universal AI Applications (4.1 The Universal AI Application).* Re-read: [Key concepts](#key-concepts)

**9. D.** The statement must match the subprocessor list. (A) the startup's connector sends data to its own model providers; (B) it can stay, described honestly; (C) their policies don't say what the startup sends them; the statement must name them as processors. *Domain 4, Building Universal AI Applications (4.11 Search with pgvector, Skills over MCP and Distribution).* Re-read: [Key concepts](#key-concepts)

**10. C.** Build, walk a customer through, fix what broke, then submit a listing that works. (A) submitting before the walk-through lists errors customers will meet; (B) submitting before building has nothing to submit; (D) a walk-through needs a plugin to walk through. *Domain 4, Building Universal AI Applications (4.11 Search with pgvector, Skills over MCP and Distribution).* Re-read: [Key concepts](#key-concepts)

**11. A.** A plugin packages how to use the product; its value, the rules and the data, stays behind the server's checks. (B) copies of rules and data leave the founder's control and the tenant wall; (C) a plugin is how skills and commands ship together; (D) shipping the worker's code gives away the product and its checks. *Domain 4, Building Universal AI Applications (4.11 Search with pgvector, Skills over MCP and Distribution).* Re-read: [What you will build](#what-you-will-build)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the academy repo.

- [ ] Your fork is synced with the academy repo
- [ ] This step's work is committed in `venture/`, with your notes in `step-40-plugins-and-the-directories/NOTES.md`
- [ ] No secrets, no real person's personal details and no customer data are committed
- [ ] `venture/docs/distribution.md` separates the four deliverables (plugin, Claude connector listing, ChatGPT app submission, direct installation by URL), each with its host's rules
- [ ] `venture/plugin/` packages your skills, commands and connector, with a version and a changelog
- [ ] The paid check stays on your server, with a test that an unpaid company gets no paid work
- [ ] A listing package for each directory, with its rules checked and dated
- [ ] `customer-setup.md` walked through with one customer or a made-up company
- [ ] Submitted to the directories your customers use, with dates in `NOTES.md`; or, if your customers use neither Claude nor ChatGPT, the plugin built and tested and the reason for skipping the submission in `NOTES.md`
- [ ] Tenant isolation: the reviewers' test account is a made-up company, and it can't see any real customer's data
- [ ] `NOTES.md` starts with your "Done when" sentence, and records what you did, your Gilsdorf grades with their evidence, and what you would do differently
- [ ] **Practice questions:** your score out of ten and the domains of any misses are in `NOTES.md`, from answering the ten questions on your own before opening the answers
- [ ] **Decision log:** this step's main decision is in `venture/docs/decision-log.md`, with the options you weighed and who decided it; the step's main decision is yours, made before your AI argued the other side
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-40-done` and pushed

## References

- [Claude Code plugins](https://code.claude.com/docs/en/plugins)
- [From Skills to Income](https://agentfactory.panaversity.org/from-skills-to-income/overview/)
- [16.5 What a plugin bundles](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/what-a-plugin-bundles/)

---

← [Step 39: Skills over MCP](../step-39-skills-over-mcp/) · [Roadmap](../README.md#roadmap) · [Step 41: A Repeatable Channel](../step-41-a-repeatable-channel/) →
