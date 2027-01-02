# The connector's tools (steps 21 and 23)

> **Who wrote what.** My co-founder drafted this on 29 December 2026 from my four choices that day ([decision log](../../docs/decision-log.md)). The step asks me to write the descriptions myself, so each one is mine to confirm or rewrite. Built on 29 December 2026. Online on staging since 30 December 2026, with made-up data only, and tried in the MCP Inspector (on my computer), Claude and ChatGPT. The two tools of step 23 were drafted and built on 2 January 2027, and are online since that day, with made-up data only. `start_week_check` was tried in both apps, and `get_job_status` in ChatGPT (step 23's `NOTES.md`, "Instruction 5").

A builder, or our reviewer, connects Ledger Desk to their own Claude or ChatGPT and signs in. The AI app reads the descriptions below to choose a tool.

## Rules for every tool

- **No tool takes a company or a person.** Both come from the sign-in, and the membership is read again on every call.
- **The role is checked in code on every call,** from the one table in `src/roles.ts`.
- **A week is written like `2026-W51`.** Any other form is refused, and so is a field the tool doesn't name.
- **Each tool is defined once, in `src/tools/`.** The connector lists it and adds only the week, which the page takes from its address, and, for `start_week_check`, the code of the person's yes.
- **The builder's words, the bank's words and file names come back marked as data.** An instruction inside them is never followed.
- **Every answer is structured, with a short text summary.** Every error says what to do next.
- **No tool approves a week or deletes anything.** One tool is marked as doing something that can't be undone (`destructiveHint`): `start_week_check`, which does nothing before the person's own yes *(since step 23)*. One more thing can't be taken back, and asks nothing first: the answer that leaves no question waiting (`record_answer`, or Send on the week's screen) starts the second check at once. Whether it should ask is mine to decide (`long-work.md`, "Mine to decide", 1).

## The tools

| Tool | Who may use it | Changes something? | Input |
| --- | --- | --- | --- |
| `list_weeks` | builder, viewer, reviewer, founder | No | None |
| `get_week_status` | builder, viewer, reviewer, founder | No | `week` |
| `list_open_questions` | builder, viewer, reviewer, founder | No | `week` |
| `record_answer` | builder | Yes: keeps an answer | `week`, `question`, and `words` (1 to 500 characters) or `notSure` |
| `get_receipt_upload_link` | builder | Yes: makes a short-lived link | `week` |
| `ask_books` | builder, viewer, reviewer, founder | No | `week`, `by` (`category` or `supplier`), and `supplier` if they name one |
| `get_review_link` | reviewer | No | `week` |
| `start_week_check` | builder | Yes: says that everything is sent, and starts the week's check. Asks the person first | `week`, and `confirmation`, the code of their yes, only in an app that can't show a question |
| `get_job_status` | builder, viewer, reviewer, founder | No | `job` |

### `list_weeks`

- **Description for the model:** "Lists the weeks of bank payments this company has in Ledger Desk, newest first, with where each one stands. Use it when the user doesn't say which week they mean, or asks what is waiting. Not for the payments inside a week: use ask_books for totals."
- **Output:** each week, its state, and how many questions have no answer yet.
- **If there is nothing:** "No week has come in yet. Add a bank export on Ledger Desk's page."

### `get_week_status`

- **Description for the model:** "Shows where one week stands: whether its bank export is in, whether the builder said everything is sent, how many questions are open, and whether the checked spreadsheet is ready. Use it for 'where is my week?' or 'is it finished?'. Not for the questions themselves: use list_open_questions."
- **Output:** those facts, and what the user can do next. A week sent back on step 18's release has no spreadsheet, and the answer says so.
- **For a week that waits for the builder's answers** *(2 January 2027)*: "Ledger Desk has been through it once and waits for the builder's answers. Then it is checked again, and a reviewer approves it before anything goes back." `list_weeks` and the week's screen say the same. It said "Being checked" before, so Claude told me that the check wasn't done, when its first part was. If the worker's run ended without making the check, and only a receipt's question waits, all three say: "Not checked yet. Ledger Desk waits for the builder's answers, then checks it, and a reviewer approves it before anything goes back."
- **For a week whose check can start** *(step 23)*: a builder is told "Send any receipts, then start the week's check: use start_week_check, or press "I've sent everything" on Ledger Desk's page". Anyone else is told that the builder does, and no tool is named to them.
- **For a week that stopped because somebody left** *(step 23)*: the status says why, after its own words, such as "The builder who started this check is no longer a builder here." It names nobody. `list_weeks` and the week's screen say the same. What to do next, for anyone who doesn't see to such weeks: "Ask Ledger Desk about this week: a person there must look at it." 
- **If the week is unknown:** "Nothing has come in for that week. Ask for the list of weeks to see which there are."

### `list_open_questions`

- **Description for the model:** "Lists what Ledger Desk still needs to know about one week, each with its ID and the payment or receipt it is about. Use it when the user asks what is still open, and before record_answer, which needs a question's ID."
- **Output:** how many wait for an answer, then up to 30 of them: each one's ID, what to ask, why, and the payment's date, words and amount or the receipt's file name, with which one it is when two of the week look the same. A viewer doesn't see the payment. Since step 22 it also holds where the week stands, all the week's payments up to 100 (not for a viewer), the address of the week on Ledger Desk's page, and the answers this person began on the screen and hasn't sent. Since 31 December 2026 it also says until when Ledger Desk waits for answers, what an answer given now is still worth once that wait or the check is over, and how many questions were answered but aren't settled yet, because an answer fills nothing in by itself.
- **If there is nothing:** "No questions are open for this week so far", because questions come from the week's check. Once our reviewer has the week, or its check is over, "No questions are open for this week." When every question has an answer: "No question waits for an answer in this week", with how many of them aren't settled yet.
- **If the week is unknown:** the same words as `get_week_status`.

### `record_answer`

- **Description for the model:** "Records the user's own answer to one open question. Use it only after the user has told you the answer in this conversation. Pass their words as they said them: never guess, add to them, or answer from a receipt or a record. If they don't know, send notSure. Get the question's ID from list_open_questions."
- **Output:** that the answer was kept, and how many questions still have no answer. Once the week's checks are over, it also says that none of them will read it.
- **If the question is unknown or closed:** "The answer wasn't kept", why, and "Use list_open_questions to see the open ones."
- **Its limit:** an answer fills no field by itself. Only a rule my accountant approved can.

### `get_receipt_upload_link`

- **Description for the model:** "Gives the user a private link to add a receipt or bill to one week. Use it when they want to send a receipt or photo. You can't send the file yourself: give the user the link and tell them when it stops working."
- **Output:** the link, and when it stops working.
- **If the bank export isn't in:** "Add the bank export for that week on Ledger Desk's page first."
- **If the week's check is over:** it says so, and gives no link.
- **If our reviewer has the week now:** it gives the link, with a warning that a new receipt stops the week from going back on this approval.
- **If a review ended without sending the week back, on step 18's release:** it gives the link, and says a person must look at the week before it is checked again.

### `ask_books`

- **Description for the model:** "Answers how much money went out in one week, grouped by category or by supplier. Ledger Desk adds the amounts up: repeat its totals and never calculate your own. Use it for 'how much did we spend on cement?' or 'what did we pay the steel supplier?'. It can't answer about houses or sites, compare weeks, give tax advice or forecast."
- **Output:** the largest 50 groups, each with its total and currency, the bank lines behind it, the week's dates, the time it was read, and whether the week has been checked and sent back. A viewer gets the totals without the bank lines behind them (my co-founder's default, mine to confirm).
- **What it says plainly:**
  - Money with no category yet is its own group, "No category yet". It is never guessed.
  - A supplier is the bank's own words. Two spellings are two groups, and the answer says so.
  - A week that isn't finished is called unfinished.
  - A total for one supplier names the words it looked for, and says a payment under other words isn't counted.
- **If the bank export isn't in:** it gives no total, and says why.

### `get_review_link`

- **Description for the model:** "Gives our reviewer the private link to approve or reject one week on Ledger Desk's review page. Use it when the reviewer asks to approve, reject or finish a week. It approves nothing: only the reviewer can, on that page."
- **Output:** the link, and when it stops working, in every app and at once. The link decides nothing, so nobody is asked first. *(On 2 January 2027 an app that says it can open pages asked "Open the review page?" first, for a few hours. Claude says so, and showed no question when a week's check was started, so our reviewer could have got no link.)*
- **If nothing waits for them:** "No approval is waiting for you for this week. Ask where the week stands."

### `start_week_check` *(step 23)*

- **Description for the model:** "Tells Ledger Desk that the user has sent everything for one week, and starts the week's check, which can't be stopped or started again. Use it when the user says everything is sent, or asks to start the check. The user is asked first. Most apps show them a box from Ledger Desk: tell them to look for it, and that they can start the check on Ledger Desk's page if none shows up. If this gives you a question instead, ask it yourself and wait for their yes. The check then goes on by itself as a job. Not for seeing where a week stands: use get_week_status."
- **The question:** "Start the check of week 2026-W51 (14 to 20 December) for Made-up Homes? It tells Ledger Desk that everything is sent, and checks what is in so far. Once it starts, it can't be stopped or started again. You can still answer its questions after."
- **How the yes is given:** in the app's own form, with one box, "Yes, start the check now". In an app that shows no forms, the tool gives the question and a code and does nothing; it is called again with the code only after the person said yes. A yes counts for 10 minutes, for that person, company and week only.
- **If the app says it can show a form and shows none:** nothing starts. Claude's chat on the web did that on 2 January 2027, and gave up after two minutes. The same start is on Ledger Desk's page. Whether the code should be offered then too is mine to decide (`long-work.md`, "Mine to decide", 10).
- **Output:** the job to follow, as an MCP task for an app that knows Tasks and as an ID for any other, and that it usually takes a few minutes. Its `status` is one of: `needs_confirmation`, `not_started`, `waiting`, `started`, `checked` and `not_checked`.
- **If the check had started already:** the same job, and nobody is asked. Once it is done, how it went: `checked`, or `not_checked` with what the week needs, which is an error answer.
- **If the start is recorded but the check isn't made yet:** `waiting`, with the job, and "The check of 2026-W51 is about to start." Never that it has started. `get_week_status` and `list_weeks` say "The check is about to start." then too.
- **If the app's answer to the question can't be read:** an error that says so, and that the person can start the check on Ledger Desk's page. The question isn't put again and again.
- **If the bank export isn't in:** it says so, and where to add it. Nobody is asked.
- **If everything was already said to be sent, and no check has started:** `waiting`, without a job: it says that there is nothing more to do now.
- **On step 18's release, for a week that was checked:** `checked`, and to use get_week_status. Nobody is asked.
- **If they don't say yes:** "The check of 2026-W51 wasn't started, and nothing was recorded, because the user didn't say yes."

### `get_job_status` *(step 23)*

- **Description for the model:** "Says whether a week's check that was started from a chat is done, and how it went. Use it with the job start_week_check gave, when the user asks if the check is done. Without a job, or for where a week stands now, use get_week_status."
- **Output:** the week, whether the check is still working or completed and, once it is, whether the week was checked, how many questions have no answer yet, until when Ledger Desk waits for the answers, and what can be done next. An app that follows the job as a task is told the same.
- **While it works:** "about to start" until the check is made, "is checking" for the first ten minutes, then "is still checking", which takes longer than usual.
- **If the worker's run ended without making the check:** with questions waiting, the job is done, `checked` is false and it says "Not checked yet.", with how many wait. With nobody waited for, Ledger Desk makes the check itself, so the job is still working. Once the check has ended, it says how. A week is called checked only when it was.
- **If the job is unknown, or another company's:** "There is no such job here. Use list_weeks to see the weeks and where each one stands."

## Resources (things the AI app may read)

| Resource | What it holds |
| --- | --- |
| The categories | The categories Ledger Desk can use, from the rules my accountant approved. Until one is approved, it says there are none |
| The week's report | The checked week's totals by category and by supplier, and how many questions got no answer, once it has been approved and sent back. When it isn't known yet whether the week went back, it says so, and that a person at Ledger Desk must settle it. A week sent back on step 18's release has no report here |

## The one prompt (a request the user picks from a menu)

**"Go through my week"** asks for a week, shows where it stands, then takes its open questions one at a time, waiting for the user's own answer to each.

## How this differs from the step's example

| The step's example | Mine | Why |
| --- | --- | --- |
| `approve_close` | `get_review_link` | My choice: approval stays on the review page. I kept it in step 23 |
| `start_close` *(step 23)* | `start_week_check` | Ledger Desk checks a week, and doesn't close a month yet |
| `record_expense` | `get_receipt_upload_link` | A builder sends receipts for a week; they don't type expenses in |
| `list_exceptions` | `list_open_questions` | In Ledger Desk, what couldn't be filled is an open question |
| Cash position, profit, comparisons | Left out | My choice: spend by category and by supplier |

## Mine to settle before a real builder connects

- **Each builder's own Claude or ChatGPT account will hold what these tools return.** `venture/docs/data-permission.md` says no real builder's week is opened there until those accounts and their terms are named.
- **No rule is approved yet, so spend by category will answer "No category yet" for every payment.** Spend by supplier works without rules.

## Since step 22

`list_open_questions` also opens a screen, and two more tools serve only that screen: `save_answer_draft` and `send_answers`. They are in [screens.md](screens.md).

## Since step 23

- **A week's check can be started and followed from the chat,** with the two tools above.
- **An app can ask to be told** when a week needs answers, waits for a review, is back, or has stopped (MCP's Events). Who may be told of what, and what such a notice holds, is in [long-work.md](long-work.md) and `../spec.md`, section 16.
- **An app connected before this step may have to read the list of tools again** before it offers the two new ones.
