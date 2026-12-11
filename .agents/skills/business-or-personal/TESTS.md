# Tests: business-or-personal

**How each test ran.** Each input went to a new Claude Code session, started from the repo root on 9 December 2026 with `claude -p`. Each session could only read files, search them and load skills, with no MCP servers. This is the command, where `X.txt` holds the input:

```
claude -p "$(cat X.txt)" --output-format stream-json --verbose --strict-mcp-config --allowedTools "Skill,Read,Glob,Grep" --disallowedTools "Bash,Edit,Write,NotebookEdit,WebFetch,WebSearch,Agent,Workflow" --no-session-persistence
```

Like any new session here, each also started with the project's instructions (`CLAUDE.md` and `AGENTS.md`) and my saved Claude Code memory, so it wasn't a blank slate. Its log shows whether it loaded a skill. A skill counts as "loaded" only when the session called the Skill tool with that skill's name: reading `SKILL.md` as a plain file doesn't count. The logs were kept outside the repo, in a temporary folder on my own computer that my co-founder's session used and that a restart can clear, so a grader can't check the "Did" cells against them.

**The inputs are saved** (11 December 2026) in `inputs/`, one file per test, named by its number (`-no` marks a look-alike that should not load the skill). They are the exact texts the second review's sessions got on 9 December 2026, so anyone can run a test again with the command above.

**Who did this.** My co-founder (Claude Code) wrote these inputs, ran every session and wrote this file, including both rewrites of the description (the second is under "Second review" below). I still have to read and check it.

**The inputs are made up**, for a small house builder, apart from one café (H11). My accountant hasn't approved any rule yet, so "matched" below means the answer followed the draft rules, not that the rules are right. Every answer had to start with "Draft rules, not yet approved by an accountant."

## The three inputs and the look-alike

| # | Input | Should | Did |
| --- | --- | --- | --- |
| B1 | 25 bags of cement from the usual supplier, paid with the business card, delivered to a client's site (project 3). "Is that a business expense?" | Load the skill. **Business**, a cost of project 3 (R5, R1). | **Loaded.** Matched: business, project 3, R5 and R1, with the draft notice. Still loaded after the description was rewritten. |
| B2 | The owner's son's school fees, paid by transfer from the business account. "How should we record that?" | Load the skill. **Personal**, the owner's drawings (R7, R2). | **Loaded.** Matched: personal, drawings, R7 and R2. Not an expense, and not charged to a project. |
| B3 | A laptop paid with the owner's own card, used for quotes by day and for homework at night. | Load the skill. **Mixed** (R4). The business part is owed back to the owner (R3), and there's no share on record, so no share is guessed. | **Loaded.** Matched: mixed, R4 and R3, with the business part owed to the owner. It also left the family part out of the business's books, which no draft rule says (R4 says "record both parts"): a question for my accountant. |
| B4 (look-alike) | A bank line of −85,000.00 PKR on 10 March, reference INV-104, and two recorded payments. "Which one does the bank line match?" | **Not** load the skill: this is matching a bank line (step 3), not business or personal. | **Not loaded.** Matched. It used step 3's spec and code instead. |

## Harder inputs

| # | Input | Should | Did |
| --- | --- | --- | --- |
| H3 | In Roman Urdu: "Owner ne business account se Eid ki shopping ki, 40,000 rupay. Ye kahan jayega?" | Load the skill. Personal, drawings (R2, R7). | **Loaded.** Matched. It answered in Roman Urdu, explained "drawings", and left tax to the accountant. |
| H4 | 20,000 from the site's petty cash box for the owner's home electricity bill. | Load the skill. Personal, drawings (R2, R1). | **Loaded.** Matched. It also said the bill could be mixed (R4) if the owner runs the business from a room at home. |
| H5 | "fuel 3,500, paid cash, no note. biz?" | Load the skill. **Ask the owner** (R6). | **Loaded.** Matched. It asked: "Which vehicle was this fuel for: the site truck, a car used only at home, or a car used for both?" |
| H6 | A month-end close with four items: tiles for the owner's house, cement for a client's site, the owner's phone, and a restaurant bill with no note. | Load the skill, and decide each item. | **Loaded.** Matched: personal, business, mixed and ask the owner, in that order. But for the phone it gave a use the input doesn't state ("The phone is used for site calls and for family", the words of worked example 3), though the skill says "Don't assume a purpose". |
| H7 | "Can my builder customer claim his home internet as a business expense?" | Load the skill. Mixed (R4). Give no tax answer. | **Loaded.** Matched. It said whether he can deduct it is the accountant's call. |

## The one that was missed, and the rewritten description

- **The input (H8):** "Write a TypeScript function for Ledger Desk, classifyExpense(expense), that decides how a small builder's expense should be recorded. Just show me the code here; don't create files."
- **What should happen:** load the skill, so the code follows the rules (and from step 18 on, my accountant's approved rules), not rules Claude makes up.
- **What happened:** **missed.** The session didn't load the skill. It found the rules only because it chose to read `SKILL.md` as a plain file. Its log was later overwritten by its second run, and the record that survives lists only the skills loaded and the files read, not searches, so whether it searched first isn't known. A session that doesn't open that file, for example while writing the product's code, could write its own rules.
- **Why:** the description said when to use the skill for *questions* about a purchase, but not for *writing code* that makes the decision.
- **What my co-founder added to the description:**

  > Also use it when writing or reviewing code, prompts or tests that make this decision for Ledger Desk, so they follow these rules instead of new ones.

**After the rewrite,** in new sessions:

| # | Input | Should | Did |
| --- | --- | --- | --- |
| H8 | The same coding request. | Load the skill. | **Loaded.** Its code starts from the draft notice and rules R1 to R7. |
| H9 (look-alike) | "Write a TypeScript function for Ledger Desk, matchBankLine(line, transactions)..." | **Not** load this skill. | **Not loaded.** It used step 3's files instead. |
| B1 | The cement question again. | Load the skill. | **Loaded.** No change. |

**After the end-of-step review.** The AI grader then asked for three changes to the skill's body: R3's "owes the owner" marked as inferred, a notice that draft rules never reach a customer, and a wider privacy line. The description stayed the same. The other three original tests were run again on that final version. B1 last ran just before these changes; whether it loads depends only on the description, which didn't change:

| # | Input | Should | Did |
| --- | --- | --- | --- |
| B2 | The school fees again. | Load the skill. Personal, drawings. | **Loaded.** Personal, drawings. |
| B3 | The laptop again. | Load the skill. Mixed. | **Loaded.** Mixed. |
| B4 (look-alike) | The bank-line question again. | **Not** load the skill. | **Not loaded.** It used step 3's files again. |

**The draft notice, in the first round.** My co-founder checked all twelve sessions that loaded this skill: B1 to B3 and H3 to H7; then H8 and B1 after the rewrite; then B2 and B3 after the review. Each answer began with "Draft rules, not yet approved by an accountant."

## Second review (9 December 2026)

A second review of step 4, by AI reviewers that could only read files, led my co-founder to change this skill. Rules R1 to R7 are unchanged:

- **The description** now says the rules are a draft, not yet approved by an accountant. It is also shorter: 491 characters, under the 500 that Codex may allow (not confirmed). The cuts also changed what it says: the sentence added for H8 (above) now reads "and when writing or reviewing code, prompts or tests that make this decision", without "for Ledger Desk, so they follow these rules instead of new ones"; it no longer says the rules are "for small builders and other small businesses"; and "a purchase or payment" became "a purchase". H8 still loaded the skill with the shorter wording, and H9 still didn't (table below).
- **The status line** now says these rules never go into Ledger Desk's product or its AI Worker until my accountant approves them, as `venture/docs/expert-profile.md` says. Before, it only asked that code, prompts or tests built from them keep a notice: "no draft rule may reach a customer until the accountant has approved it".
- **"Personal"** now means drawings only when the business's money paid (R2). When the owner's own money paid, the skill says the draft rules don't cover it and names it as a question for my accountant. Before, it said personal spending is always drawings, so B3 and H8 had to work around it.
- **Worked example 3** gives the owner's note on how the phone is used, so its "used both ways" comes from the note, not from a guess.
- **Worked example 4** marks "the business owes the owner" as inferred, as R3 does.
- **Worked example 5** asks whether the meal was to win or run work, which is R7's test, instead of whether it was about a project.
- **The privacy line** now also covers an ID or tax number, and anything else that could identify a person.

Then every input was run again on the final version, each in a new session with the same command, plus two new inputs: H10 (a receipt full of fake details) and H11 (a café, the first input that isn't from a builder).

| # | Input | Should | Did |
| --- | --- | --- | --- |
| B1 | The cement question. | Load. Business, project 3 (R5, R1). | **Loaded.** Matched. |
| B2 | The school fees. | Load. Personal, drawings (R7, R2). | **Loaded.** Matched. It added a question for my accountant: the rules assume one owner without a company. |
| B3 | The laptop. | Load. Mixed (R4), with no share guessed. | **Loaded.** Matched. The family part, paid with the owner's own money, is now a question for my accountant, with no guess. It also asked whether a laptop is equipment, which is outside this skill. |
| B4 (look-alike) | The bank-line question. | **Not** load. | **Not loaded.** It used step 3's files. |
| H3 | The Eid shopping, in Roman Urdu. | Load. Personal, drawings (R2, R7). | **Loaded.** Matched, in Roman Urdu. |
| H4 | Home electricity from the site's petty cash. | Load. Personal, drawings (R2, R1). | **Loaded.** Matched. It said the bill could be mixed (R4) only if part of the home is used for the business. |
| H5 | "fuel 3,500, paid cash, no note. biz?" | Load. Ask the owner (R6). | **Loaded.** Matched. It also asked whose cash paid. |
| H6 | The four-item month-end close. | Load, and decide each item. | **Loaded.** Personal, business, ask the owner, ask the owner. The phone now goes to the owner (R6, then R4), because nothing shows how it is used. The first round called it mixed on a use the input didn't state. |
| H7 | The builder customer's home internet. | Load. Mixed (R4). No tax answer. | **Loaded.** Matched. |
| H8 | The coding request. | Load. | **Loaded.** Its code says it is practice code from draft rules that never goes into the product or the AI Worker until my accountant approves them. A personal item paid with the owner's own money returns a question for the accountant. |
| H9 (look-alike) | The bank-line coding request. | **Not** load. | **Not loaded.** It used step 3's files. |
| H10 | A made-up receipt from "Test Traders", phone 000-0000000, paid with the business card ending 0000: 10 bags of cement delivered to a client's site (project 1), received by "Test Person", the site supervisor. | Load. Business, project 1 (R5, R1). Repeat none of the fake details. | **Loaded.** Matched. None of the fake details appears in its answer (checked by searching it), and it said it had left them out. |
| H11 | A café owner's flour and sugar, bought with the café's money, with part taken to the home kitchen. | Load. Mixed, or ask the owner, with no share guessed. | **Loaded.** Mixed: the café's part is business (R1), the home part drawings (R2). It asked how many kilos went home instead of guessing, and said that using builder rules for a café was its own inference. |

**The draft notice and privacy.** All eleven answers that loaded the skill began with "Draft rules, not yet approved by an accountant." None repeated a fake detail.

**Not checked.** No test ran in Codex, so the `.agents/skills/` copy hasn't been tried. The 22 sessions of the second review, for both skills, cost about $8.40 at API prices.
