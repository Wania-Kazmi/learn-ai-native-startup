# Step 19: Workers Delegate, Workflows Execute

**Done when** *(my co-founder's draft, mine to confirm in my own words)*: Checking one week runs as a Cloudflare Workflow whose ID is built from the company and the week, so a second start finds the first, and a restart between starting it and writing that down never starts it twice. A schedule starts each builder's week; a signed web event is accepted once, and a forged one is refused; a review that never comes ends the week in a clear state. Each week has an append-only case file from which a new worker, with no chat history, picks the week up, and the coordinator's stop switch stops new work while a running step finishes. Tests prove all of this, and that one company's event can't start or change another company's week; `npm test` and `npm run typecheck` pass; and one real run on Neon's dev branch is saved as `workflow.png`.

## What this step asks (instruction 1)

- **Of me:**
  - where each piece of work runs, chosen before my co-founder argues the other side (instruction 2), and committed before any code;
  - reading the failing hand-off tests, then committing them before the build (instruction 3);
  - my yes for each change to Neon's dev branch, and for the real run, where I approve as our reviewer (instruction 5);
  - the talk-through (instruction 6), the practice questions, my "Done when" and my reflection.
- **Of my co-founder:**
  - challenging my choices one question at a time, then writing them into `venture/product/CLAUDE.md`;
  - the failing tests first: a restart between "started" and "written down", the same web event twice, a bad signature, the stop switch, and a review that never comes;
  - then the Workflow, the signed web-event endpoint, the schedule, the outbox and the consumer that accepts each event once, the case file and the coordinator, running the tests after each part;
  - one real run on the dev branch, and its step history as `workflow.png`.
- **Commands that need my yes, each time:**
  - `npm run db:migrate` for the new tables on Neon's dev branch (I run it myself);
  - `npm run dev` (`cf dev`) on the dev branch for the real run, because it reaches Cloudflare;
  - a deploy, a Cloudflare Queue or the R2 bucket, only if the real run needs them on Cloudflare (all on the free plan);
  - a live model call, only if I want one in the real run: recorded answers are free.
- **No new package:** Workflows, Queues and Cron Triggers come with the Workers runtime, and their test helpers with the test plugin already installed.

## Where each job runs (instruction 2)

**My choices** (in a question dialog on 24 December; their rows are in `venture/docs/decision-log.md`):

- **Our reviewer's approval of a week, and sending the week back after it:** in the week's Workflow.
- **The builder's answers:** the Workflow waits for them, up to 2 days.
- **A web event** (a made-up bank's signed feed that delivers a week's export): a Queue, then a consumer.
- **The schedule:** every hour, it starts any week whose export is in and that hasn't started.
- **Already fixed:** the week's process is a Workflow, and the coordinator is its own Durable Object (the step requires both); the model's reading and checking stay in the week's Durable Object (my choice of 22 December).

**My co-founder's view, piece by piece:**

- **Our reviewer, in the Workflow.** It would keep this one where it is. The book decides by who owns the thing being approved (34.6), and a checked week is what the week's process produces. The move also takes the one consequential action, sending a week back, out of the model's reach: in step 18 the model called `send_back_week` and the door refused it without an approval, but now the model never has the tool. What it costs:
  - the step 18 tests where the model asks and sends move to the Workflow;
  - the worker's own level of approval (`request_approval`) has nothing left to approve in the slice, so only one of the step's two levels is in use.
- **The builder's answers, up to 2 days, in the Workflow.** It would keep the Workflow. Two things to know:
  - while no rule is admitted, an answer can't fill a field (an answer is applied as an admitted rule says), so today the wait gathers answers for our reviewer to read but fills nothing;
  - an answer or a paper that comes after the 2 days, while our reviewer is looking, changes the week, so the approval no longer matches and the week can't go back on it (the door's `APPROVAL_MISMATCH`). The build needs a rule for this, which my co-founder will ask me about when it gets there.
- **Web events, a Queue then a consumer.** It would keep this. The endpoint only checks the signature, queues the event and answers (34.3). The free plan's 10,000 Queue operations a day, about three for each event, are far more than one builder needs. A Queue delivers at least once, so the consumer drops an event ID it has already seen. The feed acts as itself, never as the builder: it gets its own member in the company, allowed only to import a week's export, and its own signing key. The company comes from the key that verified the signature, never from the event's body.
- **The schedule, every hour, once the export is in.** This is the same mechanism as the step's example with a different start: the step's example starts each company at a set time and then waits for the data. What follows from my choice:
  - A week starts when its export is imported, by the feed's consumer or by the builder's own upload. The hourly run starts any week that should have started but didn't, so a failed start is caught within the hour.
  - The first check can run before the builder's receipts are in, and the 2-day clock starts then. Each receipt sent later is read and checked again. That re-check costs less than a whole week's run, which my co-founder's unmeasured step 18 estimate put at US$0.01 to US$0.03.
  - The hourly run must never restart a week that has ended, for example one whose review expired: a second run is a person's choice.
  - This is the choice my co-founder questions most.

**After the challenge** (in a question dialog, 24 December):

- **I changed when a week starts.** It starts when the builder presses "I've sent everything" on their signed link or, if they never press it, at a set time. Either way, it starts only once the week's export is in.
- **Step 19 also builds the rest my spec gives it:** our reviewer's corrections, the spreadsheet file, and checks K4, K7 and K9 to K12.
- **My final choices** are in `venture/product/CLAUDE.md`, under "Where each job runs", as an architecture decision.

**My co-founder's defaults in that decision, mine to confirm:**

- **The fallback time:** the day after the week ends, at 06:00 in the builder's own time. That time is kept as an offset from UTC, not as a named time zone, because a named zone names a city, and my files never name one.
- **The Workflow's ID:** built from the company and the week, without colons.
- **The hourly check:** it reports a mismatch between the records and the Workflows, and fixes nothing.
- **When the week ends:** it ends on a rejection or when no review comes. A second run is a person's choice.

**Still to decide, when the build gets there** (my co-founder will ask them together, at the start of instruction 4):

- whether a builder's answer is *reported* or *confirmed* in the case file;
- the coordinator's budget (what it counts and how much), and who may flip the stop switch;
- the spreadsheet file: a new package or a small writer of our own;
- what an answer or a paper does when it comes while our reviewer is looking;
- whether a question can be opened again after our reviewer's correction (step 18's open choice).
