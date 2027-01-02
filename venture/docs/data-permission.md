# Data permission: what one checked week touches (step 17)

> **Who wrote what.** My co-founder (Claude Code) drafted this on 22 December 2026, for me to check. I have no pilot builder yet, so no request has been sent and no builder has given permission. No real record may be uploaded until a builder's written permission is here, redacted.
>
> This draft states no law. Which data protection rules apply depends on where each builder and I are, so I check the official sources for both and ask a qualified local adviser ([founding across borders](../../docs/founding-across-borders.md)). The repo rules are in [privacy and evidence](../../docs/privacy-and-evidence.md): none of a builder's data ever goes in the repo, and none goes into a chat with a coding agent ([problem.md](problem.md)).
>
> *31 December 2026: my co-founder compared this list with the product's code and corrected it, for me to check. The biggest gap: it said the AI provider gets only photos and messages, but it also gets the week's bank lines, questions and answers.*

## What the slice touches

The slice is one checked week ([architecture.md](../product/docs/architecture.md)). "Mine" below means my own accounts. Every store keeps each builder's data apart from every other builder's.

| Data | Why we need it | Where it's kept | Who can see it | How long it's kept |
| --- | --- | --- | --- | --- |
| The bank export for one account and one week: dates, the bank's words, amounts, payees' names, references, balances | To check every payment | Its lines, totals and balances in Neon (mine), and the lines and totals in the week's conversation (its Durable Object) once the worker looks at the week. The file itself isn't kept, except inside a bank feed's event while the event waits on the Queue, or on the dead-letter queue if it failed | The builder's own people, our reviewer and me. The model provider gets the lines and totals too (below) | *(mine to decide: the pilot agreement sets the deletion date, [plan.md](plan.md), step 2)* |
| Receipt photos: supplier names, amounts, and sometimes people's names, phone numbers or addresses | The evidence for a payment. Until matching receipts to payments is built, they fill in nothing: they are read, and listed with the week | R2 (mine) | The same | *(mine)* |
| Messages typed in Ledger Desk's own chat | To tell the week's check something no paper shows | Neon (mine), word for word in the week's case file, and in the week's conversation (its Durable Object) once the worker looks | The same, and the model provider (below) | As the case file (its row below) |
| A chat export: every message in the chats the builder exports, with the names and numbers of the people in them. **The product takes none today**; whether I ask for one is my choice before interview 1 ([problem.md](problem.md), "Before interview 1") | The evidence for a payment | R2 (mine), if I build it | The same | *(mine)* |
| Readings: what the model read from each receipt photo | So our reviewer sees what was read, and to ask about a part that isn't clear. Once matching is built, to fill a field with a quote | Neon (mine), and the week's Durable Object | The same | *(mine)* |
| Each receipt photo while a model reads it; and the week's bank lines, totals, fields, questions, answers and messages while the worker works on the week | A model reads the papers and works on the week | Sent through Cloudflare AI Gateway to the model provider, Anthropic for Claude by default | The provider's systems, under its terms | The provider's terms, still to check |
| AI Gateway's log of each model call | Cloudflare keeps it | Cloudflare (mine) | Me | Up to 7 days if my first gateway was made on or after 24 September 2026, otherwise until deleted ([foundation memo](foundation-memo.md)); *(mine to set)* |
| What the week's Workflow and Queue messages carry: IDs and counts from step to step, and at the end the words told to the builder, which can hold the week's totals, a field's value and its quote, or our reviewer's reason. A bank feed's event holds the whole export; a refused one leaves its reason in Neon (mine), which can quote the export | To run the week's process | Cloudflare Workflows and Queues (mine) | *(to check in Cloudflare's docs: who can see a Workflow's step results and a queue's messages)* | *(to check in Cloudflare's docs)* |
| Whatever the Worker's code writes to its logs, errors included | To find and fix faults | Cloudflare's Workers logs (mine; logging is on in `venture/product/cloudflare.config.ts`) | Me | *(to check in Cloudflare's docs; mine to decide what may be logged)* |
| Fields, questions, the builder's answers and our reviewer's reviews | The week's result | Neon (mine), and the week's conversation (its Durable Object) once the worker looks | The builder's own people, our reviewer and me. The model provider gets them too (above) | *(mine)* |
| Half-finished answers, typed on the week's screen in Claude or ChatGPT and not sent yet, from step 22 | So a person can stop and finish later | One Durable Object for each person in each company (mine) | That person, and me. Claude or ChatGPT gets them too, as they are typed on its screen, and again each time that person opens the week there (below) | Until they're sent or emptied, and at most 30 days after their last change |
| The case file: who did what and when, and people's own words as they gave them: messages, answers, corrections and a rejection's reason | To show how the week was checked | Neon (mine) | The builder's own people, our reviewer and me. The model provider gets its latest records too (below) | The app can't delete it, so until step 30 I delete it by hand. *(Mine, with my adviser: records of work may need keeping longer than the papers)* |
| The checked week's spreadsheet | What the builder buys | R2 (mine): one file for each run, still there after the builder downloads it | The same | Until I delete it *(mine)* |
| Sign-in details for our reviewer, me, and the builder and their staff: email address, name if given, role | To sign in | Neon, Better Auth's tables (mine) | Me | Until I delete them by hand: nothing in the product deletes a person or an invitation yet (step 30). The address of someone invited who never joined stays too |
| Counts of sign-in requests: the internet (IP) address of whoever asks for a code, and a keyed hash of the email address | To stop someone guessing at codes, or filling a mailbox | Neon (mine) | Me | An IP address: about an hour or two after its last request. A hash: once its time limit ends (at most a day), at the next hourly check |
| Each sign-in code and invitation email: the person's address, a code that works for 5 minutes, or their role and an invitation link that works for 48 hours | To let the person in | Sent through Resend, my email service from 30 December 2026 | Resend, and me in its dashboard | 30 days in Resend, by its documentation of 30 December 2026 |
| Which AI app a person connected, for which company, and their connection's tokens (kept as hashes; the last renewal's answer is also kept, encrypted, so a renewal tried again works), from step 21 | To let Claude or ChatGPT in as that person | Neon, Better Auth's tables (mine) | Me | A connection ends once that app hasn't used it for 30 days; *(mine to decide when its rows are deleted)* |
| Notices, from step 23: that a week needs answers, waits for our reviewer, is back or has stopped. Each holds the week, one line on what happened and what comes next, how many questions and until when. While it waits in Neon and on the Queue, a review's notice also holds the ID of the reviewer who was asked, which is never sent | To tell people who asked for it in their AI app | Neon (mine), then the Queue (mine) until it is sent | Me, and whoever runs the address the person's AI app gave (below) | In Neon until I delete it; on the Queue until it is sent or given up, about a quarter of an hour |
| Who asked for those notices: the person, their AI app, the address the app gave and the secret it signs with | To send them there, and nowhere else | One Durable Object for each company (mine) | Me | A day at most after the app last asked |

## Where else it goes

- **The model provider.** Each receipt photo goes with the model call that reads it. When the worker looks at the week, its bank lines (dates, the bank's words, amounts), totals, fields and questions go to the model too, and from step 19 the case file's latest records, with the builder's messages and answers. The balances, the bank's file and a paper's file name don't. *(Whether the model should see less than this is mine to decide.)* By default, Anthropic deletes API inputs and outputs within 30 days, with exceptions such as calls flagged under its Usage Policy. Whether those terms cover calls paid through Cloudflare's Unified Billing is unchecked ([foundation memo](foundation-memo.md)). That needs checking before any builder's paper is read.
- **AI Gateway's logs.** The gateway logs prompts and replies by default. Logging can be turned off, but calls paid through Unified Billing are still logged with their details, not their text (foundation memo).
- **Claude or ChatGPT, if the connector or the review screen is used there** (steps 21 to 23). What a tool returns or the screen shows (bank lines, receipts' file names, our questions, answers, answers begun but not sent, as they are typed, and, since step 23, the company's name, in the question before a check starts) enters that AI app's conversation, under the terms of the account that opens it: Anthropic's for Claude, OpenAI's for ChatGPT. Until I name those accounts and terms here, no real builder's week is opened through them.
- **The address a person's AI app gives for notices** (step 23), if they ask to be told there when a week needs them. It gets what the notices' row above says, and never a payment, an amount, a question's words, a file's name, a person or the company's name. ChatGPT asked for one on 2 January 2027, with made-up data, and got it. Where its address is I haven't seen yet: only since that evening does my log name the host of each one that arrives. No real builder's notice is sent before the accounts and terms above are named. *(Added by my co-founder, 2 January 2027.)*
- **Resend sends the sign-in codes and invitations** (my choice, 30 December 2026). It gets the person's email address and the email's words, never a bank line, a paper, a message or the company's name. Its documentation says it keeps customer data in the United States, and emails for 30 days on the free plan. Until I own a domain it delivers only to my own address. Before the first email to anyone else, I read its data agreement and tell the builder about it in the permission request below.
- **Cloudflare and Neon** hold the stores above, in my accounts. Where they keep the data is mine to choose before the first real record.

## Other people in the papers

Receipts and messages name people who never agreed to anything: suppliers, labour contractors, clients and site staff. So:

- if I ask for exported chats, the request asks builders to export only the ones about the week's payments, because a chat export holds the whole chat and every message in it is read;
- their details are used only to check those payments, and are deleted with the week's papers, except what the case file must keep (its row above);
- none of it goes in the repo, the tests or a demo, which use made-up data only.

## Before the first real record *(mine to settle)*

- A builder's written permission, recorded below, redacted.
- Who our reviewer is, and their written agreement to look at each pilot week before it goes back. If it's my accountant, we both approve that promise first ([founders.md](founders.md), "Customers"). What the review contract checks is my accountant's to decide.
- My accountant's yes to the request's promise that payments are filled in only under rules they approved (founders.md, "Customers").
- The deletion date, in the pilot agreement.
- How deletion is done: step 30 builds deletion across every store, so a pilot before step 30 needs a written way to delete the week from R2 (its papers and each run's spreadsheet), Neon (the case file included, which the app itself can't delete), the week's Durable Object, each person's half-finished answers (another Durable Object), the Workflow, any Queue messages still holding it, AI Gateway's logs and the Worker's logs, and a check that it worked. The model provider's copy follows its own terms.
- The model provider's terms for calls through Unified Billing, and the gateway's log setting.
- If the connector or the review screen is used for a real week: which Claude or ChatGPT accounts open it, and their terms. The same for its notices: whose address they go to.
- Where Neon and R2 keep the data, and with them each week's object, its Workflow, each person's half-finished answers and each company's list of who asked for notices. The product asks Cloudflare to keep those near Neon, which is a wish, not a promise (`../product/spec.md`, section 6). *(Widened by my co-founder, 1 January 2027.)*
- A domain of my own for the sign-in emails, and Resend's data agreement read. The permission request below names the email service since 31 December 2026, with its details still in brackets.
- Whether I ask for receipt photos before the matching is built: today they fill in nothing (`../product/spec.md`, sections 4 and 12.4). *(Added by my co-founder, 31 December 2026.)*
- What my adviser says about the rules that apply to the builders and to me.

## The permission request *(draft, to send once I have a pilot builder)*

Square brackets are filled in for each builder, from what I settled above. The builder replies in writing.

> **Ledger Desk: permission to use your records for one checked week**
>
> We'd like to check one week of your payments. For that we need:
>
> - the bank statement for one account, for [dates], saved as a CSV file;
> - photos of that week's receipts;
> - [my choice before interview 1: the messages about those payments, typed to us or sent as screenshots, never a whole chat / the chats about those payments, exported from your messaging app].
>
> **What we do with them.** An AI model, run by [provider], reads your receipt photos: it writes down what each one says, and what kind of paper it is, and it can misread. It also sees the week's bank lines, our questions, and your messages and answers while it works on your week. It fills in no payment itself. Each payment is filled in only from the bank's own words on your statement, under rules my accountant has approved, and anything else becomes a question for you. [Until our product can match receipts to payments, your receipts fill in nothing: we read them and list them with your week, and our reviewer sees what was read.] Our reviewer looks at the week before you get it back. You get one spreadsheet with two tabs: checked payments, and questions to answer.
>
> **Signing in.** You and your staff sign in with your email address. [Resend], the service that sends the sign-in codes and invitations, receives your address and keeps each email for [30 days].
>
> **If you use Ledger Desk inside Claude or ChatGPT,** what it shows there (your bank lines, your receipts' file names, our questions and your answers, and your company's name), and what you type there, sent or not, also goes into your own account with [Anthropic / OpenAI], under their terms. [If you ask to be told there when your week needs you, it also gets which week, what happened in one line, and how many questions wait.] You can use our page instead.
>
> **Where they're kept, and who sees them.** In our accounts with [Cloudflare and Neon], in [where]. In Ledger Desk, only your own people, our reviewer and I can see them. To read your receipt photos, and to work on your week's bank lines, questions, messages and answers, [provider] receives them and keeps them for up to [its period] under its own terms, and our gateway's logs keep [what] for [how long].
>
> **How long.** We delete your papers and the week's records from our accounts on [date], or sooner if you ask. [The record of what we checked, which also holds the messages and answers you and your staff sent us, is kept until [date], because [reason].] [Provider]'s copy follows its own terms.
>
> **Other people's details.** [If we ask for exported chats: a chat export holds the whole chat, and we and our software read every message in it, so please export only the chats about the week's payments.] Receipts and messages show your suppliers', contractors' and clients' names and numbers.
>
> **You can stop at any time,** and we'll delete what you sent from our accounts[, except the record of what we checked, as said above].
>
> If you agree, please reply "I agree" in writing.

## Replies *(redacted copies: names, signatures and contact details removed)*

| Pilot builder (segment and size band) | Request sent | Reply | Redacted copy |
| --- | --- | --- | --- |
| None yet | — | — | — |
