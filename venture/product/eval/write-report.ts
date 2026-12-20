// npm run eval:report: builds eval/report.md again from Promptfoo's latest results, with no model call.
import { writeReport } from "./report.ts";

writeReport();
console.log("Wrote eval/report.md from results/eval.json.");
