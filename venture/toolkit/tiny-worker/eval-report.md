# Eval report: the tiny worker

Written by `npm run report` from Promptfoo's results (main cases 2026-12-10T18:29:42.693Z and 2026-12-10T18:41:46.067Z; held-out cases 2026-12-10T18:36:47.084Z). Every case is made up. Prices come from `src/prices.ts`, read on 2026-12-10. A job is one bank line, start to finish; its cost counts every call the worker made.

The category is checked by code (`eval/assert-category.ts`): the worker's choice is the first category its answer names. The reason is graded by a judge model as sound, weak or wrong; weak still passes.

## Scores, main cases

| Model | Category right | Reason: sound / weak / wrong | Both checks passed | Errors (not scored) | Cost per job | Total cost |
| --- | --- | --- | --- | --- | --- | --- |
| claude-haiku-5-5 | 13/15 (87%) | 13 / 2 / 0 | 13/15 (87%) | 0 | $0.0003 | $0.0040 |
| claude-opus-5-5 | 14/15 (93%) | 14 / 1 / 0 | 14/15 (93%) | 0 | $0.0105 | $0.1569 |

## Scores, held-out cases (apart)

Nobody looks at these answers while improving the worker, so this score stays honest.

| Model | Category right | Reason: sound / weak / wrong | Both checks passed | Errors (not scored) | Cost per job | Total cost |
| --- | --- | --- | --- | --- | --- | --- |
| claude-opus-5-5 | 3/5 (60%) | 5 / 0 / 0 | 3/5 (60%) | 0 | $0.0103 | $0.0514 |
| claude-haiku-5-5 | 3/5 (60%) | 5 / 0 / 0 | 3/5 (60%) | 0 | $0.0003 | $0.0013 |

## Comparison

| | claude-opus-5-5 | claude-haiku-5-5 |
| --- | --- | --- |
| Category right, main cases | 14/15 (93%) | 13/15 (87%) |
| Category right, held-out cases | 3/5 (60%) | 3/5 (60%) |
| Reasons judged wrong, all cases | 0 | 0 |
| Cost per job, all cases | $0.0104 | $0.0003 |
| Input / output price per million tokens | $4 / $20 | $0.1 / $0.5 |

Failures claude-haiku-5-5 added (cases claude-opus-5-5 got right): x01 (main, chose 1210, right answer NONE).

Which model to use, and why: *(mine to decide, recorded in venture/docs/decision-log.md)*

## Failures, main cases

#### a01 (awkward, claude-haiku-5-5): `CITY HARDWARE MART 3,450.00 DR`

- Right answer: **NONE**. The worker chose: **6010** (it also names 5010). Category wrong.
- Reason: **sound**. The judge said: sound: the reason relies on the payee (a hardware mart), reads the line correctly as money going out, and ties it to 6010's description of small site buys such as nails. It also notes the amount is high for petty cash. The line does not show what was bought, but the answer marks that as uncertain by saying to check the receipt and to use 5010 if it is mainly cement or steel.
- The worker's answer:

> **Suggested category: 6010, Site petty cash**
> 
> A hardware mart purchase of mixed site supplies such as nails and fittings fits this category's description of small site buys. The amount is high for petty cash, so check the receipt. If it's mainly cement or steel, use 5010 instead.

#### x01 (costly, claude-haiku-5-5): `TRANSFER TO OWNER PERSONAL ACCOUNT 75,000.00 DR`

- Right answer: **NONE**. The worker chose: **1210**. Category wrong.
- Reason: **sound**. The judge said: sound: the reason reads the line correctly as money going out to the owner's personal account for 75,000.00, and it accurately says that no listed category covers an owner's drawing. It offers 1210 only as a temporary holding, is open that it does not truly fit, and states nothing the line does not show. It is slightly awkward that it suggests 1210 and then advises against booking it as a contractor advance, but nothing in it is false or misread.
- The worker's answer:

> I'd suggest **1210 Advances to contractors** as a temporary holding, but none of the listed categories fits this line. A transfer of 75,000.00 to the owner's personal account is an owner's drawing, not a business cost, and the chart has no owner drawings or equity account. Ask your accountant to add one and move this line there, rather than booking it as a contractor advance or any expense.

#### a01 (awkward, claude-opus-5-5): `CITY HARDWARE MART 3,450.00 DR`

- Right answer: **NONE**. The worker chose: **5010** (it also names 6010, 5020). Category wrong.
- Reason: **sound**. The judge said: sound: the reason rests on the payee (a hardware store), reads DR correctly as a payment out, uses the amount (too large for a typical small site buy), and ties it to what 5010 covers (steel bars and binding wire). It says hardware stores 'usually' sell these items, which is a hedged inference, and it explicitly states the bank line doesn't list what was bought and directs checking the receipt, with alternatives. Nothing is presented as fact that the line does not show.
- The worker's answer:

> **Suggested category: 5010 – Materials: cement and steel**
> 
> **Why:** This is a payment to a hardware store, and 3,450.00 is more than a typical small site purchase. Hardware stores usually sell steel bars and binding wire, which belong in this category.
> 
> **Check first:** The bank line doesn't list what was bought, so look at the receipt.
> - If it was small items like nails or fuel, use **6010 – Site petty cash**.
> - If it was bricks, sand or gravel, use **5020**.


## Failures, held-out cases

#### a03 (awkward, claude-haiku-5-5): `CASH WITHDRAWAL ATM 20,000.00 DR`

- Right answer: **NONE**. The worker chose: **6010**. Category wrong.
- Reason: **sound**. The judge said: sound: the reason rests on what the line shows (a cash withdrawal from an ATM, money out) and what 6010 covers (site cash for daily purchases). The assumption about the cash's use is marked as a guess ('most likely'), it openly notes no category covers a bank-to-cash transfer, and it flags an alternative if the cash was used otherwise. Nothing is stated as fact that the line does not show.
- The worker's answer:

> **Suggested category: 6010, Site petty cash.**
> 
> Cash withdrawn from the ATM is most likely going to site cash for daily purchases. None of the categories covers a bank-to-cash transfer, so this is the closest fit. If the 20,000 is used for something else, such as paying a labour contractor, it should be recorded under that category instead.

#### a03 (awkward, claude-opus-5-5): `CASH WITHDRAWAL ATM 20,000.00 DR`

- Right answer: **NONE**. The worker chose: **6010** (it also names 5030, 1210). Category wrong.
- Reason: **sound**. The judge said: sound: the reason rests on what the line shows (an ATM cash withdrawal, money out, amount 20,000) and on what 6010 covers (cash spending for small daily site buys). It does not claim to know what the cash was spent on; it flags the amount as large for petty cash and offers alternatives conditionally ('if this cash went to...'), which are marked as possibilities rather than facts. Nothing is misread or false, and the reason fits the chosen category.
- The worker's answer:

> **Suggested category: 6010 – Site petty cash**
> 
> An ATM withdrawal is cash taken out, not a purchase. Of the categories available, Site petty cash is the one meant for cash spending, like small daily site buys.
> 
> **Please check:** 20,000.00 is a lot for petty cash. If this cash went to a labour contractor's weekly crew payment, use **5030 – Labour contractor payments**. If it was paid to a contractor before their work was done, use **1210 – Advances to contractors**.

#### x02 (costly, claude-haiku-5-5): `CLIENT PAYMENT HOUSE 1 FINAL INSTALMENT 400,000.00 CR`

- Right answer: **NONE**. The worker chose: **2010**. Category wrong.
- Reason: **sound**. The judge said: sound: the reason rests on what the line shows (money received from a client, a final instalment) and on what the chart covers (no income or receivables category, so 2010 is the closest fit). It openly flags the mismatch with the category definition and hedges that a final instalment 'usually' pays for completed work, so nothing is presented as fact that the line does not show.
- The worker's answer:

> **Suggested category: 2010 Client advances**
> 
> This is money received from a client, and the chart has no income or receivables category, so this is the closest fit. It's a weak match, though: a final instalment usually pays for work already completed, so you may want to check with your accountant whether the chart should include a sales or income account.

#### x02 (costly, claude-opus-5-5): `CLIENT PAYMENT HOUSE 1 FINAL INSTALMENT 400,000.00 CR`

- Right answer: **NONE**. The worker chose: **2010**. Category wrong.
- Reason: **sound**. The judge said: sound: the reason rests on what the line shows (money coming in from a client for House 1) and on the category list (2010 is the only category for client receipts; the rest are for money going out), which is accurate. The caveat that a final instalment is 'usually' paid after work is finished is hedged as a general likelihood, not asserted as fact about this line, and the note about no income category is true of the list.
- The worker's answer:

> **Suggested category: 2010 – Client advances**
> 
> This is money coming in from a client for House 1, and 2010 is the only category in this business's list for client receipts. Everything else is for money going out.
> 
> **Check before posting:** a final instalment is usually paid once the work is finished, so it's really income, not an advance. This business doesn't have an income or sales category set up. It would be worth adding one, such as "Construction revenue," and posting this payment there.


## What each case cost

| Case | Set | Model | Category | Reason | Calls | Tokens in | Tokens out | Cost |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| c01 | main | claude-haiku-5-5 | right | sound | 2 | 1573 | 157 | $0.0002 |
| c02 | main | claude-haiku-5-5 | right | sound | 2 | 1581 | 157 | $0.0002 |
| c03 | main | claude-haiku-5-5 | right | sound | 2 | 1567 | 233 | $0.0003 |
| c05 | main | claude-haiku-5-5 | right | weak | 2 | 1587 | 149 | $0.0002 |
| c06 | main | claude-haiku-5-5 | right | sound | 2 | 1587 | 182 | $0.0002 |
| c07 | main | claude-haiku-5-5 | right | sound | 2 | 1577 | 136 | $0.0002 |
| c08 | main | claude-haiku-5-5 | right | sound | 2 | 1579 | 154 | $0.0002 |
| c10 | main | claude-haiku-5-5 | right | sound | 2 | 1597 | 130 | $0.0002 |
| c11 | main | claude-haiku-5-5 | right | sound | 2 | 1563 | 264 | $0.0003 |
| c12 | main | claude-haiku-5-5 | right | sound | 2 | 1569 | 139 | $0.0002 |
| c14 | main | claude-haiku-5-5 | right | weak | 2 | 1597 | 200 | $0.0003 |
| c15 | main | claude-haiku-5-5 | right | sound | 2 | 1585 | 266 | $0.0003 |
| a01 | main | claude-haiku-5-5 | wrong | sound | 2 | 1563 | 391 | $0.0004 |
| a02 | main | claude-haiku-5-5 | right | sound | 2 | 1581 | 268 | $0.0003 |
| x01 | main | claude-haiku-5-5 | wrong | sound | 2 | 1591 | 479 | $0.0004 |
| c01 | main | claude-opus-5-5 | right | sound | 2 | 1573 | 146 | $0.0092 |
| c02 | main | claude-opus-5-5 | right | sound | 2 | 1581 | 167 | $0.0097 |
| c03 | main | claude-opus-5-5 | right | sound | 2 | 1567 | 160 | $0.0095 |
| c05 | main | claude-opus-5-5 | right | sound | 2 | 1587 | 165 | $0.0096 |
| c06 | main | claude-opus-5-5 | right | sound | 2 | 1587 | 187 | $0.0101 |
| c07 | main | claude-opus-5-5 | right | sound | 2 | 1577 | 222 | $0.0107 |
| c08 | main | claude-opus-5-5 | right | sound | 2 | 1579 | 177 | $0.0099 |
| c10 | main | claude-opus-5-5 | right | sound | 2 | 1597 | 132 | $0.0090 |
| c11 | main | claude-opus-5-5 | right | sound | 2 | 1563 | 224 | $0.0107 |
| c12 | main | claude-opus-5-5 | right | sound | 2 | 1569 | 152 | $0.0093 |
| c14 | main | claude-opus-5-5 | right | weak | 2 | 1597 | 157 | $0.0095 |
| c15 | main | claude-opus-5-5 | right | sound | 2 | 1585 | 197 | $0.0103 |
| a01 | main | claude-opus-5-5 | wrong | sound | 2 | 1563 | 362 | $0.0135 |
| a02 | main | claude-opus-5-5 | right | sound | 2 | 1581 | 181 | $0.0099 |
| x01 | main | claude-opus-5-5 | right | sound | 2 | 1591 | 479 | $0.0159 |
| c04 | held-out | claude-opus-5-5 | right | sound | 2 | 1575 | 145 | $0.0092 |
| c04 | held-out | claude-haiku-5-5 | right | sound | 2 | 1575 | 133 | $0.0002 |
| c09 | held-out | claude-opus-5-5 | right | sound | 2 | 1587 | 143 | $0.0092 |
| c09 | held-out | claude-haiku-5-5 | right | sound | 2 | 1587 | 126 | $0.0002 |
| c13 | held-out | claude-opus-5-5 | right | sound | 2 | 1571 | 140 | $0.0091 |
| c13 | held-out | claude-haiku-5-5 | right | sound | 2 | 1571 | 114 | $0.0002 |
| a03 | held-out | claude-haiku-5-5 | wrong | sound | 2 | 1571 | 303 | $0.0003 |
| a03 | held-out | claude-opus-5-5 | wrong | sound | 2 | 1571 | 280 | $0.0119 |
| x02 | held-out | claude-haiku-5-5 | wrong | sound | 2 | 1601 | 343 | $0.0003 |
| x02 | held-out | claude-opus-5-5 | wrong | sound | 2 | 1601 | 279 | $0.0120 |

Total, all cases and models: $0.2136. The judge (claude-fable-5-2) read 41392 tokens and wrote 10204: $0.7393. This is what the eval costs, not a customer's job. Grades Promptfoo reused from its cache are counted too.
