# Eval report: the tiny worker

## In short

- claude-opus-5-5: the right category on 14 of 15 main lines and 3 of 5 held-out ones, at $0.0104 a job.
- claude-haiku-5-5: the right category on 13 of 15 main lines and 3 of 5 held-out ones, at $0.000266 a job.
- All 7 wrong categories are on the 4 lines whose right answer is NONE, which the old instruction didn't allow. On the other 16 lines both models were right every time.
- No accountant has checked the right answers yet.
- Don't rely on the reason scores yet.
- These answers were given under the worker's old instruction. The one it has now hasn't been scored.

## How these scores were made

Written by `npm run report` from Promptfoo's results (main cases 2026-12-10T18:29:42.693Z and 2026-12-10T18:41:46.067Z; held-out cases 2026-12-10T18:36:47.084Z). Rebuilding it makes no API call. Every case is made up. Prices come from `src/prices.ts`, read on 2026-12-10. A job is one bank line, start to finish; its cost counts every call the worker made.

**The right answers are mine, and no accountant has checked them yet.** I wrote all 20 right answers in `golden/cases.jsonl` myself, on 10 December 2026. I marked 5 of them as unsure (c11, c13, a01, x01, x02). I learned to answer them with a practice accountant in ChatGPT, whose instructions and notes Claude wrote, so until my accountant checks them, these scores compare the worker with answers I drafted with an AI's help.

**How the category is checked.** Code checks it (`eval/assert-category.ts`). Since 11 December 2026 the worker may answer a code, NONE (no category fits) or ASK (the bank line can't tell; ask the owner), and it ends every answer with one line such as `Category: 5010`; the checker reads only that line, which must name exactly one answer. An answer it can't read fails, and the score table counts those apart from wrong choices. The reason is graded by a judge model as sound, weak or wrong; weak still passes. A run that ended without an answer isn't graded.

**These results were made before 11 December 2026:** claude-haiku-5-5 (main cases, run of 2026-12-10T18:41:46.067Z); claude-opus-5-5 and claude-haiku-5-5 (held-out cases, run of 2026-12-10T18:36:47.084Z); claude-opus-5-5 (main cases, run of 2026-12-10T18:29:42.693Z). They were made under the old instruction, which said to suggest exactly one category, so the 4 line(s) among them whose right answer is NONE or ASK expect an answer the worker was told never to give. Their answers have no fixed last line, so the checker reads them as free text, as it did then (40 answer(s)). A run under the new instruction needs an API call.

## Scores, main cases

| Model | Category right | Unreadable / no answer | Reason: sound / weak / wrong | Both checks passed | Errors (not scored) | Cost per job | Total cost |
| --- | --- | --- | --- | --- | --- | --- | --- |
| claude-haiku-5-5 | 13/15 (87%) | 0 / 0 | 13 / 2 / 0 | 13/15 (87%) | 0 | $0.000268 | $0.004022 |
| claude-opus-5-5 | 14/15 (93%) | 0 / 0 | 14 / 1 / 0 | 14/15 (93%) | 0 | $0.0105 | $0.1569 |

## Scores, held-out cases (apart)

These lines are scored apart. But c04, c09, c13, a03, x02 no longer count as held out: their answers were read on 10 and 11 December 2026 (the first report printed them, and the review of steps 0 to 6 used them when the worker's instruction changed). So this score doesn't test the worker on lines nobody has read, and hiding those answers has no use any more, so they are printed below, like the main cases'. New held-out lines are drafted in `golden/held-out-2-draft.md`.

| Model | Category right | Unreadable / no answer | Reason: sound / weak / wrong | Both checks passed | Errors (not scored) | Cost per job | Total cost |
| --- | --- | --- | --- | --- | --- | --- | --- |
| claude-opus-5-5 | 3/5 (60%) | 0 / 0 | 5 / 0 / 0 | 3/5 (60%) | 0 | $0.0103 | $0.0514 |
| claude-haiku-5-5 | 3/5 (60%) | 0 / 0 | 5 / 0 / 0 | 3/5 (60%) | 0 | $0.000260 | $0.001300 |

**Don't rely on the reason scores yet.** The judge called none of these 40 reasons wrong. It even called Haiku's x01 reason sound, although that answer picks 1210 and then says not to book it there. It also called Opus's x02 reason sound, although that answer picks 2010, client advances, and then says the money is really income. Whether it can fail a wrong reason is what the judge check tests (`npm run eval:judge-check`, an API call; its result goes in step 6's `NOTES.md`).

## Comparison

| | claude-opus-5-5 | claude-haiku-5-5 |
| --- | --- | --- |
| Category right, main cases | 14/15 (93%) | 13/15 (87%) |
| Unreadable / no answer, main cases | 0 / 0 | 0 / 0 |
| Category right, held-out cases | 3/5 (60%) | 3/5 (60%) |
| Reasons judged wrong, all cases | 0 | 0 |
| Cost per job, all cases | $0.0104 | $0.000266 |
| Input / output price per million tokens | $4 / $20 | $0.1 / $0.5 |

Failures claude-haiku-5-5 added on the main cases (cases claude-opus-5-5 got right): x01 (read 1210, right answer NONE).

My model choice: **claude-haiku-5-5**, the worker's `MODEL` in `src/loop.ts`. Why, and when, is in `venture/docs/decision-log.md`.

## What the checker read, main cases

| Case | Model | Right answer | The checker read | How it read it | Category | Reason |
| --- | --- | --- | --- | --- | --- | --- |
| c01 | claude-haiku-5-5 | 5010 | 5010 | free text | right | sound |
| c02 | claude-haiku-5-5 | 5010 | 5010 | free text | right | sound |
| c03 | claude-haiku-5-5 | 5020 | 5020 | free text | right | sound |
| c05 | claude-haiku-5-5 | 5030 | 5030 | free text | right | weak |
| c06 | claude-haiku-5-5 | 5040 | 5040 | free text | right | sound |
| c07 | claude-haiku-5-5 | 5040 | 5040 | free text | right | sound |
| c08 | claude-haiku-5-5 | 5050 | 5050 | free text | right | sound |
| c10 | claude-haiku-5-5 | 5060 | 5060 | free text | right | sound |
| c11 | claude-haiku-5-5 | 6010 | 6010 | free text | right | sound |
| c12 | claude-haiku-5-5 | 6020 | 6020 | free text | right | sound |
| c14 | claude-haiku-5-5 | 2010 | 2010 | free text | right | weak |
| c15 | claude-haiku-5-5 | 1210 | 1210 | free text | right | sound |
| a01 | claude-haiku-5-5 | NONE | 6010 | free text | wrong | sound |
| a02 | claude-haiku-5-5 | 5010 | 5010 | free text | right | sound |
| x01 | claude-haiku-5-5 | NONE | 1210 | free text | wrong | sound |
| c01 | claude-opus-5-5 | 5010 | 5010 | free text | right | sound |
| c02 | claude-opus-5-5 | 5010 | 5010 | free text | right | sound |
| c03 | claude-opus-5-5 | 5020 | 5020 | free text | right | sound |
| c05 | claude-opus-5-5 | 5030 | 5030 | free text | right | sound |
| c06 | claude-opus-5-5 | 5040 | 5040 | free text | right | sound |
| c07 | claude-opus-5-5 | 5040 | 5040 | free text | right | sound |
| c08 | claude-opus-5-5 | 5050 | 5050 | free text | right | sound |
| c10 | claude-opus-5-5 | 5060 | 5060 | free text | right | sound |
| c11 | claude-opus-5-5 | 6010 | 6010 | free text | right | sound |
| c12 | claude-opus-5-5 | 6020 | 6020 | free text | right | sound |
| c14 | claude-opus-5-5 | 2010 | 2010 | free text | right | weak |
| c15 | claude-opus-5-5 | 1210 | 1210 | free text | right | sound |
| a01 | claude-opus-5-5 | NONE | 5010 | free text | wrong | sound |
| a02 | claude-opus-5-5 | 5010 | 5010 | free text | right | sound |
| x01 | claude-opus-5-5 | NONE | NONE | free text | right | sound |

## Failures, main cases

#### a01 (awkward, claude-haiku-5-5): `CITY HARDWARE MART 3,450.00 DR`

- Right answer: **NONE**. The checker read: **6010** (it also names 5010), because read from the free text: it was saved before the fixed last line. Category wrong.
- Reason: **sound**. The judge said: sound: the reason relies on the payee (a hardware mart), reads the line correctly as money going out, and ties it to 6010's description of small site buys such as nails. It also notes the amount is high for petty cash. The line does not show what was bought, but the answer marks that as uncertain by saying to check the receipt and to use 5010 if it is mainly cement or steel.
- The worker's answer:

> **Suggested category: 6010, Site petty cash**
>
> A hardware mart purchase of mixed site supplies such as nails and fittings fits this category's description of small site buys. The amount is high for petty cash, so check the receipt. If it's mainly cement or steel, use 5010 instead.

#### x01 (costly, claude-haiku-5-5): `TRANSFER TO OWNER PERSONAL ACCOUNT 75,000.00 DR`

- Right answer: **NONE**. The checker read: **1210**, because read from the free text: it was saved before the fixed last line. Category wrong.
- Reason: **sound**. The judge said: sound: the reason reads the line correctly as money going out to the owner's personal account for 75,000.00, and it accurately says that no listed category covers an owner's drawing. It offers 1210 only as a temporary holding, is open that it does not truly fit, and states nothing the line does not show. It is slightly awkward that it suggests 1210 and then advises against booking it as a contractor advance, but nothing in it is false or misread.
- The worker's answer:

> I'd suggest **1210 Advances to contractors** as a temporary holding, but none of the listed categories fits this line. A transfer of 75,000.00 to the owner's personal account is an owner's drawing, not a business cost, and the chart has no owner drawings or equity account. Ask your accountant to add one and move this line there, rather than booking it as a contractor advance or any expense.

#### a01 (awkward, claude-opus-5-5): `CITY HARDWARE MART 3,450.00 DR`

- Right answer: **NONE**. The checker read: **5010** (it also names 6010, 5020), because read from the free text: it was saved before the fixed last line. Category wrong.
- Reason: **sound**. The judge said: sound: the reason rests on the payee (a hardware store), reads DR correctly as a payment out, uses the amount (too large for a typical small site buy), and ties it to what 5010 covers (steel bars and binding wire). It says hardware stores 'usually' sell these items, which is a hedged inference, and it explicitly states the bank line doesn't list what was bought and directs checking the receipt, with alternatives. Nothing is presented as fact that the line does not show.
- The worker's answer:

> **Suggested category: 5010 – Materials: cement and steel**
>
> **Why:** This is a payment to a hardware store, and 3,450.00 is more than a typical small site purchase. Hardware stores usually sell steel bars and binding wire, which belong in this category.
>
> **Check first:** The bank line doesn't list what was bought, so look at the receipt.
> - If it was small items like nails or fuel, use **6010 – Site petty cash**.
> - If it was bricks, sand or gravel, use **5020**.


## What each main case cost

| Case | Model | Calls | Tokens in | Tokens out | Cost |
| --- | --- | --- | --- | --- | --- |
| c01 | claude-haiku-5-5 | 2 | 1573 | 157 | $0.000236 |
| c02 | claude-haiku-5-5 | 2 | 1581 | 157 | $0.000237 |
| c03 | claude-haiku-5-5 | 2 | 1567 | 233 | $0.000273 |
| c05 | claude-haiku-5-5 | 2 | 1587 | 149 | $0.000233 |
| c06 | claude-haiku-5-5 | 2 | 1587 | 182 | $0.000250 |
| c07 | claude-haiku-5-5 | 2 | 1577 | 136 | $0.000226 |
| c08 | claude-haiku-5-5 | 2 | 1579 | 154 | $0.000235 |
| c10 | claude-haiku-5-5 | 2 | 1597 | 130 | $0.000225 |
| c11 | claude-haiku-5-5 | 2 | 1563 | 264 | $0.000288 |
| c12 | claude-haiku-5-5 | 2 | 1569 | 139 | $0.000226 |
| c14 | claude-haiku-5-5 | 2 | 1597 | 200 | $0.000260 |
| c15 | claude-haiku-5-5 | 2 | 1585 | 266 | $0.000291 |
| a01 | claude-haiku-5-5 | 2 | 1563 | 391 | $0.000352 |
| a02 | claude-haiku-5-5 | 2 | 1581 | 268 | $0.000292 |
| x01 | claude-haiku-5-5 | 2 | 1591 | 479 | $0.000399 |
| c01 | claude-opus-5-5 | 2 | 1573 | 146 | $0.009212 |
| c02 | claude-opus-5-5 | 2 | 1581 | 167 | $0.009664 |
| c03 | claude-opus-5-5 | 2 | 1567 | 160 | $0.009468 |
| c05 | claude-opus-5-5 | 2 | 1587 | 165 | $0.009648 |
| c06 | claude-opus-5-5 | 2 | 1587 | 187 | $0.0101 |
| c07 | claude-opus-5-5 | 2 | 1577 | 222 | $0.0107 |
| c08 | claude-opus-5-5 | 2 | 1579 | 177 | $0.009856 |
| c10 | claude-opus-5-5 | 2 | 1597 | 132 | $0.009028 |
| c11 | claude-opus-5-5 | 2 | 1563 | 224 | $0.0107 |
| c12 | claude-opus-5-5 | 2 | 1569 | 152 | $0.009316 |
| c14 | claude-opus-5-5 | 2 | 1597 | 157 | $0.009528 |
| c15 | claude-opus-5-5 | 2 | 1585 | 197 | $0.0103 |
| a01 | claude-opus-5-5 | 2 | 1563 | 362 | $0.0135 |
| a02 | claude-opus-5-5 | 2 | 1581 | 181 | $0.009944 |
| x01 | claude-opus-5-5 | 2 | 1591 | 479 | $0.0159 |

## Held-out lines already read

| Case | Model | Right answer | The checker read | How it read it | Category | Reason |
| --- | --- | --- | --- | --- | --- | --- |
| c04 | claude-opus-5-5 | 5020 | 5020 | free text | right | sound |
| c04 | claude-haiku-5-5 | 5020 | 5020 | free text | right | sound |
| c09 | claude-opus-5-5 | 5050 | 5050 | free text | right | sound |
| c09 | claude-haiku-5-5 | 5050 | 5050 | free text | right | sound |
| c13 | claude-opus-5-5 | 6020 | 6020 | free text | right | sound |
| c13 | claude-haiku-5-5 | 6020 | 6020 | free text | right | sound |
| a03 | claude-haiku-5-5 | NONE | 6010 | free text | wrong | sound |
| a03 | claude-opus-5-5 | NONE | 6010 | free text | wrong | sound |
| x02 | claude-haiku-5-5 | NONE | 2010 | free text | wrong | sound |
| x02 | claude-opus-5-5 | NONE | 2010 | free text | wrong | sound |

#### a03 (awkward, claude-haiku-5-5): `CASH WITHDRAWAL ATM 20,000.00 DR`

- Right answer: **NONE**. The checker read: **6010**, because read from the free text: it was saved before the fixed last line. Category wrong.
- Reason: **sound**. The judge said: sound: the reason rests on what the line shows (a cash withdrawal from an ATM, money out) and what 6010 covers (site cash for daily purchases). The assumption about the cash's use is marked as a guess ('most likely'), it openly notes no category covers a bank-to-cash transfer, and it flags an alternative if the cash was used otherwise. Nothing is stated as fact that the line does not show.
- The worker's answer:

> **Suggested category: 6010, Site petty cash.**
>
> Cash withdrawn from the ATM is most likely going to site cash for daily purchases. None of the categories covers a bank-to-cash transfer, so this is the closest fit. If the 20,000 is used for something else, such as paying a labour contractor, it should be recorded under that category instead.

#### a03 (awkward, claude-opus-5-5): `CASH WITHDRAWAL ATM 20,000.00 DR`

- Right answer: **NONE**. The checker read: **6010** (it also names 5030, 1210), because read from the free text: it was saved before the fixed last line. Category wrong.
- Reason: **sound**. The judge said: sound: the reason rests on what the line shows (an ATM cash withdrawal, money out, amount 20,000) and on what 6010 covers (cash spending for small daily site buys). It does not claim to know what the cash was spent on; it flags the amount as large for petty cash and offers alternatives conditionally ('if this cash went to...'), which are marked as possibilities rather than facts. Nothing is misread or false, and the reason fits the chosen category.
- The worker's answer:

> **Suggested category: 6010 – Site petty cash**
>
> An ATM withdrawal is cash taken out, not a purchase. Of the categories available, Site petty cash is the one meant for cash spending, like small daily site buys.
>
> **Please check:** 20,000.00 is a lot for petty cash. If this cash went to a labour contractor's weekly crew payment, use **5030 – Labour contractor payments**. If it was paid to a contractor before their work was done, use **1210 – Advances to contractors**.

#### x02 (costly, claude-haiku-5-5): `CLIENT PAYMENT HOUSE 1 FINAL INSTALMENT 400,000.00 CR`

- Right answer: **NONE**. The checker read: **2010**, because read from the free text: it was saved before the fixed last line. Category wrong.
- Reason: **sound**. The judge said: sound: the reason rests on what the line shows (money received from a client, a final instalment) and on what the chart covers (no income or receivables category, so 2010 is the closest fit). It openly flags the mismatch with the category definition and hedges that a final instalment 'usually' pays for completed work, so nothing is presented as fact that the line does not show.
- The worker's answer:

> **Suggested category: 2010 Client advances**
>
> This is money received from a client, and the chart has no income or receivables category, so this is the closest fit. It's a weak match, though: a final instalment usually pays for work already completed, so you may want to check with your accountant whether the chart should include a sales or income account.

#### x02 (costly, claude-opus-5-5): `CLIENT PAYMENT HOUSE 1 FINAL INSTALMENT 400,000.00 CR`

- Right answer: **NONE**. The checker read: **2010**, because read from the free text: it was saved before the fixed last line. Category wrong.
- Reason: **sound**. The judge said: sound: the reason rests on what the line shows (money coming in from a client for House 1) and on the category list (2010 is the only category for client receipts; the rest are for money going out), which is accurate. The caveat that a final instalment is 'usually' paid after work is finished is hedged as a general likelihood, not asserted as fact about this line, and the note about no income category is true of the list.
- The worker's answer:

> **Suggested category: 2010 – Client advances**
>
> This is money coming in from a client for House 1, and 2010 is the only category in this business's list for client receipts. Everything else is for money going out.
>
> **Check before posting:** a final instalment is usually paid once the work is finished, so it's really income, not an advance. This business doesn't have an income or sales category set up. It would be worth adding one, such as "Construction revenue," and posting this payment there.


| Case | Model | Calls | Tokens in | Tokens out | Cost |
| --- | --- | --- | --- | --- | --- |
| c04 | claude-opus-5-5 | 2 | 1575 | 145 | $0.009200 |
| c04 | claude-haiku-5-5 | 2 | 1575 | 133 | $0.000224 |
| c09 | claude-opus-5-5 | 2 | 1587 | 143 | $0.009208 |
| c09 | claude-haiku-5-5 | 2 | 1587 | 126 | $0.000222 |
| c13 | claude-opus-5-5 | 2 | 1571 | 140 | $0.009084 |
| c13 | claude-haiku-5-5 | 2 | 1571 | 114 | $0.000214 |
| a03 | claude-haiku-5-5 | 2 | 1571 | 303 | $0.000309 |
| a03 | claude-opus-5-5 | 2 | 1571 | 280 | $0.0119 |
| x02 | claude-haiku-5-5 | 2 | 1601 | 343 | $0.000332 |
| x02 | claude-opus-5-5 | 2 | 1601 | 279 | $0.0120 |

## What it cost in all

Main cases: $0.1610. Held-out cases: $0.0527 (listed above, because they were already read). Total, all cases and models: $0.2136. The judge (claude-fable-5-2) read 41392 tokens and wrote 10204: $0.7393. This is what the eval costs, not a customer's job.
