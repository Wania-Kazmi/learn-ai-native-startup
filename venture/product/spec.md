# Spec: the worker for one checked week (step 18)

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
> Step 16's spec, for the spending desk, is now `docs/spending-desk-spec.md`, unchanged. Step 16's code and tests still cite it as "spec.md".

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
- **The import** gives the week's lines, `L01` onwards in bank order, each with its date, words, direction (in or out), amount and currency; its control totals (how many lines, money out and money in); and its opening and closing balances. One bad row refuses the whole file, naming the row.
- **The import's fingerprint** is `sha256:` and the SHA-256, in lowercase hex, of the canonical JSON (RFC 8785) of the lines, in bank order, each with its ID, date, words, direction, amount and currency. The door keeps it, with the control totals, when the week is imported, and refuses an import whose lines don't give its control totals, its fingerprint or its closing balance.

## 3. Who may do what (the role contract)

| Role | May |
| --- | --- |
| Builder | import the week's bank export, add papers |
| Worker (the AI) | look at the week, read papers, check the week, ask for approval, send the week back once it's approved |
| Reviewer | approve or reject a week, only through the signed link, never in a chat |
| Founder (me) | settle an unknown outcome after a reconciliation, by hand |

- The company comes from the Durable Object's name (and, from step 20, the sign-in), never from a tool's input, the request, a document, a message or the model.
- Each role comes from the company's `members` table, checked again when a command runs, never from the caller's name (DSOR-IDN-04a). Someone who isn't a member, or is no longer active, is refused (DSOR-IDN-03a).
- Anything not in this table is denied, and the refusal is recorded (DSOR-AUT-01b). That includes a reconciliation asked for by anyone but me.

## 4. The tools

Each tool is defined once in `src/tools/`: its name, its description for the model, its input schema (Zod), whether it only reads or changes something, the role it needs, and its code. The MCP server reuses them in step 21.

| Tool | Input | What it does | Reads or changes | Role | Offered to the model |
| --- | --- | --- | --- | --- | --- |
| `import_week` | `csv` (the file's text), `fileName` | Imports the week's bank export through the door | Changes the builder's records | Builder | No |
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
- **A possible duplicate:** a usable receipt whose supplier names agree, and whose date and total are equal, with an earlier usable receipt of the same company, in this week or an earlier one, gets a question naming the earlier paper and its week. Never across companies.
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

K4, K7 and K9 to K12 need the linking rules and the spreadsheet, and come with them in step 19.

## 5. The approval

- **Every week waits for our reviewer** (my choice, 22 December 2026). The rule is in the door's code, so no setting, model or message can skip it.
- **`request_approval`** first runs the hard checks; if one fails, it asks no one and tells the worker which. Otherwise it saves the approval's ID with `api.memo()`, records the approval in Neon (its ID, the week, the reviewer, the week's fingerprint, the release, when it expires), signs a link and waits, holding no process, until the reviewer answers or 24 hours pass. A crash after the approval is recorded leaves one approval, never two.
- **The model never sees the link.** It is told only that an approval waits, and until when. In this step the link is listed by the week's object, for me (its `approvals()`); how it reaches the reviewer waits for step 20 (by email or on our screen).
- **The week's fingerprint** is `sha256:` and the SHA-256 of the canonical JSON (RFC 8785) of the week's name; what the door kept of its import (fingerprint and control totals); its lines; its papers, each its ID and hash, by ID; its fields, whole, by line then field; and the subjects of its open questions, by their canonical JSON. Any change to the week changes it.
- **The link** is the claims (purpose `review_week`, the company, the week, the approval, the reviewer, and when it expires) as base64url JSON, a dot, and their HMAC-SHA256 under the Worker's secret `APPROVAL_SECRET`, in base64url without padding. Who approved comes from the link, never from the request's body.
- **A click** is refused when the link is forged or altered, or when its reviewer is no longer an active reviewer of the company; the approval then still waits. **One click counts:** the approval is claimed once, in the database, before the worker is woken. A second click, even at the same moment, gets "this link has already been used".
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

- **Every table that holds a company's rows** has a `company` column, forced row-level security, and policies that admit only the company the transaction is set to (`app.company_id`). `releases` is the only table without a company. The app connects as `ledger_app`, a role I make myself on Neon, outside the migrations: it owns no table, isn't a superuser and can't bypass row-level security. The migrations only grant to it.
- **The Worker reaches Neon only through Neon's driver** (`@neondatabase/serverless`), with one connection over WebSockets for each request or command, ended when it's done, even after an error.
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

This format is my co-founder's draft. My accountant and I write the rows; the rows in my review desk's spec, section 8.1, are drafts and none is admitted.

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
