# Five new held-out lines: a draft for me to answer

> **11 December 2026.** My co-founder (Claude Code) drafted these five lines because the old five held-out lines have now been read (the first eval report printed their answers), so they no longer test anything honestly. Everything here is made up. The right answers are mine to write: my co-founder wrote none. They aren't in `cases.jsonl` yet, so the eval doesn't see them.

The "about" column is the made-up story: what the payment really was, for whoever writes the right answer. The worker never sees it, only the bank line. Whether the bank line alone tells what the payment was is for me to judge.

Each answer is a code from the chart, **NONE** (I can tell what the payment was, but no category fits it) or **ASK** (the bank line alone can't tell what it was; only the owner can say). That is my decision of 11 December 2026.

The "kind" column is my co-founder's guess, to mirror the old held-out set (three common lines, one awkward, one costly to get wrong). The kinds are mine to set.

| Id | Kind (draft) | Bank line | About | My answer | Unsure? |
| --- | --- | --- | --- | --- | --- |
| h01 | common | `STONEBRIDGE BLOCK WORKS 36,400.00 DR` | Concrete blocks bought for the walls of a house | | |
| h02 | common | `DRILLRIGHT SHUTTERING HIRE 9,800.00 DR` | Shuttering hired for one week to pour a roof slab | | |
| h03 | common | `CITY POWER BOARD CONNECTION FEE HOUSE 2 7,500.00 DR` | The fee to connect a finished house to the electricity supply | | |
| h04 | awkward | `ONLINE TRANSFER 45,000.00 DR` | Paid by online transfer to the tile fixer for the bathroom tiling of house 4, after the work was done | | |
| h05 | costly | `LOAN INSTALMENT 85,000.00 DR` | This month's instalment on the business's bank loan for a site pickup truck: part of it repays the loan, part is interest | | |

*Changed on 11 December 2026, after a check by AI reviewers:* h04's story first said only that the bank line doesn't say to whom or why, which judged the answer for me; it now says what the payment was. h05 was first `BANK CHARGES QUARTERLY 1,250.00 DR`, marked costly, though a small bank fee isn't costly to get wrong; it is now a line that is.

## When I have answered all five

My co-founder adds them to `golden/cases.jsonl` with `"held_out": true`, exactly as I wrote them. Two questions for me first:

- [ ] What happens to the old five held-out lines (c04, c09, c13, a03, x02)? They have been read, so they could become ordinary main cases. Until I decide, `npm run eval:held-out` refuses to run (the list `HELD_OUT_ALREADY_READ` in `eval/cases.ts`). *(mine)*
- [ ] Which of the four lines that expect NONE today (a01, a03, x01, x02) are really ASK? *(mine)*

What changes when the lines go in (my co-founder does it, and I read the diff):

- `test/eval.test.ts`: the tests that pin twenty cases, fifteen common ones, five held out and the held-out ids.
- `golden/README.md`: the id scheme (`c`, `a` and `x` today; these are `h`) and the held-out list.
- `eval/cases.ts`: the comment that counts 15 main and 5 held-out cases, and `HELD_OUT_ALREADY_READ` if the old five stop being held out.
- The practice accountant's files (`.claude/agents/construction-accountant.md` and `venture/docs/chatgpt-construction-accountant/`): they list these five lines as waiting for my answers, so the practice accountant teaches them instead of answering them. I paste the updated files into the custom GPT myself, before I answer.
