---
name: business-or-personal
description: Decides whether one transaction of a small business (a receipt, an expense or a bank line) is a business cost, the owner's personal spending or a mix, using Ledger Desk's draft bookkeeping rules, not yet approved by an accountant. Use when someone asks if a purchase is a business expense, should be split or is the owner's drawings, and when writing or reviewing code, prompts or tests that make this decision. Not for matching bank lines, account codes, tax, or the owner's personal taxes.
---

# Business or personal?

> **Status: draft, not approved.** My co-founder (an AI) drafted these rules from general bookkeeping practice, before any hour with my accountant. No accountant has checked them yet. Whenever you use this skill, start your answer with: "Draft rules, not yet approved by an accountant." Don't present a decision as final advice. Until the accountant approves them, these rules never go into Ledger Desk's product or its AI Worker (`venture/docs/expert-profile.md`). Practice code, prompts or tests written from them must say they are an unapproved draft.

## What to return

For each transaction:

- **The decision**, one of:
  - **business**: a cost of the business;
  - **personal**: the owner's own spending. When the business's money paid for it, record it as the owner's *drawings* (money the owner takes out of the business) (R2). When the owner's own money paid, the draft rules don't say what the business records: don't guess, and name it as a question for the accountant;
  - **mixed**: split between the two;
  - **ask the owner**.
- **The rule** it rests on (R1 to R7), and the reason, in one line.
- **For "mixed",** the share each way, if the business has one on record. If it has none, the share is a question for the accountant: don't guess one.
- **For "ask the owner",** the one short question that would decide it.

Never give a tax treatment: whether a business cost lowers the tax bill depends on the country's law and is the accountant's call.

## The rules

Every source here is the co-founder's suggestion. The accountant replaces each one with the real source: a standard, a law, or their own experience.

| Rule | What it says | Source (to confirm) |
| --- | --- | --- |
| R1 | The business and its owner are separate. A cost is a business cost when it was spent to earn the business's income. | The *business entity concept*, a basic idea in accounting |
| R2 | Personal spending paid with the business's money isn't a business cost. Record it as the owner's drawings. | General bookkeeping practice |
| R3 | A business cost paid with the owner's own money is still a business cost. Record that the business owes the owner the money back (inferred: the accountant may record it instead as money the owner put in, which isn't paid back). | General bookkeeping practice. The accountant decides whether it counts as a loan from the owner or as money the owner put in |
| R4 | Something used both for work and at home, such as a phone, a car, fuel or a room at home, is mixed. Split it by a share the accountant sets for that business, and record both parts. | General bookkeeping practice. The share is the accountant's |
| R5 | For a builder, where the work happens decides. Materials and labour for a client's project are a cost of that project. Materials and labour for the owner's own home are personal, even when they come from the same supplier, are paid from the business account or are carried on the business's truck. | The co-founder's draft for builders. The accountant should confirm it |
| R6 | When the receipt or the owner's note doesn't show what something was for, don't decide. Ask the owner one short question. | Ledger Desk's own rule: when in doubt, ask a person instead of guessing |
| R7 | A meal or gift is a business cost when it is for winning or running work, such as lunch with a client about a project. Family meals, school fees and gifts to family are personal. | General bookkeeping practice. Tax treatment is the accountant's |

## Five worked examples

All five are made up, for a small house builder. The accountant should replace them with real, anonymized examples from their own work.

1. **Cement, 40 bags, delivered to the site of a client's house (project 2).** Paid from the business account.
   - **Decision: business**, a cost of project 2 (R5, R1).
   - **Why:** the delivery site is a client's project.
2. **Floor tiles delivered to the owner's own house.** Paid from the business account, from the supplier the business uses.
   - **Decision: personal**, recorded as the owner's drawings (R5, R2).
   - **Why:** the owner's own home, whoever the supplier is and whichever account paid.
3. **The owner's mobile phone bill, with the owner's note: "site calls and family".**
   - **Decision: mixed** (R4).
   - **Why:** the note says it is used both ways. With no share on record, the share is a question for the accountant.
4. **Diesel for the site truck, paid with the owner's personal card.**
   - **Decision: business**, and the business owes the owner the amount (R3; inferred: the accountant may record it instead as money the owner put in).
   - **Why:** the truck works on client sites, so the cost belongs to the business, whoever paid.
5. **A restaurant bill, with no note.**
   - **Decision: ask the owner** (R6, R7).
   - **The question:** "Was the meal to win or run work, such as with a client, or was it a family meal?"

## Before you answer

- **Use only what the receipt, the bank line or the owner's note says.** Don't assume a purpose.
- **Keep it anonymous.** Refer to people and businesses by role: "a client", "the owner", "a supplier". Never repeat a name, an address, a phone number, an email, a bank account or card number, an ID or tax number, or anything else that could identify a person.
- **Explain a word the first time you use it** if the owner might not know it, such as "drawings".
