// The one job the worker does in this step. The business and the bank line are made up.
// Keep them made up: step 2's trace.json and fixtures/recorded-run.json hold this
// task and are committed to my public fork, and since 11 December 2026 each
// "npm run worker" copies it into a new file in runs/, which isn't git-ignored.
export const TASK =
  'Business ID: demo-builder. Suggest a category for the bank line "SUNRISE CEMENT DEPOT 85,000.00 DR" and say why.';
