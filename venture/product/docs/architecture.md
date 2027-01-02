# Ledger Desk's architecture: one checked week (step 17)

> **Who drew what.** The step asks me to sketch this myself first, in boxes and arrows, and then have my co-founder complete it. I didn't draw it by hand. On 22 December 2026, in a question dialog, I chose the slice and the channels, and chose to keep my foundation choice open until step 16's live run. My co-founder (Claude Code) drew this from those answers, my own files and the academy's rails and defaults ([AGENTS.md](../../../AGENTS.md), [the guide](../../../docs/universal-ai-application.md)). It is mine to redraw. Where a choice is still mine, this file says so.

**The slice.** One checked week for one small house builder. The builder sends one bank account's export for one week, receipt photos and the messages that matter. They get back one spreadsheet with two tabs, checked payments and questions to answer. Every bank line is on it, and the totals equal the bank export. Ledger Desk posts nothing to any books, pays nobody, files no tax and signs off no accounts. What waits, and why: [scope.md](../../docs/scope.md).

**Two words used below.** *Slice* means built in the MVP, in steps 16 to 24, even when a later step extends it. *Later* means not in the MVP: the step named teaches or builds it, and for some parts I decide then.

**Since step 20 (my choice, 26 December 2026), builders sign in** with a 6-digit code, and answer in a chat on Ledger Desk's own page. Wherever this file says a builder uses a signed link, read "signed in". Our reviewer still approves through a signed link, and must be signed in too (`../spec.md`, section 13). One exception: since step 21 a builder can ask for a receipt link in Claude or ChatGPT, which works without a sign-in (the "signed link" row below).

**Corrected on 31 December 2026** by my co-founder, against the code as built in steps 18 to 22: what each face can do, what the model sees, what the case file holds, where files are kept, who sets the company on a transaction, and that no test runs in CI yet. Step 23's long work was added on 2 January 2027.

## The sketch

```text
CHANNELS   slice: a private page, opened from a signed link (upload, answer, download);
                  the connector in Claude and ChatGPT (steps 21 to 23)
           later: WhatsApp, email, schedules
═══════════════════ the ownership line: everything below it is mine ═══════════════════
LAYER 1    Face 1: the standalone worker        Face 2: the MCP server at /mcp
  faces    Pi Durable, one Durable Object       tools of its own, for people; the week's
           per conversation (steps 18, 19)      screen as an MCP App; long work (21 to 23)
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
| A private page, opened from a signed link | The builder uploads the week's bank export and receipt photos, types the messages that matter, answers the questions there, and downloads the spreadsheet. A whole chat's export can't be sent: whether it ever should is mine to decide before interview 1 ([problem.md](../../docs/problem.md)) | Slice: my choice, 22 December 2026 | 18 (signed links), 20 (the customer door) |
| The review page | Our reviewer sees every bank line, what fills each field and why, the builder's answers and messages, and each paper as the model read it, then approves or rejects the week. The paper's photo can't be opened there yet, so a misread paper wouldn't show: mine to settle before the first real week (`../spec.md`, section 15). Accepting or correcting one field has an address in the API, but no screen yet | Slice | 20 (sign-in and roles), 22 (the screen as an MCP App) |
| Claude and ChatGPT, through the connector | Inside someone's own AI app: where a week stands, its questions and answers, a link to send a receipt, totals, and our reviewer's link. Since step 23, also "I've sent everything", after a yes, and being told when a week needs someone. The bank export, the spreadsheet and our reviewer's approval stay on Ledger Desk's page | Slice: steps 21 to 23 build it, because the academy builds both faces. It is made for builders first, before our reviewer (my choice, 29 December 2026); builders in my pilot will use the page | 21, 22, 23, 34, 40 |
| WhatsApp | Receipts and answers by message | Later: my builders don't use it in the slice. Not in step 20 (decided 26 December 2026): the channel is a chat on Ledger Desk's own page | 20 |
| Email | Files in, the spreadsheet out | Later | Not yet planned |
| Schedules | A reminder when a builder hasn't answered | Later | 19, 29 |

## Layer 1: the two faces

Both faces are thin. They turn a channel's way of talking into calls to the core, and hold no rule of their own.

- **Face 1, the standalone worker.** Pi Durable, the academy's default, until I choose my foundation after step 16's live run. One Durable Object per conversation, named from the company the caller proves, never from the request (step 18).
  - In the slice it has each paper read and starts the week's Workflow. The Workflow waits for the builder's answers and our reviewer, through signed links, with nothing running while it waits.
  - Step 18 builds the wait in the worker; step 19 moves the week's process into the Workflow.
  - *Decided by me on 22 December 2026* (decision log): one conversation is one checked week, named `company:<company>:conversation:<week>`.
- **Face 2, the MCP server at `/mcp`.** Stateless, made with `createMcpHandler`. It lists nine tools for people from the same shared layer as the worker's, `src/tools/`, and two more that only its screen uses. It shows the week's questions as an MCP App. Since step 23 a builder can start a week's check there, after a yes, and follow it as a job, and an app can ask to be told when a week needs its person ([long-work.md](long-work.md)). Slice: steps 21 to 23.
  - *Decided by me on 29 December 2026* (decision log): builders use it first. The tools are in [mcp-tools.md](mcp-tools.md). Since step 22 the week's questions open as a screen there, described in [screens.md](screens.md).

## Layer 2: the core

| Part | What it does in the slice | Slice or later | Step |
| --- | --- | --- | --- |
| One tool layer, `src/tools/` | Each tool once: its name, description, Zod schema, the role it needs, and its code. The worker is offered its own, and the MCP server lists nine for people; `record_answer` is the same one the page's chat uses. Step 18's tools (spec.md, section 4, my co-founder's draft, mine to confirm): `import_week` and `add_paper`, the builder's uploads, which the model isn't offered; `show_week`, `read_papers`, `check_week`, `request_approval` and `send_back_week`, the worker's. Step 19 added `show_case_file` for the worker, `record_answer` for the builder and `record_review` for our reviewer | Slice | 18, 21 |
| The rule engine | Code, not a model. A field (What for, Site, Category) is filled only from evidence: an admitted rule that quotes its evidence (a paper, a tied message or the bank's own words), or the builder's answer or our reviewer's correction with its basis, applied as an admitted rule says. Otherwise it's a question. It keeps the review desk's 20 invariants ([SPEC.md](../../prototype/review-desk/SPEC.md), section 13), and applies answers and a reviewer's actions as its section 8.8 does. *(As built by 31 December 2026: only rules on the bank's own words can fill a field. Linking a receipt or a message to a payment isn't built, and an answer or our reviewer's correction fills nothing yet, so even with approved rules most lines would come back as questions (`../spec.md`, sections 4, 12.1, 12.2 and 12.4). Which step builds the matching is mine to decide.)* | Slice | 18 |
| The model's part | Reading only: a receipt photo becomes a reading, which also says what kind of paper it is. A typed message isn't read that way: it stays in the case file in the person's own words, and the model may read it there, as data. To check a week, the model also sees its bank lines, totals, fields and questions ([data-permission.md](../../docs/data-permission.md)). An unsure reading is never evidence, and no field's value comes from a model | Slice | 18 |
| KSoR, SSoR and DSoR | The three records, below | Slice | 17 to 20 |
| The role contract and approvals | Who may do what. The builder uploads, answers and downloads the checked week. Our reviewer accepts or corrects each field (mine to confirm) and approves every week before it goes back (my choice, 22 December 2026). I run the service. An approval comes only through our reviewer's signed link, opened on Ledger Desk's review page by that reviewer, signed in: never by the link alone, on a screen in an AI app, or in a chat reply | Slice | 17, 20 |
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

One matter per checked week, in Neon's `matters` and `case_records`. This is what step 19 built (`../spec.md`, section 11.9): my co-founder's draft, mine to confirm.

- **The matter:** the builder's company, the week, and when it opened. It doesn't say which bank account: the slice has one.
- **The entries, append-only:** the export received; each paper added; each reading made; each check run; each message and each answer; "I've sent everything"; the approval asked for, and what was decided; each field our reviewer accepts or corrects; the spreadsheet written; the week sent back; and how its process began and ended. A question asked isn't an entry: questions have a table of their own.
- **Decisions are entries too,** recorded before their action, with what was read and the KSoR documents and versions relied on: one before each check's fields are filled, one before the week goes back, and our reviewer's own.
- **An origin on every claim, assigned by the server, never by the writer** (step 19's four):
  - *observed*: Ledger Desk saw it happen itself, such as an export coming in or a spreadsheet being written;
  - *inferred*, by a model: a reading;
  - *confirmed*, by a person with the authority: what our reviewer accepted;
  - a builder's answer is *reported*, as my co-founder built it in step 19: mine to confirm.
- **Two times on every entry:** when it was true, and when we recorded it.
- **A correction is a new entry** that supersedes the old one, which stays.
- **Papers and the door's records are referenced by ID,** never copied in.
- **The case file authorizes nothing.** The door checks for itself.
- **It has no closed state yet.** The plan was to close it when the door records that the checked week went back to the builder. As built, nothing refuses a later entry.

### DSoR (acts): the governed door

- **The port, `src/dsor/`:** one interface to the builder's own records of the week: its bank lines, its papers, and the fields filled for each line (later, anything posted to their books). No tool reads or writes them any other way.
- **Ledger Desk's own records** (readings, questions, answers and reviews) stay in my Neon whatever adapter a builder has: as case-file entries, and as the approvals the door checks. Tools reach them through the core's own modules, never by querying the database. *Decided by me on 22 December 2026* (decision log): they sit outside the door. As built, the door's decisions name the release, the approval, the papers read and the open questions they relied on, never an answer: no answer fills a field yet.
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
  - A bank feed in place of the export: step 19 built an address for one, and only a made-up bank uses it. It needs no adapter, because it sends the week's export in through the door. Nobody has looked into a real bank's feed yet.

## Layer 3: trust, on every call

| Check | In the slice | Slice or later | Step |
| --- | --- | --- | --- |
| The signed link | My code signs each link with the company, the week, the person it was made for and what it is for, and lets it expire. It holds no role: that person's role is read from `members` each time the link is used. The plan was to store each link too, so that the door checks it in the database on every call and I can cancel it: that isn't built yet. The company comes from the link, never from what the page sends. As built in step 18, our reviewer's approval link isn't stored: it is signed again from the approval's row, names our reviewer, works once and for 24 hours, and the review page checks it against that row. The door checks the approval itself when the week goes back. Since step 21 there is a second link: a builder asks for it in Claude or ChatGPT, it works for 15 minutes, and whoever holds it can add a receipt to that one week without signing in, and nothing else (`../spec.md`, section 14) | Slice | 18, 20, 21 |
| Sign-in, companies and roles | Better Auth with the organization plugin: our reviewer, me and the builders, who all sign in (decided 26 December 2026). Since step 20, an approval link works only for the reviewer it names, signed in, while they are an active reviewer of the link's company | Slice | 20 |
| The tenant module and forced row-level security | One function finds the user, the company and the role once per request. The records and the door then set that company on every transaction of theirs. Neon's row-level security is forced | Slice | 18, 20, 30 |
| The cross-tenant suite | One builder can never reach another's week, paper, reading or answer, in any store. It runs with `npm test` on my Mac; no CI yet, step 30 adds it | Slice: begun in step 18 against both adapters, proved in every store in step 30 | 18, 20, 30 |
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
| Papers: receipt photos and PDFs from step 18, under `org:<company>/papers/<sha256>`. Since step 19 the checked week's spreadsheet too, one file for each run, under `org:<company>/sheets/`. The bank export's file isn't kept, only its lines, with the builder's records above | R2 | Mine (Cloudflare) | Slice | 18, 19 |
| Each conversation's state | Durable Objects | Mine (Cloudflare) | Slice | 18 |
| Half-finished answers from the week's screen | A Durable Object for each person in each company, for at most 30 days | Mine (Cloudflare) | Slice | 22 |
| The week's process | Workflows and Queues | Mine (Cloudflare) | Slice | 19 |
| Who asked to be told of a week, and the address and secret their AI app gave for it *(added 2 January 2027)* | A Durable Object for each company, for a day at most | Mine (Cloudflare) | Slice | 23 |
| Each notice that goes out: which week, what happened in one line, how many questions and until when *(added 2 January 2027)* | The address the person's AI app gave, under that app's terms. For real builders it waits for [data-permission.md](../../docs/data-permission.md) | Theirs | Slice | 23 |
| Model calls | AI Gateway with Unified Billing, Claude by default. The model provider's own terms also apply ([data-permission.md](../../docs/data-permission.md)) | Mine (Cloudflare) | Slice | 16 |
| Sign-in codes and invitations: the person's email address, and the code or the link *(added 31 December 2026)* | Resend, for 30 days by its documentation ([data-permission.md](../../docs/data-permission.md)) | Mine (Resend) | Slice | 20 |
| What the connector's tools and its screen show *(added 31 December 2026)* | The person's own Claude or ChatGPT account, under its terms ([data-permission.md](../../docs/data-permission.md)) | Theirs | Slice | 21, 22 |
| Payments | Stripe | Mine | Later | 37 |
| The builder's own systems | None: they send an export, and we post nothing | Theirs | Later, through a DSoR adapter | 45 |

Neon has a `production` branch and a `dev` branch, and every test and short-lived branch uses made-up companies only.

## Where each job runs (decided 24 December 2026)

My choices of 24 December 2026 for step 19, drafted by my co-founder; their rows are in `../../docs/decision-log.md`. `CLAUDE.md` holds them in short. This longer text stood there until 31 December 2026, when my co-founder moved it here to keep that file under step 17's 120 lines. Lines marked *(mine to confirm)* are my co-founder's defaults.

- **The week's Durable Object runs only the model's work:** reading the papers and checking the week, one run at a time, each run one step of the week's Workflow. Why: a run is short once nothing in it waits for a person.
- **Checking one week is one Workflow** (`WeekCheck`). The week's worker starts it with a stable ID built from the company and the week, written only with the letters, digits, `-` and `_` that a Workflow ID allows, since it refuses colons *(the exact form: mine to confirm)*. Its steps, in order:
  1. read and check;
  2. wait for the builder's answers;
  3. read and check again;
  4. wait for our reviewer;
  5. send the week back with its spreadsheet;
  6. tell the conversation.

  Each step's result is saved, and small: IDs and counts. A step that ends the process also saves the words told to the conversation, which can hold the week's totals or our reviewer's reason (`../spec.md`, section 11.1). Why: the week's steps must run in order, survive a restart and happen once. *(As built, these six are 15 named steps, listed in `../spec.md`, section 11.1, plus the waits for the next day's budget; a week that goes back runs 14 of them, since that ending leaves no question.)*
- **A week starts when it's ready:** its export is in, and the builder has pressed "I've sent everything" on their signed link (since step 23 also said in Claude or ChatGPT, after a yes), or the fallback time has passed *(the day after the week ends, at 06:00 in the builder's own time, kept as an offset from UTC: mine to confirm)*. Why: the first check sees everything the builder sent, and nothing waits for an export.
- **Every hour, a Cron Trigger** starts any week that is ready and hasn't started. It also compares the process records in Neon with the Workflows, reporting what doesn't match and fixing nothing. It never starts a week that has already run: a second run is a person's choice. Why: a start that failed is caught within the hour, and nothing restarts on its own.
- **The builder's answers:** the Workflow waits up to 2 days, with nothing running, until every question is answered, then goes on to our reviewer with any still open. The answers come through the builder's signed link. Why: slower weeks for no guesses, within one week's rhythm.
- **Our reviewer's approval waits inside the Workflow,** with `waitForEvent`, for the link's 24 hours.
  - In a week's process, only the Workflow sends the week back, through the door. Before it does, trusted code checks five things: who approved, that they may, that the approval names this very week, that it is still valid, and that the worker hasn't been stopped.
  - On the process's release, `week-worker.v2`, the model is no longer offered `request_approval` or `send_back_week`. Step 18's release, `week-worker.v1`, still offers them, and every company starts on it until I decide (`../spec.md`, section 11.4).
  - A rejection is recorded and the conversation told. Nothing goes back, and the week ends in a clear state, as it does when no review comes.

  Why: a checked week is what the week's process produces, so approving it belongs to the process (the book's lesson 34.6), and sending it back is out of the model's reach.
- **Web events: a made-up bank's signed feed delivers a week's export.**
  - The endpoint checks the signature in constant time, puts the event on a Cloudflare Queue with its event ID, and answers at once.
  - The consumer drops an event ID it has already seen, imports the export through the door, and has the week's worker start the week if it's ready.
  - The feed is its own member of the company, allowed only to import, with its own key. The company comes from the key that verified the signature, never from the event.

  Why: the endpoint does no slow work, and a Queue delivers each event at least once.
- **An outbox in Neon,** written in the same transaction as each change that starts or wakes a week: an export imported, "I've sent everything", the last open question answered, a process recorded, and our reviewer's click. Since step 23 it also holds each notice for the people who asked to be told. The consumer accepts each event once. Why: neither the change nor its event can happen without the other.
- **One coordinator Durable Object per worker** holds four things:
  - a budget, reserved before each model run and settled after it;
  - a lock per company and week;
  - a stop switch that halts new work while a running step finishes, checked before every step with consequences;
  - the weeks it tracks, so the hourly check can visit every week.

  *(Built with my co-founder's defaults, mine to confirm: US$1.00 of model use a day, US$0.15 reserved for each model step, at most three waits for the next day, and only a `founder:` principal flips the switch: `../spec.md`, section 11.8.)* *(Nobody can press the switch yet, only the tests: how I press it is mine to decide before the first real week, 31 December 2026.)* Why: many weeks share one worker's money and one off switch.
- **The process ID, each lock and every event carry the company,** and nothing acts on an event for another company's week. Why: one builder's event must never start or change another's week.
- **Step 19 also builds the rest my spec gives it:** the builder's answers (`record_answer`), our reviewer's corrections (`record_review`), the two-tab spreadsheet file, and the hard checks K4, K7 and K9 to K12. Why: my spec's section 9 puts them here.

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
8. **A signed link alone is a key:** whoever holds a forwarded link could see the week and answer its questions. That's why builders now sign in (decided 26 December 2026), and why every link expires. No link is stored or can be cancelled yet. Our reviewer's works once, for 24 hours, and only for that reviewer, signed in. A receipt link lets whoever holds it add receipts to one week, for 15 minutes, without signing in *(corrected 31 December 2026)*.

## Still mine to decide

| Question | By when |
| --- | --- |
| ~~What one conversation is~~ Decided 22 December 2026: one checked week | Step 18 |
| ~~Which side of the door readings, questions, answers and reviews sit on~~ Decided 22 December 2026: outside the door, in my Neon | Step 18 |
| ~~Whether every week needs our reviewer's approval, and where that rule lives~~ Decided 22 December 2026: every week, in the door's code, with a link that works for 24 hours | Step 18 |
| A builder's answer in the case file: *reported*, as my co-founder built it in step 19, or *confirmed* | Mine to confirm |
| ~~Whether builders sign in, and how our reviewer and I get one company per request~~ Decided 26 December 2026: builders sign in; our reviewer and I are members of every builder's company, and the one picked on the page is the session's | Step 20 |
| ~~Whether step 20 builds WhatsApp for my builders~~ Decided 26 December 2026: not in step 20; the channel is a chat on Ledger Desk's own page | Step 20 |
| ~~Who uses the connector first~~ Decided 29 December 2026: builders | Step 21 |
| Who our reviewer is | Before the first pilot week |
| When a company moves to release `week-worker.v2`, whose weeks go back with the spreadsheet. Every company starts on `week-worker.v1`, whose weeks go back without one (`../spec.md`, sections 11.4 and 14) *(added 31 December 2026)* | Before the first pilot week |
| How I press the stop switch, which only the tests reach today (`../spec.md`, section 11.8) *(added 31 December 2026)* | Before the first real week |
| My foundation: Pi Durable, the OpenAI Agents SDK or Claude Managed Agents | After step 16's live run |
| Where my Neon project and R2 papers are kept. If I choose another region for Neon, `src/where.ts` changes before the first week is made there (`../spec.md`, section 6) *(added 1 January 2027)* | Before the first real record |
