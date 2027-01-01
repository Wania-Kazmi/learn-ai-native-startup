# Spec: what one checked week costs

Ledger Desk's first offer is one week of checked payment records for one small house builder. The builder sends a bank export, receipt photos and the messages that matter. Ledger Desk sends back one spreadsheet with two tabs, checked payments and questions, and my accountant checks it. This module works out what that one job costs Ledger Desk, line by line, and the contribution at a given price.

*(31 December 2026, my co-founder's note: who checks a customer's week is still open. My accountant has agreed to review the rules, not every customer's week (`venture/docs/founders.md`, version 2). Where this spec says my accountant checks a week, read "whoever reviews it".)*

> **Who wrote what.** My co-founder (Claude Code) drafted this spec on 17 December 2026 from two decisions of mine: one job is one checked week (`venture/docs/plan.md`), and the worker runs on Claude Haiku 5.5 (my step 6 choice, `venture/toolkit/tiny-worker/eval-report.md`). Everything marked *default* is my co-founder's suggestion, mine to confirm or change. Every number marked guessed waits for my interviews or my accountant. I commit this spec before any code exists, and the code may not change it.

## Labels

Every input carries one label and a source:

- **measured**: from my own runs, such as the step 6 eval;
- **quoted**: said or published by someone else: an interviewee, my accountant, or a seller's price page, with the date I read it;
- **guessed**: an estimate, mine or my co-founder's, until something better replaces it.

## What it takes and returns *(default)*

```ts
type Label = "measured" | "quoted" | "guessed";
interface Input { value: number; label: Label; source: string }

interface KindOfWork {
  name: string;                 // for example "categorize a payment"
  itemsPerJob: Input;           // how many of these in one week
  model: string | null;         // a model id, or null for plain code
  tokensInPerItem?: Input;      // only when model is not null
  tokensOutPerItem?: Input;     // thinking tokens are billed as output, so they count here
}

interface JobInputs {
  kinds: KindOfWork[];
  retryShare: Input;            // extra model calls from retries and failed calls, as a share (0.1 is 10%)
  runtimeUsdPerJob: Input;      // Cloudflare usage that one more job adds
  messagesPerJob: Input;        // WhatsApp template messages Ledger Desk sends in one job
  reviewMinutesPerJob: Input;   // my accountant's minutes to check one week
  reviewerPkrPerHour: Input;    // what an hour of review costs
}

interface Prices {
  readOn: string;               // the date the prices were read, such as "2026-12-14"
  models: Record<string, { inUsdPerMTok: Input; outUsdPerMTok: Input; longPrompt?: { overInputTokens: number; inUsdPerMTok: Input; outUsdPerMTok: Input } }>;
  whatsappUsdPerMessage: Input;
  pkrPerUsd: Input;
}

jobCost(inputs: JobInputs, prices: Prices): JobCost          // every line in rupees
contribution(pricePkrPerJob: number, jobsPerMonth: Input, cost: JobCost): Contribution
sensitivity(inputs: JobInputs, prices: Prices, pricePkrPerJob: number, jobsPerMonth: Input): SensitivityRow[]
```

## The rules

1. **A kind of work that uses a model** costs items × (tokens in × input price + tokens out × output price) ÷ 1,000,000 dollars, times (1 + retry share).
2. **A kind of work in plain code** costs nothing per item. What it uses of Cloudflare is in the runtime line.
3. **Long prompts.** Haiku 5.5 charges a higher price on the whole call when one call has more than 100,000 input tokens. A kind whose tokens in per item are over that line uses the long-prompt prices on all its tokens. Anthropic draws the line per call, and an item may take two calls, so this rule errs towards a higher cost.
4. **The four lines of one job:** model calls (the sum over the kinds), runtime, messaging (messages × price per message) and review (minutes ÷ 60 × the reviewer's cost per hour). Dollar lines turn into rupees at `pkrPerUsd`.
5. **Cost per job** is the sum of the four lines, in rupees. Only what is shown is rounded, never what is added up.
6. **Contribution I per job** is the price minus the cost per job. Per month, it is that times the jobs per month.
7. **Fixed costs stay out:** the $5 a month Workers plan, a Neon plan, and my time building. Contribution I counts only what one more job costs (book lesson 37.1).
8. **Learning stays out:** it belongs to Contribution II, later.
9. **Bad input** throws an error that names the input: a negative number, a label that isn't one of the three, an empty source, or a model with no price.
10. **Sensitivity:** for each number the base case uses, from the inputs and the prices, Contribution I per month with that number at half and at double, everything else unchanged.

## One week, base case

One builder with three houses under way. Where an answer will come from my interviews or my accountant, the number is guessed until then.

| Kind of work | Items a week | Model or code | Tokens in / out per item | Label and source |
| --- | --- | --- | --- | --- |
| Read the bank export | 1 file | Code: a CSV or Excel file *(default)* | — | Guessed: ask interviewees what their bank gives them |
| Read a receipt photo | 15 | Haiku 5.5 | 2,600 / 300 | Guessed. About 1,600 of the tokens in are the photo, by Anthropic's formula (width ÷ 28 × height ÷ 28, each rounded up) for a photo of about 960 × 1,280 pixels. Token counting is free, so this can be measured on a made-up receipt |
| Read a message that matters | 10 | Haiku 5.5 | 800 / 150 | Guessed |
| Match each bank line to its papers | 20 | Code: step 3's `matchBankLine` | — | Items guessed |
| Categorize a payment | 20 | Haiku 5.5 | 1,580 / 220 | Tokens measured: step 6, 15 made-up bank lines on 10 December 2026, two calls a line at low effort. The prompt grows as my accountant approves rules, so I measure again then. Items guessed: ask interviewees how many payments they made last week |
| Choose the house, and business or personal | 20 | Haiku 5.5 | 1,580 / 220 | Guessed: the same size as categorizing |
| Write a question for the builder | 4 (one in five payments) | Haiku 5.5 | 1,500 / 300 | Guessed |
| Read the builder's answer and update the line | 4 | Haiku 5.5 | 1,200 / 200 | Guessed |
| Build the spreadsheet and check its totals against the bank export | 1 | Code | — | — |

| Input | Value | Label and source |
| --- | --- | --- |
| Retry share | 10% | Guessed |
| Runtime per job | $0.01 | Guessed. At pilot size, Cloudflare's included allowances cover the usage, so one more job adds almost nothing |
| WhatsApp messages Ledger Desk sends per job | 3: asking for the records, a reminder, the finished week | Guessed. While I sell this as a service from my own phone, they cost nothing |
| My accountant's minutes to check one week | 60 | Guessed: ask my accountant |
| What an hour of review costs | Rs 1,500 | Guessed. Two 2026 job ads for qualified accountants offered PKR 150,000 to 180,000 and PKR 150,000 to 300,000 a month (links not kept): about Rs 870 to 1,730 an hour at 173 hours a month, before employer costs. My accountant and I left fees open (`venture/docs/founders.md`), so it stays a guess |
| Jobs per month for one builder | 4.33 (52 weeks ÷ 12) | Guessed: a builder who buys every week |
| Rupees per dollar | 276.4044 | Quoted: State Bank of Pakistan, weighted average customer selling rate, 11 December 2026 |

## Prices, read 14 December 2026

| Price | Value | Label and source |
| --- | --- | --- |
| Claude Haiku 5.5, prompts up to 100,000 tokens | $0.10 in, $0.50 out per million tokens | Quoted: Anthropic's pricing page |
| Claude Haiku 5.5, prompts over 100,000 tokens | $0.50 in, $2.50 out | Quoted: same page |
| Claude Sonnet 5.5 | $2 in, $10 out | Quoted: same page. Not in the base case: it's there so a kind of work can move to another model |
| Claude Opus 5.5 | $4 in, $20 out | Quoted: same page. Not in the base case, as above |
| A WhatsApp utility message to a Pakistani number | $0.015 | Quoted, second-hand: a messaging vendor's blog (3 September 2026) and a news report (15 September 2026), links not kept. Meta's own rate card wasn't readable |

## The three tests I want *(the step's three, mine to confirm)*

1. **A job's cost is the sum of its parts.** Model calls, runtime, messaging and review add up to the cost per job, and the model-calls line is the sum over the kinds.
2. **A price below cost shows a negative contribution.** At a price one rupee below the cost per job, Contribution I is −1 per job and −1 × jobs per month per month.
3. **Changing one assumption changes only what it should.** Doubling the review minutes doubles the review line and leaves the other three alone. Doubling one kind's items changes only that kind's cost.

*Also (default):* every input has one of the three labels and a source, the prices carry the date they were read, and bad input throws an error that names it.

## Not in this version

- **The first price.** It comes from what interviewees spend today, in `venture/docs/first-price.md`, after five interviews.
- **My own minutes per week** while I sell this as a service: `venture/docs/plan.md` tracks them. They are my capacity, not cash, for now.
- Contribution II (learning), fixed costs, taxes, bank fees on dollar bills, voice notes, a PDF bank statement read by a model, prompt caching, the Batch API discount, an acceptance rate (book lesson 37.4) and a price floor (lesson 37.6).
