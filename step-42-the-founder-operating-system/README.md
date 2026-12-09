# Step 42: The Founder Operating System

The last part of the Launch exit test is the hardest for founders: operations that run without you. In this step you audit everything you personally handle and sort it into automate, delegate and founder-only. You set a sprint cadence, a minimum spec template that every feature needs before Claude Code or Codex touches it, a bug-triage decision tree, and a weekly metrics brief built from your real data that runs on a schedule without you. Then you defend the Launch gate, all three parts, with evidence. This is where the [one-person unicorn](../docs/one-person-unicorn.md) starts to become real: your time goes only to what a founder must do, and Claude and your workers do the rest.

> 🚀 **For your venture:** every Monday at 8, without you lifting a finger, the founders get a one-page brief: shops closed on time, open exceptions, cost per close, new customers from the channel, and the one number that moved most. Bugs arrive already sorted, and no feature reaches Claude Code or Codex without a spec.

**Time:** about 8 hours, plus the defence.

## Learn first

- [*The Founder's Playbook*](https://claude.com/resources/guides/the-founders-playbook-building-an-ai-native-startup), the Launch stage: the founder becoming the bottleneck, building the systems that replace founder attention, and standing up product management processes; and its exit criteria.
- [34.3 How work arrives: web events and schedules](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/workers-delegate-workflows-execute/how-work-arrives/). Schedules that run without you.
- [33.2 Write the spec](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/building-a-durable-ai-worker/write-the-spec/). The spec your template is built from.

**Official docs:**

- [Cron Triggers](https://developers.cloudflare.com/workers/configuration/cron-triggers/). A brief that runs every Monday.

## Why this step matters

A company whose every decision waits for the founder grows only as fast as the founder's day. The playbook calls this the moment the founder becomes the bottleneck. The fix isn't working harder; it is writing down how decisions are made, so the routine runs without you and only the real decisions reach you.

## The Launch gate

| Part | Passes when | Evidence from |
| --- | --- | --- |
| **Repeatable growth with known unit economics** | One channel brings customers at a known CAC, and LTV and payback are known and defensible | Steps 36 and 41 |
| **A product that holds production load** | Load, service levels, alerts, restores and a drill, all evidenced | Step 35 |
| **Operations that run without the founder** | The routine runs on schedule and by written rules; you can name what you stopped doing | This step |

## What you will learn

- Audit your own time, and sort it into automate, delegate and founder-only
- Set a sprint cadence and a minimum spec for every feature
- Write a bug-triage decision tree
- Build a weekly metrics brief that runs on a schedule without you
- Defend a stage gate with evidence

## What you will build

In `venture/docs/operations/`:

- `founder-audit.md`: two weeks of everything you personally handled, each item sorted into **automate**, **delegate** or **founder-only**, with what you will do about each.
- `cadence.md`: your sprint length, the weekly rhythm (planning, review, metrics), and who does what.
- `spec-template.md`: the minimum spec every feature needs before Claude Code or Codex touches it (the problem, the user evidence that meets the scope's evidence rule, the done-when sentence, failure cases, tenant impact, cost impact).
- `bug-triage.md`: a decision tree from a reported bug to its severity, owner and response time (a cross-tenant leak is always the top severity).

In `venture/product/`: a weekly metrics brief, built from usage rows, the contribution report and the funnel, run by a Cron Trigger (or a scheduled Claude task), delivered to the founders without anyone starting it.

`venture/docs/launch-gate.md`: the three parts of the Launch gate, each with linked evidence, and your decision: **go on to Scale**, or **stay in Launch** and fix what's missing. Plus **Defence 6**.

## Key concepts

- **Founder bottleneck**: Work that waits because only the founder can do or decide it.
- **Automate, delegate, founder-only**: The three places a task can go.
- **Minimum spec**: The least a feature needs written down before it is built.
- **Triage**: Sorting incoming work by severity and owner, by rule.
- **Metrics brief**: A short, scheduled report of the numbers that matter.

## Outline

1. Two weeks of your time
2. Automate, delegate, founder-only
3. Cadence and the minimum spec
4. Bug triage by rule
5. The brief that runs without you
6. The Launch gate
7. Defence 6

## Prerequisites

- [Step 41](../step-41-a-repeatable-channel/)

## Build it with Claude Code or Codex

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** This is a milestone step: a second AI reviews the gate document.

> 🦄 **One human and AI: the three roles Claude Code or Codex plays in this step.** As your **co-founder**, it asks what only you can do. As your **developer**, it builds the brief and the triage that run without you. This step doesn't need its **domain expert** role.

**1. Start a new session for this step.** Open your local `learn-ai-native-startup` folder in Claude Code (the **Code** tab of Claude Desktop) or in Codex (the Codex app), start a new session for step 42, and write your "Done when" sentence at the top of `step-42-the-founder-operating-system/NOTES.md`.

```text
You are my co-founder for this step. Read AGENTS.md, step-42-the-founder-operating-system/README.md, venture/CLAUDE.md, venture/product/CLAUDE.md and my NOTES.md from the previous step. Tell me in a few lines what this step asks of me and of you, what you need from me first, and which commands you will need my permission to run. Don't change any files yet.
```

**2. Audit your time.** For two weeks, keep a rough log of everything you handled for the company, outside the repo if it names anyone. Then:

```text
Here is my log of everything I handled for the company over two weeks, anonymized: [paste]. Sort each item into automate, delegate or founder-only, with a reason, and for each automate item say how (a worker, a Workflow, a schedule, a rule). Write venture/docs/operations/founder-audit.md. Challenge anything I've marked founder-only that a written rule could handle.
```

**3. Cadence, spec template and triage.**

```text
Draft venture/docs/operations/cadence.md, spec-template.md (from book lesson 33.2 and my scope's evidence rule, including tenant impact and cost impact) and bug-triage.md (a decision tree from a report to severity, owner and response time, with a cross-tenant leak always at the top). Keep each to a page.
```

**4. The brief that runs without you.**

```text
Build a weekly metrics brief in venture/product/: from usage rows, the contribution report and the funnel, a one-page summary of the numbers in my metrics.md and unit-economics.md, the one that moved most, and anything over a threshold, delivered to the founders every Monday by a Cron Trigger. Tests first, from made-up data. Every company's figures are read under its own row-level security or by an audited service identity, and the brief shows no customer names.
```

**5. Defend the gate.**

```text
Read venture/docs/ and venture/evidence/. Create venture/docs/launch-gate.md with the three parts of the Launch gate from this step's README, each with linked evidence for and against, and propose whether each passes. Then make the strongest case that I'm not ready for Scale. I'll decide and write the decision.
```

Give `launch-gate.md` to a second AI, as the [method](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step) describes, and let Claude weigh its review. Then record **Defence 6**, up to five minutes (see [SUBMITTING.md, section 10](../SUBMITTING.md#10-defend-your-project)): the Launch exit test, all three parts, with evidence; your decision and the strongest argument against it; and one thing you stopped doing yourself. Put the link at the top of `NOTES.md`.

**6. Talk it through with your co-founder.** Find the decisions that don't need you. Claude Code or Codex is your co-founder: it asks, challenges and proposes, and you decide.

```text
Ask me to list every decision I made this week. For each, ask whether it needed me, and if not, who or what should make it next time and by what rule. Then tell me which three would free the most of my time. Ask one question at a time, say plainly when you disagree, and don't change any files unless I ask you to. Record any decision we make in venture/docs/decision-log.md.
```

**7. Improve, check and commit.** Paste the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step) and let Claude improve the work in rounds. Then, in GitHub Desktop, read the whole diff (no secrets, no personal details, no customer data), commit it as `step-42: <what you did>`, tag it `step-42-done` in **History**, and click **Push origin**. Make sure the defence link is at the top of `NOTES.md` before you tag.

## Testing targets

- The weekly brief runs on schedule without you, from tested code
- Each part of the Launch gate has linked evidence

## Practice questions

> 📝 **Practice in the PCSF-F style.** Ten questions written like the exam's: most are short scenarios about another startup at a moment of decision, and some show an exhibit, ask for a calculation or ask for the right order. Each says how many answers to choose. Answer on your own, without AI, in under two minutes each, then check all ten against the answers at the end. They were written for this academy, not taken from the exam, and they aren't graded. Record your score and the domains of your misses in `NOTES.md` ([step 52](../step-52-know-the-exam/) brings the scores together), and for every miss re-read the section the answer names. The [PCSF-F exam guide](../docs/pcsf-f-exam-guide.md) explains the domains.

**1.** A founder audits everything they personally handle. Where should "reply to routine pilot questions about how to upload a file" go? *Choose one.*

- **A.** Founder-only until the pilot ends, then automate once the questions are known
- **B.** Automate: a worker answers it from the approved help content, and escalates what it can't answer
- **C.** Founder-only: customers expect the founder to answer them personally in the pilot
- **D.** Delegate to a part-time assistant who forwards each question to the founder for the right answer to send

**2.** Which task should stay founder-only? *Choose one.*

- **A.** Deciding whether to change the company's price for all customers
- **B.** Drafting replies to routine support questions from the approved help pages
- **C.** Sorting incoming bug reports into severity levels using the written rules
- **D.** Sending the weekly metrics brief to the founding pair every Monday morning

**3.** A founder's team asks the coding agent to build features from one-line requests. What does a minimum spec add? *Choose one.*

- **A.** A rule that only the founder writes feature requests for the coding agent
- **B.** A list of the agent's preferred coding patterns, so it writes code faster than before
- **C.** The least written down before a build: the outcome, the cases and how it is checked
- **D.** A full design document of at least twenty pages for every change, however small it is

**4.** Which TWO belong in a bug-triage decision tree? *Choose two.*

- **A.** A rule that bugs reported by large customers always come first
- **B.** A step where the founder reviews every bug before anyone acts
- **C.** How severity is judged from customer impact
- **D.** Who owns each kind of bug and how fast it must be handled

**5.** A weekly metrics brief runs on a schedule. What makes it useful? *Choose one.*

- **A.** It is written by the founder by hand each Friday, from their notes on the week
- **B.** It lists every number the product records, so nothing important is ever missed
- **C.** It goes out only when the numbers look good, so the team stays motivated
- **D.** It is built from real usage data and shows the few numbers that matter, week on week

**6.** Exhibit: a founder's time audit.

| Task | Hours a week | Who could do it |
| --- | --- | --- |
| Approving every refund under $20 | 4 | A rule in code |
| Weekly investor update | 1 | Founder |
| Answering setup questions | 6 | Help content and a worker |
| Choosing next quarter's segment | 2 | Founder |

Which change frees the most founder time without losing control? *Choose one.*

- **A.** Stop sending the investor update: investors rarely reply to it
- **B.** Move setup questions to help content and a worker, and small refunds to a coded rule
- **C.** Hand the segment choice to the coding agent; it can analyse markets quickly
- **D.** Keep everything, but work through each task faster by using more templates and checklists

**7.** A founder sets a sprint cadence for the team. What is the main purpose? *Choose one.*

- **A.** A regular rhythm for planning, building and review, so work moves without the founder
- **B.** To match the two-week sprints that investors expect to see in a startup's team
- **C.** To set firm deadlines: teams work faster near the end of a sprint
- **D.** To let the coding agent choose what to build in each sprint by itself

**8.** Why does the academy treat the Launch gate's "operations run without the founder" as hard? *Choose one.*

- **A.** Because first customers expect the founder to answer them personally in year one
- **B.** Doing it yourself is quicker each time, until the company moves at the speed of your inbox
- **C.** Because no company can run without its founder, so the test can never really be passed
- **D.** Because AI tools can't run any operations unless the founder watches them all the time

**9.** A worker handles routine refunds. A refund request is unusual and above its limit. What should happen? *Choose one.*

- **A.** It asks the customer to decide whether the refund should be paid
- **B.** It approves it; the amount is close to the limit and refunds keep customers happy
- **C.** It refuses it and closes the request: it is outside the worker's rules
- **D.** It escalates to the named person by the agreed path, and records why

**10.** Put these in order: (1) defend the Launch gate with evidence; (2) audit everything you handle; (3) set the cadence, spec template, triage rules and metrics brief; (4) sort each task into automate, delegate or founder-only. *Choose one.*

- **A.** 1, 2, 4, 3
- **B.** 4, 2, 3, 1
- **C.** 2, 4, 3, 1
- **D.** 2, 3, 4, 1

### Answers

<details>
<summary>Open the answers only after you have answered all ten</summary>

**1. B.** Routine, well-documented work is the first to automate, with a path to a person. (A) the questions are routine already; waiting keeps the founder the bottleneck; (C) personal replies to routine questions are the bottleneck to remove; (D) it adds a step without removing the founder. *Domain 8, Scaling a Company That Runs Without Its Founder (8.1 The Founder Bottleneck and Operations on Workers).* Re-read: [Key concepts](#key-concepts)

**2. A.** A company-wide pricing decision is a founder's call. (B) routine replies can be automated with escalation; (C) triage by rule can be automated or delegated; (D) a scheduled report can run without the founder. *Domain 8, Scaling a Company That Runs Without Its Founder (8.1 The Founder Bottleneck and Operations on Workers).* Re-read: [Key concepts](#key-concepts)

**3. C.** It stops half-specified work reaching the agent. (A) it makes the founder the bottleneck again; (B) patterns help consistency, but the spec defines the work; (D) it is the opposite of minimum and slows every change. *Domain 8, Scaling a Company That Runs Without Its Founder (8.1 The Founder Bottleneck and Operations on Workers).* Re-read: [Key concepts](#key-concepts)

**4. C, D.** Severity by impact decides the order. Owners and response times make triage run without the founder. (A) size isn't severity; (B) it makes the founder the bottleneck. *Domain 8, Scaling a Company That Runs Without Its Founder (8.1 The Founder Bottleneck and Operations on Workers).* Re-read: [Key concepts](#key-concepts)

**5. D.** A short, scheduled brief from real data keeps the founder informed without effort. (A) it should run without the founder, from real data; (B) too many numbers bury the few that matter; (C) hiding bad weeks defeats the point. *Domain 8, Scaling a Company That Runs Without Its Founder (8.1 The Founder Bottleneck and Operations on Workers).* Re-read: [Key concepts](#key-concepts)

**6. B.** Ten hours move to systems; the founder keeps the decisions that matter. (A) it frees one hour and harms trust; (C) a strategic choice stays with the founder; (D) templates help a little, but the founder stays the bottleneck. *Domain 8, Scaling a Company That Runs Without Its Founder (8.1 The Founder Bottleneck and Operations on Workers).* Re-read: [Key concepts](#key-concepts)

**7. A.** Cadence makes the work run on rhythm, not on the founder. (B) it serves the company, not investors; (C) the point is rhythm, not pressure; (D) people plan the sprint; agents do the work. *Domain 4, Building Universal AI Applications (4.14 Production Readiness and Release Gates).* Re-read: [Key concepts](#key-concepts)

**8. B.** The habit of doing it yourself is what makes the founder the bottleneck. (A) customers expect answers, not necessarily from the founder; (C) the test is passed with evidence; it is hard, not impossible; (D) workers with rules and escalation run operations. *Domain 8, Scaling a Company That Runs Without Its Founder (8.1 The Founder Bottleneck and Operations on Workers).* Re-read: [Key concepts](#key-concepts)

**9. D.** Escalation paths let workers stop at their limits safely. (A) the customer isn't the authority; (B) "close to the limit" isn't within it; (C) the request still needs a decision by a person. *Domain 8, Scaling a Company That Runs Without Its Founder (8.1 The Founder Bottleneck and Operations on Workers).* Re-read: [Key concepts](#key-concepts)

**10. C.** Audit, sort, build the operating system, then defend the gate. (A) defending the gate before the system exists has no evidence; (B) tasks can't be sorted before the audit lists them; (D) building the system before sorting the tasks builds it for the wrong tasks. *Domain 8, Scaling a Company That Runs Without Its Founder (8.1 The Founder Bottleneck and Operations on Workers).* Re-read: [Key concepts](#key-concepts)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the academy repo.

- [ ] Your fork is synced with the academy repo
- [ ] This step's work is committed in `venture/`, with your notes in `step-42-the-founder-operating-system/NOTES.md`
- [ ] No secrets, no real person's personal details and no customer data are committed
- [ ] `founder-audit.md` sorts two weeks of your work into automate, delegate and founder-only
- [ ] `cadence.md`, `spec-template.md` and `bug-triage.md` are written, and one feature this week went through the template
- [ ] A weekly metrics brief runs on schedule without you
- [ ] `launch-gate.md` answers all three parts with evidence, and a second AI reviewed it
- [ ] Tenant isolation: the brief reads each company's figures under its own walls or an audited service identity, and shows no customer names
- [ ] Defence 6 recorded and linked at the top of `NOTES.md`
- [ ] `NOTES.md` starts with your "Done when" sentence, and records what you did, your Gilsdorf grades with their evidence, and what you would do differently
- [ ] **Practice questions:** your score out of ten and the domains of any misses are in `NOTES.md`, from answering the ten questions on your own before opening the answers
- [ ] **Decision log:** this step's main decision is in `venture/docs/decision-log.md`, with the options you weighed and who decided it; the step's main decision is yours, made before your AI argued the other side
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-42-done` and pushed

## References

- [*The Founder's Playbook*](https://claude.com/resources/guides/the-founders-playbook-building-an-ai-native-startup)
- [Cron Triggers](https://developers.cloudflare.com/workers/configuration/cron-triggers/)

---

← [Step 41: A Repeatable Channel](../step-41-a-repeatable-channel/) · [Roadmap](../README.md#roadmap) · [Step 43: The Worker That Learns](../step-43-the-worker-that-learns/) →
