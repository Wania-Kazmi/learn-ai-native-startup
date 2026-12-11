// Runs the worker once, for real, and saves what happened.
// Start it with "npm run worker". Node loads ANTHROPIC_API_KEY from .env: a key
// from the Claude Console workspace you made for this academy, which has a
// monthly spending limit. If your terminal already has ANTHROPIC_API_KEY set,
// Node keeps that key and ignores the one in .env, so keep the key only in .env.
// The SDK also reads ANTHROPIC_BASE_URL: if it is set, the key and the task go to
// that address instead of Anthropic's. Set it only on purpose, for example to send
// calls through Cloudflare AI Gateway.
// This code never prints the key.
import { mkdirSync, writeFileSync } from "node:fs";
import Anthropic from "@anthropic-ai/sdk";
import { DOLLAR_CAP, MODEL, runWorker, type Message } from "./loop.ts";
import { runFileName } from "./run-file.ts";
import { TASK } from "./task.ts";

// Without a key, the SDK would quietly use any other sign-in saved on this
// computer, which may bill a workspace without the academy's spending limit.
if (!process.env.ANTHROPIC_API_KEY) {
  console.error("ANTHROPIC_API_KEY is not set: start the worker with npm run worker, which loads .env. If you have no .env yet, copy .env.example to .env and put your academy workspace key in it.");
  process.exit(1);
}

const responses: Message[] = []; // every raw answer, so the tests can replay this run with no key

const startedAt = new Date();

try {
  // The SDK reads ANTHROPIC_API_KEY by itself, so no line here passes the key. The
  // function given to runWorker below is the only place the worker calls the API for real.
  const client = new Anthropic();
  const result = await runWorker(TASK, async (params) => {
    const response = await client.beta.messages.create(params);
    responses.push(response);
    return response;
  });

  // The trace (each call's tokens, cost and time) and every raw answer, in one new
  // file. It holds no key. "wx" refuses to write over a file that already exists.
  const path = runFileName(MODEL, startedAt);
  const run = { task: TASK, model: MODEL, stoppedBecause: result.stoppedBecause, totalCostUsd: result.totalCostUsd, calls: result.trace, responses };
  mkdirSync("runs", { recursive: true });
  writeFileSync(path, JSON.stringify(run, null, 2) + "\n", { flag: "wx" });

  console.log(`Stopped because: ${result.stoppedBecause}`);
  console.log(`Answer: ${result.answer}`);
  console.table(result.trace);
  console.log(`Total cost: $${result.totalCostUsd.toFixed(4)} (cap $${DOLLAR_CAP})`);
  console.log(`Saved ${path}. Step 2's recorded run (trace.json, fixtures/recorded-run.json) is unchanged.`);
} catch (error) {
  // Calls that worked before the error were still paid for.
  if (responses.length > 0) console.error(`${responses.length} model call(s) were made, and billed, before the error.`);
  // The SDK throws a different kind of error for each problem. Check the most
  // specific kinds first, so each problem gets a clear message.
  if (error instanceof Anthropic.AuthenticationError) {
    console.error("The key was refused. Check ANTHROPIC_API_KEY in .env: it must be a whole key from your academy workspace.");
  } else if (error instanceof Anthropic.RateLimitError) {
    console.error("Rate limited: wait a minute and try again.");
  } else if (error instanceof Anthropic.APIConnectionError) {
    console.error("Could not reach the API: check your internet connection and try again.");
  } else if (error instanceof Anthropic.APIError) {
    console.error(`The API returned an error: ${error.message}`);
  } else if (error instanceof Anthropic.AnthropicError) {
    console.error(`${error.message}\nCheck that .env holds ANTHROPIC_API_KEY, with your academy workspace key.`);
  } else {
    // Any other error isn't from the API (for example, a model missing from PRICES).
    // Throw it again, so Node prints it in full and stops.
    throw error;
  }
  process.exitCode = 1;
}
