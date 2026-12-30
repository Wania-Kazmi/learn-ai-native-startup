# Ledger Desk's architecture: one checked week (step 17)

> **Who drew what.** The step asks me to sketch this myself first, in boxes and arrows, and then have my co-founder complete it. I didn't draw it by hand. On 22 December 2026, in a question dialog, I chose the slice and the channels, and chose to keep my foundation choice open until step 16's live run. My co-founder (Claude Code) drew this from those answers, my own files and the academy's rails and defaults ([AGENTS.md](../../../AGENTS.md), [the guide](../../../docs/universal-ai-application.md)). It is mine to redraw. Where a choice is still mine, this file says so.

**The slice.** One checked week for one small house builder. The builder sends one bank account's export for one week, receipt photos and the messages that matter. They get back one spreadsheet with two tabs, checked payments and questions to answer. Every bank line is on it, and the totals equal the bank export. Ledger Desk posts nothing to any books, pays nobody, files no tax and signs off no accounts. What waits, and why: [scope.md](../../docs/scope.md).

**Two words used below.** *Slice* means built in the MVP, in steps 16 to 24, even when a later step extends it. *Later* means not in the MVP: the step named teaches or builds it, and for some parts I decide then.

**Since step 20 (my choice, 26 December 2026), builders sign in** with a 6-digit code, and answer in a chat on Ledger Desk's own page. Wherever this file says a builder uses a signed link, read "signed in". Our reviewer still approves through a signed link, and must be signed in too (`../spec.md`, section 13).

## The sketch

```text
CHANNELS   slice: a private page, opened from a signed link (upload, answer, download);
                  the connector in Claude and ChatGPT (steps 21 to 23)
           later: WhatsApp, email, schedules
═══════════════════ the ownership line: everything below it is mine ═══════════════════
LAYER 1    Face 1: the standalone worker        Face 2: the MCP server at /mcp
  faces    Pi Durable, one Durable Object       the same tools, the review screen
           per conversation (steps 18, 19)      as an MCP App, long work (21 to 23)
                         └──────────────────┬──────────────────┘
LAYER 2    one tool layer (src/tools/) · the rule engine, in code · the model only reads
  core     KSoR: admitted rules only · SSoR: one case file per week
           DSoR: the door to the builder's records, src/dsor/
           the role contract and approvals · memory points where to look, never decides
                                            │
LAYER 3    the signed link, checked in code · sign-in and roles · the tenant module
  trust    forced row-level security · the door's decision records · tests and evals
                                            │
LAYER 4    Neon (records, case files) · R2 (papers) · Durable Objects · Workflows, Queues
  accounts AI Gateway to the models · one Cloudflare Worker · the builder's systems: none
```

## Channels: where builders work

| Channel | Who uses it, and for what | Slice or later | Step |
| --- | --- | --- | --- |
| A private page, opened from a signed link | The builder uploads the week's bank export, receipt photos and a chat export, answers the questions there, and downloads the spreadsheet | Slice: my choice, 22 December 2026 | 18 (signed links), 20 (the customer door) |
| The review screen | Our reviewer sees every line with its evidence, then accepts or corrects each field | Slice | 20 (sign-in and roles), 22 (the screen as an MCP App) |
| Claude and ChatGPT, through the connector | The same tools inside someone's own AI app | Slice: steps 21 to 23 build it, because the academy builds both faces. Builders use it first (my choice, 29 December 2026) | 21, 22, 23, 34, 40 |
| WhatsApp | Receipts and answers by message | Later: my builders don't use it in the slice. Not in step 20 (decided 26 December 2026): the channel is a chat on Ledger Desk's own page | 20 |
| Email | Files in, the spreadsheet out | Later | Not yet planned |
| Schedules | A reminder when a builder hasn't answered | Later | 19, 29 |

## Layer 1: the two faces

Both faces are thin. They turn a channel's way of talking into calls to the core, and hold no rule of their own.

- **Face 1, the standalone worker.** Pi Durable, the academy's default, until I choose my foundation after step 16's live run. One Durable Object per conversation, named from the company the caller proves, never from the request (step 18).
  - In the slice it has each paper read and starts the week's Workflow. The Workflow waits for the builder's answers and our reviewer, through signed links, with nothing running while it waits.
  - Step 18 builds the wait in the worker; step 19 moves the week's process into the Workflow.
  - *Decided by me on 22 December 2026* (decision log): one conversation is one checked week, named `company:<company>:conversation:<week>`.
- **Face 2, the MCP server at `/mcp`.** Stateless, made with `createMcpHandler`. It lists seven tools for people from the same shared layer as the worker's, `src/tools/`, shows the review screen as an MCP App, and follows long work with Tasks, Events and confirmations. Slice: steps 21 to 23.
  - *Decided by me on 29 December 2026* (decision log): builders use it first. The tools are in [mcp-tools.md](mcp-tools.md). Since step 22 the week's questions open as a screen there, described in [screens.md](screens.md).

## Layer 2: the core

| Part | What it does in the slice | Slice or later | Step |
| --- | --- | --- | --- |
| One tool layer, `src/tools/` | Each tool once: its name, description, Zod schema, the role it needs, and its code. The worker is offered its own, and the MCP server lists seven for people; `record_answer` is the same one the page's chat uses. Step 18's tools (spec.md, section 4, my co-founder's draft, mine to confirm): `import_week` and `add_paper`, the builder's uploads, which the model isn't offered; `show_week`, `read_papers`, `check_week`, `request_approval` and `send_back_week`, the worker's. Recording an answer and a review waits for step 19 | Slice | 18, 21 |
| The rule engine | Code, not a model. A field (What for, Site, Category) is filled only from evidence: an admitted rule that quotes its evidence (a paper, a tied message or the bank's own words), or the builder's answer or our reviewer's correction with its basis, applied as an admitted rule says. Otherwise it's a question. It keeps the review desk's 20 invariants ([SPEC.md](../../prototype/review-desk/SPEC.md), section 13), and applies answers and a reviewer's actions as its section 8.8 does | Slice | 18 |
| The model's part | Reading only: a receipt photo or a message becomes a reading, which also says what kind of paper or message it is. An unsure reading is never evidence, and no field's value comes from a model | Slice | 18 |
| KSoR, SSoR and DSoR | The three records, below | Slice | 17 to 20 |
| The role contract and approvals | Who may do what. The builder uploads, answers and downloads the checked week. Our reviewer accepts or corrects each field (mine to confirm) and approves every week before it goes back (my choice, 22 December 2026). I run the service. An approval comes only through a signed link or a signed-in screen, never a chat reply | Slice | 17, 20 |
| Memory | A conversation's own state. It points to where to look, and never decides: no learned hints, because a payee's name alone fills nothing (invariant 5) | Slice: a conversation's state. Later: learned hints | 18, 43 |
| Skills | My business-or-personal skill holds draft rules R1 to R7, so it can't reach the product before my accountant approves them in the KSoR | Later | 39, 45 |
| Search by meaning | Over admitted KSoR documents, with citations | Later | 32 |
| Screens | The review screen | Slice. Generative UI later | 22, 38 |
| The paid check | None in the product: how the pilot's fee is collected is mine to agree with the builder | Later | 37 |
| The model route | One route, AI Gateway with Unified Billing, as in step 16. Routes by activity and data class come later | Slice: one route. Later: the router | 16, 29 |

## The three records

### KSoR (knows): the rules the slice uses

- Only documents that `ksor build` admitted reach the product, and each answer cites the document and its version.
- **Today the slice can use none.** The KSoR holds one document, not admitted, and has no `knowledge/rules/` folder yet. My accountant has approved no rule.
  - So until rules are admitted, the rule engine fills no field: every field of every line becomes a question. A week can still go back, but with no line Checked: its first tab still lists every bank line, each Waiting with every field reading "Asked", and its second tab holds every question.
  - My accountant's approvals are on the slice's critical path.
- The slice needs answers to the 22 questions in [rule-list.md](../../docs/rule-list.md), groups A to F, because a week's bank lines can be any of those kinds. Which come first is for my accountant and me to choose.
- The drafts that exist today live outside the KSoR, and stay out of the product until they move into it and are admitted:
  - the review desk's rule book ([SPEC.md](../../prototype/review-desk/SPEC.md), sections 8.1 to 8.7), what each answer does included (section 8.7). Section 8.8, how answers and a reviewer's actions are applied, reads as product mechanics rather than a bookkeeping rule: my co-founder's reading, mine to confirm;
  - R1 to R7 in my business-or-personal skill;
  - rules 1 to 10 of the match-bank-line spec;
  - the practice chart of ten accounts from step 2 (`venture/toolkit/tiny-worker/golden/README.md`), which step 16's made-up `data/demo-builder.json` copies in part.

### SSoR (tracks): what one case file holds

One matter per checked week (step 19 builds `matters` and `case_records` in Neon). This is a draft, mine to confirm in step 19:

- **The matter:** the builder's company, the week, and which bank account, by an ID, never its number.
- **The entries, append-only:** the export received; each paper added; each reading made; each question asked; each answer received; each review; and the week sent back.
- **Decisions are entries too,** recorded before their action, with what was read and the KSoR documents and versions relied on. Each rule that fills a field is one.
- **An origin on every claim, assigned by the server, never by the writer** (step 19's four):
  - *observed*, from the system that is the authority: what the bank export says;
  - *inferred*, by a model: a reading;
  - *confirmed*, by a person with the authority: what our reviewer accepted;
  - a builder's answer is *reported* or *confirmed*, depending on whether the builder counts as an authority on their own payments: mine to settle in step 19.
- **Two times on every entry:** when it was true, and when we recorded it.
- **A correction is a new entry** that supersedes the old one, which stays.
- **Papers and the door's records are referenced by ID,** never copied in.
- **The case file authorizes nothing.** The door checks for itself.
- **It closes** when the door records that the checked week went back to the builder.

### DSoR (acts): the governed door

- **The port, `src/dsor/`:** one interface to the builder's own records of the week: its bank lines, its papers, and the fields filled for each line (later, anything posted to their books). No tool reads or writes them any other way.
- **Ledger Desk's own records** (readings, questions, answers and reviews) stay in my Neon whatever adapter a builder has: as case-file entries, and as the approvals the door checks. Tools reach them through the core's own modules, never by querying the database. *Decided by me on 22 December 2026* (decision log): they sit outside the door, and the door's decisions name the readings and answers they relied on.
- **The adapters:** `native-neon`, my own Neon store, serves the slice; `fake` serves the tests with made-up records. Both pass one contract test suite, and each company's settings choose its adapter.
- **The operations** (spec.md, sections 4 and 8.2, my co-founder's draft of 22 December 2026, mine to confirm):
  - read: `show_week`, the week's bank lines, papers and fields, for the worker; and `get_paper`, one paper's file, for the paper reader (my co-founder's addition in step 18, mine to confirm);
  - commands: `import_week` and `add_paper`, for the builder; `record_fields`, which `check_week` sends, and `send_back_week`, for the worker;
  - `reconcile`, for me only: it settles an unknown outcome by its key.
- **The checks every command passes, in order:** the pipeline of the DSoR specification v1.4.0, section 21, as the academy sums it up. The specification itself has more steps, such as the operational status check and input validation; step 18 reads it before building the door.
  1. identity: the signed link or the sign-in;
  2. tenant: the company comes from them, never from input;
  3. authority, checked again in the database;
  4. permission, denied by default;
  5. the idempotency claim;
  6. fresh state;
  7. controls, compiled from the admitted KSoR rules, each naming its document and version;
  8. the decision recorded before any answer, refusals included;
  9. an intent record before any side effect;
  10. the outcome: committed, failed, or `OUTCOME_UNKNOWN`. A reconciliation looks the action up by its key, and a person, never the agent, settles what's left.
- **As built in step 18** (`src/dsor/door.ts`, my co-founder's): the claim's lock is taken before authority is checked, so two calls with one key run once, and a new claim is recorded only with its decision, after the checks. A replay of a finished command answers what was recorded without checking authority again (an open choice of mine, step 18's NOTES). A read records each refusal before it answers, and records nothing when it is allowed.
- **Approval:** when a control demands one, the command waits as a proposal that neither the agent nor the person it acts for may approve. When the command runs, the door checks the approval again: it still stands, it came from our reviewer for this company, and the week hasn't changed since it was given.
  - Sending back a checked week always waits for our reviewer, through a signed link that works for 24 hours. That rule lives in the door's code, like the hard checks, not in the KSoR (my choice, 22 December 2026, decision log).
  - As built in step 18: the door refuses a week going back without an approval that counts (`PENDING_APPROVAL`) and keeps nothing waiting itself; `request_approval` keeps the approval in Ledger Desk's own records and waits for our reviewer's answer.
- **The week's hard checks,** K1 to K12 from the review desk (every bank line once, no bank fact changed, totals equal to the export, and the rest), run on the built week. While one fails, the week can't be sent back ([SPEC.md](../../prototype/review-desk/SPEC.md), section 9).
- **Money** is an exact decimal with its currency.
- **Door tests** are named after DSoR requirement IDs, such as DSOR-EXE-02 (a refusal is recorded before the answer). I claim the requirements I meet, never full conformance.
- **Customer systems, later:** none in the slice, because the builder sends an export and we post nothing.
  - An accounting product, such as QuickBooks Online or Xero, or whichever my paying builders use, could come behind a new adapter, only if several paying builders use the same one and typing the records in again costs them time ([plan.md](../../docs/plan.md), step 4).
  - Step 45 builds a first adapter in a vendor's sandbox, as the academy's practice. Using one with a builder still waits for that condition.
  - A bank feed in place of the export would be another adapter. Nobody has looked into one yet.

## Layer 3: trust, on every call

| Check | In the slice | Slice or later | Step |
| --- | --- | --- | --- |
| The signed link | My code signs each link with the company, the week, the person's role and what the link is for, and lets it expire. Each link is also stored, so the door checks it in the database on every call and I can cancel it. The company comes from it, never from what the page sends. As built in step 18, only our reviewer's approval link exists, and it isn't stored: it is signed again from the approval's row, names our reviewer, works once and for 24 hours, and the review page checks it against that row. The door checks the approval itself when the week goes back. Storing links, and cancelling one, aren't built yet | Slice | 18, 20 |
| Sign-in, companies and roles | Better Auth with the organization plugin: our reviewer, me and the builders, who all sign in (decided 26 December 2026). Step 20 makes approval links need the named reviewer signed in to the right company | Slice | 20 |
| The tenant module and forced row-level security | One function finds the user, the company and the role once per request and sets the company on the database transaction. Neon's row-level security is forced | Slice | 18, 20, 30 |
| The cross-tenant suite | One builder can never reach another's week, paper, reading or answer, in any store. It runs in CI | Slice: begun in step 18 against both adapters, proved in every store in step 30 | 18, 20, 30 |
| The record of what happened | The door's decision records. A full audit log later | Slice: decision records. Later: the audit log | 18, 33 |
| The security review | Before any real builder | Slice | 24 |
| Tests and evals | Tests in the Workers runtime with recorded model answers; Promptfoo for the model's readings, on golden weeks whose expected answers I write | Slice: the tests. Later: evals in CI for every client | 16, 25, 34 |

## Layer 4: data, and the accounts that hold it

| What | Where | Whose account | Slice or later | Step |
| --- | --- | --- | --- | --- |
| Companies, people, roles, sign-in | Neon, Better Auth's tables | Mine | Slice | 20 |
| The builder's records of the week: bank lines, papers' records, the fields filled for each line | Neon, through the `native-neon` adapter, under forced row-level security | Mine | Slice | 18, 20 |
| Ledger Desk's own records: readings, questions, answers, reviews | Neon, my own tables whatever the adapter, under forced row-level security | Mine | Slice | 18, 19 |
| Case files | Neon, `matters` and `case_records` | Mine | Slice | 19 |
| Papers: receipt photos and PDFs from step 18, under `org:<company>/papers/<sha256>`; the export file, chat exports and the checked week's file later | R2 | Mine (Cloudflare) | Slice | 18, 19 |
| Each conversation's state | Durable Objects | Mine (Cloudflare) | Slice | 18 |
| The week's process | Workflows and Queues | Mine (Cloudflare) | Slice | 19 |
| Model calls | AI Gateway with Unified Billing, Claude by default. The model provider's own terms also apply ([data-permission.md](../../docs/data-permission.md)) | Mine (Cloudflare) | Slice | 16 |
| Payments | Stripe | Mine | Later | 37 |
| The builder's own systems | None: they send an export, and we post nothing | Theirs | Later, through a DSoR adapter | 45 |

Neon has a `production` branch and a `dev` branch, and every test and short-lived branch uses made-up companies only.

## In the book's words: six layers

| Book layer | Its verb | In Ledger Desk's slice | Slice or later | Steps |
| --- | --- | --- | --- | --- |
| Channels | connect | The private page from a signed link, and the connector in Claude and ChatGPT. Later: WhatsApp, email and schedules | Slice: the page and the connector. Later: the rest | 18, 20, 21, 40 |
| Runtime | executes | The two faces, the Pi Durable worker (until my foundation choice) and the MCP server, calling models through AI Gateway | Slice | 18, 21, 29 |
| Memory | remembers | Each conversation's own state in its Durable Object. It points to where to look, and never decides | Slice. Learned hints later | 18, 43 |
| KSoR | knows | My accountant's approved rules in `venture/ksor/`, admitted by `ksor build`, cited by document and version. None yet | Slice, empty until rules are approved | 8, 18, 32, 43, 45 |
| SSoR | tracks | One append-only case file per checked week | Slice | 19, 33, 43 |
| DSoR | acts | The door, `src/dsor/`, with the `native-neon` adapter. An accounting product later | Slice. Outside systems later | 17, 18, 20, 33, 45 |

**Which record wins.** On rules, the KSoR beats memory. On what is true now, the door beats memory. The bank export is the authority on the bank's own facts, so a bank fact is never changed (the review desk's check K2).

## The role contract (draft)

- **Job:** one checked week for one small house builder, as above.
- **Knowledge:** admitted KSoR documents only.
- **Memory:** a conversation's own state, which points to where to look and never decides.
- **Operations:** the door's operations, above.
- **Runtime:** Pi Durable until my foundation choice, with models through AI Gateway.
- **Channels:** the private page from a signed link, and the connector from steps 21 to 23.
- **Evaluations:** the tests, the hard checks K1 to K12, and golden weeks whose expected answers I write.
- **Approvals:** our reviewer approves each week before it goes back (my choice, 22 December 2026). Who our reviewer is is open. What the review contract checks, and whether a week is signed, are my accountant's alone ([founders.md](../../docs/founders.md)), and the contract isn't written yet.

## What my co-founder flagged

The step asks for four checks. Four more things came up.

1. **A rule in one face only:** none in this design. The private page must hold no bookkeeping rule: it may check that a file is a bank export, never what a payment was.
2. **A rule anywhere but the KSoR:** the drafts listed under the KSoR above. Two more notes:
   - The review desk's hard checks K1 to K12 are product checks, not bookkeeping rules, so they live in code and tests. What else must be true before a week goes back is rule-list question 22, my accountant's.
   - Whether the categories are my accountant's rule (in the KSoR) or each builder's own setting (in Neon, under its company) is a question to add to rule-list question 1, which asks which accounts a small builder should use.
3. **Memory deciding anything:** none. The slice has no learned hints.
4. **A customer record only inside a chat:** none in the slice, because answers come through the page into Ledger Desk's records and the case file. Once the connector is used, an answer given inside Claude or ChatGPT must go through the same tools into the same records.
5. **A tool that reads records without the door:** step 16's `sum_payments` reads `data/demo-builder.json` directly. My co-founder's draft (23 December 2026) keeps step 16's spending desk as it is, a separate experiment with made-up records, until my live run decides the foundation; step 28, which pays down the debt, then retires it or puts it behind `src/dsor/`. The week's worker of step 18 never reads a record but through the door, and its tests check that. Mine to decide (`spec.md`, "Mine to decide").
6. **Missing files the step reads:** `venture/docs/review-contract.md` (instruction 2) and `venture/ksor/knowledge/rules/` (instructions 2 and 5). Until they exist, nothing says who our reviewer is or what they check, and no rule can be cited.
7. **The review desk lets a week download while some lines are unlooked** (a soft check, [SPEC.md](../../prototype/review-desk/SPEC.md), section 9). My offer says a reviewer checks the evidence, so this draft makes our reviewer's approval a must before a week goes back. I chose it on 22 December 2026 (decision log).
8. **A signed link alone is a key:** whoever holds a forwarded link could see the week and answer its questions. That's why each link is stored, expires and can be cancelled, and why whether builders also sign in is mine to decide. As built in step 18, our reviewer's approval link isn't stored and can't be cancelled yet: it works once, for 24 hours.

## Still mine to decide

| Question | By when |
| --- | --- |
| ~~What one conversation is~~ Decided 22 December 2026: one checked week | Step 18 |
| ~~Which side of the door readings, questions, answers and reviews sit on~~ Decided 22 December 2026: outside the door, in my Neon | Step 18 |
| ~~Whether every week needs our reviewer's approval, and where that rule lives~~ Decided 22 December 2026: every week, in the door's code, with a link that works for 24 hours | Step 18 |
| A builder's answer in the case file: *reported* or *confirmed* | Step 19 |
| ~~Whether builders sign in, and how our reviewer and I get one company per request~~ Decided 26 December 2026: builders sign in; our reviewer and I are members of every builder's company, and the one picked on the page is the session's | Step 20 |
| ~~Whether step 20 builds WhatsApp for my builders~~ Decided 26 December 2026: not in step 20; the channel is a chat on Ledger Desk's own page | Step 20 |
| ~~Who uses the connector first~~ Decided 29 December 2026: builders | Step 21 |
| Who our reviewer is | Before the first pilot week |
| My foundation: Pi Durable, the OpenAI Agents SDK or Claude Managed Agents | After step 16's live run |
| Where my Neon project and R2 papers are kept | Before the first real record |
