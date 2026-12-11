// The code check: is the worker's category exactly the right one?
// Promptfoo runs it on every case (see promptfooconfig.yaml). No model is involved.
// It reads only the answer's fixed last line, such as "Category: 5010" (eval/category.ts):
// an answer without that line can't be read, and it fails.
import type { AssertionValueFunctionContext, GradingResult } from "promptfoo";
import { readCategory, UNREADABLE, VALID_EXPECTED } from "./category.ts";

export default function assertCategory(output: string, context: AssertionValueFunctionContext): GradingResult {
  const expected = String(context.vars.expected);
  // A run that was refused, cut off or stopped by a cap gave no answer. It fails,
  // even where the right answer is NONE or ASK: saying nothing is not an answer.
  const stopped = context.metadata?.stoppedBecause;
  if (stopped !== "answered") {
    return { pass: false, score: 0, reason: `No answer: the worker stopped because of ${stopped ?? "an unknown reason"}.` };
  }
  const reading = readCategory(output);
  if (reading.code === UNREADABLE) {
    return { pass: false, score: 0, reason: `Unreadable: ${reading.why}. Expected ${expected}.` };
  }
  const pass = reading.code === expected;
  // A number outside the chart is read as the code it is, so it fails as a wrong choice; the reason says so.
  const outside = VALID_EXPECTED.has(reading.code) ? "" : ` ${reading.code} isn't a code in the chart.`;
  const also = reading.alsoNamed.length > 0 ? ` It also names ${reading.alsoNamed.join(", ")}.` : "";
  return { pass, score: pass ? 1 : 0, reason: `${pass ? "Right" : "Wrong"}: chose ${reading.code}, expected ${expected}.${outside}${also}` };
}
