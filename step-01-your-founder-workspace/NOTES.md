# Step 1: Your Founder Workspace — Notes

**Done when:** my `venture/` folder has its `CLAUDE.md`, decision log and founder bio, Claude can't commit or push, and `step-01-done` is pushed to my fork.

**Corrected on 11 December 2026:** every reviewer, grader, checker, auditor and skeptic in these notes was AI: Claude agents that my co-founder (Claude Code) ran, not people. My co-founder added "AI" where the notes didn't say so (11 December 2026, after I said "fix them"). The grader that read my bio "as a qualified accountant" was an AI playing that role, not a real accountant.

## Least access: what Claude may do

Set in `.claude/settings.json` (committed, so the rules travel with my fork):

- **Without asking:** read files (read-only commands such as `ls` and `cat` run freely); edit files; run the file commands `acceptEdits` mode allows inside this folder: `mkdir`, `touch`, `rmdir`, `mv`, `cp` and `sed` ([docs](https://code.claude.com/docs/en/permission-modes#auto-approve-file-edits-with-acceptedits-mode)); run tests (`npm test`, `npm run test`, and `npx vitest`, which can download Vitest without asking if it isn't installed yet: my choice); and look at `git status`, `git diff` and `git log`. The mode allows `rm` too, but my rule below makes it ask.
  - *Update, 31 December 2026:* since step 5, `npm run dev` and `npx cf dev` also run without asking (step 5's notes). But my product's rules (`venture/product/CLAUDE.md`, "Commands") and step 19's notes say to ask me first, because `npm run dev` can call the paid models in live mode. My co-founder asks in chat each time, so nothing has gone wrong. **Mine to choose:** make both ask in `.claude/settings.json`, or say in the product's rules that they may run freely.
- **Must ask me first:** deleting files (`rm`), installing packages (`npm install`, `npm i`), deploying (`wrangler deploy`) and changing secrets (`wrangler secret`).
- **Never:** `git commit`, `git tag` and `git push`, even with options in front, such as `git -C <folder> push`. I commit and push myself. For step 1, I chose the terminal instead of GitHub Desktop: I typed the git commands myself with Claude Code's `!` prefix, which runs a command as me, not as Claude.
- **Tested:** Claude tried commands that change nothing, and Claude Code denied every one. With the first rules: `git commit --dry-run` (2026-12-07) and `git push --dry-run origin main` (2026-12-08). After I added the rules for `git tag` and options in front (2026-12-08): `git tag`, `git tag -l`, `git -C . tag -l`, `git -C . commit --dry-run` and `git -C . push --dry-run origin main`. `git status` still ran.
- **Limits:** a rule matches how a command is typed, so it isn't a wall. A command typed another way, such as `sh -c "git push"`, doesn't match it ([docs](https://code.claude.com/docs/en/permissions#bash-rule-limits)), so Claude Code asks me instead of refusing. Tests are another gap: Claude may edit files and run tests without asking, so a command it writes into a test or an `npm` script, even `git push`, would run without being checked. My rule in `venture/CLAUDE.md` (never commit, tag or push) still applies.
- **My local file:** Git ignores `.claude/settings.local.json`, so it never shows in a diff. Today it lets Claude also run `grep` and three read-only `awk` commands without asking.
- **Bypass and auto mode are off:** `.claude/settings.json` turns off bypass permissions mode (which skips permission prompts) and auto mode (where a classifier approves some commands instead of me) for this project, so nothing on my "ask me first" list runs without my OK (still to confirm in a new session: see "Still open").
- *Update, 11 December 2026:* since 9 December, bypass mode is turned on for some sessions at my request. The line that turns it off is taken out of `.claude/settings.json` for that session and put back before that file is committed (a draft row of 11 December 2026 in the decision log). Auto mode stays off. Deny rules still apply in bypass mode: on 11 December, with bypass mode on, reading, writing and printing a dummy `.env.local` were all refused. The write was refused by the Read rule for `.env.local`: a Read deny rule also covers editing and writing that file. Edit deny rules for the three key files were added the same day.
- **Changed on 11 December 2026** (from the review of steps 0 to 6, after I said "fix them"; my co-founder chose the exact list, a draft row in my decision log for me to confirm). So lines above that say otherwise are out of date:
  - **Ask me first, added:** deleting in other ways (`rm` inside another command, `rimraf`, `rmdir`, `unlink`, `find -delete`), so `rmdir` above now asks; `git rm`, `git clean`, `git reset --hard`, `git restore`, `git checkout`, `git switch`, `git stash` and deleting a branch; every paid run (`npm run worker`, every `npm run eval` script, `promptfoo eval` and `redteam`, `--env-file`); the database scripts and the Neon CLI; more deploy and delete commands for Cloudflare; `gh api`; the Neon and Stripe connectors; and editing the golden answers (`golden/cases.jsonl`).
    - *Update, 31 December 2026:* these rules don't know the product's newer commands. `npm run week:run`, `npm run dev:email` and `npm run dev:pages`, and typing a script's own file (`node scripts/db.ts`, `node jobs/run.ts`, `node jobs/week-run.ts`, `node evals/tool-selection.ts`) run without a prompt, although some of them send emails, call paid models or change the database. My co-founder asks in chat each time. **Mine to approve:** seven more ask rules, listed in `venture/docs/review-steps-00-21.md`.
  - **Never, added:** `git push`, `git commit` and `git tag` anywhere in a command, so `sh -c "git push"` (in "Limits" and in "Not verified" below) is now refused: `sh -c "git tag --list"` was refused that day; `git merge`, `pull`, `rebase`, `cherry-pick`, `revert`, `am` and `update-ref`; `git diff --no-index` and `--output`, which can print or write any file; `gh pr create`, `gh pr merge`, `gh release create` and changing a repo with `gh repo`; reading or printing any key file under its usual names anywhere in my home folder, `printenv` and `env`; and the sign-in folders of Neon, Wrangler, GitHub, Anthropic and Codex, `~/.ssh` and `~/.npmrc`.
  - **Secrets** ("Must ask me first" above) changed in step 5: Claude may never put a secret (`wrangler secret put`, `cf workers secrets update`); I run those myself in my own Terminal window. Other secret commands ask.
  - **My local file** now allows much more than `grep` and `awk`: `python3`, `node -e`, every `git` and `npm run` command, `npx wrangler`, `npx cf`, `echo`, `cd`, and reading my home folder. The project's rules win over it (deny first, then ask, then allow), but a command no project rule names runs without asking. Trimming it is mine to do.
  - **Not tried:** the ask rules, because trying one opens a prompt. Claude Code's docs say they still ask in bypass mode.
- **Key files:** Claude can't open `.env` or `.dev.vars`, in any folder. Claude added these deny rules on 2026-12-08, before step 2 brings my first key. Tested on files that don't exist yet, so nothing could leak: Claude's Read tool, `cat` and `grep` were all denied, and `.env.example` stayed readable. Limit: a search over a whole folder, such as `grep -r`, names only the folder, so the rule can't see a key file inside it; `venture/CLAUDE.md` tells Claude to leave those files out of every search.

## What I did

- Set least access for Claude Code in `.claude/settings.json` (above).
- Created the company folder: `venture/CLAUDE.md` (37 lines), `venture/AGENTS.md`, `venture/docs/decision-log.md` with its first dated decision, and `venture/evidence/`.
- An independent AI review (three AI reviewers, each checked by an AI skeptic) confirmed two problems in the first draft of `venture/CLAUDE.md`, both now fixed: the academy's privacy rule "no company name without written permission" was missing, and paths were written from two different starting folders (now all from the repo root). Also made clear that my founder bio holds only what I choose to share, and never my contact details.
- Held the co-founder interview: ten questions, one at a time, about the problem, who has it, why me, what I don't know yet and what scares me. My five-line summary, my bar for "useful" and the three biggest unknowns are in `venture/docs/decision-log.md`.

## My four-part brief for the founder bio

I built it by choosing an answer for each part, then took Claude's suggestion to rewrite the Outcome. Claude said the Outcome was the weakest part: it had no "Done when" test, and it didn't match the reader.

- **Outcome:** Show an accountant why they can trust me to build Ledger Desk with them. Done when an accountant who reads it knows what I bring, what I haven't done yet, and what I'd ask of them.
- **Context:** the reader is a qualified accountant I hope will check and sign Ledger Desk's rules.
- **Format:** one page, 4 to 5 sections, in `venture/founder-bio.md`.
- **Constraints:** no contact details; plain, simple English. The academy adds: never invent an achievement, and be honest about what I haven't done yet.

## Dr. Gilsdorf grades for my founder bio

Two independent AI graders (Claude agents my co-founder ran) scored each version out of 10. One played a qualified accountant reading it: an AI in that role, not a real accountant. The other graded it as the academy's step 1 grader. The scores below are averages of the two. A claim about me that my answers don't support counts as a failed check, whatever the grade.

*Corrected on 11 December 2026: this paragraph said only that one grader "read it as a qualified accountant", which could be read as a real accountant's review. No real accountant gave these grades: both graders were AI.*

| Version | Clear | Specific | Honest | Unsupported claims |
| --- | --- | --- | --- | --- |
| Draft | 8 | 7 | 8 | 3 |
| Round 1 | 8 | 7.5 | 8.5 | 0 |
| Round 2 | 8 | 8 | 9 | 0 |
| Round 3 | 8 | 8 | 8 | 1 |
| Round 4, first version (my choice, after the round limit) | 8 | 8 | 9 | 4 |
| Round 4, final version | **8** | **8** | **9** | **0** |

**Evidence behind the grades (round 3):**
- **Clear:** short, plain sentences, with most jargon explained in place ("An AI worker (a program that uses AI to do a job)"). Points lost: "commit and push" is not explained for an accountant, and the tech experience line is a long list.
- **Specific:** concrete details about the plan, the receipt photo, WhatsApp, the signed rules and their versions, and my hours. Points lost: "Who I am" is only two sentences, and "later in the academy" is vaguer than it could be.
- **Honest:** the gaps have their own section, and the market belief is called untested. Points lost: the tech experience line claimed more than my answers, and "How I plan to build it" (a plan) sits under "What I bring".

**What changed:**
- **Round 1:** removed three claims my answers didn't support, explained jargon (DevOps, QA, AI worker), gathered every gap into "What I haven't done yet", and matched the ask to the accountant's real role: write down or check the rules, and sign them before any customer relies on them.
- **Round 2:** explained "AI worker" before its first use, moved the plan for signed rules and their versions into "Why Ledger Desk", and tied each ask to the work it protects.
- **Round 3:** cut the bio to under 500 words, explained the academy the first time it appears, and moved my possible switch to another idea into "What I haven't done yet", with a line saying the accountant should know before signing any rules.
- **After round 3 (a failed check, not a new round):** round 3 brought back an over-claim. It said I had 2 to 5 years in *every* area, joined with "and". I fixed only that line, so it now matches my answers: 2 to 5 years in tech overall, across three areas. I also corrected "near the end of the academy" to "after the academy's 50 main steps", to match when I may switch. Two more independent AI checkers then tested every sentence against my answers. Both passed it, with no unsupported claim and no inaccuracy. That version was not re-graded.
- **Round 4 (my choice, after the round limit):** I chose to fix the three gaps left after round 3. "Who I am" now says I work in tech and names the academy; the plan for signed rules and their versions moved out of "What I bring"; and "commit and push" became plain words. The first check found four lines that said more than my answers. Two of them came from Claude's own wording in this round: "It suggests changes" made Claude Code's part sound smaller than it is (it writes the code), and "so we can meet in the working day" assumed when the accountant is free. The other two: the DevOps explanation read like a description of my own work, and "such as Claude or ChatGPT" hinted at other apps. I fixed only those four lines. The final check passed: two independent AI checkers and both AI graders found no unsupported claim and no inaccuracy.

**Evidence behind the final grades (round 4):**
- **Clear (8):** short, plain sentences with jargon explained ("DevOps means putting software online and keeping it running", "QA means testing software"). Points lost: "GitHub" and "AI-native company" are not explained, the tech experience line and the channel sentence are dense, and at about 480 words it is a little over the ideal of 450.
- **Specific (8):** concrete details, such as the receipt photo, each answer showing the signed rule and its version, my hours, and asks tied to real work. Points lost: "later in the academy" could name step 11, and it doesn't say why business hours matter to the reader.
- **Honest (9):** a whole section on gaps, the market belief called untested, and a warning that I may switch ideas "before you agree to sign any rules". Point lost: the product paragraph uses "will" for a design that is still only planned.

**Open gaps (each area is still below 9.5, so they are recorded here, as the method allows):**
- Explain "GitHub" and "AI-native company" in plain words, and split the dense tech experience and channel sentences.
- Say that interviews start at step 12, and that business hours are when café owners work.
  - *Update, 11 December 2026:* step 7 chose small house builders, not café owners, so this gap now reads: when builders work.
- Make the product paragraph read clearly as a plan, and cut about 30 words.

## End-of-step check

I ran the academy's end-of-step prompt. One AI auditor went through the step's tests and checklist item by item, three AI graders scored the whole step, and an AI skeptic checked every fix they proposed before Claude made it. All of them were Claude agents, not people.

| Round | Correctness | Safety and privacy | Clarity |
| --- | --- | --- | --- |
| 1 (before fixes) | 6.5 | 7.5 | 7.5 |
| 2 (after round 1's fixes) | 7 | 8 | 8 |

The last Dr. Gilsdorf round, in the academy's words: correctness 7/10, safety and privacy 8/10, clarity 8/10.

**What changed after round 1:**
- The academy added a new step 31, so I updated the step numbers: the plugin is now step 40, and the main path has 51 steps (in `venture/CLAUDE.md`, my bio and my decision log). My Step 00 notes still say 50 steps, and that no setting blocked `git push`. Both were true that day, so they stay as they were (since 11 December 2026 each has an update line under it).
- My choice: Claude Code now also denies `git tag`, and `git commit`, `git push` and `git tag` with options in front; and bypass permissions mode is off. The tests are under "Least access" above.
- My notes now say how I committed step 1 (in the terminal), record the push test and the rules' limits, and say what my local settings file allows.
- One open gap for the bio now says interviews start at step 12, not step 11.

**What changed after round 2:**
- My choices: auto mode is off too; `npx vitest` stays allowed, even though it can download Vitest without asking; my notes now list every command Claude may run without asking; `venture/CLAUDE.md` now says I read every change myself, not "in GitHub Desktop", because I use the terminal; and my bio now says café owners, not shop owners, to match my co-founder interview.
- My notes now link the docs for the rules' limits, name the test gap, say why my Step 00 notes still say 50 steps (they have update lines since 11 December 2026), and split the long "Tested" line.

**Still open (each area is below 9.5, so the gaps are recorded here, as the method allows):**
- Only I can do these: read every line of the diff (testing target 1), and write "What I would do differently" and my reflection. The tag and the push come last, when I decide.
- **Done (2026-12-08):** I answered the practice questions (above). My commits now show my private GitHub address, not my personal email, and GitHub blocks any push that would expose it.
- Mostly closed (2026-12-08): Claude can no longer open `.env` or `.dev.vars`, even with `cat` or `grep` (see "Key files" above). Still open: a search over a whole folder could include them.
- Not verified: that bypass and auto mode are really blocked, and that `sh -c "git push"` isn't denied (testing it could push). *Closed on 11 December 2026: it is denied now (see "Changed on 11 December 2026").* After I turned auto mode off (2026-12-08), Claude Code still told Claude that this session was in auto mode; later that day it said the session had left auto mode. To check that a new session starts without it: when step 2 starts. My deny rules held when tested in this same session.

## What I would do differently

## Practice questions

**Score: 4 out of 10** (2026-12-08). I answered on my own. Claude showed each question as written and checked my answers against the answer key, with no hints. For Q5 and Q7 I first asked Claude to choose; it refused, and I then answered them myself.

Practice: 4 of 10 (8 December 2026)
Missed: 1, 2, 4, 7, 9, 10 (all Domain 1, 1.1, re-read Key concepts)

- **Right:** 3, 5, 6 and 8.
- **Missed:** 1 (I wrote my own answer instead of choosing one; the key is B, read the diff before committing); 2 (key D: an instruction is a request, not a missing permission); 4 (I chose all four; the key is C and D); 7 (key C: tests run alone, risky steps ask, commits and pushes aren't allowed); 9 (key C: improve, test, read the diff, then commit); 10 (key D: another company's AI, in a fresh session).
- **Domain of my misses:** all six are Domain 1, The AI-Native Founder's Toolkit (objective 1.1, Working with an AI Teammate Under Human Control). To re-read: this step's Key concepts section.
- **Changed since (9 December 2026):** the academy added question 11. The right answers to questions 1 to 10 are the same, so my score is for those ten. Some of their wording changed, but not their right answers. Question 11 is still mine to answer.

## Reflection

- **What I learned:**
- **What was hard, and how I got past it:**
- **What I will learn next on my own:**
