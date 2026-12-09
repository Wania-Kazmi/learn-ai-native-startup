# Step 18: Build the Durable Worker

Now you build your product's AI Worker, Part IV's way. It runs on Pi Durable, with one Durable Object per conversation, so each customer conversation keeps its own state and survives a crash. It has the tools your spec names, a record of its work in Postgres, and an approval that waits days for the named reviewer through a signed link and costs nothing while it waits. You prove it with the hard tests: a crash right after a side effect, two messages at once, a rejection and a deadline. Then you run fifty jobs and compare their cost with your step 13 model.

> 🚀 **For your venture:** for Ledger Desk, the worker categorizes a shop's transactions, asks the owner about the unclear ones, and prepares the entries for the accountant's approval. The owner can also just tell it: "paid 4,250 to Metro Flour today", with a photo of the receipt, and the worker records it. If it crashes after posting an entry, it must never post it twice.

> ✨ **Your Universal AI Application:** this is the first half of the academy's promise, a standalone AI Worker that does the work for your customers on its own, with its approvals through signed links, whether or not they ever open an AI app. See [where this fits in the architecture](../docs/universal-ai-application.md#the-architecture).

> 🔁 **Chose another foundation in step 16?** Do this step's work on your chosen foundation, and keep every test below: they check behaviour, not the library. See [the reference stack and your stack](../step-16-choose-the-foundation/#why-this-technology-for-a-startup-a-harness-and-a-durable-home-for-it).

**Time:** about 18 hours.

## Learn first

- [Chapter 33. Building a Durable AI Worker on Cloudflare with Claude Code](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/overview/), all of it: [33.1 The ideas first](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/the-ideas-first/), [33.3 Build it step by step](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/build-it-step-by-step/), [33.4 One object per conversation](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/one-object-per-conversation/), [33.5 Waiting for a person](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/waiting-for-a-person/), [33.6 Test it the hard way](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/test-it-the-hard-way/) and [33.8 When Claude Code gets it wrong](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/when-claude-code-gets-it-wrong/).
- [Lab 33](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/lab/). The book's version of this step.
- [25.1 A prompt is code](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/a-prompt-is-code/), [25.7 Structured outputs](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/structured-outputs/) and [25.9 Validate before use](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/validate-before-use/). The worker's instructions, and output your code can trust.
- [30.3 Images, documents and files](https://agentfactory.panaversity.org/building-ai-workers/shipping-claude-applications/images-documents-and-files/). Receipts, statements and bills as input.

**Official docs:**

- [Pi harness on Cloudflare](https://developers.cloudflare.com/agents/harnesses/pi/). The harness you build on.
- [Durable Objects](https://developers.cloudflare.com/durable-objects/). One object per conversation.
- [DSoR: start here](https://github.com/panaversity/dsor/blob/main/docs/learn/start-here.md) and [its learning path](https://github.com/panaversity/dsor/blob/main/docs/learn/learning-path.md). Fifteen minutes on what the governed door is for, then the five stages you build part of in this step.
- [DSoR: the command pipeline](https://github.com/panaversity/dsor/blob/main/specs/dsor/03-execution.md#21-command-pipeline). The order every command passes through, and why the decision and the intent are written before anything happens.

**Optional reading (not graded):**

- [How we implemented Claude Managed Agents entirely on Cloudflare Workers using Pi-Durable](https://x.com/Vercantez/status/2128930968190726203), a post by the team behind [camelRun](https://github.com/qaml-ai/run). One company's account of moving its production agents onto Pi Durable, Cloudflare Workers and Durable Objects, the same foundation as this step. Read it for three ideas: a run that crashes picks up where it stopped; the agent is its own service, like a database, so deploying your app doesn't interrupt the work in flight; and Claude Managed Agents is the right choice when you want hosted durability on Anthropic's models and don't need other models or your own copy of the code. It is a company writing about its own product, so treat its production numbers as its own claim. It changes nothing you build or test in this step.

## Why this step matters

This worker is your product. Customers will trust it with their records and, through approvals, with their money. A worker that loses work on a crash, posts an entry twice, or bills you while it waits a week for a reviewer isn't a product. The hard tests are what let you promise a customer it won't happen.

## Why this technology for a startup: a durable worker

- **What it is.** A worker whose every turn and tool result is saved as it goes, in a Durable Object named for one conversation. After a crash, it replays to where it was.
- **Why a founder uses it.** Your customers' work takes days (an owner answers on Thursday, the accountant approves on Monday) and must survive anything in between.
- **What it solves.** Lost work, doubled side effects, and paying for compute while waiting for a person.
- **Alternatives.** A plain agent loop in a request (dies with the request), a queue of jobs with your own state (you build durability yourself), or Claude Managed Agents (hosted durability, at its price).

## What you will learn

- Build a Pi Durable worker from your spec, with tools in a registry
- Keep each conversation in its own Durable Object, named from its company and conversation
- Make every side effect replay-safe with a saved idempotency key
- Wait for a person through a signed link, with nothing running while it waits
- Test crashes, races, rejections and deadlines
- Measure cost per job against your model

## What you will build

In `venture/product/`:

- The worker on Pi Durable, with the tools from `spec.md` (for Ledger Desk: `list_transactions`, `suggest_category`, `ask_owner`, `post_entries` and `request_approval`), its instructions kept as a versioned file, and structured outputs validated before use. Define each tool **once** in `venture/product/src/tools/` (name, description for the model, input schema, read-only or destructive annotation, the role it needs, and its code), so step 21 can expose the very same definitions over MCP without rewriting them.
- The **governed door (DSoR)** from step 17 in `venture/product/src/dsor/`: every operation passes one pipeline (the caller and company from the verified token, the role re-checked, the rules, an approval when a rule demands one, an idempotency key, and an evidence row), behind a port (for Ledger Desk, `LedgerPort`: list accounts, list transactions, post entries with an idempotency key, attach a document, close a period), with two adapters: `native-neon` (your own records in Neon) and `fake` (in memory, for tests). The tools call only the port. A **contract test suite** in `test/contract/` that every adapter must pass, so a later adapter (step 45) can't quietly behave differently. Which adapter a company uses comes from its settings, never from tool input, and every port call carries the tenant context from the verified token, so an adapter can only ever reach the signed-in company's records. The cross-tenant suite runs against every adapter, not just Neon.
- **Recording from a conversation** (for Ledger Desk, `record_expense`): the owner says what happened in a message and attaches the receipt as a photo or PDF. The worker reads it (book lesson 30.3), extracts the supplier, date, amount, currency and tax as exact decimals, proposes the category from the expert's admitted rule, and records the entry through the governed door with the receipt kept in R2 under the company's key as its evidence. It never guesses: an unreadable or missing field becomes a question to the owner, a receipt seen before (the same file hash, or the same supplier, date and amount) is flagged as a possible duplicate, and anything over the approval threshold in the rules waits for the reviewer. The message and the receipt are treated as data, never as instructions.
- One Durable Object per conversation, named `company:<companyId>:conversation:<conversationId>`, with the company taken from the caller (a fixed test company until step 20).
- The expert's rules read only from what `ksor build` admitted in `venture/ksor/`, loaded at build time with each rule's document and version, so the worker never follows a draft and its decisions name the rule they used.
- The worker's record in Neon (dev branch): assignments, steps, approvals and outcomes, with forced row-level security.
- An approval that waits for the named reviewer through a signed, expiring link, with no code running while it waits, and handles approve, reject and expiry.
- The hard tests, from recorded model answers: a crash right after `post_entries`, two messages at once in one conversation, a rejection, a deadline passed.
- `docs/cost-report.md`: fifty made-up jobs run on the dev branch, cost per job by kind of work, compared with step 13.

## Key concepts

- **One object per conversation**: Each customer conversation has its own Durable Object, so no two share state.
- **Replay-safe**: A tool that, when run again after a crash, changes nothing new.
- **Idempotency key**: A key saved with `api.memo()` before an outside call, so a repeated call is recognized.
- **Signed link**: A link that proves who may approve, and expires.
- **Hibernation**: The object sleeps while it waits, and costs nothing.
- **Governed door (DSoR)**: The one path to the customer's records, which checks every action and keeps its evidence.

## Outline

1. Tools in a registry
2. One object per conversation
3. The worker's record
4. Never twice
5. Waiting for a person
6. Test it the hard way
7. Fifty jobs, priced

## Prerequisites

- [Step 17](../step-17-architecture-scope-and-claude-md/)

## Build it with Claude Code or Codex

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** Build in the steps 33.3 shows, and run the tests after each.

> 🦄 **One human and AI: the three roles Claude Code or Codex plays in this step.** As your **co-founder**, it asks what happens when the worker is wrong. As your **developer**, it builds the durable worker tests first, breaks it and prices it. As your **domain expert**, it writes the cases the approval must catch, for your expert to confirm. Its domain knowledge is a draft, not evidence: a qualified professional checks anything a customer relies on.

> 🔁 **Chose piggyback first in step 7?** Build your buyers' main system as your first adapter, against the vendor's sandbox, next to the fake adapter, and keep every door test; the external-adapter rules in [step 45](../step-45-your-moat/#what-you-will-build) (per-company OAuth, the mirror rule, `OUTCOME_UNKNOWN`) apply from now, and the native Neon adapter can wait for your pivot. See [the Piggyback Protocol Pivot](../docs/piggyback-protocol-pivot.md).

> 🔁 **Building with Codex?** This step's book lessons are written for Claude Code. [This table](../docs/panaversity-ai-method.md#if-you-build-with-codex) maps each Claude Code setting they use to its Codex equivalent.

**1. Start a new session for this step.** Open your local `learn-ai-native-startup` folder in Claude Code (the **Code** tab of Claude Desktop) or in Codex (the Codex app), start a new session for step 18, and write your "Done when" sentence at the top of `step-18-build-the-durable-worker/NOTES.md`.

```text
You are my co-founder for this step. Read AGENTS.md, step-18-build-the-durable-worker/README.md, venture/CLAUDE.md, venture/product/CLAUDE.md and my NOTES.md from the previous step. Tell me in a few lines what this step asks of me and of you, what you need from me first, and which commands you will need my permission to run. Don't change any files yet.
```

**2. Tests first.** From `spec.md`'s failure cases, write the failing tests with Claude's help, and commit them before any worker code.

```text
Read venture/product/spec.md and book lesson 33.6. Write failing tests in venture/product/test/ for every failure case in the spec, from recorded model answers so no key is needed, including: a crash right after post_entries never posts twice; two messages at once in one conversation are handled one after the other; a rejected approval changes nothing; an expired approval link is refused. Don't write any worker code. Show me every test failing.
```

**3. Build in steps.**

```text
Read book lesson 33.3 and the installed Pi Durable README. Build the worker in the steps the lesson shows, running the tests after each: the worker in a Durable Object named company:<companyId>:conversation:<conversationId>; the tools from spec.md, read-only ones first, each defined once in venture/product/src/tools/ (description, schema, annotation, role and code) so the MCP server can reuse them in step 21; post_entries saving its idempotency key with api.memo() before any outside call; the worker's record in Neon on the dev branch with forced row-level security. Use a fixed test company for now. Never change a test to make it pass; stop and tell me instead.
```

Then put the customer's records behind the governed door:

```text
Read the governed door (DSoR) in venture/product/CLAUDE.md and docs/architecture.md, and section 21 of the DSoR specification (the command pipeline). Create the door in src/dsor/: record the decision before answering, a refusal included; write an intent record before any side effect; report OUTCOME_UNKNOWN, never success or failure, when the outcome can't be known; keep money as exact decimals with a currency; name each door test after the DSoR requirement it checks. Each operation runs identity, authority (re-checked in the database), the rules, an approval when needed, the idempotency key and an evidence row, then calls the port, with its operations and types, a native-neon adapter (forced row-level security, as before) and an in-memory fake adapter. Write the contract tests in test/contract/ once and run them against both adapters. Change every tool so it calls the port only, never Neon directly, and choose the adapter per company from its settings. Every port call takes the tenant context from the verified token, never a company ID from tool input, and the cross-tenant tests run against both adapters. Show me the diff of one tool before and after.
```

**4. Build the approval.**

```text
Read book lesson 33.5. Build request_approval so the worker sends a signed, expiring link to the named reviewer and waits with no code running, then continues on approve, stops cleanly on reject, and records expiry. Show me the object's state while it waits, and run the approval tests.
```

**5. Break it, then price it.**

```text
Run all the hard tests. Then run fifty made-up jobs on the dev branch and write docs/cost-report.md: cost per job by kind of work, the total, and a comparison with venture/toolkit/cost-model/, with each difference explained. Update the cost model's guessed numbers to measured where we now know them.
```

**6. Review with the checklist yourself.** Go through the five mistakes in [33.8](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/when-claude-code-gets-it-wrong/) on your own code, by hand, and write what you found in `NOTES.md`.

**7. Talk it through with your co-founder.** Argue one design choice, then check you understand what was built. Claude Code or Codex is your co-founder: it asks, challenges and proposes, and you decide.

```text
I'll name the design choice in this worker I'm least sure of (for example how conversations map to Durable Objects, what needs an approval, or how long an approval link lives) and my reason. Argue for a different choice as well as you can, using our spec, tests and costs, and tell me what would make mine fail with a real customer. I decide whether to keep or change it. Then explain the worker as if to a non-technical co-founder: what happens, step by step, when a customer answers three days later, and when the server crashes right after a posting, and ask me two questions to check I understand it. Ask one question at a time, say plainly when you disagree, and don't change any files unless I ask you to. Record any decision we make in venture/docs/decision-log.md, with who decided.
```

**8. Improve, check and commit.** Paste the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step) and let Claude improve the work in rounds. Then, in GitHub Desktop, read the whole diff (no secrets, no personal details, no customer data), commit it as `step-18: <what you did>`, tag it `step-18-done` in **History**, and click **Push origin**.

## Testing targets

- The contract tests pass on both the native-neon and fake adapters, and no tool imports the database directly
- The cross-tenant suite passes against both adapters

- Every failure case in the spec has a passing test, including the crash after a side effect
- Fifty jobs priced and compared with step 13

## Practice questions

> 📝 **Practice in the PCSF-F style.** Eleven questions written like the exam's: most are short scenarios about another startup at a moment of decision, and some show an exhibit, ask for a calculation or ask for the right order. Each says how many answers to choose. Answer on your own, without AI, in under two minutes each, then check all eleven against the answers at the end. They were written for this academy, not taken from the exam, and they aren't graded. Record your score and the domains of your misses in `NOTES.md` ([step 52](../step-52-know-the-exam/) brings the scores together), and for every miss re-read the section the answer names. The [PCSF-F exam guide](../docs/pcsf-f-exam-guide.md) explains the domains.

**1.** A Pi Durable worker posts a payment to a supplier, then crashes before saving that it did. On restart it replays its turns. What prevents a second payment? *Choose one.*

- **A.** A check before the call that asks the bank whether this supplier was paid today
- **B.** A check of the bank balance after restart, to see whether money has left
- **C.** A flag saved after the payment call returns, which the replay checks first
- **D.** An idempotency key saved with `api.memo()` and sent with the outside call

**2.** A customer's approval for a worker's action may take five days. How should the worker wait? *Choose one.*

- **A.** Save a reminder in the case file and have a daily scheduled job check for the approval
- **B.** Keep a request open for the five days, checking every minute whether the approval has come
- **C.** Sleep in its durable object until a signed link brings the approval, costing nothing while it waits
- **D.** Save the job's state to KV and restart the job from it when the approval arrives

**3.** Two messages from the same customer arrive at the same moment in one conversation. What does one durable object per conversation guarantee? *Choose one.*

- **A.** The second is dropped, so the customer must send it again after a minute
- **B.** They are handled one at a time, so the conversation's state isn't corrupted
- **C.** They are sent to two different objects, so each gets its own copy of the state
- **D.** They are merged into one message, so the worker answers both at once

**4.** Which TWO hard tests prove a Pi Durable worker in a Durable Object is ready? *Choose two.*

- **A.** A crash right after a side effect, with no repeat on restart
- **B.** A run under heavy load, with a hundred conversations at once
- **C.** A run with a recorded model answer, checked against a saved transcript
- **D.** A rejection and a missed deadline, each handled as the spec says

**5.** An approval link for a worker's action is sent by email. Which property matters most? *Choose one.*

- **A.** It opens the worker's chat, so the reviewer sees the whole conversation first
- **B.** It is signed, proves who may approve, and expires after a set time
- **C.** It contains the action's full details, so no sign-in is needed
- **D.** It is unique to the action, so it can't be reused for a different one

**6.** A worker records an expense from a receipt photo kept in R2. Which path should the action take? *Choose one.*

- **A.** Through a tool that writes to the books table after checking the person's role itself
- **B.** Into the case file as a pending entry, which a nightly job copies into the books
- **C.** Through the governed door, which checks authority and keeps the evidence before writing
- **D.** Straight into the books table from the tool; recording an expense is a simple insert

**7.** A founder runs fifty jobs on the durable worker and compares the cost with the earlier cost model. The real cost per job is 60 percent higher. What should happen? *Choose one.*

- **A.** Find the line that differs, update the cost model with it, and revisit price or design
- **B.** Raise the price by 60 percent at once, so the margin is the same as planned
- **C.** Wait for 500 jobs before trusting the measured cost over the model built from prices
- **D.** Switch to a cheaper model: the model line is usually the largest cost

**8.** Exhibit: a worker's tool call log after a crash.

| Turn | Tool | Idempotency key | Result |
| --- | --- | --- | --- |
| 4 | send_invoice | inv-883-v1 | sent |
| 4 (replay) | send_invoice | inv-883-v1 | already sent, nothing done |

What does the log show? *Choose one.*

- **A.** The key should change on every replay, so that each call is treated as a new one
- **B.** The replay was a bug: a durable worker should skip tools it already called
- **C.** The invoice was sent twice; the tool ran two separate times with the same key
- **D.** The replay reused the saved key, so the outside system changed nothing

**9.** Why does each customer conversation get its own durable object? *Choose one.*

- **A.** So each conversation can be billed to the right customer at the end of the month
- **B.** So that the founder pays only for conversations that are active right now
- **C.** So no two conversations share state, and each survives a crash on its own
- **D.** So each conversation can use a different model chosen by the customer

**10.** Put these in order for a side effect in a Pi Durable worker: (1) make the outside call; (2) record the result; (3) save the idempotency key with `api.memo()`; (4) decide the action. *Choose one.*

- **A.** 4, 1, 3, 2
- **B.** 4, 3, 1, 2
- **C.** 3, 4, 1, 2
- **D.** 4, 1, 2, 3

**11.** A founder's worker and MCP connector each have their own copy of the `record_expense` tool, and a fix lands in only one of them. What does the academy's design use instead? *Choose one.*

- **A.** A nightly job that compares the two copies and alerts the founder when they differ
- **B.** A shared prompt telling both faces to follow the same rules when they record expenses
- **C.** One tool registry in the product's code, used by the worker and exposed over MCP
- **D.** A rule in `CLAUDE.md` that any change to one copy is made to the other the same day

### Answers

<details>
<summary>Open the answers only after you have answered all eleven</summary>

**1. D.** Saving the key before the call makes the repeat recognizable, so it changes nothing. (A) two real payments to one supplier in a day are possible, so "paid today" can't tell a repeat from a new one; the key can; (B) balances can't reliably show which payment happened; (C) the crash came before anything was saved, so the flag never exists; the key must be saved before the call. *Domain 4, Building Universal AI Applications (4.4 Durable Workers on Pi Durable and Durable Objects).* Re-read: [Key concepts](#key-concepts)

**2. C.** Hibernation waits for free, and the signed link proves who approved. (A) it can work, but it polls daily and adds a moving part; the object can sleep until the signed link wakes it, at no cost; (B) a request can't stay open that long, and polling costs money; (D) it rebuilds by hand what a durable object already gives, and KV can serve a stale copy for up to a minute. *Domain 4, Building Universal AI Applications (4.4 Durable Workers on Pi Durable and Durable Objects).* Re-read: [Key concepts](#key-concepts)

**3. B.** A durable object handles one request at a time, so state stays consistent. (A) messages aren't dropped; they wait their turn; (C) one conversation has one object; two copies would split the state; (D) they aren't merged; they are handled in order. *Domain 4, Building Universal AI Applications (4.4 Durable Workers on Pi Durable and Durable Objects).* Re-read: [Key concepts](#key-concepts)

**4. A, D.** It proves side effects are replay-safe. It proves the unhappy paths of approvals work. (B) load matters, but it doesn't prove replay safety or the unhappy approval paths; (C) recorded answers test the loop's logic, not crashes or rejections. *Domain 4, Building Universal AI Applications (4.4 Durable Workers on Pi Durable and Durable Objects).* Re-read: [Key concepts](#key-concepts)

**5. B.** A signed, expiring link ties the approval to the named reviewer. (A) context helps, but the link must prove who may approve, and expire; (C) details in a link leak and don't prove who approved; (D) binding it to one action is good, but without a signature and an expiry, anyone who finds it can approve. *Domain 5, Trust: Security, Compliance and Honest Evidence (5.1 Security Review and Threats).* Re-read: [Key concepts](#key-concepts)

**6. C.** The door is the only way to the customer's records, checking before acting. (A) a check inside each tool drifts, and the door also keeps the evidence before writing; (B) the case file tracks; the door acts, with its checks and evidence, when the write happens; (D) bypassing the door skips the checks and the evidence. *Domain 4, Building Universal AI Applications (4.6 The Three Governed Records).* Re-read: [Key concepts](#key-concepts)

**7. A.** Measurements replace guesses in the model; the gap shows what to fix. (B) the gap may be fixable in design; the price needs evidence too; (C) fifty real jobs beat a paper estimate; (D) the gap may not be in the model line at all; find which line differs first. *Domain 7, Unit Economics, Pricing and Growth (7.2 Unit Economics).* Re-read: [Key concepts](#key-concepts)

**8. D.** A saved key makes a repeated call harmless. (A) a new key would make the repeat look new and send again; (B) replays may call tools again; the saved key is what makes them safe; (C) the second run did nothing, as the result shows. *Domain 4, Building Universal AI Applications (4.4 Durable Workers on Pi Durable and Durable Objects).* Re-read: [Key concepts](#key-concepts)

**9. C.** One object per conversation keeps state separate and durable. (A) billing comes from usage records; separation and durability are the reasons; (B) cost is a side effect; separation and durability are the reasons; (D) model choice isn't what the object separates. *Domain 4, Building Universal AI Applications (4.4 Durable Workers on Pi Durable and Durable Objects).* Re-read: [Key concepts](#key-concepts)

**10. B.** Decide, save the key, call, record; the key must exist before the call. (A) saving the key after the call leaves a crash window with no key; (C) a key saved before deciding the action has nothing to identify; (D) the key comes last, so a crash after the call repeats it. *Domain 4, Building Universal AI Applications (4.4 Durable Workers on Pi Durable and Durable Objects).* Re-read: [Key concepts](#key-concepts)

**11. C.** Step 18 defines the tools once in a registry, and step 21 exposes the same layer over MCP, so one fix reaches both faces. (A) an alert finds drift only after it has happened; (B) a prompt doesn't make two code paths behave the same; (D) a rule people must remember still lets the copies drift. *Domain 4, Building Universal AI Applications (4.4 Durable Workers on Pi Durable and Durable Objects).* Re-read: [What you will build](#what-you-will-build)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the academy repo.

- [ ] Your fork is synced with the academy repo
- [ ] This step's work is committed in `venture/`, with your notes in `step-18-build-the-durable-worker/NOTES.md`
- [ ] No secrets, no real person's personal details and no customer data are committed
- [ ] The worker runs on Pi Durable with one Durable Object per conversation, named from the company and conversation
- [ ] Every side effect is replay-safe with a saved key, and a test proves a crash after posting never posts twice
- [ ] The approval waits through a signed, expiring link, with tests for approve, reject and expiry
- [ ] You checked the five mistakes of 33.8 yourself, not Claude, and `NOTES.md` records what you found
- [ ] `cost-report.md` prices fifty jobs and compares them with step 13
- [ ] Tools reach the customer's records only through the governed door (DSoR), which records evidence for every action, with native-neon and fake adapters passing one contract test suite
- [ ] The door records every decision before answering (refusals included) and an intent record before every side effect, the audit table can't be updated or deleted by the app, and its tests are named after the DSoR requirements they check
- [ ] An expense told in a message with a receipt is recorded through the door with the receipt as evidence, with tests for an unreadable receipt (it asks), a duplicate (it flags) and an amount over the threshold (it waits for approval)
- [ ] The worker uses only rules `ksor build` admitted, and each decision names the rule document and version it used
- [ ] `NOTES.md` starts with your "Done when" sentence, and records what you did, your Gilsdorf grades with their evidence, and what you would do differently
- [ ] **Practice questions:** your score out of ten and the domains of any misses are in `NOTES.md`, from answering the ten questions on your own before opening the answers
- [ ] **Decision log:** this step's main decision is in `venture/docs/decision-log.md`, with the options you weighed and who decided it; the step's main decision is yours, made before your AI argued the other side
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-18-done` and pushed

## References

- [Chapter 33](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/overview/)
- [Lab 33](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/lab/)
- [Pi harness on Cloudflare](https://developers.cloudflare.com/agents/harnesses/pi/)

---

← [Step 17: Architecture, Scope and CLAUDE.md](../step-17-architecture-scope-and-claude-md/) · [Roadmap](../README.md#roadmap) · [Step 19: Workers Delegate, Workflows Execute](../step-19-workers-delegate-workflows-execute/) →
