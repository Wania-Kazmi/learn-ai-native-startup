# Step 33: Security and Compliance as Product Work

Your next customers will send a security questionnaire before they sign. In this step you treat security and compliance as product work, not paperwork done once. You review your code against the framework your target buyers expect (for example SOC 2, GDPR, HIPAA or your country's data-protection law), turn the gaps into a sequence of fixes and a list of controls and documents, and build three controls into the product: audit logging, access reviews and data retention. You write a security page, a subprocessor list that includes your model providers, and answers to a standard security questionnaire, and keep them in the repo, updated with each release.

> 🚀 **For your venture:** an accounting practice that resells Ledger Desk to its clients asks who can see their clients' books, where the data is stored, which AI providers see it, how long you keep it, and how you'd know if someone looked. You answer from the repo, the same day.

**Time:** about 10 hours.

## Learn first

- [*The Founder's Playbook*](https://claude.com/resources/guides/the-founders-playbook-building-an-ai-native-startup), the Launch stage: why security and compliance stop being deferrable, and how to make them a product workstream.
- [35.7 Tenants, connectors and deletion](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/tenants-connectors-and-deletion/) and [35.4 Model routing](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/model-routing/). Data classes, retention, and which providers see which data.
- [18.16 Who did what, for which company?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/watching-who-did-what/) and [18.15 Running the sign-in server](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/the-sign-in-server-you-run/).

**Official docs:**

- [AICPA SOC 2](https://www.aicpa-cima.com/topic/audit-assurance/audit-and-assurance-greater-than-soc-2). What a SOC 2 report covers.
- [GDPR overview from the European Commission](https://commission.europa.eu/law/law-topic/data-protection_en). The EU's data-protection rules.
- [Anthropic Trust Center](https://trust.anthropic.com/) and [OpenAI Trust Portal](https://trust.openai.com/). Your model providers' own security and data documentation, for your subprocessor list.

## Why this step matters

Security questionnaires end more early enterprise deals than price does. A startup that can answer them from documents kept up to date, backed by controls in the code, closes faster and sleeps better. Done as product work, compliance is a feature that sells.

## The trap to avoid

Mistaking an AI scan for a compliance review. Claude can map your code to a framework's controls and find real gaps quickly. It can't certify you, and it can be wrong about what a control requires. Use it to prepare; before you claim compliance with anything, a qualified person reviews it. This step never claims certification, and neither should you until you have it.

## What you will learn

- Pick the framework your buyers expect, and map your product to it
- Turn gaps into a remediation sequence
- Build audit logging, access reviews and data retention into the product
- Write a security page, a subprocessor list and questionnaire answers
- Keep them current with each release

## What you will build

In `venture/docs/security/`:

- `framework-review.md`: the framework your target buyers expect and why; each relevant control, with where your product meets it (file and line, or document), the gaps, and a remediation sequence.
- `security-page.md`: a plain-words page for customers: how data is kept apart, encrypted, retained and deleted, who can access it, and how to report a problem.
- `subprocessors.md`: every company that processes customer data for you (Cloudflare, Neon, each model provider through AI Gateway, Stripe from step 37), what each sees, where, and under what terms, linked to their own documentation.
- `questionnaire.md`: answers to a standard security questionnaire, each pointing to the evidence.

In `venture/product/`:

- **Audit logging**: every action on customers' records is already audited by your governed door (DSoR, step 18), whose decision and evidence records are the audit of those actions; don't build a second copy. This log adds what the door doesn't see: every sign-in, role change, data export, deletion and administrator action, with who, which company, what and when, append-only, readable by the company's owner, beside the door's records for that company.
- **Access reviews**: a monthly report per company of who has which role, sent to its owner to confirm.
- **Data retention**: per data class, how long it is kept, and a scheduled job that deletes what has expired, with a test.

## Key concepts

- **Control**: A specific safeguard a framework expects, such as "access is reviewed regularly".
- **Subprocessor**: A company that processes your customers' data on your behalf.
- **Audit log**: An append-only record of who did what, for which company, and when.
- **Retention policy**: How long each kind of data is kept before it is deleted.
- **Security questionnaire**: The list of questions a buyer's security team sends before signing.

## Outline

1. Which framework your buyers expect
2. Mapping the product to it
3. Audit logging
4. Access reviews
5. Retention
6. The security page and subprocessors
7. The questionnaire, answered from evidence

## Prerequisites

- [Step 32](../step-32-search-by-meaning/)

## Build it with Claude Code or Codex

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** Every claim in a security document must point to evidence in the code or a document.

> 🦄 **One human and AI: the three roles Claude Code or Codex plays in this step.** As your **co-founder**, it asks which control a buyer will ask about first. As your **developer**, it builds the controls and the documents. As your **domain expert**, it explains the rules your field's buyers must follow, for a qualified professional to confirm. Its domain knowledge is a draft, not evidence: a qualified professional checks anything a customer relies on.

**1. Start a new session for this step.** Open your local `learn-ai-native-startup` folder in Claude Code (the **Code** tab of Claude Desktop) or in Codex (the Codex app), start a new session for step 33, and write your "Done when" sentence at the top of `step-33-security-and-compliance-as-product/NOTES.md`.

```text
You are my co-founder for this step. Read AGENTS.md, step-33-security-and-compliance-as-product/README.md, venture/CLAUDE.md, venture/product/CLAUDE.md and my NOTES.md from the previous step. Tell me in a few lines what this step asks of me and of you, what you need from me first, and which commands you will need my permission to run. Don't change any files yet.
```

**2. Choose the framework and map to it.**

```text
From my interviews and pilots, help me decide which framework my target buyers will ask about (for example SOC 2, GDPR, HIPAA, or my country's data-protection law), and why. Then map venture/product/ to its relevant controls: for each control, where the product meets it (file and line, or a document), or the gap. Write venture/docs/security/framework-review.md with a remediation sequence for the gaps. Say clearly that this is preparation, not a certification or a legal opinion.
```

**3. Build the three controls.**

```text
Add to venture/product/, with tests first: an append-only audit log of sign-ins, role changes, approvals, exports, deletions and administrator actions (who, company, what, when), readable by the company's owner only; a monthly access review per company sent to its owner; and a retention policy per data class with a scheduled job that deletes expired data. Run the cross-tenant suite after each.
```

**4. Write the customer-facing documents.**

```text
Draft venture/docs/security/security-page.md, subprocessors.md (every company that processes customer data for us, what it sees and under what terms, linked to their own trust pages) and questionnaire.md (answers to a standard security questionnaire, each pointing to its evidence in the repo). Describe my step 31 privacy filter on the security page as a measured control, with its recall from privacy-filter-eval.md and its stated limits, never as anonymization; it runs on our own infrastructure, so it isn't a subprocessor, but the Container host is. Mark any answer we can't yet support as a gap, never as done.
```

**5. Keep them current.** Add a line to `venture/product/docs/deploy.md`: before each release, check whether the change affects the security page, the subprocessor list or the questionnaire, and update them.

**6. Talk it through with your co-founder.** Rehearse procurement. Claude Code or Codex is your co-founder: it asks, challenges and proposes, and you decide.

```text
Act as the procurement officer of one of my target buyers. Ask me the questions their security questionnaire would ask, and tell me which of my answers would lose the deal. Then help me rank the gaps by how many deals each would cost. Ask one question at a time, say plainly when you disagree, and don't change any files unless I ask you to. Record any decision we make in venture/docs/decision-log.md.
```

**7. Improve, check and commit.** Paste the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step) and let Claude improve the work in rounds. Then, in GitHub Desktop, read the whole diff (no secrets, no personal details, no customer data), commit it as `step-33: <what you did>`, tag it `step-33-done` in **History**, and click **Push origin**.

## Testing targets

- Tests for the audit log, access review and retention job pass
- Every questionnaire answer points to evidence, or is marked as a gap

## Practice questions

> 📝 **Practice in the PCSF-F style.** Eleven questions written like the exam's: most are short scenarios about another startup at a moment of decision, and some show an exhibit, ask for a calculation or ask for the right order. Each says how many answers to choose. Answer on your own, without AI, in under two minutes each, then check all eleven against the answers at the end. They were written for this academy, not taken from the exam, and they aren't graded. Record your score and the domains of your misses in `NOTES.md` ([step 52](../step-52-know-the-exam/) brings the scores together), and for every miss re-read the section the answer names. The [PCSF-F exam guide](../docs/pcsf-f-exam-guide.md) explains the domains.

**1.** A buyer's security team sends a questionnaire before signing. What is the academy's approach? *Choose one.*

- **A.** Answer the questionnaire once, carefully, and reuse those answers for every buyer from then on
- **B.** Treat security as product work: controls in the product, answers kept current each release
- **C.** Ask the buyer to accept the cloud host's certifications; the product runs on that host
- **D.** Claim the buyer's framework to win the deal, then close the gaps after signing

**2.** Which TWO controls does the academy build into the product? *Choose two.*

- **A.** Audit logging of who did what, for which company, and when
- **B.** A written policy that staff must handle data with care
- **C.** Access reviews and data retention rules
- **D.** A security framework's badge shown on the pricing page

**3.** A founder's subprocessor list names the cloud host and the database. What is missing? *Choose one.*

- **A.** The coding agent the founder uses to write code
- **B.** The startup's accountant, who sees the startup's own invoices
- **C.** The customers' own staff, who enter the data into the product
- **D.** The model providers, which process customers' data too

**4.** The coding agent maps the product to a framework's controls and says the product is "compliant". What should the founder do? *Choose one.*

- **A.** Publish "compliant" on the website: the agent's mapping covered every control
- **B.** Use the mapping to prepare, but have a qualified person review it before claiming anything
- **C.** Ask a second AI to check the mapping, and claim compliance if both of them agree
- **D.** Discard the mapping and start again by hand; AI output can't be used for compliance

**5.** What is an audit log? *Choose one.*

- **A.** A dashboard of each company's usage and costs, broken down by month
- **B.** A file of the errors the product writes when something breaks
- **C.** An append-only record of who did what, for which company, and when
- **D.** A daily export of the database, kept for recovery

**6.** Exhibit: a retention policy draft.

| Data | Kept for |
| --- | --- |
| Customer books | As long as the contract lasts, then 90 days |
| AI gateway logs with prompts | Forever |
| Audit log | 7 years |

What should the founder question first? *Choose one.*

- **A.** Keeping prompt logs forever, which holds customer data with no limit
- **B.** Keeping the audit log for seven years, which is far longer than buyers need
- **C.** Deleting customer books 90 days after the contract ends
- **D.** Its length: a one-page policy is easier for buyers to accept

**7.** A founder's target buyers are clinics. Which framework should the review use? *Choose one.*

- **A.** The one the coding agent picks after reading the product's code and docs
- **B.** The best-known general framework; every buyer recognises its name
- **C.** The one the largest competitor lists on its security page
- **D.** The one those buyers expect for health data, checked with a qualified adviser

**8.** Why does the academy keep the security page and questionnaire answers in the repository? *Choose one.*

- **A.** So competitors can't read them: the repositories are private
- **B.** So the coding agent can answer questionnaires alone
- **C.** They change each release, so they are reviewed and updated like code
- **D.** So the cloud host's auditors can check them during its yearly audit

**9.** A buyer asks whether the product is certified. It isn't. What should the founder say? *Choose one.*

- **A.** That certification is in progress; an audit is planned for next year
- **B.** That it is "certification-ready", which most buyers take to mean certified
- **C.** That certification isn't needed for a product like this
- **D.** That it isn't certified, which controls are in place, and what the plan is

**10.** Put these in order for compliance as product work: (1) build controls into the product; (2) review the code against the buyers' framework; (3) turn the gaps into a sequence of fixes; (4) write the security page and questionnaire answers. *Choose one.*

- **A.** 4, 2, 3, 1
- **B.** 2, 3, 1, 4
- **C.** 1, 2, 3, 4
- **D.** 2, 4, 1, 3

**11.** What does an access review, built into the product, do? *Choose one.*

- **A.** Lists who can reach customer data, and in which role, for someone to confirm or remove
- **B.** Checks each sign-in's password strength and asks weak ones to change at the next login
- **C.** Records every tool call with who made it, so an auditor can replay any day's activity
- **D.** Scans the code for routes that skip the role check and fails the build when it finds one

### Answers

<details>
<summary>Open the answers only after you have answered all eleven</summary>

**1. B.** Treat it like code, not paperwork done once. (A) answers drift as the product changes; they must be kept current; (C) the host's controls don't cover the startup's own product; (D) claiming what isn't true is misrepresentation. *Domain 5, Trust: Security, Compliance and Honest Evidence (5.2 Compliance and Enterprise Readiness).* Re-read: [Key concepts](#key-concepts)

**2. A, C.** An append-only audit log answers what happened. Regular access reviews and retention are controls buyers expect. (B) a policy alone isn't a control built into the product; (D) a badge isn't a control. *Domain 5, Trust: Security, Compliance and Honest Evidence (5.2 Compliance and Enterprise Readiness).* Re-read: [Key concepts](#key-concepts)

**3. D.** Every company processing customers' data is a subprocessor. (A) it shouldn't receive customers' data; (B) the accountant handles the startup's own data, not its customers'; (C) customers are the controllers, not subprocessors. *Domain 5, Trust: Security, Compliance and Honest Evidence (5.2 Compliance and Enterprise Readiness).* Re-read: [Key concepts](#key-concepts)

**4. B.** An AI can't certify; a qualified person reviews before any claim. (A) a claim needs qualified review and often an audit; (C) two AIs agreeing isn't a qualified review; (D) the mapping is useful preparation; it just isn't a claim. *Domain 5, Trust: Security, Compliance and Honest Evidence (5.2 Compliance and Enterprise Readiness).* Re-read: [Key concepts](#key-concepts)

**5. C.** It can't be edited, so it answers what happened. (A) usage isn't a record of who did what; (B) an error log isn't an audit log; (D) a backup restores data; it doesn't record actions. *Domain 5, Trust: Security, Compliance and Honest Evidence (5.2 Compliance and Enterprise Readiness).* Re-read: [Key concepts](#key-concepts)

**6. A.** Data kept forever is a risk with no clear need. (B) long audit retention is often expected; (C) a short tail after the contract is reasonable; (D) length isn't the issue; data kept forever is. *Domain 5, Trust: Security, Compliance and Honest Evidence (5.2 Compliance and Enterprise Readiness).* Re-read: [Key concepts](#key-concepts)

**7. D.** The framework follows the buyers and their data. (A) the buyer's needs decide, checked with a qualified adviser; (B) clinics expect the framework for health data; (C) a competitor's buyers may differ; follow these buyers and their data. *Domain 5, Trust: Security, Compliance and Honest Evidence (5.2 Compliance and Enterprise Readiness).* Re-read: [Key concepts](#key-concepts)

**8. C.** Kept with the code, they stay current. (A) privacy isn't the reason; (B) a person approves what is sent; (D) the host's auditors check the host; these answers change with each release. *Domain 5, Trust: Security, Compliance and Honest Evidence (5.2 Compliance and Enterprise Readiness).* Re-read: [Key concepts](#key-concepts)

**9. D.** Honesty about status, backed by evidence of controls. (A) a planned audit isn't "in progress"; say plainly it isn't certified, then the controls and the plan; (B) a phrase designed to mislead is dishonest; (C) the buyer decides what they need. *Domain 5, Trust: Security, Compliance and Honest Evidence (5.2 Compliance and Enterprise Readiness).* Re-read: [Key concepts](#key-concepts)

**10. B.** Review, plan the gaps, build controls, then describe them. (A) writing answers before review describes controls that may not exist; (C) building before review may build the wrong controls; (D) answers before the fixes describe gaps as controls. *Domain 5, Trust: Security, Compliance and Honest Evidence (5.2 Compliance and Enterprise Readiness).* Re-read: [Key concepts](#key-concepts)

**11. A.** An access review regularly confirms that each person's access is still needed. (B) that is a password policy; (C) that is the audit log; (D) that is an architecture check, useful but not a review of people's access. *Domain 5, Trust: Security, Compliance and Honest Evidence (5.2 Compliance and Enterprise Readiness).* Re-read: [What you will build](#what-you-will-build)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the academy repo.

- [ ] Your fork is synced with the academy repo
- [ ] This step's work is committed in `venture/`, with your notes in `step-33-security-and-compliance-as-product/NOTES.md`
- [ ] No secrets, no real person's personal details and no customer data are committed
- [ ] `framework-review.md` maps the product to one named framework, with gaps and a remediation sequence, and says it is not a certification
- [ ] Audit logging, access reviews and retention are built, with tests, and actions on customers' records come from the DSoR door's evidence rather than a second log
- [ ] The security page, subprocessor list (with your model providers) and questionnaire answers are in the repo, each claim backed by evidence, with the step 31 privacy filter described by its measured recall, not as anonymization
- [ ] The deploy checklist keeps them current with each release
- [ ] Tenant isolation: a company's owner sees only their own company's audit log and access review, with a test
- [ ] `NOTES.md` starts with your "Done when" sentence, and records what you did, your Gilsdorf grades with their evidence, and what you would do differently
- [ ] **Practice questions:** your score out of ten and the domains of any misses are in `NOTES.md`, from answering the ten questions on your own before opening the answers
- [ ] **Decision log:** this step's main decision is in `venture/docs/decision-log.md`, with the options you weighed and who decided it; the step's main decision is yours, made before your AI argued the other side
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-33-done` and pushed

## References

- [*The Founder's Playbook*](https://claude.com/resources/guides/the-founders-playbook-building-an-ai-native-startup)
- [18.16 Who did what, for which company?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/watching-who-did-what/)

---

← [Step 32: Search by Meaning: Answers That Cite or Abstain](../step-32-search-by-meaning/) · [Roadmap](../README.md#roadmap) · [Step 34: Every Client, Every Release: Connector Evals and Cross-Client Tests](../step-34-every-client-every-release/) →
