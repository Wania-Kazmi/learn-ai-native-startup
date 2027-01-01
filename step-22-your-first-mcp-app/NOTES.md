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
- **No test covers the visible focus ring or the phone width.** The width was looked at in a real browser; the ring is one line in `style.css`, and nobody has noted looking at it.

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

- **At first neither app showed the screen,** only words. Both had been connected before the screen existed. After I removed Ledger Desk from Claude and added it again, the screen opened there. It also opens in ChatGPT, the same screen in both (31 December 2026). Any builder who is already connected would have to do the same after a change like this one.
- **Online, a week's check could never have finished:** no live model runs there, and nothing gave the test model its answers. My co-founder found it before I pressed "I've sent everything". Now the online version takes one fixed step, "check the week" (`venture/product/src/fixed-check.ts`), and the questions come from Ledger Desk's own code. No model reads a receipt there.

## Known limits

- **Hiding a tool depends on the AI app.** One that doesn't know screens may offer the two hidden tools to its AI. The server still checks who is asking, and each tool's description says not to call it, but nothing can prove that a person pressed the button.
- **The 64 KB limit, 30 questions, 100 payments and 30 days** are my co-founder's defaults.
- **An answer can be changed only in a chat whose AI knows its question** *(added 31 December 2026)*: one of the first 30 it was given, or one answered on the screen opened there. For any other, as in a new chat, the builder writes a message on Ledger Desk's page.
- **Two companies** *(added 1 January 2027)*. If someone belongs to two companies and connects their app to the other one while an old chat or screen is open, the screen's Send button sends nothing and says so. But a draft typed before the screen notices, and an answer given in words, still go to that other company. Whether the server should refuse those two as well is mine to decide (`venture/product/docs/screens.md`, "The text answer behind it").

## Waiting for me

1. Confirm or change the sketch in `venture/product/docs/screens.md`, and write "Done when" and my answer above.
2. **Instruction 5:** it is online, and the screen opens in both apps. The version online is from before the review of 31 December, so its fixes aren't in it. My co-founder uploads it again, with my yes, before I take the three pictures. Still to do, on the made-up week 2026-W52: type one answer in Claude without sending it, see it waiting in ChatGPT and send it there, then answer one question in words only. Save `claude.png`, `chatgpt.png` and `text.png` here. That week waits for answers until about 2 January 2027, 00:35, my time. After that it goes to our reviewer, and the pictures need another made-up week.
3. **Instruction 6:** the talk-through. **Instruction 7:** accept or change the grades below: my co-founder ran the end-of-step rounds on 31 December 2026.
4. The practice questions and the reflection.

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
- **What held it below 9.5.** Five small faults. After the first 30 questions an answer couldn't be changed in the chat; the words didn't help someone with two companies; a reply could take the keyboard out of the chat; a question named a receipt by an ID no screen shows; and three sentences in the documents were off. All are corrected since, the ones in the code with tests. The rest is mine: whether the server refuses an answer meant for another of my companies, and the three pictures.
