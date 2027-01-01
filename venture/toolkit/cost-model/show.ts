// Prints what one checked week costs in the base case, line by line, and the sensitivity table
// (rule 10) at a price. Run it from this folder with the price per week in rupees:
//   node show.ts 2500
// The cost lines don't depend on the price. The table's order does, a little: how far the jobs
// per month move Contribution I depends on the price, so run it at the price in first-price.md.
// Only what is shown is rounded (rule 5).
import { BASE_CASE, JOBS_PER_MONTH, PRICES, contribution, jobCost, sensitivity } from "./model.ts";

const typed = process.argv[2];
const price = Number(typed);
if (typed === undefined || typed.trim() === "" || !Number.isFinite(price) || price < 0) {
  console.error("Give the price per week in rupees, for example: node show.ts 2500");
  process.exit(1);
}

const rs = (pkr: number): string => `Rs ${pkr.toLocaleString("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const cost = jobCost(BASE_CASE, PRICES);
const payments = BASE_CASE.kinds.find((kind) => kind.name === "Categorize a payment")!.itemsPerJob.value;
console.log(`One checked week of ${payments} payments, base case (prices read ${PRICES.readOn}):`);
for (const kind of cost.kinds) console.log(`  ${kind.name}: ${rs(kind.pkr)}`);
const { modelCalls, runtime, messaging, review } = cost.lines;
console.log(`Model calls ${rs(modelCalls)}, runtime ${rs(runtime)}, messaging ${rs(messaging)}, review ${rs(review)}`);
console.log(`Cost per job ${rs(cost.totalPkr)}; a month of ${JOBS_PER_MONTH.value.toFixed(2)} jobs ${rs(cost.totalPkr * JOBS_PER_MONTH.value)}`);

const result = contribution(price, JOBS_PER_MONTH, cost);
console.log(`At ${rs(price)} a week, Contribution I is ${rs(result.perJobPkr)} a job and ${rs(result.perMonthPkr)} a month.`);
console.log("Contribution I a month, in rupees, with one number at half and at double:");
console.table(
  sensitivity(BASE_CASE, PRICES, price, JOBS_PER_MONTH).map((row) => ({
    number: row.input,
    label: row.label,
    "at half": Math.round(row.atHalf),
    "at double": Math.round(row.atDouble),
    swing: Math.round(row.swing),
  })),
);
