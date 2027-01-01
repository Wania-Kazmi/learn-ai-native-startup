# Step 13: Price It Before You Build

**Done when** *(Claude's draft, mine to confirm in my own words)*: `venture/toolkit/cost-model/` works out what one checked week costs Ledger Desk from parts that each carry a label (measured, quoted or guessed), and its tests pass, including one where a price below cost shows a negative contribution. `venture/docs/first-price.md` sets a first price per checked week from what at least five interviewees said they spend today, with their interview IDs. It shows Contribution I for one builder for one month, and names the line that matters most and the question that tests it.

## Where it stands (17 December 2026)

- I started early, as step 12 allows. I have no interviews yet, so there is no first price yet: `first-price.md` waits for five interviews.
- **Research** (14 December 2026): four researchers covered the book's method, today's prices, and what bookkeeping costs in Pakistan. For each topic, a second agent opened the sources again and corrected what didn't match. The last check failed on a network error, so my co-founder did its part. The main findings are below.
- **Drafted by my co-founder, for me to read, change and commit before any code:** `venture/toolkit/cost-model/SPEC.md`. It holds the breakdown of one job (instruction 2), the inputs with their labels, the rules, and the step's three tests (instruction 3).
- **The cost model is built** (17 December 2026): my co-founder wrote `model.test.ts` from my spec first and ran it against a `model.ts` that held only the types and my base-case numbers: 27 of 30 tests failed. Then it wrote the rules in `model.ts` until all 30 passed.
- **Reviewed, then fixed** (17 December 2026): four read-only reviewers checked the code against my spec, redid the arithmetic by hand, tried to break it, and checked the step and my privacy rules. My co-founder added tests (65 in all) and changed one: rule 10 now gives plain code's items a row too, because the spec says "each number the base case uses". Against the old `model.ts`, 19 of the 65 failed; after the fixes, all 65 pass. What changed, and what is mine to decide, is under "From the review" below.
- **What the base case shows** *(guessed inputs, so not yet a fact)*: one checked week of 20 payments costs Rs 1,521.44. The review is Rs 1,500.00 of it, WhatsApp messages Rs 12.44, model calls Rs 6.23 and runtime Rs 2.76. My problem statement says 30 to 90 payments a week, so a real week could cost more (item 8 below) *(the table was added 31 December 2026)*:

  | Payments a week | One checked week | A month of weekly jobs (52 ÷ 12) |
  | --- | --- | --- |
  | 20 (the base case) | Rs 1,521.44 | Rs 6,592.89 |
  | 30 | Rs 2,274.55 | Rs 9,856.39 |
  | 90 | Rs 6,793.25 | Rs 29,437.42 |

  The rows for 30 and 90 are my co-founder's arithmetic (item 8 below); `show.ts` prints only the first row.

- **What moves it most,** for 20 payments a week *(guessed inputs too)*: between half and double, the review minutes (or what an hour of review costs) move Contribution I by Rs 9,750 a month: halving them adds Rs 3,250, and doubling them takes away Rs 6,500. The next biggest cost, the rupee rate, moves it by Rs 139 between half and double: about Rs 46 better or Rs 93 worse. These swings are the same at any price *(reworded 31 December 2026: the old words gave the whole swing to each side)*. How far the number of jobs a month moves it depends on the price, so I run the table again at my first price. So far, the two review lines are the ones to test first.

## What my cost model needs, and from whom

From my interviews (I write my own questions; these are only what the model needs):

- how many payments a builder made last week, and how many had a receipt or a bill;
- what their bank gives them: a file to download, a PDF, or only the app;
- what keeping payment records costs them today: a clerk's time, an accountant's fee, their own hours. My first price comes from this, with interview IDs;
- how many payments they were unsure about later.

From my accountant:

- about how many minutes checking one week of a builder's payments would take, for a week of 20, 30 and 90 payments (an estimate, not a promise);
- whether they check every line or a sample. The review contract decides this later.
- *Not now:* what an hour of their time costs. We left fees open (`venture/docs/founders.md`), so that line stays guessed.

## What the research found

### The book's method

- One worker's cost has five lines: model calls for the work, model calls for learning, runtime, database and tools, and people's review. In the book's example, review is the biggest single line, and runtime is under a tenth ([32.3](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-model-is-the-biggest-bill/)).
- The method: describe the workload, count tokens in and out separately (items × calls × tokens per call), price each kind of work on its model, then add runtime, tools and review ([32.4](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/price-your-own-worker/)).
- Contribution I is revenue minus the variable cost of doing the work. Contribution II also takes off learning. Fixed costs stay out ([37.1](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/contribution-not-profit/)).
- Change one assumption at a time. The share of work a person reviews moves the contribution far more than the choice of model ([37.3](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/the-biggest-line-is-people/), not in this step's Learn first).
- Set the price from the customer's value, starting from what the work costs them today. A price floor (cost ÷ (1 − target margin)) only says how low I can't go ([37.6](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/a-fleet-and-its-price/)).
- Price per outcome or per deliverable, never by the hour, and plan on a services firm's margins, not software's ([The numbers and the risks](https://agentfactory.panaversity.org/from-skills-to-income/the-numbers-and-the-risks/)).
- Revenue counts only work the customer accepts ([37.4](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/pay-for-accepted-work/)).

### Prices, read 14 December 2026

- Claude: the prices in the spec, from [Anthropic's pricing page](https://platform.claude.com/docs/en/about-claude/pricing). The step 6 eval's prices are still current. An image costs (width ÷ 28) × (height ÷ 28) tokens, each rounded up ([vision](https://platform.claude.com/docs/en/build-with-claude/vision)), and counting tokens is free ([token counting](https://platform.claude.com/docs/en/build-with-claude/token-counting)). Thinking tokens are billed as output.
- Cloudflare: the Workers Paid plan costs at least $5 a month and includes allowances for Workers, Durable Objects, Workflows and Queues ([Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/)). R2 has a free tier of 10 GB-month ([R2 pricing](https://developers.cloudflare.com/r2/pricing/)). AI Gateway's core features are free, with no markup on the model's price ([AI Gateway pricing](https://developers.cloudflare.com/ai-gateway/reference/pricing/)).
- Neon: the Free plan costs nothing; Launch is pay as you go ([Neon pricing](https://neon.com/pricing)).
- WhatsApp: since 1 October 2026, a business number gets 1,000 free service messages a month, and utility messages are charged even inside the 24-hour window ([Meta's pricing docs](https://developers.facebook.com/docs/whatsapp/pricing/)). The academy's `docs/costs.md` still says replies inside the window are free. I could report that in an issue, with no personal details *(mine to decide)*.
- Dollars to rupees: PKR 276.4044, the State Bank of Pakistan's weighted average customer selling rate on 11 December 2026 ([SBP](https://www.sbp.org.pk/assets/document/weighted-average-customer-exchange-rates-11-Decemeber-2026.pdf); "Decemeber" is the bank's own spelling, and the link was checked).

### What bookkeeping costs in Pakistan (cross-checks only)

My price comes from what my interviewees spend, not from these.

- **Firms' published packages** *(vendors' claims)*: every one is monthly, and most are sized by transactions. None is weekly, and none is for builders. Examples: from Rs 5,000 a month for up to 100 transactions ([one firm](https://jais.pk/pricing/), which also lists full accounting at PKR 12,000 a month with no limit on transactions, read 31 December 2026), PKR 25,000 a month, or 5% of transaction volume, for a basic package ([another](https://conseric.pk/packages/)), and Rs 55,000 a month for up to 150 transactions ([a third](https://dmasconsultants.com/pk/pricing)).
- **Market estimates** *(sellers' websites, no sources)*: outsourced bookkeeping at Rs 8,000 to 25,000 a month, and a part-time visiting accountant at Rs 10,000 to 25,000 a month ([one site](https://sarmayakariguru.com/bookkeeping-services-small-business/), opened again on 31 December 2026).
- **Salaries:** an accountant averages Rs 53,231 a month, from about 1,200 reported salaries ([Indeed](https://pk.indeed.com/career/accountant/salaries)), and a senior accountant Rs 99,631 ([Indeed](https://pk.indeed.com/career/senior-accountant/salaries)). Job ads in 2026 offered site or project accountants Rs 50,000 to 80,000 a month, and qualified accountants PKR 150,000 to 180,000, or 150,000 to 300,000 *(links not kept, so nobody can check these again)*.
- **Not found anywhere:** what small house builders pay today to keep their payment records. Only my interviews can show that.
- **Tax, for my accountant to confirm, not for me to apply:** provincial sales tax on accounting services changed in July 2026, and the rates differ by province *(link not kept)*.

## From the review (17 December 2026)

### What my co-founder fixed in the code (my spec is unchanged)

- Bad input that crashed with a JavaScript error now gets an error that names it: a missing job, price list or kind of work, a long-prompt price written as `null`, and `prices.models` given as a list.
- Clearer errors: `"3" is not a number` for a number typed as text, "a bare number" where `{ value, label, source }` belongs, a kind with no name named by its place (`kinds[2]`), a kind with no model told to use `null` for plain code, and a source that only looks empty (a zero-width space from a copied page).
- Two kinds whose names differ only in capitals or spaces are refused, and so is one labelled number used in two places: it would be one number in the cost but two rows of the sensitivity table.
- `contribution` checks the cost it is given: a cost changed after `jobCost` worked it out is refused, instead of giving a wrong answer.
- The base case, the prices and the jobs per month are locked, so a what-if made from a shallow copy (`{ ...BASE_CASE }`) throws an error instead of quietly changing them. `structuredClone` still gives a copy I can change.
- A number too large to add up gets a named error. A month with 0 jobs shows 0, not −0.
- Rule 10's tests now check 13 rows against numbers changed by hand, one of each sort, not 3.
- Short explanations in `model.ts` for Contribution I, MTok (a million tokens), thinking tokens, template messages, low effort and learning.
- `show.ts` prints the cost lines and the sensitivity table at a price, so the base case's numbers above can be produced again: `node show.ts <price>`. *(1 January 2027: its first line now takes the number of payments from the base case. It was typed in.)*

### For me to decide *(my spec, so mine)*

1. **The measured tokens.** Step 6's Haiku run (10 December) was under the worker's instruction before 11 December. Today's prompt is a little longer, which adds under Rs 0.5 a job. Either add "under the instruction before 11 December 2026" to the source, or measure again on today's prompt and update the spec first.
2. **Rule 9 lists four kinds of bad input; the code refuses more**, each with a test: the ones above, plus plain code with tokens, a date that isn't a real day, and a long-prompt line of 0 or less. Add them to rule 9, marked default, or tell my co-founder which to drop.
3. **Slips the code still accepts, for example** *(more named 31 December 2026)*: a retry share of 10 typed for 10% (model calls become Rs 62.33 instead of Rs 6.23), a rupee rate of 0, an empty list of kinds of work (Rs 1,515.20, with no model calls), review minutes typed as hours, or 52 jobs a month. The spec doesn't forbid them. Add the ones I want refused to rule 9.
4. **Messages.** The base case charges 3 WhatsApp messages at $0.015 (Rs 12.44 a job), while their source says they cost nothing while I send them from my own phone. Say which case the base case prices. *(31 December 2026: the product sends no WhatsApp messages. Its sign-in codes and invitations go by email, so this line could be 0 or an email price.)*
5. **Small gaps:** the spreadsheet row's label is "—" (the code labels its one item guessed); Anthropic's long-prompt line (100,000 tokens) is a plain number in the spec's type, so it has no label or source and no sensitivity row; and the "Not in this version" line about my own minutes isn't marked default, though my co-founder drafted it.
6. **My own minutes per week** are left out of a job's cost. If my time on one week is worth more than the review's Rs 1,500, the line that matters most is hidden. Keep them out and say so beside Contribution I in `first-price.md`, add a fifth line, or show Contribution I both ways. Time myself on the first made-up week.
7. **"I commit this spec before any code exists"** is no longer quite true: the code exists, though not committed. If I commit the spec on its own first, the history shows spec, then tests and code, and the red runs above show the tests came first. I may reword that line. *(Done on 19 December 2026: the spec first (`8720a61`), then the code and tests (`dd0c08b`). The code already existed on my computer by then.)*
8. **How many payments a week is** *(added 31 December 2026)*. The base case has 20 payments a week, but my problem statement says 5 to 15 expenses a day, 30 to 90 a week. If the review time (3 minutes a payment) and the model calls both grow with the payments, while runtime and WhatsApp messages stay the same, a week costs Rs 1,521.44 at 20, Rs 2,274.55 at 30 and Rs 6,793.25 at 90. Say whether 20 means bank lines only, with cash left out, or change it.

## To do

- [x] Research (14 December 2026)
- [x] The breakdown of one job and the spec, drafted by my co-founder
- [x] Commit `SPEC.md` on its own, before the code (19 December 2026)
- [ ] Read `SPEC.md` and decide the review's suggestions above *(mine)*
- [x] `npm install` in `venture/toolkit/cost-model/`, the same three packages as step 3 *(my OK on 17 December 2026)*
- [x] My co-founder writes `model.test.ts` from the spec and shows the tests failing, then `model.ts` until they pass
- [x] A review of the code, and the fixes (65 tests pass)
- [ ] Read `model.ts` against `SPEC.md` *(mine)*
- [ ] After five interviews: `venture/docs/first-price.md`, with the price from interview IDs, Contribution I for one builder for one month, the sensitivity table, the line that matters most, and the question that tests it
- [ ] Talk it through: my co-founder plays a builder who thinks my price is too high *(mine)*
- [ ] Decision log, practice questions on my own (the step has 11, so I score out of 11), "Done when" in my own words, my reflection *(mine, later)*
- [x] My co-founder ran the end-of-step rounds with AI readers on 31 December 2026; the grades are under "Gilsdorf grades", for me to accept or change

## Gilsdorf grades *(mine, with evidence)*

*My co-founder's end-of-step review of 31 December 2026, for me to read and to accept or change. It ran with the review of steps 0 to 22 (`venture/docs/review-steps-00-21.md`). In each of three rounds, AI readers that could only read files graded this step, and my co-founder checked each finding against the files and fixed what was real. No person has graded it.*

| Area | Round 1 | Round 2 | Round 3 |
| --- | --- | --- | --- |
| Correctness | 8.4 | 9.0 | 9.2 |
| Safety and privacy | 9.6 | 9.6 | 9.6 |
| Clarity for a reader | 8.2 | 8.8 | 9.2 |

The last round, in the academy's words: correctness 9.2/10, safety 9.6/10, clarity 9.2/10. Each round graded the work as it stood when the round began, so what was fixed after round 3 isn't graded: the academy allows three rounds.

- **Correctness.** All six figures for 20, 30 and 90 payments were worked out again and are right, and every value in `SPEC.md`'s tables is the one in `model.ts`.
- **Safety.** The model holds published prices and labelled guesses only: no key, no name and no customer's figure.
- **Clarity.** The cost is one short table by number of payments, and what moves it most says which week it is for.
- **What held it below 9.5.** These notes didn't say how the two larger weeks were worked out: corrected after round 3. The review time is nearly the whole cost, and it stays a guess until I have my accountant's estimate or a timed week.

## Commands run

All on 17 December 2026, in `venture/toolkit/cost-model/`. None calls a model or costs money.

- `npm install`, with my OK: 39 packages, no known vulnerabilities (vitest 5.1.2, typescript 7.0.2, @types/node 26.6.12).
- `npm test` against `model.ts` with only the types and the base-case numbers: the type check passed, 27 of 30 tests failed, and the 3 label tests passed.
- `npm test` after the rules were written: the type check passed, and 30 of 30 tests passed.
- A one-line `node` script that printed the base case's cost lines and sensitivity rows (the numbers above).
- `npm test` with the review's tests, before `model.ts` changed: the type check passed, 19 of 65 tests failed and 46 passed.
- `npm test` after the fixes: the type check passed (including `show.ts`), and 65 of 65 tests passed.
- The review's edge cases, in a scratch script outside the repo: each now gives an error that names the input, or the answer intended.
- `node show.ts 2500`, at a made-up price only to run it: the same cost lines as above, and the cost rows' swings are the same at any price.
