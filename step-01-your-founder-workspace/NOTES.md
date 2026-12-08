# Step 1: Your Founder Workspace — Notes

**Done when:** my `venture/` folder has its `CLAUDE.md`, decision log and founder bio, Claude can't commit or push, and `step-01-done` is pushed to my fork.

## Least access: what Claude may do

Set in `.claude/settings.json` (committed, so the rules travel with my fork):

- **Without asking:** read files, edit files (`acceptEdits` mode), run tests (`npm test`, `npm run test`, `npx vitest`), and look at `git status`, `git diff` and `git log`.
- **Must ask me first:** deleting files (`rm`), installing packages (`npm install`, `npm i`), deploying (`wrangler deploy`) and changing secrets (`wrangler secret`).
- **Never:** `git commit` and `git push`. I commit and push myself in GitHub Desktop.
- **Tested:** Claude tried `git commit --dry-run` (which saves nothing) and Claude Code denied it.
- I work without bypass permissions mode in this academy, so the "ask first" rules apply.

## What I did

- Set least access for Claude Code in `.claude/settings.json` (above).
- Created the company folder: `venture/CLAUDE.md` (37 lines), `venture/AGENTS.md`, `venture/docs/decision-log.md` with its first dated decision, and `venture/evidence/`.
- An independent review (three reviewers, each checked by a skeptic) confirmed two problems in the first draft of `venture/CLAUDE.md`, both now fixed: the academy's privacy rule "no company name without written permission" was missing, and paths were written from two different starting folders (now all from the repo root). Also made clear that my founder bio holds only what I choose to share, and never my contact details.
- Held the co-founder interview: ten questions, one at a time, about the problem, who has it, why me, what I don't know yet and what scares me. My five-line summary, my bar for "useful" and the three biggest unknowns are in `venture/docs/decision-log.md`.

## My four-part brief for the founder bio

I built it by choosing an answer for each part, then took Claude's suggestion to rewrite the Outcome. Claude said the Outcome was the weakest part: it had no "Done when" test, and it didn't match the reader.

- **Outcome:** Show an accountant why they can trust me to build Ledger Desk with them. Done when an accountant who reads it knows what I bring, what I haven't done yet, and what I'd ask of them.
- **Context:** the reader is a qualified accountant I hope will check and sign Ledger Desk's rules.
- **Format:** one page, 4 to 5 sections, in `venture/founder-bio.md`.
- **Constraints:** no contact details; plain, simple English. The academy adds: never invent an achievement, and be honest about what I haven't done yet.

## Dr. Gilsdorf grades for my founder bio

Two independent graders scored each version out of 10. One read it as a qualified accountant; the other graded it as the academy's step 1 grader. The scores below are averages of the two. A claim about me that my answers don't support counts as a failed check, whatever the grade.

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
- **After round 3 (a failed check, not a new round):** round 3 brought back an over-claim. It said I had 2 to 5 years in *every* area, joined with "and". I fixed only that line, so it now matches my answers: 2 to 5 years in tech overall, across three areas. I also corrected "near the end of the academy" to "after the academy's 50 main steps", to match when I may switch. Two more independent checkers then tested every sentence against my answers. Both passed it, with no unsupported claim and no inaccuracy. That version was not re-graded.
- **Round 4 (my choice, after the round limit):** I chose to fix the three gaps left after round 3. "Who I am" now says I work in tech and names the academy; the plan for signed rules and their versions moved out of "What I bring"; and "commit and push" became plain words. The first check found four lines that said more than my answers. Two of them came from Claude's own wording in this round: "It suggests changes" made Claude Code's part sound smaller than it is (it writes the code), and "so we can meet in the working day" assumed when the accountant is free. The other two: the DevOps explanation read like a description of my own work, and "such as Claude or ChatGPT" hinted at other apps. I fixed only those four lines. The final check passed: two independent checkers and both graders found no unsupported claim and no inaccuracy.

**Evidence behind the final grades (round 4):**
- **Clear (8):** short, plain sentences with jargon explained ("DevOps means putting software online and keeping it running", "QA means testing software"). Points lost: "GitHub" and "AI-native company" are not explained, the tech experience line and the channel sentence are dense, and at about 480 words it is a little over the ideal of 450.
- **Specific (8):** concrete details, such as the receipt photo, each answer showing the signed rule and its version, my hours, and asks tied to real work. Points lost: "later in the academy" could name step 11, and it doesn't say why business hours matter to the reader.
- **Honest (9):** a whole section on gaps, the market belief called untested, and a warning that I may switch ideas "before you agree to sign any rules". Point lost: the product paragraph uses "will" for a design that is still only planned.

**Open gaps (each area is still below 9.5, so they are recorded here, as the method allows):**
- Explain "GitHub" and "AI-native company" in plain words, and split the dense tech experience and channel sentences.
- Say that interviews start at step 11, and that business hours are when shop owners work.
- Make the product paragraph read clearly as a plan, and cut about 30 words.

## What I would do differently

## Practice questions

## Reflection

- **What I learned:**
- **What was hard, and how I got past it:**
- **What I will learn next on my own:**
