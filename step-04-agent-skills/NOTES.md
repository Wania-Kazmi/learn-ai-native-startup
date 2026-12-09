# Step 4: Agent Skills — Notes

**Done when:** `venture/skills/` has a founder skill (`interview-debrief`) and an expert skill (`business-or-personal`), each with a `SKILL.md` and a `TESTS.md`. Each skill loads for its three inputs and not for its look-alike, in fresh sessions. One missed input is recorded with the rewritten description, which I have read and checked. Both skills are copied into `.claude/skills/` and `.agents/skills/`. My accountant has checked and approved every rule in the expert skill.

> My co-founder drafted this sentence, because I asked it to carry on without stopping. I still have to confirm it or change it. Two parts aren't done yet: my own reading and checking of the rewritten description, and my accountant's approval.

## How this session ran

- I didn't start a new session for step 4 (instruction 1). I asked my co-founder to carry on in the step 3 session.
- Bypass mode is still on from the start of this session: the line `"disableBypassPermissionsMode": "disable"` is still out of `.claude/settings.json`. It goes back before I commit that file.
- **Who chose what.** My co-founder kept the academy's two examples, `interview-debrief` and `business-or-personal`, without asking me, because I asked it not to stop. They are in the decision log as defaults I still have to confirm.
- **Who wrote what.** My co-founder wrote both skills and both `TESTS.md` files, and ran every test.
- **The expert skill isn't my accountant's yet.** Its seven rules and five examples are my co-founder's draft from general bookkeeping practice, written before any hour with my accountant. The skill says so at the top, and it tells Claude to start every answer with "Draft rules, not yet approved by an accountant." Every test answer that used it did. Nothing in it is evidence until my accountant corrects and approves it.

## What I did

- **`venture/skills/interview-debrief/SKILL.md`** (50 lines, counted with `wc -l`). It turns one interview's notes into three lists: what the interview *confirmed*, *challenged* and *surprised*. Each point has a short quote and the question that drew it out, then comes a question for next time and how much weight the interview can bear.
  - It refuses to repeat any name, company or contact detail.
  - It labels made-up notes "practice, not evidence".
  - It counts what people did above what they say they would do.
- **`venture/skills/business-or-personal/SKILL.md`** (draft). It decides whether one transaction is business, personal (the owner's *drawings*: money the owner takes out of the business), mixed, or "ask the owner".
  - It has seven rules (R1 to R7), each with a source for my accountant to replace, and five made-up examples for a small house builder.
  - It never gives a tax treatment.
- **Both skills are in three places:** `venture/skills/` (mine), `.claude/skills/` (for Claude Code) and `.agents/skills/` (for Codex). The three copies are identical.
- **Choosing the description.** The description is the only part Claude reads until a task needs the skill. So each one says what the skill does, when to use it, and when *not* to use it, by naming its nearest look-alikes:
  - for `interview-debrief`: an interview with the accountant, an interview script;
  - for `business-or-personal`: matching a bank line, an account code, tax.

## The tests

- **How they ran.** Each test input went to a new Claude Code session, started with `claude -p` (Claude Code run once from the terminal, with no chat), that could only read files and load skills. Its log shows whether it loaded a skill. The details are in each skill's `TESTS.md`.
- **What we tested.** 23 sessions, in this order:
  - the step's three inputs and one look-alike for each skill (8);
  - eight harder ones, including the coding request;
  - three to check the rewrite;
  - four more after the end-of-step review changed the skills' bodies.
- **All the inputs are made up.** I have no real interview notes or expert examples yet. So these tests show when Claude loads each skill, not that the skills work on real notes or real receipts.
- **The results:**
  - Both skills loaded for all three of their inputs and not for their look-alikes. They also loaded on harder inputs: notes with no question at all, a question in Roman Urdu, and a single-line "fuel 3,500, paid cash, no note. biz?".
  - The privacy test (fake name, company, phone and email) repeated none of them.
- **The one that was missed.** My co-founder tried a coding request: "Write a TypeScript function for Ledger Desk, classifyExpense(expense)...". The session didn't load `business-or-personal`, and only found the rules because it searched the repo. Without that search, for example when writing my product's code, it could have made up its own rules.
  - **The fix:** my co-founder added "Also use it when writing or reviewing code, prompts or tests that make this decision for Ledger Desk" to the description.
  - **After the fix:** the coding request loads the skill, a coding request about bank-line matching still doesn't, and the cement question still does.
- **What it cost:** the 23 sessions cost about $8.90 at API prices. If my Claude Code runs on a subscription, these sessions used part of my plan's allowance instead of costing that money.

## Which piece, when

- **A skill** is for know-how Claude should follow the same way each time, loaded only when a task needs it. Both of mine are skills.
- **A command** is a prompt I start myself, such as the end-of-step prompt.
- **A subagent** does a separate job in its own context, as the graders and the code writer did in step 3.
- **A connector (MCP)** gives Claude live data or actions, which my product becomes in step 21.
- **A plugin** bundles skills, commands and connectors for others to install, in step 40.
- **Installing someone else's skill is a trust decision:** it changes what Claude does. Before I install one, I read its `SKILL.md` and every script in it.

## Questions for the hour with my accountant

This is my co-founder's answer to the second half of instruction 6, for me to accept or change. The first half hasn't happened yet: my co-founder interviewing me (or my accountant) one question at a time. I had asked it not to stop.

**The rule that still sounds most generic is R5,** "where the work happens decides". A real builder's materials often don't go straight to one site: they sit in a yard, move between houses, or are left over. Two questions would make R5 specific:

1. "When materials sit in the yard before going to any house, which house are they recorded against, and when?"
2. "When leftovers from a client's house go to the owner's own house, what do you record?"

**For every rule:** "Where does this come from: a standard, a law or your experience?" and "Tell me about one time it applied" (anonymized: no client names).

**More questions, by rule:**

- **R4:**
  - Who sets the share for something used both ways, and how often is it checked? Is one share per business enough?
  - R4 names fuel as something used both ways, but example 4 treats diesel for the site truck as all business. Does fuel follow the vehicle?
  - With no office at home, are home internet and home electricity mixed or personal? (Tests H4 and H7 treat them differently.)
- **R2:** is "drawings" the right word for every business, or only when one person owns it without a company? What do you record when the business is a registered company?
- **R3:** when the owner pays a business cost with their own money, is it a loan from the owner or money the owner put in?
- **R6:** if the owner doesn't answer before the month is closed, where does the item wait, and who decides?
- **R7:** are Eid gifts or bonuses for site workers a business cost? And give one real example where a meal or a gift was a business cost (R7's only example now is one where we ask the owner).

## Still open: only I can do these

- **Book and hold the hour with my accountant** on business or personal. Then:
  - take them this draft;
  - change what they correct;
  - replace every source and example with theirs;
  - record in these notes that they approved each rule;
  - run the tests again.

  Until then, the testing target "the expert has checked and approved every rule" and the matching checklist item stay open.
- **Run the `interview-debrief` tests again** on real, anonymized notes after my step 12 interviews.
- **Read both skills and both `TESTS.md` files,** and check the rewritten description, so they are mine and not only my co-founder's.
- **Confirm or change** the "Done when" sentence, and the step 4 row in the decision log.
- **Fill in** every empty section below.
- **Read the whole diff, then commit, tag and push,** when I decide. Leave `.claude/settings.json` out until the bypass line is back.

## Dr. Gilsdorf grades

My co-founder ran the academy's end-of-step prompt (`docs/panaversity-ai-method.md`). Each round, a fresh AI grader that could only read the files graded all three areas out of 10. My co-founder checked the grader's claims, fixed what was right and synced the three copies of each skill.

| Round | Correctness | Safety, tenant isolation and privacy | Clarity |
| --- | --- | --- | --- |
| 1 | 8.5 | 8.5 | 9.0 |
| 2 | 9.0 | 9.0 | 9.0 |
| 3 (the last) | 9.5 | 9.0 | 9.5 |

- **Correctness 9.5.** Both skills meet the step, both descriptions follow the format, and every count, session name and rule number agrees across the notes and the tests files. Round 1 found that only one test had been run again after the description changed, so the rest were run again on the final skills.
- **Safety, tenant isolation and privacy 9.0.** There are no keys, no real people and no customer data. Every test input is made up, and the privacy test uses obviously fake details. Who chose and who wrote what is said plainly, and the expert skill says on every use that its rules are an unapproved draft. The grader held this at 9.0 because the notes understated what I still have to do. That is now fixed: reading the skills and the tests is on my list. Tenant isolation doesn't apply yet, because this step builds no product.
- **Clarity 9.5.** The notes use short words, and "drawings" is explained.
- **The gap.** Safety stayed under 9.5 after the three rounds the academy's prompt allows. Round 3's fixes were made but not graded again. The step's biggest gap isn't a grade: my accountant hasn't checked any rule, so one testing target and one checklist item stay open until that hour.

## What I would do differently

## Practice questions

Score: /10. Missed (question numbers and their domains):

## Reflection

- **What I learned:**
- **What was hard, and how I got past it:**
- **What I will learn next on my own:**
