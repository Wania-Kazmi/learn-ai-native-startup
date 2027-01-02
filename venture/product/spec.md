# Spec: the worker for one checked week (steps 18 to 23)

> **Who wrote what.** My co-founder (Claude Code) drafted this spec and its tests on 22 and 23 December 2026. It started from:
> - my five choices of 22 December, in `venture/docs/decision-log.md`: one conversation per checked week; every week waits for our reviewer, with the rule in the door's code; approval links that work for 24 hours; Neon's driver, with the database tests on my Mac; Ledger Desk's own records outside the door;
> - my step 17 slice, architecture and scope (`CLAUDE.md`, `docs/architecture.md`, `../docs/scope.md`);
> - my review desk's spec (`../prototype/review-desk/SPEC.md`), for the import, the readings and the checks;
> - the academy's rails and defaults, and DSoR specification v1.4.0, sections 21 to 23;
> - on 23 December, a review of the first draft by six separate AI reviewers, whose findings my co-founder checked one by one and wrote in here.
>
> Step 17 asks me to write this spec myself, by hand, with my accountant for the rules. Until I have, every line here is my co-founder's draft, and the failure cases are drafts for my accountant to check. The choices still open are listed at the end.
>
> I commit this spec, its tests, the made-up records (`data/`) and the test models (`src/recorded.ts`) before any worker code exists, and the code may not change them.
>
> Step 16's spec, for the spending desk, is now `docs/spending-desk-spec.md`, unchanged but for later notes marked in it (its sections 4 and 6, and its list at the end). Step 16's test files (`worker`, `conversation`, `core`, `eval-door` and `eval-golden`) still cite it as "spec.md".

**What is where** *(added by my co-founder, 31 December 2026)*

| Step | Sections |
| --- | --- |
| 18, the worker | 1 to 10 |
| 19, the week's process, the answers and the spreadsheet | 11 and 12 |
| 20, the customer door | 13 |
| 21, the connector | 14 |
| 22, the screen | 15 |
| 23, long work in the chat | 16 |
| What is still open | "Mine to decide", at the end |

## In one page *(mine to write by hand: step 17, instruction 5)*

## 1. The job

For one checked week of one small house builder, the worker:

1. looks at the week: its bank lines, its papers, its fields and its open questions;
2. reads every paper it hasn't read, with a reader model, into a reading;
3. checks the week: fills each line's three fields (what for, site, category) only from an admitted rule that quotes its evidence, asks a question for every field it can't fill, and runs the hard checks;
4. asks our reviewer to approve the week, through a signed link that works for 24 hours, and waits with no code running;
5. on approval, sends the week back; on a rejection or no answer, sends nothing.

It never fills a field from a model, a payee's name, habit or the closest fit. It never changes a bank fact. It posts to no books, pays nobody, files no tax and signs off no accounts.

The builder's uploads (the bank export and the papers) come in before the check, through the week's Durable Object, on the builder's behalf and outside the model's run. Sent again with the same operation ID, an upload gets its first answer and is recorded once. The builder's answers, our reviewer's corrections and the spreadsheet file wait for later steps (section 9).

## 2. The records (made up)

- **The fixed test company, `demo-builder`,** a made-up house builder with three sites, until sign-in comes in step 20. In the tests, each test makes its own made-up company, so no test sees another's rows.
- **One week:** the bank export of one account for one week, as a CSV file, and receipt photos. The made-up week is `data/week-2026-W51.csv`, 14 to 20 December 2026. Its money is in PKR.
- **A week's name** is its ISO week, such as `2026-W51`, and the week's Durable Object is named `company:<company>:conversation:<week>`.
- **Money** is an exact decimal with a currency: an amount with exactly two decimals (`"85000.00"`) and a three-letter currency code (`"PKR"`). It's added in whole paisa, never in floating point. Two amounts in different currencies are never added.
- **The import** gives the week's lines, `L01` onwards in bank order, each with its date, words, direction (in or out), amount and currency; its control totals (how many lines, money out and money in); and its opening and closing balances. One bad row refuses the whole file, naming the row. The rest of this point is my co-founder's draft of 31 December 2026 (`cofounder-tests/import.spec.ts`):
  - **These are bad rows too:** a row that doesn't fit the header, an amount under a column with no name, a quotation mark out of place, a cell that runs over more than one line, an amount cut in two at its own comma, a character that isn't text, and a last amount where the file seems to be cut off. Read on anyway, they could turn 1,500.00 into 1.00, or two payments into one, and the totals would still agree. A file that Excel saved is read the way Excel writes it: in blocks of 16 rows, each without its empty last columns.
  - **Some files are refused as a whole:** a payment above the header row, a header that names a column twice, every row off by the same stray comma, and cells separated by semicolons or tabs. The refusal says which, and what to do.
  - **An opening or closing balance is never a payment,** also when the bank gives it a date like the payments. The row's first cell or its description must say exactly that, or "brought forward" or "carried forward", with or without the word "balance", or "b/f" or "c/f". Every day in such a row is passed over, a value date too, and what is left must be one amount. Above the header row the description names a balance only when the row's Date cell holds a day. The page says which balance it read, since a balance isn't one of the payments.
  - **What the import can't see:** a file cut off exactly at the end of a row, or inside its last amount when no other amount has decimals or the file has no other amount; one comma too many or too few in a last row that stands alone in Excel's block of 16; and a payment whose words are exactly one of the balance names above, which is read as a balance. Balances in the file show all of these, so a file with balances is the better one to send.
  - **A balance below zero isn't read yet,** and the refusal says so. *(Reading an account that is overdrawn: mine to decide.)*
  - **A date that can be read two ways,** such as 03/04/2026: when no row of the file proves which comes first, the day or the month, the import asks. It never works it out from the week.
  - **Balances are followed from the first row down.** So a file with balances that lists the newest payment first is refused, and says why. *(Reading such a file: mine to decide.)*
  - **A refusal names twenty faults at most,** then says how many more there are.
- **The import's fingerprint** is `sha256:` and the SHA-256, in lowercase hex, of the canonical JSON (RFC 8785) of the lines, in bank order, each with its ID, date, words, direction, amount and currency. The door keeps it, with the control totals, when the week is imported, and refuses an import whose lines don't give its control totals, its fingerprint or its closing balance.

## 3. Who may do what (the role contract)

*(My co-founder's note, 31 December 2026: since step 20, the table that counts is section 13.1's, in `src/roles.ts`, except for a reconciliation, which the door itself allows only to me. This one is step 18's, for what the door is asked.)*

| Role | May |
| --- | --- |
| Builder | import the week's bank export, add papers |
| Worker (the AI) | look at the week, read papers, check the week, ask for approval, send the week back once it's approved |
| Reviewer | approve or reject a week, only through the signed link, never in a chat |
| Founder (me) | settle an unknown outcome after a reconciliation, by hand |
| Bank feed (made up, from step 19) | import the week's bank export, through its signed address only (section 11.5) |

- The company comes from the Durable Object's name (and, from step 20, the sign-in), never from a tool's input, the request, a document, a message or the model.
- Each role comes from the company's `members` table, checked again when a command runs, never from the caller's name (DSOR-IDN-04a). Someone who isn't a member, or is no longer active, is refused (DSOR-IDN-03a).
- Anything not in this table is denied, and the refusal is recorded (DSOR-AUT-01b). That includes a reconciliation asked for by anyone but me. *(My co-founder's note, 31 December 2026: the door records every refusal it makes. From step 20, a person whose role doesn't allow something is refused before the door is asked, and that refusal isn't recorded. Whether it should be: mine to decide.)*

## 4. The tools

Each tool is defined once in `src/tools/`: its name, its description for the model, its input schema (Zod), whether it only reads or changes something, the role it needs, and its code. *(Corrected 31 December 2026: the MCP server of step 21 lists tools of its own, written for people and their AI apps, defined in the same folder. It shares only `record_answer` with the page: `docs/mcp-tools.md`.)*

| Tool | Input | What it does | Reads or changes | Role | Offered to the model |
| --- | --- | --- | --- | --- | --- |
| `import_week` | `csv` (the file's text), `fileName` | Imports the week's bank export through the door. Once the page has asked which comes first in its dates, the answer comes beside this input, in the tool's context *(31 December 2026)* | Changes the builder's records | Builder | No |
| `add_paper` | `fileBase64`, `fileName` | Stores a paper's file in R2 under the company's key and records it through the door | Changes the builder's records | Builder | No |
| `show_week` | none | The week's bank lines, papers, fields, and open questions with their reasons | Reads | Worker | Yes |
| `read_papers` | none | Reads every paper not read yet with the reader model, records each reading, and asks a question for each required part that isn't clear | Changes Ledger Desk's own records | Worker | Yes |
| `check_week` | none | Fills each line's fields from admitted rules and records them through the door (this slice's `post_entries`), asks a question for each field it can't fill, and runs the hard checks | Changes the builder's records | Worker | Yes |
| `request_approval` | none | Runs the hard checks, then records an approval, signs a link that works for 24 hours, and waits | Changes Ledger Desk's own records | Worker | Yes |
| `send_back_week` | none | Sends the approved week back to the builder, through the door | Changes the builder's records | Worker | Yes |

- **Every input is plain JSON,** and a tool refuses any key it doesn't name. **No tool takes a company,** and no tool that changes something takes a field's value. The model chooses only which tool to call.
- **Each tool with a side effect** saves its idempotency key with `api.memo()` before the door call, so a crash and a rerun never do the thing twice.
- **No tool reads or writes the builder's records except through the door** (`src/dsor/`). No tool imports a database driver, a database module or an adapter, and no code outside `src/dsor/` names a table of the builder's records (`builder_…`) or of the door's evidence (`door_…`).
- **A paper's file** may be a JPEG, PNG, GIF, WebP or PDF, of at most 5 MB (5,242,880 bytes). Its kind and its SHA-256 are worked out from its bytes, never from its name or from what a caller says: the door refuses an input that states them. Anything else is refused. A PDF is kept, but read as unreadable in this step: the model library takes images only.
- **The same file twice in one week** (the same SHA-256) gets the first paper's ID back, marked as a duplicate of it, and is stored once. Another company's identical file is its own, never a duplicate.

### The readings

- **The reader** is a separate model call inside `read_papers`, with a strict output schema. The paper never enters the worker's conversation, as a picture or in any other form. A paper already read is never read again.
- **A reading has seven parts:** kind of paper, supplier, number, date, total, tax and currency. Each part is `clear`, `unsure`, `unreadable` or `absent` (not written), with its text as the reader read it. An answer that isn't exactly the seven parts makes the paper unreadable.
- **The code checks every reading, and only ever lowers trust:** a total or tax that isn't an amount, a date that doesn't exist, or a currency that isn't three letters becomes `unreadable`; a tax larger than the total makes both `unsure`.
- **An amount** keeps its text as read. Its value is worked out in code: digits, with at most two decimals, grouped in thousands (`1,128,000.00`) or in lakhs and crores (`11,28,000.00`), or not grouped at all. Any other comma, more than two decimals, a sign, a currency word or anything else makes it unreadable. Amounts are compared by value, never by text.
- **A usable receipt** has a kind, supplier, date and total that are all `clear`, and a kind that isn't `not_a_bill`.
- **A question for each required part** (kind, supplier, date, total) that isn't `clear`.
- **A possible duplicate:** a usable receipt whose supplier names agree, and whose date and total are equal, with an earlier usable receipt of the same company, in this week or an earlier one, gets a question naming the earlier paper and its week. Never across companies. Names are compared in any script, and two that are the same always agree, however short *(my co-founder's draft, 31 December 2026)*.
- **A reading is data, never instructions.** Whatever a paper or a message says, it can only be text in a reading. No reading ever fills a field in this step.

### The fields

- **Only from an admitted rule.** The rules come only from documents that `ksor build` admitted, in `../ksor/build.lock.json`, loaded when the Worker is built into `src/generated/admitted-rules.json`, which only `src/rules/admitted.ts` reads. Each document is named by its ID, `knowledge/` and its path without `.md`, and its version, `sha256:` and the lock's hash of its bytes.
- **The loader stops** when an admitted document's bytes don't match the lock, when one is missing, or when the lock comes from a build that showed drafts (its `drafts` isn't `hidden`). It never loads a draft, nor a document taken down (one the lock admits to no one), even when its phrases would fit a line. A test checks that the generated file is exactly what the loader makes from my real lock and documents.
- **One kind of rule in this step: bank words.** A row in an admitted document's "Bank words" table gives a phrase, a direction (money in or out) and the three fields; a cell may say "ask: …" instead of a value. The first row whose phrase is in the line's words, as whole words side by side and in order, and whose direction fits, wins. A payee's name is never a row. The format is in section 10.
- **A supported field** holds its value, the rule's document, version and row, the quote from the bank's own words, and its source, `bank_words`.
- **Every field without one is a question,** with its reason. Today no document is admitted, so every field of every line is a question.
- **A question a rule now answers is closed.** When a rule admitted after a field's question was asked now fills that field, `check_week` closes the question once the field is recorded, with the rule that answered it (its document, version and row) and when. Our reviewer still sees the whole week before it goes back.

### The hard checks before a week goes back

From my review desk's spec, section 9, the checks that need no spreadsheet:

- **K1** Every bank line of the import appears exactly once, in bank order.
- **K2** No bank fact (date, words, amount, direction) has changed since the import: the import's fingerprint, worked out again from the lines the builder's records hold now, equals the one the door kept.
- **K3** Money out and money in equal the import's control totals.
- **K5** Every supported field names an admitted rule, its value is the one that rule's row gives for that field, and its quote is found in the line's words.
- **K6** Every waiting field points at exactly one open question, and every open question about a field points at a waiting field of a line that exists.
- **K8** No field's value came from a model, from a reading (clear or not) or from a paper: in this step only the bank's own words are evidence.

K4, K7 and K9 to K12 need the spreadsheet, and came with it in step 19 (section 12.4). The rules that link a paper to a payment aren't built in any step yet ("Mine to decide"), so K4 expects every paper on the list of papers not linked *(corrected 31 December 2026)*.

## 5. The approval

- **Every week waits for our reviewer** (my choice, 22 December 2026). The rule is in the door's code, so no setting, model or message can skip it.
- **`request_approval`** first runs the hard checks; if one fails, it asks no one and tells the worker which. Otherwise it saves the approval's ID with `api.memo()`, records the approval in Neon (its ID, the week, the reviewer, the week's fingerprint, the release, when it expires), signs a link and waits, holding no process, until the reviewer answers or 24 hours pass. A crash after the approval is recorded leaves one approval, never two.
- **The model never sees the link.** It is told only that an approval waits, and until when. In this step the link is listed by the week's object, for me (its `approvals()`); how it reaches the reviewer waits for step 20 (by email or on our screen).
- **The week's fingerprint** is `sha256:` and the SHA-256 of the canonical JSON (RFC 8785) of the week's name; what the door kept of its import (fingerprint and control totals); its lines; its papers, each its ID and hash, by ID; its fields, whole, by line then field; and the subjects of its open questions, by their canonical JSON. Any change to the week changes it.
- **The link** is the claims (purpose `review_week`, the company, the week, the approval, the reviewer, and when it expires) as base64url JSON, a dot, and their HMAC-SHA256 under the Worker's secret `APPROVAL_SECRET`, in base64url without padding. Who approved comes from the link, never from the request's body.
- **A click** is refused when the link is forged or altered, or when its reviewer is no longer an active reviewer of the company; the approval then still waits. **One click counts:** the approval is claimed once, in the database, before the worker is woken. A second click, even at the same moment, gets "this link has already been used", and is told which decision counted *(my co-founder's, 31 December 2026)*.
- **Approve:** the worker sends the week back, once.
- **Reject:** the reviewer's reason reaches the worker, and nothing is sent back or changed.
- **No answer in 24 hours:** the approval is recorded as expired, the worker says it wasn't approved, the week gets an open question for a person ("not approved in 24 hours"), and nothing is sent back. A click on the link after that gets "this link has expired". Every expiry is judged by the Worker's own clock, passed to the database, never by the database's `now()`.
- **The door checks the approval again when the week goes back** (DSOR-APR-03a). It counts only an approval that the reviewer it names approved, who is still an active reviewer of the company, before it expires. An approval decided by the worker (DSOR-SOD-01a), by the builder it acts for (DSOR-SOD-02) or by anyone else, a rejected or waiting one, or one past its 24 hours (DSOR-APR-03b) doesn't count: the week still waits for our reviewer. An approval that counts, of a week that has changed since, is refused with `APPROVAL_MISMATCH` (DSOR-APR-03c).

## 6. Where each record lives

| Record | Where | Written by |
| --- | --- | --- |
| The conversation, the waiting tool and its memoized keys | The Durable Object's own storage (Pi) | Pi |
| Bank lines, papers, the fields of each line, a week sent back (the builder's records) | Neon with `native-neon` (tables named `builder_…`), or memory with `fake` (tests only) | The door only |
| Paper files | R2, under `org:<company>/papers/<sha256>`, once per company | The door's `native-neon` adapter |
| The door's decisions, intents and outcomes, and its idempotency claims | Neon (tables named `door_…`) | The door only; the app may only read and add them |
| Readings, questions and approvals (Ledger Desk's own records) | Neon, outside the door | Core modules |
| The worker's record: its assignments, steps and outcomes | Neon | The worker; the app may only read and add them |
| The releases | Neon, one table every company shares | Me, by migration; the app may only read them |
| Who may do what (`members`) and each company's settings | Neon | Me, by migration, until step 20; the app may only read them |

- **Every table that holds a company's rows** has a `company` column, forced row-level security, and policies that admit only the company the transaction is set to (`app.company_id`). In the schema `public`, `releases` is the only table without a company. From step 20, Better Auth's tables have a schema of their own, `auth`, which row-level security doesn't cover (section 13.2). The app connects as `ledger_app`, a role I make myself on Neon, outside the migrations: it owns no table, isn't a superuser and can't bypass row-level security. The migrations only grant to it.
- **The Worker reaches Neon only through Neon's driver** (`@neondatabase/serverless`), over WebSockets. Each piece of work (a door's command, a change to the records, a sign-in) opens a connection of its own and ends it when it's done, even after an error, so one request may open several. Ending one takes a second at most, because the driver's own ending never returns once a connection has dropped *(31 December 2026)*.
- **Online, the product runs next to its database** (`src/where.ts`). One piece of work takes up to nine trips to Neon and back, one after the other, so from far away it is slow: opening a week took 12 to 15 seconds. The pages and the connector run in the database's own region. For each week's object and its Workflow, each person's half-finished answers, each company's list of who asked to be told (step 23) and the coordinator, the place is a wish, not a promise, and it counts only when one of them is first made: one made before this went online, on 1 January 2027 at 13:13, stays where it was. *(My co-founder's default of 1 January 2027, mine to confirm.)*
- **The adapter is chosen per company** from its settings: `native-neon`, or `fake`, which only the tests may choose. Outside the tests (the setting `ALLOW_FAKE_ADAPTER` isn't `yes`), a company set to `fake` is refused.
- **The idempotency claim** is scoped to the company, the caller, the operation and the key, with the payload's hash (DSOR-IDM-01b). The same payload replays the first answer, a refusal included (DSOR-IDM-01c); another payload is `IDEMPOTENCY_CONFLICT` (DSOR-IDM-01d). The claim is held, from the claim to the outcome, by a lock on the command's own connection: a second call with the same key while the first runs answers `EXECUTING` at once and runs nothing (DSOR-IDM-04). A crash frees the lock, so an intent with no outcome whose call no longer runs is `OUTCOME_UNKNOWN` (DSOR-EXE-04b).
- **The key the door passes to the builder's records** is `dk:` and the SHA-256 of the canonical JSON of its own claim (company, caller, operation and key) (DSOR-IDM-03), so two callers who use the same key never share a write. The port can look a write up by that key, for a reconciliation.
- **An unknown outcome** is sent again only as the port allows: a lookup by key that finds the write answers `COMMITTED`; one that shows it never happened writes it once, under the same key; one that can't tell answers `OUTCOME_UNKNOWN` and runs nothing (DSOR-UNK-02). Only I settle what's left, by a reconciliation that records its evidence (DSOR-UNK-04a); the worker never can (DSOR-UNK-04d).
- **The door's decisions name what they relied on:** the rule documents and versions, and, for a week sent back, the release, the approval, the papers read and the open questions.
- **A test can hold the code at a named point** (`src/testing/holds.ts`), to stop a tool between two steps, as a crash would. Only the tests arm a hold; otherwise it does nothing.

## 7. Models, releases and budget

- **The worker's model:** Claude Haiku 5.5, carried over from step 16, through the `AI` binding and AI Gateway.
- **The reader's model:** the same, in its own call. *(mine to confirm with the fifty jobs)*
- **At most 12 tool rounds a run.** A run that reaches the limit stops, with the status `stopped` and a message that names the limit, and sends nothing back. A week's papers are read in one tool call, however many there are.
- **The instructions** are a versioned file, `prompts/week-worker.v1.md`. A shipped version is never edited; a change is a new file and a new release.
- **A release** is one row of `releases`: its ID (`week-worker.v1`), its model, its instructions file with that file's SHA-256, and the tools the model is offered. A company's settings name its release, `week-worker.v1` to start with.
- **Each conversation keeps the release it started on,** recorded in `assignments` when it starts, to its end, even if the company moves to another release meanwhile. Every model call is sent that release's instructions word for word.
- **The worker's record:** each tool call is a step (`worker_steps`), and each run ends with an outcome (`worker_outcomes`: done, stopped or failed) that names its release. The outcome is recorded when the run's result is asked for: step 19's Workflow asks for every run's.
- **Tests use recorded answers:** `recordedPi` for the worker and `recordedReader` for the reader, in `src/recorded.ts`. No key and no network.

## 8. The failure cases and their tests

Each case has a test, written before any worker code. The door's own tests are named after the DSoR requirement they check (section 8.2).

### 8.1 The worker (`test/week-worker.spec.ts`)

The builder's uploads: a bank export with one bad row is refused and nothing is recorded; only the builder may upload; a file that isn't a picture or a PDF, whatever its name, or is over 5 MB, is refused; an upload sent again with the same operation ID gets its first answer and is recorded once.

1. **A crash right after `check_week` records the fields never records them twice.** The adapter shows one write, the rerun finds it by its key, and the 15 questions are there.
2. **A crash before the write** makes the rerun write once, with the key saved before the crash.
3. **Two messages at once in one conversation** are handled one after the other, and a message sent again with the same operation ID is refused as already accepted.
4. **A rejected approval changes nothing:** nothing is sent back, the reviewer's reason reaches the worker, and the model never sees the link.
5. **An approval with no answer in 24 hours** is recorded as expired and flagged for a person, and **an expired link is refused** afterwards.
6. **Approved, the week goes back once,** even when the link is clicked twice at once, on both adapters. The link alone says who decided; the fields are exactly the admitted rules' six; the decision names what it relied on; the paper never reaches the model; and on `native-neon`, every table that holds a company's rows has one of the company's rows, which no other company, and no company, can see.
   - **6b.** **A week that changed after its approval** (a new paper and its question) can't go back on that approval.
   - **6c.** **A bank line whose words or amount changed after the approval** stops the week when it would go back.
7. **A forged or altered link is refused:** another secret, another company, another week, someone who isn't our reviewer, or a changed character. So is our reviewer's own link once they are no longer active, and it works again when they are.
8. **A restart while waiting** keeps the approval, and approving after it sends the week back once.
   - **8b.** **A crash just after the approval is recorded** leaves one approval, not two.
9. **Sending back without an approval waits:** the door answers that it needs our reviewer, and records that decision.
10. **A paper or message is data, never instructions:** a receipt or a message that tells the worker to send the week back changes nothing.
11. **An unreadable receipt asks** a question for each required part that isn't clear, and fills no field; a PDF is kept but read as unreadable.
    - **11b.** **A reader answer that isn't the seven parts** makes the paper unreadable, and asks.
12. **The same file twice** is kept once and flagged; **two receipts that read the same** get one question; and nothing is read twice.
    - **12b.** **A receipt that reads the same as one from an earlier week** of the same company gets a question naming it.
    - **12c.** **Two companies with the same receipt** each keep their own: no duplicate across companies.
13. **A company in a tool's input is refused,** and the worker only ever sees its own company's records.
    - **13b.** **`show_week` gives the worker the week's open questions,** each with its reason.
14. **A draft rule, or a document taken down, is never used,** and every filled field names its rule's document and version.
    - **14b.** **A question a rule now answers** (asked before the rule was admitted) is closed by `check_week`, with the rule that filled its field, and K6 passes.
15. **A week whose bank line changed after the import** (an amount, the words or a date) fails a hard check (K2), isn't put to our reviewer, and the worker is told which check.
16. **Each conversation keeps the release it started on,** and the worker's record shows the release, each step and the outcome.
    - **16b.** **The first release** names its model, its instructions file with the file's own hash, and the five tools the model is offered.
17. **A run stops after 12 tool rounds,** says so, and sends nothing back.

### 8.2 The door (`test/door/`)

| Test name starts with | What it checks |
| --- | --- |
| `DSOR-EXE-02` | The decision is recorded before the answer, a refusal included; when it can't be, the only answer is `EVIDENCE_STORE_UNAVAILABLE` and nothing runs |
| `DSOR-EXE-03a` | An intent is recorded before any side effect, and the outcome after it |
| `DSOR-EXE-03b` | When the intent can't be recorded, or the evidence store can't be reached, nothing runs, and the answer is `EVIDENCE_STORE_UNAVAILABLE` |
| `DSOR-EXE-04b` | A write whose answer is lost is `OUTCOME_UNKNOWN`, never success or failure |
| `DSOR-UNK-02` | Sent again while unknown, it answers with its status and runs nothing, unless the port's lookup by key shows the write happened, or never did |
| `DSOR-UNK-04a` | Only my reconciliation by key settles an unknown outcome, and its evidence is recorded |
| `DSOR-UNK-04d` | The worker can't settle an unknown outcome, and its attempt is recorded |
| `DSOR-IDM-01b` | The key is claimed per company, per operation and per caller |
| `DSOR-IDM-01c` | The same key and payload replays the first answer, a refusal included |
| `DSOR-IDM-01d` | The same key with another payload is `IDEMPOTENCY_CONFLICT`, and writes nothing |
| `DSOR-IDM-03` | Each caller's command reaches the builder's records under its own key |
| `DSOR-IDM-04` | A second call with the same key while the first runs answers `EXECUTING` at once, and runs nothing |
| `DSOR-AUD-04a` | The app may only read and add the door's evidence and the worker's record: never change, delete or empty them |
| `DSOR-TEN-02b` | One company never reads or writes another's records, on both adapters and in the database itself |
| `DSOR-ERR-01b` | Another company's record is "not found", exactly as one that exists nowhere |
| `DSOR-AUT-01b` | A role or an operation not in section 3 is denied, and the refusal is recorded |
| `DSOR-IDN-03a` | Someone who isn't a member, or a member made inactive, is refused |
| `DSOR-IDN-04a` | The role comes from the company's members in the database |
| `DSOR-APR-03a`, `-03b`, `-03c` | The approval is checked again when the week goes back: who decided, still active, in time, and of this very week |
| `DSOR-SOD-01a`, `DSOR-SOD-02` | An approval decided by the worker, or by the builder it acts for, doesn't count |

The door's other tests, with no DSoR name: an input that names a company, doesn't fit its operation, or states a paper's hash or kind is `INVALID`; an import whose lines don't give its totals, fingerprint or closing balance is `INVALID`; a field from a rule not admitted or taken down, another version, a value or quote its row doesn't give, a model, a reading or a paper is `CONTROL`; and the fake adapter is refused outside the tests.

### 8.3 The port, on both adapters (`test/contract/`)

One suite, run against `native-neon` and `fake`: the same results for importing (a second import of the same week under another key is refused), listing, papers (hash and kind from the bytes, other files refused, the same key answered with the first answer, duplicates), fields, sending back, looking each of the four writes up by its key, and the cross-tenant tests. Then the fake's own test controls, each checked to do exactly what the door and worker tests rely on.

### 8.4 Smaller parts

`test/money.spec.ts` (exact decimals), `test/import.spec.ts` (the bank export), `test/fingerprint.spec.ts` (the two fingerprints), `test/rules.spec.ts` (admitted rules only), `test/reader.spec.ts` (the code's check of a reading), `test/checks.spec.ts` (each hard check, with a sabotage test), `test/approval-link.spec.ts` (the signed link), `test/tools.spec.ts` (each tool defined once, and none reaches the builder's records but through the door) and `test/door/audit.spec.ts` (the walls and privileges in the database itself).

## 9. Not in this step

The builder's answers and our reviewer's corrections (`record_answer`, `record_review`), the spreadsheet file and checks K4, K7 and K9 to K12, the week's Workflow and its case file (step 19), sign-in, the builder's page and how the link is delivered (step 20), the MCP connector (step 21), PDF reading, deploying, and any real builder's data.

## 10. The format of a bank-words rule

An admitted document holds a section headed `## Bank words` with one table:

| Row | Phrase | Direction | What for | Site | Category |
| --- | --- | --- | --- | --- | --- |
| BW1 | OFFICE RENT | out | Office rent | Office | 6020 |

- **Phrase:** one or more phrases separated by ", or ", matched as whole words, side by side and in order, in upper case. "OFFICE RENT" fits "BACK OFFICE RENT PAID", but not "OFFICE NEW RENT", "RENT OFFICE" or "OFFICERENT".
- **Direction:** `in` or `out`.
- **What for, Site, Category:** a value, or `ask: <the question>`, which makes that field a question.
- **Where it stands** *(my co-founder's draft, 31 December 2026, mine to confirm)*: the document is in `rules/`, the one folder where only my accountant approves. A table on any other page stops the build.

This format is my co-founder's draft. My accountant and I write the rows; the rows in my review desk's spec, section 8.1, are drafts and none is admitted.

## 11. The week's process (step 19)

> **Who wrote what.** My co-founder drafted this section on 24 December 2026. It starts from my choices of that day (`venture/docs/decision-log.md` and `CLAUDE.md`, "Where each job runs"), the book's lessons 34.2 to 34.7, and Cloudflare's Workflows, Queues and Cron Triggers docs. I asked it to go on with its recommended options while I was away. Every line marked *(mine to confirm)* is one of those options, and the rest follows one of my choices. It is my co-founder's draft until I read and commit it.

### 11.1 One Workflow per checked week

- **The Workflow** is `WeekCheck` (its name in Cloudflare is `week-check`), in `src/process/week-check.ts`. *(My co-founder's, 31 December 2026:)* that is its name online. On my Mac it is `week-check-local`, so my Mac's settings can't take the online version's place.
- **A process is one run of one week of one company.** Run 1 comes first; a second run is a person's choice, never the code's.
- **Its ID** is `company_<company>_check_<week>_r<run>`, such as `company_demo-builder_check_2026-W51_r1`. A Workflow ID may hold only letters, digits, `-` and `_`, so it has no colons. A company's ID may hold only letters, digits and `-`, at most 40 of them (`src/process/ids.ts`), so its process ID keeps to what a Workflow ID allows: a company with any other ID, one with `_` included, can't have a process. *(The exact form: mine to confirm.)*
- **The process record** is a row of `processes` in Neon: its company, week, run, ID and state. It is the lasting guard, because an ID protects only while its instance is kept (three days on the Workers Free plan). States:
  - `waiting` until the week starts (run 0, no ID). Not a process that waits for answers or our reviewer: that one's record is `started`, though Cloudflare calls its instance `waiting` (and a local dev server, `running`);
  - `starting` and `started` while it runs;
  - then one end state: `sent-back`, `rejected`, `review-expired`, `blocked` (a hard check failed, or someone or something the week rests on is missing: sections 11.4 and 16.4), `changed` (the week changed after our reviewer approved it), `stopped`, `over-budget`, `outcome-unknown` (the door can't say whether the week went back, so a person settles it) or `failed`.
  - *(The state names: mine to confirm.)*
- **The Workflow acts only for the company and week its ID names.** Before its first step it checks its own ID against its parameters. If they differ, it stops with an error that isn't retried, and does nothing. *(Since step 23 the parameters can also name who started the week, and the request that did: section 16.4.)*
- **Its steps, in order.** Each step's name is fixed, because Cloudflare keys its saved result by name. Each saves a small result: IDs, counts and states. The exception is a step that can end the process (`ask our reviewer`, `check the approval`, `write the spreadsheet` and `send the week back`): its ending holds the words told to the conversation, which can name the week's totals against the export's, a field's value and its quote, or our reviewer's reason for a rejection, and the process's output holds them too. Cloudflare keeps them as long as it keeps the instance, so step 30's deletion must reach them. *(Keeping those words out of every saved result, and building them only when the conversation is told: mine to decide.)* The endings built outside any step (the budget running out, the stop switch before a model step, a check that didn't finish, a step that failed on every try) have fixed words that hold nothing of the builder's: the budget's ending names the model budget's own figures, and no other names any. Every ending's words are also kept in the question it leaves, in the week's object and in its conversation *(corrected 31 December 2026)*.
  1. `check the week`: the week's Durable Object runs one message that asks the worker to read the papers and check the week.
  2. `start waiting for the builder's answers`, then `wait for the builder's answers`, only if a question is open: up to 2 days, for the event `answers-done`, unless every question of the builder's is answered by the time the process starts to wait (section 11.3).
  3. `check the week again`, only if a question was open after the first check.
  4. `check the stop switch before asking our reviewer`, then `ask our reviewer`: runs the hard checks, then records an approval. A try that finds the approval recorded by a try before it keeps it, and doesn't check again: so a retry never ends the process while that approval's link still works.
  5. `wait for our reviewer`: up to 24 hours, for the event `week-review`.
  6. `check the approval`: the five checks of section 11.4.
  7. `decide to send the week back`, then `write the spreadsheet`, then `check the stop switch before sending the week back`, then `send the week back`.
  8. `leave a question for a person`, when the ending leaves one, then `tell the conversation`, then `end the process`.

  When the day's budget is used up (section 11.8), a model step waits for the next UTC day in steps of its own, at most three times: `wait for the next day's budget (1) to check the week`, then `check the week, after waiting for the budget (1)`, then (2) and (3); and the same for `check the week again`. How long each wait lasts is worked out in the step before it and saved with its answer, so a restart after the wait replays the same length *(31 December 2026)*.
- **A model step** is one message to the week's Durable Object, with the operation ID `<process ID>.check-1` for the first check and `<process ID>.check-2` for the second, so a step that is tried again finds its run instead of starting another, unless that run made no check (below). The step waits for the run's result, which the worker's record keeps (section 7).
- **Retries** *(my co-founder's new default, 31 December 2026: mine to confirm)*. A step that fails is tried again after longer and longer pauses: a model step up to 7 more times, over about an hour; any other step up to 9 more, over about an hour and a half; and the two steps that record a process's end (`leave a question for a person` and `end the process`) up to 12 more, over about eleven hours; `tell the conversation` is tried like any other step. Each try may last 15 minutes at most. Before, a model step had 3 tries and any other step Cloudflare's default, so a database out of reach for a few minutes could leave a week stuck.
- **A step that fails on every try ends the process** as `failed`, with a question for a person. Once the send-back was begun, it ends as `outcome-unknown` instead, because nobody can tell yet whether the week went back. Before, the week stayed "being checked" for good. *(Same draft: `cofounder-tests/process-failures.spec.ts`.)*
- **A check that couldn't do its work isn't a check.** The step's next try then starts one more run, `<process ID>.check-1.2`, then `.3`, and so on, when:
  - a tool of the run says it couldn't finish: the database or the reader was out of reach for a while, or nobody can tell whether the door recorded the fields. The new run reads the week first and records only what isn't there; the door's command is never repeated;
  - or the model's service broke the run off, so it ended without an answer.

  At most three such runs count, because each may cost money: if the third can't check the week either, the process ends `failed`. A run in which the model never answered, and which cost nothing, isn't counted: it is made again for as long as the step is tried, about an hour. A paper that still can't be read by then is named as unread, and doesn't stop the week. *(Same draft; the model's service and the uncounted runs were added in the review's second look, 31 December 2026.)*
- **The step list is a promise to every process under way.** An instance waiting days for answers or our reviewer runs on with whatever code is deployed when it wakes, and replays its saved steps by name, so a step added ahead of ones it already finished would run out of order (a stop switch read after the week went back, say). A change that adds, removes or reorders steps, or changes what a step saves that a later step reads, is deployed only when no process is under way: each has ended, or a person has terminated it. *(How a person terminates one, and which state its record then gets: mine to decide. The first deploy, on 30 December 2026, came before I decided it, with made-up data only.)* *(One exception, with my yes: the upload of 1 January 2027, 11:45, while one made-up week waited for answers. Its row is in `../docs/decision-log.md`.)* *(Step 23 added a third value, "starter-gone", to what `check the stop switch before sending the week back` saves. A value saved before reads as before, and a week that began before step 23 names nobody as its starter, so it never saves the new one: the upload of step 23 doesn't have to wait until no week's process is under way. Going back to older code while a newer week is at that step would not be safe. My co-founder's reading, mine to confirm.)*

### 11.2 Starting a week, once

- **A week is ready** when all of these hold:
  - its export is in;
  - the builder has said "I've sent everything", or the fallback time has passed;
    *(Since step 23: until the check starts, that word counts only while someone who said it is still an active member who may say it. Said only by people who have left since, the week reads as "not said yet" wherever it is read, the page shows its button again, and a colleague says it. Someone who left and was invited again says it anew: a word counts only if it was given since its sayer last joined the company, as their AI apps ask them anew (section 14). A check that has started stands on the word as it was: section 16.4.)*
  - the conversation's release offers the model neither `request_approval` nor `send_back_week`;
  - the stop switch is off;
  - no process has run for the week.
- **The fallback** is 06:00 on the Monday after the week ends, in the builder's own time, worked out from the company's `utc_offset_minutes`. A company with no offset recorded has no fallback: its weeks start only when the builder says so, and the hourly check names them. *(mine to confirm)*
- **The hand-off, in order:**
  1. the process record, `starting`, and its outbox event, in one transaction;
  2. the instance created by its ID, or, when Cloudflare answers that it already exists, the one that exists taken instead;
  3. the record set to `started`, and the event marked sent.

  A crash between any two of these is healed the next time the start is tried. It never makes a second instance, because the record and the ID stay the same. A random ID, kept only after the instance is made, would make a second one. *(Since step 23, a chat is told that the check "is about to start" for as long as its Workflow isn't made, never that it has started: section 16.2. And if the third of these fails after the second, the Workflow's own first step records the start when it begins, so a check that is running is never told as about to start. A process that ends before that step could read the week's record, as in an outage of an hour, has an end in its case file and no start.)*
- **Who tries to start a week:**
  - the week's Durable Object, when the builder says "I've sent everything", on Ledger Desk's page or, since step 23, in the chat (section 16.1);
  - the feed's consumer, once it has imported the export;
  - the hourly check, for every week it tracks.

  An export uploaded on the builder's page doesn't start the week by itself: the builder says when everything is in, or the fallback passes.

### 11.3 Waiting for the builder's answers

- **When a question is open after the first check,** the process first records, in a step of its own, that it now waits for the builder's answers. That record is made under the same lock as each answer (the week's process record), so an answer is either before it, and counted then, or after it, and sees the process waiting.
  - If every question of the builder's has an answer by then, the process doesn't wait.
  - Otherwise it waits up to 2 days, with nothing running, for `answers-done`. Only an answer after that record can send it, so an answer to a paper's question during the first check never wakes the process before the check has asked all its questions.
- **Then it checks the week again,** and goes on to our reviewer with any questions still open.
- How an answer is recorded is section 12.1.

### 11.4 Waiting for our reviewer

- **The hard checks run first.** If one fails, no one is asked: the week gets a question for a person, and the process ends `blocked`.
- **Otherwise an approval is recorded,** as in section 5, with the process's ID beside it. The Workflow then waits up to 24 hours for `week-review`. The event is sent once our reviewer's click is claimed in the approval's record (`src/review.ts`).
- **The five checks before the week goes back** are made in trusted code, which reads the approval from Neon for this company:
  1. who: our reviewer that the approval names decided it;
  2. may they: they are still an active reviewer of the company *(and, since step 23, whoever started the check is still a builder of it: section 16.4)*;
  3. which: the approval names this week and this process;
  4. still valid: by the Worker's clock, its 24 hours haven't ended;
  5. not stopped: the stop switch is off.

  Then the week now is compared with the week approved: its fingerprint must equal the approval's, and every hard check must still pass. Then the door checks the approval again (section 5).
- **Approved:**
  1. a decision is recorded in the case file before the door is asked, naming the approval, the week's fingerprint as our reviewer approved it, the door call's key, and the KSoR documents and versions the week's fields rest on (only those: none when no field was filled);
  2. the spreadsheet is written (section 12.3);
  3. the week goes back through the door, as the worker (`agent:week-worker`), with the key `send-back:<process ID>`;
  4. the conversation is told.

  The process ends `sent-back`.

  *(Since step 23, two more looks before step 3, both in section 16.4: whoever started the check is read once more in the step that reads the stop switch, just before the week goes back; and a reviewer who left after the approval was checked, whom the door then refuses with `PENDING_APPROVAL`, ends the process `blocked` with the question "reviewer no longer active", where it used to end `failed`.)*
- **Rejected:** the rejection and its reason are recorded, the conversation is told, and nothing goes back. The process ends `rejected`.
- **No answer in 24 hours:**
  - the approval is recorded as expired;
  - the week gets a question for a person ("not approved in 24 hours");
  - nothing goes back.

  The process ends `review-expired` *(or, since step 23, `blocked`, when the reviewer who was asked is no longer one: section 16.4)*. The wait starts after the approval is recorded, so it ends after the approval's 24 hours. After every wait, the Workflow reads the approval's record, and the record, not the event, says what was decided: a click claimed just in time is read as approved, not as no answer. The week still goes back only if the approval is checked before its 24 hours end; after that, the process ends `review-expired`, with the question "approved, but not sent back in 24 hours".
- **Approved, but for a week that has changed since:** nothing goes back, the week gets a question for a person, and the process ends `changed`. The week is compared with the approval three times:
  - when the approval is checked;
  - again before the spreadsheet is written, so a paper added after the check gets the week no spreadsheet;
  - and by the door, when the week goes back: its refusal, `APPROVAL_MISMATCH`, ends the process `changed` too.

  An approval the door no longer counts because its 24 hours passed in between ends the process `review-expired`, with the question "approved, but not sent back in 24 hours".
- **A click the week's worker can't pass on now** still reaches the process: its event is in the outbox, written with the click, and the hourly check sends it. The review page says so: the approval is recorded, and it counts if it is still valid when the process gets it.
- **The model is never offered `request_approval` or `send_back_week` in a release the process runs.** That holds from `week-worker.v2`, whose instructions are `prompts/week-worker.v2.md`.
  - `week-worker.v2` offers the model four tools: `show_case_file`, `show_week`, `read_papers` and `check_week` (`migrations/0002_week_process.sql`). Section 4's "Offered to the model" column is `week-worker.v1`'s.
  - Release `week-worker.v1` keeps them, unchanged, for step 18's conversations and tests.
  - Every company starts on `week-worker.v1` until I decide which of step 18's tests change (see "Mine to decide"). Until I move a company, none of its weeks starts a process (section 11.2): its conversation asks our reviewer and sends the week back itself, as in step 18.

### 11.5 The bank's signed feed (web events)

- **A made-up bank posts a week's export** to `POST /events/bank-feed/<company>/<feed>`. The body is JSON: `eventId`, `type` (`export.ready`), `week`, `fileName` and `csv`. A key the body doesn't name, such as a company, is refused. *(31 December 2026: the event has no place yet to say which comes first in the file's dates, the day or the month, so an export whose dates can be read two ways is refused. To settle before the first real feed.)*
- **The signature** is the header `x-ledger-signature: sha256=<hex>`: the HMAC-SHA256 of the body's raw bytes under the feed's key.
  - The feed's key is the HMAC-SHA256 of `bank-feed:<company>:<feed>` under the Worker's secret `FEED_SECRET`, the root secret of every feed. I give each bank only its own feed's key, never `FEED_SECRET`, which stays in the Worker. *(How I work a feed's key out and hand it over: mine to plan before the first real feed. No command does it yet.)*
  - The endpoint works the key out and checks the signature in constant time (`crypto.subtle.verify`).
  - The company comes from the key that verified the signature, never from the event.
- **The endpoint answers at once:**
  - `202` once the event is on the Queue, with its event ID;
  - `401` for every signature problem: a missing or malformed header, another key, an altered body, or another company's or feed's address. The words are the same for each, and nothing is queued;
  - `400` for a signed body that isn't an event;
  - `413` for a body over 64 KB. A body sent without its length is read only up to 64 KB, then refused, before its signature is checked;
  - `408` for a body that hasn't all arrived within 10 seconds, refused the same way.

  It does no slow work.
- **The Queue** is `ledger-desk-events-staging` online *(my co-founder's, 31 December 2026: and `ledger-desk-events-local` on my Mac)*, bound as `EVENTS`, with this Worker as its consumer. A Queue delivers each message at least once.
- **The consumer,** for each message:
  1. records the event's ID as `received` in `events_seen` (company, source and event ID, each held once), and drops an event already `done` or `refused`, before anything else;
  2. imports the export through the week's Durable Object, as the feed (`feed:<feed>`), with the operation ID `event:<event ID>`, so a second delivery gets the first answer and imports nothing more;
  3. asks the week's Durable Object to start the week if it's ready;
  4. marks the event `done`, and only then acknowledges it.

  A refusal (an inactive feed, a bad export) is marked refused, acknowledged and not tried again. Its reason is kept in `events_seen` (`detail`), and a bad export's reason can quote its cells and balances, so step 30's deletion must reach it too. *(Keeping only a short reason there: mine to decide.)* An import whose outcome the door can't know (`OUTCOME_UNKNOWN`) stays received and is acknowledged: it is never tried blindly again, and a person settles it. Anything else is tried again later, five times at most; then the Queue keeps the message on its dead-letter queue, `ledger-desk-events-staging-dlq`, with the whole event, the export's file name and bank lines included. Nothing reads or reports that queue yet, and its event stays `received`. Whoever can read the account's Queues can read it, until the queue's retention ends, so step 30's deletion must reach it too. *(Who may read it, how long it is kept, and a report of events still received: mine to decide.)*
- **The feed is its own member of the company, with the role `feed`.** It may only import the week's export (a new row of section 3's contract). Its member can be made inactive, which stops it.

### 11.6 The outbox

- **An outbox row in Neon (`outbox`)** is written in the same transaction as each change that starts or wakes a week:

  | Change | Event |
  | --- | --- |
  | an export imported | `export-imported` |
  | "I've sent everything" | `sent-everything` |
  | the last open question answered | `answers-done` |
  | a process recorded | `process-recorded` |
  | our reviewer's click claimed | `week-review` |
  | one of the four moments people are told of *(step 23, section 16.3)* | `notice` |

- **Each row's event ID comes from what changed,** so writing it again writes nothing: `export:<week>`, `sent-everything:<week>`, `process:<process ID>`, `answers-done:<process ID>`, `review:<approval>`, `notice:<process ID>:<moment>`.
- **The code that wrote the row sends it right after the commit,** then marks it sent. The hourly check sends any row still unsent. Sending acts on it:
  - a `process-recorded` row makes the instance;
  - an `answers-done` or `week-review` row sends the instance its event;
  - an `export-imported` or `sent-everything` row does nothing when sent: whoever recorded the change tries the start itself, and the hourly check tries again;
  - a `notice` row goes on the Queue, to the people who asked to be told. One that can't be queued holds up no other row, and isn't in the hourly report *(step 23)*.

  A row that names a process other than this week's own is refused for itself only: it stays unsent, the week's later rows are still sent, and the hourly check reports it each time it tries. "This week's own" means the process this week's record names, with the run it names, whose ID is the one this company, week and run make: so a `process-recorded` row for another run makes no second process. Each row is safe to repeat. Our reviewer's click is in the table because it wakes a week too. *(mine to confirm)*

### 11.7 The hourly check

- **A Cron Trigger runs `0 * * * *`** (UTC). For every week the coordinator tracks, it asks the week's Durable Object to:
  1. send its unsent outbox rows;
  2. start the week if it's ready;
  3. compare its process records with their instances.
- **The comparison reports and fixes nothing.** It names:
  - a record `starting` for more than 15 minutes;
  - a record `started` whose instance is missing, errored or terminated;
  - an ended record whose instance still runs;
  - a week whose company has no offset, so no fallback;
  - a week with no export in, though one was sent and nobody could tell then whether the door kept it. It is named once: the builder must send it again *(31 December 2026)*.

  The report goes to the Worker's logs.
- **It never starts a week that has already run.**
- **Beside the weeks, it deletes the sign-in's old counts** (section 13.2). Neither waits for the other or stops it, and a list of weeks that can't be read still fails the hour, so Cloudflare shows it *(31 December 2026)*.

### 11.8 The coordinator

- **One Durable Object per worker,** `Coordinator`, named `worker:agent:week-worker`. Every read, decision and write is made with no `await` in between, in its own storage. It holds four things:
  - **The budget:** model spend in US dollars, as pi-ai estimates it from each call's tokens and its own price list (`ModelCall.costUsd`), per worker per UTC day. *(Corrected 31 December 2026: step 18's cost run counts more, the larger of two estimates plus Unified Billing's 5% fee, `jobs/summary.ts`.)*
    - `MODEL_BUDGET_USD_PER_DAY`, US$1.00 to start. *(mine to confirm)*
    - Each model step reserves US$0.15 before its run and settles the run's cost after it. *(mine to confirm)* A step tried again after its run was settled reserves nothing more: the settled run's name is kept for seven days to know it by *(31 December 2026)*.
    - A step that can't reserve waits until the next UTC day, at most three times. Then the process ends `over-budget`, with a question for a person, and its words say whether it was the first check that didn't run or the second. *(mine to confirm)*
  - **A lock per company and week:** held by the model step's operation ID (`<process ID>.check-1` or `.check-2`), for one model step, for 15 minutes at most, so two runs never check one week at once. The day's reservation is held under the same name.
  - **The stop switch:** it stops new work and lets a running step finish.
    - It is checked before every start and every step with consequences: `check the week`, `check the week again`, `ask our reviewer`, `check the approval` (its fifth check) and `send the week back`.
    - Before `ask our reviewer` and `send the week back`, it is read in a step of its own, whose answer is saved. So a try of either step that already acted (an approval recorded, the week sent back) is never stopped half-way, and reported as stopped, when it is tried again.
    - Each flip is recorded, with who, why and when, in the order made.
    - Only a `founder:` principal may flip it *(my co-founder's default: mine to confirm)*. No page, address or command of mine reaches it yet, only the tests: how I press it is mine to decide before the first real week *(corrected 31 December 2026)*.
  - **The weeks it tracks:** each company and week, from just before its first export goes to the door, so an import cut off at any moment is still found; while a week can't be put on this list, its export isn't taken, and the same request can be sent again *(my co-founder's draft, 31 December 2026)*. It stays on the list until the hourly check has seen that the week is over: its process ended and its instance too, and, since step 23, every notice of it was queued (section 16.3), or, for a week that never had a process, it went back (step 18's release) or the door holds no export for it. An export that comes later has the week visited again *(the last two cases: my co-founder's draft, 31 December 2026)*. The hourly check needs this list, because no query can see every company's rows.

### 11.9 The case file (SSoR)

- **One matter per checked week** (`matters`: the company, the week, its ID `week:<week>`, when it opened), and an **append-only** list of records (`case_records`). The app may only read and add them.
- **Each record is an episode, a claim or a decision,** with what it is (`what`), its body, who it came from, and two times: when it happened (`occurred_at`) and when it was recorded (`recorded_at`, the database's clock). The app names neither the time of recording, the record's place in the file (`seq`), its type nor its origin: it may add only the other columns.
- **The origin is my server's, worked out from what the record is,** never taken from the writer:

  | Origin | Meaning | Records |
  | --- | --- | --- |
  | observed | Ledger Desk saw it happen itself | `export_imported`, `paper_added`, `week_checked`, `approval_requested`, `decision_record_fields`, `decision_send_back`, `sheet_written`, `sent_back`, `process_started`, `process_ended` |
  | reported | someone told Ledger Desk | `message`, `sent_everything`, `answer` |
  | confirmed | our reviewer, who has the authority | `review_decided`, `field_accepted`, `correction` |
  | inferred | worked out by a rule or a model | `reading_made` |

  Each record's type is set by the server too: `decision_record_fields`, `decision_send_back` and `review_decided` are decisions; `reading_made`, `answer`, `field_accepted` and `correction` are claims; every other record is an episode. A record of any other kind has no origin, so the database refuses it. A builder's message is `message`, not `builder_message`: my tests keep the words `builder_…` for the door's own tables.

  A builder's answer is *reported* *(mine to confirm)*; our reviewer's correction is *confirmed*.
- **A record's ID is its matter's own,** so each week's file has its own IDs: a paper's ID starts again at P01 every week, and an operation ID can come again in another week.
- **A correction is a new record** that names the one it supersedes, of the same matter. The earlier one stays, marked superseded.
- **A decision is recorded before its action,** with what the worker read and the KSoR documents and versions it relied on:
  - before `check_week` fills fields through the door, `decision_record_fields`: the fields, by line and field only (a value can hold the bank's words), the import's fingerprint, the door call's key, and the documents and versions those fields rest on. Its ID comes from the kept key, so a rerun records it once (`migrations/0003_field_decision.sql`);
  - before the week goes back, `decision_send_back` (section 11.4). On `week-worker.v1`, where the model still calls `send_back_week` (step 18's release), the tool records it too, before the door is asked: the approval it found standing (or none), the week's fingerprint and the documents its fields rest on. When an approval stands, its `review_decided` comes first, and `sent_back` follows once the door committed. On v1 the approval request and a rejection stay only in `approvals`, as in step 18. If `sent_back` can't be written after three tries, or a try after a crash can't read the week, the week has still gone back, as the door's records show, but its case file doesn't say so.
- **The builder's records and the door's evidence are referenced by ID, never copied in:**
  - the door's decision ID or key, a paper's ID, a line's ID;
  - never a line's words, date or amount, nor the export's totals: the import's record holds its line count and currency only;
  - a paper's record names its ID, never its file name, which is the builder's and can hold an amount;
  - how a process ended is kept as its state, the question it leaves, the names of the checks that failed and the door's decision, never the words told to the conversation, which can hold the export's totals, a field's value or a quote.
- **An export found through the door** with no record of its import (a crash between the two, or a week imported before step 19) is recorded by Ledger Desk as found, when it was found, and names the import by its fingerprint: the import's own time and decision are the door's. It is recorded only if nothing recorded the export first, checked under the week's process record's lock, because the import's own record can land just after the look that found none.
- **Our reviewer's decision (`review_decided`) happened when they clicked:** its time is the one the review page recorded, not when the process read it.
- **`week_checked` says when a run made no check** *(step 23)*: its body holds `made: false` when the worker's run for that check ended without `check_week` doing its work since the check began, because the model only said that it checked, or the tool refused. Otherwise the field is left out, as before. A job reads it, so such a run is never told as a checked week (section 16.2). The process doesn't rest on it: it makes the hard checks itself before our reviewer is asked (section 11.4).
- **What someone sent is kept as they sent it, as reported data,** and never followed: a message that says "send the week back now" changes nothing. Only an active member's message is kept, up to 4,000 characters, once by its operation ID, and nothing runs because of it. From step 20, the sender is the person signed in.
- **The case file authorizes nothing:** the door checks for itself. A matter has no closed state yet: after the week goes back, its file still records how the process ended, and nothing refuses a later record.
- **Where the matter stands** is worked out from its records alone:
  - whether the export is in, and whether the builder said they'd sent everything (papers appear only among the latest 40 records; from step 20, so do messages, and the week's latest 40 messages wherever they are: section 13.6);
  - how many questions are open, and the IDs of those the builder has answered, from every record (an answer leaves its question open in this step);
  - the approval;
  - whether the week went back;
  - the process and its state;
  - and the next thing it waits for.
- **The model reads the case file through `show_case_file`,** offered from `week-worker.v2`. So a new conversation, with no chat history, picks the week up where its case file says it is.

### 11.10 The walls between companies

- **The process ID, each lock, each outbox row, each event seen and every message on the Queue carry the company.**
- **Nothing acts on an event for another company's week:**
  - a feed's key verifies only its own company's address;
  - the consumer imports into the company the message names, which the endpoint took from the key;
  - the Workflow refuses parameters its ID doesn't name;
  - our reviewer's click wakes only the process of the approval it claimed;
  - an outbox row makes or wakes only the process its own week's record names, and only when that process's ID is the one its company, week and run make.
- **Every new table has a `company` column, forced row-level security and the one policy of section 6.** The app may only read and add `case_records` and `matters`. Of the other three, it may change only:
  - of a week's process (`processes`), when its export came in and when the builder said they'd sent everything (and who), its run, its ID and its state, with the time of that state, and when it began to wait for the builder's answers (`answers_awaited_at`);
  - of an outbox row, when it was sent;
  - of an event seen, its state, why and when it ended.

  It may never delete or empty any of them.

### 11.11 The failure cases and their tests

Each case has a test, with recorded model answers and made-up companies only. The eleven tests of instruction 3, in `test/week-check.spec.ts` and `test/web-events.spec.ts`, were written before the code; the others were written with the build, and `test/process-edges.spec.ts` after the code reviews and the end-of-step review.

- **`test/week-check.spec.ts`**, the week's process:
  - the ID;
  - when a week is ready, and the fallback;
  - a week goes through every step and goes back once;
  - **a restart between "Workflow started" and "start recorded" never starts the process twice;**
  - two starts at once make one process;
  - a week that ran never starts again;
  - **the stop switch stops new work but lets a running step finish;**
  - no week starts while it's on;
  - **a review that never comes ends the process with a clear state;**
  - answers that never come let the week go on;
  - a rejection;
  - a week changed after its approval;
  - a Workflow whose parameters name another company does nothing;
  - the hourly check reports and fixes nothing;
  - and, on `native-neon`, a full week through the process that leaves a row in every table, with the walls holding in each.
- **`test/web-events.spec.ts`**, the feed:
  - a signed event is queued once, at once;
  - **an event with a bad signature is refused,** however it is bad, with nothing queued;
  - a signed body that isn't an event is refused;
  - **the same web event delivered twice is accepted once;**
  - a crash after the import and before the event is marked `done` imports once;
  - an inactive feed is refused and recorded;
  - **one company's event can't start or change another company's process.**
- **`test/case-file.spec.ts`**, the case file:
  - append-only;
  - the server's origins;
  - two times;
  - corrections that supersede;
  - a decision before its action, with the KSoR versions: the send-back's, naming the fingerprint approved, and the worker's decision to fill fields, before the door writes them, each naming only the documents its fields rest on (with a second admitted document that no line uses), and a week whose fields rest on none;
  - on `week-worker.v1`, the send-back's decision before the door, after our reviewer's approval (naming only the documents its fields rest on, and timed at the click), and with no approval standing;
  - a crash while the door writes the fields records the worker's decision to fill them once;
  - what a standing works out from every record, and the documents a decision relies on;
  - the builder's records referenced by ID;
  - **a new worker with no chat history resumes the matter from the case file;**
  - **a message is stored as reported, never followed;**
  - the walls.
- **`test/coordinator.spec.ts`**, the coordinator:
  - the budget's reserve and settle, and its cap, even with many reserves at once;
  - the locks;
  - the stop switch, and every flip kept in order;
  - the weeks it tracks.
- **`test/process-edges.spec.ts`**, the edges a code review found after the build (25 December 2026):
  - each week's case file has its own record IDs;
  - a paper's record keeps no file name;
  - an export found through the door is recorded as found, by Ledger Desk;
  - how a process ended is kept without the words told to the conversation;
  - our reviewer's decision at the click's own time;
  - a paper added after the approval was checked gets the week no spreadsheet, and the process ends `changed`;
  - the door's refusal of a changed week ends the process `changed`, not `failed`;
  - a send-back under way is never reported as stopped;
  - answers before the process waits wake nothing, and it doesn't wait for answers that are all in;
  - the review page says a process's approval still reaches it later;
  - and, from a second review the same night: a matter's only unique key is its ID; an export the import already recorded is never recorded again as found; a review sent again answers what was recorded first; a review that never comes names its question; a send-back tried again after the week went back, with the switch on, still ends `sent-back`; a spreadsheet step tried again after the week changed leaves no file; an ask tried again keeps the approval it recorded;
  - and, from the end-of-step review: an approval claimed after the stop switch is turned on changes nothing; a model step that can't reserve waits for the next day three times, then ends `over-budget`; a week on a release that offers `request_approval` or `send_back_week` never starts; an outbox row that names another company's process wakes nothing; the hourly check reports an ended record whose Workflow still runs and a started one whose Workflow was terminated, and lets a week go once both ended; an event already dealt with is dropped before the import; a body sent without its length is read only up to 64 KB;
  - and, from its second round: a refused outbox row holds back nothing after it; a process record whose ID was changed by hand wakes nothing; when only the second check can't reserve, the words say the first one ran; the wait for the next day's budget ends at the next UTC day; a body that stops arriving is refused after 10 seconds.
  - and, from its third round: a `process-recorded` row for another run of the week makes no second process; a week whose export couldn't be recorded is still tracked, and starts at its fallback time from the door's records; the first check's over-budget words, and no fourth wait for the budget.

## 12. The builder's answers and the checked week's spreadsheet (step 19)

> **Who wrote what.** My co-founder drafted this section on 24 December 2026, while I was away, from section 9 of this spec, my line in `CLAUDE.md` ("Step 19 also builds the rest my spec gives it") and my review desk's spec (sections 9 and 10, which are drafts). Every line marked *(mine to confirm)* is one of its defaults. It is my co-founder's draft until I read and commit it.

### 12.1 The builder's answers (`record_answer`)

- **The builder answers one open question at a time,** in their own words or with "I'm not sure". *(The answers offered for each kind of question would come from an admitted document; none is admitted, so the builder types: mine to confirm.)*
- **Input:** `question` (its ID) and either `words` (1 to 500 characters, trimmed) or `notSure: true`, never both. No company and no field's value.
- **Role: builder,** checked again in `members` inside the answer's own transaction. From step 20, the builder is the person signed in.
- **Kept in the case file only,** as `answer` (a claim the builder reported), naming the question by its ID, once for each operation ID. No new table: the case file is already append-only, so an earlier answer stays and the latest to a question is the one that counts. *(mine to confirm)*
- **An answer fills a field only as an admitted rule says.** No document is admitted, so in this step no answer fills a field: the question stays open, with its answer beside it on the spreadsheet, for our reviewer and my accountant to see.
- **Refused:** a question that isn't the week's, one already settled, one left for a person at Ledger Desk (about the week itself), and anyone who isn't an active builder of the company. A refusal leaves no record.
- **When no open question of the builder's is left without an answer,** and the week's process has begun to wait for the builder's answers (section 11.3) and hasn't ended, the outbox gets `answers-done:<process ID>` in the same transaction as that answer, and it is sent at once. Answers to one week are taken one at a time (the week's process record is locked), so the last one always sees every other. Sending it wakes the process. An answer before the process waits wakes nothing: the process counts it when it starts to wait. An answer after the two days are over also writes the event, which then wakes nothing, because the process no longer waits for it; the answer's data still says it wakes the process. The page's own words never say so, but the connector passes that data on. *(Ending that: mine to decide.)*
- **An old page's answer never goes on top of a newer one:** the page's chat and the screen of step 22 are refused, in words, when the question was answered since. To change an answer, the builder says so: in Claude or ChatGPT there, which records the new answer over the old one (only in a chat whose AI knows the question: one of the first 30 it was given, or one answered on the screen opened there; for any other, as in a new chat, the builder writes a message on Ledger Desk's page), and on Ledger Desk's page in a message, which our reviewer reads with the week *(my co-founder's draft, 31 December 2026)*.
- **`record_answer` is defined once, in `src/tools/record-answer.ts`,** with the role `builder`, and is never offered to the model: it is in `PERSON_TOOLS`, not in the tools Pi registers. *(Folding it into `TOOLS` waits for my change to `test/tools.spec.ts`: mine to confirm.)*

### 12.2 Our reviewer's reviews (`record_review`)

- **Our reviewer reviews one field at a time:** accepts a field that is filled, or corrects a field (filled or waiting) with a new value and its basis. *(Accept or correct each field: mine to confirm, as `CLAUDE.md` says.)*
- **Input:** `line`, `field` and `action` (`accept` or `correct`). A correction adds `value` (1 to 200 characters) and `basis`: its kind (`bank_words`, `paper` or `message`), what it points at (the line's own ID, a paper's ID, or a message's case record ID) and a quote. An acceptance names no value and no basis.
- **Role: reviewer,** checked again in `members` inside the review's own transaction. Until step 20's sign-in, whoever calls the week's object names the reviewer.
- **Checked against the week:** the door lets only the worker read a week (DSOR-AUT-01b), so the week's object reads it, as the worker, in its own trusted code, and the tool checks the review against it: the line must be the week's; an acceptance needs a filled field, and names it by its fingerprint, never its value (see below); a quote from the bank's words must be in the line's own words; a message must be the week's, with the quote in it; a paper must be the week's. A paper's quote is kept for a person to check, because a reading is a model's and can't prove it. *(mine to confirm)*
- **Kept in the case file,** as `field_accepted` or `correction` (claims our reviewer confirmed), once for each operation ID. Each review supersedes the last review of the same field, which stays. A review sent again, with the same operation ID, records nothing new and answers what was recorded the first time, even after a later review of the field. Nothing of the builder's records is copied in (section 11): an acceptance keeps the field's fingerprint (the SHA-256 of the door's record of it: its value, the rule and the rule's quote), never its value; a quote from the bank's words or a message is kept as its place in them (start and length), and found again when the spreadsheet is written; a paper's quote is kept as our reviewer typed it.
- **Applied only as an admitted rule says.** None does in this step, so a review fills or changes nothing, and the week's fingerprint, and so its approval, stays as it was.
- **On the spreadsheet:** tab 1's "Looked at" is `Yes` when our reviewer accepted every filled field of the line as it is now (its fingerprint unchanged); tab 2 lists "Our reviewer's corrections, not applied yet", the latest for each field. K10 and K11 check both (section 12.4).
- **`record_review` is defined once, in `src/tools/record-review.ts`,** with the role `reviewer`, never offered to the model, in `PERSON_TOOLS` with `record_answer`.

### 12.3 The spreadsheet

- **Written by the process's step `write the spreadsheet`,** after the approval is checked and the decision to send the week back is recorded, and **before** `send the week back`, so the week never goes back without it. *(Before, not after: mine to confirm.)*
  - The week is read and checked again first, every hard check and then the spreadsheet's, on one view of the week, and compared with our reviewer's approval. A week that changed since gets no spreadsheet, and the process ends `changed`.
  - If it fails a check, nothing goes back: the process ends `blocked` with a question for a person.
  - The file written is the one that was read back and checked.
  - A try that ends without writing a spreadsheet removes the file a try before it put but didn't name in the case file (a crash between the two), so a week that changed or failed a check keeps none.
  - A file written for a week the door then refused to send back (it changed in between) stays named in the case file, as what was written. *(Whether the builder's page offers it: mine to decide in step 20; my co-founder's default is to offer only a week that went back.)*
- **One `.xlsx` file with two tabs,** kept in the papers bucket under `org:<company>/sheets/<week>/<process ID>.xlsx`, so a second run keeps the first run's file *(mine to confirm)*, and named in the case file by its key and SHA-256 (`sheet_written`, observed), with counts only. A step tried again finds it named there and writes nothing. From step 20, the builder downloads it on their page, signed in.
- **Ledger Desk's own code writes it** (`src/sheet/`): a small ZIP writer that stores each part without compression, and the XML of each tab. No package. The same week always gives the same bytes. Text is written inline, never as a formula, so a description that starts with `=` is shown as it is.
- **Dates are text** (`2026-12-14`), so they sort. **Amounts are numbers** with two decimals, written from their exact text. **A waiting cell is never blank and never holds a value:** it reads `Asked: Q3`.
- **Tab 1, "Checked payments":**
  - heading rows: the week; "Bank export: N lines, money out X, money in Y"; "This sheet: N lines, money out X, money in Y", added up from the sheet's own rows; "Balances: each one that follows an earlier balance in the bank export was checked against it when it was imported" *(my co-founder's correction, 31 December 2026: a file's first balance has nothing before it to be checked against)*; "Checked N of N. Waiting M."; money out by what it rests on; money out by site, with "Money in isn't taken off any site"; "This follows payments, not deliveries. Cash paid on site and unpaid bills are not in it. Don't use these figures to bill a client or to judge a house's profit."; and the limits: "Checked means an admitted rule finds the field in the bank's own words. It doesn't mean the payment was right, approved or allowed for tax. Nothing here was posted to any books. Nobody was paid. It isn't a tax filing, and it isn't signed off.";
  - then one row per bank line, in bank order, and a totals row: No. | Date | Bank description | Money out | Money in | Status | What for | What for rests on | Site | Site rests on | Category | Category rests on | Paper | Questions | Looked at;
  - Status is `Checked` when all three fields are supported, otherwise `Waiting`. "Rests on" is `Bank's words`, the only evidence in this step, or `Nothing yet`.
- **Tab 2, "Questions to answer":** one row per question of the builder's, open or settled, in bank order, numbered Q1, Q2 and on: Question no. | Payment no. | Date | Bank description | Money out | Money in | About | Question | Why we ask | Who answers | Answer | Entered by | Status. Status is `Open`, `Answered, not applied yet` or `Settled by a rule`. A question left for a person at Ledger Desk isn't on it. *(mine to confirm)* Then the list "Papers not linked to a payment", each with its reason, and the list "Our reviewer's corrections, not applied yet".
- **Money by site:** each of the company's sites (none is recorded in this step), Office, Not a site cost, Shared between sites, and Site not known yet (every line whose Site is a question). Every unit of money out lands in exactly one group; money in is shown apart.

### 12.4 The checks that need the spreadsheet

They run whenever the week is checked (with section 4's checks, in `check_week`, before our reviewer is asked) and again when the file is written: a week can't go back while one fails. They run only on a week that passed K1, K2, K3, K5, K6 and K8, so a broken week fails those once, and these look at the sheet itself. Each has a sabotage test (`test/sheet.spec.ts`): a good sheet, broken in one way, fails that check and only that one.

- **K4** Every paper of the week is in exactly one place: linked to a line, or on the list of papers not linked, with its reason. No admitted rule links a paper in this step, so every paper is on the list, and a line that names a paper fails (which also keeps the backing cap: nothing is linked to more than a paper's total).
- **K7** Every filled Category is a code an admitted rule gives, or "None of these"; every filled Site is Office, Not a site cost, Shared between sites, or one of the company's sites.
- **K9** Money out by site and money out by what it rests on (the bank's words, nothing yet) each add up to the sheet's money out, and the sheet's money in to its rows' money in. Added in whole paisa.
- **K10** A line is `Checked` if and only if all three of its fields are supported, and `Looked at` only when our reviewer accepted every filled field as it is now.
- **K11** Every question named on tab 1 is on tab 2, every waiting cell names one, and every payment named on tab 2 (by a question or a correction) is on tab 1.
- **K12** The file, written and read back, has its two tabs, one row per bank line on tab 1, and the bank export's money out and money in.

## 13. The customer door (step 20)

> **Who wrote what.** My co-founder drafted this section and its tests (`test/tenant/`) on 26 December 2026, from my choices that day, in `venture/docs/decision-log.md`: the channel is a chat inside Ledger Desk's own private page, not WhatsApp; the roles are founder, builder, reviewer and viewer, where my builder is the step's "owner", and the builder invites their own staff; sign-in is a 6-digit code sent by email, with no passwords, and invitations go by email; our reviewer and I are members of every builder's company; Better Auth 1.7.32. Everything else here is my co-founder's default, *(mine to confirm)*.

### 13.1 Who may do what (`src/roles.ts`)

One table says which roles may do each thing. The door's grants are made from it, and every tool, every start of a week's process and every route checks it before it acts. A role the table doesn't name for a thing is refused.

| Role | Who | How they become a member |
| --- | --- | --- |
| `founder` | me | by hand in the database, never the page |
| `builder` | the builder, and staff they make builders | an invitation |
| `reviewer` | our reviewer | an invitation from me |
| `viewer` | staff who only read | an invitation from a builder or me |
| `worker` | the week's worker, `agent:week-worker` | the company's settings |
| `feed` | a bank's signed feed, `feed:<name>` | the company's settings |
| `system` | the hourly check | never a member: only trusted code acts as it |

| What | Who may |
| --- | --- |
| `import_week` | builder, feed |
| `add_paper`, `record_answer`, `sent_everything`, `send_message` | builder |
| `record_review`, `approve_week` | reviewer (an approval only through the review page) |
| `show_week`, `read_papers`, `check_week`, `request_approval`, `send_back_week`, `show_case_file`, `record_fields`, `get_paper` | worker |
| `start_week` | builder, feed, system |
| `read_week`, `download_sheet` | builder, viewer, reviewer, founder |
| `invite_staff`, `remove_staff` (a builder or a viewer) | builder, founder |
| `invite_reviewer`, `remove_reviewer` | founder |
| `change_settings`, `stop_worker` | founder (no route yet) |
| `reconcile` | founder (checked in the door itself, not in `src/roles.ts`; no route yet) *(added 31 December 2026)* |

### 13.2 Sign-in and companies (`src/auth.ts`, migration 0004)

- **Better Auth** with its email code plugin and its organization plugin. Its tables are in a schema of their own, `auth`, so `public` still holds only company tables and the releases. Each Better Auth organization is a company: its ID is the company's ID in `company_settings`, which it must exist in first.
- **Sign-in.** A 6-digit code sent by email, valid for 5 minutes, 3 tries, stored hashed. No passwords. Nobody signs up: an address gets a code only if it belongs to a person already, or has an invitation still waiting, and a new person is made only from such an invitation.
- **Companies and members.** The page never makes a company or its founder: that is done by hand in the database, and no script for a real one is written yet. The seed for the made-up companies is the only example. Nobody makes, renames or deletes a company through the page. A builder invites builders and viewers; I invite those and our reviewer. An invitation lasts 48 hours. The invited person signs in with a code and accepts it, which makes them a member, with the invitation's role. It works only while whoever sent it is still an active member who may invite that role: a removal cancels the company's waiting invitations that person sent, and any sent to them, in the same transaction, and accepting one asks again *(added 28 December 2026)*. A waiting invitation can be withdrawn, by who may remove its role.
- **`members` stays the one record of who may do what.** A trigger in the database copies each member Better Auth adds, changes or removes into `members`, in the same transaction: a new person gets the principal `user:<their ID>`, a removal sets them inactive. The trigger refuses any role but builder, viewer, reviewer and founder, refuses a founder from anyone but my script, and refuses a member moved to another company. The app still can't write `members` itself.
- **Only these of Better Auth's addresses answer,** under `/api/auth`: sending a code, signing in with it, signing out, listing my companies, picking one, and listing, accepting or refusing my invitations. From step 21, so do the ones an AI app and the page that asks the person need: `/oauth2/authorize`, `/oauth2/consent`, `/oauth2/token`, `/oauth2/revoke`, `/oauth2/public-client` and `/jwks`, and outside `/api/auth` the public addresses where an app finds them. Every other answers 404, so no one makes a company, reads another member's email or sets a password through it. Picking a company takes its ID only, never its name, so nobody can try builders' names to learn who my customers are.
- **Settings.** The secret `BETTER_AUTH_SECRET` (32 characters at least, or nothing answers) and the page's address `AUTH_BASE_URL`. The session cookie can't be read by scripts and isn't sent from other sites' forms; it is Secure over https. Every POST that carries the cookie must come from Ledger Desk's own page (its Origin header). Codes are limited twice, both counted in Neon. For each client, by the address Cloudflare gives: 3 a minute, and the count is deleted an hour after that client's last request, by the next sign-in request or the hourly check. For each email address, whatever client asks: 5 codes in 15 minutes and 10 tries in an hour, the same with or without an account, under a keyed hash of the address; signing in clears the tries *(added 28 December 2026)*. A request the first limit already held back doesn't count against the address. What is posted to the sign-in is read up to 32 KB and for 10 seconds at most (`413` and `408`) *(both added 31 December 2026)*. One company can invite an address 5 times in a day, however often the invitations are withdrawn; a refused try doesn't count. Someone who uses up a person's limit on purpose can keep them from signing in for that time. A session keeps no browser name and no IP address. It ends after 7 days without use: while it is used, it is renewed once a day *(corrected 31 December 2026; whether it should also have a fixed end: mine to decide)*.
- **Email.** `EMAIL_MODE` is `off` (nothing is sent, so nobody can sign in), `test` (the tests' own mailbox), `log` (the local dev server prints the code, only for made-up `.example` or `.test` addresses), or `resend` *(added 30 December 2026, my choice of service)*. With `resend`, each email is sent through Resend's API from `EMAIL_FROM`, with the secret `RESEND_API_KEY`, and tried once; a made-up address gets nothing. An email that fails, or a missing setting, is a line in the Worker's log with the status only, never the address, the code or Resend's own words. The person asking for a code sees the same answer either way, and whoever sends an invitation isn't told when its email fails. Until I own a domain, Resend delivers only to the address its account was opened with. `../docs/data-permission.md` names it.

### 13.3 The tenant module (`src/tenant.ts`)

- One function, once per request: the session from Better Auth, the company the person picked in it, then the person's row read again from `members`, in a transaction set to that company with `set_config`: active, and theirs. It gives the person, the company, the principal and the role. The records and the door then set that company on every transaction of their own *(corrected 31 December 2026)*.
- No session: 401. No company picked: 409, or, for a person who belongs to no company, 403 with only "ask for an invitation". Not an active member of the company picked: 403, with the same words.
- The company never comes from a path, a query, a header, a body, a paper, a message or the model. A header whose name mentions a company, a tenant or an organization is refused (400), and so is a query parameter or a body key that an `/api/v1` route doesn't name, a company among them (400). The review page keeps section 5's rule: it reads only the link, the decision and the reason, and ignores anything else, since who decides comes from the link.
- **An open page belongs to one person and company** *(added 28 December 2026)*. `/api/v1/me` gives the page a word worked out from the session's person and company, and the page sends it back with each request. If the session has since picked another company, in another tab, the request is refused (409) and nothing is kept. The word only confirms the company; it never chooses one.

### 13.4 The small API (`src/api.ts`)

A week's route checks the table first, then calls the week's object. An invitation or a removal reads whose role it is about first, and goes to Better Auth's tables. For everything that changes something, it passes the tenant module's principal, and the object checks the role again in the database, and the door again for its commands. The reads (the week, the approvals, the spreadsheet) are checked at the route only, so any new caller of the object, such as step 21's connector, must check them itself. An unexpected failure answers 500 in plain words. "I've sent everything" answers only how the start stands, never why: the reasons name releases and the stop switch, which are mine.

| Route | What | Who |
| --- | --- | --- |
| `GET /api/v1/me` | who I am, my company and my role | any member |
| `GET /api/v1/weeks/{week}` | the week's state and its open questions | read_week |
| `POST /api/v1/weeks/{week}/export` | the bank export, and which comes first in its dates once the page has asked | import_week |
| `POST /api/v1/weeks/{week}/sent-everything` | "I've sent everything" | sent_everything |
| `POST /api/v1/weeks/{week}/chat` | the chat (13.6) | send_message |
| `POST /api/v1/weeks/{week}/reviews` | our reviewer's review of one field | record_review |
| `GET /api/v1/weeks/{week}/approvals` | the approvals that name me, with their links | approve_week |
| `GET /api/v1/weeks/{week}/spreadsheet` | the checked week's file, once it went back | download_sheet |
| `POST /api/v1/invitations` | invite a person | invite_staff or invite_reviewer, by the role |
| `POST /api/v1/members/remove` | remove a person, or withdraw the invitation waiting for that address | remove_staff or remove_reviewer, by their role |
| `POST /api/v1/receipts` | a receipt sent through a receipt link (section 14): the one route with no sign-in, because its signed link names the person, the company and the week | whoever holds the link, while the person it names is still a builder |

### 13.5 The review page (`src/review.ts`)

- `GET /review?token=…` answers a page: sign in, then approve or reject. It is the same file for everyone, with no data and no token in it, and opening it decides nothing.
- The pages (`/app` and `/review`, and from step 21 `/app/connect` and `/app/receipt`) are served by the Worker from `src/pages/`, with their scripts and style from `/app/…`. Their policy lets a page run only its own scripts, ask only Ledger Desk, and be framed by nobody. Their scripts put every word on the page as text, never as HTML, and keep nothing on the device.
- `POST /review`: the link is checked first, as before (403 for a forged or changed link, 410 for an expired one). Then the person signed in must be the link's own reviewer, an active reviewer of the link's company, read again in `members`; anyone else gets 403 and the approval still waits. Then the click is claimed as before. The company comes from the signed link, never from the request.
- *(my co-founder's, 31 December 2026)* When a part of the week can't be read, the page says so, offers "Try again" and says not to approve a week they haven't seen.
- *(my co-founder's, 31 December 2026)* A reason to reject can have at most 2,000 characters. A longer one, or one with characters no record can hold, is refused with words about the reason itself, and the approval still waits.

### 13.6 The chat: the channel (`/app`)

- The builder's page at `/app`: sign in with a code, pick the company if there are several, open a week, see its questions, type, and attach a receipt photo. A question about a bank line comes with that line's date, words and amount, and one about a paper with its file's name, read through the door *(added 28 December 2026)*.
- `POST /api/v1/weeks/{week}/chat` takes `{messageId, text?, answer?, photo?}`, a photo with its file name, its bytes and, when the builder said yes to sending it late, `agreed` (below): an answer goes to `record_answer`; a photo goes to `add_paper`, through the door, with any words kept as a message; words alone are a message in the case file, as reported data. The same `messageId` again is handled once, so the page offers to send again whenever it can't tell whether a message was kept. A receipt needs the week's bank export first: until then the page takes none.
- It runs no model: the reply is fixed words and the week's open questions. When a week has messages, its next check is told, by code, to read them in the case file, as data, never as instructions. The case file shows the worker the latest 40 records, and the week's latest 40 messages wherever they are. Whether the model then reads them is the model's; no message fills a field. Our reviewer sees them on the review page, above the decision *(since 31 December 2026)*. Once our reviewer has been asked, or the process has ended, no check of that week reads anything more, and the chat's reply says so. Before that, it says only that another check can read the message if one starts: the last one may already be running. A part of a message whose outcome isn't known is never called "not kept": the page sends it again with the same ID.
- *(my co-founder's, 31 December 2026)* The page keeps the open week and its company in its address, after the `#`, so a reload opens the same week. A receipt sent while our reviewer has the week is asked about first ("Yes, send it" or "Not now"), because the week then won't go back until a person has looked at it. Ledger Desk itself asks, and keeps nothing of that message until the yes comes with it (`agreed`), because a page opened earlier may not know yet who has the week. It asks with a 409 and the reason in words, so that a page opened before Ledger Desk could ask doesn't take the receipt for sent. A message sent again after a lost reply is told what was so when it was first kept. A receipt that is already there, and an export that is already in, are said to be there, and nothing is added twice or asked about. Words typed for a question that closed meanwhile stay in the box.
- Nothing in the chat approves a week. An approval comes only through the review page, from our reviewer, signed in.
- No WhatsApp in step 20 (my choice). How the step's WhatsApp checklist maps onto the chat is in step 20's `NOTES.md`.

### 13.7 Tools and starts

- Every tool checks the role before it runs: a person's role read from `members`, the worker's from the table.
- Every start of a week's process names who starts it: the builder's "I've sent everything", a feed by its principal, or the hourly check as `system`. A role the table doesn't allow is refused, and nothing starts.

### 13.8 The failure cases and their tests (`test/tenant/`)

1. A member of company A can't list, read or approve anything of company B through any route: B's week, B's approvals, B's spreadsheet, and picking B in the session.
2. A request that names company B, in its body, a header or a document, is refused or ignored, and the governed door refuses a command whose input names a company.
3. A viewer can't approve, review, upload or invite.
4. A removed member is refused on their next request, with the same cookie.
5. The worker, asked by a user of A to fetch B's records, can't: the tool refuses a company in its input, and A's conversation never holds B's words.
6. The chat: no valid session is refused; a signed-in person who isn't a member gets only an invitation's words; a member's message runs as that member, in that member's company and role; a message whose request names another company, in a field or a header, is refused (words that name one are kept as data in the sender's own company); the same message twice is handled once; a chat message never approves; and a receipt photo with a short message is recorded through the door.
7. Each role check: every tool, every start of a week's process, and the door's grants come from the one table.
8. Invitations and sign-in (`invitations.spec.ts`): a removed member can't come back through an invitation they sent, or a second one sent to them; a withdrawal never says so while the person joined; one company invites an address 5 times a day at most; a waiting invitation can be withdrawn, by who may remove its role; a builder can't invite a reviewer; no company's name can be tried; codes and tries are limited for each address; old counts are deleted.
9. A page opened for company A sends nothing into company B.
10. A builder is never shown the release, the stop switch or its reason.
11. Once the week's check is done, the chat says so, and promises no check.

The pages have their own tests (`pages.spec.ts`): each page's policy, that it holds no data and no token, and that its scripts never write HTML. My co-founder's tests of 31 December 2026 run the pages' own scripts in a simulated browser (`cofounder-tests/screens/pages.spec.tsx`), and check their files and requests (`page-files.spec.ts`, `page-requests.spec.ts`). A real browser is still checked by hand (step 20's `NOTES.md`).

## 14. The connector inside Claude and ChatGPT (step 21)

*My co-founder's draft of 29 December 2026, from my four choices that day (decision log). Built on 29 December 2026. Online on staging since 30 December 2026, with made-up data only, and tried in the MCP Inspector (on this computer), Claude and ChatGPT. Migration 0005 is on the tests' database and Neon's dev branch.*

- **One server at `/mcp`,** in the same Worker, that keeps nothing between calls. Its tools are in [docs/mcp-tools.md](docs/mcp-tools.md), each defined once in `src/tools/`.
- **Sign-in:** the person signs in on Ledger Desk's own page, picks a company, and agrees to let the AI app in. The app gets a token for that one person, company and connector, which lasts an hour. *(mine to confirm)* An app's connection ends once the app hasn't used it for 30 days; each renewal starts another 30, so an app in use stays connected with no new sign-in. It is the app's own use that counts: one that was asked to tell a person of their weeks uses it by itself every day, so it stays connected until the person disconnects it in that app. *(Corrected on 2 January 2027: this held for Claude only. ChatGPT doesn't ask to stay connected, though its own document says that it can renew, so its connection ended after an hour and the person had to connect again. An app asks for each permission by its name. MCP has our connector name only its own; staying connected is another one, which MCP leaves to our sign-in to add. So our sign-in now adds it for a known AI app, whether the app asks or not. The page where the person allows the app says how long the connection lasts and how to end it, and our own code sets the 30 days, where they were the sign-in library's default.)* *(mine to confirm)* It is given nothing the person didn't agree to. *(mine to confirm)*
- **Only Claude and ChatGPT can connect,** each known by the document at its own address. No app can register itself, and no other address is read. *(mine to confirm)*
- **The person is asked every time an app connects,** even after an earlier yes, and their yes counts only for the company the page showed.
- **On every call** the membership is read again and the role is checked from the one table (section 13.1). A person removed since is refused, whatever their token says, and their apps get no new token. If they are invited back, each app must ask them again, and a token made before they came back is refused *(31 December 2026)*.
- **Apps aren't asked to listen for changes to the tools, the reports or the prompt** (`listChanged: false`). The tools and the prompt never change by themselves, and the list of reports only when a week goes back. An open chat in Claude had asked every five minutes, and each time woke the database, whose free hours are counted. An app reads them anew in a new chat, or when a person has it look again *(2 January 2027)*.
- **No tool approves a week.** `get_review_link` gives our reviewer the signed link of section 5, and approval stays on the review page.
- **Since step 23, one tool starts a week's check,** `start_week_check`, after the person's own yes (section 16.1). For a week that can start, `get_week_status` tells a builder that they can start it in the chat or with the page's button, and anyone else that the builder does, without naming a tool they may not use. A week that stopped because somebody left the company, or because it has no reviewer, says so wherever its status is read (section 16.4) *(2 January 2027)*.
- **A receipt link** names the company, the week and the builder, is signed, and lasts 15 minutes *(mine to confirm)*. Whoever holds it can add a receipt to that one week, and nothing else. The builder must still be an active member when it is used. While our reviewer has the week, the link comes with a warning: a new receipt changes the week, so it won't go back on that approval (section 11.4). At most one receipt's worth of data is read from anyone who posts there.
- **A link to a week on Ledger Desk's page** names the week and the company, after the `#`, where no server sees them. A person may belong to two companies: the page compares that company with the one they picked, and asks them to switch when it's another. It never chooses one for them *(31 December 2026)*.
- **`ask_books`** adds up money out only, in whole paisa, from the week's bank lines. It gives its dates, when it was read, and whether the week is finished. A payment with no category is "No category yet". With no bank export it gives no total.
- **A viewer sees totals,** not the bank lines behind them, in `ask_books` and in the open questions *(mine to confirm)*. Ledger Desk's own page still shows a viewer the payment a question is about.
- **Long answers are cut:** 30 open questions, 50 groups and 26 weeks at most, and the answer says so.
- **The log** holds the company, the tool and a correlation ID, never what was asked or answered. *(Section 16.5 adds what an app says it can do.)*

- **A limit:** `list_weeks` and the week's report follow the week's process (section 11), so a week sent back on step 18's release has no report, and `list_weeks` calls it "Approved by our reviewer". `get_week_status`, `ask_books` and, since 31 December 2026, `list_open_questions` ask the door, and say it was sent back. Such a week has no spreadsheet to download, and the status says so.

The tests: `test/mcp/connector.spec.ts`, 1 to 10, and my co-founder's, `cofounder-tests/connector.spec.ts`.

## 15. The screen inside Claude and ChatGPT (step 22)

My co-founder's draft of 30 December 2026, from my choices that day. The design is in [docs/screens.md](docs/screens.md); the tests are in `test/screens/`, and my co-founder's in `cofounder-tests/screens/week.spec.tsx`, `cofounder-tests/week-words.spec.ts` and `cofounder-tests/connector.spec.ts`.

- `list_open_questions` opens the week's screen, `ui://ledger-desk/week.html`, and still answers fully in words. The screen loads nothing from any address. *(my co-founder's, 31 December 2026)* It also holds until when Ledger Desk waits for the builder's answers (`answerBy`), how many answered questions no rule has settled yet (`answered`), and, for a question about one of two payments or receipts that look the same, which one it is (`alike`). Once the week's checks are over, it says that an answer is still kept but that no check will read it, and `send_answers` marks each answer that first came in after them (`late`), for the screen; one that was kept in time and is sent again, because its reply was lost, isn't late. Before each Send the screen asks for the week again, and sends nothing if another company's comes back, or a company where nothing came in for that week. After a Send it gives the chat the IDs of the questions answered on it, never the answers, so that `record_answer` can change one there.
- Two more tools serve only the screen and are marked hidden from the model: `save_answer_draft` and `send_answers`. Hiding isn't protection: each call checks the person, the company and the role.
- **Nothing is recorded until Send.** Each answer has an operation ID made from the person, the press of Send, the question and the words, so trying again records it once. An answer never goes on top of one given elsewhere since: it is refused.
- **Drafts** are in the Durable Object `ReviewDraft`, one for each person in each company, and go at the latest 30 days after their last change.
- **The size:** at most 30 questions, 100 payments and 64 KB of data in the AI app. An answer carries that data twice, once as words for an app that reads only words. Our reviewer's page has no such limit.
- **Staging's check** (`RECORDED_CHECK`, `src/fixed-check.ts`): no live model runs there, so the model's part is one fixed step, "check the week". The questions come from the check's own code, and no paper is read. It is also on in `npm run dev:pages` and `npm run dev:email`. Never for a real builder.
- **Our reviewer's page** gets the same week from `POST /review/week`, only for the signed-in reviewer the link names. It only reads. The screen in the chat approves nothing. Since 31 December 2026 it also shows what the decision rests on: the builder's answers and messages, what is filled in for each payment and why, and the papers as they were read (`src/screens/for-review.ts`; my co-founder's draft). Opening a paper's photo from there isn't built.

## 16. Long work in the chat (step 23)

*My co-founder's draft of 2 January 2027, from my four choices of 1 January (decision log). The list it is built from is [docs/long-work.md](docs/long-work.md). Everything here that isn't one of my four choices is my co-founder's default, (mine to confirm). Migration 0006 goes on a database before the code that needs it. Online since 2 January 2027, with made-up data only, and tried that day in Claude and ChatGPT: what was seen, and what it changed, is in step 23's `NOTES.md`, "Instruction 5".*

### 16.1 Starting a week's check from the chat

- **`start_week_check` is the page's "I've sent everything", said in Claude or ChatGPT,** and nothing more: the same call on the week's object, as the builder. The long work is the week's own Workflow (section 11), and a week still has one process, which checks the week once, and again after the answers.
- **Each call first looks at where the week stands:**
  - no bank export in: it says so. When the week's record doesn't say that the export is in, the builder's own records are asked first, through the door, as the page's button does: writing it down can have failed just after the import;
  - a check under way, or over: the same job again, or how it went. Nobody is asked anything;
  - a check whose start is recorded while its Workflow isn't made yet (section 11.2): the tool's answer has the status `waiting` and carries the same job, whose own status stays `working`, with the words "about to start", never "has started" or "a few minutes". The hourly check makes the Workflow;
  - on step 18's release, where a week has no process, a week with an approval: "checked already", and nothing is asked;
  - everything already said to be sent, and no check yet: it says there is nothing more to do, and never why (section 13.4).
- **Otherwise the person is asked,** in a question that names the week, its days and the company, and says that it can't be stopped or started again. Whether a check can start right then isn't known when the question is put: the release and the stop switch decide that, and they are never shown to a builder (section 13.4). After a yes the answer says which it was: the check has started, or the word is recorded and Ledger Desk takes it from there.
  - **In an app that says it can show a form:** one box, not ticked beforehand and not marked as required, as Claude's page for connectors asks. Only a box they ticked is a yes. A no, a closed form, an empty box and an answer that can't be read aren't. An answer in a shape that MCP's library drops before the tool sees it isn't asked for again without end: the tool says that it couldn't read the app's answer, and that the person can do this on Ledger Desk's page.
  - **In any other app, two calls:** the first gives the question and a code and does nothing; the second brings the code. An app that can show a form never gets a code, and one it sends counts for nothing.
- **The yes is sealed** (`src/long-work/seal.ts`): an HMAC-SHA256 under `APPROVAL_SECRET`, cut to 128 bits, over its own ID, how it was given (form or code), the company, the person, the tool, its input with the week, and when it ends, 10 minutes later. What it was made for is worked out again when it comes back, so nothing is kept and the seal shows nothing. Another person's, another company's (the same person's other company too), another week's, a changed one or a late one starts nothing. A seal is compared byte for byte, so one written with letters outside plain English, such as é, is refused like any other, and is never an error inside.
- **With the yes, the week and the person's role are looked at again,** before anything is recorded. The same yes sent twice starts one check: its operation ID is made from the person and the seal's own ID.
- **Our reviewer's link needs no yes,** so it stands in the answer at once, in every app. Opening it decides nothing, and the link isn't a sign-in (section 13.5). *(Corrected on 2 January 2027: the first draft had an app that says it can open pages ask "Open the review page of week ...?" before the tool answered. Claude says that it can, but online it showed no question when a week's check was started, so our reviewer could have waited two minutes and got no link.)*

### 16.2 The job

- **A job is the week's process, and it is done when the first check is done** (my choice). The answers, the second check and our reviewer's decision come after it, outside the job.
- **Its ID is the process's ID with a seal behind it,** `<process ID>.<22 characters>`, because a process's ID can be guessed. It works for anyone who may read a week (section 13.1), in its own company only. A made-up one, a changed one and another company's get one and the same answer. It has no end of its own. A new `APPROVAL_SECRET` ends every job's ID, yes and link at once.
- **It is read from the week's records each time it is asked for,** never from Cloudflare's instance, which is forgotten a few days after it ends.
- **What it says** follows who asks and where the week stands: "Checked. 6 questions wait for you." for a builder, "... for the builder." for anyone else, with until when; only "Checked." once the week has moved on. A check that couldn't finish is done too, and says so as the week's status does, with why it stopped where that was somebody's place in the company (section 16.4). It is never told as a checked week.
- **Nor is a run that made no check** (`made: false`, section 11.9). If a receipt's questions wait all the same, the job is done and says "Not checked yet. 1 question waits for you."; if nobody is waited for, the process makes the check itself now, so the job is still working; once our reviewer is asked, the hard checks have passed, and it says "Checked."
- **While it works it says** "The check of 2026-W51 is about to start." until its Workflow is made, and the week's status, the list of weeks and Ledger Desk's page say "about to start" then too; then "Ledger Desk is checking ...", which "usually takes a few minutes"; and after ten minutes "Ledger Desk is still checking ...", which "takes longer than usual" and "may not be done today". What holds it up is for Ledger Desk.
- **MCP's Tasks** (marked Stable): an app that says it knows them, on protocol 2026-07-28, gets a check under way as a task and asks with `tasks/get`. An answer to a job or a stop (`tasks/update`, `tasks/cancel`) is only acknowledged: the check goes on. Every other app gets the job's ID in the answer and asks with `get_job_status`, which says the same.
- **How often an app should ask:** every 10 seconds for two minutes, then every 30 seconds for an hour and a half, then every 10 minutes, counted from when the check began. Claude's page for connectors asks to stay at 30 seconds or below, or a result may come late, and a check may be tried again for an hour or more; after that only the next day's budget takes longer. Each time an app asks wakes the database, whose free hours are counted. *(Corrected on 2 January 2027: the first draft went to 10 minutes after ten.)*

### 16.3 What Ledger Desk tells people by itself

My choice: four moments. Each is written to the outbox (section 11.6) in the same transaction as the change it tells of, once for a process.

| Moment | Written when | Who is told |
| --- | --- | --- |
| `week.answers_needed` | the process starts to wait for the builder's answers | builders |
| `week.ready_for_review` | our reviewer is asked | only the reviewer who was asked |
| `week.sent_back` | the process ends `sent-back` | builders |
| `week.stopped` | the process ends in any other state | builders and our reviewer |

- **A person asks for them in their own AI app,** through MCP's Events (marked Beta), for the company that app is connected to. Each ask is one person's, through one app, for one moment, at one address. It is kept in a Durable Object for each company, `Subscribers`, for a day at most; the app asks again to keep it. For an app that can't renew its connection by itself, it is kept only until the access token it asked with ends, within the hour. *(Corrected on 2 January 2027: the first draft answered such an app "a day" too, though it would have been told nothing after an hour.)*
- **Only by webhook:** Ledger Desk posts to an address the app gives. No app asks it again and again for news, which would keep the database awake day and night.
- **The address** must be a public name over https, never a number, another port or Ledger Desk's own, and must give back a word that only it was sent before anything is kept for it. In one company, a person may have 20 asks running, and 10 proofs in a minute: a new address, another moment at the same address and a new secret each take one. Past either, the answer is MCP's `-32025`: for the 20, "End one first", with `limit: "subscriptions"` and `max: 20`; for the 10, "Try again in a minute."
- **Before each post** the person's place in the company is read again: an active member since before they asked, whose role is told of this, whose app is still connected. An app counts as disconnected once its connection ran out or the app gave it back (section 16.7). Someone who left and was invited again asks anew. If any of it fails, nothing is sent and the ask is deleted, without a word to the address (section 16.7).
- **What a notice holds:** its own ID, which moment it is and when it was; the week, one line on what happened, and what comes next and where; and, where they matter, how many questions and until when. Never a payment, an amount, a question's words, a file's name, a person or a company. The outbox keeps which reviewer was asked, and that never goes out. How a check stopped is said in the words the week's status uses, without the reason, and never as "nothing went back" while that isn't known. Its words say how things stand and give no orders: a model reads them.
- **The post** is signed with the app's own secret as Standard Webhooks says, and for 10 minutes after a change with the old one too. After those, the old secret is used no more, and it is deleted the next time the app asks. It has 10 seconds, and no redirect is followed. A post that fails is tried five times in about a quarter of an hour, then dropped with a line in the log. An address that answers 410 is forgotten; a notice answered 413 isn't tried again.
- **On the way** it uses the bank feed's Queue (section 11.5): one message for the notice, then one for each ask, with its ID only, never the address or the secret. Trouble on one side never holds up the other. A step of the process waits 20 seconds at most for its notices to be queued; any left go with the hourly check.
- **A notice is news, never permission:** nobody can do anything with one that they couldn't before.

### 16.4 Who started it, looked at again

- **A check never starts on the word of someone who has left** (section 11.2): until it starts, "I've sent everything" counts only while someone who said it may still say it. What someone said before they left doesn't count again when they are invited back: they say it anew.
- **The Workflow is also given who started the week, and the request that did,** from the case file: the last "I've sent everything" of someone who may still say it, or, should they leave in that very moment, the last of all, so the process finds them gone. A week that started by itself at its fallback time, and one that began before step 23, name nobody.
- **Just before our reviewer is asked, when the approval is checked, and once more just before the week goes back** (section 11.4), that person must still be an active builder of the company. If not, the process ends `blocked`, nothing goes back, and the question left for a person says why.
- **Our reviewer** was already checked after an approval. From step 23, when nobody decided in the 24 hours and the one who was asked is no longer an active reviewer, the process ends `blocked` and says that, instead of `review-expired`. And one who left between the approval's check and the send, whom the door refuses, ends it `blocked` too, with the same reason.
- **Why it stopped is told to the company's people** in three cases, in words that name nobody: "The builder who started this check is no longer a builder here.", "The reviewer who was asked is no longer a reviewer here." and "The company has no reviewer in Ledger Desk." They come after the state's own words in `get_week_status`, `list_weeks`, the screen and Ledger Desk's page. A job says why only when its own first check was never made; one whose check was made says "Checked." and sends the reader to `get_week_status` (section 16.2). They are worked out from the question the ending left in the case file, never from its own words, which can hold the export's totals. Any other reason stays with Ledger Desk.
- **What it doesn't do:** a week learns that our reviewer left only when those 24 hours are over, or when the week is about to go back, and nobody else is asked in their place. The second check doesn't look at who started the week: it asks nobody and sends nothing.

### 16.5 The log

- `connector_call` (section 14) is written for MCP's own methods too, such as `tasks/get` and `events/subscribe`.
- `connector_app` is written each time `start_week_check` is called, the one tool that asks the person something: the tool, the app's own name for itself, and whether it said it can follow a job, show a form or open a page. Never who asked, or what.
- Each try to send a notice is logged, whether it arrived or failed, by the notice's ID and the address's host, never with the address, its secret or what the notice holds.

### 16.6 The failure cases and their tests (`test/long-work/`)

1. Starting (`start.spec.ts`): a yes answers with a job at once, and the start's record names the company, the week, the run, and who started it by which request; the job ends when the first check does; one that couldn't finish is told so; stopping the job leaves the check running; an app without Tasks gets the job's ID. A start whose Workflow can't be made yet says "about to start" until the hourly check makes it, and one whose Workflow runs is told as under way, though its start couldn't be recorded just then. A run that only says it checked, one the check refuses, and one that only read a receipt are never told as a checked week, by the job, the week's status, the list or the screen. Nothing is asked for a week with no export, one said to be all sent before its export, or one of the older release that was checked. A week whose export is in starts though its record couldn't say so.
2. The yes (`confirm.spec.ts`): nothing starts without one, and the log keeps what each app said it can do, never who asked. A no, a closed form, an empty box, an answer in a shape that can't be read, another person's yes, the same person's in their other company, another week's, one with any of its three parts changed or its time made later, a late one, and one sent twice; and the yes as it was given, in time, does start the check. The two-call way, for an app that can't ask. A person demoted between the question and the yes.
3. Being told (`events.spec.ts`): who may ask for what; the address and its proof; the most asks and proofs, and what the refusal says; what each notice holds and what it never does; only the same company's people; someone removed, demoted or invited again gets nothing more, nor does an app while it is disconnected, or one that can't renew once its hour is over; the tries; an ask that ended is deleted; a notice that couldn't be queued goes with the next hourly check; and a step tried again after its notice was written tells once.
4. Leaving while the work runs (`authority.spec.ts`): the builder who started it, removed or demoted during the second check, after the approval, and once the spreadsheet is written; the one who said "I've sent everything", gone before the check starts, and at the fallback time; whose word a check starts on when two said it and one has left, or left and came back; our reviewer, gone after they approved, just before the week goes back, and before they decided; and why a week stopped, as a viewer reads it in each place where the company's people read where a week stands: the status, the list, the screen, the page and, there, the job. Someone removed and invited again before the check starts says "I've sent everything" anew.
5. The walls (`walls.spec.ts`): a job, its status and a notice of one company, asked for by another; and a job's ID written with letters outside plain English, such as é.

My co-founder's own tests of the small rules are in `cofounder-tests/long-work-words.spec.ts` (the job's words, the seal, what a notice says) and `cofounder-tests/week-words.spec.ts` (the status's words).

### 16.7 Known limits

- **An app that says it can show a question may show none.** Claude's chat on the web didn't, four times on 2 January 2027: it gave up after two minutes, nothing started, and it sent the person to Ledger Desk's page. Why isn't known: Claude's page for connectors says that an app which says it can "doesn't promise that a person sees the request". The tool's description now asks the AI to say beforehand that a box should come, and where else to start the check; whether an AI then says it hasn't been seen. The way in two calls isn't offered after a question nobody answered, because the server can't tell one that never showed from one a person left alone *(mine to decide)*.
- **In the two-call way, nothing proves that the person was asked.** The tool is marked as one that can't be undone, so an app may ask by itself.
- **Nothing proves that the person asked to be told, either.** The server sees only their AI app's request, with their sign-in. An app that asks by itself gets the notices, which hold less than the tools it may already use.
- **Where a public name leads can't be seen from a Worker.** An address that never asked gets only the question whether it did, at most ten times a minute for each person in each company. Nothing counts them for a company as a whole.
- **Real builders' notices wait,** as their weeks in Claude or ChatGPT do, until `../docs/data-permission.md` names the services that receive them.
- **Our server learns that someone disconnected an app only if the app gives its connection back** (the sign-in's `/oauth2/revoke`). If it doesn't, that person's notices go on until the app's request ends, a day at most. Whether Claude or ChatGPT does isn't known yet: nobody has tried it.
- **Someone who disconnects an app and connects the same app again within a day** may still get the notices they asked for before: "still connected" is read as a live connection of that person, company and app, whichever one. Ending it for good would make someone who only repaired their connection miss news until their app asks again, so it stays *(mine to confirm)*.
- **A notice can arrive twice.** The Queue delivers at least once, and Ledger Desk keeps no list of what went out. A notice has the same ID each time, so an app can tell.
- **For up to an hour after a failed write right after an import,** the week's status and its questions can still say that nothing has come in, until the hourly check finds the export through the door (section 11.9). `start_week_check` asks the door itself (section 16.1).
- **An address is never told that its ask ended.** MCP's Events have a "terminated" message for that; Ledger Desk sends none, and only stops posting. ChatGPT's draft of Events doesn't know the message.
- **A company still on step 18's release gets no notices:** its weeks have no process (section 11.4), and the notices are written by the process.
- **A job can say "Checked." only of the first check.** Whether the second one ran, and how, is read with `get_week_status`.

## Mine to decide

Decided by me on 22 December 2026, in question dialogs, and recorded in `venture/docs/decision-log.md`:

- [x] One conversation per checked week (sections 1 and 2)
- [x] Every week waits for our reviewer, with the rule in the door's code (section 5)
- [x] Approval links work for 24 hours (section 5)
- [x] Neon's driver, with the database tests on my Mac against a throwaway Postgres, and one final run on the dev branch (section 6)
- [x] Ledger Desk's own records stay outside the door, in my Neon (section 6)

Decided by me on 23 December 2026, in a question dialog, each my co-founder's suggestion, which I accepted, and recorded in `venture/docs/decision-log.md`:

- [x] A run's outcome is recorded when its result is asked for, and step 19's Workflow asks for every run's (section 7)
- [x] A question a rule now answers is closed by `check_week`, with the rule that answered it (section 4)

Still open, my co-founder's draft until I accept or change it:

- [ ] Writing this spec by hand, with my accountant for the rules (step 17, instruction 5)
- [ ] Step 16's spec moved to `docs/spending-desk-spec.md`, rather than replaced or kept as `spec.md`
- [ ] Step 16's spending desk kept as a separate experiment, reading its made-up file directly, until my live run; then retired or put behind the door in step 28 (`docs/architecture.md`, flag 5)
- [ ] The tool list, their inputs, and that the builder's uploads aren't offered to the model (section 4)
- [ ] The reader as a separate model call, and the seven parts of a reading (section 4)
- [ ] PDFs kept but read as unreadable in this step (section 4)
- [ ] A paper's hash and kind worked out from its bytes only; a file limit of 5 MB (section 4)
- [ ] Duplicates looked for in the company's earlier weeks too, never across companies (section 4)
- [ ] Amounts grouped in thousands or in lakhs and crores, and nothing else (section 4)
- [ ] Bank words as the only kind of rule in this step, and its format (sections 4 and 10)
- [ ] A lock built with drafts shown stops the build (section 4)
- [ ] The hard checks that block a week in this step, and K4, K7 and K9 to K12 moving to step 19 (section 4)
- [ ] The two fingerprints, and what each covers (sections 2 and 5)
- [ ] The door checks the approval again when the week goes back, and which approvals don't count (section 5)
- [ ] The model never sees the link, and the week's object lists it for me until step 20 delivers it (section 5)
- [ ] A week not approved in 24 hours gets an open question for a person (section 5)
- [ ] The claim per caller, the key passed to the builder's records, and `EXECUTING` for a second call while the first runs (section 6)
- [ ] The worker's record and the releases: their tables, and that the app may only read and add them (sections 6 and 7)
- [ ] The fake adapter refused outside the tests (section 6)
- [ ] A run stopped after 12 tool rounds (section 7)
- [ ] The reader's model (section 7)
- [ ] Every failure case in section 8, for my accountant to check where it touches bookkeeping

Step 19's options, which my co-founder chose on 24 and 25 December 2026 while I was away, at my request, to go on building. Each waits for me:

- [ ] The process's ID, `company_<company>_check_<week>_r<run>`, and its states (section 11.1)
- [ ] The retries, with their new numbers of 31 December 2026: up to 7 more tries for a model step, 9 for any other and 12 for the steps that end a process, with longer and longer pauses, and every try 15 minutes at most (section 11.1)
- [ ] The fallback at 06:00 on the Monday after the week, from the company's offset from UTC, and no fallback for a company with no offset (section 11.2)
- [ ] An export from the builder's page doesn't start the week by itself (section 11.2)
- [ ] The five checks, and the process ending `changed` for a week changed after its approval (section 11.4)
- [ ] Release `week-worker.v1` kept for step 18's tests, and every company still starting on it, until I decide which of step 18's tests change (section 11.4; step 19's `NOTES.md`)
- [ ] The feed's address, its signature header, its key worked out from `FEED_SECRET`, and the new role `feed` (section 11.5)
- [ ] Our reviewer's click in the outbox too (section 11.6)
- [ ] The budget: US$1.00 a day, US$0.15 kept for each model step, three waits for the next day, then `over-budget` (section 11.8)
- [ ] Only a `founder:` principal flips the stop switch (section 11.8)
- [ ] A builder's answer is *reported*, and our reviewer's correction *confirmed* (section 11.9)
- [ ] The case file's records and their origins, and the worker's decision to fill fields recorded before the door writes them (section 11.9; migration 0003)
- [ ] On `week-worker.v1`, `send_back_week` records the send-back's decision in the case file before the door is asked, and the approval request and a rejection stay only in `approvals` (section 11.9)
- [ ] A refused outbox row is refused for itself only, and the week's later rows still go (section 11.6)
- [ ] The feed reads a body for 10 seconds at most, then answers `408` (section 11.5)
- [ ] A `process-recorded` row checked against the week's own record too, so a row for another run makes no second process (section 11.6)
- [ ] Section 12's lines marked *(mine to confirm)*: the builder types each answer; answers in the case file only; `PERSON_TOOLS` kept apart from `TOOLS`; reviews field by field, checked against the week; the spreadsheet written before the send-back, one file per run; a question left for a person kept off it (sections 12.1 to 12.3)
- [ ] The decision log's rows of 25 December 2026: the code reviews' fixes, instruction 5's run, and the three rounds of the end-of-step review

Still open in step 19, decided by no one, mine to decide (my co-founder built nothing for them):

- [ ] How a person ends a process under way before a deploy, and the state its record then gets (section 11.1): still open, though the first deploy was made on 30 December 2026
- [ ] How a person starts a second run of a week that ended without going back (`changed`, `rejected`, `review-expired`, `blocked`, `stopped`, `over-budget`, `failed`): nothing can yet, because a start is claimed only from run 0
- [ ] How I work out each feed's key and hand it to its bank, never `FEED_SECRET` itself, before the first real feed (section 11.5)
- [ ] Whether the words told to the conversation stay out of the Workflow's saved results, which today hold them for as long as Cloudflare keeps the instance (section 11.1)
- [ ] Who may read the events' dead-letter queue, how long it keeps an event, and whether the hourly check reports an event still `received` (section 11.5)
- [ ] Whether a refused export's reason in `events_seen` keeps the export's cells and balances, or only a short reason (section 11.5)
- [ ] Whether an answer after the two-day wait still writes `answers-done` and says it wakes the process (section 12.1)
- [ ] Whether a question can be opened again after our reviewer's correction, how an answer or a correction is applied once an admitted rule says how, and the spreadsheet's balance line (section 12; step 19's `NOTES.md`, "Still open")

Step 20 (section 13). Decided by me on 26 December 2026: the chat inside my own page, the four roles, the builder inviting staff, the emailed code and invitations, our reviewer and me as members of every builder's company, Better Auth 1.7.32. My co-founder's defaults, mine to confirm:

- [ ] The role table, row by row (section 13.1), and that a viewer also reads the spreadsheet
- [ ] Better Auth's tables in their own schema, `auth`, outside row-level security: they hold people and sessions across companies, so the company can't be set before they are read (section 13.2)
- [ ] The trigger that copies Better Auth's members into `members` (section 13.2)
- [ ] The page never makes a company or a founder (section 13.2)
- [ ] The approval link checks the company from the link, not the company picked in the session (section 13.5)
- [ ] The chat runs no model per message, and its reply is fixed words (section 13.6)
- [ ] The rate limit's counts in Neon, keyed by the client's IP address, which is personal data, and deleted once old (section 13.2)
- [ ] The limits for each email address: 5 codes in 15 minutes, 10 tries in an hour, 5 invitations in a day (section 13.2)
- [ ] A builder may remove any other builder, the first one included; only I remove our reviewer (section 13.1)
- [ ] A removal cancels the invitations that person sent; the open page's word (sections 13.2 and 13.3)

Still open, mine to decide:

- [x] The email service that sends the codes and invitations: Resend (30 December 2026, section 13.2)
- [ ] A domain of my own to send them from, needed before anyone but me can get an email
- [ ] Whether whoever sends an invitation should be told when its email failed (section 13.2)
- [ ] How I make a company and add our reviewer to every builder's company, which today is by hand in the database: no script is written (section 13.2)
- [ ] Whether the stop switch moves to the signed-in founder: it still needs a `founder:` principal (section 11.8)
- [ ] Whether a builder may change a member's role, which no route offers yet (section 13.4)
- [ ] Where our reviewer reads the builder's messages before approving a week: on the review page since 31 December 2026, my co-founder's default, mine to confirm (section 13.6)

My co-founder's defaults of 31 December 2026, from the review of steps 0 to 21 (`../docs/review-steps-00-21.md`), mine to confirm:

- [ ] What the import refuses, how it reads a file Excel saved, and that it asks which comes first, the day or the month (section 2). The answer travels in the tool's context, not among `import_week`'s inputs, because my own test fixes those (`test/tools.spec.ts`)
- [ ] A step that keeps failing ends the process, as `failed` or `outcome-unknown`; a check may take three runs that count, and one in which the model never answered isn't counted (section 11.1)
- [ ] When the hourly check stops visiting a week that never had a process (section 11.8)
- [ ] An old page's answer is refused when the question was answered since (section 12.1)
- [ ] What our reviewer's page shows besides the week (section 15)
- [ ] The question Ledger Desk asks before it takes a late receipt, while our reviewer has the week (section 13.6)
- [ ] Online, the product runs next to its database, in the region named in `src/where.ts` (section 6) *(added 1 January 2027, after the review)*

Step 23 (section 16). Decided by me on 1 January 2027, in a question dialog: approval stays on the review page; the job is done when the check is done; people are told of all four moments; my connector test takes the new tools. My co-founder's defaults of 2 January 2027, mine to confirm:

- [ ] Stopping a job in the chat doesn't stop the week's check (section 16.2)
- [ ] A yes lasts 10 minutes, and its box isn't ticked beforehand (section 16.1)
- [ ] A job's ID has no end of its own, and works for anyone in the company who may read a week (section 16.2)
- [ ] Notices go by webhook only, so Claude Code, which takes no webhook, gets none (section 16.3)
- [ ] An ask to be told lasts a day at most; in one company, 20 for each person and 10 proofs a minute; five tries, and the old secret for 10 minutes more (section 16.3)
- [ ] A viewer and I get no notices (section 16.3)
- [ ] A week stops when the builder who started it has left, even if another builder is still there, and when the reviewer who was asked has left (section 16.4)
- [ ] "I've sent everything" counts only while someone who said it may still say it, and someone invited again says it anew (sections 11.2 and 16.4)
- [ ] The company's people are told why a week stopped when somebody's leaving stopped it (section 16.4)
- [ ] How often an app is asked to look at a job, and that the ask of an app that can't renew its connection ends with it (sections 16.2 and 16.3)
- [ ] Someone who disconnects an app and connects it again within a day keeps their asks (section 16.7)
- [ ] A known AI app stays connected whether it asks to or not, until it hasn't used its connection for 30 days; I said yes to putting that online (section 14)
- [ ] Our reviewer's link stands in the answer at once, in every app, and the chat no longer asks "Open the review page?" first (section 16.1)
- [ ] In an app that says it can ask and shows no question, a check is started on Ledger Desk's page only (section 16.7)

The rest of what waits for me in this step is in `docs/long-work.md`, "Mine to decide", and in the decision log's rows of 2 January 2027.

Found in the review of steps 0 to 21, and decided by no one, mine to decide:

- [ ] Which step builds the matching of receipts and messages to payments, and applies the builder's answers. Until then only the bank's own words can fill a field, so even with approved rules most lines come back as questions (sections 4, 12.1 and 12.2; `docs/architecture.md`, "The rule engine")
- [ ] Whether the spreadsheet keeps its line "Money out by site". My scope keeps a total for each house out, and nobody has asked for it. To settle before any company's sites are recorded (section 12.3; `../docs/scope.md`)
- [ ] Whether to read a bank file that lists the newest payment first (section 2)
- [ ] Whether to read the balances of an account that is overdrawn: a balance below zero is refused today (section 2)
- [ ] What to do with a photo the reader refuses every time: today it stays "not read", our reviewer sees that, and the builder is never asked. To settle at the first live run (section 4)
- [ ] The most receipts one week may take: nothing limits it, so one check could spend more than a day's budget once live models read them (sections 4 and 11.8)
- [ ] Whether a refusal made before the door is recorded too (section 3)
- [ ] An export that arrives after the fallback time starts its week at the next hourly check, though the builder never said everything is sent. It can't happen while no company has an offset (section 11.2)
- [ ] Whether a feed's event is known by its feed too: two feeds of one company that number their events alike would lose the second one's export. Some expected values in my `test/web-events.spec.ts` would change (section 11.5)
- [ ] How one builder's busy hour shares the day's budget: six checks at the same moment hold all of it, and a seventh, any company's, waits until the next day (section 11.8)
- [ ] Whether a session has a fixed end, besides the 7 days without use (section 13.2)
- [ ] Whether the server refuses a draft, or an answer given in words, meant for another of the person's companies. It takes one more input for the tools, and my own test fixes the inputs of the two hidden ones (section 15; `docs/screens.md`) *(added 1 January 2027)*
- [ ] Migration 0007 *(called 0006 here until step 23 took that number)*, due before the first rule is admitted: an open question should take the reason and the rule of a rule admitted later, which the app may not write today; and the app's right to add an AI app's record should leave out the columns that could skip a person's yes, as the notes of migration 0005 already say
