// Where a real run of the worker is saved ("npm run worker").
//
// Step 2's recorded run (trace.json and fixtures/recorded-run.json, made with
// Claude Opus 5.5) is evidence that the replay tests use, so a new run never
// writes over it: each run gets its own file in runs/, named by its model and the
// time it started. run.ts also refuses to replace a file that already exists.
// This lives apart from run.ts so a test can import it: importing run.ts would
// start a real run.
export const STEP_2_RECORDING = ["trace.json", "fixtures/recorded-run.json"];

export function runFileName(model: string, startedAt: Date): string {
  const stamp = startedAt.toISOString().replace(/[:.]/g, "-");
  return `runs/${model}-${stamp}.json`;
}
