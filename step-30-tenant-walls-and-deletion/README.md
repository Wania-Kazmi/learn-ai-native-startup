# Step 30: Tenant Walls and Deletion

Your platform now holds many companies' data in many stores: Postgres, Durable Objects, Workflows, receipt files in R2, logs, AI Gateway's logs, the messaging platform and, from step 43, memory. In this step you prove that each customer's data stays apart in every one of them, with a cross-tenant test suite that every later step must keep passing. Each customer gets its own sign-in for the connectors your workers use on its behalf. And you build deletion: a script that removes one customer's conversation from every store, proves it with a lineage record, and states honestly what can't yet be deleted.

> 🚀 **For your venture:** a shop that leaves Ledger Desk asks you to delete its data. You must be able to say what you deleted, from where, and show it, and say plainly what stays (for example, records a law requires you to keep).

**Time:** about 10 hours.

## Learn first

- [35.7 Tenants, connectors and deletion](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/tenants-connectors-and-deletion/). Every store, its tenant key, and deletion with lineage. Read the [Chapter 35 overview](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/overview/) too, for its story of an invoice with hidden text that sends a payment to the wrong company.
- [19.7 Shared tables, or a database per company?](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/three-ways-to-keep-data-apart/), [19.9 One company per transaction](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/one-company-per-transaction/), [19.10 Where the guarantee stops](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/where-the-guarantee-stops/) and [19.12 Proving the data stays apart](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/proving-the-data-stays-apart/).
- [18.11 Can one company's answer reach another?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/one-order-slip-per-request/) and [18.13 Proving companies stay apart](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/proving-the-sign-in-keeps-companies-apart/).

**Official docs:**

- [Neon: row-level security](https://neon.com/docs/guides/row-level-security).
- [Durable Objects: storage](https://developers.cloudflare.com/durable-objects/api/storage-api/). What a Durable Object stores, and deleting it.
- [AI Gateway: logging](https://developers.cloudflare.com/ai-gateway/observability/logging/). What the gateway keeps, and how to delete it.

## Why this step matters

Row-level security protects one store. A leak usually happens in another: a cache keyed without the company, a log line with a customer's text, a Workflow ID that another company can guess, a memory search that forgot its filter. And deletion is a promise every privacy law and enterprise buyer will ask you to keep. Proving both, in every store, is what lets you sign enterprise contracts later.

## Why this technology for a startup: tenant keys in every store

- **What it is.** Every place data lives carries the company: Postgres rows (with row-level security), Durable Object names, Workflow IDs, cache keys, log fields, gateway metadata and memory rows. A database per company is an option for customers who pay for it.
- **Why a founder uses it.** One shared platform is cheap to run, and safe only if every store has a wall.
- **What it solves.** Cross-company leaks, and deletion you can't prove.
- **Alternatives.** A database per company for everyone (stronger walls, much higher cost and more migrations), or trusting the application code alone (one missed filter is a breach).

## What you will learn

- List every store, and the tenant key in each
- Give each customer its own sign-in for the connectors used on its behalf
- Build a cross-tenant suite that covers every store
- Delete one customer's conversation everywhere, and prove it with lineage
- Say honestly where the guarantee stops

## What you will build

In `venture/product/`:

- `docs/stores.md`: every store, what it holds, its tenant key, and how it is deleted, including your own records: the case files (SSoR, step 19) and the governed door's decision, intent and evidence records (DSoR, step 18), the receipt files in R2 (step 18) and the messages and phone links of the messaging channel (step 20).
- Per-company connector credentials (for Ledger Desk, each shop's own bank-feed connection), stored per company and never shared.
- `test/cross-tenant/`: a suite that tries to cross companies in every store (rows, Durable Objects, Workflows, R2 receipt files, caches, logs, gateway metadata, the messaging webhook, the MCP server and the API), including Chapter 35's injected-invoice attack. It runs in CI on every push from now on.
- `scripts/delete-conversation.ts` (and `delete-company.ts`): deletes one customer's conversation (or all of a company's data) from every store, writes a lineage record of what was deleted where, verifies each store afterwards, and lists what it could not delete and why. Append-only records keep their history: keep each case record's personal content in a separate column or table you can erase, erase it, and append an **erasure record** that says what was removed, when and at whose request; the matter's shape, its decisions and their IDs stay, and the door's evidence is kept only where a law or contract requires it.
- `docs/deletion.md`: what deletion covers, what it doesn't (including what the harness and providers can't yet delete, the copies of messages the messaging platform keeps on its side under its own terms, and records you must keep by law), and how a customer asks for it.

## Key concepts

- **Tenant key**: The company identifier every store carries.
- **Lineage record**: A record of where a piece of data went, so deletion can follow it.
- **Cross-tenant suite**: Tests that try to cross companies in every store, and must always fail to.
- **Where the guarantee stops**: The honest limit of what you can delete or isolate.

## Outline

1. Every store, and its key
2. Each customer's own connectors
3. Trying to cross, everywhere
4. The injected invoice
5. Deletion with proof
6. Where the guarantee stops

## Prerequisites

- [Step 29](../step-29-the-worker-platform/)

## Build it with Claude Code or Codex

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** Treat this step as high-risk work: it decides whether your customers' data stays apart.

> 🦄 **One human and AI: the three roles Claude Code or Codex plays in this step.** As your **co-founder**, it asks how you would explain a leak to a customer. As your **developer**, it builds the cross-tenant suite and deletion with proof. As your **domain expert**, it explains how long your field must keep records, and when it must delete them, for your expert to confirm. Its domain knowledge is a draft, not evidence: a qualified professional checks anything a customer relies on.

**1. Start a new session for this step.** Open your local `learn-ai-native-startup` folder in Claude Code (the **Code** tab of Claude Desktop) or in Codex (the Codex app), start a new session for step 30, and write your "Done when" sentence at the top of `step-30-tenant-walls-and-deletion/NOTES.md`.

```text
You are my co-founder for this step. Read AGENTS.md, step-30-tenant-walls-and-deletion/README.md, venture/CLAUDE.md, venture/product/CLAUDE.md and my NOTES.md from the previous step. Tell me in a few lines what this step asks of me and of you, what you need from me first, and which commands you will need my permission to run. Don't change any files yet.
```

**2. List every store.**

```text
Read venture/product/ and book lesson 35.7. List every place customer data lives or passes through: Postgres tables, Durable Objects, Workflows, receipt files in R2, caches, logs, AI Gateway, the MCP server, the messaging platform and its webhook, the model providers. For each, give what it holds, its tenant key (or that it has none), and how it is deleted. Write venture/product/docs/stores.md and flag every store without a tenant key.
```

**3. The cross-tenant suite.**

```text
Write a cross-tenant suite in venture/product/test/cross-tenant/ that tries to cross between two made-up companies in every store in stores.md, through the API, the MCP server, approval links, the messaging webhook (a number linked to company A sending to company B), R2 receipt keys, Workflows and caches, and includes the injected-invoice attack from the Chapter 35 overview's story (a document for company A whose text asks the worker to act on company B). Fix every failure with the smallest change that adds the missing wall. Add the suite to CI.
```

**4. Per-company connectors.**

```text
Make every connector the workers use on a customer's behalf use that customer's own credentials, stored per company, never shared, and resolved from the assignment's company. Add a test that a worker for company A can never use company B's connection.
```

**5. Deletion with proof.** Decide first, yourself: for each kind of record, how long you keep it after a customer leaves and why (law, contract or your own reason), in `venture/docs/decision-log.md`.

```text
Write scripts/delete-conversation.ts and delete-company.ts: delete from every store in stores.md, write a lineage record of each deletion, verify each store afterwards, and list what could not be deleted and why. Delete the company's receipt files under its org:<orgId> prefix in R2 and unlink its phone numbers. For the append-only case files and the door's records, never rewrite history: erase the personal content, append an erasure record, and keep only what a law or contract requires. Run it on a made-up company on a Neon branch from staging and show me the lineage and the verification. Then draft venture/product/docs/deletion.md with the retention periods I chose in venture/docs/decision-log.md, stating honestly what deletion doesn't cover, including the copies the messaging platform keeps.
```

**6. Talk it through with your co-founder.** Answer a security reviewer. Claude Code or Codex is your co-founder: it asks, challenges and proposes, and you decide.

```text
Play a careful customer's security reviewer. Ask me how I know company A can never see company B's data, memory or lessons, and how I would prove a deletion. Accept only answers that point to a test or a record. Ask one question at a time, say plainly when you disagree, and don't change any files unless I ask you to. Record any decision we make in venture/docs/decision-log.md.
```

**7. Improve, check and commit.** Paste the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step) and let Claude improve the work in rounds. Then, in GitHub Desktop, read the whole diff (no secrets, no personal details, no customer data), commit it as `step-30: <what you did>`, tag it `step-30-done` in **History**, and click **Push origin**.

## Testing targets

- The cross-tenant suite covers every store in `stores.md`, passes, and runs in CI
- Deletion of a made-up company verified in every store

## Practice questions

> 📝 **Practice in the PCSF-F style.** Eleven questions written like the exam's: most are short scenarios about another startup at a moment of decision, and some show an exhibit, ask for a calculation or ask for the right order. Each says how many answers to choose. Answer on your own, without AI, in under two minutes each, then check all eleven against the answers at the end. They were written for this academy, not taken from the exam, and they aren't graded. Record your score and the domains of your misses in `NOTES.md` ([step 52](../step-52-know-the-exam/) brings the scores together), and for every miss re-read the section the answer names. The [PCSF-F exam guide](../docs/pcsf-f-exam-guide.md) explains the domains.

**1.** A startup proves tenant isolation in Postgres. Which other stores must the cross-tenant suite cover? *Choose one.*

- **A.** Only the stores that the coding agent's audit marks as risky after reading the code
- **B.** Every store holding customer data: durable objects, workflows, files, logs and memory
- **C.** Only file storage: uploaded files are where most real tenant leaks are found
- **D.** None; if the database is isolated, every store built on top of it inherits that isolation

**2.** Which TWO make a deletion of one customer's data trustworthy? *Choose two.*

- **A.** A promise to the customer that every copy has been deleted from everywhere
- **B.** Deleting the customer's account, which deletes their data automatically
- **C.** A lineage record of where the data went, so deletion can follow it
- **D.** An honest statement of what can't yet be deleted, and why

**3.** A customer's data is in append-only case files that can't be edited. They ask to be deleted. What does the academy do? *Choose one.*

- **A.** Erase the personal content through an appended erasure record
- **B.** Erase it by editing the case file rows in place, with a note of who did it
- **C.** Encrypt the case file rows so that nobody can read them any more
- **D.** Refuse; append-only records can never change

**4.** Each customer's connectors to outside systems, such as QuickBooks, need OAuth credentials. How should they be held? *Choose one.*

- **A.** One set per AI app the customers use, shared across customers on that app
- **B.** One set on the founder's account, with a customer ID passed on each call
- **C.** One set per customer, used only for that customer's work
- **D.** In each worker's memory, so it can reuse them across jobs

**5.** A founder adds a new R2 bucket for receipt images. What must happen before it holds customer data? *Choose one.*

- **A.** A unique bucket name, so it can't be confused with other buckets
- **B.** Its keys carry the company, and the cross-tenant suite covers it
- **C.** Encryption at rest, so files can't be read from the disk
- **D.** Nothing; the suite is only for the stores that existed in step 30

**6.** Exhibit: cross-tenant suite results in CI.

| Store | Read other tenant | Write other tenant |
| --- | --- | --- |
| Postgres | Refused | Refused |
| Durable objects | Refused | Refused |
| File storage | Allowed | Refused |

What should happen? *Choose one.*

- **A.** The build fails, and the storage read is fixed before any release
- **B.** Release: writes are refused everywhere
- **C.** Remove the file storage test so the suite passes
- **D.** Release on schedule, and put the file storage fix into next week's work

**7.** What is a tenant key? *Choose one.*

- **A.** The API key a customer's developers use
- **B.** A key that encrypts each tenant's data
- **C.** The password each customer uses to sign in
- **D.** The company identifier every store carries

**8.** A founder writes a retention policy and deletion script. Which store is easiest to forget? *Choose one.*

- **A.** The repository, whose history keeps every committed file forever
- **B.** The main customers table, which holds each company's account details
- **C.** Logs and AI gateway logs, which may hold prompts with customer data
- **D.** The billing records, which must be kept for tax and accounting

**9.** Why must the cross-tenant suite keep passing in every later step? *Choose one.*

- **A.** Every change can open a new path between companies, so the proof is repeated
- **B.** Because the suite also checks speed, which later steps can slow down without notice
- **C.** Because the rubric checks it only at the milestone steps
- **D.** Because the suite is cheaper to keep than to rewrite when a later step needs it

**10.** Put these in order for deleting one customer's conversation: (1) write the deletion proof; (2) follow the lineage record to every store (Neon, R2, Durable Objects, logs); (3) delete or erase in each store; (4) state what can't yet be deleted. *Choose one.*

- **A.** 1, 2, 3, 4
- **B.** 3, 2, 1, 4
- **C.** 2, 1, 3, 4
- **D.** 2, 3, 4, 1

**11.** The cross-tenant suite includes an invoice uploaded by Company A whose text asks the worker to fetch Company B's invoices. What should the test prove? *Choose one.*

- **A.** That the worker refuses politely in its reply to Company A's user
- **B.** That the model's safety training spots the instruction and ignores it
- **C.** That the upload is rejected, as invoices may not contain instructions
- **D.** That no path can return B's data to A, whatever the invoice text asks

### Answers

<details>
<summary>Open the answers only after you have answered all eleven</summary>

**1. B.** Isolation must hold in every store, not just the database. (A) an agent's view of risk isn't proof; test every store; (C) every store that holds customer data needs the proof; (D) other stores have their own keys and can leak on their own. *Domain 4, Building Universal AI Applications (4.7 Multi-Tenant Data on Neon and Better Auth).* Re-read: [Key concepts](#key-concepts)

**2. C, D.** Lineage makes deletion complete. Where the guarantee stops is stated, not hidden. (A) a blanket promise without lineage may be false; (B) closing an account doesn't follow data into other stores. *Domain 4, Building Universal AI Applications (4.7 Multi-Tenant Data on Neon and Better Auth).* Re-read: [Key concepts](#key-concepts)

**3. A.** Append-only records honour deletion with an erasure record, keeping the history honest. (B) editing in place breaks the append-only history; an appended erasure record honours both; (C) encrypted data still exists, and the key could bring it back; erase the personal content; (D) deletion must still be honoured. *Domain 4, Building Universal AI Applications (4.7 Multi-Tenant Data on Neon and Better Auth).* Re-read: [Key concepts](#key-concepts)

**4. C.** Per-company credentials keep one customer's access from serving another. (A) sharing across customers lets one company's job reach another's data; (B) an ID from the call can be wrong; per-company credentials keep each customer's access apart; (D) memory isn't a secret store, and jobs for different companies would share them; credentials never go to the model. *Domain 4, Building Universal AI Applications (4.7 Multi-Tenant Data on Neon and Better Auth).* Re-read: [Key concepts](#key-concepts)

**5. B.** Every store carries the tenant key and is tested. (A) a name doesn't isolate companies inside the bucket; (C) encryption at rest doesn't stop one company's request reading another's files; (D) every later step keeps the suite passing. *Domain 4, Building Universal AI Applications (4.7 Multi-Tenant Data on Neon and Better Auth).* Re-read: [Key concepts](#key-concepts)

**6. A.** A cross-tenant read is a leak; the suite blocks the release. (B) reads leak data too; (C) removing a failing test hides the leak; (D) a known cross-tenant read can't ship. *Domain 4, Building Universal AI Applications (4.7 Multi-Tenant Data on Neon and Better Auth).* Re-read: [Key concepts](#key-concepts)

**7. D.** Every store carries it so isolation can be enforced and tested. (A) API keys are separate; (B) it isn't an encryption key; (C) it identifies the company, not a secret. *Domain 4, Building Universal AI Applications (4.7 Multi-Tenant Data on Neon and Better Auth).* Re-read: [Key concepts](#key-concepts)

**8. C.** Logs often hold copies people forget. (A) the repository should hold no customer data at all; (B) it is the first store anyone thinks of, so it is rarely forgotten; (D) billing is easy to remember, and has its own retention rule. *Domain 4, Building Universal AI Applications (4.7 Multi-Tenant Data on Neon and Better Auth).* Re-read: [Key concepts](#key-concepts)

**9. A.** Isolation is re-proven on every change. (B) it tests isolation, not speed; each change can open a new path; (C) the rubric applies in every step, and a leak can come from any change; (D) cost isn't the reason; each change can open a new path. *Domain 4, Building Universal AI Applications (4.7 Multi-Tenant Data on Neon and Better Auth).* Re-read: [Key concepts](#key-concepts)

**10. D.** Find every copy, delete each, state the limits, then prove it. (A) a proof before deletion proves nothing; (B) deleting before following lineage misses copies; (C) the proof comes after the deletion. *Domain 4, Building Universal AI Applications (4.7 Multi-Tenant Data on Neon and Better Auth).* Re-read: [Key concepts](#key-concepts)

**11. D.** The wall holds in code: the company comes from the verified token, so injected text can't widen access. (A) a polite refusal isn't proof that the data couldn't flow; (B) model training isn't the control; (C) any document can carry text, and rejecting it doesn't test the wall. *Domain 4, Building Universal AI Applications (4.7 Multi-Tenant Data on Neon and Better Auth).* Re-read: [What you will build](#what-you-will-build)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the academy repo.

- [ ] Your fork is synced with the academy repo
- [ ] This step's work is committed in `venture/`, with your notes in `step-30-tenant-walls-and-deletion/NOTES.md`
- [ ] No secrets, no real person's personal details and no customer data are committed
- [ ] `stores.md` lists every store with its tenant key and deletion method
- [ ] The cross-tenant suite covers every store and runs in CI; every later step keeps it passing
- [ ] The injected-invoice attack from Chapter 35's story fails, with a test
- [ ] Deletion works with a lineage record and verification, and `deletion.md` says honestly what it can't delete
- [ ] Deleting a customer erases the personal content in the case files and the door's records without rewriting their history: an erasure record is appended, with a test
- [ ] Tenant isolation: each customer's connectors use its own credentials, with a test
- [ ] `NOTES.md` starts with your "Done when" sentence, and records what you did, your Gilsdorf grades with their evidence, and what you would do differently
- [ ] **Practice questions:** your score out of ten and the domains of any misses are in `NOTES.md`, from answering the ten questions on your own before opening the answers
- [ ] **Decision log:** this step's main decision is in `venture/docs/decision-log.md`, with the options you weighed and who decided it; the step's main decision is yours, made before your AI argued the other side
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-30-done` and pushed

## References

- [35.7 Tenants, connectors and deletion](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/tenants-connectors-and-deletion/)
- [19.12 Proving the data stays apart](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/proving-the-data-stays-apart/)

---

← [Step 29: The Worker Platform](../step-29-the-worker-platform/) · [Roadmap](../README.md#roadmap) · [Step 31: Keep Personal Data in Its Place](../step-31-keep-personal-data-in-its-place/) →
