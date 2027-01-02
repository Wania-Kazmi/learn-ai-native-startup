# Long work in the chat

My co-founder's draft of 2 January 2027 for step 23, from my four choices of 1 January (`venture/docs/decision-log.md`). The step asks me to write this list myself, so every line waits for me to confirm or change. Lines marked *(default)* are my co-founder's. What was built from it that day, in detail, is in `../spec.md`, section 16. It was tried online the same day, and what that changed here says so.

## The long work

One tool starts long work: `start_week_check` *(default: the step asks for a long task started from the chat, and my co-founder made this one. It changes my choice of 29 December 2026 that "I've sent everything" stays on Ledger Desk's page, so it is mine to confirm or undo: decision log, 2 January 2027)*.

| | |
| --- | --- |
| What a builder says | "Check week 51", or "I've sent everything for week 51" |
| What it does | The same as pressing "I've sent everything" on Ledger Desk's page: it records that everything is sent, and starts the week's process (the step 19 Workflow), which checks the week once, and again after the answers |
| Who may | A builder. Anyone else is told to ask one |
| What the chat gets at once | A job to follow. The check goes on at Ledger Desk, whether the chat is open or not |
| When the job is done (my choice) | When the check itself is done, after minutes: "Checked. 6 questions wait for you." The answers and the review come after that, outside the job |
| If the check can't be finished | The job ends too, and says so in the words the week's status uses. It is never called a checked week, and neither is a check the worker only said it made |
| If the check takes long | After ten minutes the chat no longer says "a few minutes", but that it takes longer than usual and goes on by itself |
| If the week's check had started already | Nothing starts twice, and nobody is asked anything. The chat gets the same job again or, once it is done, how it went |
| If the start is recorded but the check can't be made right then | The chat says that the check "is about to start", never that it has. It starts by itself, usually within the hour |
| If it can't start yet | With no bank export in, the chat is told so, and nobody is asked. If everything was already said to be sent, it is told that there is nothing more to do now. And if the person says yes while Ledger Desk can't start a check for this company yet, the chat says that their word is recorded and that the check hasn't started: Ledger Desk takes it from there |

An AI app that knows Tasks follows the job by itself. Any other app gets the job's ID in the answer, and asks for it with `get_job_status`, which says the same.

**Stopping the job in the chat doesn't stop the check** *(default)*. The chat stops following it, and the week's check goes on. Nothing is lost by that: a check only asks questions, and nothing goes back without our reviewer.

## What Ledger Desk tells people by itself

My choice: all four moments.

| Name | When | Who gets it | What it says |
| --- | --- | --- | --- |
| `week.answers_needed` | The week's check starts to wait for the builder's answers, so the two days begin | The company's builders | How many questions wait, and until when |
| `week.ready_for_review` | The week waits for our reviewer's decision | Only the reviewer who was asked | That it waits, and until when |
| `week.sent_back` | The checked week went back | The company's builders | That the spreadsheet is ready on Ledger Desk's page |
| `week.stopped` | The check ended in any other way | The company's builders and our reviewer | How it ended, in the words the week's status uses, and that a person must look |

- **Each one holds the week, one line on what happened, and what comes next.** Where they matter, also how many questions wait, and until when. Never a payment, an amount, a payee, the bank's words, a question's words, an answer, a file's name, a person or the company's name. Its words say how things stand and give no orders, because an AI reads them.
- **Nobody gets one without asking for it.** A person asks in their own AI app, for the one company that app is connected to. **A limit to know:** our server sees only the app's request, made with the person's sign-in. It can't see that the person themselves asked.
- **Before each one goes out, Ledger Desk checks again** that the person is still an active member, that their role may get it, and that that app is still connected. Someone removed gets nothing more, and someone who left and was invited again asks anew. **A limit to know:** Ledger Desk learns that someone disconnected an app only if the app gives its connection back. If it doesn't, the notices go on until the app's request ends, a day at most.
- **A request to be told ends after a day at most** *(default)*. The person's AI app renews it by itself while they want it. For an app that has no way to renew its connection, the request ends with that connection, within the hour *(default)*.
- **In one company, one person may have 20 requests running** *(default)*. Past that, the app is told to end one first.
- **A notice is news, never permission.** Nothing may be done because one arrived. It can arrive twice, with the same ID both times.
- **A viewer and I get none** *(default)*. We can ask where a week stands.

## Everything that can't be undone

| What | Where it can be done | What the person must answer first |
| --- | --- | --- |
| Starting a week's check | The chat, and Ledger Desk's page | In the chat: "Start the check of week 2026-W51 (14 to 20 December) for Made-up Homes? It tells Ledger Desk that everything is sent, and checks what is in so far. Once it starts, it can't be stopped or started again. You can still answer its questions after." On the page: its own question, from step 20 |
| Approving or rejecting a week | Only Ledger Desk's review page, by our reviewer, signed in (my choice) | In the chat, nothing: it gives our reviewer the page's link, and opening it decides nothing. *(Changed on 2 January 2027, after the try online: an app that says it can open pages asked "Open the review page?" first. Claude says so, and showed no question when a week's check was started, so our reviewer could have got no link.)* |
| The answer that leaves no question waiting | The chat, the week's screen, the page's chat | Nothing today: see "Mine to decide", 1 |
| Sending a bank export or a receipt | Ledger Desk's page, and a receipt link | In the chat, nothing: no tool takes a file. On Ledger Desk's page, a receipt sent while our reviewer has the week is asked about first: "Send it now?" Through a receipt link, nothing is asked: the page shows one sentence of warning, and the chat is told to warn the person. A bank export: nothing. See "Mine to decide", 8 and 11 |

Everything else a tool does can be taken back, or changes nothing: an unsent answer can be changed or emptied, and a link stops working by itself.

### How the yes is given

- **In an app that can ask,** the person sees the question with one box, "Yes, start the check now". It isn't ticked beforehand, so a hurried press starts nothing *(default)*. Closing the question, or saying no, starts nothing either.
- **An app can say that it asks, and show nothing.** Claude's chat on the web did that, four times on 2 January 2027. It waits two minutes, nothing starts, and the chat sends the person to Ledger Desk's page. Since then the AI is also told to say beforehand that a box should come, and where else to start the check.
- **In an app that can't ask,** the tool starts nothing and gives back the question with a code. The AI asks the person, and only on a yes calls the tool again with the code. **A limit to know:** here our server can't see that the person said yes, only that the question was given to the AI. The tool is marked as one that can't be undone, so an app may also ask by itself.
- **The yes is sealed.** The seal is made by our server and holds for one person, one company, one tool and one week, for 10 minutes *(default)*. Anyone else's, one for another company, another week, or one that is too old or changed, starts nothing.
- **Before acting on a yes, our server looks at the week again.** If the check has started meanwhile, it says so and starts nothing.

## What each app does without an extension

| | Where it works, by the apps' own pages | Without it |
| --- | --- | --- |
| Following a job (Tasks) | New chats in Claude, and Claude Code. Not seen yet | `get_job_status`, with the job's ID. Seen in ChatGPT |
| Being told by itself (Events) | ChatGPT. Seen there on 2 January 2027 | The week's screen, `list_weeks` and `get_week_status` say the same, when asked |
| Being asked a question (a form) | Claude's chats on the web, the desktop and the phone, and Claude Code. Claude's chat on the web didn't show it on 2 January 2027; the others weren't tried. OpenAI's page tells makers to use one, and ChatGPT showed it | The question and a code, in two calls, for an app that doesn't say it can ask. For one that does and shows nothing, Ledger Desk's page |

Each request says what its app can do, and our server believes only that. It never guesses from an app's name.

**Ledger Desk sends each notice to an address the app gives. It never lets an app ask again and again for news** *(default)*. Claude Code can take such notices only as an experiment, by asking again and again, so it gets none from us. Why: each of those questions would wake the free database, and one app asking every few minutes could use up most of its hours for the month.

## If someone leaves while the work runs

The week's check remembers who started it. Before it asks our reviewer, when it checks the approval, and once more just before the week goes back, it looks at that person's place in the company. If they were removed, or may no longer send a week, the check ends as "stopped on something a person must look at" and says why: "The builder who started this check is no longer a builder here." The company's people read that wherever they read where the week stands. It names nobody.

Our reviewer is checked the same way before the week goes back. If they left without deciding, the week learns that only when their 24 hours are over: it then ends the same way, and nobody else is asked in their place. A week that started by itself, because nobody said "I've sent everything" in time, has no such person.

**A check never starts on the word of someone who has left** *(default)*. If a builder said "I've sent everything" before the bank export was in, and is gone by the time it comes, the week reads as "not said yet", and a colleague says it. If they are invited again, they say it anew: what they said before they left doesn't count again.

**What that costs** *(default)*: a week also stops when the staff member who started it has left and another builder is still there. A person then has to look at it.

The second check, after the answers, doesn't look at this: it sends nothing and asks nobody outside the company.

## How finished these extensions are

Tasks is marked Stable and Events Beta, in MCP's own pages as read on 1 January 2027. Events may still change. Nothing at Ledger Desk depends on an app having either.

## Mine to decide

1. Whether the answer that leaves no question waiting should ask first. It starts the second check at once, and an answer changed later may come too late for it. Today no question is asked: it would be one more question in every week.
2. Whether stopping a job in the chat should stop the week's check. Today it doesn't.
3. Whether the chat may ever approve a week. My co-founder's other side: our reviewer must leave the chat to approve, so a week may wait longer for its yes. If the pilot shows that, "in the chat, if the app can ask" can be looked at again.
4. Whether builders want these four notices at all. Nobody has asked for them yet.
5. Real builders' notices wait, as their weeks in Claude or ChatGPT do, until `venture/docs/data-permission.md` names the services that receive them.
6. Whether someone who disconnects an app and connects it again should have to ask for their notices anew. Today they don't, within the request's day: making them would cost someone who only repaired a connection their news.
7. The words of the question and its box, "Yes, start the check now". Where Ledger Desk can't start a check for a company yet, the person still ticks that box, and is then told that their word is recorded and the check hasn't started. Words that are true both times would be "Yes, everything is sent", with "Ledger Desk starts the check as soon as it can".
8. Whether the page behind a receipt link should ask first while our reviewer has the week, as Ledger Desk's own page does. Today it only warns.
9. The words Ledger Desk's own page shows before a person lets an AI app in (`src/pages/connect-js.ts`): "Tell you when a week needs you, if you ask it to." for a builder, and "Tell you when a week waits for you, if you ask it to." for our reviewer. Our server can't see that the person asked, only that their app did. "It may tell you when a week needs you" would promise no more than is sure. My permission request says the same "if you ask" (`venture/docs/data-permission.md`, the paragraph about the address an AI app gives).
10. What happens in an app that says it can ask and then shows no question, as Claude did. Today the person starts the check on Ledger Desk's page. Offering the code in two calls there as well would keep them in the chat. But our server can't tell a question that never showed from one a person chose not to answer, so an AI could then go round that person.
11. Whether a bank export should ask first. Today it goes in as soon as the builder sends it, and Ledger Desk refuses a second one for the same week, so a wrong file can't be exchanged for the right one.
