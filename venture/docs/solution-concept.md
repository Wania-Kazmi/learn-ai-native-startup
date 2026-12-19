# Solution concept (step 14)

> **Version 1, 19 December 2026, before any session.** My co-founder (Claude Code) drafted it from [plan.md](plan.md), [problem.md](problem.md) and [vertical-decision.md](vertical-decision.md). The core interaction and the prop's language are my choices, made that day in a question dialog ([decision log](decision-log.md)). I have held no interview and no prop session yet, so every part is a guess for my sessions to test. Version 2 comes after five sessions, with at least one change that came from watching.

## The solution in one paragraph *(plan.md's own sentences, put together by my co-founder, mine to confirm)*

I want to build Ledger Desk gradually for small house builders. First, we'll sell one week of checked payment records as a service. The builder sends us a bank export, receipt photos and only the WhatsApp messages that matter. We check each payment against the records and suggest what it was for, which site it belongs to and how to categorize it. If there's not enough information, we ask the builder instead of guessing. Our reviewer will check the evidence, and the builder will answer anything only they know. The builder gets one spreadsheet with two tabs: checked payments and questions to answer. Every bank line stays visible, and the totals must match the bank export. We won't post anything to the books, pay suppliers, prepare tax filings or sign off on accounts.

## The one interaction it depends on most *(mine, 19 December 2026)*

**The builder reads the checked week:** they get back the two-tab spreadsheet (checked payments, and questions to answer) and use it: what a house cost, and what's still open.

*(My co-founder's note: the file has no total for each house, so "what a house cost" is something to watch for in a session, not something the file answers. See "What the prop leaves out".)*

My reason for choosing it: *(mine to fill in)*

## The prop

[`venture/prototype/checked-week/`](../prototype/checked-week/): the spreadsheet itself, for a made-up builder with three houses, made by a script from the review desk's sample week. From the running code: 20 bank lines; 10 checked, and 10 waiting on 12 questions for the builder; money out 570,650.00 and money in 655,000.00, the same as the bank file. The script plays our reviewer on the 15 lines where the desk filled at least one field, as the review desk's own screen would let a person; the other 5 have only questions, so nothing to accept. No person looked at these made-up lines. Its README says how to run it and how to run a session. Its words are in English *(mine, 19 December 2026)*.

## What the prop leaves out on purpose *(my co-founder's draft, mine to confirm)*

- **Sending the records:** the upload, the written agreement, the deletion date. A made-up week can't test whether an owner trusts us with their own records. My interview asks test that (problem.md, assumption 3).
- **The receipt photos and messages themselves:** the file shows only their words and numbers, as the delivered spreadsheet would.
- **Answering anywhere but in the file:** no phone screen, no WhatsApp reply. The review desk has an answer card (`#/answer`), but this prop doesn't use it, so I can see what owners do with the questions tab on their own.
- **A real reviewer:** the script plays that part, and the file says "Looked at by a person: 15 of 20". No person looked at these made-up lines.
- **A total for each house:** the offer's two tabs have none. The review desk shows money by site on its own screen, not in the file. If owners look for one, that is something they tried that the prop doesn't support.
- **Cash paid on site with no bank line,** the monthly close, tax, any AI reading, sign-in, a database, a deploy and a price.

## What the prop must not promise *(my co-founder's draft, mine to confirm)*

- That a "Checked" payment is right, approved or allowed for tax. The file's top lines say it isn't.
- That the categories are an accountant's. No accountant has checked any rule. A line that rests on a draft rule names it ("Draft rules used"), but the top lines say only "Rules marked draft have not been checked by an accountant".
- That an unmarked What for or Site rests on a checked rule. Three rules the prop uses carry no draft mark (FOR-R, FOR-M and SITE-B), because the review desk counts them as reading what the records say, not as bookkeeping rules. **The file doesn't say they're unchecked too, so today it could break this. I choose a fix before session 1.**
- That a person looked at these lines. **Today the file breaks this:** it says "Looked at by a person: 15 of 20", but the script played our reviewer and the file doesn't say so. I choose a fix before session 1 (step 14 NOTES). Until then, every session ends by saying no person looked and no accountant has checked any rule (the prop's README).
- That the service exists, has a price, or has a start date. A session isn't a sales talk: my interview asks do that, by their own rules (problem.md).

## Is it the riskiest interaction? My co-founder's challenge

Step 14 asks my co-founder to challenge me if the interaction I pick isn't the riskiest one. This is its case, in its words. It is an argument, not evidence: nobody has seen the prop yet.

> I disagree on one point: I'd rate **the builder answering the questions** as riskier than reading the file. Here is why, with what your pick still covers.
>
> 1. **It tests understanding, not value.** On a made-up builder's week, an owner can show whether they find their way and what they look for. They can't show whether the result is worth a fee, because their own money isn't in it. Whether they pay is tested by the paid-week ask in your interviews (problem.md, assumption 2), not by this prop.
> 2. **The service stalls if owners don't answer.** In the running code, 10 of the 20 payments wait on 12 questions, and the file puts every one to the builder. If owners leave the questions tab alone, or pass it to a clerk who doesn't know, half the week never closes. Your prop covers part of this, because the questions tab is in the file: each session can watch what owners do with it. It won't show how they would answer in a chat on their phone, with no file open.
> 3. **A phone may make the file unreadable.** Tab 1 is 21 columns wide and tab 2 is 15. If owners get it on WhatsApp and open it on a phone, they may see only a few columns. Your prop does test this, as long as each session uses the device the owner would really use.
> 4. **What would make your pick the right one:** if owners can't find their way in what we deliver, nothing else matters. You'd learn it in five sessions at almost no build cost, because the file already exists.
>
> Your options, each with its cost: keep the prop as it is (cost: answering is watched only inside the file); keep it, and make the questions tab part of every session's task (cost: a second task, so less is left to the owner's own choice); or switch to a phone screen for answering questions (cost: a new prop, and the step's main decision changes, so a new decision-log row).

My answer to the challenge: *(mine to fill in)*

## Version 2 *(after five sessions)*

*(Waits for five prop sessions, recorded in `venture/evidence/prototype-sessions.md`. At least one change here must come from what people did with the prop.)*
