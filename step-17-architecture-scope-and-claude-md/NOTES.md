# Step 17: Architecture, Scope and CLAUDE.md

**Done when** *(my co-founder's draft, mine to confirm in my own words)*: I've chosen Ledger Desk's first complete slice and logged it. `venture/product/CLAUDE.md` holds the slice's architecture decisions, each with its reason. `venture/product/docs/architecture.md` maps the product onto the four layers and the book's six, names the three records, and marks each part slice or later. `venture/docs/scope.md` says what the MVP does and doesn't, with an evidence rule that has refused one idea of mine. `venture/product/spec.md` has at least eight failure cases, written by me before any of the slice's code and checked with my accountant. `venture/docs/data-permission.md` lists the data the slice touches, with the permission requests pending until I have pilot builders.

## The candidate slices (instruction 2)

The step asks me to write three candidates myself first. I didn't. On 22 December 2026 my co-founder listed four, from my own files and the step's own examples, and I chose in a question dialog. No builder has been interviewed, so whether a pilot builder would pay for any of them alone is unknown.

| Candidate | What it really includes | What it leaves out |
| --- | --- | --- |
| **One checked week** (my choice) | My first offer: a week's bank export, receipt photos and the messages that matter in; one spreadsheet back, checked payments and questions to answer. Someone must agree to check each week, and my accountant's yes covers only the rules | Posting to the books, the monthly close, tax, and cash paid with no bank line |
| The monthly close | A month of books kept and closed, then signed by my accountant: the step's own example. My plan makes it a later, separate offer, and my accountant hasn't agreed to sign months | Tax and payroll |
| The checked week, plus questions | The checked week, and the builder asking questions answered from those checked records: the step's "asking it" | Posting to the books, the close and tax |
| Expenses as they happen | An expense sent with a receipt photo, recorded against the right house: the step's "telling it" | A weekly file, the bank match, the close and tax |

**My reason for the choice:** *(mine to fill in)*. It's logged in `venture/docs/decision-log.md`, 22 December 2026, with my three other choices that day: the slice's channels (a private page from a signed link), keeping my foundation choice open until step 16's live run, and cash paid on site as the idea to test against the evidence rule.

## What my co-founder drafted (instructions 3, 4 and 6)

The step's prompts ask to see changes before they're written. My co-founder wrote them directly, as I asked it to work, and I read the whole diff before I commit.

- **`venture/product/CLAUDE.md`**, now 91 lines, under the step's 120 *(it had grown to 144 by step 22; on 31 December 2026 my co-founder cut it to 118, moving the long text about where each job runs to `docs/architecture.md`)*: the slice, the architecture as one core with two faces, the three records, dependencies to avoid, trade-offs I accept, a "never" list and the commands. Each decision has its reason.
- **`venture/product/docs/architecture.md`:** the four layers and the book's six, each part marked slice or later with its step, the three records named, a draft role contract, eight flags and what's still mine to decide. The step asks me to sketch it first by hand. I didn't: my co-founder drew it from my answers, and it's mine to redraw.
- **`venture/docs/scope.md`:** what the MVP does, ten things that wait and why, the evidence rule (its draft, mine to confirm), and the rule applied to cash paid on site.
- **`venture/product/docs/sessions/template.md`** and an empty **`log.md`**.
- **`venture/docs/data-permission.md`:** the data the slice touches, where else it goes, what I must settle before the first real record, the request to send, and an empty table for redacted replies.

## What my co-founder flagged

Most are in `venture/product/docs/architecture.md`, under "What my co-founder flagged" and "Still mine to decide". The biggest:

- **No rule is admitted in the KSoR yet** (architecture.md, the KSoR section), so the product can fill no field: every line would be Waiting and none Checked, though the spreadsheet still lists every bank line. My accountant's approvals are on the slice's critical path.
- **`venture/docs/review-contract.md` and `venture/ksor/knowledge/rules/` don't exist,** though instructions 2 and 5 read them. Nothing yet says who our reviewer is or what they check, and no rule can be cited.
- **Step 16's `sum_payments` tool reads `data/demo-builder.json` directly,** without a door. Step 18 puts it behind `src/dsor/`. *(Corrected 31 December 2026: step 18 didn't. The spending desk of step 16 stays a separate experiment, reading its made-up file, until my live run decides the foundation; step 28 then retires it or puts it behind the door.)*
- **A pilot before step 30** needs a written way to delete a builder's week from every store, because step 30 builds deletion (`venture/docs/data-permission.md`).
- **A signed link alone is a key:** whoever holds a forwarded link could see the week. Whether builders also sign in is mine to decide by step 20. *(Decided 26 December 2026: they sign in.)*

## Checks my co-founder ran (22 December 2026)

- **A review by four agents,** each with one lens: the step's requirements and the academy's rails; my own files and the academy's guide; honesty and privacy; consistency. They found 63 problems, many the same one seen twice. My co-founder checked each against its source and fixed the drafts. The biggest: the permission request promised more privacy than the design gives (the model provider and the logs also receive the papers), and a decision-log row gave a reason in my voice that I never gave.
- **A second check by two agents** found 21 problems left or new. 19 were fixed. One was reworded: the DSoR specification does list steps beyond the academy's summary. One wasn't a problem: the line count.
- **Links, tables and a privacy scan** of every changed file pass. No code changed, so the tests weren't rerun.

## Instruction 5: the spec *(mine to write by hand, with my accountant)*

`venture/product/spec.md` today is step 16's spending desk spec. *(Since step 18, that one is `venture/product/docs/spending-desk-spec.md`, and `venture/product/spec.md` is the slice's own, drafted by my co-founder.)* Step 17 asks me to write the slice's spec myself, by hand, with my accountant for the rules, before any of the slice's code. Whether it replaces step 16's spec or sits beside it is mine to decide. My co-founder only reviews it afterwards, with the step's instruction 5 prompt.

What it needs:

- **Lesson 33.2's parts, in order:** title, Job, Model, Tools (a table: tool, changes the outside?, replay, notes), Approval, Budget, Storage, and Failure tests, written first.
- **The step adds:** the inputs, the approvals (by signed link, and on a screen in Claude or ChatGPT) and the outputs.
- **At least eight failure cases.** The step's examples are for the monthly close: a duplicate bank line, a refund, a missing receipt, a transaction in another currency, an owner who never answers, the accountant rejecting the close, a crash after posting, and two messages at once. Mine are for one checked week.
- **The review reads `venture/ksor/knowledge/rules/`,** which doesn't exist yet: the KSoR holds one document, not admitted.

## Testing targets

- At least eight failure cases: **drafted, not checked.** Since step 18, `venture/product/spec.md`, section 8.1, has 17 numbered cases, drafted by my co-founder before the week's code. My accountant has checked none of them, and writing the spec by hand is still mine.
- One feature refused by the evidence rule, logged with the reason: **done, by my co-founder's draft rule**. Cash paid on site, decision log, 22 December 2026. It holds once I confirm the rule; if I change the rule, I apply it again.

## Still mine

- Confirm the "Done when" sentence in my own words.
- Write my reasons in the decision log's slice, channels and foundation rows, and check the cash row's.
- Confirm or change the evidence rule in `scope.md`, and its number, and the trade-offs in `venture/product/CLAUDE.md`.
- Redraw the architecture where I'd draw it differently, and answer its "Still mine to decide" table by the step named.
- Write the spec (instruction 5).
- Instruction 7, the talk-through: defend the scope.
- Instruction 8: accept or change the grades below (my co-founder ran the end-of-step rounds on 31 December 2026), then commit.

## Gilsdorf grades *(mine, with evidence)*

*My co-founder's end-of-step review of 31 December 2026, for me to read and to accept or change. It ran with the review of steps 0 to 22 (`venture/docs/review-steps-00-21.md`). In each of three rounds, AI readers that could only read files graded this step, and my co-founder checked each finding against the files and fixed what was real. No person has graded it.*

| Area | Round 1 | Round 2 | Round 3 |
| --- | --- | --- | --- |
| Correctness | 7.2 | 8.6 | 9.2 |
| Safety and privacy | 8.6 | 9.1 | 9.4 |
| Clarity for a reader | 7.7 | 8.9 | 9.4 |

The last round, in the academy's words: correctness 9.2/10, safety 9.4/10, clarity 9.4/10. Each round graded the work as it stood when the round began, so what was fixed after round 3 isn't graded: the academy allows three rounds.

- **Correctness.** `spec.md`, `CLAUDE.md` and `architecture.md` now agree on approval, sign-in, the receipt link, what fills a field, the two releases, the stop switch and the budget.
- **Safety.** The permission request says that receipts fill in nothing yet, and names every service that gets a builder's data. No draft rule reaches a builder.
- **Clarity.** Each of those is said one way in the three files, and `CLAUDE.md` is 118 lines, under the step's 120.
- **What held it below 9.5.** Three sentences were a little off the code: what a signed link holds, who gets the case file, and what our reviewer can do on their page. Corrected after round 3. The rest is mine: a page of the spec in my own hand, my accountant's check of the failure cases, and a pilot builder's permission.

## Practice questions *(mine)*

Score out of eleven, and the domains of any misses:

## What I'd do differently *(mine)*

## Reflection *(mine, three lines in my own words)*

- What I learned:
- What was hard, and how I got past it:
- What I'll learn next on my own:
