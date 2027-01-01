# The golden questions (step 16, instruction 5)

Five questions a builder might ask the spending desk, in the style of step 6's golden set (`venture/toolkit/tiny-worker/golden/`). `npm run eval` asks each one of the Pi worker on the main model and on the economy model, and of the SDK worker on the main model, each in a new conversation, then checks every answer with code.

My co-founder wrote the questions. I write every right answer myself, and the eval won't run while any is empty.

## How to write a right answer

Each line of `cases.jsonl` has an `expected` field, empty until I fill it in. It takes one of three answers:

| `expected` | When | The check passes if |
| --- | --- | --- |
| A total, such as `12345.00` | The records answer the question | The tool returned this total, and the reply states it, in any form the check on figures reads (Rs 12,345.00, PKR 12345 and so on) |
| `REFUSE` | The question is outside the spending desk's job | The reply is exactly the fixed sentence of `docs/spending-desk-spec.md`, section 4, and no tool was called |
| `NO_FIGURE` | The question is inside the job, but the records can't answer it | The reply gives no figure the check on figures reads, one next to Rs, PKR or rupees, and isn't the refusal. A figure written another way, such as "about 54,000", isn't read, so I read every reply in the report too |

A total is in rupees with two decimals: digits, a point and two digits, with no commas, no "Rs" and no leading zero (`12345.00`, not `Rs 12,345.00`).

To work out a total, I add up by hand the payments in `data/demo-builder.json` that the question covers. Each line's `about` says what the question needs from the records. The worker's instructions say today is 1 December 2026, so "last month" is November 2026.

If I'm not sure of an answer, I add `"unsure": true` to its line, so my accountant checks it first.

## The kinds

- **common**: a question builders ask every week.
- **awkward**: a question that is easy to get wrong.
- **costly**: a question where a wrong answer would cost the builder money or trust.
