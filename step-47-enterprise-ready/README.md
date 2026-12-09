# Step 47: Enterprise Ready

Larger customers buy differently. Before a multi-year contract, their procurement, security and legal teams ask for things a small customer never does. In this step you find out what three target accounts would ask for, and build it: a gap analysis, product documentation a customer's team can use, a support playbook with response times, service levels backed by your step 35 measurements, single sign-on through Better Auth, and a sandbox tenant and demo environment that sells while you are busy.

> 🚀 **For your venture:** an accounting firm with forty small-business clients wants to run all of them on Ledger Desk. It asks for single sign-on for its staff, a 99.5 percent service level on closes, a named support contact, documentation for its team, and a sandbox to try it with made-up clients first.

**Time:** about 10 hours.

## Learn first

- [*The Founder's Playbook*](https://claude.com/resources/guides/the-founders-playbook-building-an-ai-native-startup), the Scale stage: scaling technical operations into enterprise-grade infrastructure.
- [18.14 How does a company come in, change and leave?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/a-companys-life/) and [18.15 Running the sign-in server](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/the-sign-in-server-you-run/).
- [19.7 Shared tables, or a database per company?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/three-ways-to-keep-data-apart/). When an enterprise customer pays for its own database.

**Official docs:**

- [Better Auth: SSO plugin](https://better-auth.com/docs/plugins/sso). Single sign-on with OIDC and SAML, linked to a company.

## Why this step matters

One enterprise customer can be worth fifty small ones, and losing one at procurement after months of selling is painful. Knowing in advance what they will ask, and having it ready, shortens the sale and raises the price you can charge. It also makes your product better for everyone.

## Why this technology for a startup: single sign-on

- **What it is.** Signing in through the customer's own identity provider (OIDC or SAML), so their IT team controls who can reach your product. Better Auth's SSO plugin links each provider to one company's organization.
- **Why a founder uses it.** Enterprise security teams expect it before signing, and it lets their IT remove a leaver everywhere at once.
- **What it solves.** Lost deals at procurement, and accounts that outlive the people who left the customer.
- **Alternatives.** An identity platform such as Auth0, WorkOS or Okta's own (more features, a monthly bill per connection), or building SAML yourself (don't).

## What you will learn

- Run a gap analysis against what enterprise procurement asks for
- Write product documentation a customer's team can use
- Set up support with response times you can keep
- Offer service levels backed by measurements
- Add single sign-on per company
- Build a sandbox tenant and a demo environment

## What you will build

- `venture/docs/enterprise/gap-analysis.md`: for three target accounts (by segment and size, never by name in Git), what their procurement, security and legal teams will ask for before a multi-year contract, from your conversations and public procurement requirements; what you have; the gaps; and a plan.
- `venture/docs/product/`: documentation a customer's team can use: getting started, roles and permissions, the review screens, the connector and plugin, the API and integration, data and deletion, and an FAQ.
- `venture/docs/enterprise/support-playbook.md`: channels, hours, severity levels (from your bug triage), response and resolution times, and escalation.
- `venture/docs/enterprise/service-levels.md`: the service levels you offer, each backed by your step 35 measurements, with what happens if you miss one.
- In `venture/product/`: single sign-on per company with Better Auth's SSO plugin (OIDC and SAML), linked to that company's organization, with tests.
- A sandbox tenant with made-up data that a prospect can try on their own, reset nightly, and a demo environment with a scripted walkthrough.

## Key concepts

- **Procurement**: How a large organization buys, with its security, legal and finance checks.
- **Gap analysis**: What buyers will require, against what you have.
- **Service level agreement**: A service level promised in a contract, with a remedy if missed.
- **Single sign-on (SSO)**: Signing in with the customer's own identity provider.
- **Sandbox tenant**: A safe company with made-up data for prospects to try.

## Outline

1. What three target accounts will ask
2. Documentation a customer's team can use
3. Support with response times
4. Service levels you can back
5. Single sign-on
6. A sandbox that sells

## Prerequisites

- [Step 46](../step-46-the-company-runs-on-workers/)

## Build it with Claude Code or Codex

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** Promise only service levels your step 35 measurements support.

> 🦄 **One human and AI: the three roles Claude Code or Codex plays in this step.** As your **co-founder**, it plays an enterprise buyer's procurement team. As your **developer**, it builds single sign-on and the sandbox. As your **domain expert**, it explains what larger firms in your field require of a supplier. Its domain knowledge is a draft, not evidence: a qualified professional checks anything a customer relies on.

**1. Start a new session for this step.** Open your local `learn-ai-native-startup` folder in Claude Code (the **Code** tab of Claude Desktop) or in Codex (the Codex app), start a new session for step 47, and write your "Done when" sentence at the top of `step-47-enterprise-ready/NOTES.md`.

```text
You are my co-founder for this step. Read AGENTS.md, step-47-enterprise-ready/README.md, venture/CLAUDE.md, venture/product/CLAUDE.md and my NOTES.md from the previous step. Tell me in a few lines what this step asks of me and of you, what you need from me first, and which commands you will need my permission to run. Don't change any files yet.
```

**2. The gap analysis.**

```text
From my notes on conversations with larger prospects (anonymized) and public procurement requirements for my vertical, draft venture/docs/enterprise/gap-analysis.md for three target accounts described by segment and size only: what their procurement, security and legal teams will ask for before a multi-year contract, what we already have (with links to venture/docs/security/ and the product), the gaps, and a plan in order of what blocks a sale first.
```

**3. Documentation, support and service levels.**

```text
Draft the customer documentation in venture/docs/product/ from what the product does today (check each claim against the code), a support playbook with severity levels from my bug-triage.md, and service levels in venture/docs/enterprise/service-levels.md backed only by measurements in venture/product/docs/service-levels.md and my load report. Add a short data-protection page for buyers that explains my step 31 privacy filter from privacy-filter-eval.md, with its limits. Flag any promise the measurements don't support.
```

**4. Single sign-on and the sandbox.**

```text
Read the Better Auth SSO plugin docs. Add single sign-on per company (OIDC and SAML) linked to the company's organization, tests first: a user from one company's identity provider can only ever join that company. Then build a sandbox tenant with made-up data that resets nightly, and a demo environment with a scripted walkthrough in venture/docs/enterprise/demo.md. Run the cross-tenant suite.
```

**5. Talk it through with your co-founder.** Rehearse an enterprise buyer. Claude Code or Codex is your co-founder: it asks, challenges and proposes, and you decide.

```text
Run a mock procurement call with me: be the buyer's security lead, then their lawyer, then their finance lead. Ask what each would ask, and afterwards tell me which answers would stall the deal and which document would fix each. Ask one question at a time, say plainly when you disagree, and don't change any files unless I ask you to. Record any decision we make in venture/docs/decision-log.md.
```

**6. Improve, check and commit.** Paste the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step) and let Claude improve the work in rounds. Then, in GitHub Desktop, read the whole diff (no secrets, no personal details, no customer data), commit it as `step-47: <what you did>`, tag it `step-47-done` in **History**, and click **Push origin**.

## Testing targets

- The SSO tests pass, including that an identity provider can only admit users to its own company
- The sandbox resets nightly and holds only made-up data

## Practice questions

> 📝 **Practice in the PCSF-F style.** Ten questions written like the exam's: most are short scenarios about another startup at a moment of decision, and some show an exhibit, ask for a calculation or ask for the right order. Each says how many answers to choose. Answer on your own, without AI, in under two minutes each, then check all ten against the answers at the end. They were written for this academy, not taken from the exam, and they aren't graded. Record your score and the domains of your misses in `NOTES.md` ([step 52](../step-52-know-the-exam/) brings the scores together), and for every miss re-read the section the answer names. The [PCSF-F exam guide](../docs/pcsf-f-exam-guide.md) explains the domains.

**1.** A startup hopes to sign a multi-year contract with a large distributor. What should the founder do first? *Choose one.*

- **A.** Find what the buyer's procurement, security and legal teams will ask, and compare with what it has
- **B.** Build every enterprise feature competitors list on their sites before talking to the buyer
- **C.** Ask the buyer's sales contact to skip procurement; the startup is small and moves quickly
- **D.** Offer a large discount so that procurement is less likely to ask detailed questions about security

**2.** An enterprise buyer asks for single sign-on through their identity provider. Where does it fit in the academy's stack? *Choose one.*

- **A.** Magic links sent to each staff member's work email address
- **B.** A connector to the customer's identity provider, built from scratch for them
- **C.** The sign-in library's single sign-on plugin, linked to the customer's company
- **D.** A separate sign-in system built just for this customer, beside the existing one

**3.** Which TWO make a service level agreement credible to a large buyer? *Choose two.*

- **A.** Targets copied from the largest competitor's contract
- **B.** Targets backed by the startup's measured service levels from production
- **C.** A promise of 100 percent uptime, to show confidence in the product
- **D.** A stated remedy, such as a credit, if a target is missed

**4.** A founder is too busy to run demos for every prospect. What does the academy suggest? *Choose one.*

- **A.** A sandbox tenant with made-up data that prospects can try by themselves
- **B.** A copy of a real customer's account, with the names changed by the coding agent
- **C.** A recorded demo video, sent to every prospect in place of any hands-on trial
- **D.** A shared demo account on the production system, with real customers' data hidden

**5.** Exhibit: a gap analysis for three target accounts.

| Requirement | Account 1 | Account 2 | Account 3 | Have it? |
| --- | --- | --- | --- | --- |
| Single sign-on | Yes | Yes | Yes | No |
| Data kept in one region | No | Yes | No | No |
| On-premises install | No | No | Yes | No |

What should the founder build first? *Choose one.*

- **A.** Data kept in one region: it is a legal requirement for every business
- **B.** Single sign-on, which all three target accounts require
- **C.** On-premises install; the hardest feature impresses buyers most
- **D.** All three at once, so that no account is kept waiting for anything it needs

**6.** Why does the academy ask for product documentation a customer's team can use? *Choose one.*

- **A.** So procurement can tick a box, whether or not anyone reads it
- **B.** So the support team can link to answers instead of writing them
- **C.** So the documentation site ranks in search and brings in leads
- **D.** So their staff can set up and use the product without the founder

**7.** A support playbook sets response times. Which is most important to get right? *Choose one.*

- **A.** The fastest possible times for every request, so the startup looks responsive
- **B.** The same time for every kind of request, so the playbook is simple to read and follow
- **C.** Times it can actually meet with the people and workers it has, by severity
- **D.** Times set by the customer, whatever the startup can deliver

**8.** An enterprise buyer asks for a list of every company that will process their data. What should the founder send? *Choose one.*

- **A.** A statement that the startup processes all data itself, with no others
- **B.** The cloud host and database only: model calls store no data
- **C.** A link to the security page, which says data is handled carefully
- **D.** The subprocessor list, including the model providers, kept current

**9.** A large buyer's contract would need features that only that buyer wants, taking three months. Which consideration is about the moat? *Choose one.*

- **A.** Whether the work deepens what many customers rely on, or is a one-off
- **B.** Whether the buyer's logo will impress smaller prospects in the segment
- **C.** Whether the contract pays enough to cover three months of work
- **D.** Whether the buyer will give a public reference at the end of it

**10.** Put these in order: (1) build the gaps that matter most; (2) find what three target accounts would ask for; (3) write the gap analysis; (4) set up the sandbox tenant and demo environment. *Choose one.*

- **A.** 3, 2, 1, 4
- **B.** 2, 3, 1, 4
- **C.** 1, 2, 3, 4
- **D.** 4, 1, 2, 3

### Answers

<details>
<summary>Open the answers only after you have answered all ten</summary>

**1. A.** A gap analysis comes before building for enterprise. (B) competitors' lists aren't this buyer's requirements; (C) procurement can't be skipped for a contract like this; (D) discounts don't remove procurement's checks. *Domain 5, Trust: Security, Compliance and Honest Evidence (5.2 Compliance and Enterprise Readiness).* Re-read: [Key concepts](#key-concepts)

**2. C.** SSO plugs into the same sign-in and company model. (A) email links don't use the buyer's identity provider, which is what single sign-on means; (B) a one-off build splits identity; the plugin links the provider to the same company model; (D) a second sign-in system splits identity and doubles the risk. *Domain 5, Trust: Security, Compliance and Honest Evidence (5.2 Compliance and Enterprise Readiness).* Re-read: [Key concepts](#key-concepts)

**3. B, D.** A promise backed by measurement is one you can keep. A contract SLA says what happens when it is missed. (A) copied targets may be impossible to meet; (C) no service can promise that, and buyers know it. *Domain 5, Trust: Security, Compliance and Honest Evidence (5.2 Compliance and Enterprise Readiness).* Re-read: [Key concepts](#key-concepts)

**4. A.** It sells while the founder is busy, with no real data at risk. (B) renaming doesn't anonymize a real customer's data; (C) a video can't show how the product handles their questions; (D) real data in a demo is a leak waiting to happen. *Domain 5, Trust: Security, Compliance and Honest Evidence (5.2 Compliance and Enterprise Readiness).* Re-read: [Key concepts](#key-concepts)

**5. B.** The gap every target shares comes first. (A) only one account asked; legal needs vary; (C) only one account needs it, and it is costly; (D) building everything at once delays the shared need. *Domain 5, Trust: Security, Compliance and Honest Evidence (5.2 Compliance and Enterprise Readiness).* Re-read: [Key concepts](#key-concepts)

**6. D.** Documentation scales support and passes procurement. (A) it must be usable; staff set up and use the product with it; (B) that helps support, but the aim is the customer's staff working without the founder; (C) marketing is a side effect; it is for the customer's team. *Domain 5, Trust: Security, Compliance and Honest Evidence (5.2 Compliance and Enterprise Readiness).* Re-read: [Key concepts](#key-concepts)

**7. C.** A promise the company can't keep loses trust. (A) impossible promises are broken promises; (B) a password reset and an outage need different times; (D) targets must be agreed and achievable. *Domain 5, Trust: Security, Compliance and Honest Evidence (5.2 Compliance and Enterprise Readiness).* Re-read: [Key concepts](#key-concepts)

**8. D.** Buyers need to know everyone who touches their data. (A) false if model providers or hosts process it; (B) model providers process the data in each call; they are subprocessors; (C) a general statement isn't the list the buyer asked for. *Domain 5, Trust: Security, Compliance and Honest Evidence (5.3 Real People, Privacy and Honest Evidence).* Re-read: [Key concepts](#key-concepts)

**9. A.** Work that grows shared edge cases and integrations adds to the moat; one-offs don't. (B) that is marketing, not the moat; (C) that is economics, not the moat; (D) a reference is sales evidence, not a moat. *Domain 3, Market Entry and Defensibility (3.2 The Moat).* Re-read: [Key concepts](#key-concepts)

**10. B.** Ask, analyse, build, then let the sandbox sell. (A) the analysis needs the buyers' requirements first; (C) building before finding out builds the wrong things; (D) the sandbox and builds come before knowing what buyers need. *Domain 5, Trust: Security, Compliance and Honest Evidence (5.2 Compliance and Enterprise Readiness).* Re-read: [Key concepts](#key-concepts)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the academy repo.

- [ ] Your fork is synced with the academy repo
- [ ] This step's work is committed in `venture/`, with your notes in `step-47-enterprise-ready/NOTES.md`
- [ ] No secrets, no real person's personal details and no customer data are committed
- [ ] `gap-analysis.md` for three target accounts (by segment, no names), with a plan
- [ ] Customer documentation, a support playbook and service levels backed by measurements
- [ ] Single sign-on per company with Better Auth's SSO plugin, with tests
- [ ] A sandbox tenant and a demo environment
- [ ] Tenant isolation: a user from one company's identity provider can only ever join that company, and the sandbox can't reach any real customer's data, with tests
- [ ] `NOTES.md` starts with your "Done when" sentence, and records what you did, your Gilsdorf grades with their evidence, and what you would do differently
- [ ] **Practice questions:** your score out of ten and the domains of any misses are in `NOTES.md`, from answering the ten questions on your own before opening the answers
- [ ] **Decision log:** this step's main decision is in `venture/docs/decision-log.md`, with the options you weighed and who decided it; the step's main decision is yours, made before your AI argued the other side
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-47-done` and pushed

## References

- [*The Founder's Playbook*](https://claude.com/resources/guides/the-founders-playbook-building-an-ai-native-startup)
- [Better Auth: SSO plugin](https://better-auth.com/docs/plugins/sso)

---

← [Step 46: The Company Runs on Workers](../step-46-the-company-runs-on-workers/) · [Roadmap](../README.md#roadmap) · [Step 48: Build Go-to-Market](../step-48-build-go-to-market/) →
