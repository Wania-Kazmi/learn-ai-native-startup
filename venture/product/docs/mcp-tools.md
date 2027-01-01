# The connector's tools (step 21)

> **Who wrote what.** My co-founder drafted this on 29 December 2026 from my four choices that day ([decision log](../../docs/decision-log.md)). The step asks me to write the descriptions myself, so each one is mine to confirm or rewrite. Built on 29 December 2026. Online on staging since 30 December 2026, with made-up data only, and tried in the MCP Inspector (on my computer), Claude and ChatGPT.

A builder, or our reviewer, connects Ledger Desk to their own Claude or ChatGPT and signs in. The AI app reads the descriptions below to choose a tool.

## Rules for every tool

- **No tool takes a company or a person.** Both come from the sign-in, and the membership is read again on every call.
- **The role is checked in code on every call,** from the one table in `src/roles.ts`.
- **A week is written like `2026-W51`.** Any other form is refused, and so is a field the tool doesn't name.
- **Each tool is defined once, in `src/tools/`.** The connector lists it and adds only the week, which the page takes from its address.
- **The builder's words, the bank's words and file names come back marked as data.** An instruction inside them is never followed.
- **Every answer is structured, with a short text summary.** Every error says what to do next.
- **No tool approves a week, starts a check or deletes anything,** so none is marked destructive.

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

### `list_weeks`

- **Description for the model:** "Lists the weeks of bank payments this company has in Ledger Desk, newest first, with where each one stands. Use it when the user doesn't say which week they mean, or asks what is waiting. Not for the payments inside a week: use ask_books for totals."
- **Output:** each week, its state, and how many questions have no answer yet.
- **If there is nothing:** "No week has come in yet. Add a bank export on Ledger Desk's page."

### `get_week_status`

- **Description for the model:** "Shows where one week stands: whether its bank export is in, whether the builder said everything is sent, how many questions are open, and whether the checked spreadsheet is ready. Use it for 'where is my week?' or 'is it finished?'. Not for the questions themselves: use list_open_questions."
- **Output:** those facts, and what the user can do next. A week sent back on step 18's release has no spreadsheet, and the answer says so.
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
- **Output:** the link, and when it stops working.
- **If nothing waits for them:** "No approval is waiting for you for this week. Ask where the week stands."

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
| `approve_close` | `get_review_link` | My choice: approval stays on the review page |
| `record_expense` | `get_receipt_upload_link` | A builder sends receipts for a week; they don't type expenses in |
| `list_exceptions` | `list_open_questions` | In Ledger Desk, what couldn't be filled is an open question |
| Cash position, profit, comparisons | Left out | My choice: spend by category and by supplier |

## Mine to settle before a real builder connects

- **Each builder's own Claude or ChatGPT account will hold what these tools return.** `venture/docs/data-permission.md` says no real builder's week is opened there until those accounts and their terms are named.
- **No rule is approved yet, so spend by category will answer "No category yet" for every payment.** Spend by supplier works without rules.

## Since step 22

`list_open_questions` also opens a screen, and two more tools serve only that screen: `save_answer_draft` and `send_answers`. They are in [screens.md](screens.md).
