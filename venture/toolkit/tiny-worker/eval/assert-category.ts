// The code check: is the worker's category exactly the right one?
// Promptfoo runs it on every case (see promptfooconfig.yaml). No model is involved.
import type { AssertionValueFunctionContext, GradingResult } from "promptfoo";
import { chosenCategory } from "./category.ts";

export default function assertCategory(output: string, context: AssertionValueFunctionContext): GradingResult {
  const expected = String(context.vars.expected);
  // A run that was refused, cut off or stopped by a cap gave no answer. It fails,
  // even where the right answer is NONE: saying nothing is not saying "none fits".
  const stopped = context.metadata?.stoppedBecause;
  if (stopped !== "answered") {
    return { pass: false, score: 0, reason: `No answer: the worker stopped because of ${stopped ?? "an unknown reason"}.` };
  }
  const { code, alsoNamed } = chosenCategory(output);
  const pass = code === expected;
  const also = alsoNamed.length > 0 ? ` It also names ${alsoNamed.join(", ")}.` : "";
  return { pass, score: pass ? 1 : 0, reason: `${pass ? "Right" : "Wrong"}: chose ${code}, expected ${expected}.${also}` };
}
