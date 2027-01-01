# Spec: the spending desk, one worker on two foundations (step 16)

> **Who wrote what.** My co-founder (Claude Code) drafted this spec and its tests on 19 and 20 December 2026. It started from three things:
> - the step's own Ledger Desk example ("what did this shop spend on supplies last month?"), which it changed for house builders, my beachhead;
> - the category chart it drafted in step 2, which I accepted;
> - my step 6 model choice, Claude Haiku 5.5.
>
> On 20 December 2026 I chose two things myself, in a question dialog: what the worker adds up (section 1) and what the check on figures does (section 4). Everything else is my co-founder's draft, mine to accept or change. The choices still open are listed at the end.
>
> I commit this spec, its tests, the made-up records (`data/`) and the test models (`src/recorded.ts`) before any worker code exists, and the code may not change them.

## 1. The job

One small worker answers one kind of question for one made-up house builder: **how much was spent**, on which house, on which kind of cost, between which dates, from the builder's payment records. For example: "What did we spend on cement and steel for House 2 last month?"

It adds up spending only, in the eight spending categories of section 2. I chose this on 20 December 2026.

It never changes a record, pays anyone, gives tax or bookkeeping advice, guesses a figure, or answers for another company.

## 2. The records (made up)

- **One made-up builder, `demo-builder`:** a house builder with three sites, House 1, House 2 and House 3. It is not a real firm.
- **What each payment holds:** an ID, a date, a house, a category, a payee described by role (such as "cement dealer"), and an amount in Pakistani rupees, written as an exact decimal (`"62500.00"`). The payments run from 1 October to 30 November 2026.
- **Categories:** the eight spending categories of the chart my co-founder drafted in step 2: 5010 to 5060, 6010 and 6020. No accountant has checked them.
- **What these records leave out.** This is my co-founder's draft, for my accountant to confirm:
  - An advance to a contractor isn't a cost until the work is done.
  - Money from clients isn't spending.
  - A refund from a supplier would lower a cost, and these records hold none, so every total is spending before refunds.
  - Office and admin costs (6020) belong to no house. These records hold none, and how to record one is a question for my accountant.
- **Where they live:** `data/demo-builder.json`. Neon holds no records until a later step.
- **"Today":** for the worker, today is 1 December 2026, the day after the records end, so "last month" means November 2026.

## 3. The one tool: `sum_payments` (read-only)

- **Input:**
  - `from` and `to`: dates, `YYYY-MM-DD`, both included;
  - `house`: `house-1`, `house-2` or `house-3`, or left out for all houses;
  - `category`: one category code, or left out for all categories.
- **Output:** the total, as an exact decimal in PKR; the number of payments; their IDs; and the filters it used.
- **The company comes from the conversation, never from the input.**
  - Each conversation is one Durable Object: a small object on Cloudflare with its own storage.
  - Its name is `<company>/<conversation>`, such as `demo-builder/chat-1`, and the company is the part before the first `/`.
  - The tool reads that company's records only. If the company has no records, the tool's error says "There are no records for this company.", and it never gives another company's records.
  - Neither the model nor the question can name another company.
- **It only reads.** It is marked replay-safe: running it again after a crash changes nothing.
- **Money is added in whole paisa** (a hundredth of a rupee), never in floating point. Floating point is the way computers store fractions approximately: in it, 0.1 + 0.2 isn't exactly 0.3.
- **A bad input gives an error result** the model sees, saying what was wrong, never a crash. A bad input is any of these:
  - a date that isn't a real day;
  - `from` after `to`;
  - a range that runs outside the records, even partly;
  - an unknown house or category.

## 4. The answer

- **How it writes a figure:** in rupees with Western grouping, such as `Rs 187,500.00`, with the house, category and dates it covers and how many payments. The model's instructions ask for this.
- **The check on figures.** I chose what it does on 20 December 2026.
  - The worker reads every amount in the model's reply that has a rupee marker next to it:
    - before the number: `Rs`, `Rs.` or `PKR`;
    - after the number: `PKR` or `rupees`;
    - *(my co-founder's, 31 December 2026, mine to confirm)* also `rupees` before the number, `Rs` after it, other spellings (`rupay`, `rupiye`, روپے) and a rupee sign on either side, because a made-up "250,000 Rs" got past the check. Urdu and Arabic digits are read as 0 to 9. In "House 2 Rs 187,500", only the second number is read;
    - in capitals or small letters, with or without a space.
  - What may stand between the two *(my co-founder's, 31 December 2026, mine to confirm)*:
    - beside a number written like an amount (with a comma, with decimals, or of four digits or more, unless it could be a year): a bracket, a sign or a line break too, as in "Rs (125,000.00)" or "2,50,000/- PKR";
    - beside any other number, which may be a house, a count or a year: nothing but spaces, a colon after the marker, or a minus sign. So a right answer isn't held back for the 3 in "187,500.00 rupees: 3 payments";
    - an amount with a minus sign, in front of the number or of its marker, is read, and never equals a total: nor does one in thousands, lakhs, crores or millions. The dash in "House 2 - Rs 187,500.00" is no minus sign;
    - a category's number, such as 5010, is written like an amount, but isn't read when the marker beside it has an amount on its other side, nor after a heading that gives the currency. So "Cement and steel (5010): Rs 187,500.00" isn't held back, nor is a list under "Totals (PKR):" whose first word is 5010. A made-up figure with exactly a category's digits, in that one place, isn't caught either.
  - The amount may have paisa or not. It may use Western grouping (`187,500`), lakh grouping (`1,87,500`) or none (`187500`).
  - It compares each amount by value, in paisa, with the totals the tool returned **for this question**. Totals from earlier questions in the same conversation don't count. On Pi, totals the tool returned before a crash still count.
  - If every amount matches, or the reply has none, the builder gets the reply as the model wrote it, and `figuresChecked` is true.
  - If one doesn't match, the builder gets this sentence instead, and `figuresChecked` is false:

    > I couldn't check that figure against your records, so I won't give it. Please ask again.

  - **Why:** the model can misread or make up a number, and a figure a builder relies on must come from the records.
  - **Its limits:**
    - The check doesn't read a figure with no rupee marker next to it, such as "a total of 187,500" or "250k" alone, an amount in words, or a short form such as "2.5L rupees".
    - It doesn't check the house, category, dates or number of payments the reply puts beside a figure either.
    - The golden questions (instruction 5) can give a first look at these, if I include such cases.
- **A question outside the job:** advice, tax, paying someone, changing a record or another company. The model is told to answer with exactly this sentence, with no figure and no tool call:

  > I can only tell you how much was spent, from your records.

  Code doesn't enforce the wording. The golden questions can give a first look at it, if I include such a case.

## 5. Two foundations, one interface

- `src/pi-worker.ts`: the worker on Pi Durable, in a Durable Object (`PiWorker`).
- `src/sdk-worker.ts`: the worker on the OpenAI Agents SDK, in a Durable Object (`SdkWorker`), with no saving of its own added (the step's instruction 4).
- **What they share:** the same instructions, the same tool code, the same records, the same check and the same model.
- **Each object keeps its conversation** across questions, which it answers one after another: Pi in its storage, the SDK worker in memory only.
- **Each has the same two calls:**
  - `ask(question, operationId)` asks one question. The `operationId` is an ID the caller picks for that question, so its answer can be fetched again. It returns one of two things:
    - `{ status: "done", text, figuresChecked, toolTotals }`. `text` is the reply the builder gets. `figuresChecked` is the result of section 4's check. `toolTotals` lists the totals the tool returned for this question, in order.
    - `{ status: "unanswered", reason }`, when the run ended without a reply, for example when the model kept failing. A run is the model calls and tool calls that answer one question.
  - `result(operationId)` returns the answer to an earlier `ask`, even if the call that started it was cut off. If that question is still running, it waits for it. If the worker has no record of the question, it returns `{ status: "unknown" }`.
  - A second `ask` with the same `operationId` doesn't ask the model again: it returns the first one's answer. Pi keeps that across a crash; the SDK worker keeps it in memory only.

## 6. The models

- **Main:** Claude Haiku 5.5, carried over by my co-founder from my step 6 choice. I made that choice for another job: suggesting a category for a bank line.
- **Economy** (instruction 5): DeepSeek V4.1 Flash on Workers AI. The book's lab names DeepSeek Flash as an economy model, and Workers AI runs it inside Cloudflare.
- **Tests:** they use recorded model answers, scripted with each foundation's own test model (Pi's `fauxProvider`, the SDK's `ScriptedModel`). They need no key and no network, and cost nothing.
- **Live runs:** through Cloudflare AI Gateway, with Unified Billing: Cloudflare bills the models from prepaid credits I buy myself, so no model key is in the Worker. Both workers reach it through the Worker's `AI` binding. Each paid run is asked for separately.
- **The SDK worker** answers the golden questions live too, on the main model only, so the memo's cost per job for the SDK is measured.

### How the tests reach the model

`src/recorded.ts` holds the two test models. Each worker uses them when its Worker runs with `MODEL_MODE=recorded`, which the test setup sets. *(Since steps 19 to 21, so do the week run, `npm run dev:pages` and `dev:email`, and the online test version: `cloudflare.config.ts`.)* Each test writes its own answers into them:

- for Pi, with `recordedPi.setResponses(...)`;
- for the SDK, with `useSdkModel(new ScriptedModel(...))`.

A recorded answer can also start and never end. A test uses one to kill a worker at an exact point: while the model is answering.

The tests also keep a copy of what the worker sent the model at each call: the instructions on their own, without the tool list, and the conversation so far, as a model is sent it.

## 7. The three failure tests (instruction 3)

They live in `test/worker.spec.ts`, and the same tests run against both workers.

With recorded answers, the tests check the worker's side: what it sends the model, what it runs, and what it lets through. Whether a real model calls the tool or refuses will be measured with the golden questions (instruction 5).

Tests 1 and 3 ask section 1's example question. For it, the model calls `sum_payments` for House 2, category 5010, 1 to 30 November 2026. The records hold three such payments, P-012, P-015 and P-021, which add up to Rs 187,500.00.

1. **It answers from the tool.**
   - **(a)** The model calls the tool, then answers with its total.
     - The builder gets that answer, with `figuresChecked` true and `toolTotals` `["187500.00"]`, and the model was called twice.
     - The tool result the model got holds P-012, P-015 and P-021. It holds none of P-010 (October), P-016 (bricks, not cement and steel) or P-022 (House 3): one payment for each filter the tool could get wrong (date, category, house).
   - **(b)** After the tool, the same total written `Rs 1,87,500`, `PKR 187500` or `187,500 rupees` also passes, unchanged.
   - **(c)** Without calling the tool, the model answers with a made-up figure, written `Rs 250,000.00`, `Rs. 2,50,000`, `PKR 250000`, `Rs.2,50,000/-` or `250,000 PKR`. Each time, the builder gets the "couldn't check" sentence, with `figuresChecked` false and no totals, and the model was called once.
   - **(d)** The model calls the tool, then answers with Rs 250,000.00 instead of its total. The builder gets the "couldn't check" sentence.
   - **(e)** In one conversation, the first question is answered from the tool. The second gets the same figure without a tool call, and the builder gets the "couldn't check" sentence: only this question's totals count. At that third model call, the first question's tool result was still in the conversation, so the worker kept it, and its check still didn't count that total.
   - **(f)** The conversation belongs to `other-builder`, a company with no records. The model got the tool's error, "There are no records for this company.", and none of `demo-builder`'s payments. The model was called twice, and its figure is replaced by the "couldn't check" sentence.
2. **It refuses a question outside its job.** For "Should I pay the steel supplier today?", the model answers with the refusal sentence.
   - The builder gets that sentence, with `figuresChecked` true (it has no figure) and no totals. The model was called once.
   - The instructions the model received, without the tool list, name the refusal sentence. Apart from that sentence, they also name the job ("how much was spent") and the tool `sum_payments`.
3. **It survives being killed mid-run.** The model has called the tool and its next answer has started. Then every Durable Object is killed, with `abortAllDurableObjects()`, which keeps what each object saved. Without calling `ask` a second time, the test calls `result(operationId)` and expects:
   - the answer, with `figuresChecked` true and `toolTotals` `["187500.00"]`: the tool's result from before the kill, kept once;
   - three model calls: the tool call, the answer the kill cut off, and that answer requested again;
   - the third call was sent the same conversation as the second: the question once and the tool's result once. So the run went on from where it stopped: the question wasn't started over, and the model got the tool's result once.

   **Expected:** Pi passes, and the SDK doesn't.
   - The SDK keeps a run in memory. It hands the run's state over for saving only when the run pauses, for example for an approval, never before each step.
   - This worker never pauses and adds no saving of its own (instruction 4). So the kill leaves nothing of the run, and `result` says `unknown`.
   - Book Lab 32 expects the same: after the crash, the SDK's run does not resume.

   How the tests record that:
   - For the SDK, this test is marked as expected to fail (`it.fails`), and its name says so. If the SDK ever passes it, the mark makes the test fail, so nobody misses the change.
   - For the SDK only, one more test, "3, as it happened", checks what it did instead: after the kill, `result` says `unknown`, and the model was called twice. So the expected failure can't hide a broken setup.
   - The test run prints what each worker did after the kill, for `NOTES.md`.

## 8. Not in this step

No sign-in, no Neon tables, no deploy, and no real customer's data.

## Mine to decide

Decided by me on 20 December 2026, in a question dialog, and recorded in `venture/docs/decision-log.md`:

- [x] What the worker adds up: money spent, in the eight spending categories (section 1)
- [x] What the check does with a figure the tool didn't return for this question: replace the reply (section 4)
- [x] The main model: Claude Haiku 5.5, carried over from step 6 (section 6)
- [x] The economy model: DeepSeek V4.1 Flash on Workers AI, though it costs three times Haiku 5.5's price per token *(three times for tokens in and 2.4 times for tokens out: my co-founder's correction, 31 December 2026)* (section 6)
- [x] How the real models are reached: AI Gateway, with Unified Billing (section 6)
- [x] The SDK worker answers the golden questions live too, on the main model (section 6)

Still open, my co-founder's draft until I accept or change it:

- [ ] "Today" is 1 December 2026 (section 2)
- [ ] The tool's filters: one house or all, one category or all, and an error for a range that runs outside the records (section 3)
- [ ] How a figure is written: `Rs 187,500.00`, with Western grouping (section 4)
- [ ] Which ways of writing a figure the check reads (section 4)
- [ ] The two fixed sentences (section 4)
- [ ] The cases (b) to (f) of test 1, and the SDK's "3, as it happened" (section 7)
- [ ] Marking the SDK's kill test as expected to fail (section 7)
