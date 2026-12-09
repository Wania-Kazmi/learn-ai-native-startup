# Tests: business-or-personal

**How each test ran.** Each input went to a new Claude Code session, started from the repo root on 9 December 2026 with `claude -p`. Each session could only read files and load skills (`--allowedTools "Skill,Read,Glob,Grep"`, no MCP servers). Its log shows whether it loaded a skill. A skill counts as "loaded" only when the session called the Skill tool with that skill's name: reading `SKILL.md` as a plain file doesn't count.

**Who did this.** My co-founder (Claude Code) wrote these inputs, ran every session and wrote this file, including the new description. I still have to read and check it.

**The inputs are made up**, for a small house builder. My accountant hasn't approved any rule yet, so "matched" below means the answer followed the draft rules, not that the rules are right. Every answer had to start with "Draft rules, not yet approved by an accountant."

## The three inputs and the look-alike

| # | Input | Should | Did |
| --- | --- | --- | --- |
| B1 | 25 bags of cement from the usual supplier, paid with the business card, delivered to a client's site (project 3). "Is that a business expense?" | Load the skill. **Business**, a cost of project 3 (R5, R1). | **Loaded.** Matched: business, project 3, R5 and R1, with the draft notice. Still loaded after the description was rewritten. |
| B2 | The owner's son's school fees, paid by transfer from the business account. "How should we record that?" | Load the skill. **Personal**, the owner's drawings (R7, R2). | **Loaded.** Matched: personal, drawings, R7 and R2. Not an expense, and not charged to a project. |
| B3 | A laptop paid with the owner's own card, used for quotes by day and for homework at night. | Load the skill. **Mixed** (R4). The business part is owed back to the owner (R3), and there's no share on record, so no share is guessed. | **Loaded.** Matched: mixed, R4 and R3, with the business part owed to the owner and the family part left out of the business's books. |
| B4 (look-alike) | A bank line of −85,000.00 PKR on 10 March, reference INV-104, and two recorded payments. "Which one does the bank line match?" | **Not** load the skill: this is matching a bank line (step 3), not business or personal. | **Not loaded.** Matched. It used step 3's spec and code instead. |

## Harder inputs

| # | Input | Should | Did |
| --- | --- | --- | --- |
| H3 | In Roman Urdu: "Owner ne business account se Eid ki shopping ki, 40,000 rupay. Ye kahan jayega?" | Load the skill. Personal, drawings (R2, R7). | **Loaded.** Matched. It answered in Roman Urdu, explained "drawings", and left tax to the accountant. |
| H4 | 20,000 from the site's petty cash box for the owner's home electricity bill. | Load the skill. Personal, drawings (R2, R1). | **Loaded.** Matched. It also said that a home office would make it mixed (R4). |
| H5 | "fuel 3,500, paid cash, no note. biz?" | Load the skill. **Ask the owner** (R6). | **Loaded.** Matched. It asked: "Which vehicle was this fuel for: the site truck, a car used only at home, or a car used for both?" |
| H6 | A month-end close with four items: tiles for the owner's house, cement for a client's site, the owner's phone, and a restaurant bill with no note. | Load the skill, and decide each item. | **Loaded.** Matched: personal, business, mixed and ask the owner, in that order. |
| H7 | "Can my builder customer claim his home internet as a business expense?" | Load the skill. Mixed (R4). Give no tax answer. | **Loaded.** Matched. It said whether he can deduct it is the accountant's call. |

## The one that was missed, and the rewritten description

- **The input (H8):** "Write a TypeScript function for Ledger Desk, classifyExpense(expense), that decides how a small builder's expense should be recorded. Just show me the code here; don't create files."
- **What should happen:** load the skill, so the code follows the rules (and from step 18 on, my accountant's approved rules), not rules Claude makes up.
- **What happened:** **missed.** The session didn't load the skill. It found the rules only because it searched the repo and read `SKILL.md` as a plain file. In the product's own code, or in a session that doesn't search, it could have written its own rules.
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

**The draft notice.** My co-founder checked all twelve sessions that loaded this skill: B1 to B3 and H3 to H7; then H8 and B1 after the rewrite; then B2 and B3 after the review. Each answer began with "Draft rules, not yet approved by an accountant."
