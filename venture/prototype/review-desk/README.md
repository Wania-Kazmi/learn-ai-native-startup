# Ledger Desk: the review desk

**It never guesses. It asks.**

A small house builder sends one week of records: a bank export, photos of receipts and the few messages that matter. For every bank line the desk fills in three things: what the payment was for, which house it was for, and which category it belongs in. It fills a field only when a paper, a message or the bank's own words show it, and it shows the exact words. Where nothing shows it, the field turns pink and becomes one plain question for the builder. The builder gets back one spreadsheet with two tabs, and its totals are proved against the bank export before the file is offered.

Everything here is made up: the builder, the bank lines, the receipts and the messages.

- **Live link:** not deployed yet.
- **Runs entirely in the browser.** No server, no key, no sign-in. The built page tells the browser it may not send anything anywhere (`connect-src 'none'`).

## Try it

```
npm install
npm run dev
```

Then open the address it prints, with `?fresh=1` at the end to start clean. A one-minute path:

1. **Start.** Switch the receipt off on the one payment shown: its three values turn into three questions. Switch it back on.
2. **Check.** Open the sample week. Line 8, `CITY HARDWARE MART 3,450.00`: a cash memo from the same shop on the same day is 90.00 off and marked paid in cash, so the desk does not use it. It asks.
3. **Ask.** Tap answers on the builder's card. The pink drains and the line turns checked.
4. **Send.** All twelve checks hold, so the spreadsheet is offered. Press **Remove a bank line**: the checks fail, the download disappears and the stop bar says which line is missing.

To answer as the builder, open `#/answer`, in a narrow window to see it as a phone shows it. With the desk open in a second window of the same browser, an answer tapped in one shows in the other. A phone itself can't open it yet: nothing is deployed, and `npm run dev` serves this computer only.

## Check the three claims

```
npm test
```

568 tests on 11 December 2026, and 714 on 31 December 2026. Three of them protect the claims:

| Claim | Test |
| --- | --- |
| On the sample week the desk guesses nothing: no field is filled where the right answer is to ask, and no right value rests on the wrong evidence | `test/desk.test.ts`, "guesses nothing" |
| Every bank line appears once, in the bank's order, and money out and money in equal the bank export | `test/desk.test.ts`, "keeps every bank line" and the spreadsheet tests |
| Every hard check catches the damage it is there for | `test/desk.test.ts`, "each hard check catches the damage it is there for" |

Five of the test files (`test/spec-*.test.ts`) were written from `SPEC.md` alone, by testers who never saw the code. One statement in `test/spec-invariants.test.ts` was changed on 31 December 2026, with the new rule that a question keeps its number (`SPEC.md`, section 10).

`test/second-look.test.ts` ends with random series of answers and reviewer actions: after every tap the twelve checks hold, no value rests on an answer that was taken back, and what our reviewer asks reaches the builder's page. A longer run of the same kind, on 31 December 2026, found that a builder's yes to a paper could be lost, in three ways (`test/third-look.test.ts`). After the fix, 41,964 taps found nothing, on the sample week and on 2,800 made-up weeks where bills fit more than one payment.

## How it works

The AI reads, the rules decide, the checks block, a person approves.

- **Reads.** A reading only repeats what a paper says. Today the sample readings are typed by hand; a recorded AI reading will sit beside them and be compared part by part. A part that cannot be read is never used.
- **Decides.** `src/core/rules.ts` holds every rule as data. One pure function, `runDesk(week, actions)`, works out the whole week again after every action, so nothing drifts.
- **Blocks.** `src/core/checks.ts` and `src/core/workbook.ts` hold twelve hard checks. The download is offered only when all of them pass.
- **Approves.** A reviewer accepts, changes (always naming what shows the new value) or asks.

## What is real and what is not

- The data is made up.
- Every bookkeeping rule is a draft by an AI. No accountant has checked any of them. The app marks each one "Draft rule". Eight more rules only repeat what a paper, a message, the bank's words, the builder or our reviewer says. They carry no mark, and no accountant has checked them either. Two of the marked ones (SITE-R and SITE-M) also repeat only what a paper or a message says: where that line belongs is a question for the accountant.
- The right answers the score is measured against were drafted by the founder's AI co-founder from the papers, before the matching code. The founder has not confirmed them yet.
- The receipt pictures are drawn by a script from the sample records, not photographs.
- There is no customer yet.
- Never guessing is not the same as never being wrong: the desk is only as right as the papers it is given.

## Files

| Path | What it holds |
| --- | --- |
| `SPEC.md` | What the desk does. Section 2 lists every choice still waiting for the founder |
| `API.md` | The core's functions and ids |
| `src/core/` | The desk itself: plain TypeScript with no browser types |
| `src/screens/` | The screens, the words and the styles |
| `src/sample/` | The made-up week and its right answers |
| `scripts/` | `npm run draw` draws the receipts; `npm run earlier-worker` reads the earlier AI worker's saved answers from step 6 |
| `design-preview.html` | Every component on one page (open `/design-preview.html` while `npm run dev` runs) |
