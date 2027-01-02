# Scope: what the MVP does, and what waits (step 17)

> **Who wrote what.** My co-founder (Claude Code) drafted this on 22 December 2026 from [plan.md](plan.md), [solution-concept.md](solution-concept.md), [vertical-decision.md](vertical-decision.md), the review desk's [SPEC.md](../prototype/review-desk/SPEC.md) and the slice I chose that day in a question dialog. The evidence rule is its draft, mine to confirm in my own words. I chose "cash paid on site" as the idea to test against it. The architecture is in [architecture.md](../product/docs/architecture.md).
>
> **Since steps 20 to 23** *(decision log, from 26 December 2026; added here on 31 December and 2 January 2027)***:** builders sign in with a 6-digit code instead of a signed link, and answer in a chat on the same page. The connector in Claude and ChatGPT also answers questions about the week's money and shows the week on a screen, and it is made for builders first, before our reviewer. From there a builder can also start a week's check, after a yes, and people who ask are told of four moments: answers are needed, ready for review, the week is back, a week stopped. Our reviewer still approves on a page opened from a signed link, signed in. The academy's steps ask for these, no builder did, so the evidence rule below wasn't met for them.

## What the MVP does

One checked week for one small house builder, end to end:

- It takes one bank account's export for one week, the week's receipt photos and the messages that matter, through a private page the builder opens from a signed link.
- It has a model read each paper. A reading is only a reading: no field's value comes from a model.
- It fills What for, Site and Category for a bank line only when one of my accountant's admitted rules fires and quotes its evidence. Otherwise it asks the builder, and their answer fills the field as an admitted rule says.
- It shows the builder the questions on the same page, and records their answers.
- It shows our reviewer every line with its evidence *(31 December 2026: what was read from each paper, not yet its photo)*. The reviewer accepts or corrects each field, and approves the week before it goes back *(mine to confirm)*.
- It gives back one spreadsheet with two tabs, checked payments and questions to answer. Every bank line is on it, in the bank's order, and the totals equal the bank export.
- *(31 December 2026: today my accountant has approved no rule, so every line would come back Waiting, with its questions. And once rules are approved, only those on the bank's own words can fill a field until the matching of receipts to payments is built. Which step builds it is mine to decide. A builder's answer fills in nothing yet either (`../product/spec.md`, section 12.1). Our reviewer can't accept or correct a field on their page yet, only through an address in the API, and a correction changes nothing by itself (section 12.2). And a new company starts on step 18's release, `week-worker.v1`, whose weeks go back with no spreadsheet, so I move each pilot company to `week-worker.v2` before its first week (sections 11.4 and 14).)*
- It keeps one case file for the week, and keeps every builder's records apart from every other builder's.
- Part of the work is also reachable from Claude and ChatGPT, through the connector (steps 21 to 23), because the academy builds both faces: where a week stands, its questions and answers, a link to send a receipt, and what was spent. The bank export, "I've sent everything" and the spreadsheet stay on the page, which builders in my pilot will use. *(2 January 2027, my co-founder's note: since step 23 a builder can also say "I've sent everything" there, after a yes. Our reviewer still approves only on the page, as I chose.)*

## What the MVP deliberately doesn't do

| Feature | Why it tempts | Why it waits |
| --- | --- | --- |
| Cash paid on site with no bank line, with a photo or voice note for each cash payment | It's the strongest objection in my [idea gate](idea-gate.md): cash may never reach the bank export | Refused by the evidence rule on 22 December 2026, below |
| Posting to the builder's books, or a link to their accounting product | It would save them typing the week in again | [plan.md](plan.md), step 4: only if several paying builders use the same product, and typing it in again costs them time |
| The monthly close | It's the step's own example, and the bigger job | plan.md: a separate offer, once the weekly records are reliable and a qualified accountant agrees to oversee it and say what they'll sign |
| A total for each house | Owners may look for what a house cost ([solution-concept.md](solution-concept.md)) | The offer's two tabs have none, and no builder has asked yet. *(31 December 2026: the spreadsheet my co-founder built has a line "Money out by site" at the top of its first tab (`../product/spec.md`, section 12.3). It names no house yet, because no company's sites are recorded. The evidence rule wasn't met for it. Taking it out or keeping it is mine to decide, before any company's sites are recorded.)* |
| WhatsApp, for receipts and answers | Builders may already use it (my guess, untested) | My slice's channels are the page and the signed link (my choice, 22 December 2026). Meta's business terms are unchecked |
| Voice notes; one payment split between houses; several receipts that add up to one payment; a supplier's running account; cheques; bank charges | Real weeks may have them (my guess, untested) | The review desk's version 1 leaves them out ([SPEC.md](../prototype/review-desk/SPEC.md), section 15); each waits for evidence that builders need it |
| More than one bank account, or more than one week at a time | A builder may have several | The pilot is one bank account and one week (plan.md, step 2) |
| Taking payment inside the product | Less work collecting fees | How the pilot's fee is collected is mine to agree with the builder. Step 37 builds payments |
| Suggesting a house or category from a payee's name, or from habit | It would fill more fields | Never in the MVP: a payee's name alone fills nothing (review desk invariant 5) |
| Tax lines or filings, paying suppliers, signing off accounts | Builders may ask | Not the offer. Paying suppliers stays with the builder; tax and signing off accounts are work my accountant hasn't agreed to |

## The evidence rule *(my co-founder's draft, mine to confirm)*

A feature joins the MVP only when both of these are true:

1. **Builders showed they need it,** in one of three ways:
   - three pilot builders asked for it unprompted, not in answer to a question of mine (the step's own example number, mine to change); or
   - a paid pilot week showed that its absence cost the builder money, or stopped them paying for a second week; or
   - my accountant wrote that a checked week can't be relied on without it.
2. **It fits the offer** (a checked week, or the next offer I've decided on), and every test still passes with it in.

The evidence must be in `venture/evidence/`, anonymized, and named in the decision log with the decision. Interest in an interview, my own guess or my co-founder's suggestion doesn't count.

## The rule applied: cash paid on site (22 December 2026)

- **The idea:** bring each cash payment made on site into the checked week, with the supervisor's photo or voice note for each one ([problem.md](problem.md), option c).
- **The evidence today:** none. I have no pilot builder yet. `venture/evidence/discovery-tracker.csv` holds only its header row, so no interview has been held, and my accountant hasn't written about it.
- **The verdict:** refused for the MVP by this draft rule. It's in the [decision log](decision-log.md). If I change the rule, I apply it to this idea again.
- **What the refusal leaves open:** my idea gate's strongest objection, "cash paid on site may never reach the bank export", is still unanswered. The pilot must test whether a week of bank lines alone is worth paying for. Questions for the pilot:
  - How much of the week's spending was cash with no bank line?
  - Did the builder pay for a second week, and if not, was missing cash the reason?
- **What stays in:** a cash withdrawal from the bank is a bank line, so it stays on the spreadsheet like every other line (the review desk's check K1).

## Changing this scope

Any change goes in the decision log with its evidence. A feature that meets the rule is added here first, then to the spec, then built.
