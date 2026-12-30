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

## Instruction 2: the screen on paper

`venture/product/docs/screens.md` is my co-founder's draft from my choices. The step asks me to sketch it myself, so I confirm or change it.

## Instruction 3: the failing tests

My co-founder's drafts, on 30 December 2026: 8 for the server and 8 for the screen. Before the build, 7 of the server's failed because the screen didn't exist. The eighth, the wall between companies, already passed, because step 20 built that wall. The screen's own 8 couldn't start without it.

With my yes, test 1 of step 21 (`test/mcp/connector.spec.ts`) now expects nine tools instead of seven, and checks that the two new ones are marked hidden from the AI.

## Instruction 4: the build

Built on 30 December 2026, on my computer only.

- **The screen:** `venture/product/screens/week/`, one React component used in Claude, ChatGPT and our reviewer's page. `npm run build:screens` builds it, and a test says when that is due.
- **The server:** `src/tools/for-the-screen.ts` (the two hidden tools), `src/review-draft.ts` (half-finished answers, one Durable Object for each person), `src/screens/data.ts` (what the screen receives, at most 64 KB).
- **Our reviewer's page** now shows the week's questions and payments above the approve or reject form.
- **Seen in a real browser,** inside a pretend AI app: light, dark, a 320-pixel phone width, typing, sending, and a file name holding page code shown as plain words.
- **The review:** three read-only AI reviewers found 17 faults, and three others checked them: all 17 were real, and all are fixed. None let one company see another. The most useful: a retry could record an answer twice, a week with more than 30 questions never showed the rest, and a screen left open could put an old answer on top of a newer one. No reviewer has read the fixes.

## Known limits

- **Hiding a tool depends on the AI app.** One that doesn't know screens may offer the two hidden tools to its AI. The server still checks who is asking, and each tool's description says not to call it, but nothing can prove that a person pressed the button.
- **The 64 KB limit, 30 questions, 100 payments and 30 days** are my co-founder's defaults.

## Waiting for me

1. Confirm or change the sketch in `venture/product/docs/screens.md`, and write "Done when" and my answer above.
2. **Instruction 5:** put it online, then try it in Claude and ChatGPT and save `claude.png`, `chatgpt.png` and `text.png`.
3. **Instruction 6:** the talk-through. **Instruction 7:** the end-of-step review.
4. The practice questions and the reflection.
