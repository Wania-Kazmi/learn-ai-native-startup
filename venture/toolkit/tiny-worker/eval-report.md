# Eval report: the tiny worker

Written by `npm run report` from Promptfoo's results (main cases 2026-12-10T18:29:42.693Z and 2026-12-10T18:41:46.067Z; held-out cases 2026-12-10T18:36:47.084Z). Rebuilding it makes no API call. Every case is made up. Prices come from `src/prices.ts`, read on 2026-12-10. A job is one bank line, start to finish; its cost counts every call the worker made.

**The right answers are mine, and no accountant has checked them yet.** I wrote all 20 right answers in `golden/cases.jsonl` myself (the first 20 on 10 December 2026). I marked 5 of them as unsure (c11, c13, a01, x01, x02). I learned to answer them with a practice accountant in ChatGPT, whose instructions and notes Claude wrote, so until my accountant checks them, these scores compare the worker with answers I drafted with an AI's help.

**How the category is checked.** Code checks it (`eval/assert-category.ts`). Since 11 December 2026 the worker may answer a code, NONE (no category fits) or ASK (the bank line can't tell; ask the owner), and it ends every answer with one line such as `Category: 5010`; the checker reads only that line, which must name exactly one answer. An answer it can't read fails, and the score table counts those apart from wrong choices. The reason is graded by a judge model as sound, weak or wrong; weak still passes. A run that ended without an answer isn't graded.

**These results were made before 11 December 2026:** claude-haiku-5-5 (main cases, run of 2026-12-10T18:41:46.067Z); claude-opus-5-5 and claude-haiku-5-5 (held-out cases, run of 2026-12-10T18:36:47.084Z); claude-opus-5-5 (main cases, run of 2026-12-10T18:29:42.693Z). They were made under the old instruction, which said to suggest exactly one category, so the 4 line(s) among them whose right answer is NONE or ASK expect an answer the worker was told never to give. Their answers have no fixed last line, so the checker reads them as free text, as it did then (40 answer(s)). A run under the new instruction needs an API call.

## Scores, main cases

| Model | Category right | Unreadable / no answer | Reason: sound / weak / wrong | Both checks passed | Errors (not scored) | Cost per job | Total cost |
| --- | --- | --- | --- | --- | --- | --- | --- |
| claude-haiku-5-5 | 13/15 (87%) | 0 / 0 | 13 / 2 / 0 | 13/15 (87%) | 0 | $0.000268 | $0.004022 |
| claude-opus-5-5 | 14/15 (93%) | 0 / 0 | 14 / 1 / 0 | 14/15 (93%) | 0 | $0.0105 | $0.1569 |

## Scores, held-out cases (apart)

Only the score is printed here. But c04, c09, c13, a03, x02 no longer count as held out: their answers were read on 10 and 11 December 2026 (the first report printed them, and the review of steps 0 to 6 used them when the worker's instruction changed). So this score doesn't test the worker on lines nobody has read. New held-out lines are drafted in `golden/held-out-2-draft.md`.

| Model | Category right | Unreadable / no answer | Reason: sound / weak / wrong | Both checks passed | Errors (not scored) | Cost per job | Total cost |
| --- | --- | --- | --- | --- | --- | --- | --- |
| claude-opus-5-5 | 3/5 (60%) | 0 / 0 | 5 / 0 / 0 | 3/5 (60%) | 0 | $0.0103 | $0.0514 |
| claude-haiku-5-5 | 3/5 (60%) | 0 / 0 | 5 / 0 / 0 | 3/5 (60%) | 0 | $0.000260 | $0.001300 |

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

Main cases: $0.1610. Held-out cases: $0.0527 (not listed one by one). Total, all cases and models: $0.2136. The judge (claude-fable-5-2) read 41392 tokens and wrote 10204: $0.7393. This is what the eval costs, not a customer's job. Grades Promptfoo reused from its cache are counted too.
