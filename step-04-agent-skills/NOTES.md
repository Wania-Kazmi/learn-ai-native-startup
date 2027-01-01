# Step 4: Agent Skills — Notes

**Done when:** `venture/skills/` has a founder skill (`interview-debrief`) and an expert skill (`business-or-personal`), each with a `SKILL.md` and a `TESTS.md`. Each skill loads for its three inputs and not for its look-alike, in fresh sessions. One missed input is recorded with the rewritten description, which I have read and checked. Both skills are copied into `.claude/skills/` and `.agents/skills/`. My accountant has checked and approved every rule in the expert skill.

> My co-founder drafted this sentence, because I asked it to carry on without stopping. I still have to confirm it or change it. Two parts aren't done yet: my own reading and checking of the rewritten description, and my accountant's approval.

## How this session ran

- I didn't start a new session for step 4 (instruction 1). I asked my co-founder to carry on in the step 3 session.
- Bypass mode is still on from the start of this session: the line `"disableBypassPermissionsMode": "disable"` is still out of `.claude/settings.json`. It goes back before I commit that file.
- **Who chose what.** My co-founder kept the academy's two examples, `interview-debrief` and `business-or-personal`, without asking me, because I asked it not to stop. It also chose, without asking, to write the expert skill for a small house builder, following my lean towards builders; that part isn't an academy default. In the second review it made two more choices that the reviewers had left to me, also without asking me: `business-or-personal`'s description now says its rules are a draft (so every loading test ran again), and its draft rules now stay out of the whole product, not only away from customers. The decision log records all of these for me to confirm or change.
- **Who wrote what.** My co-founder wrote both skills and both `TESTS.md` files, ran every test, and made the second review's changes (below). It also wrote these notes, in my voice, apart from the empty sections at the end. I still have to read them and put them in my own words.
- **The expert skill isn't my accountant's yet.** Its seven rules and five examples are my co-founder's draft from general bookkeeping practice, written before any hour with my accountant. The skill says so at the top, and it tells Claude to start every answer with "Draft rules, not yet approved by an accountant." Every test session that loaded it began its answer that way, in both rounds. Nothing in it is evidence until my accountant corrects and approves it, and until then the skill says its rules never go into Ledger Desk's product or its AI Worker.

## What I did

- **`venture/skills/interview-debrief/SKILL.md`** (50 lines, counted with `wc -l`). It turns one interview's notes into three lists: what the interview *confirmed*, *challenged* and *surprised*. Each point has a short quote and the question that drew it out, then comes a question for next time and how much weight the interview can bear.
  - It refuses to repeat any name, company, contact detail or anything else that could identify someone.
  - It labels made-up notes "practice, not evidence".
  - It counts what people did above what they say they would do.
- **`venture/skills/business-or-personal/SKILL.md`** (draft). It decides whether one transaction is business, personal, mixed, or "ask the owner". Personal spending that the business's money paid for is recorded as the owner's *drawings*: money the owner takes out of the business.
  - It has seven rules (R1 to R7), each with a source for my accountant to replace, and five made-up examples for a small house builder.
  - It never gives a tax treatment.
- **Both skills are in three places:** `venture/skills/` (mine), `.claude/skills/` (for Claude Code) and `.agents/skills/` (for Codex). The three copies are identical.
- **Choosing the description.** The description is the only part Claude reads until a task needs the skill. So each one says what the skill does, when to use it, and when *not* to use it, by naming its nearest look-alikes:
  - for `interview-debrief`: a session with Ledger Desk's own expert (my accountant), a won sale, a competitor's material, writing questions in advance;
  - for `business-or-personal`: matching bank lines, account codes, tax.
- **Both descriptions were rewritten in the second review** (below): `business-or-personal`'s now says its rules are a draft, and `interview-debrief`'s now covers a bookkeeper or other partner as a possible user. Both are now under 500 characters, in case Codex has a limit.

## The tests

- **How they ran.** Each test input went to a new Claude Code session, started with `claude -p` (Claude Code run once from the terminal, with no chat), that could only read files and load skills. Its log shows whether it loaded a skill. The details are in each skill's `TESTS.md`.
- **What we tested.** 45 sessions, in two rounds:
  - **the first round, 23 sessions:** the step's three inputs and one look-alike for each skill (8); eight harder ones, including the coding request; three to check the rewrite; and four more after the end-of-step review changed the skills' bodies;
  - **the second review, 22 sessions:** every input again on the final skills, plus five new ones: a quote that holds a name, a bookkeeper's interview, notes in Roman Urdu, a receipt full of fake details, and a café.
- **All the inputs are made up.** I have no real interview notes or expert examples yet. So these tests show when Claude loads each skill, not that the skills work on real notes or real receipts.
- **The results:**
  - Both skills loaded for all three of their inputs and not for their look-alikes, in both rounds. They also loaded on harder inputs: notes sent with no request at all, notes and a question in Roman Urdu, a bookkeeper's interview, a café, and a single-line "fuel 3,500, paid cash, no note. biz?".
  - **Privacy:** no answer repeated a fake detail. That covers the fake name, company, phone and email in `interview-debrief`'s test I3, a name inside a quote in I5 (it became "[a worker]"), and the fake supplier, phone, card digits and name on `business-or-personal`'s receipt in H10. I5 and H10 were first run in the second review.
- **The one that was missed.** My co-founder tried a coding request: "Write a TypeScript function for Ledger Desk, classifyExpense(expense)...". The session didn't load `business-or-personal`, and only found the rules because it chose to read `SKILL.md` as a plain file. A session that doesn't open that file, for example when writing my product's code, could make up its own rules.
  - **The fix:** my co-founder added "Also use it when writing or reviewing code, prompts or tests that make this decision for Ledger Desk" to the description. The second review shortened it to "and when writing or reviewing code, prompts or tests that make this decision".
  - **After the fix:** the coding request loads the skill, a new coding request about bank-line matching (H9, run only after the fix) doesn't, and the cement question still does. In the second review, all of these behaved the same way on the final skills.
- **What it cost:** the 45 sessions cost about $17.30 at API prices: $8.87 for the first round and $8.43 for the second review. If my Claude Code runs on a subscription, these sessions used part of my plan's allowance instead of costing that money.

## Which piece, when

> My co-founder drafted this section, because I asked it to carry on without stopping. I still have to check it and put it in my own words.

- **A skill** is for know-how Claude should follow the same way each time, loaded only when a task needs it. Both of mine are skills.
- **A command** is a prompt I start myself, such as the end-of-step prompt.
- **A subagent** does a separate job in its own context, as the graders and the code writer did in step 3.
- **A connector (MCP)** gives Claude live data or actions, which my product becomes in step 21.
- **A plugin** bundles skills, commands and connectors for others to install, in step 40.
- **Installing someone else's skill is a trust decision:** it changes what Claude does. Before I install one, I read its `SKILL.md` and every script in it.

## Questions for the hour with my accountant

This is my co-founder's answer to the second half of instruction 6, for me to accept or change. The first half hasn't happened yet: my co-founder interviewing me (or my accountant) one question at a time. I had asked it not to stop.

**The rule that still sounds most generic is R5,** "where the work happens decides". My co-founder expects that a real builder's materials often don't go straight to one site: they sit in a yard, move between houses, or are left over. No builder or accountant has told me so yet. Two questions would make R5 specific:

1. "When materials sit in the yard before going to any house, which house are they recorded against, and when?"
2. "When leftovers from a client's house go to the owner's own house, what do you record?"

**For every rule:** "Where does this come from: a standard, a law or your experience?" and "Tell me about one time it applied" (anonymized: no client names).

**More questions, by rule:**

- **R4:**
  - Who sets the share for something used both ways, and how often is it checked? Is one share per business enough?
  - R4 names fuel as something used both ways, but example 4 treats diesel for the site truck as all business. Does fuel follow the vehicle?
  - With no office at home, are home internet and home electricity mixed or personal? (Tests H4 and H7 treat them differently.)
  - When a phone bill doesn't show how the phone is used, is it mixed because R4 names a phone, or do we ask the owner first (R6)? In the first round, test H6 called it mixed on a use the bill didn't show; in the second review, it asked the owner. Test H5 asked the owner about fuel, which R4 also names.
- **R2:** is "drawings" the right word for every business, or only when one person owns it without a company? What do you record when the business is a registered company?
- **R3:** when the owner pays a business cost with their own money, is it a loan from the owner or money the owner put in?
- **R2 and R4:** when the owner pays for something personal with their own money, does the business record anything? And when the owner pays for something mixed, is only the business part recorded, or the whole amount with the personal part as drawings? (In the first round, tests B3 and H8 had to guess, and both left the personal part out of the business's books. The skill now names it as a question for you.)
- **R4 and R5:** paint and a carpenter for a room at the owner's home that is used as the business's office. R4 calls a room at home mixed, but R5 makes materials and labour for the owner's own home personal. Which wins?
- **R5:** a house the builder builds on their own plot to sell is neither a client's project nor the owner's home. Which rule covers its materials and labour? (Question 8 in section 5 of `venture/docs/expert-profile.md` asks how that house is recorded.)
- **R6:** if the owner doesn't answer before the month is closed, where does the item wait, and who decides?
- **Money coming in:** none of R1 to R7 covers it. How do you record a refund for something personal that the business paid for, or the owner putting their own money into the business account?
- **R7:** are Eid gifts or bonuses for site workers a business cost? And give one real example where a meal or a gift was a business cost (R7's only example now is one where we ask the owner).

**From step 3, bank-line matching:** the questions for my accountant in `venture/toolkit/match-bank-line/SPEC.md` ("Open questions for me and my accountant") and in step 3's `NOTES.md`, and my four matching decisions, which the step 3 rows of `venture/docs/decision-log.md` say my accountant should confirm.

## Changed on 11 December 2026, from the review of steps 0 to 6

- **The test inputs are saved.** My co-founder copied the 22 made-up inputs into `inputs/` in each skill's folder, in all three copies (`venture/skills/`, `.claude/skills/`, `.agents/skills/`), from the temporary folder the second review's sessions read. Each skill's `TESTS.md` says how.
- **`interview-debrief` changed after its tests,** so the version tested on 9 December 2026 is no longer the final one. My co-founder added, at my "fix them": stop after the Strength line (11 of the 12 debriefs that loaded the skill wrote more after it), and put the privacy warning and the "practice, not evidence" label above the Debrief line. `SKILL.md` is now 52 lines (it was 50). Neither change has been tested yet (see "Still open").
- *31 December 2026:* the skill's privacy line now also names an area, a housing society, a site's name and a client's country, in all three copies. It hasn't been tested either.

## Still open: only I can do these

- **Book and hold the hour with my accountant** on business or personal. Start as instruction 3 says: before they see this draft, ask for their rules, a real (anonymized) example of each and where each rule comes from, and write rough notes myself. Then:
  - have my co-founder rewrite this draft from my notes, with the rules in their words, and take it back to them;
  - change what they correct;
  - replace every source and example with theirs;
  - copy the changed folder from `venture/skills/` into `.claude/skills/` and `.agents/skills/`, so the three copies stay identical (Claude Code and Codex load only those two);
  - record in these notes that they approved each rule;
  - run the tests again on real, anonymized inputs, as instruction 4 asks.

  Until then, the testing target "the expert has checked and approved every rule" and the matching checklist item stay open.
- **Run the `interview-debrief` tests again** on real, anonymized notes after my step 12 interviews.
- **Run I1, I2, I3 and I5 again** for the changes of 11 and 31 December 2026 (both are in the skill's `TESTS.md`), and one new made-up set of notes that names a client's country, with my OK: each is a new `claude -p` session that uses my Claude usage.
- **Read both skills and both `TESTS.md` files,** and check both rewritten descriptions, so they are mine and not only my co-founder's. Then put "Which piece, when" in my own words.
- **Accept or change the questions for my accountant** above, before the hour. The first half of instruction 6, where my co-founder interviews me (or my accountant, if they are with me) one question at a time, hasn't happened yet; I can ask for it. Record any decision from either in the decision log.
- **Decide the two questions** under "Second review" below.
- **Confirm or change** the "Done when" sentence, and the step 4 rows in the decision log: "Step 4's two skills" and the second review's two rows after it.
- **Fill in** every empty section below.
- **Read what I committed:** `1a642c3`, the second review's changes in `8cf597d`, and the saved test inputs with the skill's new stop line in `1ba6773`. Then tag the step when I decide. Leave `.claude/settings.json` out of every commit until the bypass line is back.
- **Step 1's open check, still not done:** step 2 left it for my next new session, and step 3's new session didn't record it. Once the bypass line is back, start a new session and check that it doesn't start in auto mode and that bypass mode is blocked.
- **Done (9 December 2026):** I synced my fork with the academy (merge `b3811a6`). The update reworded this step's practice questions and added an eleventh. Sync again just before I submit.

## Dr. Gilsdorf grades

My co-founder ran the academy's end-of-step prompt (`docs/panaversity-ai-method.md`). Each round, a fresh AI grader that could only read the files graded all three areas out of 10. My co-founder checked the grader's claims, fixed what was right and synced the three copies of each skill. These grades are from before the second review (below), which found mistakes the graders had missed, such as who chose to write the expert skill for builders and a wrong count in `interview-debrief`'s `TESTS.md`. No grader has graded the work since the second review changed it.

| Round | Correctness | Safety, tenant isolation and privacy | Clarity |
| --- | --- | --- | --- |
| 1 | 8.5 | 8.5 | 9.0 |
| 2 | 9.0 | 9.0 | 9.0 |
| 3 (the last) | 9.5 | 9.0 | 9.5 |

The last round, in the academy's words: correctness 9.5/10, safety 9.0/10, clarity 9.5/10.

- **Correctness 9.5.** Both skills meet the step, both descriptions follow the format, and every count, session name and rule number agrees across the notes and the tests files. Round 1 found that, of the step's four tests of `business-or-personal`, only B1 had been run again after its description changed. So B2, B3 and B4 were run again on the final skills, with I3 for the other skill. The other tests last ran on earlier versions of the skills, until the second review ran them all again.
- **Safety, tenant isolation and privacy 9.0.** There are no keys, no real people and no customer data. Every test input is made up, and the privacy test uses obviously fake details. Who chose and who wrote what is said plainly, and the expert skill says on every use that its rules are an unapproved draft. The grader held this at 9.0 because the notes understated what I still have to do. That is now fixed: reading the skills and the tests is on my list. Tenant isolation doesn't apply yet, because this step builds no product.
- **Clarity 9.5.** The notes use short words, and "drawings" is explained.
- **The gap.** Safety stayed under 9.5 after the three rounds the academy's prompt allows. Round 3's fixes were made but not graded again. The step's biggest gap isn't a grade: my accountant hasn't checked any rule, so one testing target and one checklist item stay open until that hour.
- **Not checked:** the graders could only read files, so none of them ran a test session. The session logs that show each Skill tool call aren't in the repo, so a grader can't check the "Loaded" cells in either `TESTS.md`, and the logs of B1's and H8's first runs were overwritten when each was run again, later in the first round. No test ran in Codex, so the `.agents/skills/` copies haven't been tried.
- **Which model:** every grader was Claude Opus 5.5, the same model as my co-founder.

## Second review (9 December 2026)

I asked my co-founder to review steps 3 and 4 again. Fresh AI reviewers, each with its own lens, read the work. Others then tried to prove each finding wrong, and a last one looked for what everyone missed. All of them could only read files, so my co-founder ran every test itself. What changed in step 4:

- **The skills.** Each `TESTS.md` lists the changes under "Second review". The main ones:
  - `business-or-personal` no longer says personal spending is always drawings;
  - it now keeps its draft rules out of the product until my accountant approves them;
  - its description says the rules are a draft;
  - `interview-debrief` now looks for anything that could identify someone;
  - its description now covers a bookkeeper as a possible user.

  Two of these, the description saying "draft" and keeping draft rules out of the product, were choices the reviewers had left to me. My co-founder made them without asking, as the safer option, and the decision log records them for me to confirm or change.
- **All 22 inputs run** on the final skills: the 17 from the first round again, and five new ones. Every one did what its "Should" cell asks, though six of the seven debriefs again added text after "Strength" (see `interview-debrief`'s `TESTS.md`).
- **Corrections in these notes, both `TESTS.md` files and the decision log:**
  - H8's first run read the skill as a plain file; these notes used to say it found the rules by searching the repo, but whether it searched isn't known;
  - H4, H6 and B3 now say what the answers really said, and H1 says what its input really was;
  - the count of answers that went past "Strength" is fixed;
  - the full test command is given, with the fact that each session starts with my saved memory;
  - who chose to write the expert skill for builders;
  - the evidence for the grades.
- **More questions for my accountant** (above), and a pointer to step 3's.

**Codex.** The Agent Skills standard allows a description of up to 1,024 characters. One search result said Codex skips a skill whose description is over 500. But OpenAI's current page on building skills gives no limit for a single description, only a budget for the whole list. To be safe, both descriptions are now under 500 characters (496 and 491). No test has run in Codex.

**Two questions for me.** Nothing was changed for them:

1. **Money coming into the business account,** such as a refund or the owner putting in their own money, fits none of `business-or-personal`'s four answers. Should the skill:
   - (a) give a fifth answer, "not covered by the draft rules: a question for the accountant";
   - (b) say in its description that it isn't for money coming in;
   - or (c) stay as it is until the hour with my accountant?

   (a) changes the skill's body, so the tests that check its answers run again. (b) changes the description, so every loading test runs again. (c) changes nothing now, but until that hour nothing tells Claude what to do with money coming in, and no test tries it.
2. **Notes that "look invented".** `interview-debrief` labels notes "practice, not evidence" if they look invented, but nothing says what that means. In step 12 that label would land in my evidence. Should it:
   - (a) label only notes I mark as practice;
   - (b) ask me before labelling them;
   - or (c) stay as it is?

   (a) and (b) change the skill's body. (a) means made-up notes I forget to mark wouldn't be labelled practice. (b) adds a question from Claude each time it doubts a set of notes. (c) changes nothing now, but a real interview Claude doubts would carry "practice, not evidence" in my evidence.

**The submission checklist, item by item:**

| Item | Where it stands |
| --- | --- |
| Fork synced with the academy | Done on 9 December 2026 (merge `b3811a6`). Check again just before I submit |
| Work in `venture/`, notes in this file | Committed in `1a642c3`, the second review's changes in `8cf597d`, and the saved test inputs with the skill's new stop line in `1ba6773` |
| No secrets, personal details or customer data | Done: the only details are obviously fake, such as "Test Person" and 000-0000000 |
| A founder skill and an expert skill, each with `SKILL.md` and `TESTS.md` | Done |
| Every rule in the expert skill has an example and a source, and these notes say the expert approved them | Half done: every rule (R1 to R7) has a made-up worked example and a source my co-founder suggested, both for my accountant to replace, but my accountant hasn't approved any |
| `TESTS.md` records a missed input and the rewritten description | Done: H8, in `business-or-personal`'s `TESTS.md` |
| No real name, company name or contact detail in any skill or test input | Done: the inputs use only obviously fake details |
| `NOTES.md`: "Done when", what I did, grades, what I'd do differently | All but "What I would do differently", which is mine, and confirming "Done when" |
| Practice questions | Mine to do |
| Decision log, with the main decision mine | Not yet: the step 4 row ("Step 4's two skills") records the two skills, kept by my co-founder without asking me, and the two rows after it record two more of its choices from the second review. The main decision is mine only once I confirm or change it |
| Reflection | Mine to do |
| Tagged `step-04-done` and pushed | Mine to do, when I decide |

## What I would do differently

## Practice questions

Score: /11. Missed (question numbers and their domains):

## Reflection

- **What I learned:**
- **What was hard, and how I got past it:**
- **What I will learn next on my own:**
