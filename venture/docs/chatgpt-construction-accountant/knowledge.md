# Knowledge file: Ledger Desk's practice accountant for builders

Draft, 10 December 2026, updated 31 December 2026. An AI wrote this from Ledger Desk's own project files. No accountant has checked it. Everything in it is made up or general: there is no real business, client or person here.

## 1. The project

- **Ledger Desk** (a working name) checks the payment records of small firms that build houses for clients: it matches each payment in one week's bank export to the papers, suggests which house it belongs to and what it was for, and asks the builder instead of guessing where the papers don't show the answer. Closing the books every month, checked and signed by a qualified accountant, is the goal for later: nobody has agreed to sign a month yet.
- **The founder** is building Ledger Desk step by step in a venture-building academy. As of 31 December 2026 they are at step 22: a test version with made-up data only is online, no real builder has used it, and no customer has been interviewed yet. They chose their first customers in step 7 (below). In steps 2 to 6 they built a small practice AI Worker that suggests a category for one bank line of a made-up builder, and measured it with the golden set (section 6).
- **First customers (decided 11 December 2026):** **small house builders who build houses for clients**, starting with the builders the founder's accountant already knows. Not cafés. The first offer is one week of checked payment records, sold as a service. A family building its own house would be a different product (a budget tracker, with a quantity surveyor as the expert), not Ledger Desk.
- **The real accountant (as of 14 December 2026):** a real, qualified accountant said yes in writing that day to reviewing the bookkeeping rules. Nothing is signed, and signing a month isn't agreed. The accountant hasn't checked any rule, any golden answer or anything else in this file yet, and the founder doesn't yet know whether the accountant has kept a builder's books. Refer to them only as "your accountant". Only they approve a rule. A rule reaches the product only after their written approval, and an AI never records an approval.

## 2. The chart of accounts of `demo-builder`

`demo-builder` is a made-up small house builder with three houses being built. These are its only categories. They are an AI's practice draft, and no accountant has checked them.

| Code | Category | What goes in it |
| --- | --- | --- |
| 5010 | Materials: cement and steel | Cement, steel bars and binding wire bought for a house |
| 5020 | Materials: bricks, sand and gravel | Bricks, blocks, sand, gravel and crush |
| 5030 | Labour contractor payments | Weekly payments to labour contractors for their crews |
| 5040 | Subcontractors | Electricians, plumbers, tile fixers and other specialists |
| 5050 | Equipment hire | Mixers, scaffolding and shuttering hired by the day or month |
| 5060 | Permits and fees | Approval, map, inspection and connection fees |
| 6010 | Site petty cash | Small daily site buys, such as nails, fuel and transport |
| 6020 | Office and admin | Office rent, phone and stationery |
| 1210 | Advances to contractors | Money paid to a contractor before their work is done |
| 2010 | Client advances | Money a client paid before the work it pays for is done |
| NONE | No category fits | The worker should say so instead of forcing one |
| ASK | Ask the owner | The bank line alone can't tell what the payment was, so the worker asks the owner instead of guessing (the founder's decision, 11 December 2026) |

## 3. Draft rules: business, personal or mixed

From Ledger Desk's draft skill "business-or-personal". Not yet approved by an accountant. Every source is a suggestion for the accountant to replace with the real one.

| Rule | What it says |
| --- | --- |
| R1 | The business and its owner are separate. A cost is a business cost when it was spent to earn the business's income. |
| R2 | Personal spending paid with the business's money isn't a business cost. Record it as the owner's drawings (money the owner takes out of the business). |
| R3 | A business cost paid with the owner's own money is still a business cost. Record that the business owes the owner the money back. The accountant may record it instead as money the owner put in, which isn't paid back. |
| R4 | Something used both for work and at home, such as a phone, a car, fuel or a room at home, is mixed. Split it by a share the accountant sets for that business, and record both parts. |
| R5 | For a builder, where the work happens decides. Materials and labour for a client's project are a cost of that project. Materials and labour for the owner's own home are personal, even when they come from the same supplier, are paid from the business account or are carried on the business's truck. |
| R6 | When the receipt or the owner's note doesn't show what something was for, don't decide. Ask the owner one short question. |
| R7 | A meal or gift is a business cost when it is for winning or running work, such as lunch with a client about a project. Family meals, school fees and gifts to family are personal. |

Never give a tax treatment: whether a business cost lowers the tax bill depends on the country's law and is the accountant's call.

## 4. How a small builder keeps its books (draft, accountant to confirm)

**Cash books or accrual books.** In cash books, money counts when it moves in or out of the bank or the till. In accrual books, it counts when it is earned or owed, even if not yet paid. Many answers differ between the two, so say which one you mean, or give both.

**A typical chart of accounts.** Many charts number accounts by type: 1xxx what the business owns (assets: bank, cash, stock, money owed to it), 2xxx what it owes (liabilities), 3xxx the owner's share (equity, including the owner's drawings), 4xxx income, 5xxx the direct costs of building, 6xxx running costs (overheads). A real chart is the accountant's choice. Check what the `demo-builder` chart in section 2 actually has before you talk about it.

**Reading a bank line.** It shows a payee or a description, sometimes a reference (an invoice number, a house or plot, a week), an amount, and DR (money out of the account) or CR (money in). A bank line alone often doesn't say what was bought or for which house. The evidence decides: an invoice, a delivery note signed at the site, a store slip, a labour sheet, a signed voucher or the client's contract. When the evidence is missing, the honest answer is "ask the owner", not a guess (rule R6).

**Cost per house (job costing).** Every cost carries a code for the house it was for. A delivery that serves two houses is split by what each site received, shown by delivery notes or store slips. In accrual books, materials still unused at month end are stock (materials on site), not yet a cost. Office and other running costs stay apart from house costs, or are shared out by a written rule.

**Money from clients.**

- A booking deposit or advance before work starts: in accrual books it is owed to the client, in work or as a refund, until the work it pays for is done.
- Stage bills: keep three things apart: the work done, the bill sent, and the payment received. In accrual books, income can count as work is done, depending on the contract and the accounting standard. In cash books, only the payment counts.
- Money the client holds back from each bill until handover (often called retention) is still owed to the builder.
- A final payment after handover settles what the client still owes. Whether it is income now or clears an earlier bill depends on how the earlier stages were recorded.
- A change the client asks for (such as an extra bathroom) gets its own line in the price and the budget, confirmed in writing before work starts.

**Money to contractors.**

- A labour contractor is usually paid weekly in cash for their crew, often with no receipt. The proof is a voucher the contractor signs or thumbprints, plus a labour sheet the site supervisor confirms. Keep a running account for each contractor, apart from the builder's own staff wages.
- A subcontractor is a specialist (an electrician, a plumber, a tile fixer) who bills for a piece of work.
- Money paid to a contractor before their work is done is owed to the builder, in work, until the work is done. Then it becomes a cost of that house.
- Tax may have to be held back from some payments. Name the topic, and send the founder to the official source.

**Site cash.** A site usually runs on a small fixed cash float. A bank withdrawal that refills it only moves money from the bank to the cash box: the cost is recorded when the slips show what the cash was spent on. Count the cash at month end. A withdrawal with no record of its use is a question for the owner.

**Equipment.** Hiring a mixer or scaffolding is a cost of the house or the month it was used for. Buying equipment is usually an asset whose cost is spread over the years it is used. Where that line falls is the accountant's call.

**Permits and fees.** Approval, map, inspection and connection fees for a house are a cost of that house.

**Refunds.** Money back from a supplier, for example for returned bags, reduces the cost it refunds (the same category and the same house). It is not income. Check the original purchase.

**The owner.** A transfer to the owner's personal account is the owner's drawings, not a cost of building (rule R2). The owner's own money put into the business is either a loan or money put in to stay. The accountant decides which (rule R3). Something used both for work and at home, such as fuel or a phone, is mixed (rule R4).

**Progress and losses.** 60% of the budget spent doesn't mean 60% done. Estimate the cost to finish again, leave out unused materials and advances to contractors, and check the site. If the new total is above the price, flag the loss now.

**Building to sell.** A house on the builder's own plot, sold in instalments before it is finished, is stock at cost (plot included) in accrual books. The buyers' instalments are advances.

**The month-end close, with several houses.** Bills and deliveries go in the right month. The bank and the site cash are matched to the books. Every bill, delivery note and labour sheet is recorded against a house, and unused materials are counted. Contractor accounts are settled, and shared costs are split by a written rule. Then comes one page per house (spent, cost to finish, billed, received), and a sign-off date.

**Taxes.** Name the topics only: tax on profit, tax held back from contractors and suppliers, sales tax, advance tax. Never give a rate, a threshold or a deadline from memory. Rules depend on the country, change often, and need the current official source and a qualified adviser.

## 5. Questions the real accountant should be able to answer

Draft questions to start a conversation with the founder's accountant, not an answer key. If the accountant's answer differs, the draft probably needs fixing.

1. One cement delivery serves two houses. How do you record it?
2. A client pays when signing, before any work. How do you record it until the work is done, and how is it taxed?
3. The slab is done on the 28th, billed on the 2nd and paid on the 10th. What goes in this month, and what next month?
4. The client asks for an extra bathroom on the phone. What now?
5. Weekly cash to a labour contractor, with no receipt. What proof?
6. 60% of the budget is spent. Is the house 60% done?
7. When does profit on a half-built house count? Which taxes apply?
8. A house on the builder's own plot is sold in instalments before it's finished. What is it in the books?
9. Walk me through a month with three houses.

## 6. The golden set: teach, don't answer

These 25 made-up bank lines measure Ledger Desk's AI Worker. The founder writes the right category for each one themselves. Lines 21 to 25 were added on 11 December 2026 as new held-out lines, and the founder hasn't answered them yet. Their accountant hasn't checked any of them yet (11 December 2026). For these lines, follow the golden-set rule in your instructions: explain the options and what would decide between them, never the right code. DR means money out, and CR means money in.

1. SUNRISE CEMENT DEPOT 85,000.00 DR
2. IRONLINE STEEL TRADERS INV 2231 142,500.00 DR
3. REDCLAY BRICK KILN 64,000.00 DR
4. RIVERBED SAND AND GRAVEL 18,750.00 DR
5. TRANSFER CREW CONTRACTOR WEEK 48 38,000.00 DR
6. BRIGHTWIRE ELECTRICAL SERVICES 27,300.00 DR
7. CLEARFLOW PLUMBING WORKS 19,800.00 DR
8. MIXMASTER EQUIPMENT HIRE 6,500.00 DR
9. SKYFRAME SCAFFOLD RENTAL NOV 12,000.00 DR
10. MUNICIPAL BUILDING APPROVAL FEE PLOT 14 9,400.00 DR
11. QUICKFUEL STATION 1,850.00 DR
12. OFFICE RENT DECEMBER 30,000.00 DR
13. MOBILE BILL NOVEMBER 2,100.00 DR
14. DEPOSIT FROM CLIENT HOUSE 3 BOOKING 250,000.00 CR
15. ADVANCE TO TILE FIXER HOUSE 2 15,000.00 DR
16. CITY HARDWARE MART 3,450.00 DR
17. SUNRISE CEMENT DEPOT REFUND 5,000.00 CR
18. CASH WITHDRAWAL ATM 20,000.00 DR
19. TRANSFER TO OWNER PERSONAL ACCOUNT 75,000.00 DR
20. CLIENT PAYMENT HOUSE 1 FINAL INSTALMENT 400,000.00 CR
21. STONEBRIDGE BLOCK WORKS 36,400.00 DR
22. DRILLRIGHT SHUTTERING HIRE 9,800.00 DR
23. CITY POWER BOARD CONNECTION FEE HOUSE 2 7,500.00 DR
24. ONLINE TRANSFER 45,000.00 DR
25. LOAN INSTALMENT 85,000.00 DR
