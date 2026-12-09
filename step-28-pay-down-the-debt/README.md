# Step 28: Pay Down the Debt

The Launch stage begins by paying for the speed of the MVP. Code written fast, by many AI sessions, under pilot pressure, has brittle parts, expensive shortcuts and thin tests. In this step Claude Code or Codex audits your whole product, Claude triages what it finds into fix now, fix in parallel and acceptable debt, and you sequence the fixes across sprints. You do the first sprint, with tests added, and write the decisions that lived only in your head into `CLAUDE.md`.

> 🚀 **For your venture:** the close Workflow that worked for two shops may have a query that scans every transaction, a retry that hides an error, and no test for a shop with two bank accounts. At fifty shops, each of those becomes an incident.

**Time:** about 10 hours.

## Learn first

- [*The Founder's Playbook*](https://claude.com/resources/guides/the-founders-playbook-building-an-ai-native-startup), the Launch stage: why technical debt comes due as soon as you grow.
- [33.8](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/when-claude-code-gets-it-wrong/), [34.8 Mistakes, limits and how today's tools realize it](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/limits-and-todays-tools/) and [35.8](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/when-claude-code-gets-it-wrong/). The mistakes Claude Code makes on this stack, to audit for.
- [15.7 Checks that block](https://agentfactory.panaversity.org/building-ai-workers/code-review/checks-that-block/) and [24.3 Regression tests in CI](https://agentfactory.panaversity.org/building-ai-workers/evaluating-ai-workers/checks-and-regression-tests-in-ci/). Checks that stop a bad change before it merges.
- [19.6 Changing tables that are in use](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/changing-the-tables-safely/). Migrations with customers on the system.
- [27.6 Diagnosing a misbehaving agent](https://agentfactory.panaversity.org/building-ai-workers/agent-architecture/diagnosing-a-misbehaving-agent/).

**Official docs:**

- [GitHub Actions: quickstart](https://docs.github.com/en/actions/writing-workflows/quickstart). Running your tests on every push.

## Why this step matters

Debt isn't a moral failing; it is a loan you took to learn faster. The founders who get into trouble are the ones who don't know what they owe. An audit, a triage and a sequence turn a vague worry into a plan, and checks that block stop new debt from arriving faster than you pay the old.

## The trap to avoid

Debt that grows faster than you pay it. With Claude Code or Codex, every session adds code in minutes, so shortcuts pile up at the speed of your prompts, and each one looked reasonable when it was written. The playbook calls this the moment technical debt comes due. Don't try to fix everything at once, and don't ignore it until a customer finds it: audit, triage, pay the riskiest items first, and let checks that block keep new debt out while you do.

## What you will learn

- Run an architectural audit with Claude Code or Codex, and read it critically
- Triage debt into fix now, fix in parallel and acceptable
- Sequence the work across sprints without stopping customer work
- Add tests and checks that block a bad change
- Move decisions from your head into `CLAUDE.md`

## What you will build

- `venture/product/docs/debt-audit.md`: findings in brittle parts, expensive shortcuts, thin test coverage, unsafe migrations, missing limits and drift from `CLAUDE.md`, each with its evidence (file and line) and its risk at ten times today's customers.
- `venture/product/docs/debt-plan.md`: each finding triaged into **fix now**, **fix in parallel** or **acceptable debt** (with a reason and a date to revisit), and sequenced across sprints.
- The first sprint done: every fix-now item fixed with a test.
- Continuous integration in your fork's GitHub Actions: type check, tests, the cross-tenant suite and the tool-selection eval on every push, blocking a merge to `main` when any fails.
- `venture/product/CLAUDE.md` updated with every decision the audit found that lived only in your head.

## Key concepts

- **Technical debt**: Shortcuts that save time now and cost time later.
- **Triage**: Sorting by risk: fix now, fix alongside other work, or accept.
- **Acceptable debt**: Debt you choose to keep, in writing, with a reason and a date.
- **Check that blocks**: An automated check that stops a change from merging.
- **Drift**: Code that no longer follows the decisions in `CLAUDE.md`.

## Outline

1. Claude Code or Codex audits the product
2. Read the audit critically
3. Triage
4. A sequence across sprints
5. The first sprint
6. Checks that block
7. Decisions out of your head

## Prerequisites

- [Step 27](../step-27-the-pmf-verdict/), with a decision to launch

## Build it with Claude Code or Codex

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** Read the audit before you accept any finding: Claude can be wrong about its own code.

> 🦄 **One human and AI: the three roles Claude Code or Codex plays in this step.** As your **co-founder**, it asks which debt would hurt a customer first. As your **developer**, it audits the code, fixes it in sprints and adds blocking checks. This step doesn't need its **domain expert** role.

**1. Start a new session for this step.** Open your local `learn-ai-native-startup` folder in Claude Code (the **Code** tab of Claude Desktop) or in Codex (the Codex app), start a new session for step 28, and write your "Done when" sentence at the top of `step-28-pay-down-the-debt/NOTES.md`.

```text
You are my co-founder for this step. Read AGENTS.md, step-28-pay-down-the-debt/README.md, venture/CLAUDE.md, venture/product/CLAUDE.md and my NOTES.md from the previous step. Tell me in a few lines what this step asks of me and of you, what you need from me first, and which commands you will need my permission to run. Don't change any files yet.
```

**2. The audit.**

```text
Audit venture/product/ as a senior engineer who must run it at ten times today's customers. Look for brittle parts, expensive shortcuts (queries, model calls, retries), thin test coverage, unsafe migrations, missing limits, and code that drifts from venture/product/CLAUDE.md, and check the mistakes listed in book lessons 33.8, 34.8 and 35.8. For each finding give the file and line, the evidence, and what happens at ten times the load. Write venture/product/docs/debt-audit.md. Don't fix anything.
```

**3. Triage and sequence.** Read every finding. Mark any you think is wrong, and why. Then:

```text
Triage the findings in debt-audit.md that I haven't rejected into fix now, fix in parallel and acceptable debt, with the reason for each, and sequence them across three sprints so that customer work continues. Write venture/product/docs/debt-plan.md. For acceptable debt, give a date to revisit.
```

**4. The first sprint.**

```text
Do sprint 1 of debt-plan.md. For each item, write a failing test that shows the problem first, then fix it, then run all tests including the cross-tenant suite. Any migration must be safe on a table in use, as in book lesson 19.6, and tested on a Neon branch from production first.
```

**5. Checks that block, and decisions written down.**

```text
Add a GitHub Actions workflow to my fork that runs the type check, the tests, the cross-tenant suite and the tool-selection eval (from recorded answers, no key) on every push and pull request, and explain how I make it block merges to main in my fork's settings. Then list every decision you found in the audit that isn't in venture/product/CLAUDE.md, and add the ones I approve.
```

**6. Talk it through with your co-founder.** Question every debt you keep. Claude Code or Codex is your co-founder: it asks, challenges and proposes, and you decide.

```text
Go through the debt plan with me as the co-founder who must explain it to a new engineer. For each item marked acceptable debt, ask me why we keep it and what event would make it urgent. Challenge any reason that really means 'we're busy'. Ask one question at a time, say plainly when you disagree, and don't change any files unless I ask you to. Record any decision we make in venture/docs/decision-log.md.
```

**7. Improve, check and commit.** Paste the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step) and let Claude improve the work in rounds. Then, in GitHub Desktop, read the whole diff (no secrets, no personal details, no customer data), commit it as `step-28: <what you did>`, tag it `step-28-done` in **History**, and click **Push origin**.

## Testing targets

- Every fix-now item has a test that failed before the fix
- CI runs on every push and blocks a merge when a check fails

## Practice questions

> 📝 **Practice in the PCSF-F style.** Ten questions written like the exam's: most are short scenarios about another startup at a moment of decision, and some show an exhibit, ask for a calculation or ask for the right order. Each says how many answers to choose. Answer on your own, without AI, in under two minutes each, then check all ten against the answers at the end. They were written for this academy, not taken from the exam, and they aren't graded. Record your score and the domains of your misses in `NOTES.md` ([step 52](../step-52-know-the-exam/) brings the scores together), and for every miss re-read the section the answer names. The [PCSF-F exam guide](../docs/pcsf-f-exam-guide.md) explains the domains.

**1.** A coding agent audits the product and finds forty problems. How should the founder sort them? *Choose one.*

- **A.** By how easy each is to fix, clearing the quick ones first to show the fastest progress
- **B.** All forty at once, in one large rewrite of the product by the coding agent
- **C.** By the severity the agent assigned, fixing every one of the forty before launch
- **D.** Into fix now, fix alongside other work, or accept in writing with a reason and date

**2.** Which TWO stop new debt while old debt is paid down? *Choose two.*

- **A.** A goal to cut the number of open debt items by half each month
- **B.** Checks that block a change from merging when it breaks a rule
- **C.** Decisions written into the standing instructions every session reads
- **D.** A weekly agent audit that lists any new problems it finds

**3.** What is "drift" in a product built by many AI sessions? *Choose one.*

- **A.** Code that no longer follows the decisions in the standing instructions
- **B.** The cloud bill rising slowly as usage and data grow over time
- **C.** Tests that pass locally but fail in CI on a different machine
- **D.** The model's answers becoming less and less accurate as the months go by

**4.** A founder keeps one known shortcut: reports are rebuilt nightly instead of updated live. When is that acceptable debt? *Choose one.*

- **A.** When the agent's audit rates it as low severity
- **B.** When fixing it would take more than one sprint
- **C.** When no customer has complained about it in the months since it shipped
- **D.** When it is recorded with a reason and a date to revisit

**5.** Exhibit: three audit findings.

| Finding | Risk |
| --- | --- |
| Two tools query the database directly, skipping the tenant module | Cross-tenant leak |
| Report page is slow on large months | Annoyance |
| Inconsistent naming in helper files | Readability |

Which should be fixed now? *Choose one.*

- **A.** The two tools that skip the tenant module
- **B.** The slow report page: customers notice it most
- **C.** The naming; it is the quickest to fix
- **D.** The slow report page and the two tools, together in one change

**6.** Why does the academy treat technical debt differently when coding agents write the code? *Choose one.*

- **A.** Agent-written code is harder to read, so debt in it costs more to fix
- **B.** Agents fix their own debt in later sessions if they are asked
- **C.** Shortcuts pile up at the speed of prompts, each looking reasonable on its own
- **D.** Agents rarely create debt, so only human-written code needs an audit

**7.** Which kind of test should the founder add while paying down debt? *Choose one.*

- **A.** Tests written by the agent after it fixes the code, to match the fix
- **B.** Tests for the behaviour the fixes change, written before the fix
- **C.** Snapshot tests of the current output, taken after the fix is made
- **D.** End-to-end tests only: unit tests break during refactoring

**8.** A founder plans debt work across three sprints. What should come first? *Choose one.*

- **A.** The riskiest items, with checks that block new debt
- **B.** A complete rewrite of the oldest part of the code
- **C.** The items customers can see, to show quick progress
- **D.** A refactor of the code the team finds hardest to read

**9.** Debt work found that several decisions lived only in the founder's head. What should happen to them? *Choose one.*

- **A.** Ask the agent to guess them from the code, then trust its guesses
- **B.** Write them in a personal notebook, so the founder can find them
- **C.** Record each in the pull request description where it was made
- **D.** Write them into the standing instructions with the reason

**10.** Put these in order: (1) do the first sprint with tests; (2) triage findings; (3) audit the whole product; (4) sequence the fixes across sprints. *Choose one.*

- **A.** 3, 4, 2, 1
- **B.** 3, 2, 4, 1
- **C.** 1, 3, 2, 4
- **D.** 2, 3, 4, 1

### Answers

<details>
<summary>Open the answers only after you have answered all ten</summary>

**1. D.** Triage sorts by risk so the riskiest are paid first. (A) ease ignores risk; a hard, dangerous problem waits behind trivial ones; (B) a big rewrite adds risk and hides which change broke what; (C) the agent's rating is input, not a decision, and fixing everything first stalls the launch. *Domain 4, Building Universal AI Applications (4.14 Production Readiness and Release Gates).* Re-read: [Key concepts](#key-concepts)

**2. B, C.** Blocking checks keep new problems out. Written decisions stop drift between sessions. (A) a target on the old list doesn't stop new debt arriving; (D) an audit finds debt after it lands; blocking checks keep it out. *Domain 4, Building Universal AI Applications (4.14 Production Readiness and Release Gates).* Re-read: [Key concepts](#key-concepts)

**3. A.** Drift is code moving away from recorded decisions. (B) cost growth isn't drift from the architecture; (C) that is an environment problem, not drift from decisions; (D) that is model or data drift, not code drifting from decisions. *Domain 4, Building Universal AI Applications (4.14 Production Readiness and Release Gates).* Re-read: [Key concepts](#key-concepts)

**4. D.** Acceptable debt is written, reasoned and dated. (A) the founder owns the decision, whatever the rating; (B) the cost of a fix doesn't make debt acceptable; a written reason and date do; (C) silence isn't a decision. *Domain 4, Building Universal AI Applications (4.14 Production Readiness and Release Gates).* Re-read: [Key concepts](#key-concepts)

**5. A.** A possible cross-tenant leak is the highest risk. (B) annoyance matters, but a leak is worse; (C) quick isn't urgent; (D) mixing a leak fix with a speed fix makes both harder to test; fix the leak now. *Domain 4, Building Universal AI Applications (4.14 Production Readiness and Release Gates).* Re-read: [Key concepts](#key-concepts)

**6. C.** Agents add code fast, so debt grows fast. (A) readability varies; the difference is how fast shortcuts pile up; (B) later sessions don't know the shortcuts unless the decisions are written down; (D) agents create debt too. *Domain 4, Building Universal AI Applications (4.14 Production Readiness and Release Gates).* Re-read: [Key concepts](#key-concepts)

**7. B.** Tests before a fix prove it works and keep it working. (A) tests written to match the fix confirm whatever was done; (C) snapshots taken after the fix lock in whatever it does, right or wrong; (D) end-to-end tests help, but each fix needs a test of the behaviour it changes, written first. *Domain 1, The AI-Native Founder's Toolkit (1.2 Directing Code You Did Not Write).* Re-read: [Key concepts](#key-concepts)

**8. A.** Pay the riskiest first and stop new debt meanwhile. (B) rewrites add risk; (C) visible isn't risky; (D) hard to read isn't the same as risky; risk sets the order. *Domain 4, Building Universal AI Applications (4.14 Production Readiness and Release Gates).* Re-read: [Key concepts](#key-concepts)

**9. D.** Every session can then follow them. (A) guesses can encode the debt itself; (B) the agent can't read a notebook; (C) pull requests are history; every session reads the standing instructions, not old PRs. *Domain 4, Building Universal AI Applications (4.14 Production Readiness and Release Gates).* Re-read: [Key concepts](#key-concepts)

**10. B.** Audit, triage, sequence, then fix with tests. (A) sequencing before triage ignores risk; (C) fixing before auditing fixes the wrong things; (D) triage needs the audit's findings first. *Domain 4, Building Universal AI Applications (4.14 Production Readiness and Release Gates).* Re-read: [Key concepts](#key-concepts)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the academy repo.

- [ ] Your fork is synced with the academy repo
- [ ] This step's work is committed in `venture/`, with your notes in `step-28-pay-down-the-debt/NOTES.md`
- [ ] No secrets, no real person's personal details and no customer data are committed
- [ ] `debt-audit.md` has findings with evidence, and `NOTES.md` lists any you rejected and why
- [ ] `debt-plan.md` triages and sequences the findings, with dates for acceptable debt
- [ ] Sprint 1 done, each fix with a test that failed first
- [ ] CI runs the tests, the cross-tenant suite and the tool-selection eval, and blocks merges to `main`
- [ ] Tenant isolation: the cross-tenant suite runs in CI on every push and passes
- [ ] `NOTES.md` starts with your "Done when" sentence, and records what you did, your Gilsdorf grades with their evidence, and what you would do differently
- [ ] **Practice questions:** your score out of ten and the domains of any misses are in `NOTES.md`, from answering the ten questions on your own before opening the answers
- [ ] **Decision log:** this step's main decision is in `venture/docs/decision-log.md`, with the options you weighed and who decided it; the step's main decision is yours, made before your AI argued the other side
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-28-done` and pushed

## References

- [*The Founder's Playbook*](https://claude.com/resources/guides/the-founders-playbook-building-an-ai-native-startup)
- [15.7 Checks that block](https://agentfactory.panaversity.org/building-ai-workers/code-review/checks-that-block/)
- [19.6 Changing tables that are in use](https://agentfactory.panaversity.org/building-ai-workers/business-data-and-retrieval/changing-the-tables-safely/)

---

← [Step 27: The PMF Verdict](../step-27-the-pmf-verdict/) · [Roadmap](../README.md#roadmap) · [Step 29: The Worker Platform](../step-29-the-worker-platform/) →
