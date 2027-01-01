// Ledger Desk's cost model (step 13): what one checked week costs, line by line, and
// Contribution I at a given price. Contribution I is the price minus what one more job costs.
// SPEC.md is the contract, and model.test.ts comes from it.
// Every input carries a label (measured, quoted or guessed) and a source.
// Nothing here calls a model or costs money: it is arithmetic on labelled numbers.

// ---------- What it takes and returns (SPEC.md) ----------

export type Label = "measured" | "quoted" | "guessed";

export interface Input {
  value: number;
  label: Label;
  source: string;
}

export interface KindOfWork {
  name: string; // for example "Categorize a payment"
  itemsPerJob: Input; // how many of these in one week
  model: string | null; // a model id, or null for plain code
  tokensInPerItem?: Input; // only when model is not null
  tokensOutPerItem?: Input; // thinking tokens (notes the model writes for itself before it answers) are billed as output, so they count here
}

export interface JobInputs {
  kinds: KindOfWork[];
  retryShare: Input; // extra model calls from retries and failed calls, as a share (0.1 is 10%)
  runtimeUsdPerJob: Input; // Cloudflare usage that one more job adds
  // WhatsApp template messages Ledger Desk sends in one job. A template is a message format Meta
  // approves in advance; a business must use one to write first, or after 24 hours of silence.
  messagesPerJob: Input;
  reviewMinutesPerJob: Input; // our reviewer's minutes to check one week (who that is, is still open: SPEC.md)
  reviewerPkrPerHour: Input; // what an hour of review costs
}

// A model's prices in dollars per million tokens (MTok): one for tokens in, one for tokens out.
export interface ModelPrice {
  inUsdPerMTok: Input;
  outUsdPerMTok: Input;
  longPrompt?: { overInputTokens: number; inUsdPerMTok: Input; outUsdPerMTok: Input };
}

export interface Prices {
  readOn: string; // the date the prices were read, such as "2026-12-14"
  models: Record<string, ModelPrice>;
  whatsappUsdPerMessage: Input;
  pkrPerUsd: Input;
}

// What one job costs, in rupees. Nothing in it is rounded (rule 5).
export interface JobCost {
  kinds: { name: string; model: string | null; pkr: number }[]; // the model-calls line, kind by kind
  lines: { modelCalls: number; runtime: number; messaging: number; review: number }; // the four lines (rule 4)
  totalPkr: number; // the cost per job: the four lines added up
}

// Contribution I at one price, in rupees (rule 6).
export interface Contribution {
  pricePkrPerJob: number;
  costPkrPerJob: number;
  perJobPkr: number; // the price minus the cost per job
  jobsPerMonth: number;
  perMonthPkr: number; // per job, times the jobs per month
}

// One row of the sensitivity table (rule 10): Contribution I per month, in rupees,
// with one number at half, as it is, and at double, everything else unchanged.
export interface SensitivityRow {
  input: string; // the number's name, as an error would name it
  label: Label;
  source: string;
  value: number; // its value in the base case
  atHalf: number;
  atBase: number;
  atDouble: number;
  swing: number; // how far it moves Contribution I: atDouble minus atHalf, without the sign
}

// Locks an object and everything inside it, so a what-if made from a shallow copy, such as
// { ...BASE_CASE }, throws an error instead of quietly changing the base case for every later
// use. structuredClone(BASE_CASE) gives a full copy that can be changed.
function deepFreeze<T>(value: T): T {
  if (typeof value === "object" && value !== null) {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

// ---------- The prices, in one place, with the date they were read ----------

const PRICING_PAGE = "Anthropic's pricing page (platform.claude.com/docs/en/about-claude/pricing)";

export const PRICES = deepFreeze<Prices>({
  readOn: "2026-12-14",
  models: {
    "claude-haiku-5-5": {
      inUsdPerMTok: { value: 0.1, label: "quoted", source: `${PRICING_PAGE}, prompts up to 100,000 tokens` },
      outUsdPerMTok: { value: 0.5, label: "quoted", source: `${PRICING_PAGE}, prompts up to 100,000 tokens` },
      longPrompt: {
        overInputTokens: 100_000, // Anthropic's line: more than 100,000 input tokens in one call
        inUsdPerMTok: { value: 0.5, label: "quoted", source: `${PRICING_PAGE}, prompts over 100,000 tokens` },
        outUsdPerMTok: { value: 2.5, label: "quoted", source: `${PRICING_PAGE}, prompts over 100,000 tokens` },
      },
    },
    // Sonnet and Opus are not in the base case: they are here so a kind of work can move to another model.
    "claude-sonnet-5-5": {
      inUsdPerMTok: { value: 2, label: "quoted", source: PRICING_PAGE },
      outUsdPerMTok: { value: 10, label: "quoted", source: PRICING_PAGE },
    },
    "claude-opus-5-5": {
      inUsdPerMTok: { value: 4, label: "quoted", source: PRICING_PAGE },
      outUsdPerMTok: { value: 20, label: "quoted", source: PRICING_PAGE },
    },
  },
  whatsappUsdPerMessage: {
    value: 0.015,
    label: "quoted",
    source:
      "A WhatsApp utility message to a Pakistani number. Second-hand: a messaging vendor's blog (3 September 2026) and a news report (15 September 2026), links not kept, so it can't be checked again; Meta's own rate card wasn't readable",
  },
  pkrPerUsd: {
    value: 276.4044,
    label: "quoted",
    source: "State Bank of Pakistan, weighted average customer selling rate, 11 December 2026",
  },
});

// ---------- One week for one builder: the base case (SPEC.md, "One week, base case") ----------
// One builder with three houses under way. Where an answer will come from my interviews or
// my accountant, the number is guessed until then.

const HAIKU = "claude-haiku-5-5"; // my step 6 choice: the worker's MODEL in venture/toolkit/tiny-worker/src/loop.ts
const GUESS = "My co-founder's guess (SPEC.md base case)";
// "Low effort" is the step 6 worker's setting (effort "low" in loop.ts): the model thinks less
// before it answers, so it uses fewer tokens.
const STEP_6 =
  "Step 6 eval, venture/toolkit/tiny-worker/eval-report.md: 15 made-up bank lines on 10 December 2026, two calls a line at low effort. The prompt grows as my accountant approves rules, so I measure again then";
const LIKE_CATEGORIZING = "Guessed: the same size as categorizing (SPEC.md base case)";

export const BASE_CASE = deepFreeze<JobInputs>({
  kinds: [
    {
      name: "Read the bank export",
      itemsPerJob: {
        value: 1,
        label: "guessed",
        source: "One file a week, a CSV or Excel file read by code (default). Ask interviewees what their bank gives them",
      },
      model: null,
    },
    {
      name: "Read a receipt photo",
      itemsPerJob: { value: 15, label: "guessed", source: `${GUESS}. Ask interviewees how many payments last week had a receipt or a bill` },
      model: HAIKU,
      tokensInPerItem: {
        value: 2_600,
        label: "guessed",
        source:
          "About 1,600 of these are the photo, by Anthropic's formula (width ÷ 28 × height ÷ 28, each rounded up) for a photo of about 960 × 1,280 pixels. Token counting is free, so this can be measured on a made-up receipt",
      },
      tokensOutPerItem: { value: 300, label: "guessed", source: GUESS },
    },
    {
      name: "Read a message that matters",
      itemsPerJob: { value: 10, label: "guessed", source: GUESS },
      model: HAIKU,
      tokensInPerItem: { value: 800, label: "guessed", source: GUESS },
      tokensOutPerItem: { value: 150, label: "guessed", source: GUESS },
    },
    {
      name: "Match each bank line to its papers",
      itemsPerJob: { value: 20, label: "guessed", source: `${GUESS}: one bank line for each payment. Plain code: step 3's matchBankLine` },
      model: null,
    },
    {
      name: "Categorize a payment",
      itemsPerJob: { value: 20, label: "guessed", source: `${GUESS}. Ask interviewees how many payments they made last week` },
      model: HAIKU,
      tokensInPerItem: { value: 1_580, label: "measured", source: STEP_6 },
      tokensOutPerItem: { value: 220, label: "measured", source: STEP_6 },
    },
    {
      name: "Choose the house, and business or personal",
      itemsPerJob: { value: 20, label: "guessed", source: `${GUESS}: one for each payment` },
      model: HAIKU,
      tokensInPerItem: { value: 1_580, label: "guessed", source: LIKE_CATEGORIZING },
      tokensOutPerItem: { value: 220, label: "guessed", source: LIKE_CATEGORIZING },
    },
    {
      name: "Write a question for the builder",
      itemsPerJob: { value: 4, label: "guessed", source: `${GUESS}: one in five payments` },
      model: HAIKU,
      tokensInPerItem: { value: 1_500, label: "guessed", source: GUESS },
      tokensOutPerItem: { value: 300, label: "guessed", source: GUESS },
    },
    {
      name: "Read the builder's answer and update the line",
      itemsPerJob: { value: 4, label: "guessed", source: `${GUESS}: one answer for each question` },
      model: HAIKU,
      tokensInPerItem: { value: 1_200, label: "guessed", source: GUESS },
      tokensOutPerItem: { value: 200, label: "guessed", source: GUESS },
    },
    {
      name: "Build the spreadsheet and check its totals against the bank export",
      itemsPerJob: {
        value: 1,
        label: "guessed",
        source: "One spreadsheet a week, as the offer says (venture/docs/plan.md). Plain code, so the number adds no cost",
      },
      model: null,
    },
  ],
  retryShare: { value: 0.1, label: "guessed", source: GUESS },
  runtimeUsdPerJob: {
    value: 0.01,
    label: "guessed",
    source: "At pilot size, Cloudflare's included allowances cover the usage, so one more job adds almost nothing",
  },
  messagesPerJob: {
    value: 3,
    label: "guessed",
    source: "Asking for the records, a reminder, the finished week. While I sell this as a service from my own phone, they cost nothing",
  },
  reviewMinutesPerJob: { value: 60, label: "guessed", source: `${GUESS}. Ask my accountant` },
  reviewerPkrPerHour: {
    value: 1_500,
    label: "guessed",
    source:
      "Two 2026 job ads for qualified accountants offered PKR 150,000 to 180,000 and PKR 150,000 to 300,000 a month (links not kept): about Rs 870 to 1,730 an hour at 173 hours a month, before employer costs. My accountant and I left fees open (venture/docs/founders.md), so it stays a guess",
  },
});

export const JOBS_PER_MONTH = deepFreeze<Input>({
  value: 52 / 12,
  label: "guessed",
  source: "A builder who buys every week: 52 weeks ÷ 12 months",
});

// ---------- The rules (SPEC.md, "The rules") ----------

// How errors and sensitivity rows name a number: kinds["Read a receipt photo"].itemsPerJob,
// prices.models["claude-haiku-5-5"].inUsdPerMTok, reviewMinutesPerJob and so on.
const kindName = (kind: { name: string }): string => `kinds[${JSON.stringify(kind.name)}]`;
const modelName = (model: string): string => `prices.models[${JSON.stringify(model)}]`;

const LABELS: readonly string[] = ["measured", "quoted", "guessed"];

// Text with nothing to read in it: only spaces, or characters web pages hide in copied text,
// such as a zero-width space.
const isBlank = (text: string): boolean => text.replace(/[\s\p{Cf}]/gu, "") === "";

// An object: not nothing, a number, text or a list.
const isObject = (value: unknown): boolean => typeof value === "object" && value !== null && !Array.isArray(value);

// A value as an error shows it. Text is shown in quotes, so "3" can't pass for 3.
function show(value: unknown): string {
  if (Array.isArray(value)) return "a list";
  if (typeof value === "string") return JSON.stringify(value);
  if (typeof value === "object" && value !== null) return "an object";
  return String(value);
}

// Throws an error that names the input unless it is an object.
function checkObject(name: string, value: unknown, what: string): void {
  if (value === undefined || value === null) throw new Error(`Bad input ${name}: it is missing`);
  if (!isObject(value)) throw new Error(`Bad input ${name}: ${show(value)} is not ${what}`);
}

// Rule 9: bad input throws an error that names the input. This checks one labelled number:
// { value, label, source }, with a value of 0 or more. Rule 9 names four kinds of bad input;
// the code refuses a few more, and model.test.ts tests each one.
function checkInput(name: string, input: unknown): Input {
  if (input === undefined || input === null) throw new Error(`Bad input ${name}: it is missing`);
  if (typeof input === "number") throw new Error(`Bad input ${name}: a bare number (${input}); give it as { value, label, source }`);
  if (!isObject(input)) throw new Error(`Bad input ${name}: ${show(input)} is not { value, label, source }`);
  const { value, label, source } = input as Record<string, unknown>;
  if (value === undefined) throw new Error(`Bad input ${name}: it has no value`);
  if (typeof value !== "number") throw new Error(`Bad input ${name}: ${show(value)} is not a number`);
  if (!Number.isFinite(value)) throw new Error(`Bad input ${name}: ${value} is not a number it can add up`);
  if (value < 0) throw new Error(`Bad input ${name}: ${value} is negative`);
  if (typeof label !== "string" || !LABELS.includes(label)) {
    throw new Error(`Bad input ${name}: the label ${show(label)} is not measured, quoted or guessed`);
  }
  if (typeof source !== "string" || isBlank(source)) throw new Error(`Bad input ${name}: the source is empty`);
  return input as Input;
}

// Checks one labelled number, and that no other place uses the same one. A number shared by
// two places would be one number in the cost but two rows of the sensitivity table, each
// showing only part of its effect, so each place needs its own.
function checkOnce(name: string, input: unknown, seen: Map<object, string>): void {
  const checked = checkInput(name, input);
  const other = seen.get(checked);
  if (other !== undefined) {
    throw new Error(`Bad input ${name}: it is the same labelled number as ${other}; give each place its own { value, label, source }`);
  }
  seen.set(checked, name);
}

// Rule 9 for the prices, and the date they were read (a real day, written as 2026-12-14).
// The date isn't compared with today, so the model gives the same answer on any day.
function checkPrices(prices: Prices, seen: Map<object, string>): void {
  checkObject("prices", prices, "a set of prices");
  const readOn: unknown = prices.readOn;
  const date = new Date(`${String(readOn)}T00:00:00Z`);
  if (typeof readOn !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(readOn) || Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== readOn) {
    throw new Error(`Bad input prices.readOn: ${show(readOn)} is not the date the prices were read, such as "2026-12-14"`);
  }
  checkObject("prices.models", prices.models, 'a set of prices by model id, such as { "claude-haiku-5-5": … }');
  for (const [model, price] of Object.entries(prices.models)) {
    const at = modelName(model);
    checkObject(at, price, "a model's prices");
    checkOnce(`${at}.inUsdPerMTok`, price.inUsdPerMTok, seen);
    checkOnce(`${at}.outUsdPerMTok`, price.outUsdPerMTok, seen);
    const long: unknown = price.longPrompt;
    if (long === undefined) continue;
    if (!isObject(long)) throw new Error(`Bad input ${at}.longPrompt: ${show(long)} is not a long-prompt price; leave it out when the model has none`);
    const over: unknown = price.longPrompt?.overInputTokens;
    if (typeof over !== "number" || !Number.isFinite(over) || over <= 0) {
      throw new Error(`Bad input ${at}.longPrompt.overInputTokens: ${show(over)} is not a positive number`);
    }
    checkOnce(`${at}.longPrompt.inUsdPerMTok`, price.longPrompt?.inUsdPerMTok, seen);
    checkOnce(`${at}.longPrompt.outUsdPerMTok`, price.longPrompt?.outUsdPerMTok, seen);
  }
  checkOnce("prices.whatsappUsdPerMessage", prices.whatsappUsdPerMessage, seen);
  checkOnce("prices.pkrPerUsd", prices.pkrPerUsd, seen);
}

// Rule 9 for one job's inputs: every number, and a price for every model a kind of work runs on.
function checkJob(inputs: JobInputs, prices: Prices, seen: Map<object, string>): void {
  checkObject("inputs", inputs, "a job's inputs");
  if (!Array.isArray(inputs.kinds)) throw new Error("Bad input kinds: it is not a list of kinds of work");
  const models = new Set(Object.keys(prices.models)); // the models checkPrices checked, and no others
  const names = new Map<string, string>(); // each name, written plainly, and how it was first written
  // A loop by place in the list, so a gap in the list is caught too.
  for (let i = 0; i < inputs.kinds.length; i++) {
    const kind = inputs.kinds[i];
    checkObject(`kinds[${i}]`, kind, "a kind of work");
    if (typeof kind.name !== "string" || isBlank(kind.name)) throw new Error(`Bad input kinds[${i}]: it has no name`);
    const at = kindName(kind);
    const plain = kind.name.replace(/[\s\p{Cf}]+/gu, " ").trim().toLowerCase();
    const first = names.get(plain);
    if (first !== undefined) throw new Error(`Bad input ${at}: it has the same name as kinds[${JSON.stringify(first)}]`);
    names.set(plain, kind.name);
    checkOnce(`${at}.itemsPerJob`, kind.itemsPerJob, seen);
    const model: unknown = kind.model;
    if (model === undefined) throw new Error(`Bad input ${at}.model: it is missing; use null for plain code`);
    if (model === null) {
      if (kind.tokensInPerItem !== undefined || kind.tokensOutPerItem !== undefined) {
        throw new Error(`Bad input ${at}: plain code has no tokens; give it a model or remove its tokens`);
      }
      continue;
    }
    if (typeof model !== "string") throw new Error(`Bad input ${at}.model: ${show(model)} is not a model id; use null for plain code`);
    if (!models.has(model)) throw new Error(`Bad input ${at}.model: ${show(model)} has no price in prices.models`);
    checkOnce(`${at}.tokensInPerItem`, kind.tokensInPerItem, seen);
    checkOnce(`${at}.tokensOutPerItem`, kind.tokensOutPerItem, seen);
  }
  checkOnce("retryShare", inputs.retryShare, seen);
  checkOnce("runtimeUsdPerJob", inputs.runtimeUsdPerJob, seen);
  checkOnce("messagesPerJob", inputs.messagesPerJob, seen);
  checkOnce("reviewMinutesPerJob", inputs.reviewMinutesPerJob, seen);
  checkOnce("reviewerPkrPerHour", inputs.reviewerPkrPerHour, seen);
}

// The two prices one call pays: per million tokens in, and per million tokens out.
interface Tier {
  inUsdPerMTok: Input;
  outUsdPerMTok: Input;
}

// Rule 3: a kind whose tokens in per item are over the model's long-prompt line pays the
// long-prompt prices on all its tokens.
function isLong(kind: KindOfWork, price: ModelPrice): boolean {
  return price.longPrompt !== undefined && (kind.tokensInPerItem as Input).value > price.longPrompt.overInputTokens;
}

function tierOf(price: ModelPrice, long: boolean): Tier {
  return long ? (price.longPrompt as Tier) : price;
}

// Rules 1 and 2: one kind's model calls in dollars, before retries. Plain code costs nothing per item.
function kindUsd(kind: KindOfWork, prices: Prices): number {
  if (kind.model === null) return 0;
  const price = prices.models[kind.model];
  const tier = tierOf(price, isLong(kind, price));
  const tokensIn = (kind.tokensInPerItem as Input).value;
  const tokensOut = (kind.tokensOutPerItem as Input).value;
  return (kind.itemsPerJob.value * (tokensIn * tier.inUsdPerMTok.value + tokensOut * tier.outUsdPerMTok.value)) / 1_000_000;
}

// Rules 1 to 5, 7 and 8: what one job costs, in rupees, in four lines, with nothing rounded.
// No fixed costs (plans paid every month, whatever the number of jobs) and no learning (model
// calls the worker makes to improve itself: they belong to Contribution II, later).
export function jobCost(inputs: JobInputs, prices: Prices): JobCost {
  const seen = new Map<object, string>();
  checkPrices(prices, seen);
  checkJob(inputs, prices, seen);
  const pkrPerUsd = prices.pkrPerUsd.value;
  const withRetries = 1 + inputs.retryShare.value;
  const kinds = inputs.kinds.map((kind) => ({ name: kind.name, model: kind.model, pkr: kindUsd(kind, prices) * withRetries * pkrPerUsd }));
  for (const kind of kinds) {
    if (!Number.isFinite(kind.pkr)) throw new Error(`Bad input ${kindName(kind)}: its cost is too large to work out; check its numbers`);
  }
  const lines = {
    modelCalls: kinds.reduce((sum, kind) => sum + kind.pkr, 0),
    runtime: inputs.runtimeUsdPerJob.value * pkrPerUsd,
    messaging: inputs.messagesPerJob.value * prices.whatsappUsdPerMessage.value * pkrPerUsd,
    review: (inputs.reviewMinutesPerJob.value / 60) * inputs.reviewerPkrPerHour.value,
  };
  const totalPkr = lines.modelCalls + lines.runtime + lines.messaging + lines.review;
  if (!Number.isFinite(totalPkr)) throw new Error("Bad input: the cost per job is too large to work out; check the numbers in it");
  return { kinds, lines, totalPkr };
}

// The cost given to contribution must be what jobCost worked out, unchanged since: its kinds
// add up to its model-calls line, and its four lines, in the same order, to its cost per job.
function checkCost(cost: JobCost): void {
  const bad = (why: string): Error => new Error(`Bad input cost: ${why}; work it out again with jobCost`);
  if (!isObject(cost) || !isObject(cost.lines) || !Array.isArray(cost.kinds)) throw bad("it is not a cost from jobCost");
  const { modelCalls, runtime, messaging, review } = cost.lines;
  for (const pkr of [modelCalls, runtime, messaging, review, cost.totalPkr]) {
    if (typeof pkr !== "number" || !Number.isFinite(pkr) || pkr < 0) throw bad(`${show(pkr)} is not a cost`);
  }
  const kindsAddUp = cost.kinds.reduce((sum, kind) => sum + kind.pkr, 0) === modelCalls;
  if (!kindsAddUp || modelCalls + runtime + messaging + review !== cost.totalPkr) {
    throw bad("its parts don't add up to its cost per job, so it was changed after it was worked out");
  }
}

// Rule 6: Contribution I at one price, per job and per month.
export function contribution(pricePkrPerJob: number, jobsPerMonth: Input, cost: JobCost): Contribution {
  if (typeof pricePkrPerJob !== "number" || !Number.isFinite(pricePkrPerJob)) {
    throw new Error(`Bad input pricePkrPerJob: ${show(pricePkrPerJob)} is not a number`);
  }
  if (pricePkrPerJob < 0) throw new Error(`Bad input pricePkrPerJob: ${pricePkrPerJob} is negative`);
  checkInput("jobsPerMonth", jobsPerMonth);
  checkCost(cost);
  // "+ 0" turns −0 (a negative amount times 0 jobs) into 0, and changes no other number.
  const perJobPkr = pricePkrPerJob - cost.totalPkr + 0;
  return { pricePkrPerJob, costPkrPerJob: cost.totalPkr, perJobPkr, jobsPerMonth: jobsPerMonth.value, perMonthPkr: perJobPkr * jobsPerMonth.value + 0 };
}

// A whole case: one job's inputs, the prices and the jobs per month.
interface Case {
  inputs: JobInputs;
  prices: Prices;
  jobsPerMonth: Input;
}

// One number the sensitivity table changes, and where to find it in a copy of the case.
interface Lever {
  input: string;
  pick: (c: Case) => Input;
}

// Rule 10: every number the base case uses gets a row, even one that can't move Contribution I,
// such as plain code's items (plain code costs nothing per item), so the table shows that it
// doesn't matter. Prices no kind of work pays aren't used, so they get no row. Nor does
// Anthropic's long-prompt line: it is Anthropic's rule, not an estimate, and SPEC.md gives it no
// label or source.
function leversUsed(inputs: JobInputs, prices: Prices): Lever[] {
  const levers: Lever[] = [];
  inputs.kinds.forEach((kind, i) => {
    const at = kindName(kind);
    levers.push({ input: `${at}.itemsPerJob`, pick: (c) => c.inputs.kinds[i].itemsPerJob });
    if (kind.model === null) return;
    levers.push(
      { input: `${at}.tokensInPerItem`, pick: (c) => c.inputs.kinds[i].tokensInPerItem as Input },
      { input: `${at}.tokensOutPerItem`, pick: (c) => c.inputs.kinds[i].tokensOutPerItem as Input },
    );
  });
  levers.push(
    { input: "retryShare", pick: (c) => c.inputs.retryShare },
    { input: "runtimeUsdPerJob", pick: (c) => c.inputs.runtimeUsdPerJob },
    { input: "messagesPerJob", pick: (c) => c.inputs.messagesPerJob },
    { input: "reviewMinutesPerJob", pick: (c) => c.inputs.reviewMinutesPerJob },
    { input: "reviewerPkrPerHour", pick: (c) => c.inputs.reviewerPkrPerHour },
    { input: "jobsPerMonth", pick: (c) => c.jobsPerMonth },
  );
  const pricesPaid = new Map<string, Lever>(); // one row per price, however many kinds pay it
  for (const kind of inputs.kinds) {
    if (kind.model === null) continue;
    const model = kind.model;
    const long = isLong(kind, prices.models[model]);
    const at = `${modelName(model)}${long ? ".longPrompt" : ""}`;
    const tier = (c: Case): Tier => tierOf(c.prices.models[model], long);
    pricesPaid.set(`${at}.inUsdPerMTok`, { input: `${at}.inUsdPerMTok`, pick: (c) => tier(c).inUsdPerMTok });
    pricesPaid.set(`${at}.outUsdPerMTok`, { input: `${at}.outUsdPerMTok`, pick: (c) => tier(c).outUsdPerMTok });
  }
  levers.push(...pricesPaid.values());
  levers.push(
    { input: "prices.whatsappUsdPerMessage", pick: (c) => c.prices.whatsappUsdPerMessage },
    { input: "prices.pkrPerUsd", pick: (c) => c.prices.pkrPerUsd },
  );
  return levers;
}

// Rule 10: Contribution I per month with each number the base case uses at half and at
// double, everything else unchanged. The number that moves it most comes first.
// A cost number moves it by the same amount at any price, but how far jobsPerMonth moves it
// depends on the price, so run the table again at the real price. A number at 0 can't move
// it: half and double of 0 are both 0.
export function sensitivity(inputs: JobInputs, prices: Prices, pricePkrPerJob: number, jobsPerMonth: Input): SensitivityRow[] {
  const perMonth = (c: Case): number => contribution(pricePkrPerJob, c.jobsPerMonth, jobCost(c.inputs, c.prices)).perMonthPkr;
  const base: Case = { inputs, prices, jobsPerMonth };
  const atBase = perMonth(base); // checks every input before anything is changed
  // Each change is made in a copy of the case, made by turning the case into text and back,
  // so the case it was given never changes.
  const withChange = (lever: Lever, factor: number): number => {
    const copy = JSON.parse(JSON.stringify(base)) as Case;
    lever.pick(copy).value *= factor;
    return perMonth(copy);
  };
  const rows = leversUsed(inputs, prices).map((lever): SensitivityRow => {
    const input = lever.pick(base);
    const atHalf = withChange(lever, 0.5);
    const atDouble = withChange(lever, 2);
    return { input: lever.input, label: input.label, source: input.source, value: input.value, atHalf, atBase, atDouble, swing: Math.abs(atDouble - atHalf) };
  });
  return rows.sort((a, b) => b.swing - a.swing);
}
