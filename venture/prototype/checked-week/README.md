# The checked week: my step 14 prop

A prop is a prototype built for a conversation, not a product. This one is the spreadsheet a small house builder gets back after we check one week of their payments: one file, two tabs, **Checked payments** and **Questions to answer**. I show it to people from my target profile and watch what they do with it.

**Everything in it is made up:** the builder ("Demo Builder (made-up sample)"), the three houses, the 20 bank lines, the receipts and the messages. They come from the review desk's sample week (`../review-desk/src/sample/`). No sign-in, no database, no upload, no deploy, no AI call, and no real customer's data.

The core interaction it tests, and what it leaves out on purpose, are in [`venture/docs/solution-concept.md`](../../docs/solution-concept.md).

## What the file shows

These numbers come from the running code, and the tests pin each of them:

- 20 bank lines, in the bank's order: 10 **Checked**, and 10 **Waiting** on 12 questions the file puts to the builder ("Who answers: You").
- Money out 570,650.00 and money in 655,000.00, the same as the bank file. The opening balance plus money in, less money out, gives the bank's closing balance.
- **Looked at by a person: 15 of 20.** The script plays our reviewer the way the review desk's own screen lets a person do it: on each line where the desk filled at least one field, it accepts what the desk filled, as it stands, and fills nothing. Lines 4, 7, 8, 16 and 19 have nothing filled, only questions, so there is nothing to accept and they stay "Not yet". **No person looked at these made-up lines, and nothing in the file says so.** That breaks a rule in my solution concept, so I choose a fix before session 1 (`step-14-the-prototype-as-a-prop/NOTES.md`).
- **No accountant has checked any rule in it.** A line that rests on a draft rule names it ("Draft rules used: …"; 14 lines do), and the top lines say "Rules marked draft have not been checked by an accountant". Three rules it uses carry no draft mark: FOR-R, FOR-M and SITE-B, where a paper, a message or the bank's words say what was bought or which site. The review desk counts those as reading what the records say, not as bookkeeping rules. Nothing in the file says those three haven't been checked either, so I choose a fix for that before session 1 too.
- Tab 1 is 21 columns wide and tab 2 is 15: the review desk's spreadsheet as it stands (its `SPEC.md`, section 10).

## Open it

The file is already in this folder: `ledger-desk-demo-builder-week-2026-11-23.xlsx`. Hand it over unopened, on the device and in the app the builder would really use: on their own phone if they agree to receive it (it holds made-up data only), or on a phone or laptop like theirs. Note the device and the app it opened in.

## Make it again, and test it

You need Node 24.2 or later, which runs the TypeScript directly. Once, to get the review desk's packages (the script uses its code to write the file):

```
cd venture/prototype/review-desk
npm install
```

Then, from this folder (`venture/prototype/checked-week`):

```
node checked-week.ts
node --test checked-week.test.ts
```

The first command writes the spreadsheet again, with the same contents. (Inside the zip, each part carries a time in the computer's own time zone, so a computer in another zone writes different bytes for the same contents.) The second runs 9 tests. They unzip the file with their own code and add up the bank file themselves:

1. the two tabs, in order, 21 and 15 columns wide;
2. every bank line once, in the bank's order, with the bank's own date, words and amount;
3. the totals and the balance line agree with the bank file;
4. every waiting payment asks a question that is on tab 2, for the builder, still open, and a checked one asks nothing;
5. today's numbers: 10 checked, 10 waiting, 12 questions, 15 looked at (all but lines 4, 7, 8, 16 and 19), 14 lines naming a draft rule, and FOR-R, FOR-M and SITE-B as the only unmarked rules;
6. the script plays our reviewer only where the desk's screen would let a person, and fills nothing;
7. the file says it is made up, and what it is not;
8. the script gives the same bytes every time it runs;
9. the file in this folder holds what the script makes now.

## A session, step by step *(my co-founder's draft, mine to change)*

1. **When.** After the interview's ask, or on another day, so the file doesn't sway how they answer the ask.
2. **Consent first.** Read my consent script (`venture/docs/discovery/consent.md`), with the changes below. Ask separately before recording the screen and before recording their voice. Record the screen only on a device I bring, with nothing else open on it; on their own phone, take notes only, because its messages and alerts would show. Raw notes stay outside the repo.
3. **The task, then silence.** Say: "This is a made-up week of a builder's payments. Imagine it's your own week and you've just got it. Do what you'd do with it." Then watch and stay quiet. If they ask what to do, say: "Whatever you'd do if I weren't here." If they ask what an English word means, translate that word only, without saying what to do, and note the word.
4. **Write down what they do, not what they say.** For example: "opened tab 2 after about a minute", "scrolled right past column G", "called someone about Q2 (their supervisor)", "searched for House 3". Keep anything they say on a separate line, as a quote. Anyone else is written down by role only, never by name or number.
5. **What to watch:**
   - how they open it, and on what: phone or laptop, zooming, turning the phone;
   - what they look at first: the top lines, one payment, the pink cells, or the second tab;
   - whether they find the second tab without help;
   - whether they look for what one house cost (the file has no total per house), and what they do then;
   - with the questions: whether and how they answer (in the file, aloud, by calling or messaging someone) or skip them. Not which answer they pick: the week is made up, so no answer is right or wrong;
   - whether they read "Checked" as approved or paid, and any word they stop at, such as "Bank export" or "posted to any books";
   - whether they check the totals against their own bank app;
   - whether they forward the file or show it to someone (an accountant, a partner, a clerk). Note what they do; don't ask "would you";
   - where they hesitate or misread, and anything they try that the file doesn't do.
6. **If they open their own bank app, make or take a call, or someone else joins,** stop all recording, screen and sound, at once, and look away from their screen. Note only what happened, and the other person's role if they say it, never what was on their screen. Start recording again only when it's over and they say it's fine. If someone joins to look at the file, ask for their consent too, or keep recording off while they're there.
7. **If they ask the price, or offer to send their own records,** give no price and no date, and take nothing. Say I'm still testing, and note the ask: following it up is for my interview's ask, by its own rules.
8. **After the task,** tell them plainly that no person looked at these made-up lines and no accountant has checked any rule in the file. Then answer their questions. Don't explain the file before they try.

**Changes to my consent script for a prop session** *(my co-founder's draft, mine to approve before session 1)*:

- Point 1 becomes: "I'm [my first name]. I'm starting a company for house builders. I've made a rough sample of what we'd send back, with a made-up builder's payments, and I'd like to see what you do with it."
- Point 2 becomes: "I'll show you the sample and watch what you do with it. It takes about [15] minutes. There's no right or wrong way to use it, and I won't try to sell you anything."
- Point 4 asks twice: "May I record the screen of my [phone or laptop] while you use the file? Only the made-up file will be open on it, and if you open your own apps, take a call or someone joins, I'll stop recording." Then, separately, the sound, as the script already asks.
- Point 7 says "one session's full notes" instead of "one interview's full notes".
- Each session gets its own code (P1 to P5) and its own consent code (`notes`, `notes+recording` or `declined`), kept with its notes in `venture/evidence/prototype-sessions.md` beside the person's contact ID from the tracker. The tracker's consent column stays the interview's. The notes say which recording it was: screen, sound or both. Raw notes and recordings are deleted by the same date as an interview's.

## Files

| Path | What it holds |
| --- | --- |
| `checked-week.ts` | The script: loads the sample week, runs the review desk, plays our reviewer where the desk's screen allows, writes the file |
| `checked-week.test.ts` | The 9 tests, written before the script and tightened after a review |
| `ledger-desk-demo-builder-week-2026-11-23.xlsx` | The prop itself |
| `package.json` | `npm run make` and `npm test` do the same as the two commands above |
