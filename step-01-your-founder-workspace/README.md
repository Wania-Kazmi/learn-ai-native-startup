# Step 1: Your Founder Workspace

Every later step happens in the workspace you set up here: your fork of this repo on your computer, Claude Code or Codex, which plays three roles, your AI co-founder to think and plan with, your developer that develops, tests and deploys, and your domain expert who teaches you the field, and GitHub Desktop to review and commit what Claude did. You also start your company's own folder, `venture/`, with the instructions Claude reads in every session and a log of your decisions. And you practise the way you will work throughout the academy, the Panaversity AI Method, on something small: a one-page founder bio.

> 🚀 **For your venture:** a startup built with AI moves fast, so it needs a record of every change and a person who approves each one. From today, nothing reaches your company's files unless you have read it.

**Time:** about 3 hours.

## Learn first

- [How the Panaversity team works](https://agentfactory.panaversity.org/claude-and-chatgpt-2/new-way-of-working/how-the-panaversity-team-works/). The method you use in every step: define the problem, set up the environment, write a four-part brief, improve in graded rounds, then check and commit yourself.
- [12.2 The workspace](https://agentfactory.panaversity.org/building-ai-workers/agentic-coding/the-workspace/). Where Claude Code works, and what it can see.
- [12.3 Permissions, and plan before you act](https://agentfactory.panaversity.org/building-ai-workers/agentic-coding/permissions-and-plan/). Why Claude asks before it acts, and how to set what it may do alone.
- [12.4 Rules the agent reads](https://agentfactory.panaversity.org/building-ai-workers/agentic-coding/rules-the-agent-reads/). What a `CLAUDE.md` file is, and why it is the most important file in your company.
- [15.1 Git through the agent](https://agentfactory.panaversity.org/building-ai-workers/code-review/git-through-the-agent/). Commits, diffs and branches, from zero.

**Official docs:**

- [Claude Code overview](https://code.claude.com/docs/en/overview). What Claude Code is, and how to install it.
- [Codex app](https://learn.chatgpt.com/docs/app) and [Custom instructions with AGENTS.md](https://learn.chatgpt.com/docs/agent-configuration/agents-md). What Codex is, how to install it, and how it reads your instructions.
- [GitHub Desktop documentation](https://docs.github.com/en/desktop). Cloning, committing, tagging and pushing without the command line.

## Why this step matters

Claude can write a hundred files in an afternoon. That is the opportunity and the danger. A founder who can't see what changed, or who lets an assistant push to the company's code on its own, soon has a product nobody understands. Your workspace makes every change visible, keeps every version, and leaves the final word with you.

## Why this technology for a startup: Git, and Claude Code or Codex as your co-founder

- **What it is.** Git keeps every version of your files. GitHub holds the shared copy. Claude Code (in the **Code** tab of Claude Desktop) and Codex (OpenAI's coding agent, in the Codex app) both work in your local folder with your files and your company's standing instructions (`CLAUDE.md` for Claude Code, `AGENTS.md` for Codex): they discuss, plan, write and build, one session per piece of work, reading, editing and running commands. Pick one as your main tool; the other makes a good independent reviewer.
- **Why a founder uses it.** Your company's documents (decisions, interview notes, gate memos) and its code live in one repo, so a co-founder, an investor or a grader can see what you knew and when.
- **What it solves.** Lost work, unseen changes, and the "who changed this?" question.
- **Alternatives.** Shared folders and documents (no line-by-line history, no tests), or letting an AI commit and push directly (fast, until it breaks something nobody reviewed).

## What you will learn

- Fork and clone a repo, read a diff, commit, tag and push in GitHub Desktop
- Work with Claude Code or Codex as your AI co-founder, developer and domain expert: discuss, decide, then build
- Give Claude least access: what it may run alone, what it asks for, and what it never does
- Write a four-part brief and improve a document in Dr. Gilsdorf rounds
- Work as a founding pair on one fork, with branches and reviews

## What you will build

Your workspace, and the skeleton of your company:

```
venture/
├── CLAUDE.md            # what Claude must know about your company, read in every session
├── docs/
│   └── decision-log.md  # one row per decision: date, decision, options considered, who decided, why, evidence, what would change it
├── evidence/            # anonymized evidence, from step 11 on
└── founder-bio.md       # one page on you (and your partner), improved in graded rounds
```

`venture/CLAUDE.md` starts short: the company's working name, what it does in two sentences, the rules every session follows (never commit or push; never write a real person's personal details or a customer's data in a file; keys never go in files), and where things live. It grows all bootcamp.

## Key concepts

- **Fork**: Your own copy of this repo on GitHub, where all your work goes.
- **Diff**: Exactly what changed, line by line, shown before you commit.
- **Commit**: A saved version, made by you after reading the diff.
- **Least access**: Claude gets only the permissions the step needs; anything irreversible waits for you.
- **`CLAUDE.md`**: Standing instructions Claude reads at the start of every session in that folder.
- **Four-part brief**: Outcome, context, format and constraints, in one message.
- **Dr. Gilsdorf round**: Claude grades the work out of 10 with evidence, improves it, and grades again, toward 9.5.

## Outline

1. Install GitHub Desktop and Claude Code or Codex
2. Fork, clone and open the folder in Claude Code or Codex
3. Least access: what Claude may do alone
4. Your company's folder and its `CLAUDE.md`
5. A four-part brief and three graded rounds
6. Review, commit, tag, push
7. Working as a pair

## Prerequisites

- [Step 00](../step-00-readiness-check/), with the four founder checks done
- The [main README](../README.md)

## Build it with Claude Code or Codex

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** This step sets up its step 2, the environment, and practises the other four on a one-page bio.

> 🦄 **One human and AI: the three roles Claude Code or Codex plays in this step.** As your **co-founder**, it interviews you about the company you want to build. As your **developer**, it sets up your `venture/` folder and its `CLAUDE.md`. As your **domain expert**, it explains, in plain words, how the work you want to automate is done today. Its domain knowledge is a draft, not evidence: a qualified professional checks anything a customer relies on.

**1. Install the tools.** Install [GitHub Desktop](https://desktop.github.com/download/) and sign in to GitHub. Then install your main AI tool: the Claude desktop app with its **Code** tab, following the [Claude Code overview](https://code.claude.com/docs/en/overview), or the [Codex app](https://learn.chatgpt.com/docs/app). Install the other one too if you can: it will be your independent reviewer. If you did Step 00's instructions 1 and 2, your fork is already cloned and open; otherwise do them now.

**2. Start a new session for this step, and set least access.** Open your local `learn-ai-native-startup` folder in Claude Code (the **Code** tab of Claude Desktop) or in Codex (the Codex app), and start a new session for step 1.

```text
Read AGENTS.md and step-01-your-founder-workspace/README.md. Explain, in plain words for someone who has never used Git, what a fork, a clone, a diff, a commit and a push are, using this repo as the example. Then show me which permissions you have in this session, and help me set them so you can read files, edit files and run tests without asking, but must ask me before deleting anything, installing anything, or deploying, and can never run git commit or git push. Don't change any files yet.
```

**3. Start your company's folder.**

```text
Create the venture/ skeleton described in this step's README: venture/CLAUDE.md, a one-line venture/AGENTS.md that tells Codex to read and follow venture/CLAUDE.md, venture/docs/decision-log.md (a table with the columns date, decision, options considered, who decided, why, evidence, and what would change it; who decided is me, a rail of the academy, an academy default I kept, or your suggestion I accepted) and an empty venture/evidence/ folder with a .gitkeep. Ask me for the company's working name and its two-sentence description first (if I'm on the default venture, use "Ledger Desk (working name)": bookkeeping and monthly close for small businesses and retailers). In CLAUDE.md, write the rules every session follows: never commit or push; never write a real person's name, contact details or a customer's data in any file; keys never go in files; notes for each step go in that step's NOTES.md. Add a short section, 'How you work with me': you play three roles, my AI co-founder, my developer and my domain expert; as co-founder, before a big change you ask questions and propose options with their trade-offs; you challenge my assumptions with evidence and say plainly when you disagree; as developer, you do all the development, testing and deployment, write the tests first, never call a task done until its tests pass, and deploy only when I approve; as domain expert, you explain how the work is done in my field and mark what a qualified professional must confirm; you never invent evidence; and every decision, and every commit, is mine. Keep the file under 50 lines. Add the first line to the decision log: today's date, the venture I chose and why.
```

**4. Write a brief, then improve in rounds.** Write the brief for your founder bio yourself first, with all four parts, then paste it with this:

```text
Here is my four-part brief for a one-page founder bio in venture/founder-bio.md: [paste your brief]. Before writing, tell me which part of my brief is weakest and what you would otherwise have to guess. Then write the bio from what I tell you. Grade it out of 10 in three areas (clear, specific, honest about what I haven't done yet), with evidence for each grade, and improve it for at most three rounds toward 9.5. Never invent an achievement.
```

**5. Meet your co-founder.** From now on you will discuss every important decision with Claude Code or Codex before you make it. Start now, on your venture.

```text
You are my AI co-founder for this academy, as venture/CLAUDE.md says. Interview me about the company I want to build: ask me ten questions, one at a time, about the problem, who has it, why me, what I don't know yet and what scares me. Push back where my answer is vague. Then summarize, in five lines, what we agree on and the three biggest unknowns, and add them to venture/docs/decision-log.md after I confirm them.
```

**6. Review and commit yourself.** In GitHub Desktop, read every line of the diff. Discard any change you don't want (right-click it, **Discard changes**). Commit it as `step-01: founder workspace`. If you work as a founding pair, read [Working as a pair](#working-as-a-pair) below first.

**7. Improve, check and tag.** Paste the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step), fix what it finds, commit again, then tag the last commit `step-01-done` in **History** (right-click, **Create Tag…**) and click **Push origin**.

### Working as a pair

A founding pair shares one fork, owned by one partner, who adds the other as a collaborator on GitHub. Each partner works on a branch (**Current Branch → New Branch**, named for the work, such as `pair/interview-guide`), pushes it, and opens a pull request **inside the fork** on github.com. The fork's owner reads the diff and merges it. Nobody opens a pull request to the academy repo.

## Testing targets

- A change Claude made, read in GitHub Desktop and committed by you
- Claude Code or Codex can't commit or push in this session

## Practice questions

> 📝 **Practice in the PCSF-F style.** Eleven questions written like the exam's: most are short scenarios about another startup at a moment of decision, and some show an exhibit, ask for a calculation or ask for the right order. Each says how many answers to choose. Answer on your own, without AI, in under two minutes each, then check all eleven against the answers at the end. They were written for this academy, not taken from the exam, and they aren't graded. Record your score and the domains of your misses in `NOTES.md` ([step 52](../step-52-know-the-exam/) brings the scores together), and for every miss re-read the section the answer names. The [PCSF-F exam guide](../docs/pcsf-f-exam-guide.md) explains the domains.

**1.** A founder lets their coding agent edit files in the company's repository. On Friday the agent "tidied up" a pricing document while fixing a typo, and nobody noticed until a customer quoted the old price back. Which practice would most likely have caught the change? *Choose one.*

- **A.** The founder asks the agent at the end of each session to summarize everything it changed that day
- **B.** The founder reads the diff of every change before committing it, so nothing reaches the repository unread
- **C.** The repository is backed up every night, so the old pricing document can always be restored if needed
- **D.** The agent is told in its instructions file never to change pricing documents again under any circumstances

**2.** A solo founder writes "never commit or push" in the standing instructions file their coding agent reads, and treats that as enough protection. Why is it not enough? *Choose one.*

- **A.** The instructions file is read only at the start of each session, so the rule is forgotten partway through a long one
- **B.** The rule is too broad; it should list the exact commands to avoid, such as each form of the commit and push commands
- **C.** Agents tend to ignore negative instructions, so the rule should be written in positive form instead, as "always ask before committing"
- **D.** An instruction is a request the agent usually follows, not a permission it lacks; least access means the tool cannot commit at all

**3.** A founder works in Claude Code; their co-founder prefers Codex. They want both agents to follow the same company rules without keeping two copies in sync. What setup does that best? *Choose one.*

- **A.** Keep the rules in AGENTS.md, which Codex reads, and have CLAUDE.md import it so Claude Code reads the same file
- **B.** Paste the rules into the first message of every session, so both agents always start from the very same text
- **C.** Keep the rules in the README; both agents read the README of any repository before starting any task
- **D.** Keep separate CLAUDE.md and AGENTS.md files, and ask each agent to compare them with the other at the start of every session

**4.** A founder asks their coding agent to grade a one-page investor update out of ten, improve it and grade it again. After three rounds the grade reached 9.5, but the founder's advisor finds a made-up revenue figure in the final version. Which two habits would have prevented this? *Choose two.*

- **A.** Ask the agent to be stricter when it grades, so that it gives lower scores and improves the draft more each round
- **B.** Give the agent the company's financial records at the start, so it has the real figures to work from
- **C.** Ask for the evidence behind each grade, and check every figure against its source before accepting the round
- **D.** Have a second AI from another company review the final draft independently, without seeing the earlier grades

**5.** A founding pair shares one fork. Both partners have their coding agents edit the main branch directly, and twice this week one partner's change overwrote the other's. What is the better way to work? *Choose one.*

- **A.** Each partner works on a branch and opens a pull request inside the fork, and the fork's owner reviews and merges
- **B.** Both agents are told in the instructions file to check the latest version of each file before saving any change
- **C.** Each partner keeps a separate fork and emails the other the files that changed at the end of every working day
- **D.** Only one partner is allowed to use a coding agent, and the other partner writes all of their changes by hand

**6.** A founder's brief to the coding agent says only: "Write our onboarding email." The result is generic. Which revision follows the four-part brief? *Choose one.*

- **A.** Ask the agent to produce ten different versions of the onboarding email, then pick whichever one of them reads the best to the founder
- **B.** State the outcome, the context about the customer, the format and length, and the constraints such as tone and what to avoid
- **C.** Ask the agent to be more creative and less generic, and to write as if it were the company's founder
- **D.** Give the agent a famous company's onboarding email and ask it to rewrite that example for this company

**7.** A founder's coding agent may currently run any command without asking. Which split of permissions best follows least access for building the company's product? *Choose one.*

- **A.** Everything runs alone, but the founder reviews the whole session's transcript carefully at the end of each day
- **B.** Deploys run alone because they are routine, but every file read needs approval: files can hold secrets
- **C.** Tests and builds run alone; installs, deletes and deploys need approval; commits and pushes are not allowed
- **D.** Everything needs approval, so the founder approves every file read and every single test run, one by one

**8.** A founder keeps an API key in a file inside the repository "just for testing" and asks the agent to make sure it is never committed. What is the safest arrangement? *Choose one.*

- **A.** Encode the key in base64 before it is committed, so that nobody who browses the repository can read it at a single glance
- **B.** Keep the key in a git-ignored local file, commit a placeholder example, and use the host's secret store when deployed
- **C.** Ask the agent to remove the key before each commit and to put it back again after each commit is made
- **D.** Commit the key, but in a private repository; only the founding pair can see a private repository anyway

**9.** A founder used to commit after each session. Put these end-of-session actions in the best order: (1) commit with a descriptive message; (2) run the tests and the step's checks; (3) read the diff of every changed file; (4) improve the work in a graded round. *Choose one.*

- **A.** 2, 1, 3, 4
- **B.** 1, 3, 2, 4
- **C.** 4, 2, 3, 1
- **D.** 3, 1, 4, 2

**10.** A founder working alone wants an independent review of the plan their Claude Code session wrote. Which reviewer adds the most independent view? *Choose one.*

- **A.** A new Claude Code session given only the plan, with a brief to find its weakest assumptions first
- **B.** A new Claude Code session given the whole original conversation, so it has every bit of the context the plan had
- **C.** The same Claude Code session, asked to review its own plan again, critically and from the very beginning
- **D.** Codex, or another company's AI, reviewing the plan in a fresh session without the original conversation

**11.** A founder is ready to start step 1 and wants to set up the way the academy works. Which setup matches it? *Choose one.*

- **A.** Fork the repo on GitHub, clone the fork with GitHub Desktop, and open that local folder in Claude Code or Codex
- **B.** Clone the academy's own repo directly, work on its main branch, and send each change back as a pull request
- **C.** Download the repo as a zip, edit it in Claude Code or Codex, and upload changed files through the GitHub website
- **D.** Ask the coding agent to fork, clone and push for you, so the setup and every later commit happen in one place

### Answers

<details>
<summary>Open the answers only after you have answered all eleven</summary>

**1. B.** A diff shows exactly what changed, line by line, and the person who commits has read it, so a silent edit is far less likely to slip through. (A) the summary is the agent's own account, and it can leave out exactly the change that matters; (C) a backup helps after the damage is found; it doesn't help anyone notice the change in the first place; (D) an instruction asks the agent; it doesn't show the founder what changed, and the next unwanted edit may be elsewhere. *Domain 1, The AI-Native Founder's Toolkit (1.1 Working with an AI Teammate Under Human Control).* Re-read: [Key concepts](#key-concepts)

**2. D.** Least access is enforced by permission settings, not by wording; the agent should have no permission to commit or push, so a mistake can't happen. (A) standing instructions stay in the session; the real gap is that an instruction is not a permission; (B) a longer list is still only a request, and the safe fix is to remove the permission itself; (C) rewording still leaves a request, not a permission the tool lacks. *Domain 1, The AI-Native Founder's Toolkit (1.1 Working with an AI Teammate Under Human Control).* Re-read: [Key concepts](#key-concepts)

**3. A.** One file holds the rules and both tools read it: Codex reads AGENTS.md directly and Claude Code through the import in CLAUDE.md. (B) pasting is manual and forgotten on a busy day; a standing file is read every session without anyone remembering; (C) a README is not standing instructions for either tool, and neither reliably reads it before every task; (D) two copies drift, and asking an agent to reconcile them each session is unreliable and wastes context. *Domain 1, The AI-Native Founder's Toolkit (1.1 Working with an AI Teammate Under Human Control).* Re-read: [Key concepts](#key-concepts)

**4. C, D.** A grade is only as good as its evidence; checking figures against sources is the founder's job in every round. An independent reviewer that didn't produce the draft or its grades is more likely to catch an invented figure. (A) strictness changes the number, not whether anyone checked the figures against the records; (B) the records help, but nothing checks that the final draft's figures match them; the grade still rests on the agent's own word. *Domain 1, The AI-Native Founder's Toolkit (1.1 Working with an AI Teammate Under Human Control).* Re-read: [Key concepts](#key-concepts)

**5. A.** Branches keep each partner's work apart, and a reviewed pull request inside their own fork is where changes meet. (B) an instruction can't stop two people editing the same branch at once; branches and reviews do; (C) separate forks with emailed files lose history and review, and conflicts come back worse; (D) the problem is two people on one branch, not the agent; the rule just slows one partner down. *Domain 1, The AI-Native Founder's Toolkit (1.1 Working with an AI Teammate Under Human Control).* Re-read: [Key concepts](#key-concepts)

**6. B.** The four-part brief gives outcome, context, format and constraints in one message, so the agent can do the job without guessing. (A) more guesses from the same thin brief don't add the context the email was missing; (C) adjectives don't tell the agent who the customer is or what the email must achieve; (D) copying another company's email imports their context and voice, not this customer's. *Domain 1, The AI-Native Founder's Toolkit (1.1 Working with an AI Teammate Under Human Control).* Re-read: [Key concepts](#key-concepts)

**7. C.** Least access lets safe, frequent work run freely, asks before anything risky or hard to undo, and leaves commits and pushes to the person. (A) a deploy or a deletion has already happened by the time anyone reads the transcript; (B) this gets it backwards: a deploy publishes to customers and should wait for a person; (D) approving everything trains the founder to click yes without reading, which is worse than a sensible split. *Domain 1, The AI-Native Founder's Toolkit (1.1 Working with an AI Teammate Under Human Control).* Re-read: [Key concepts](#key-concepts)

**8. B.** Secrets stay out of Git by design: a git-ignored local file, a committed example with placeholders, and the host's secret store in production. (A) base64 is an encoding, not encryption; anyone can decode it in a second; (C) a manual step every commit will eventually be missed, and the key then sits in the history; (D) private repositories get forked, shared and leaked; a committed secret stays in the history for good. *Domain 1, The AI-Native Founder's Toolkit (1.1 Working with an AI Teammate Under Human Control).* Re-read: [Key concepts](#key-concepts)

**9. C.** Improve the work first, then prove it with the tests, then read exactly what will be committed, and commit last, so the commit holds checked work. (A) reading the diff after committing is too late to keep an unwanted change out; (B) a commit made first holds untested, unreviewed work, and every later step happens after the fact; (D) committing before improving and testing records work that may still fail its checks. *Domain 1, The AI-Native Founder's Toolkit (1.1 Working with an AI Teammate Under Human Control).* Re-read: [Key concepts](#key-concepts)

**10. D.** A different company's model, in a fresh session, shares the fewest blind spots with the author and isn't anchored on its reasoning. (A) a fresh session helps, but the same model shares the author's blind spots; another company's model shares fewer; (B) giving it the whole conversation hands it the same framing, which defeats the independence; (C) the same session is anchored on the reasoning that produced the plan, so it tends to confirm it. *Domain 1, The AI-Native Founder's Toolkit (1.1 Working with an AI Teammate Under Human Control).* Re-read: [Key concepts](#key-concepts)

**11. A.** Your fork is your own copy, GitHub Desktop does the Git work, and the agent works in the local folder. (B) your work stays in your fork, and nothing goes back to the academy as a pull request; (C) a zip loses the history, the tags and the diff you review before each commit; (D) the founder commits and pushes after reading the diff; the agent never does. *Domain 1, The AI-Native Founder's Toolkit (1.1 Working with an AI Teammate Under Human Control).* Re-read: [What you will build](#what-you-will-build)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the academy repo.

- [ ] Your fork is synced with the academy repo
- [ ] This step's work is committed in `venture/`, with your notes in `step-01-your-founder-workspace/NOTES.md`
- [ ] No secrets, no real person's personal details and no customer data are committed
- [ ] `venture/CLAUDE.md` has the company's working name, two sentences on what it does, and the rules every session follows
- [ ] `venture/docs/decision-log.md` has its first dated decision
- [ ] `venture/founder-bio.md` went through at least one Dr. Gilsdorf round, and `NOTES.md` records the grades and what changed
- [ ] Claude has no permission to commit or push, and `NOTES.md` lists what it may run without asking
- [ ] `NOTES.md` starts with your "Done when" sentence, and records what you did, your Gilsdorf grades with their evidence, and what you would do differently
- [ ] **Practice questions:** your score out of ten and the domains of any misses are in `NOTES.md`, from answering the ten questions on your own before opening the answers
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-01-done` and pushed

## References

- [How the Panaversity team works](https://agentfactory.panaversity.org/claude-and-chatgpt-2/new-way-of-working/how-the-panaversity-team-works/)
- [Claude Code overview](https://code.claude.com/docs/en/overview)
- [Codex app](https://learn.chatgpt.com/docs/app)
- [GitHub Desktop documentation](https://docs.github.com/en/desktop)

---

← [Step 00: Are You Ready? Readiness Check](../step-00-readiness-check/) · [Roadmap](../README.md#roadmap) · [Step 2: How AI Workers Work](../step-02-how-ai-workers-work/) →
