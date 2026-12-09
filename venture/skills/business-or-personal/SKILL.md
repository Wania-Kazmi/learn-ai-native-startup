---
name: business-or-personal
description: Decides whether one transaction of a small business, such as a receipt, an expense or a bank line, is a business cost, the owner's personal spending, or a mix of the two, using Ledger Desk's bookkeeping rules for small builders and other small businesses. Use when someone asks whether a purchase or payment counts as a business expense, should be split, or should be recorded as the owner's drawings. Also use it when writing or reviewing code, prompts or tests that make this decision for Ledger Desk, so they follow these rules instead of new ones. Don't use it for matching a bank line to a recorded transaction, choosing an account code, working out tax, or questions about the owner's own personal taxes.
---

# Business or personal?

> **Status: draft, not approved.** My co-founder (an AI) drafted these rules from general bookkeeping practice, before any hour with my accountant. No accountant has checked them yet. Whenever you use this skill, start your answer with: "Draft rules, not yet approved by an accountant." Don't present a decision as final advice. If you write code, prompts or tests from these rules, keep this notice in them: no draft rule may reach a customer until the accountant has approved it.

## What to return

For each transaction:

- **The decision**, one of:
  - **business**: a cost of the business;
  - **personal**: the owner's own spending, recorded as the owner's *drawings* (money the owner takes out of the business);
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
3. **The owner's mobile phone bill.** The phone is used for site calls and for family.
   - **Decision: mixed** (R4).
   - **Why:** used both ways. With no share on record, the share is a question for the accountant.
4. **Diesel for the site truck, paid with the owner's personal card.**
   - **Decision: business**, and the business owes the owner the amount (R3).
   - **Why:** the truck works on client sites, so the cost belongs to the business, whoever paid.
5. **A restaurant bill, with no note.**
   - **Decision: ask the owner** (R6, R7).
   - **The question:** "Who was the meal with, and was it about a project?"

## Before you answer

- **Use only what the receipt, the bank line or the owner's note says.** Don't assume a purpose.
- **Keep it anonymous.** Refer to people and businesses by role: "a client", "the owner", "a supplier". Never repeat a name, an address, a phone number, an email, or a bank account or card number.
- **Explain a word the first time you use it** if the owner might not know it, such as "drawings".
