# Foundation memo: one worker, three foundations

*Step 16. My co-founder drafted this on 21 December 2026 from my step 13 cost model and prices read that day, with lessons [32.3](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-model-is-the-biggest-bill/), [32.4](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/price-your-own-worker/) and [32.7](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/when-each-fits/). The numbers are its work. My choice, what it gives up and what would change it are mine to write.*

**In short** *(added 31 December 2026)***:** at my guesses a checked week costs about Rs 1,520 on any of the three, because the hour of review I guess for each week, at a guessed rate, is 98.7% of it (nobody has agreed to give that hour yet). The foundations differ by about Rs 1 a job, less than three seconds of review. So cost doesn't settle this. What is left is what Pi Durable and the Agents SDK did in the crash test (I didn't test Managed Agents), where builders' data may go, and how much I want to run myself. My choice is near the end, and isn't made yet (all estimated, except the crash test).

Every number says how we know it:

- **measured**: from a run or a test we watched;
- **priced from a run**: a run's measured tokens at published prices. The step calls this a foundation's measured cost, and the eval's report calls the same figure estimated, because it isn't read from a bill;
- **estimated**: worked out from guesses, or from published prices applied to guessed use;
- **published**: a price or fact on the seller's own page, read on 21 December 2026 unless another date is given.

## What a job costs on each foundation

A job is one checked week for one builder with three houses (estimated: step 13's base case, in `venture/toolkit/cost-model/`).

- It has 73 items of work that use a model, or 80.3 with step 13's 10% for retries (estimated).
- Step 13 counts items, not model calls. In step 6, categorizing one payment took two calls.
- The items use about 133,100 tokens in and 18,480 out (estimated). The numbers of items are guessed, and so are most token counts. Only categorizing a payment was measured, in step 6.
- *(Update, 31 December 2026: since I chose the slice on 22 December, code fills What for, Site and Category, never a model, so the 40 items for categorizing 20 payments and choosing 20 houses no longer use one. The week now has the worker's own model calls instead. The table keeps step 13's mix; step 18's fifty jobs will replace it.)*

In rupees, on Claude Haiku 5.5, my main model, at my base guesses:

| Line | Pi Durable | OpenAI Agents SDK | Claude Managed Agents | How we know |
| --- | ---: | ---: | ---: | --- |
| Model calls | 6.23 | 6.23 | 6.23 | estimated |
| Unified Billing's 5% fee | 0.31 | 0.31 | none: Anthropic bills it | estimated |
| Runtime | 0.35 | 0.13 | 1.48 + 0.02 | estimated |
| WhatsApp, 3 messages | 12.44 | 12.44 | 12.44 | estimated |
| My accountant's review, 60 minutes | 1,500.00 | 1,500.00 | 1,500.00 | estimated |
| **A job** | **1,519.33** | **1,519.11** | **1,520.17** | estimated |
| A builder a month (52 ÷ 12 jobs) | 6,583.78 | 6,582.82 | 6,587.41 | estimated |

*(Update, 22 December 2026: the MVP's channels are the page and a signed link, not WhatsApp ([scope.md](scope.md)), so the Rs 12.44 line and "the WhatsApp door" no longer apply. It was the same on all three, so the gaps don't change.)*

**Runtime.** The table prices runtime past Cloudflare's included monthly allowances.

- A pilot would be inside those allowances, and so would a hundred builders if nothing else uses them (estimated). Inside them, one more job adds nothing to Pi's or the SDK's runtime.
- Pi Durable's runtime pays for a Durable Object busy for about 4 minutes a job, about 10 rows written per item, and the Worker's requests and CPU time. Across my guesses, it's Rs 0.19 to Rs 0.68 a job (estimated).
- The SDK worker, as built, keeps everything in memory, so it writes no rows. Making it survive a crash would add storage like Pi's.
- Managed Agents charges $0.08 per session-hour while a session is running (published). About 4 minutes a job costs Rs 1.48, and Rs 0.74 to Rs 2.96 across my guesses (estimated).
  - Without async tools, a session waits idle, and isn't billed, while my own code runs a tool. With async tools, it can stay running and billed (published).
  - My own Worker would still run the tools and the WhatsApp door. Its requests and CPU time come to Rs 0.02 a job (estimated), and more if it needs a Durable Object to wait on the session.
- *(Added 31 December 2026.)* **The connector inside Claude and ChatGPT, my second face,** adds nothing to the gap between the foundations. The AI app's own model does the talking there, on the builder's account, and my tools are code that calls no model (`venture/product/docs/mcp-tools.md`). Each call costs my Worker's requests and the database, the same on all three (estimated, not priced here).

**The fee** comes from reaching the models through Unified Billing, which I chose on 20 December 2026. It doesn't come from Pi or the SDK.

**My economy model.** Pi Durable on DeepSeek V4.1 Flash costs Rs 17.17 a job in model calls and Rs 0.86 in fees, so Rs 1,530.81 a job and Rs 6,633.53 a builder a month (estimated, with Haiku's token counts).

**Step 13 said Rs 1,521.44 a job** (estimated). It guessed Rs 2.76 for runtime. This memo prices runtime from today's rates instead, and adds the fee.

**No contribution yet.** Contribution is what a customer pays minus what the job costs. My first price waits for five interviews (step 13), so this memo shows only what any price must cover.

Each line is rounded to the paisa, so a total can differ from the sum of its lines by Rs 0.01.

## Two gaps, on the same yardsticks

| Gap, at my base guesses (estimated) | A job | A builder a month | A hundred builders a month | Minutes of review a job |
| --- | --- | --- | --- | --- |
| Managed Agents over Pi Durable | Rs 0.84, or Rs 1.17 inside Cloudflare's allowances | Rs 3.63 to Rs 5.06 | about Rs 506 ($1.83), inside the allowances | 0.03 to 0.05 |
| DeepSeek V4.1 Flash over Haiku 5.5, on Pi Durable | Rs 11.48 | Rs 49.75 | about Rs 4,975 ($18.00) | 0.46 |

- Across my guesses of 1.5 to 6 seconds and 5 to 20 rows an item, Managed Agents is Rs 0.43 to Rs 2.65 a job dearer than Pi Durable inside Cloudflare's allowances. Past them, it runs from Rs 0.07 a job cheaper to Rs 2.32 dearer (estimated).
- At my base guesses, Managed Agents is Rs 1.06 a job dearer than the SDK. Pi Durable and the SDK differ only by Pi's rows: Rs 0.11 to Rs 0.44 a job past the allowances, and nothing inside them (estimated).
- None of these gaps counts my own time, on any foundation. Question 4 below lists what I'd run on each.

## The biggest line (32.3)

In the Pi Durable column, my accountant's review is 98.7% of a job's cost, WhatsApp 0.8% and model calls 0.4%. The fee and runtime are 0.02% each. On Managed Agents, runtime is 0.1% (all estimated).

One minute of review costs Rs 25.00, four times the whole Haiku model bill for a job (estimated).

## What each crash did

| Foundation | When the test killed it mid-run | How we know |
| --- | --- | --- |
| Pi Durable | It went on from where it stopped, and answered. The model was called 3 times, 2 of them before the kill. The question wasn't asked again, and the model got the tool's result once, so the crash cost one repeated model call. | measured: instruction 4's test, on recorded answers, 20 December 2026 |
| OpenAI Agents SDK | It lost the question: `{"status":"unknown"}`. The model was called twice, both times before the kill. The question, the tool's result and the conversation were all in memory, and the worker can't tell that the question was ever asked. | measured: the same test |
| Claude Managed Agents | Not tested, because I didn't build on it. Anthropic's overview says a session resumes cleanly after pauses and keeps its history on Anthropic's servers (published). I found nothing about crashes in the Managed Agents pages I read, though I read some of them only for data and billing. Lesson 32.2 says Anthropic recovers sessions. | not measured |

## The economy model's score

This waits for the live run of instruction 5. The run needs my five right answers, Unified Billing credits, my Cloudflare sign-in and my OK. It should cost about half a US cent (estimated).

| On the five golden questions | Pi, Haiku 5.5 | Pi, DeepSeek V4.1 Flash | SDK, Haiku 5.5 |
| --- | --- | --- | --- |
| Right answers, of 5 (measured) | | | |
| Runs with no answer (measured) | | | |
| Model calls and tokens a question (measured) | | | |
| Cost a question, and a right answer (priced from a run, without the 5% fee) | | | |

For Pi Durable and the SDK, the cost per job that the step asks to be measured is this table's cost per golden question: a spending question answered from the records.

- The week above stays estimated, because none of the golden questions reads a receipt, reads a message or categorizes a payment.
- What the run will show about the week is how many calls each worker needs for a question, and how many tokens go with each call.

## The four questions of 32.7

**1. How much would model choice save?**

- All three columns use Haiku 5.5 for every item, the cheapest of the Claude 5.5 models (published: Anthropic's pricing page, read on 19 December 2026).
- *(Corrected 31 December 2026: this said that no cheaper model had been priced.)* Today's numbers show a saving of about two rupees a job at most. My decision log of 20 December 2026 lists two models priced below Haiku 5.5: GLM 4.7 Flash ($0.06 in, $0.40 out) and Gemma 4 26B ($0.10, $0.30). With Haiku's token counts, GLM would save about Rs 2.08 a job with the fee, or Rs 9.02 ($0.03) a builder a month (estimated). Neither has been scored, so whether it is good enough isn't known. DeepSeek V4.1 Flash, the one I chose to score, adds $0.18 a builder a month (estimated).
- The gap between the foundations, on the same model, is $0.013 to $0.018 a builder a month (estimated). Prompt caching could lower every column, and isn't priced.
- Lesson 32.7's rule: with a saving of a few dollars a month and five workers, stay on Claude Managed Agents; with hundreds of workers, an open stack starts to pay for its engineering. The rule counts workers, and these figures are per builder.

**2. Does the quality hold on a cheaper model?** This waits for the score above. Lesson 32.7 warns that a cheaper model which gets more work rejected costs more in review than it saves in tokens. My economy model isn't cheaper per token: DeepSeek V4.1 Flash costs three times Haiku 5.5's price for tokens in, and 2.4 times for tokens out (published).

**3. Where may the data go?** Today the workers see made-up data only.

- **Lesson 32.7's rule** is to route data by kind:
  - public or made-up data to any model that passed my tests;
  - a client's business data only to providers named in the client's data agreement;
  - regulated or restricted data only to approved regions.

  The model is only one place data goes: conversations, the database, logs and the gateway each need an answer too.
- **On all three foundations:**
  - What the model reads goes with each call. For this week, that's the builders' messages and receipt photos. *(Since step 18 the model also gets the week's bank lines, and since step 19 its case file.)*
  - The database comes in later steps, the same on all three. Today the records are made up, in `venture/product/data/`.
- **Anthropic's terms for its API:**
  - By default, Anthropic deletes API inputs and outputs within 30 days, with exceptions such as calls flagged under its Usage Policy ([privacy center](https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-organization-s-data), 1 July 2026, published).
  - Zero data retention for the API is available by agreement with Anthropic ([zero data retention](https://platform.claude.com/docs/en/build-with-claude/zero-data-retention), published).
- **Pi Durable:**
  - Each conversation stays in its Durable Object on Cloudflare until my code deletes it.
  - My Haiku calls are paid through Unified Billing, where the gateway holds the credential to Anthropic ([Pi on Cloudflare](https://developers.cloudflare.com/agents/models/pi-ai/), published, read on 19 December 2026).
    - The pages I read don't say whether Anthropic's terms above, or an agreement of mine with Anthropic, cover calls made that way. That needs checking before any real builder's data is used.
    - The same page names a key of my own, stored on the gateway, as the other way to reach the models.
  - Each model call passes through AI Gateway, which logs prompts and replies by default ([AI Gateway logging](https://developers.cloudflare.com/ai-gateway/observability/logging/), published).
  - If my account's first gateway is made on or after 24 September 2026, the logs are kept for at most 7 days. If it was made before that, they're kept until deleted (published).
  - I can turn that logging off, or keep only the details of each call. Even with logging off, calls paid through Unified Billing, as all of mine are, are still logged, with their details but not their text (published).
  - DeepSeek runs on Workers AI. Its page marks it as hosted by Cloudflare and says zero data retention, without saying what that covers ([model page](https://developers.cloudflare.com/workers-ai/models/deepseek-v4.1-flash-1017/), published).
- **OpenAI Agents SDK:** the SDK worker is the same as Pi's, except that it keeps the conversation only in memory.
- **Claude Managed Agents, hosted by Anthropic (the kind priced here):**
  - Everything in a session is kept on Anthropic's servers until I delete it, rather than deleted after 30 days: what the builder sends, what the model reads and writes, and what my tools return ([sessions](https://platform.claude.com/docs/en/managed-agents/sessions), published).
  - Files uploaded through Anthropic's Files API, such as receipt photos sent that way, stay until I delete them separately ([session operations](https://platform.claude.com/docs/en/managed-agents/session-operations), published).
  - It isn't currently eligible for zero data retention. The pages name one exception: self-hosted Managed Agents under Legacy zero data retention, where I'd store that data myself (published).
  - My own code runs its custom tools (published), so the books my tools read stay in my own store, apart from what the tools return.
- **My rule for real builders' data:** *(mine)*

**4. How much do I want to run myself?**

- **Pi Durable**
  - *Who runs it:* I do: the harness, its version pins and its upgrades.
  - *What it gives me:* it went on after the kill without the question being asked again (measured), and it can use any model my gateway reaches, DeepSeek included.
  - *Risks and limits:* it's experimental and changes in minor releases. Pi 1.8 changed its stored data's format the first time it opened it, with no way back, so I move a worker to another Pi version only on a dev branch first (`venture/product/CLAUDE.md`).
- **OpenAI Agents SDK**
  - *Who runs it:* I do, and I'd build its recovery after a crash.
  - *What it gives me:* it can use any model my gateway reaches, through a bridge my co-founder wrote (`venture/product/src/sdk-model.ts`). The bridge sends the SDK's model calls through the same Cloudflare code as Pi's, so both workers use each model the same way.
  - *Risks and limits:* it lost the question in the crash test (measured).
    - The bridge carries text only today, so pictures would need building into it. That limit is the bridge's, not the SDK's own: my co-founder wrote the bridge instead of adding one more package (decision log, 20 December 2026), and nobody has checked whether that package would carry pictures.
- **Claude Managed Agents**
  - *Who runs it:* Anthropic runs the loop and the sessions. Lesson 32.2 says Anthropic runs and scales the servers, and recovers sessions. I'd still run my own Worker, which answers each session's tool calls and runs the WhatsApp door, perhaps with a Durable Object to wait on each session.
  - *What it gives me:* I don't run or upgrade a harness myself.
  - *Risks and limits:* it's in beta, and every call to it needs a dated beta header (published), so I'd keep up with its changes.
    - Anthropic's overview listed only Claude models for it when read on 19 December 2026 (published), and lesson 32.2 says hosted Managed Agents runs only Claude models. My main model is a Claude model. Two cheaper models were on my list of 20 December 2026 and neither has been scored, so what this limit costs is about Rs 2 a job at most, if their answers are good enough (estimated). *(Corrected 31 December 2026.)*
    - Its sessions are kept on Anthropic's servers until I delete them (published).

Lesson 32.7 says a team without the skill to run an open stack shouldn't take one on for a few dollars a month. For an open-source harness, it gives rules such as pinning versions, testing before an upgrade, and keeping the worker's knowledge outside the harness, in my own stores.

**How much I want to run myself, and whether I have the skill:** *(mine)*

## My choice

*(mine, written before my co-founder argues for the other side in instruction 8)*

**What my choice gives up:** *(mine)*

## What would change it

*(mine: the book's lab asks for one fact about cost, one about quality and one about data)*

## What these numbers assume or leave out

- **Each item uses under 3,000 tokens in,** as in step 13 (estimated). Running a week as one long conversation would cost more on every foundation, and Haiku 5.5 costs five times as much for a prompt over 100,000 tokens (published).
- **All three foundations are priced with the same tokens.** The Anthropic pages I read don't say what Managed Agents' harness adds to each call, or what its built-in caching saves.
  - Each 1,000 tokens more or fewer a call would move a job by Rs 2.22 to Rs 4.44 on Haiku 5.5, at 80.3 to 160.6 calls a job (estimated).
  - Reading 1,000 tokens a call from Anthropic's cache, instead of sending them fresh, would save about Rs 2.00 to Rs 4.00 a job, before the cost of writing the cache (estimated, at the published cache price).
  - Either one is more than the gap between the foundations at my base guesses.
- **Step 6 measured its tokens at low effort.** These workers set no reasoning level, so each model reasons at its default.
  - For Haiku 5.5, that's medium effort with thinking on ([effort](https://platform.claude.com/docs/en/build-with-claude/effort), published). For DeepSeek, it's high (published).
  - Both may write more than estimated, and the live run will show how much.
- **A receipt photo** is guessed at the same size for both models (estimated).
- **Fixed costs:** Cloudflare's Workers Paid plan is $5 a month for the whole account, if I need it (published). It isn't in step 13's model.
- **Not priced:**
  - the database, which is the same on every foundation;
  - AI Gateway's logs on Pi and the SDK, about 80 to 160 log entries a job, one for each model call (estimated);
  - my own hours, on any foundation: running and upgrading Pi or the SDK, building crash recovery into the SDK and pictures into its bridge, or building and running the Worker around Managed Agents and keeping up with its beta;
  - the time I spend on each week's job myself, which step 13 also leaves out.

## Prices, read on 21 December 2026

| What | Price (published) | Page, and its last update where shown |
| --- | --- | --- |
| Claude Haiku 5.5 | $0.10 in and $0.50 out per million tokens, for prompts up to 100,000 tokens; five times that above. Reading from the cache costs $0.01 per million tokens, and writing to it for 5 minutes $0.125 | Anthropic, [Pricing](https://platform.claude.com/docs/en/about-claude/pricing), no date shown |
| Claude Managed Agents | the model's token prices, plus $0.08 per session-hour while running | the same page |
| DeepSeek V4.1 Flash on Workers AI | $0.30 in and $1.20 out per million tokens | Cloudflare, [Workers AI pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/), 14 December 2026 |
| AI Gateway's Unified Billing | 5% on credits bought; the providers' prices with no markup | Cloudflare, [Unified Billing](https://developers.cloudflare.com/ai-gateway/features/unified-billing/), 11 December 2026 |
| Durable Objects, Paid plan | billed at 128 MB of memory, whatever it uses; 1 million requests, 400,000 GB-seconds (a GB-second is a GB of memory busy for one second) and 50 million rows written included each month; then $0.15 per million requests, $12.50 per million GB-seconds and $1.00 per million rows written | Cloudflare, [Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/), 11 December 2026 |
| Workers, Paid plan | at least $5 a month; 10 million requests and 30 million CPU milliseconds included each month; then $0.30 per million requests and $0.02 per million CPU milliseconds | Cloudflare, [Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/), 8 December 2026 |

Haiku 5.5's prices are the same as in step 13 (read 14 December 2026), and both models' prices are the same as in the eval (read 20 December 2026).

Two inputs come from step 13 and weren't read again:

- WhatsApp's $0.015 a message is estimated: it's second-hand, from a messaging vendor's blog and a news report of September 2026, read on 14 December 2026.
- Rs 276.4044 a US dollar was published by the State Bank of Pakistan for 11 December 2026.

## How the numbers were worked out

Lesson 32.4's method takes the work from the worker's real runs, prices each model's tokens, adds runtime, the database and tools, and human review, and subtracts the total from what the worker earns to find its contribution. This memo departs from it in three ways: most counts are step 13's guesses, not taken from real runs; the database isn't priced; and there's no contribution until I have a price. My co-founder ran the rest through the cost model's own `jobCost`, so the model calls, WhatsApp and review lines match step 13 to the paisa. The rates are the published prices above, 1.1 is step 13's estimated 10% for retries, and every other guess is marked where it appears.

- **Tokens a job:** for each kind of item, the items times the tokens per item, times 1.1, added up.
- **Model calls:** the tokens times the model's price, in rupees at Rs 276.4044 a US dollar.
- **The fee** is 5% of the model calls.
- **Busy time** is 80.3 items at 3 seconds of model time each (estimated, 1.5 to 6), which comes to 4.0 minutes a job.
- **Managed Agents' session** costs the busy time at $0.08 an hour.
- **Pi Durable's runtime,** past the allowances, adds up four parts:
  - the busy time at 128 MB (0.125 GB) of memory, at $12.50 per million GB-seconds;
  - 80.3 items at 10 rows written each (estimated, 5 to 20), at $1.00 per million rows;
  - 100 requests a job (estimated), at $0.30 per million for the Worker and $0.15 per million for the Durable Object;
  - 30 milliseconds of CPU time an item (estimated), at $0.02 per million milliseconds.
- **The SDK's runtime** is the same as Pi's, without the rows.
- **My Worker on Managed Agents** costs its 100 requests at the Worker's rate, and its CPU time.
- **WhatsApp and review** are step 13's lines.
