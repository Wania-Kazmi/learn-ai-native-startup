# venture/product: Ledger Desk's one codebase

From step 16 on, this folder is the product: one Cloudflare Worker, built tests first. `venture/CLAUDE.md` applies here too, and wins wherever the two differ. The architecture at length is in `docs/architecture.md`, and the scope is `../docs/scope.md`.

The sections from "The slice" to "Trade-offs I accept" were drafted by my co-founder on 22 December 2026, from my choices that day and the academy's rails and defaults. All of it is my co-founder's draft until I read and commit it. Lines marked *(mine to confirm)*, and every question in `docs/architecture.md`'s "Still mine to decide", wait for me.

**Since step 20 (my choice, 26 December 2026), builders sign in** with a 6-digit code, and answer in a chat on Ledger Desk's own page. Wherever this file says a builder uses a signed link, read "signed in". Our reviewer still approves through a signed link, and must be signed in too (`spec.md`, section 13).

## The slice (chosen 22 December 2026)

- **One checked week for one small house builder.** In: one bank account's export for one week, receipt photos and the messages that matter. Out: one spreadsheet with two tabs, checked payments and questions to answer. Why: it's my first offer; whether a builder pays for it is what the pilot tests.
- **Every bank line is on it, and the totals equal the bank export.** Why: a builder can see that nothing was dropped or changed.
- **Our reviewer approves every week before it goes back,** through a signed link that works for 24 hours. The rule lives in the door's code (my choice, 22 December 2026). Why: my offer says a reviewer checks the evidence.
- **Builders use a private page, opened from a signed link, to upload, answer and download.** The connector inside Claude and ChatGPT is built too (steps 21 to 23). Why: my pilot plan already has a private upload; WhatsApp, email and schedules wait (`docs/architecture.md`, "Channels").
- **It posts to no books, pays nobody, files no tax and signs off no accounts.** Why: those aren't the offer.

## Architecture: one core, two faces

- **Both faces call one core, in one Worker.** Face 1 is the standalone worker; face 2 is the MCP server at `/mcp`. Why: a rule written once reaches every channel, and one fix fixes both.
- **Each tool is defined once, in `src/tools/`,** with its Zod schema and the role it needs. Why: the worker calls it and the MCP server lists it, so no tool exists in one face only.
- **One Durable Object per conversation, and a conversation is one checked week** (my choice, 22 December 2026), named `company:<company>:conversation:<week>`, with Pi's registry created inside it, never at module scope. Why: each conversation keeps its own state and survives a crash.
- **One Workflow per business process:** checking one week is one Workflow (step 19). Why: a week can wait days for answers and our reviewer, and a Workflow survives restarts and runs nothing while it waits.
- **Neon for every record, with forced row-level security,** and one tenant module that sets the company on each transaction (step 20). Why: a forgotten filter can't show one builder another's week.
- **The company comes from the signed link or the sign-in** (until step 20, a fixed made-up test company), and names the conversation's Durable Object (step 18). Never from a tool's input, the request, a document or the model. Why: a page, a paper or a model can be wrong or hostile.
- **The role contract is checked in code:** the builder uploads, answers and downloads the checked week; our reviewer accepts or corrects each field *(mine to confirm)* and approves every week; I run the service. An approval comes only through a signed link or a signed-in screen, never a chat reply. Why: authority comes from the sign-in and the role, never from the model.
- **A model only reads.** It turns a paper into a reading; no field's value ever comes from a model. Why: my review desk's rule (`../prototype/review-desk/SPEC.md`, section 13).
- **A field is filled only from evidence:** an admitted rule that quotes its evidence (a paper, a tied message or the bank's own words), or the builder's answer or our reviewer's correction with its basis, applied as an admitted rule says. Otherwise it's a question. Why: a builder can trust a checked line only if it rests on a rule and a quote.
- **A tool with side effects saves its idempotency key with `api.memo()` before the outside call.** Only then is it replay-safe; a tool that only reads may be marked `replay: "safe"`. Why: a crash and a rerun never do the thing twice.
- **Money is an exact decimal with a currency,** added in whole paisa, never in floating point. Why: totals must equal the bank export to the smallest unit.

## Where each job runs (decided 24 December 2026)

My choices of 24 December 2026 for step 19, drafted here by my co-founder; their rows are in `../docs/decision-log.md`. Lines marked *(mine to confirm)* are my co-founder's defaults.

- **The week's Durable Object runs only the model's work:** reading the papers and checking the week, one run at a time, each run one step of the week's Workflow. Why: a run is short once nothing in it waits for a person.
- **Checking one week is one Workflow** (`WeekCheck`). The week's worker starts it with a stable ID built from the company and the week, written only with the letters, digits, `-` and `_` that a Workflow ID allows, since it refuses colons *(the exact form: mine to confirm)*. Its steps, in order:
  1. read and check;
  2. wait for the builder's answers;
  3. read and check again;
  4. wait for our reviewer;
  5. send the week back with its spreadsheet;
  6. tell the conversation.

  Each step's result is saved, and small: IDs and counts. A step that ends the process also saves the words told to the conversation, which can hold the week's totals or our reviewer's reason (`spec.md`, section 11.1). Why: the week's steps must run in order, survive a restart and happen once. *(As built, these six are 15 named steps, listed in `spec.md`, section 11.1, plus the waits for the next day's budget; a week that goes back runs 14 of them, since that ending leaves no question.)*
- **A week starts when it's ready:** its export is in, and the builder has pressed "I've sent everything" on their signed link, or the fallback time has passed *(the day after the week ends, at 06:00 in the builder's own time, kept as an offset from UTC: mine to confirm)*. Why: the first check sees everything the builder sent, and nothing waits for an export.
- **Every hour, a Cron Trigger** starts any week that is ready and hasn't started. It also compares the process records in Neon with the Workflows, reporting what doesn't match and fixing nothing. It never starts a week that has already run: a second run is a person's choice. Why: a start that failed is caught within the hour, and nothing restarts on its own.
- **The builder's answers:** the Workflow waits up to 2 days, with nothing running, until every question is answered, then goes on to our reviewer with any still open. The answers come through the builder's signed link. Why: slower weeks for no guesses, within one week's rhythm.
- **Our reviewer's approval waits inside the Workflow,** with `waitForEvent`, for the link's 24 hours.
  - In a week's process, only the Workflow sends the week back, through the door. Before it does, trusted code checks five things: who approved, that they may, that the approval names this very week, that it is still valid, and that the worker hasn't been stopped.
  - On the process's release, `week-worker.v2`, the model is no longer offered `request_approval` or `send_back_week`. Step 18's release, `week-worker.v1`, still offers them, and every company starts on it until I decide (`spec.md`, section 11.4).
  - A rejection is recorded and the conversation told. Nothing goes back, and the week ends in a clear state, as it does when no review comes.

  Why: a checked week is what the week's process produces, so approving it belongs to the process (the book's lesson 34.6), and sending it back is out of the model's reach.
- **Web events: a made-up bank's signed feed delivers a week's export.**
  - The endpoint checks the signature in constant time, puts the event on a Cloudflare Queue with its event ID, and answers at once.
  - The consumer drops an event ID it has already seen, imports the export through the door, and has the week's worker start the week if it's ready.
  - The feed is its own member of the company, allowed only to import, with its own key. The company comes from the key that verified the signature, never from the event.

  Why: the endpoint does no slow work, and a Queue delivers each event at least once.
- **An outbox in Neon,** written in the same transaction as each change that starts or wakes a week: an export imported, "I've sent everything", the last open question answered, a process recorded, and our reviewer's click. The consumer accepts each event once. Why: neither the change nor its event can happen without the other.
- **One coordinator Durable Object per worker** holds four things:
  - a budget, reserved before each model run and settled after it;
  - a lock per company and week;
  - a stop switch that halts new work while a running step finishes, checked before every step with consequences;
  - the weeks it tracks, so the hourly check can visit every week.

  *(Built with my co-founder's defaults, mine to confirm: US$1.00 of model use a day, US$0.15 reserved for each model step, at most three waits for the next day, and only a `founder:` principal flips the switch: `spec.md`, section 11.8.)* Why: many weeks share one worker's money and one off switch.
- **The process ID, each lock and every event carry the company,** and nothing acts on an event for another company's week. Why: one builder's event must never start or change another's week.
- **Step 19 also builds the rest my spec gives it:** the builder's answers (`record_answer`), our reviewer's corrections (`record_review`), the two-tab spreadsheet file, and the hard checks K4, K7 and K9 to K12. Why: my spec's section 9 puts them here.

## The three records

- **KSoR, `venture/ksor/`: the only source of bookkeeping rules.** Only documents that `ksor build` admitted reach the product, cited by document and version. Why: a draft rule never reaches a builder. Today none is admitted, so every field is a question.
- **SSoR: one append-only case file per checked week** (`matters` and `case_records` in Neon, step 19). The server assigns each claim's origin; every entry has two times; a correction is a new entry; a decision is recorded before its action, with the KSoR versions it relied on. Why: anyone can see how a week got where it is.
- **DSoR: the governed door, one port in `src/dsor/` for the builder's own records** (bank lines, papers, the fields filled for each line), with the `native-neon` adapter for the slice and `fake` for tests. Why: no tool reads or writes them except through it, so a later accounting product needs a new adapter, not new tools.
- **Ledger Desk's own records** (readings, questions, answers, reviews, case files) **stay in my Neon whatever the adapter,** outside the door (my choice, 22 December 2026). Why: they're mine, not the builder's books.
- **Every door command runs the section 21 pipeline of the DSoR specification v1.4.0, in order.** In the academy's summary: identity, tenant, authority checked again in the database, permission denied by default, the idempotency claim, fresh state, controls compiled from admitted rules, the decision recorded before any answer (refusals too), and an intent record before any side effect. When a control demands approval, the command waits for a person who is neither the agent nor the one it acts for, and the door checks that approval again when the command runs. Why: every action is checked and leaves evidence.
  - As built in step 18 (`src/dsor/door.ts`, `docs/architecture.md`): the door takes the claim's lock before it checks authority, so two calls with one key run once, and a replay of a finished command answers what was recorded without checking authority again (an open choice of mine, step 18's `NOTES.md`). A week going back without an approval that counts is refused as `PENDING_APPROVAL`; `request_approval` is what waits for our reviewer.
- **The review desk's hard checks K1 to K12 run on the built week,** and the week can't be sent back while one fails. Why: they prove nothing was dropped, changed or guessed.
- **An unknown outcome is `OUTCOME_UNKNOWN`,** never success or failure. A reconciliation looks the action up by its idempotency key, and a person, never the agent, settles what's left. Why: the product never blindly retries.

## Dependencies to avoid

- **No other database, ORM or sign-in library:** Neon, plain SQL and Better Auth. Why: one place for records, and one set of row-level security policies to prove.
- **No DSoR package, and no package for a vendor's accounting API.** Why: `@panaversity/dsor` isn't written, and an outside adapter is written behind my own port in step 45.
- **No `McpAgent`:** the MCP server uses `createMcpHandler`. Why: `McpAgent` is deprecated, and the handler is stateless and multi-tenant.
- **No service that would receive a builder's data beyond those named in `../docs/data-permission.md`.** Why: it's what my permission request will tell builders.
- **No new package without my yes.** Why: every package is code I trust with builders' records.

## Trade-offs I accept *(mine to confirm)*

- **Slower weeks for no guesses:** a field without evidence waits as a question. Why: a wrong figure costs a builder more than a late one.
- **A person in every week:** our reviewer looks before a week goes back. Why: my offer promises checked payments, and no rule or model sends a week back on its own.
- **Bank lines only:** cash paid on site with no bank line waits (`../docs/scope.md`). Why: my co-founder's draft evidence rule isn't met; the pilot tests whether a week of bank lines alone is worth paying for.
- **Pi Durable for now:** my step 16 foundation choice waits for the live run. Why: it's the academy's reference stack, and the tests, not the library, are what's graded.

## Versions (don't change them without a task that says so)

- `agents` 0.35.x, `@earendil-works/pi-durable` 1.8.x and `@earendil-works/pi-ai` 1.8.x. `@earendil-works/pi-schema` and `@earendil-works/chord` 1.8.x come with them, because `agents` 0.35 needs them.
  - `agents` 0.35 is the first release that supports Pi 1.8, so they always move together.
- **Pi 1.8 changes its stored data's format the first time it opens, and there is no way back.** Never move a worker with stored conversations to another Pi version, except first on a dev branch and a dev Durable Object.
- `@openai/agents` 0.23.x, for the comparison worker only.
- The tools: TypeScript in strict mode and Node 24; the Cloudflare CLI (`cf`), with `cloudflare.config.ts`; Vitest in the Workers runtime (`@cloudflare/vitest-plugin`); Promptfoo, for evals.

## Rules

- **Each session opens an entry in `docs/sessions/log.md` from `docs/sessions/template.md` at its start, and completes it at its end.** Why: decisions live in files, not in a long chat.
- **Read the installed docs before you use a Pi API.** Pi Durable is experimental and changes in minor releases. Read `node_modules/@earendil-works/pi-durable/README.md` and `node_modules/agents/docs/harnesses/pi.md` first.
- **Never guess an API from memory**, Pi's or any other library's. If a name isn't in the installed docs or `.d.ts` files, it doesn't exist.
- **Keys**, word for word from `venture/CLAUDE.md`: Keys never go in files, prompts or chat: only in `.env`, `.env.local` and `.dev.vars` (all git-ignored) and in `cf workers secrets update`, which I run myself in a separate Terminal window, never with `!` in the chat and never with the value on the command line. Never open or print those three files, any other `.env.*` or `.dev.vars.*` file (only the committed examples, `.env.example` and `.dev.vars.example`, may be read), or the sign-in files of Neon, Wrangler, GitHub, Anthropic and Codex, `~/.ssh` and `~/.npmrc`. Leave them out of every search over a folder: search with `git grep` or ripgrep (`rg`), which skip git-ignored files, or exclude them by name.
- **Tests run with recorded model answers**, written into the test models of `src/recorded.ts`. They need no key and no network. Never put a key in a test.
- **`spec.md`, the tests in `test/`, the made-up records in `data/` and the test models in `src/recorded.ts` are mine.** Never change them to make code pass. If one looks wrong, tell me why.
- **Never write or change a right answer to the golden questions** (step 16, instruction 5): I write every one myself.
- **A task isn't done until `npm test` and `npm run typecheck` pass.**
- **Ask me first, each time,** before every command that costs money (a live model run, an eval, a judge check), deploys, creates a cloud resource, or changes a live database.
- **Made-up data only, in `data/`.** No real builder, person or payment.

## Never

- Never fill a field from a model, a payee's name, habit or the closest fit.
- Never change a bank fact: a line's date, words, amount or direction.
- Never let a tool read or write a builder's records except through `src/dsor/`.
- Never take a company from a tool's input, the request, a document, a message or the model.
- Never use a draft rule in the product, and never record an approval in `venture/ksor/`.
- Never keep a builder's record only inside a chat.
- Never put a real builder's records in the repo, a test, `data/`, a demo or a chat with a coding agent.

## Commands

- `npm test` runs every test in the Workers runtime: mine in `test/`, and my co-founder's in `jobs/spec/` and `cofounder-tests/`.
- `npm run typecheck` writes the Worker's types (`cf workers types`), then checks the code and the tests with TypeScript.
- `npm run dev` starts the local dev server (`cf dev`). A question asked of it in live mode calls the real models, so ask me first.
- `npm run dev:pages` is `npm run dev` with sign-in codes and invitations printed in its terminal, for made-up addresses only, so the pages at `/app` and `/review` can be used, and with the recorded models, so it never costs model money. Its records are on Neon's dev branch. Ask me first too.
- `npm run dev:email` is `dev:pages` with the emails sent for real, through Resend, and none printed. It needs `RESEND_API_KEY` in `.dev.vars`. Until I own a domain, only my own address gets them. Ask me first too. *(Added by my co-founder, 30 December 2026.)*
- `npm run eval` runs the golden questions against the real models, so it costs money: ask me each time.
- `npm run show:waiting` shows the week's object while it waits for our reviewer, on a made-up company with the recorded models. It's free.
- `npm run rules` writes `src/generated/admitted-rules.json` from `venture/ksor/`'s lock and the documents it admits, and `npm run prompts` writes `src/generated/prompts.json` from `prompts/`. Both are free and local, and you run them: `rules` after `venture/ksor/` changes (an approval in it is mine to record), and `prompts` after a file in `prompts/` changes. A test, or the jobs runner, says when one is due. `npm run build` runs both, then `npm run typecheck` and `cf build`.
- `npm run build:screens` builds the screen in `screens/` into `src/generated/screens.json`. It's free and local, and you run it after `screens/` changes; a test says when it's due. *(Added by my co-founder, 30 December 2026.)*
- A reconciliation, which settles an unknown outcome by its key (the door's `reconcile`, for me only), has no command or screen yet; building one is mine to plan. Until then, an unknown outcome waits, and you tell me when you see one.
- `npm run worker:jobs` runs step 18's fifty made-up jobs on the live models and Neon's dev branch, so it costs money: ask me each time. `npm run worker:jobs -- --check` makes no model call and no write, but starts the dev server, which reaches Cloudflare: ask me first too. `npm run worker:jobs -- --summary` only prints what the jobs so far used. It's free.
- `npm run week:run` runs one week's whole process for the made-up company `demo-process` on the recorded models (free), with its records on Neon's dev branch and the Workflow in the local dev server, which reaches Cloudflare: ask me first, each time. `-- --approve` approves as our made-up reviewer, through the review page; `-- --history` saves the step history as `workflow.png`. `-- --live` uses the real models instead, so it costs money: never without my yes for that run.
- `npm run db:roles`, `db:migrate` and `db:seed-demo` change Neon's dev branch: I run them myself, on my Mac. `npm run db:check` keeps nothing it writes, but reaches the dev branch: you run it only with my yes, each time.
- `npx cf auth login` signs me in to Cloudflare: I run it myself, with `!`.
- You run every `cf` command for me, and I approve each one, except `cf workers secrets update`: I run that one myself, in a separate Terminal window, never with `!` in the chat and never with the value on the command line.
