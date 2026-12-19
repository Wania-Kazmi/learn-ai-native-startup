// Tests for the cost model, written from SPEC.md before model.ts: the spec's three tests
// first, then its rules one by one. The code must pass these as they are: never change a
// test to make it pass. If a test looks wrong, stop and tell me why.
// Two tests pin today's data: the date the prices were read, and the step 6 tokens. When I
// read the prices again or measure again, I change those two tests myself, with the data.
// toBeCloseTo(x, 9) allows a difference smaller than 0.000000001, because a computer
// stores most decimals with a tiny error.
// No test calls a model or costs money: the cost model is arithmetic on labelled numbers.
import { describe, expect, it } from "vitest";
import { BASE_CASE, JOBS_PER_MONTH, PRICES, contribution, jobCost, sensitivity } from "./model.ts";
import type { Input, JobCost, JobInputs, KindOfWork, Label, Prices } from "./model.ts";

// ---------- Helpers ----------

// Made-up numbers for a small job, so its arithmetic can be checked by hand.
const guess = (value: number): Input => ({ value, label: "guessed", source: "made up for this test" });
const quote = (value: number): Input => ({ value, label: "quoted", source: "made up for this test" });

// model-a costs $1 in and $5 out per million tokens, or $2 in and $10 out when one call
// has more than 100,000 tokens in. A WhatsApp message costs $0.02, and 1 USD is PKR 300.
function tinyPrices(): Prices {
  return {
    readOn: "2026-12-14",
    models: {
      "model-a": {
        inUsdPerMTok: quote(1),
        outUsdPerMTok: quote(5),
        longPrompt: { overInputTokens: 100_000, inUsdPerMTok: quote(2), outUsdPerMTok: quote(10) },
      },
    },
    whatsappUsdPerMessage: quote(0.02),
    pkrPerUsd: quote(300),
  };
}

// Worked out by hand:
//   read a photo: 10 × (1,000 × $1 + 100 × $5) ÷ 1,000,000 = $0.015 = PKR 4.50
//   match a line: plain code, PKR 0
//   runtime: $0.01 = PKR 3; messaging: 3 × $0.02 = $0.06 = PKR 18; review: 30 ÷ 60 × PKR 1,200 = PKR 600
//   cost per job: 4.50 + 3 + 18 + 600 = PKR 625.50
function tinyJob(): JobInputs {
  return {
    kinds: [
      { name: "read a photo", itemsPerJob: guess(10), model: "model-a", tokensInPerItem: guess(1_000), tokensOutPerItem: guess(100) },
      { name: "match a line", itemsPerJob: guess(20), model: null },
    ],
    retryShare: guess(0),
    runtimeUsdPerJob: guess(0.01),
    messagesPerJob: guess(3),
    reviewMinutesPerJob: guess(30),
    reviewerPkrPerHour: guess(1_200),
  };
}

// One kind of work in a job's inputs, found by its name.
function findKind(job: JobInputs, name: string): KindOfWork {
  const kind = job.kinds.find((k) => k.name === name);
  if (kind === undefined) throw new Error(`no kind of work called "${name}"`);
  return kind;
}

// What one kind of work costs in a job, in rupees, found by its name.
function kindCost(cost: JobCost, name: string): number {
  const kind = cost.kinds.find((k) => k.name === name);
  if (kind === undefined) throw new Error(`no kind of work called "${name}"`);
  return kind.pkr;
}

// Every labelled number inside an object, with the place it was found.
function inputsIn(node: unknown, path: string): { path: string; input: Input }[] {
  if (Array.isArray(node)) return node.flatMap((item, i) => inputsIn(item, `${path}[${i}]`));
  if (node === null || typeof node !== "object") return [];
  if ("value" in node && "label" in node && "source" in node) return [{ path, input: node as Input }];
  return Object.entries(node).flatMap(([key, value]) => inputsIn(value, `${path}.${key}`));
}

// Every plain number that is not inside a labelled number, with the place it was found.
function bareNumbersIn(node: unknown, path: string): string[] {
  if (typeof node === "number") return [path];
  if (Array.isArray(node)) return node.flatMap((item, i) => bareNumbersIn(item, `${path}[${i}]`));
  if (node === null || typeof node !== "object") return [];
  if ("value" in node && "label" in node && "source" in node) return [];
  return Object.entries(node).flatMap(([key, value]) => bareNumbersIn(value, `${path}.${key}`));
}

// ---------- The three tests of SPEC.md ----------

describe("Test 1: a job's cost is the sum of its parts", () => {
  it("adds model calls, runtime, messaging and review into the cost per job", () => {
    const cost = jobCost(BASE_CASE, PRICES);
    const { modelCalls, runtime, messaging, review } = cost.lines;
    expect(cost.totalPkr).toBeCloseTo(modelCalls + runtime + messaging + review, 9);
  });

  it("makes the model-calls line the sum over the kinds of work", () => {
    const cost = jobCost(BASE_CASE, PRICES);
    expect(cost.kinds.map((k) => k.name)).toEqual(BASE_CASE.kinds.map((k) => k.name));
    expect(cost.lines.modelCalls).toBeCloseTo(cost.kinds.reduce((sum, k) => sum + k.pkr, 0), 9);
  });

  it("prices each part by the spec's rules, on a small job worked out by hand", () => {
    const cost = jobCost(tinyJob(), tinyPrices());
    expect(kindCost(cost, "read a photo")).toBeCloseTo(4.5, 9);
    expect(kindCost(cost, "match a line")).toBe(0);
    expect(cost.lines.modelCalls).toBeCloseTo(4.5, 9);
    expect(cost.lines.runtime).toBeCloseTo(3, 9);
    expect(cost.lines.messaging).toBeCloseTo(18, 9);
    expect(cost.lines.review).toBeCloseTo(600, 9);
    expect(cost.totalPkr).toBeCloseTo(625.5, 9);
  });
});

describe("Test 2: a price below cost shows a negative contribution", () => {
  it("is −1 a job, and −1 × the jobs per month a month, at one rupee below the cost per job", () => {
    const cost = jobCost(BASE_CASE, PRICES);
    const result = contribution(cost.totalPkr - 1, JOBS_PER_MONTH, cost);
    expect(result.perJobPkr).toBeCloseTo(-1, 9);
    expect(result.perMonthPkr).toBeCloseTo(-1 * JOBS_PER_MONTH.value, 9);
    expect(result.perMonthPkr).toBeLessThan(0);
  });

  it("is zero at cost, and positive above it", () => {
    const cost = jobCost(BASE_CASE, PRICES);
    expect(contribution(cost.totalPkr, JOBS_PER_MONTH, cost).perJobPkr).toBeCloseTo(0, 9);
    expect(contribution(cost.totalPkr + 100, JOBS_PER_MONTH, cost).perJobPkr).toBeCloseTo(100, 9);
  });
});

describe("Test 3: changing one assumption changes only what it should", () => {
  it("doubling the review minutes doubles the review line and leaves the other three alone", () => {
    const before = jobCost(BASE_CASE, PRICES);
    const job = structuredClone(BASE_CASE);
    job.reviewMinutesPerJob.value *= 2;
    const after = jobCost(job, PRICES);
    expect(after.lines.review).toBeCloseTo(2 * before.lines.review, 9);
    expect(after.lines.modelCalls).toBe(before.lines.modelCalls);
    expect(after.lines.runtime).toBe(before.lines.runtime);
    expect(after.lines.messaging).toBe(before.lines.messaging);
  });

  it("doubling one kind's items changes only that kind's cost", () => {
    const name = "Read a receipt photo";
    const before = jobCost(BASE_CASE, PRICES);
    const job = structuredClone(BASE_CASE);
    findKind(job, name).itemsPerJob.value *= 2;
    const after = jobCost(job, PRICES);
    for (const kind of before.kinds) {
      if (kind.name === name) expect(kindCost(after, name)).toBeCloseTo(2 * kind.pkr, 9);
      else expect(kindCost(after, kind.name)).toBe(kind.pkr);
    }
    expect(after.lines.modelCalls - before.lines.modelCalls).toBeCloseTo(kindCost(before, name), 9);
    expect(after.lines.runtime).toBe(before.lines.runtime);
    expect(after.lines.messaging).toBe(before.lines.messaging);
    expect(after.lines.review).toBe(before.lines.review);
  });

  it("doubling the rupee rate doubles the three lines priced in dollars and leaves review alone", () => {
    const before = jobCost(BASE_CASE, PRICES);
    const prices = structuredClone(PRICES);
    prices.pkrPerUsd.value *= 2;
    const after = jobCost(BASE_CASE, prices);
    expect(after.lines.modelCalls).toBeCloseTo(2 * before.lines.modelCalls, 9);
    expect(after.lines.runtime).toBeCloseTo(2 * before.lines.runtime, 9);
    expect(after.lines.messaging).toBeCloseTo(2 * before.lines.messaging, 9);
    expect(after.lines.review).toBe(before.lines.review);
  });
});

// ---------- The rules of SPEC.md ----------

describe("Rules 1 to 8: how each line is worked out", () => {
  it("rule 1: adds the retry share to a kind's model calls, and to nothing else", () => {
    const job = tinyJob();
    job.retryShare = guess(0.1);
    const cost = jobCost(job, tinyPrices());
    expect(kindCost(cost, "read a photo")).toBeCloseTo(4.95, 9); // PKR 4.50 × 1.1
    expect(cost.lines.runtime).toBeCloseTo(3, 9);
    expect(cost.lines.messaging).toBeCloseTo(18, 9);
    expect(cost.lines.review).toBeCloseTo(600, 9);
  });

  it("rule 2: gives a kind of work in plain code no cost per item, however many items", () => {
    const job = tinyJob();
    findKind(job, "match a line").itemsPerJob = guess(5_000);
    expect(kindCost(jobCost(job, tinyPrices()), "match a line")).toBe(0);
  });

  it("rule 3: a kind whose tokens in per item are over 100,000 pays the long-prompt prices on all its tokens", () => {
    const job = tinyJob();
    findKind(job, "read a photo").tokensInPerItem = guess(150_000);
    // 10 × (150,000 × $2 + 100 × $10) ÷ 1,000,000 = $3.01 = PKR 903
    expect(kindCost(jobCost(job, tinyPrices()), "read a photo")).toBeCloseTo(903, 9);
  });

  it("rule 3: keeps the normal prices at exactly 100,000 tokens in", () => {
    const job = tinyJob();
    findKind(job, "read a photo").tokensInPerItem = guess(100_000);
    // 10 × (100,000 × $1 + 100 × $5) ÷ 1,000,000 = $1.005 = PKR 301.50
    expect(kindCost(jobCost(job, tinyPrices()), "read a photo")).toBeCloseTo(301.5, 9);
  });

  it("rule 3: keeps the normal prices for a model that has no long-prompt price", () => {
    const job = tinyJob();
    findKind(job, "read a photo").tokensInPerItem = guess(150_000);
    const prices = tinyPrices();
    delete prices.models["model-a"].longPrompt;
    // 10 × (150,000 × $1 + 100 × $5) ÷ 1,000,000 = $1.505 = PKR 451.50
    expect(kindCost(jobCost(job, prices), "read a photo")).toBeCloseTo(451.5, 9);
  });

  it("rule 5: rounds nothing it adds up", () => {
    const job = tinyJob();
    const photo = findKind(job, "read a photo");
    photo.itemsPerJob = guess(1);
    photo.tokensInPerItem = guess(1);
    photo.tokensOutPerItem = guess(0);
    // One token in at $1 per million is $0.000001, or PKR 0.0003: kept, not rounded away.
    const cost = jobCost(job, tinyPrices());
    expect(cost.lines.modelCalls).toBeGreaterThan(0);
    expect(cost.lines.modelCalls).toBeCloseTo(0.0003, 12);
    expect(cost.totalPkr).toBeCloseTo(621.0003, 9);
  });

  it("rule 6: Contribution I is the price minus the cost per job, and that times the jobs per month", () => {
    const cost = jobCost(tinyJob(), tinyPrices()); // PKR 625.50
    const result = contribution(1_000, guess(4), cost);
    expect(result.costPkrPerJob).toBeCloseTo(625.5, 9);
    expect(result.perJobPkr).toBeCloseTo(374.5, 9);
    expect(result.perMonthPkr).toBeCloseTo(1_498, 9);
  });

  it("rule 6: a month with no jobs contributes 0, not −0", () => {
    const cost = jobCost(tinyJob(), tinyPrices());
    expect(Object.is(contribution(100, guess(0), cost).perMonthPkr, 0)).toBe(true);
  });

  it("rules 7 and 8: a job has exactly four lines, with no fixed costs and no learning", () => {
    const cost = jobCost(BASE_CASE, PRICES);
    expect(Object.keys(cost.lines).sort()).toEqual(["messaging", "modelCalls", "review", "runtime"]);
  });
});

describe("Rule 9: bad input throws an error that names the input", () => {
  it("a negative number", () => {
    const job = structuredClone(BASE_CASE);
    findKind(job, "Read a receipt photo").itemsPerJob.value = -1;
    expect(() => jobCost(job, PRICES)).toThrow('kinds["Read a receipt photo"].itemsPerJob');
  });

  it("a label that isn't measured, quoted or guessed", () => {
    const job = structuredClone(BASE_CASE);
    job.reviewMinutesPerJob.label = "estimated" as unknown as Label;
    expect(() => jobCost(job, PRICES)).toThrow("reviewMinutesPerJob");
  });

  it("an empty source", () => {
    const prices = structuredClone(PRICES);
    prices.whatsappUsdPerMessage.source = "  ";
    expect(() => jobCost(BASE_CASE, prices)).toThrow("prices.whatsappUsdPerMessage");
  });

  it("a model with no price", () => {
    const job = structuredClone(BASE_CASE);
    findKind(job, "Read a message that matters").model = "claude-unknown";
    expect(() => jobCost(job, PRICES)).toThrow('kinds["Read a message that matters"].model');
    expect(() => jobCost(job, PRICES)).toThrow("claude-unknown");
  });

  it("a negative price, or negative jobs per month", () => {
    const cost = jobCost(BASE_CASE, PRICES);
    expect(() => contribution(-1, JOBS_PER_MONTH, cost)).toThrow("pricePkrPerJob");
    expect(() => contribution(1_000, { ...JOBS_PER_MONTH, value: -4 }, cost)).toThrow("jobsPerMonth");
  });

  it("prices without the date they were read", () => {
    const prices = structuredClone(PRICES);
    prices.readOn = "";
    expect(() => jobCost(BASE_CASE, prices)).toThrow("prices.readOn");
  });
});

// Not in the spec's list, but bad input all the same. Each error names the input and says what is wrong.
describe("Rule 9, more bad input the code refuses", () => {
  it("a missing job or price list", () => {
    expect(() => jobCost(undefined as unknown as JobInputs, PRICES)).toThrow("Bad input inputs");
    expect(() => jobCost(BASE_CASE, undefined as unknown as Prices)).toThrow("Bad input prices");
  });

  it("a kind of work that is missing", () => {
    const job = structuredClone(BASE_CASE);
    (job.kinds as unknown[]).push(null);
    expect(() => jobCost(job, PRICES)).toThrow(`kinds[${BASE_CASE.kinds.length}]: it is missing`);
  });

  it("a kind of work with no name, named by its place in the list", () => {
    const job = structuredClone(BASE_CASE);
    job.kinds[2].name = " ";
    expect(() => jobCost(job, PRICES)).toThrow("kinds[2]: it has no name");
  });

  it("a number left out", () => {
    const job: Partial<JobInputs> = structuredClone(BASE_CASE);
    delete job.retryShare;
    expect(() => jobCost(job as JobInputs, PRICES)).toThrow("retryShare: it is missing");
  });

  it("a kind with no model at all (plain code takes null)", () => {
    const job = structuredClone(BASE_CASE);
    delete (findKind(job, "Read the bank export") as Partial<KindOfWork>).model;
    expect(() => jobCost(job, PRICES)).toThrow('kinds["Read the bank export"].model: it is missing');
  });

  it("two kinds with the same name, even with different capitals or a space at the end", () => {
    const job = structuredClone(BASE_CASE);
    job.kinds.push({ ...structuredClone(findKind(job, "Categorize a payment")), name: "categorize a payment " });
    expect(() => jobCost(job, PRICES)).toThrow('kinds["categorize a payment "]');
  });

  it("plain code with tokens", () => {
    const job = structuredClone(BASE_CASE);
    findKind(job, "Read the bank export").tokensInPerItem = guess(100);
    expect(() => jobCost(job, PRICES)).toThrow('kinds["Read the bank export"]');
  });

  it("a long-prompt price written as null instead of left out", () => {
    const prices = structuredClone(PRICES);
    (prices.models["claude-haiku-5-5"] as unknown as { longPrompt: null }).longPrompt = null;
    expect(() => jobCost(BASE_CASE, prices)).toThrow('prices.models["claude-haiku-5-5"].longPrompt');
  });

  it("prices.models given as a list", () => {
    const prices = structuredClone(PRICES) as unknown as { models: unknown };
    prices.models = [PRICES.models["claude-haiku-5-5"]];
    expect(() => jobCost(BASE_CASE, prices as unknown as Prices)).toThrow("Bad input prices.models:");
  });

  it("a date that isn't a real day", () => {
    const prices = structuredClone(PRICES);
    prices.readOn = "2026-02-30";
    expect(() => jobCost(BASE_CASE, prices)).toThrow("prices.readOn");
  });

  it("a long-prompt line that isn't above zero", () => {
    const prices = structuredClone(PRICES);
    (prices.models["claude-haiku-5-5"].longPrompt as { overInputTokens: number }).overInputTokens = 0;
    expect(() => jobCost(BASE_CASE, prices)).toThrow('prices.models["claude-haiku-5-5"].longPrompt.overInputTokens');
  });

  it("a number written as text", () => {
    const job = structuredClone(BASE_CASE);
    (job.messagesPerJob as unknown as { value: string }).value = "3";
    expect(() => jobCost(job, PRICES)).toThrow('messagesPerJob: "3" is not a number');
  });

  it("a bare number where a labelled number belongs", () => {
    const cost = jobCost(BASE_CASE, PRICES);
    expect(() => contribution(2_500, (52 / 12) as unknown as Input, cost)).toThrow("jobsPerMonth: a bare number");
  });

  it("a source that only looks empty", () => {
    const job = structuredClone(BASE_CASE);
    job.retryShare.source = "​"; // a zero-width space, which pages often hide in copied text
    expect(() => jobCost(job, PRICES)).toThrow("retryShare");
  });

  it("the same labelled number used in two places", () => {
    const job = structuredClone(BASE_CASE);
    findKind(job, "Choose the house, and business or personal").itemsPerJob = findKind(job, "Categorize a payment").itemsPerJob;
    expect(() => jobCost(job, PRICES)).toThrow('kinds["Choose the house, and business or personal"].itemsPerJob');
  });

  it("a number so large that the cost can't be worked out", () => {
    const job = structuredClone(BASE_CASE);
    findKind(job, "Read a receipt photo").itemsPerJob.value = 1e308;
    expect(() => jobCost(job, PRICES)).toThrow('kinds["Read a receipt photo"]');
  });

  it("a cost changed by hand after it was worked out", () => {
    const cost = jobCost(BASE_CASE, PRICES);
    cost.lines.messaging = 0;
    expect(() => contribution(2_500, JOBS_PER_MONTH, cost)).toThrow("Bad input cost");
  });
});

describe("Rule 10: sensitivity, one number at a time at half and at double", () => {
  const PRICE = 2_500; // made up for these tests: the real price comes from interviews (first-price.md)
  const perMonth = (job: JobInputs, prices: Prices, jobs: Input): number =>
    contribution(PRICE, jobs, jobCost(job, prices)).perMonthPkr;

  // One row of each sort, each checked against the same number changed by hand in a fresh copy.
  const CHANGES: { input: string; change: (job: JobInputs, prices: Prices, factor: number) => void }[] = [
    { input: 'kinds["Read a receipt photo"].itemsPerJob', change: (job, _prices, f) => void (findKind(job, "Read a receipt photo").itemsPerJob.value *= f) },
    { input: 'kinds["Categorize a payment"].tokensInPerItem', change: (job, _prices, f) => void ((findKind(job, "Categorize a payment").tokensInPerItem as Input).value *= f) },
    { input: 'kinds["Write a question for the builder"].tokensOutPerItem', change: (job, _prices, f) => void ((findKind(job, "Write a question for the builder").tokensOutPerItem as Input).value *= f) },
    { input: 'kinds["Match each bank line to its papers"].itemsPerJob', change: (job, _prices, f) => void (findKind(job, "Match each bank line to its papers").itemsPerJob.value *= f) },
    { input: "retryShare", change: (job, _prices, f) => void (job.retryShare.value *= f) },
    { input: "runtimeUsdPerJob", change: (job, _prices, f) => void (job.runtimeUsdPerJob.value *= f) },
    { input: "messagesPerJob", change: (job, _prices, f) => void (job.messagesPerJob.value *= f) },
    { input: "reviewMinutesPerJob", change: (job, _prices, f) => void (job.reviewMinutesPerJob.value *= f) },
    { input: "reviewerPkrPerHour", change: (job, _prices, f) => void (job.reviewerPkrPerHour.value *= f) },
    { input: 'prices.models["claude-haiku-5-5"].inUsdPerMTok', change: (_job, prices, f) => void (prices.models["claude-haiku-5-5"].inUsdPerMTok.value *= f) },
    { input: 'prices.models["claude-haiku-5-5"].outUsdPerMTok', change: (_job, prices, f) => void (prices.models["claude-haiku-5-5"].outUsdPerMTok.value *= f) },
    { input: "prices.whatsappUsdPerMessage", change: (_job, prices, f) => void (prices.whatsappUsdPerMessage.value *= f) },
    { input: "prices.pkrPerUsd", change: (_job, prices, f) => void (prices.pkrPerUsd.value *= f) },
  ];

  it.each(CHANGES)("row $input: matches the number halved and doubled by hand, everything else unchanged", ({ input, change }) => {
    const row = sensitivity(BASE_CASE, PRICES, PRICE, JOBS_PER_MONTH).find((r) => r.input === input);
    expect(row, input).toBeDefined();
    expect(row?.atBase).toBeCloseTo(perMonth(BASE_CASE, PRICES, JOBS_PER_MONTH), 9);
    for (const [factor, got] of [[0.5, row?.atHalf], [2, row?.atDouble]] as const) {
      const job = structuredClone(BASE_CASE);
      const prices = structuredClone(PRICES);
      change(job, prices, factor);
      expect(got, `${input} at ${factor}`).toBeCloseTo(perMonth(job, prices, JOBS_PER_MONTH), 9);
    }
  });

  it("row jobsPerMonth: halves and doubles Contribution I per month", () => {
    const row = sensitivity(BASE_CASE, PRICES, PRICE, JOBS_PER_MONTH).find((r) => r.input === "jobsPerMonth");
    const atBase = perMonth(BASE_CASE, PRICES, JOBS_PER_MONTH);
    expect(row?.atHalf).toBeCloseTo(atBase / 2, 9);
    expect(row?.atDouble).toBeCloseTo(atBase * 2, 9);
  });

  it("has one row for each number the base case uses, and none for anything else", () => {
    const rows = sensitivity(BASE_CASE, PRICES, PRICE, JOBS_PER_MONTH);
    const at = (name: string): string => `kinds[${JSON.stringify(name)}]`;
    const expected = [
      ...BASE_CASE.kinds.flatMap((k) =>
        k.model === null ? [`${at(k.name)}.itemsPerJob`] : [`${at(k.name)}.itemsPerJob`, `${at(k.name)}.tokensInPerItem`, `${at(k.name)}.tokensOutPerItem`],
      ),
      "retryShare",
      "runtimeUsdPerJob",
      "messagesPerJob",
      "reviewMinutesPerJob",
      "reviewerPkrPerHour",
      "jobsPerMonth",
      'prices.models["claude-haiku-5-5"].inUsdPerMTok',
      'prices.models["claude-haiku-5-5"].outUsdPerMTok',
      "prices.whatsappUsdPerMessage",
      "prices.pkrPerUsd",
    ];
    expect(rows.map((r) => r.input).sort()).toEqual([...expected].sort());
    for (const row of rows) {
      expect(["measured", "quoted", "guessed"]).toContain(row.label);
      expect(row.source.trim()).not.toBe("");
    }
  });

  it("lists plain code's items too, with no swing, because plain code costs nothing per item", () => {
    const rows = sensitivity(BASE_CASE, PRICES, PRICE, JOBS_PER_MONTH);
    for (const kind of BASE_CASE.kinds.filter((k) => k.model === null)) {
      const row = rows.find((r) => r.input === `kinds[${JSON.stringify(kind.name)}].itemsPerJob`);
      expect(row?.swing, kind.name).toBe(0);
    }
  });

  it("uses a model's long-prompt prices when a kind is over the line", () => {
    const job = tinyJob();
    findKind(job, "read a photo").tokensInPerItem = guess(150_000);
    const names = sensitivity(job, tinyPrices(), 1_000, guess(4)).map((r) => r.input);
    expect(names).toContain('prices.models["model-a"].longPrompt.inUsdPerMTok');
    expect(names).toContain('prices.models["model-a"].longPrompt.outUsdPerMTok');
    expect(names).not.toContain('prices.models["model-a"].inUsdPerMTok');
  });

  // Not in the spec: an aid for this step's instruction 4, which asks which line moves the contribution most.
  it("puts the number that moves Contribution I most first", () => {
    const rows = sensitivity(BASE_CASE, PRICES, PRICE, JOBS_PER_MONTH);
    for (const row of rows) expect(row.swing).toBeCloseTo(Math.abs(row.atDouble - row.atHalf), 9);
    for (let i = 1; i < rows.length; i++) expect(rows[i].swing).toBeLessThanOrEqual(rows[i - 1].swing);
  });

  it("leaves the inputs and prices it was given unchanged", () => {
    const job = structuredClone(BASE_CASE);
    const prices = structuredClone(PRICES);
    const jobs = structuredClone(JOBS_PER_MONTH);
    sensitivity(job, prices, PRICE, jobs);
    expect(job).toEqual(BASE_CASE);
    expect(prices).toEqual(PRICES);
    expect(jobs).toEqual(JOBS_PER_MONTH);
  });
});

// ---------- Labels, sources and the date the prices were read ----------

describe("Labels: every input is measured, quoted or guessed, with a source", () => {
  it("labels every input in the base case, the prices and the jobs per month", () => {
    const found = [...inputsIn(BASE_CASE, "inputs"), ...inputsIn(PRICES, "prices"), ...inputsIn(JOBS_PER_MONTH, "jobsPerMonth")];
    const paths = found.map((f) => f.path);
    BASE_CASE.kinds.forEach((kind, i) => {
      expect(paths).toContain(`inputs.kinds[${i}].itemsPerJob`);
      if (kind.model !== null) {
        expect(paths).toContain(`inputs.kinds[${i}].tokensInPerItem`);
        expect(paths).toContain(`inputs.kinds[${i}].tokensOutPerItem`);
      }
    });
    expect(paths).toEqual(expect.arrayContaining(["inputs.reviewMinutesPerJob", "prices.pkrPerUsd", "jobsPerMonth"]));
    for (const { path, input } of found) {
      expect(["measured", "quoted", "guessed"], path).toContain(input.label);
      expect(input.source.trim(), path).not.toBe("");
    }
  });

  it("has no unlabelled number, except Anthropic's long-prompt line", () => {
    expect(bareNumbersIn(BASE_CASE, "inputs")).toEqual([]);
    expect(bareNumbersIn(JOBS_PER_MONTH, "jobsPerMonth")).toEqual([]);
    expect(bareNumbersIn(PRICES, "prices")).toEqual(["prices.models.claude-haiku-5-5.longPrompt.overInputTokens"]);
  });

  it("takes the categorizing tokens from the step 6 eval report, labelled measured", () => {
    const kind = findKind(BASE_CASE, "Categorize a payment");
    expect(kind.model).toBe("claude-haiku-5-5");
    expect(kind.tokensInPerItem).toMatchObject({ value: 1_580, label: "measured" });
    expect(kind.tokensOutPerItem).toMatchObject({ value: 220, label: "measured" });
    expect(kind.tokensInPerItem?.source).toContain("eval-report.md");
  });

  it("dates the prices, and has a price for every model a kind of work uses", () => {
    expect(PRICES.readOn).toBe("2026-12-14");
    for (const kind of BASE_CASE.kinds) {
      if (kind.model !== null) expect(Object.keys(PRICES.models)).toContain(kind.model);
    }
  });
});

// ---------- The base case can't be changed by accident ----------

describe("The base case, the prices and the jobs per month are locked", () => {
  it("refuses a change made through a shallow copy, and keeps its numbers", () => {
    const before = BASE_CASE.reviewMinutesPerJob.value;
    const mine = { ...BASE_CASE }; // a shallow copy still shares BASE_CASE's numbers
    let refused = false;
    try {
      mine.reviewMinutesPerJob.value = before / 2;
    } catch {
      refused = true;
    }
    const after = BASE_CASE.reviewMinutesPerJob.value;
    if (!refused) BASE_CASE.reviewMinutesPerJob.value = before; // put it back, so this failure can't spoil other tests
    expect(refused).toBe(true);
    expect(after).toBe(before);
  });

  it("locks every level, down to each labelled number", () => {
    expect(Object.isFrozen(BASE_CASE.kinds[0].itemsPerJob)).toBe(true);
    expect(Object.isFrozen(PRICES.models["claude-haiku-5-5"].inUsdPerMTok)).toBe(true);
    expect(Object.isFrozen(JOBS_PER_MONTH)).toBe(true);
  });
});
