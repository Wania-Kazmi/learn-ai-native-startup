# Data permission: what one checked week touches (step 17)

> **Who wrote what.** My co-founder (Claude Code) drafted this on 22 December 2026, for me to check. I have no pilot builder yet, so no request has been sent and no builder has given permission. No real record may be uploaded until a builder's written permission is here, redacted.
>
> This draft states no law. Which data protection rules apply depends on where each builder and I are, so I check the official sources for both and ask a qualified local adviser ([founding across borders](../../docs/founding-across-borders.md)). The repo rules are in [privacy and evidence](../../docs/privacy-and-evidence.md): none of a builder's data ever goes in the repo, and none goes into a chat with a coding agent ([problem.md](problem.md)).

## What the slice touches

The slice is one checked week ([architecture.md](../product/docs/architecture.md)). "Mine" below means my own accounts. Every store keeps each builder's data apart from every other builder's.

| Data | Why we need it | Where it's kept | Who can see it | How long it's kept |
| --- | --- | --- | --- | --- |
| The bank export for one account and one week: dates, the bank's words, amounts, payees' names, references, balances | To check every payment | The file in R2; its lines in Neon (mine) | The builder's own people, our reviewer and me | *(mine to decide: the pilot agreement sets the deletion date, [plan.md](plan.md), step 2)* |
| Receipt photos: supplier names, amounts, and sometimes people's names, phone numbers or addresses | The evidence for a payment | R2 (mine) | The same | *(mine)* |
| The chat export: every message in the chats the builder exports, with the names and numbers of the people in them | The evidence for a payment. Every message is read, and the ones not used are listed for the builder | R2 (mine) | The same | *(mine)* |
| Readings: what the model read from each receipt photo and chat message | To fill a field with a quote, or ask | Neon (mine), and the conversation's Durable Object | The same | *(mine)* |
| Each receipt photo and chat message, while a model reads it | A model reads it | Sent through Cloudflare AI Gateway to the model provider, Anthropic for Claude by default | The provider's systems, under its terms | The provider's terms, still to check |
| AI Gateway's log of each model call | Cloudflare keeps it | Cloudflare (mine) | Me | Up to 7 days if my first gateway was made on or after 24 September 2026, otherwise until deleted ([foundation memo](foundation-memo.md)); *(mine to set)* |
| What the week's Workflow and Queue messages carry from step to step | To run the week's process | Cloudflare Workflows and Queues (mine) | *(to check in Cloudflare's docs: who can see a Workflow's step results and a queue's messages)* | *(to check in Cloudflare's docs)* |
| Whatever the Worker's code writes to its logs, errors included | To find and fix faults | Cloudflare's Workers logs (mine; logging is on in `venture/product/cloudflare.config.ts`) | Me | *(to check in Cloudflare's docs; mine to decide what may be logged)* |
| Fields, questions, the builder's answers and our reviewer's reviews | The week's result | Neon (mine) | The builder's own people, our reviewer and me | *(mine)* |
| The case file: who did what, and when | To show how the week was checked | Neon (mine) | The same | *(mine, with my adviser: records of work may need keeping longer than the papers)* |
| The checked week's spreadsheet | What the builder buys | R2 (mine), until the builder has it | The same | *(mine)* |
| Sign-in details for our reviewer, me, and the builder and their staff: email address, name if given, role | To sign in | Neon, Better Auth's tables (mine) | Me | While the account is open |
| Each sign-in code and invitation email: the person's address, a code that works for 5 minutes, or their role and an invitation link that works for 48 hours | To let the person in | Sent through Resend, my email service from 30 December 2026 | Resend, and me in its dashboard | 30 days in Resend, by its documentation of 30 December 2026 |
| Which AI app a person connected, for which company, and their connection's tokens (kept as hashes), from step 21 | To let Claude or ChatGPT in as that person | Neon, Better Auth's tables (mine) | Me | A connection ends after 30 days without use; *(mine to decide when its rows are deleted)* |

## Where else it goes

- **The model provider.** Each receipt photo and chat message goes with the model call that reads it. By default, Anthropic deletes API inputs and outputs within 30 days, with exceptions such as calls flagged under its Usage Policy. Whether those terms cover calls paid through Cloudflare's Unified Billing is unchecked ([foundation memo](foundation-memo.md)). That needs checking before any builder's paper is read.
- **AI Gateway's logs.** The gateway logs prompts and replies by default. Logging can be turned off, but calls paid through Unified Billing are still logged with their details, not their text (foundation memo).
- **Claude or ChatGPT, if the connector or the review screen is used there** (steps 21 to 23). What a tool returns or the screen shows (bank lines, readings, quotes, answers) enters that AI app's conversation, under the terms of the account that opens it: Anthropic's for Claude, OpenAI's for ChatGPT. Until I name those accounts and terms here, no real builder's week is opened through them.
- **Resend sends the sign-in codes and invitations** (my choice, 30 December 2026). It gets the person's email address and the email's words, never a bank line, a paper, a message or the company's name. Its documentation says it keeps customer data in the United States, and emails for 30 days on the free plan. Until I own a domain it delivers only to my own address. Before the first email to anyone else, I read its data agreement and tell the builder about it in the permission request below.
- **Cloudflare and Neon** hold the stores above, in my accounts. Where they keep the data is mine to choose before the first real record.

## Other people in the papers

Receipts and messages name people who never agreed to anything: suppliers, labour contractors, clients and site staff. So:

- the request asks builders to export only the chats about the week's payments, because a chat export holds the whole chat and every message in it is read;
- their details are used only to check those payments, and are deleted with the week's papers, except what the case file must keep (its row above);
- none of it goes in the repo, the tests or a demo, which use made-up data only.

## Before the first real record *(mine to settle)*

- A builder's written permission, recorded below, redacted.
- Who our reviewer is, and their written agreement to look at each pilot week before it goes back. If it's my accountant, we both approve that promise first ([founders.md](founders.md), "Customers"). What the review contract checks is my accountant's to decide.
- My accountant's yes to the request's promise that payments are filled in only under rules they approved (founders.md, "Customers").
- The deletion date, in the pilot agreement.
- How deletion is done: step 30 builds deletion across every store, so a pilot before step 30 needs a written way to delete the week from R2, Neon, the Durable Object, the Workflow, any Queue messages still holding it, AI Gateway's logs and the Worker's logs, and a check that it worked. The model provider's copy follows its own terms.
- The model provider's terms for calls through Unified Billing, and the gateway's log setting.
- If the connector or the review screen is used for a real week: which Claude or ChatGPT accounts open it, and their terms.
- Where Neon and R2 keep the data.
- A domain of my own for the sign-in emails, and Resend's data agreement read. The permission request below doesn't name Resend yet.
- What my adviser says about the rules that apply to the builders and to me.

## The permission request *(draft, to send once I have a pilot builder)*

Square brackets are filled in for each builder, from what I settled above. The builder replies in writing.

> **Ledger Desk: permission to use your records for one checked week**
>
> We'd like to check one week of your payments. For that we need:
>
> - the bank export for one account, for [dates];
> - photos of that week's receipts;
> - the chats about those payments, exported from your messaging app.
>
> **What we do with them.** An AI model, run by [provider], reads your receipt photos and chat messages: it writes down what each one says, and what kind of paper or message it is, and it can misread. It fills in no payment itself. Each payment is filled in only from what your papers show, under rules my accountant has approved, and anything they don't show becomes a question for you. Our reviewer looks at the week before you get it back. You get one spreadsheet with two tabs: checked payments, and questions to answer.
>
> **Where they're kept, and who sees them.** In our accounts with [Cloudflare and Neon], in [where]. In Ledger Desk, only your own people, our reviewer and I can see them. To read each receipt photo and chat message, [provider] receives it and keeps it for up to [its period] under its own terms, and our gateway's logs keep [what] for [how long].
>
> **How long.** We delete your papers and the week's records from our accounts on [date], or sooner if you ask. [The record of what we checked is kept until [date], because [reason].] [Provider]'s copy follows its own terms.
>
> **Other people's details.** A chat export holds the whole chat, and we read every message in it, so please export only the chats about the week's payments. Receipts and messages show your suppliers', contractors' and clients' names and numbers.
>
> **You can stop at any time,** and we'll delete what you sent from our accounts.
>
> If you agree, please reply "I agree" in writing.

## Replies *(redacted copies: names, signatures and contact details removed)*

| Pilot builder (segment and size band) | Request sent | Reply | Redacted copy |
| --- | --- | --- | --- |
| None yet | — | — | — |
