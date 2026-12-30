# The screens inside Claude and ChatGPT

My co-founder's draft of 30 December 2026 for step 22, from my three choices that day (`venture/docs/decision-log.md`). The step asks me to sketch the screen myself, so every line waits for me to confirm or change. Lines marked *(default)* are my co-founder's.

## The one decision it helps with

A builder looks at each payment Ledger Desk couldn't settle, and says what it was, or that they're not sure.

## What the person sees

```
+------------------------------------------------+
| Week 2026-W51   14 to 20 December              |
| 3 questions need you                           |
|                                                |
| 17 Dec   MADE-UP CEMENT STORE     PKR 85,000   |
| Which house was this for?                      |
| Why we ask: no receipt names a house           |
| [ your answer                             ]    |
| [ ] I'm not sure                               |
| ---------------------------------------------- |
| (the next question)                            |
|                                                |
| [ Send 2 answers ]   Saved, not sent yet       |
|                                                |
| > The week's 7 payments                        |
|                                                |
| Open this week on Ledger Desk's page           |
+------------------------------------------------+
```

- **Questions first, the other payments folded** (my choice).
- **No suggested answer.** The step's example shows one for each item. Ledger Desk has none to give until my accountant approves a rule, and it never guesses.
- **The screen changes nothing until "Send" is pressed.** Until then the answers are a draft that only this person can open.

## What each action does

| On the screen | Tool on our server | Who may | In words, without the screen |
| --- | --- | --- | --- |
| Open the week's questions | `list_open_questions` (the step 21 tool, now with a screen) | builder, viewer, reviewer, founder | "What do you need from me for week 51?" |
| Type an answer, or tick "I'm not sure" | `save_answer_draft`, hidden from the model | builder | Not needed: the chat keeps the words |
| Send the answers | `send_answers`, hidden from the model | builder | "Record that the cement was for house 2" (`record_answer`) |
| Open the page | A link, no tool | the page asks for a sign-in | "Where is my week?" (`get_week_status`) |
| Our reviewer: open the review | `get_review_link`, then the page | reviewer | "Give me the review link" |

Hiding a tool only keeps it out of the model's sight, and only in an AI app that knows screens. Another app may offer both to its model, so each one's description says not to call it. The server checks the person, their company and their role on every call, as if it weren't hidden.

- **A viewer** sees the questions without the payments behind them, and no answer boxes: as in step 21.
- **Our reviewer** sees the questions and the payments, no answer boxes, and a button that opens the review page. Nothing on the screen approves a week.

## The text answer behind it

The same tool call also returns, in words and as data: how many questions are open; each question, why it is asked and its payment; the week's other payments; and any draft not yet sent. A person can finish the same work with `record_answer`.

## The half-finished answers

Kept in a Durable Object of the person's own, named `org:<company>:user:<user>` from their verified sign-in, never from a tool's input. They can close Claude and finish in ChatGPT. A draft goes when its answer is sent, when the week is next opened after its question was answered some other way, and at the latest 30 days after its last change *(default)*. A screen left open never puts an old answer on top of a newer one: it says the question was already answered.

## Limits *(defaults)*

- At most 30 questions at a time, as in step 21, and 100 payments. The screen says when more are left out.
- The data a screen receives stays under 64 KB, tested with the largest week those limits allow.

## The same screen on our reviewer's page

The step asks for one React component in both places. The review page at `/review` shows the same week, questions and payments above its approve or reject form, once the reviewer the link names has signed in. It shows every question and payment, with no limit, because the decision rests on them. Before step 22 the page showed only the week's number.

## Safety

- Bank words, file names and answers are shown as text, never run as page code.
- The screen reaches no address of its own: it speaks only to the AI app, which calls our server.
- It follows the AI app's light or dark theme, works by keyboard alone, and fits a phone.
