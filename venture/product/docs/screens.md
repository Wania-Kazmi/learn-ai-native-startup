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

*As built, 31 December 2026: until my accountant approves a rule, every payment asks three questions (what it was for, which site, which category), so this week shows 21, not 3.*

- **Questions first, all the week's payments folded below** (my choice).
- **No suggested answer.** The step's example shows one for each item. Ledger Desk has none to give until my accountant approves a rule, and it never guesses.
- **The screen changes nothing until "Send" is pressed.** Until then the answers are a draft. No one else in the company can open it. The AI app gets the words too: about a second after each pause in typing, because the screen saves them through it, and again each time this person opens the week there. I could read them, because I run the service.

## What each action does

| On the screen | Tool on our server | Who may | In words, without the screen |
| --- | --- | --- | --- |
| Open the week's questions | `list_open_questions` (the step 21 tool, now with a screen) | builder, viewer, reviewer, founder | "What do you need from me for week 51?" |
| Type an answer, or tick "I'm not sure" | `save_answer_draft`, hidden from the model | builder | Not needed: the chat keeps the words |
| Send the answers | `send_answers`, hidden from the model | builder | "Record that the cement was for house 2" (`record_answer`) |
| Open the page | A link, no tool | the page asks for a sign-in | "What do you need from me for week 51?" (its answer holds the page's address) |
| Our reviewer: open the review | `get_review_link`, then the page | reviewer | "Give me the review link" |

Hiding a tool only keeps it out of the model's sight, and only in an AI app that knows screens. Another app may offer both to its model, so each one's description says not to call it. The server checks the person, their company and their role on every call, as if it weren't hidden.

- **A viewer** sees the questions without the payments behind them, and no answer boxes: as in step 21.
- **Our reviewer** sees the questions and the payments, no answer boxes, and, while an approval waits for them, a button that opens the review page. Nothing on the screen approves a week.

## The text answer behind it

The same tool call also returns, in words and as data: how many questions wait for an answer; each of them, why it is asked and its payment, with which one it is when two of the week look the same; all the week's payments, up to 100; and any draft not yet sent. A person can finish the same work with `record_answer`.

*Added by my co-founder, 31 December 2026, mine to confirm:* the words and the screen also say until when Ledger Desk waits for the answers. Once the week's checks are over, they say that an answer is still kept but that no check will read it, and after "Send" the screen says how many of the answers came too late for them. An answer counts from when it was first kept, so one sent again because its reply was lost isn't late when it arrived in time. When no reply comes back after "Send", the screen says that it can't tell yet whether the answers arrived, never that they failed, and pressing Send again records nothing twice. An answer isn't settled until a rule settles it, so they also say how many answered questions aren't.

*Added by my co-founder, 31 December 2026, mine to confirm:* after a "Send" the screen leaves the chat a note: how many answers were sent from it so far, how many came too late, how many questions still have none, and the IDs of the questions answered, never what was answered. The AI is given only the first 30 questions, so without those IDs it couldn't change the answer to a later one.

*Added by my co-founder, 31 December 2026, mine to confirm:* before each "Send" the screen asks for the week again. If the AI app was connected to another of the person's companies meanwhile, it sends nothing, because that company may have the same week, with the same questions. It says so, and how to finish this week: on Ledger Desk's page, or by connecting the app for this week's company again. A company where nothing came in for that week counts as another one too. This is a check on the screen only: a draft typed before the screen has noticed, and an answer given in words in an old chat, still go to the company the app is connected to now. The server could refuse those too, if its tools also took a word for the person and the company, as Ledger Desk's own page sends one. That adds an input to the two hidden tools, which my own test fixes, so it is mine to decide.

## The half-finished answers

Kept in a Durable Object of the person's own, named `org:<company>:user:<user>` from their verified sign-in, never from a tool's input. They can close Claude and finish in ChatGPT. A draft goes when its answer is sent, when the week is next opened after its question was answered some other way, and at the latest 30 days after its last change *(default)*. A screen left open never puts an old answer on top of a newer one: it says the question was already answered.

The week waits 2 days for answers, counted from the end of its first check. A draft not sent by then stays, but the week goes on without it. With the week open in two apps at once, each shows its own words. The last draft saved is the one kept, and the first answer sent is the one that counts: a second one to the same question is refused, and the screen says so. Open the week again to see the newest draft.

## Limits *(defaults)*

- At most 30 questions at a time, as in step 21, and 100 payments. The screen says when more are left out.
- An answer holds at most 500 characters.
- The data a screen receives stays under 64 KB, tested with the largest week those limits allow. A tool's answer carries that data twice, once as words for an AI app that reads only words, so the answer itself can be about twice that size.

## The same screen on our reviewer's page

The step asks for one React component in both places. The review page at `/review` shows the same week, questions and payments above its approve or reject form, once the reviewer the link names has signed in. It shows every question and payment, with no limit, because the decision rests on them. Before step 22 the page showed only the week's number.

*Added by my co-founder, 31 December 2026, mine to confirm:* above the form, the page also shows what the decision rests on: the builder's latest answer under each question they answered; what is filled in for each payment, and why; what isn't known; the papers as they were read, with what wasn't clear; two payments that look the same; and the builder's messages. The papers as they were read and the builder's messages never go into a tool's answer. Four parts can reach an AI app another way: a payment's category through `ask_books`; what isn't known, or wasn't clear on a paper, as the open questions themselves; which payments or receipts look the same, as a mark beside their questions; and an earlier answer when a new one to the same question is refused. Opening a paper's photo from the page isn't built.

## Safety

- Bank words, file names and answers are shown as text, never run as page code.
- The screen reaches no address of its own: it speaks only to the AI app, which calls our server.
- It follows the AI app's light or dark theme, works by keyboard alone, and fits a phone.
