# Step 43: The Worker That Learns

The Scale stage begins with a worker that gets better every month without you rewriting it. In this step you build the first half of Part IV's self-improvement platform: an experience record for every finished assignment; memory in Neon with pgvector, with provenance and permission checks, kept on your platform and outside any model provider, so it survives a change of model; dreaming as a Workflow on the cheapest model that qualifies, which reads past evidence and writes only candidate lessons; and an evaluation gate on held-out cases, code checks first, then a judge that is not the lesson's author.

> 🚀 **For your venture:** after six months, Ledger Desk has seen hundreds of closes. Dreaming notices that one supplier's invoices always arrive split in two, and that owners in one segment always answer "personal" for fuel. Each becomes a candidate lesson, tested on held-out closes before any customer's worker uses it, and a lesson from one shop never reaches another.

**Time:** about 12 hours.

## Learn first

- [Chapter 36. The Self-Improvement Platform](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/overview/), sections [36.1 Recall, and what changes on the open stack](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/recall-and-what-changes/), [36.2 Memory that survives a change of model](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/memory-that-survives-a-change-of-model/), [36.3 Dreaming as a Workflow](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/dreaming-as-a-workflow/) and [36.4 Evaluation the author cannot game](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/evaluation-the-author-cannot-game/).
- [Lab 36: A worker that learns, on any model](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/lab/).
- [Chapter 31. Self-improving AI Workers](https://agentfactory.panaversity.org/building-ai-workers/self-improving-ai-workers/overview/). The two loops, memory and dreaming, from zero.
- [19.13 Search by meaning](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/retrieval-from-zero/) and [24.5 Calibrating the judge](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/calibrating-the-judge/).

**Official docs:**

- [Neon: pgvector](https://neon.com/docs/extensions/pgvector). Vectors in Postgres, under the same row-level security; memory reuses the passages, embeddings and question-set pattern from step 32.
- [Cloudflare Workflows](https://developers.cloudflare.com/workflows/). Dreaming runs as one.

## Why this step matters

A worker that learns from its own work is how an AI-native company's margin and quality improve together: fewer corrections, less review, lower cost per job. It is also how a worker teaches itself something false, or carries one customer's secret into another's work. The gate between "the worker noticed something" and "every job now relies on it" is the whole point of this step.

## Why this technology for a startup: memory on your platform, and a gate

- **What it is.** An experience record of every assignment (what it did, what a person changed). Memory: approved lessons in Neon, searchable by meaning with pgvector, each with where it came from and who may see it. Dreaming: a scheduled Workflow that reads experience and proposes candidate lessons. An evaluation gate that tests each candidate on cases it never saw.
- **Why a founder uses it.** Your memory is a company asset: it stays yours when you change model or provider, and it improves the product every month.
- **What it solves.** A worker that repeats the same mistakes; lessons locked inside one provider's product; learning nobody checked.
- **Alternatives.** A provider's hosted memory (simple, tied to that provider), or no learning (your product is as good on day 300 as on day 30).

## What you will learn

- Record every finished assignment as experience
- Keep memory in Neon with pgvector, with provenance and permissions, outside any model provider
- Run dreaming as a Workflow on the cheapest qualifying model, writing only candidates
- Gate candidates on held-out cases, with code checks first and a judge that isn't the author
- Keep every lesson inside the company it came from, unless it is approved as shared

## What you will build

In `venture/product/`:

- An `experience` table: per finished assignment, the inputs, the worker's output, what a person accepted or corrected, cost and correlation ID, under row-level security.
- A `memory` table with pgvector: each lesson with its text, embedding, scope (one company, or shared across companies only after explicit approval), provenance (the experience it came from), version and status; search that filters by company before similarity, always.
- A `Dream` Workflow, scheduled weekly per company, on the cheapest model that passes a qualifying eval, that reads that company's recent experience and writes candidate lessons, each with its evidence, to a candidates table. It never writes memory.
- A way of working that recurs across case files (step 19) may be proposed as a **draft** document in your KSoR (`venture/ksor/`), with the matters it came from as evidence. Only the expert's approval admits it; the worker never approves its own procedure.
- An evaluation gate in Promptfoo: each candidate run on held-out cases from that company's golden set, code checks first, then a model-graded check by a judge model different from the one that proposed it, with a pass bar written in advance.
- Tests, including that a lesson from company A never reaches company B's memory or search results.

## Key concepts

- **Experience record**: What happened in one assignment, including what a person corrected.
- **Memory**: Approved lessons the worker reads, kept on your platform.
- **Provenance**: Where a lesson came from, so it can be checked and removed.
- **Dreaming**: A second loop that reads many past assignments and proposes lessons.
- **Candidate**: A proposed lesson, not yet trusted.
- **Evaluation gate**: The test a candidate must pass on cases it never saw.

## Outline

1. Experience from every assignment
2. Memory that outlives the model
3. Search that respects the walls
4. Dreaming as a Workflow
5. Only candidates
6. A gate the author can't game

## Prerequisites

- [Step 42](../step-42-the-founder-operating-system/), with a decision to go on to Scale

## Build it with Claude Code or Codex

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** Write the gate's pass bar before the first dream, and don't change it after seeing a candidate.

> 🦄 **One human and AI: the three roles Claude Code or Codex plays in this step.** As your **co-founder**, it asks what the worker should never learn on its own. As your **developer**, it builds experience, memory and the gate, tests first. As your **domain expert**, it decides which lessons are safe to learn, for your expert to approve. Its domain knowledge is a draft, not evidence: a qualified professional checks anything a customer relies on.

**1. Start a new session for this step.** Open your local `learn-ai-native-startup` folder in Claude Code (the **Code** tab of Claude Desktop) or in Codex (the Codex app), start a new session for step 43, and write your "Done when" sentence at the top of `step-43-the-worker-that-learns/NOTES.md`.

```text
You are my co-founder for this step. Read AGENTS.md, step-43-the-worker-that-learns/README.md, venture/CLAUDE.md, venture/product/CLAUDE.md and my NOTES.md from the previous step. Tell me in a few lines what this step asks of me and of you, what you need from me first, and which commands you will need my permission to run. Don't change any files yet.
```

**2. Write the rules first.** In `venture/product/docs/learning-rules.md`, write yourself: what counts as evidence for a lesson, the minimum number of independent assignments, which sources may never become a lesson alone (customer documents, supplier text), the scopes a lesson can have, and the gate's pass bar. Date it and commit it before step 4.

**3. Tests first.**

```text
Read Chapter 36, sections 36.1 to 36.4, Lab 36 and my learning-rules.md. Write failing tests: every finished assignment writes one experience row; a memory search for company A never returns company B's lesson, even with an identical query; a dream writes only to candidates and leaves memory byte-for-byte unchanged; a candidate from customer document text alone is rejected; the gate uses held-out cases only and a judge model different from the proposer. Show me them failing.
```

**4. Build experience, memory and dreaming.**

```text
Build, running the tests after each: the experience table written by the worker and Workflows, its text passed through my step 31 privacy module with the action personal-data-flows.md gives memory (add a row for experience and memory if it isn't there yet, and add both to the canary suite); the memory table with pgvector in Neon under forced row-level security, with scope, provenance, version and status, and search that filters by company before similarity; and a Dream Workflow scheduled weekly per company that reads that company's recent experience and writes candidates with evidence. Run a small qualifying eval of the dream's candidate models and show me the results; I choose, and you record my choice and why in venture/docs/decision-log.md. Read the installed docs before using any API.
```

**5. Build the gate and run it.**

```text
Build the evaluation gate from book lesson 36.4 and my learning-rules.md as a Promptfoo run the Workflow starts: each candidate run on held-out cases from that company's golden set, code checks first, then a judge different from the proposer, against the pass bar. Run a dream and the gate on two made-up companies with a month of made-up experience, and show me each candidate, its evidence and its gate result.
```

**6. Talk it through with your co-founder.** Judge what the worker learned. Claude Code or Codex is your co-founder: it asks, challenges and proposes, and you decide.

```text
Show me three lessons the worker proposed this week, and for each ask whether I would accept it, and why. Then tell me which one could carry one company's knowledge to another or quietly make the worker worse, and how our gate would catch it. Ask one question at a time, say plainly when you disagree, and don't change any files unless I ask you to. Record any decision we make in venture/docs/decision-log.md.
```

**7. Improve, check and commit.** Paste the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step) and let Claude improve the work in rounds. Then, in GitHub Desktop, read the whole diff (no secrets, no personal details, no customer data), commit it as `step-43: <what you did>`, tag it `step-43-done` in **History**, and click **Push origin**.

## Testing targets

- The learning tests pass, including memory unchanged after a dream
- One dream and gate run per made-up company, with results in `NOTES.md`

## Practice questions

> 📝 **Practice in the PCSF-F style.** Ten questions written like the exam's: most are short scenarios about another startup at a moment of decision, and some show an exhibit, ask for a calculation or ask for the right order. Each says how many answers to choose. Answer on your own, without AI, in under two minutes each, then check all ten against the answers at the end. They were written for this academy, not taken from the exam, and they aren't graded. Record your score and the domains of your misses in `NOTES.md` ([step 52](../step-52-know-the-exam/) brings the scores together), and for every miss re-read the section the answer names. The [PCSF-F exam guide](../docs/pcsf-f-exam-guide.md) explains the domains.

**1.** A worker keeps an experience record of each finished assignment. What should the record include that makes learning possible? *Choose one.*

- **A.** What happened, including what a person corrected and why
- **B.** The model's internal reasoning only, without the person's changes
- **C.** A score out of ten from the worker for how well it thinks it did
- **D.** Only the final output the customer accepted, without the corrections

**2.** A startup's workers run on Pi Durable, with records in Neon. Where should the worker's memory of approved lessons be kept? *Choose one.*

- **A.** In each worker's Durable Object, kept for the life of that conversation
- **B.** On the startup's own platform, with provenance, so it outlives a model change
- **C.** Inside the model provider's own memory feature, which saves it automatically
- **D.** In the worker's prompt, rewritten by the founder each month

**3.** What may dreaming write? *Choose one.*

- **A.** Approved lessons directly into memory, so the worker improves overnight
- **B.** Updates to the worker's prompt, applied when the next job starts
- **C.** Candidate lessons only, never trusted memory or approved knowledge
- **D.** New approved rules in the knowledge record, when it is sure of them

**4.** Which TWO make the evaluation gate trustworthy? *Choose two.*

- **A.** The gate is skipped when a lesson seems obviously right
- **B.** It tests candidates on held-out cases they never saw
- **C.** The gate uses the cases the lesson was learned from
- **D.** The judge is not the lesson's author

**5.** A lesson learned from Company A's corrections would help Company B too. Both companies' experience records sit in the same Neon tables. What is the rule? *Choose one.*

- **A.** Lessons stay inside the company they came from; nothing crosses tenants
- **B.** Share it; better work for every customer is the point of learning
- **C.** Share it if the lesson text doesn't name Company A
- **D.** Share it with Company B's consent: B is the one who benefits

**6.** Which model should run dreaming? *Choose one.*

- **A.** The model with the highest score on a public reasoning benchmark
- **B.** The most expensive model available, so lessons are as good as possible
- **C.** The cheapest model that qualifies on the founder's measures
- **D.** The same model as the worker, so it understands the worker's mistakes

**7.** Exhibit: candidate lessons after a dreaming run.

| Candidate | Source | Gate result |
| --- | --- | --- |
| L-12 | 40 corrections, Company A | Passed |
| L-13 | 2 corrections, Company A | Failed |
| L-14 | Corrections from A and B combined | Passed |

What should the founder do? *Choose one.*

- **A.** Release L-14 first; it learned from the most job records of the three
- **B.** Release all three: two passed and L-13 can be retried later
- **C.** Drop all three; one failure shows that dreaming isn't working
- **D.** Keep L-12 as a candidate, drop L-13, reject L-14 for mixing companies

**8.** A new procedure the worker keeps using looks like it should become an approved rule. What path should it take? *Choose one.*

- **A.** Kept in memory forever: memory is where the worker's knowledge lives
- **B.** Added to the worker's prompt as a standing instruction, to save memory
- **C.** Proposed to the knowledge record as a draft, for the expert to approve
- **D.** Written into the knowledge record as approved; the worker proved it works

**9.** What is provenance for a lesson? *Choose one.*

- **A.** Where the lesson came from, so it can be checked and removed
- **B.** How often the lesson has improved results since release
- **C.** How many times the lesson has been used
- **D.** How confident the model is that the lesson is right, as a score

**10.** Put these in order: (1) dreaming proposes candidates; (2) experience records are written; (3) the evaluation gate tests candidates on held-out cases; (4) a passing candidate goes on to release. *Choose one.*

- **A.** 2, 3, 1, 4
- **B.** 2, 1, 3, 4
- **C.** 2, 1, 4, 3
- **D.** 1, 2, 3, 4

### Answers

<details>
<summary>Open the answers only after you have answered all ten</summary>

**1. A.** Corrections are the raw material for lessons. (B) the corrections show what was right; (C) self-scores aren't evidence of what went wrong; (D) it hides exactly what the worker got wrong. *Domain 4, Building Universal AI Applications (4.13 Improving the Worker Safely).* Re-read: [Key concepts](#key-concepts)

**2. B.** Memory the founder owns isn't lost when the model changes. (A) lessons must outlive one conversation, with provenance, on the founder's platform; (C) it ties lessons to one provider and leaves the founder's control; (D) it doesn't scale and loses provenance. *Domain 4, Building Universal AI Applications (4.13 Improving the Worker Safely).* Re-read: [Key concepts](#key-concepts)

**3. C.** Dreaming proposes; gates and people decide. (A) that skips the evaluation gate; (B) that skips the evaluation gate; dreaming proposes candidates only; (D) only the expert approves KSoR rules. *Domain 4, Building Universal AI Applications (4.13 Improving the Worker Safely).* Re-read: [Key concepts](#key-concepts)

**4. B, D.** Unseen cases keep the gate honest. An author grading its own lesson is biased. (A) obvious lessons can still be wrong; (C) it would only confirm what the lesson already fits. *Domain 4, Building Universal AI Applications (4.13 Improving the Worker Safely).* Re-read: [Key concepts](#key-concepts)

**5. A.** A lesson leaking across tenants is a leak. (B) customer data and lessons never cross; (C) it is still built from A's data; (D) B's consent doesn't cover A's data; nothing built from one company's data crosses tenants. *Domain 4, Building Universal AI Applications (4.7 Multi-Tenant Data on Neon and Better Auth).* Re-read: [Key concepts](#key-concepts)

**6. C.** Dreaming runs often, so cost matters once quality is shown. (A) a public benchmark isn't the founder's measure; the cheapest model that qualifies is the rule; (B) quality must be shown, but the cheapest that qualifies is the rule; (D) nothing requires the same model. *Domain 4, Building Universal AI Applications (4.13 Improving the Worker Safely).* Re-read: [Key concepts](#key-concepts)

**7. D.** Lessons stay inside one company, whatever their score. (A) it mixed two companies' data, which is a leak; (B) a failed lesson and a leaking lesson can't be released; (C) L-12 passed and can go on as a candidate. *Domain 4, Building Universal AI Applications (4.13 Improving the Worker Safely).* Re-read: [Key concepts](#key-concepts)

**8. C.** Observed procedures reach the KSoR only as drafts. (A) approved rules belong in the KSoR; (B) approved rules belong in the knowledge record, through the expert, not in the prompt; (D) only the expert approves. *Domain 4, Building Universal AI Applications (4.13 Improving the Worker Safely).* Re-read: [Key concepts](#key-concepts)

**9. A.** Provenance makes lessons traceable. (B) that is impact, not origin; (C) usage isn't origin; (D) confidence isn't origin. *Domain 4, Building Universal AI Applications (4.13 Improving the Worker Safely).* Re-read: [Key concepts](#key-concepts)

**10. B.** Record, dream, gate, then release. (A) there is nothing to gate before dreaming; (C) releasing before the gate skips it; (D) dreaming needs experience to read. *Domain 4, Building Universal AI Applications (4.13 Improving the Worker Safely).* Re-read: [Key concepts](#key-concepts)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the academy repo.

- [ ] Your fork is synced with the academy repo
- [ ] This step's work is committed in `venture/`, with your notes in `step-43-the-worker-that-learns/NOTES.md`
- [ ] No secrets, no real person's personal details and no customer data are committed
- [ ] Experience is recorded for every finished assignment, through your step 31 privacy module, with experience and memory in the canary suite
- [ ] Memory lives in Neon with pgvector, with provenance and scope, outside any model provider
- [ ] Dreaming runs as a Workflow and writes only candidates; a test proves memory is unchanged by a dream
- [ ] `learning-rules.md` was committed before the first dream; the gate uses held-out cases, code checks first and a judge that isn't the author
- [ ] Tenant isolation: a lesson learned from one customer never reaches another's memory or search results, with a test
- [ ] `NOTES.md` starts with your "Done when" sentence, and records what you did, your Gilsdorf grades with their evidence, and what you would do differently
- [ ] **Practice questions:** your score out of ten and the domains of any misses are in `NOTES.md`, from answering the ten questions on your own before opening the answers
- [ ] **Decision log:** this step's main decision is in `venture/docs/decision-log.md`, with the options you weighed and who decided it; the step's main decision is yours, made before your AI argued the other side
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-43-done` and pushed

## References

- [Chapter 36](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/overview/)
- [Lab 36](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/lab/)
- [Neon: pgvector](https://neon.com/docs/extensions/pgvector)

---

← [Step 42: The Founder Operating System](../step-42-the-founder-operating-system/) · [Roadmap](../README.md#roadmap) · [Step 44: Releases and Typed Tools](../step-44-releases-and-typed-tools/) →
