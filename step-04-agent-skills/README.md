# Step 4: Agent Skills

An Agent Skill is a folder with a `SKILL.md` file (and any scripts or references it needs) that tells Claude how to do one kind of task. Claude reads only each skill's short description until a task needs it, then loads the rest. That makes skills the way an AI-native company writes down how its expert does the work, so Claude does it the same way every time. In this step you write your first two skills: one for founder work you will repeat throughout the academy, and one that captures a piece of your expert's craft. You test both on real inputs, fix the one Claude misuses, and keep them in Git like code.

> 🚀 **For your venture:** your expert's judgment is the most valuable thing your company owns, and today it lives in one person's head. A skill is the first place it goes on paper. For Ledger Desk: how your accountant decides whether a transaction is a business expense or the owner's personal spending.

**Time:** about 4 hours, plus an hour with your expert.

## Learn first

Skills are half of the academy's distribution strategy: this step and step 39 practise Chapter 16, part of the first part of Part III of the book, [Chapters 12 to 20](https://agentfactory.panaversity.org/building-ai-workers/overview/), which teaches MCP and skills in depth.

- [16.1 From a prompt you repeat to a skill](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/from-a-prompt-to-a-skill/). When a prompt you keep pasting should become a skill.
- [16.2 Choosing the right piece](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/choosing-the-right-piece/). A skill, a command, a subagent, a connector or a plugin: which fits which job.
- [16.3 Writing a skill with the expert](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/writing-a-skill-with-the-expert/). How to get a professional's method onto the page.
- [16.9 Installing is a trust decision](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/installing-is-a-trust-decision/). Why you read someone else's skill before you install it.

**Official docs:**

- [Agent Skills overview](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview). How skills load, and what goes in `SKILL.md`.
- [Agent Skills best practices](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices). Writing descriptions Claude can match, and keeping skills small.
- [agentskills.io](https://agentskills.io/). The open format, so the same skill works in other AI tools.

## Why this step matters

Skills come back four times in this academy: here, inside your product's worker, shipped to customers over MCP (step 39), and as the heart of your moat (step 45). A founder who can write a skill that Claude picks at the right moment, and does the same way each time, can package expertise. That is what an AI-native services company sells.

## Why this technology for a startup: Agent Skills

- **What it is.** A folder with a `SKILL.md` (a name, a one-line description, then instructions) and optional files. Claude sees the descriptions of all your skills, and loads a skill's full text only when a task matches.
- **Why a founder uses it.** It turns "how we do it here" into something Claude follows, a new hire can read, and Git can version.
- **What it solves.** Inconsistent results from the same prompt; know-how that leaves when a person does; context wasted on instructions a task doesn't need.
- **Alternatives.** A long `CLAUDE.md` (always loaded, so it crowds out the task), pasted prompts (forgotten, unversioned), or fine-tuning a model (expensive, slow, and locked to one model).

## What you will learn

- What goes in `SKILL.md`, and why the description decides everything
- How to interview an expert and write down their method, with examples and sources
- How to test a skill on real inputs and see when Claude uses it and when it doesn't
- When a skill is the right piece, and when a command, subagent, connector or plugin is
- Why installing someone else's skill is a trust decision

## What you will build

`venture/skills/` with two skills, each in its own folder:

1. **A founder skill** you will use throughout the academy: `interview-debrief` (turns anonymized interview notes into what confirmed, what challenged and what surprised, with quotes kept short) or `competitor-teardown`.
2. **An expert skill** that writes down one piece of the work as your expert does it, written with them: for Ledger Desk, `business-or-personal`, with the rules, five worked examples and where each rule comes from.

Each has a `TESTS.md`: three real inputs (anonymized), what the skill should do with each, what it did, and one request that should *not* trigger it. Copy each skill folder into `.claude/skills/` (for Claude Code) and `.agents/skills/` (for [Codex](https://learn.chatgpt.com/docs/build-skills)) at the root of your fork as well, so your tool finds and uses the skills in every later session.

## Key concepts

- **Skill**: A folder of instructions and files Claude loads only when a task needs it.
- **Description**: The one line Claude reads to decide whether to load a skill. Most skill failures are description failures.
- **Progressive disclosure**: Claude reads the description first, the full skill only when needed, and extra files only when the skill points to them.
- **Expert skill**: A professional's method on paper: rules, examples and sources.
- **Trust decision**: Installing a skill gives its author a say in what Claude does, so you read it first.

## Outline

1. From a repeated prompt to a skill
2. Anatomy of `SKILL.md`
3. A founder skill
4. An hour with your expert
5. Test on three inputs, and one that shouldn't trigger it
6. Fix the description
7. Which piece, when

## Prerequisites

- [Step 3](../step-03-code-you-can-direct/)
- An hour with your expert, booked (or, if you are the expert, an hour set aside to write down your own method)

## Build it with Claude Code or Codex

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** A skill is a four-part brief that Claude keeps and reuses.

> 🦄 **One human and AI: the three roles Claude Code or Codex plays in this step.** As your **co-founder**, it asks which judgment is worth turning into a skill. As your **developer**, it writes and tests both skills. As your **domain expert**, it explains your field's method step by step, so you can capture it with your expert. Its domain knowledge is a draft, not evidence: a qualified professional checks anything a customer relies on.

**1. Start a new session for this step.** Open your local `learn-ai-native-startup` folder in Claude Code (the **Code** tab of Claude Desktop) or in Codex (the Codex app), start a new session for step 4, and write your "Done when" sentence at the top of `step-04-agent-skills/NOTES.md`.

```text
You are my co-founder for this step. Read AGENTS.md, step-04-agent-skills/README.md, venture/CLAUDE.md and my NOTES.md from the previous step. Tell me in a few lines what this step asks of me and of you, what you need from me first, and which commands you will need my permission to run. Don't change any files yet.
```

**2. Write the founder skill.**

```text
Read the Agent Skills overview and best practices. Help me write venture/skills/interview-debrief/SKILL.md: a description that says exactly when to use it (and when not), then instructions that turn anonymized interview notes into three lists (confirmed, challenged, surprised), each point with a short quote and the question that drew it out, and a line on what to ask next time. It must refuse to include any name, company name or contact detail. Keep it under 80 lines. Explain each choice in the description.
```

**3. Capture your expert's method.** Spend an hour with your expert on one decision they make often. Ask for the rules, then for real (anonymized) examples where each rule applied, and for where each rule comes from (a standard, a law, their experience). Write rough notes yourself.

```text
Here are my rough notes from an hour with our expert on [the decision]: [paste]. Turn them into venture/skills/[skill-name]/SKILL.md, with the rules in the expert's words, five worked examples, and a source for each rule. Mark anything you inferred rather than read in my notes, so the expert can check it. Don't invent a rule.
```

Then take the draft back to your expert, and change what they correct. The expert, not Claude, approves every rule.

**4. Test both skills.**

```text
Help me write TESTS.md for each skill in venture/skills/: three real, anonymized inputs with what the skill should produce, and one request that looks similar but should not use the skill. Then run each input in a fresh AI session and record whether you used the skill and whether the result matched. Be honest about any input where you didn't load the skill or loaded it wrongly.
```

**5. Fix the description.** For the input where the skill was missed or misused, rewrite the description, and run the tests again until all four behave.

**6. Talk it through with your co-founder.** Draw out your expert's judgment. Claude Code or Codex is your co-founder: it asks, challenges and proposes, and you decide.

```text
Interview me (or my expert, if they are with me) about how the work is really done: what they check first, what makes them stop, and what a beginner gets wrong. Then tell me which rule in the expert skill still sounds generic, and the question that would make it specific. Ask one question at a time, say plainly when you disagree, and don't change any files unless I ask you to. Record any decision we make in venture/docs/decision-log.md.
```

**7. Improve, check and commit.** Paste the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step) and let Claude improve the work in rounds. Then, in GitHub Desktop, read the whole diff (no secrets, no personal details, no customer data), commit it as `step-04: <what you did>`, tag it `step-04-done` in **History**, and click **Push origin**.

## Testing targets

- Each skill loads for its three inputs and not for the look-alike request
- The expert has checked and approved every rule in the expert skill

## Practice questions

> 📝 **Practice in the PCSF-F style.** Eleven questions written like the exam's: most are short scenarios about another startup at a moment of decision, and some show an exhibit, ask for a calculation or ask for the right order. Each says how many answers to choose. Answer on your own, without AI, in under two minutes each, then check all eleven against the answers at the end. They were written for this academy, not taken from the exam, and they aren't graded. Record your score and the domains of your misses in `NOTES.md` ([step 52](../step-52-know-the-exam/) brings the scores together), and for every miss re-read the section the answer names. The [PCSF-F exam guide](../docs/pcsf-f-exam-guide.md) explains the domains.

**1.** A founder writes a skill for drafting customer apology emails. Claude Code or Codex never uses it, even when asked to "write a sorry note to a customer". What is the most likely problem? *Choose one.*

- **A.** The skill's name is too generic, so the agent confuses it with its own built-in writing ability
- **B.** The skill's instructions are too short, so the agent decides that they aren't worth loading for a real request
- **C.** The skill has no example emails in it, so the agent can't tell that it is for writing emails
- **D.** The skill's description doesn't say when to use it in the words a request would use, so the agent never loads it

**2.** A founder has a 40-page procedure for preparing a client's quarterly report. It is needed only a few times a quarter. Where should it live? *Choose one.*

- **A.** In a long message the founder pastes at the start of every session that might involve a quarterly report
- **B.** In a skill, so the agent reads its one-line description every session and loads the full procedure only when needed
- **C.** In a fine-tuned model trained on the procedure, so that the agent knows it without reading anything at all
- **D.** In the standing instructions file, so the agent has the whole procedure in every session

**3.** A teammate finds a popular third-party skill that "makes the agent faster at database work" and wants to install it in the company's repository. What should the founder do first? *Choose one.*

- **A.** Ask the agent whether the skill is safe: the agent can read the skill faster than any person could
- **B.** Install it, and review the skill only if the agent starts behaving oddly with the database
- **C.** Read the skill's files, including any scripts it runs, before installing it in the repository
- **D.** Install it from the author's official repository, which is safer than copying it from a forum

**4.** A founder needs the agent to do three things. Which TWO are better served by something other than a skill? *Choose two.*

- **A.** Block every commit that contains a secret, whatever the agent intends
- **B.** Read the customer's live order data from the company's database during a session
- **C.** Follow the expert's method for classifying expenses whenever an expense needs a category
- **D.** Draft a customer-ready summary in the house style whenever the founder asks for one

**5.** A founder interviews an accountant to write a skill that decides whether a purchase is a business or personal expense. Which content makes the skill most useful? *Choose one.*

- **A.** A list of the 500 most common purchases, each with the category the accountant chose for it
- **B.** A general summary of accounting principles from a textbook, so that the skill covers every possible case
- **C.** The accountant's rules, each with a real example and source, and when the accountant would ask first
- **D.** The accountant's verdicts on last year's 200 hardest purchases, for the agent to copy

**6.** Exhibit: a skill's frontmatter.

```
name: reports
description: Helps with reports.
```

The agent loads this skill for invoices, emails and meeting notes, and makes a mess of them. What is the best fix? *Choose one.*

- **A.** Add keywords to the description, such as report, summary and notes, to help it match requests
- **B.** Delete the skill and paste the report instructions into the standing instructions file for every session
- **C.** Add more instructions to the body of the skill telling the agent to ignore it for invoices and emails
- **D.** Rewrite the description to say exactly which reports it is for and when to use it, and when not to

**7.** A founder keeps skills for the whole team in the company's repository rather than on their own laptop. What is the main benefit? *Choose one.*

- **A.** They are versioned with the code, reviewed like code, and used the same way by every agent
- **B.** Skills in the repository load in every session, so the agent never forgets the method
- **C.** Skills in the repository are backed up with it, so a lost laptop doesn't lose the procedures
- **D.** Repository skills override each teammate's personal skills, so everyone works the same way

**8.** A founder writes a skill from interviewing their expert. Put these in the best order: (1) fix the description where the agent misused the skill; (2) test the skill on real inputs and watch when the agent uses it; (3) have the expert check the rules and examples; (4) write the skill's rules, examples and description. *Choose one.*

- **A.** 4, 1, 2, 3
- **B.** 3, 4, 1, 2
- **C.** 4, 3, 2, 1
- **D.** 2, 4, 3, 1

**9.** A founder notices that their always-on standing instructions file has grown to 900 lines, and the agent now misses details in tasks. What is the best change? *Choose one.*

- **A.** Ask the agent to read the whole file more carefully at the start of every task
- **B.** Ask the agent to summarize the 900 lines into 100 and replace the file with its summary at once
- **C.** Move the whole file into a single skill, so that it is only loaded when the agent decides that it needs it
- **D.** Keep only rules every session needs in the instructions file, and move task-specific procedures into skills

**10.** Why do the academy and its sources describe skills as a way an AI-native company protects its know-how? *Choose one.*

- **A.** They keep procedures out of the model's training data, so no model provider can learn them
- **B.** They turn an expert's judgment, otherwise in one person's head, into versioned files every agent follows
- **C.** They make the company's agent faster than a competitor's agent, which is what keeps customers loyal to it
- **D.** They let the company license its method to other startups through a skills marketplace

**11.** A founder tests a new invoice-chasing skill on three real inputs, and it handles all three well. Why does the academy also ask for one request that should not trigger it? *Choose one.*

- **A.** To check the skill's body still works when an input is empty or badly formatted
- **B.** To prove the agent can't read the skill's files unless the founder names them
- **C.** To measure how many tokens the skill adds to every conversation in the repository
- **D.** To catch a description so broad that the skill loads for work it wasn't written for

### Answers

<details>
<summary>Open the answers only after you have answered all eleven</summary>

**1. D.** The agent reads only the description to decide whether to load a skill; most skill failures are description failures. (A) the name matters less than the description, which is what the agent reads to decide; (B) the agent never reads the instructions until it decides to load, which depends on the description; (C) examples sit in the body, which the agent reads only after it decides to load; that decision rests on the description. *Domain 4, Building Universal AI Applications (4.2 How AI Workers, Skills and MCP Work).* Re-read: [Key concepts](#key-concepts)

**2. B.** Progressive disclosure keeps the long procedure out of context until a task needs it. (A) pasting is manual, unversioned and easy to forget; (C) fine-tuning is slow, costly and locked to one model; a skill is versioned and easy to change; (D) always-loaded instructions crowd every unrelated session with 40 pages. *Domain 4, Building Universal AI Applications (4.2 How AI Workers, Skills and MCP Work).* Re-read: [Key concepts](#key-concepts)

**3. C.** Installing a skill is a trust decision: its author gets a say in what the agent does, so the founder reads it first. (A) the agent can help read it, but the trust decision is the founder's, after reading it; (B) by the time the behaviour looks odd, its scripts may already have run; (D) the source matters, but even an official copy can run scripts the company can't accept; read it first. *Domain 4, Building Universal AI Applications (4.2 How AI Workers, Skills and MCP Work).* Re-read: [Key concepts](#key-concepts)

**4. A, B.** A check that must always run belongs in a hook or an automated check, not in a skill the agent may or may not load. Live data is reached through a connector or tool, such as an MCP server, not written into a skill. (C) capturing an expert's method is a classic use of a skill; (D) a repeatable procedure with a house style is exactly what a skill is for. *Domain 4, Building Universal AI Applications (4.2 How AI Workers, Skills and MCP Work).* Re-read: [Key concepts](#key-concepts)

**5. C.** An expert skill is the professional's method on paper: rules, examples, sources and the limits of each rule. (A) a lookup list breaks on the first purchase not on it; rules with examples generalize; (B) general principles aren't this expert's method, and the skill would decide differently from the accountant; (D) past verdicts without the reasons behind them don't tell the agent how to decide a new case. *Domain 4, Building Universal AI Applications (4.2 How AI Workers, Skills and MCP Work).* Re-read: [Key concepts](#key-concepts)

**6. D.** A vague description makes the agent load the skill for anything report-like; a precise one decides when it applies. (A) more generic keywords make it match even more requests; the description must say which reports, and when not to use it; (B) that loads them into every session, including the ones that aren't about reports; (C) the body is read only after loading; the loading decision is made on the description. *Domain 4, Building Universal AI Applications (4.2 How AI Workers, Skills and MCP Work).* Re-read: [Key concepts](#key-concepts)

**7. A.** Skills in the repository travel with it, change through review, and keep every agent working the same way. (B) skills load when their description matches a task, wherever they sit; the benefit is shared, reviewed, versioned know-how; (C) backup is a side effect; the main benefit is that every teammate's agent uses the same reviewed version; (D) they don't override personal skills; the benefit is one reviewed, versioned copy every agent uses. *Domain 4, Building Universal AI Applications (4.2 How AI Workers, Skills and MCP Work).* Re-read: [Key concepts](#key-concepts)

**8. C.** Draft the skill, have the expert check its rules, test it on real inputs, then fix where the agent misused it. (A) the description can't be fixed for misuse that testing hasn't found yet; (B) the expert can't check rules that haven't been written yet; (D) a skill can't be tested on real inputs before it exists. *Domain 4, Building Universal AI Applications (4.2 How AI Workers, Skills and MCP Work).* Re-read: [Key concepts](#key-concepts)

**9. D.** Standing instructions load every session; moving task procedures into skills frees context for the task itself. (A) a request can't make 900 lines of always-loaded context less crowded; (B) a summary written without review can drop the rules that matter most; (C) rules every session needs, such as never committing, must not depend on a loading decision. *Domain 4, Building Universal AI Applications (4.2 How AI Workers, Skills and MCP Work).* Re-read: [Key concepts](#key-concepts)

**10. B.** A skill writes the method down, so it survives a person leaving and is applied the same way each time. (A) skills don't change what a provider trains on; their value is capturing and applying the method; (C) speed isn't the point; consistent, captured judgment is; (D) licensing is possible, but the protection comes from capturing judgment that would otherwise leave with a person. *Domain 4, Building Universal AI Applications (4.2 How AI Workers, Skills and MCP Work).* Re-read: [Key concepts](#key-concepts)

**11. D.** A skill loads when its description matches a request, so one that matches too much is as much a fault as one that matches too little. (A) that tests the body on bad input, not when the skill loads; (B) the agent finds skills in their folders without being told; (C) only the description is read until the skill is chosen, so cost isn't what this test measures. *Domain 4, Building Universal AI Applications (4.2 How AI Workers, Skills and MCP Work).* Re-read: [What you will build](#what-you-will-build)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the academy repo.

- [ ] Your fork is synced with the academy repo
- [ ] This step's work is committed in `venture/`, with your notes in `step-04-agent-skills/NOTES.md`
- [ ] No secrets, no real person's personal details and no customer data are committed
- [ ] `venture/skills/` has a founder skill and an expert skill, each with a `SKILL.md` and a `TESTS.md`
- [ ] Every rule in the expert skill has an example and a source, and `NOTES.md` says the expert approved them
- [ ] `TESTS.md` records one input where a skill was missed or misused, and the description you rewrote so Claude picks it at the right time
- [ ] No real name, company name or contact detail appears in any skill or test input
- [ ] `NOTES.md` starts with your "Done when" sentence, and records what you did, your Gilsdorf grades with their evidence, and what you would do differently
- [ ] **Practice questions:** your score out of ten and the domains of any misses are in `NOTES.md`, from answering the ten questions on your own before opening the answers
- [ ] **Decision log:** any decision this step asked of you is in `venture/docs/decision-log.md`, with the options you weighed and who decided it, and the main one is yours
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-04-done` and pushed

## References

- [Agent Skills overview](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview)
- [16.3 Writing a skill with the expert](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/writing-a-skill-with-the-expert/)
- [agentskills.io](https://agentskills.io/)

---

← [Step 3: Code You Can Direct](../step-03-code-you-can-direct/) · [Roadmap](../README.md#roadmap) · [Step 5: The Cloud in an Afternoon](../step-05-the-cloud-in-an-afternoon/) →
