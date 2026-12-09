# Step 44: Releases and Typed Tools

A lesson that passed the gate still isn't trusted by every job. In this step you build the second half of the self-improvement platform: candidate states and immutable releases with a manifest; a canary that tries a new release on about one assignment in ten, and a rollback; one repeated activity turned into a typed tool that calls no model at all, proposed by dreaming, built by Claude Code or Codex and approved by you; a learning budget with stop rules; and the verified autonomy rate and cost per assignment, before and after.

> 🚀 **For your venture:** dreaming notices that Ledger Desk asks a model to read the same bank's statement format a thousand times a month. You turn it into a plain parser, a typed tool that costs nothing per call. The canary shows closes are as accurate and cheaper. If anything goes wrong, one command rolls back.

**Time:** about 10 hours.

## Learn first

- [36.5 Evolution: from candidate to release](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/from-candidate-to-release/), [36.6 From reasoning to code](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/from-reasoning-to-code/), [36.7 Learning on a budget, and who learns from whom](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/learning-on-a-budget/), [36.8 Measuring improvement](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/measuring-improvement/) and [36.9 When Claude Code gets it wrong, and the limits](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/when-claude-code-gets-it-wrong/).
- [37.5 Is learning worth it?](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/is-learning-worth-it/). Whether the learning pays for itself.
- [29.5 Release planning](https://agentfactory.panaversity.org/building-ai-workers/model-selection-and-cost/release-planning/).

## Why this step matters

Releases make learning safe: every change to what the worker reads is a numbered version, tried on a few jobs first, and undone in one step. Typed tools make learning profitable: every repeated piece of reasoning turned into code is a model call you never pay for again, and can't get wrong in a new way. And a learning budget keeps the second loop from costing more than it saves.

## Why this technology for a startup: releases, canaries and typed tools

- **What it is.** A release is an immutable, numbered set of what the worker reads (instructions, memory, tools), with a manifest. A canary runs a new release on a small share of assignments and compares. A typed tool is a plain function with a typed input and output that replaces a repeated model activity.
- **Why a founder uses it.** You can change the product every week without betting every customer's work on each change, and your cost per job falls as the worker learns.
- **What it solves.** Learning that breaks things silently; reasoning paid for again and again.
- **Alternatives.** Changing memory in place (one bad lesson reaches every job at once), or never turning reasoning into code (you pay the model forever).

## What you will learn

- Move candidates through states into immutable releases with a manifest
- Run a canary on about one assignment in ten, compare, and roll back
- Turn a repeated activity into a typed tool that calls no model
- Set a learning budget with stop rules
- Measure the verified autonomy rate and cost per assignment, before and after

## What you will build

In `venture/product/`:

- Candidate states (proposed, gated, approved, released, retired) and immutable releases, each with a manifest of what it contains and why, per company and for the shared layer.
- A canary: a new release runs on about one assignment in ten for its company, with the results compared against the current release; an automatic rollback when the canary does worse on your measures; a manual rollback in one command.
- One typed tool: an activity dreaming found repeated, specified by you, built by Claude Code or Codex with tests, approved by you, that calls no model; the worker uses it instead of reasoning.
- A learning budget per company (model spend on dreaming and gating per month) with stop rules (stop dreaming when the budget is spent, or when three dreams in a row produce nothing that passes).
- `docs/learning-report.md`: the verified autonomy rate and cost per assignment before and after the release and the typed tool, and whether learning paid for itself, as in 37.5.

## Key concepts

- **Release**: An immutable, numbered set of what the worker reads, with a manifest.
- **Canary**: Trying a release on a small share of work first.
- **Rollback**: Returning to the previous release in one step.
- **Typed tool**: Code, with typed input and output, that replaces a repeated model activity.
- **Learning budget**: The most you will spend on learning per period, with rules for stopping.

## Outline

1. From candidate to release
2. The manifest
3. The canary and the rollback
4. From reasoning to code
5. Learning on a budget
6. Did it get better, and cheaper?

## Prerequisites

- [Step 43](../step-43-the-worker-that-learns/)

## Build it with Claude Code or Codex

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** You approve every release and every typed tool; Claude proposes.

> 🦄 **One human and AI: the three roles Claude Code or Codex plays in this step.** As your **co-founder**, it asks which reasoning step should become code. As your **developer**, it builds the releases, the canary and the typed tools. As your **domain expert**, it says which decisions in the field are fixed rules and which need judgment. Its domain knowledge is a draft, not evidence: a qualified professional checks anything a customer relies on.

**1. Start a new session for this step.** Open your local `learn-ai-native-startup` folder in Claude Code (the **Code** tab of Claude Desktop) or in Codex (the Codex app), start a new session for step 44, and write your "Done when" sentence at the top of `step-44-releases-and-typed-tools/NOTES.md`.

```text
You are my co-founder for this step. Read AGENTS.md, step-44-releases-and-typed-tools/README.md, venture/CLAUDE.md, venture/product/CLAUDE.md and my NOTES.md from the previous step. Tell me in a few lines what this step asks of me and of you, what you need from me first, and which commands you will need my permission to run. Don't change any files yet.
```

**2. Tests first.**

```text
Read book lessons 36.5 to 36.9. Write failing tests: a release is immutable once created; a canary sends about one assignment in ten for its company to the new release and never to another company's; a canary that does worse than the current release on my measures rolls back automatically; a manual rollback restores the previous release in one command; a release that fails my step 31 canary suite is never promoted; dreaming stops when the company's learning budget is spent. Show me them failing.
```

**3. Releases and the canary.**

```text
Build candidate states, immutable releases with a manifest (what is in it, from which candidates, gated how, approved by whom), the canary on a share of assignments per company that I choose (about one in ten is a sensible start; record my choice in venture/docs/decision-log.md), comparison against the current release, and automatic and manual rollback. Run the tests after each part. Then release one approved lesson from step 43 to a made-up company and show me the canary's comparison.
```

**4. From reasoning to code.**

```text
From my experience records, list the activities the worker repeats most that a plain function could do, with how often each happens and what it costs. I'll pick one and write its spec in venture/product/docs/typed-tools/. Then write the tests from my spec, show them failing, and build the typed tool so it calls no model. Make the worker use it, and run the golden set before and after.
```

**5. The budget and the report.**

```text
Add a learning budget per company with stop rules from book lesson 36.7. Then write docs/learning-report.md: verified autonomy rate and cost per assignment before and after the release and the typed tool, and whether learning paid for itself as book lesson 37.5 works it out. Use measured numbers only, and say how many assignments they rest on.
```

**6. Talk it through with your co-founder.** Defend your release rules, then plan for a bad release. Claude Code or Codex is your co-founder: it asks, challenges and proposes, and you decide.

```text
Argue against my canary share and my rollback rule as well as you can: what a smaller or larger canary would catch or cost us, and what my rule would miss. I decide whether to keep or change them. Then walk me through what happens if tomorrow's release makes the worker worse for one company only. Ask me when we would notice, who would notice first and how fast we could roll back, and point out every step that depends on me being awake. Ask one question at a time, say plainly when you disagree, and don't change any files unless I ask you to. Record any decision we make in venture/docs/decision-log.md, with who decided.
```

**7. Improve, check and commit.** Paste the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step) and let Claude improve the work in rounds. Then, in GitHub Desktop, read the whole diff (no secrets, no personal details, no customer data), commit it as `step-44: <what you did>`, tag it `step-44-done` in **History**, and click **Push origin**.

## Testing targets

- The release, canary, rollback and budget tests pass
- The typed tool passes its Vitest tests and the Promptfoo golden set, with no model call

## Practice questions

> 📝 **Practice in the PCSF-F style.** Ten questions written like the exam's: most are short scenarios about another startup at a moment of decision, and some show an exhibit, ask for a calculation or ask for the right order. Each says how many answers to choose. Answer on your own, without AI, in under two minutes each, then check all ten against the answers at the end. They were written for this academy, not taken from the exam, and they aren't graded. Record your score and the domains of your misses in `NOTES.md` ([step 52](../step-52-know-the-exam/) brings the scores together), and for every miss re-read the section the answer names. The [PCSF-F exam guide](../docs/pcsf-f-exam-guide.md) explains the domains.

**1.** A lesson passed the evaluation gate. Why isn't it trusted for every job yet? *Choose one.*

- **A.** It must be approved by every customer before any of their own jobs can use it
- **B.** It must pass the gate a second time on a fresh set of cases
- **C.** It must be rewritten by the founder in their own words before use
- **D.** It must first run as a canary on a small share of work, with rollback ready

**2.** What is a release in the self-improvement platform? *Choose one.*

- **A.** Any change to memory, applied to every job as soon as it is made
- **B.** A new version of the worker's model, chosen by the founder
- **C.** An immutable, numbered set of what the worker reads, with a manifest
- **D.** The worker's code deployed together with the newest model

**3.** A canary release's verified autonomy rate drops on the share of work it runs. What should happen? *Choose one.*

- **A.** Roll back to the previous release in one step, and record why
- **B.** Fix the release in place: it is quicker than rolling back
- **C.** Expand the canary to all work to get more data
- **D.** Keep it; autonomy often dips before it rises

**4.** A worker repeatedly calls a model through AI Gateway to compute the same date arithmetic. What should the founder consider? *Choose one.*

- **A.** A bigger model through AI Gateway, which will get the dates right more often
- **B.** A typed tool: code with typed input and output that calls no model
- **C.** A cache of earlier answers, so repeated dates aren't recomputed
- **D.** A longer prompt explaining date arithmetic in detail

**5.** Which TWO belong in a learning budget? *Choose two.*

- **A.** A rule that learning keeps running whatever it ends up costing
- **B.** The most the founder will spend on learning in each period
- **C.** A rule that every lesson is released to all jobs at once
- **D.** Stop rules, such as a pause when lessons stop improving results

**6.** A typed tool was proposed by dreaming and built by the coding agent. Who approves it? *Choose one.*

- **A.** The founder, as owner of the platform
- **B.** The coding agent: it built the tool
- **C.** The customer whose jobs it will run on
- **D.** The evaluation gate; it tested the tool's output

**7.** Exhibit: before and after a quarter of learning.

| Measure | Before | After |
| --- | --- | --- |
| Verified autonomy rate | 61% | 74% |
| Cost per assignment | $0.42 | $0.31 |
| Learning spend | — | $900 |

What does the founder report? *Choose one.*

- **A.** Nothing yet: one quarter is too short to report on
- **B.** Autonomy improved, so the $900 learning cost no longer matters very much
- **C.** Autonomy and cost per assignment improved, at a learning cost of $900
- **D.** Learning cost $900 in the quarter, so the program failed

**8.** Why does a canary use about one assignment in ten? *Choose one.*

- **A.** It limits harm if the release is worse, while giving enough work to measure
- **B.** It matches the share of customers who opt in to new releases
- **C.** It keeps the canary's model costs below the learning budget
- **D.** It is the share at which the gate's error estimates become exact for every release

**9.** A founder chooses a canary share of 50 percent to learn faster. What does the academy ask? *Choose one.*

- **A.** That the share is cut to exactly ten percent, the academy's rule
- **B.** That the founder gets each customer's agreement to the larger share
- **C.** That the founder records why, as their call, with what would change it
- **D.** That the coding agent sets the share instead, from the release's error rate

**10.** Put these in order: (1) canary on a share of assignments; (2) freeze an immutable release; (3) full rollout, or rollback; (4) pass the evaluation gate. *Choose one.*

- **A.** 1, 4, 2, 3
- **B.** 2, 4, 1, 3
- **C.** 4, 1, 2, 3
- **D.** 4, 2, 1, 3

### Answers

<details>
<summary>Open the answers only after you have answered all ten</summary>

**1. D.** The gate is necessary, not sufficient. (A) release safety comes from a canary, not customer votes; (B) a second gate still doesn't test real work with rollback ready; a canary does; (C) rewriting would change what was evaluated. *Domain 4, Building Universal AI Applications (4.13 Improving the Worker Safely).* Re-read: [Key concepts](#key-concepts)

**2. C.** Immutable releases make rollbacks exact. (A) releases are fixed sets, not live edits; (B) the release is what the worker reads, not the model; (D) the release is what the worker reads, not code and model. *Domain 4, Building Universal AI Applications (4.13 Improving the Worker Safely).* Re-read: [Key concepts](#key-concepts)

**3. A.** Rollbacks are the point of a canary. (B) releases are immutable; (C) it spreads the harm; (D) hope isn't a measure. *Domain 4, Building Universal AI Applications (4.13 Improving the Worker Safely).* Re-read: [Key concepts](#key-concepts)

**4. B.** Repeated reasoning becomes cheaper, exact code. (A) code is exact and cheaper; (C) a cache helps only for exact repeats; code computes every date exactly; (D) prompts don't make it exact. *Domain 4, Building Universal AI Applications (4.13 Improving the Worker Safely).* Re-read: [Key concepts](#key-concepts)

**5. B, D.** Learning costs money; the budget caps it. Stop rules end learning that isn't paying. (A) a budget needs a limit; (C) release follows canaries, not the budget. *Domain 4, Building Universal AI Applications (4.13 Improving the Worker Safely).* Re-read: [Key concepts](#key-concepts)

**6. A.** A person approves code that changes the product. (B) building isn't approving; (C) the founder owns the platform's tools; (D) a gate tests; a person approves code that changes the product. *Domain 4, Building Universal AI Applications (4.13 Improving the Worker Safely).* Re-read: [Key concepts](#key-concepts)

**7. C.** The report shows the gain and what it cost. (A) a quarter's numbers are reportable; (B) cost is reported alongside autonomy; (D) cost per assignment fell, so it paid off. *Domain 4, Building Universal AI Applications (4.13 Improving the Worker Safely).* Re-read: [Key concepts](#key-concepts)

**8. A.** Small enough to limit harm, large enough to learn. (B) canaries don't wait for opt-ins; the share limits harm while giving enough to measure; (C) cost is a side effect; the reason is limited harm and enough work to measure; (D) no share makes estimates exact; it balances harm against measurement. *Domain 4, Building Universal AI Applications (4.13 Improving the Worker Safely).* Re-read: [Key concepts](#key-concepts)

**9. C.** The share is the founder's call, logged. (A) the share is a design call, not a fixed rule; (B) customer agreement isn't what the academy asks; the founder logs the call and why; (D) the founder makes the call. *Domain 4, Building Universal AI Applications (4.13 Improving the Worker Safely).* Re-read: [Key concepts](#key-concepts)

**10. D.** Gate, release, canary, then roll out or back. (A) the canary comes after the gate; (B) a release frozen before the gate may hold a failing lesson; (C) a canary of something not yet a release can't be rolled back to cleanly. *Domain 4, Building Universal AI Applications (4.13 Improving the Worker Safely).* Re-read: [Key concepts](#key-concepts)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the academy repo.

- [ ] Your fork is synced with the academy repo
- [ ] This step's work is committed in `venture/`, with your notes in `step-44-releases-and-typed-tools/NOTES.md`
- [ ] No secrets, no real person's personal details and no customer data are committed
- [ ] Immutable releases with manifests, a canary on about one assignment in ten, and rollback, with tests, and no release promoted that fails the step 31 canary suite
- [ ] One repeated activity turned into a typed tool that calls no model, specified and approved by you
- [ ] A learning budget with stop rules
- [ ] `learning-report.md` gives the verified autonomy rate and cost per assignment before and after, from measured numbers
- [ ] Tenant isolation: a company's release and canary only ever run on that company's assignments, with a test
- [ ] `NOTES.md` starts with your "Done when" sentence, and records what you did, your Gilsdorf grades with their evidence, and what you would do differently
- [ ] **Practice questions:** your score out of ten and the domains of any misses are in `NOTES.md`, from answering the ten questions on your own before opening the answers
- [ ] **Decision log:** this step's main decision is in `venture/docs/decision-log.md`, with the options you weighed and who decided it; the step's main decision is yours, made before your AI argued the other side
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-44-done` and pushed

## References

- [36.5 Evolution: from candidate to release](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/from-candidate-to-release/)
- [36.6 From reasoning to code](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-self-improvement-platform/from-reasoning-to-code/)
- [37.5 Is learning worth it?](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/is-learning-worth-it/)

---

← [Step 43: The Worker That Learns](../step-43-the-worker-that-learns/) · [Roadmap](../README.md#roadmap) · [Step 45: Your Moat](../step-45-your-moat/) →
