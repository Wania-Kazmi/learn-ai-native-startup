# Step 00: Readiness Check — Notes

**Done when:** my four founder checks are answered, I know whether I start at step 1 or step 7, and my `step-00-done` tag is pushed to my fork.

## Session setup

- Fork cloned and opened in Claude Code. The fork was in sync with `panaversity/learn-ai-native-startup` when this step started.
- Claude Code never commits or pushes; I review, commit and push in GitHub Desktop.
  - **Update (11 December 2026):** since step 1, I commit and push in the terminal, not in GitHub Desktop. I type each git command in Claude Code with the `!` prefix, which runs it as me, not as Claude.
- Pushes go only to my own fork (`origin`). The Panaversity remote (`upstream`) is fetch-only on my computer (push URL set to `no_push`), so nothing can be pushed to it.
- Claude's `git push` is not blocked by a permission setting. Only the rule in `AGENTS.md` stops it (my choice, made in Step 00).
  - **Update (11 December 2026):** no longer true. Since step 1, four deny rules in `.claude/settings.json` block Claude's `git push`: `git push`, `git push *`, `git * push` and `git * push *`. They catch a push with or without more words after it, and with options in front, such as `git -C <folder> push`. Rules of the same kind block `git commit` and `git tag`. Claude Code refused a `git push --dry-run` test on 8 December 2026. Since 11 December 2026, three more deny rules with stars on both sides (`*git push*`, `*git commit*` and `*git tag*`) also catch these commands inside another one, such as `sh -c "git push"`: that day Claude Code refused `sh -c "git tag --list"`, a test that couldn't push anything. A rule still only matches how a command is typed, so a push hidden in a script file, an `npm` script or a test isn't caught (step 1's notes, "Limits"). The rule in `AGENTS.md` still applies too.
- **The academy's two skills, 31 December 2026:** the academy's newest step 0 also asks that work-checker and practice-questions pass their self-tests. They come with the next sync of my fork, so my co-founder ran the academy's newest copies outside the repo. practice-questions: 41 of 41 pass. work-checker: 44 of 45, with Git hidden from it, because its self-test makes commits in a throwaway folder and my co-founder never commits. The one that fails needs Git (it has to see that a made-up key file is git-ignored). **Still mine:** after the sync, run both once in my own session, with Git, and write the results here.

## The four founder checks

### A. Time for real people

- **Hours each week:** more than 20, so about six to eight months of work, plus the time real people take.
- **Hours in my customers' working day:** weekdays, during working hours, so I can reach shop owners and accountants for interviews (steps 11, 12, 14 and 26).

### B. Accounts and money

- **Computer:** yes, one I can install software on.
- **AI tool:** Claude Code (my main tool).
- **GitHub account:** yes, with my fork in my personal account.
- **Monthly budget for the company:** $100 a month. In steps 2 and 5 I set the spending limits on my model provider and cloud accounts to stay inside it.
- *Update, 11 December 2026:* the line above says more than is confirmed. My Claude Console spending limit hasn't been confirmed yet (only I can see the Console), and step 5 set no Cloudflare billing alert (its notes explain why a free account can't). The review of steps 0 to 6 lists both.

### C. Your venture

- **The venture:** Ledger Desk, the academy's default venture, through all 50 steps.
- **The work it does, and for whom:** Ledger Desk keeps the accounting books for small businesses and retailers, records each expense an owner sends with a photo of the receipt, and closes the books every month. Owners and managers talk to it on WhatsApp or inside Claude and ChatGPT, and ask it questions answered from their own books.
- *Update, 11 December 2026:* in step 7 I chose small house builders as my first customers, not small businesses and retailers in general (`venture/docs/vertical-decision.md`).
- **Why:** I learn the whole path on a worked example first. After step 50 I can make a Domain Switch Fork and rewrite it for my own idea, keeping the core and redoing the evidence with real people.
- **Update (11 December 2026):** the academy now has 51 steps, not 50: it added a new step 31. So "The venture" and "Why" above now mean all 51 steps, and a Domain Switch Fork after step 51.

### D. Your partner or committed expert

- **My role:** builder. I direct Claude Code to build, test and deploy the product.
- **Expert:** a qualified accountant, not found yet. Until then Claude Code plays the domain expert, teaching me bookkeeping and drafting rules. Those drafts are not evidence: a qualified accountant must check and sign the rules customers rely on (by step 8).
- **Solo or pair:** solo.
- **To do:** start looking for a qualified accountant now, so one is ready before step 8.
- **Update (11 December 2026):** a qualified accountant has said yes to help, by word only. Nothing is signed yet, and I still need their yes in writing. Until they check and sign a rule, Claude Code's rules stay drafts.

## The seven toolkit tests

### 1. Direct Claude Code or Codex from a spec and failure tests

Not taken. I do the Founder's Toolkit, where step 3 teaches this.

### 2. Read a short TypeScript file

Not taken. I do the Founder's Toolkit, where step 3 teaches this.

### 3. Branch, commit and push in GitHub Desktop

Not taken. I do the Founder's Toolkit, where step 1 teaches this.

### 4. Deploy a Worker that reads a Neon table

Not taken. I do the Founder's Toolkit, where step 5 teaches this.

### 5. Explain an agent loop, a tool and an MCP server

Not taken. I do the Founder's Toolkit, where step 2 teaches this.

### 6. Write an Agent Skill that Claude picks at the right time

Not taken. I do the Founder's Toolkit, where step 4 teaches this.

### 7. Build a golden set and price a model call

Not taken. I do the Founder's Toolkit, where step 6 teaches this.

## Result

**I start at step 1**, the Founder's Toolkit (steps 1 to 6). I chose not to take the toolkit tests, so I learn each skill from the start.

## Reflection

- **What I learned:**
- **What was hard, and how I got past it:**
- **What I will learn next on my own:**
