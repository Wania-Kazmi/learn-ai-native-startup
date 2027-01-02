# Step 22: Your First MCP App: Approve in the Chat

**Done when** *(mine to write, in my own words)*:

## My choices for this step

In a question dialog on 30 December 2026, before my co-founder recommended anything. Their rows are in `venture/docs/decision-log.md`.

- **The screen is for the builder first:** they answer the week's open questions on it.
- **Approval stays on Ledger Desk's page.** A button on the screen opens it.
- **What needs a person comes first,** and the other payments are folded below.
- **I said yes to the packages:** React, the MCP Apps SDK, and small build and test tools.

## My co-founder's case against my main choice

I chose the builder first. The other side:

- The step's own example is an approval, and approving is our reviewer's job. My screen helps answer, so the moment the work is accepted stays outside the chat.
- Our reviewer handles every week and would use a screen far more often than one builder does.
- No builder has told me they use Claude or ChatGPT. A builder on a phone may find Ledger Desk's own chat page simpler.

**My answer** *(mine to write)*:

## Where this differs from the step's text

- **No approve button in the chat.** The step describes one, shown only to the person who may approve. Mine opens the review page instead.
- **No suggested answers.** No bookkeeping rule is approved yet, and Ledger Desk never guesses.
- **The screen's tests don't run in CI yet** (a check that runs by itself at every upload). They run with `npm test` on my Mac; step 30 adds CI.
- **No test covers the visible focus ring or the phone width.** The width was looked at in a real browser. The ring is one line in `style.css`. On 1 January 2027 my co-founder saw it in Claude on a text box and, moving with the Tab key, on a tick box and the Send button. In ChatGPT it saw it on a text box.
- **The review in words wasn't done with the screens turned off.** The step asks for that, or for an app without screens. My co-founder saw no such switch in Claude's chat, and can't open Claude's settings. So it gave one answer in words, in the chat where the screen was already open. That the same work can be done with no screen is tested on the server only (`test/screens/week-screen.spec.ts`, test 1).

## Instruction 2: the screen on paper

`venture/product/docs/screens.md` is my co-founder's draft from my choices. The step asks me to sketch it myself, so I confirm or change it.

## Instruction 3: the failing tests

My co-founder's drafts, on 30 December 2026: 8 for the server and 8 for the screen. Before the build, 7 of the server's failed because the screen didn't exist. The eighth, the wall between companies, already passed, because step 20 built that wall. The screen's own 8 couldn't start without it.

With my yes, test 1 of step 21 (`test/mcp/connector.spec.ts`) now expects nine tools instead of seven, and checks that the two new ones are marked hidden from the AI.

## Instruction 4: the build

Built on 30 December 2026, on my computer only.

- **The screen:** `venture/product/screens/week/`, one React component used in Claude, ChatGPT and our reviewer's page. `npm run build:screens` builds it, and a test says when that is due.
- **The server:** `src/tools/for-the-screen.ts` (the two hidden tools), `src/review-draft.ts` (half-finished answers, one Durable Object for each person), `src/screens/data.ts` (what the screen receives, at most 64 KB).
- **Our reviewer's page** now shows the week's questions and payments above the approve or reject form. Since 31 December 2026 it also shows what the decision rests on: the builder's answers and messages, what is filled in and why, and the papers as they were read *(my co-founder's draft, mine to confirm)*.
- **Seen in a real browser,** inside a pretend AI app: light, dark, a 320-pixel phone width, typing, sending, and a file name holding page code shown as plain words.
- **The review:** three read-only AI reviewers found 17 faults, and three others checked them: all 17 were real, and all are fixed. None let one company see another. The most useful: a retry could record an answer twice, a week with more than 30 questions never showed the rest, and a screen left open could put an old answer on top of a newer one. No list of the 17 was kept: only these three are named. No reviewer had read the fixes that day.

## Since then: the review of steps 0 to 22 (31 December 2026)

My co-founder and fresh AI reviewers read the step again, fixes included. They found more faults. The ones my co-founder could settle are fixed on my computer, each with a test in `venture/product/cofounder-tests/screens/week.spec.tsx` or `cofounder-tests/connector.spec.ts`:

- a refusal's reason vanished from the screen, and two equal payments looked like one;
- a week that had already gone back still asked for answers, without saying that no check would read them;
- after a lost reply the screen said Ledger Desk "couldn't be reached", though the answers might have arrived;
- in the chat, "No questions are open" could mean that nothing was settled. It now says how many answered questions are still unsettled;
- the screen never said that the week waits only 2 days for answers;
- on a phone, the warning that a draft wasn't kept was out of sight;
- every question gave its reason in Ledger Desk's own jargon, and one about a receipt named it by an ID that no screen shows;
- the chat could change the answer to the first 30 questions only: the screen now gives it each answered question's ID.

`docs/screens.md` now says what the screen really does, and what reaches the AI app. Still true, and written under "Known limits": a sent answer can't be changed from a new chat.

## Instruction 5: online, in Claude and ChatGPT

I said yes to the upload on 30 December 2026.

- **At first neither app showed the screen,** only words. Both had been connected before the screen existed. After I removed Ledger Desk from Claude and added it again, the screen opened there. It also opens in ChatGPT, the same screen in both (31 December 2026). Any builder who is already connected would have to do the same after a change like this one. *(1 January 2027: not after every change. That day's two uploads changed some words and the screen, and added no tool. Claude read the tools and the screen again by itself. In ChatGPT my co-founder first pressed "Refresh tools", in ChatGPT's own settings, so nobody knows whether it would have done so by itself.)*
- **Online, a week's check could never have finished:** no live model runs there, and nothing gave the test model its answers. My co-founder found it before I pressed "I've sent everything". Now the online version takes one fixed step, "check the week" (`venture/product/src/fixed-check.ts`), and the questions come from Ledger Desk's own code. No model reads a receipt there.
- **Opening a week took 12 to 15 seconds** *(1 January 2027)*. The week's object had been made far from the database, and each question to the database is up to nine trips there and back. Since that day, 13:13, with my yes, Ledger Desk runs next to its database: a week nobody had opened before, with nothing in it, took 1.3 seconds the first time and about half a second after that. 2026-W52 stays at about 10, because an object stays where it was made (`venture/docs/review-steps-00-21.md`, "Online, on 1 January 2027"). *(2 January 2027: a new made-up week with 15 questions, 2026-W49, opened on the screen in Claude in about 3 seconds.)*
- **The pictures, 1 January 2027,** on the made-up week 2026-W52, with the review's fixes online. With my yes, my co-founder took them in my own Claude and ChatGPT, and typed the made-up answers. In the order they were taken:
  1. `claude.png`, 14:51: 9 questions. "House 2" is typed on the screen in Claude, and not sent.
  2. `text.png`, 14:53, in the same chat: another question answered in words. Claude recorded it without the screen and said which 8 were left.
  3. `chatgpt.png`, 21:59: the unsent "House 2" from Claude, waiting on the screen in ChatGPT.
  4. `chatgpt-sent.png`, 22:00: "House 2" sent from ChatGPT, 7 questions left.
  5. `claude-sent.png`, 22:22: the old chat in Claude opened again. Its screen first showed the 9 questions of the afternoon and then, by itself, the 7 that were left. A third answer was typed there and sent with the keyboard: 6 left.

## Known limits

- **Hiding a tool depends on the AI app.** One that doesn't know screens may offer the two hidden tools to its AI. The server still checks who is asking, and each tool's description says not to call it, but nothing can prove that a person pressed the button.
- **ChatGPT shows a notice** in its own settings, where it lists Ledger Desk *(seen 1 January 2027)*: "These private tools can't render their widgets: save_answer_draft, send_answers". Both hidden tools worked in ChatGPT all the same, and the MCP Apps package writes its own example of a hidden tool as mine are written.
- **For some seconds after "Send",** the grey lines above the questions still give the old number of answers that "aren't settled yet" *(seen 1 January 2027, in both apps)*. They are right once the screen has read the week again, about ten seconds later on 2026-W52. The bold number of questions left is right at once.
- **The 64 KB limit, 30 questions, 100 payments and 30 days** are my co-founder's defaults.
- **An answer can be changed only in a chat whose AI knows its question** *(added 31 December 2026)*: one of the first 30 it was given, or one answered on the screen opened there. For any other, as in a new chat, the builder writes a message on Ledger Desk's page.
- **Two companies** *(added 1 January 2027)*. If someone belongs to two companies and connects their app to the other one while an old chat or screen is open, the screen's Send button sends nothing and says so. But a draft typed before the screen notices, and an answer given in words, still go to that other company. Whether the server should refuse those two as well is mine to decide (`venture/product/docs/screens.md`, "The text answer behind it").

## Waiting for me

1. Confirm or change the sketch in `venture/product/docs/screens.md`, and write "Done when" and my answer above.
2. **Instruction 5:** the screen was used in both apps, and I look at the five pictures before I commit them. One part is left, and my co-founder can try it: the same review in words in an app without screens, such as Claude Code.
3. **Instruction 6:** the talk-through. **Instruction 7:** accept or change the grades below: my co-founder ran the end-of-step rounds on 31 December 2026.
4. The practice questions, what I would do differently, and the reflection.

## Gilsdorf grades *(mine, with evidence)*

*My co-founder's end-of-step review of 31 December 2026, for me to read and to accept or change. It ran with the review of steps 0 to 22 (`venture/docs/review-steps-00-21.md`). In each of three rounds, AI readers that could only read files graded this step, and my co-founder checked each finding against the files and fixed what was real. No person has graded it.*

| Area | Round 1 | Round 2 | Round 3 |
| --- | --- | --- | --- |
| Correctness | 7.2 | 8.3 | 8.8 |
| Safety and privacy | 8.6 | 9.1 | 9.3 |
| Clarity for a reader | 7.4 | 8.4 | 8.9 |

The last round, in the academy's words: correctness 8.8/10, safety 9.3/10, clarity 8.9/10. Each round graded the work as it stood when the round began, so what was fixed after round 3 isn't graded: the academy allows three rounds.

- **Correctness.** An answer that comes too late is marked by when it was first kept, and the screen and the chat say so. Two payments that look the same keep their marks once one is answered. Each has a test.
- **Safety.** Before each "Send" the screen reads the week again, and sends nothing if another company's week comes back. A viewer, our reviewer and another company are refused, and a colleague never sees my draft. All of it is tested.
- **Clarity.** Every sentence of `venture/product/docs/screens.md` was compared with the code.
- **What held it below 9.5.** Five small faults. After the first 30 questions an answer couldn't be changed in the chat; the words didn't help someone with two companies; a reply could take the keyboard out of the chat; a question named a receipt by an ID no screen shows; and three sentences in the documents were off. All are corrected since, the ones in the code with tests. The rest is mine: whether the server refuses an answer meant for another of my companies, and the three pictures *(taken since, on 1 January 2027)*.
