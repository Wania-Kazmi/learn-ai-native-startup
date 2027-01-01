# Step 2: How AI Workers Work — Notes

**Done when:** my tiny worker for Ledger Desk has run once for real on a made-up builder's bank line; `trace.json` shows each call's tokens, cost and time, with a total under five cents; its tests run with no key and all pass, including some that replay that run and one that proves the turn cap stops the loop; my Console workspace has a monthly spending limit; and these notes explain the six words in my own words.

> My co-founder drafted this sentence, because I asked it to work through step 2 without stopping and to use its recommended options. I still have to confirm it or change it.

## How this session ran

- Instruction 1 asks for a new session for step 2, but I didn't start one. I asked my co-founder to carry straight on in the same session. So step 1's open check (that auto mode is off in a new session) waits for my next new session.
- For the night of 9 December 2026, at my request, my co-founder removed the line `"disableBypassPermissionsMode": "disable"` from `.claude/settings.json`, so I can work without permission prompts. At the end of that night, my co-founder put the line back, before I committed that file.
- The worker uses Claude Opus 5.5 with server-side fallback switched on. If Claude declines a request for safety reasons, the API reruns it on another Claude model inside the same call. (The API is Anthropic's service that my code calls over the internet with my key. Each call is paid for by its tokens.) My co-founder switched fallback on because Anthropic's Claude API guidance, which comes with Claude Code, says to ship it from day one for Claude Opus 5.5. I can ask for it to be removed.
  - *Out of date since step 6: see "Changed in step 6" below.*
- **Corrected on 11 December 2026:** the reviewers and graders in these notes were AI: Claude agents that my co-founder ran, not people. My co-founder added "AI" where the notes didn't say so (11 December 2026, after I said "fix them").

## Changed in step 6 (11 December 2026)

The rest of these notes describe the worker at the end of step 2. Since then:

- **Model:** the worker's default model is now Claude Haiku 5.5 (`MODEL` in `src/loop.ts`), not Claude Opus 5.5. I chose it on 10 December 2026, after step 6's eval. My reason in the decision log: "It is as accurate as Opus for a small test." On the 20 golden lines, Opus got 17 right and Haiku 16. Both were right on all 16 lines where my answer is a category code. Every miss was on the 4 lines where my answer is NONE. Haiku costs about 1/39 as much: $0.0053 for its 20 jobs against $0.2083 for Opus's 20 (`eval-report.md`), or about $0.0003 a job against $0.0104.
- **Fallback:** server-side fallback is now sent only for Claude Opus 5.5 and Claude Sonnet 5.5 (`FALLBACK_MODELS` in `src/loop.ts`), because Claude Haiku 5.5 doesn't accept it. A declined Haiku call simply ends the run as "refused".
- **Tests:** the replay tests in `test/loop.test.ts` now pass the recorded model, Claude Opus 5.5, by name, because my real run was made with it. A new test checks that a Haiku run sends no fallback.
- **Eval:** step 6 added an eval with Promptfoo on 20 golden lines, 5 of them held out: `eval/`, `golden/`, `promptfooconfig.yaml`, `provider.ts`, `src/prices.ts` and `eval-report.md`. The prices moved from `src/loop.ts` to `src/prices.ts`. Step 6's notes have the details.
- **Instructions (changed on 11 December 2026, after my decision):** the worker may now answer NONE (it can tell what the payment was, but no category in the list fits) or ASK (the bank line alone can't tell, so only the owner could say). It ends every answer with one last line, such as `Category: 5010`, for the eval's checker to read. The old instructions said "suggest exactly one category", so the worker could never give the NONE that 4 of my golden answers expect (`venture/docs/review-steps-00-06.md`, point 1).
- **Real runs (changed on 11 December 2026):** `npm run worker` now saves each new run in its own file in `runs/`, named by its model and start time. It never writes over `trace.json` or `fixtures/recorded-run.json` (`src/run.ts` and `src/run-file.ts`).
- **My real run** (9 December 2026, below) used Opus and the old instructions, so its recorded answer has no `Category:` line. It shows how the worker answered then.

## What I did

Set up `venture/toolkit/tiny-worker/` (TypeScript in strict mode, Node 24.18, Vitest). Before anything else, checked that Git ignores `.env` and `node_modules/` and keeps `.env.example`. One line per file:

- `package-lock.json`: written by npm when it installs the packages. It records the exact version of each one, so a later install gets the same versions.
- `package.json`: two commands. `npm test` checks the code for type mistakes (such as passing text where the code expects a number), then runs the tests from saved answers: no API call, no key, no cost. `npm run worker` runs the worker once for real: only it calls the API, so only it needs my key and costs money.
- `tsconfig.json`: strict settings for the type check. They also allow only TypeScript that Node 24 can run directly, with no build step.
- `.env.example`: shows where the key goes, with a placeholder. The real key goes only in `.env`, which Git ignores.
- `src/tool.ts`: the one tool, `lookupCategories`. It returns the chart of accounts (10 categories) of a made-up small house builder with three houses.
- `src/task.ts`: the one job: suggest a category for the made-up bank line "SUNRISE CEMENT DEPOT 85,000.00 DR".
- `src/loop.ts`: the agent loop, its two caps (at most 5 model calls, and no new call once the run has cost more than 5 cents), the cost of each call and the trace.
- `src/run.ts`: runs the worker once for real, then saves `trace.json` and the model's answers in `fixtures/recorded-run.json`.
- `test/loop.test.ts`: 14 tests, with no key, no network and no cost. 11 replay saved answers; 3 check how a call's cost is worked out.
- `fixtures/handmade-*.json`: six sets of answers written by hand for the tests, each marked as handmade: a model that keeps asking for the tool, one call that costs too much, cheap calls that add up past the cap, a refusal before any output, a refusal partway through a tool request, and an answer cut off.

## Test results

- Before the real run: the type check passed, and 7 of the 12 tests passed. The other 5 replay my real run, so they had to wait for it.
- Failing first: with the turn cap removed on purpose, the turn-cap test failed ("The loop called the model more times than the fixture has answers"). With the cap back, it passed.
- After the real run: `npm test` passed all 12 tests, with no key and no network.
- After the code review (below): `npm test` passes all 14 tests. Each new or changed check was shown failing first, on purpose:
  - With the turn-cap fix (the new `break` on the last call) removed, the turn-cap test failed, because the tool ran 5 times instead of 4 ("expected [ …(5) ] to have a length of 4 but got 5").
  - With the dollar cap changed to look at one call instead of the whole run, the new test failed ("expected 'turn cap' to be 'dollar cap'").
  - With the refusal check removed, both refusal tests failed ("expected 'answered' to be 'refused'").
  - With the trace recording the wrong stop reason, the trace test failed ("expected 'answered' to be 'tool_use'"). With only the tool's name dropped, it failed again ("expected [ null, null ] to deeply equal [ 'lookupCategories', null ]").
  - With every fix back, all 14 passed.
- Started without the key (plain `node src/run.ts`, which, unlike `npm run worker`, doesn't load `.env`), the worker stops at once with "ANTHROPIC_API_KEY is not set..." and makes no call.
- My terminal sets none of `ANTHROPIC_API_KEY`, `ANTHROPIC_AUTH_TOKEN`, `ANTHROPIC_BASE_URL`, `ANTHROPIC_CUSTOM_HEADERS` or `ANTHROPIC_PROFILE` (checked without printing any value). These settings could give the worker another key or sign-in, or change where its calls go and what is sent with them. So the real run used the key in `.env` and went to Anthropic's own API. A key set in the terminal would win over the one in `.env`, so I keep it only in `.env`.

## Code review

My co-founder had AI reviewers (Claude agents, not people) check the worker from three angles: correctness, the academy's rules and safety, and clarity for me as a reader. A second AI reviewer then tried to disprove each finding. 26 of the 42 findings held up and 16 didn't. None of the fixes changes what the worker sends to the API, so my recorded run still matches the code. The main fixes:

- **Turn cap:** on the fifth and last call, the loop no longer runs the tool, because no call is left to send its result back. With a tool that changes something, such as recording an expense, that change would have happened without the model ever hearing of it.
- **Dollar cap:** a new test proves the cap adds up the whole run's cost, not just one call's.
- **Refusals:** a second test covers a refusal that comes partway through a tool request. The half-written request never runs.
- **Only my academy key:** the worker won't start without `ANTHROPIC_API_KEY`. Otherwise it could quietly use another sign-in saved on this computer and bill a workspace without my spending limit.
- **Clearer messages:** no internet connection now says so, instead of "API error undefined". An API error is printed once. And if an error comes after some calls, the worker says how many were billed.
- **Clearer comments:** the API's stop reason for one call is now kept apart from why the whole run stopped (`RunStopReason`). The comments also explain thinking, the system prompt, "beta" and "SDK", what `strict` does and doesn't promise, and how the cost of a call where a fallback model answered is added up.
- **Rejected for step 2, kept in mind for step 18:** the model copies the business ID from the task into the tool's input. Here there is one made-up business, so nothing can leak. In the product, the company must come from the sign-in, never from the model.

## My real run

My co-founder ran `npm run worker` once for me on 9 December 2026, with my key from `.env`. The table is from `venture/toolkit/tiny-worker/trace.json`; the answer's words are kept in `fixtures/recorded-run.json`, because `trace.json` holds no answer.

| Call | Model | Input tokens | Output tokens | Cost (USD) | Time | Stop reason | Tool asked for |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | claude-opus-5-5 | 551 | 56 | 0.003324 | 3.4 s | tool_use | lookupCategories |
| 2 | claude-opus-5-5 | 1,022 | 102 | 0.006128 | 3.4 s | end_turn | none |

- **Stop reason:** `tool_use` means the model asked for a tool and waits for its result; `end_turn` means the model finished its answer.
- **Stopped because:** the model answered. **Total cost:** $0.0095, under the $0.05 cap.
- **How a call's cost is worked out:** Claude Opus 5.5 costs $4 per million input tokens and $20 per million output tokens (the prices in `src/loop.ts`). Call 1: 551 × $4 ÷ 1,000,000 + 56 × $20 ÷ 1,000,000 = $0.002204 + $0.00112 = $0.003324.
- **Answer:** 5010, Materials: cement and steel, because the payee is a cement supplier and "DR" means money went out. It added a check: if the payment also covered bricks, sand or gravel, that part belongs in 5020.
- The second call reads almost twice as many tokens as the first. The API remembers nothing between calls, so the loop sends the whole conversation again: the task, the model's request for the tool, and the tool's result. Every call also sends the system prompt and the tool's description, and both count as input tokens.
- Neither `trace.json` nor `fixtures/recorded-run.json` contains a key.

## Checks with my co-founder

- **Three questions after the walk-through (1 of 3 right).** I missed two. Call 2 reads more tokens because the loop sends the whole conversation again, not because the model keeps notes. And our own code runs the tool when the model asks for it, not an MCP server.
- **Five "talk it through" questions (3 of 5 right).** I got right that the model sees only what our code sends, that an MCP server is one standard door for Claude, ChatGPT and our own worker, and that money never moves without a person's approval checked in code. I missed two. The worker runs only when something starts it and stops at its answer or a cap, so it doesn't "loop all night"; schedules come in step 19. And a bigger model doesn't make an AI Worker: a job, tools, memory, limits, a reviewer and a cost per result do.
- No decision came out of these checks. The step's three decisions (a made-up builder instead of a bakery, the model and its fallback, and the two caps) are already in `venture/docs/decision-log.md`, dated 2026-12-09.

## Still open: only I can do these

- Confirm that my Console workspace has a monthly spending limit, and record the amount and why in the decision log as my own decision. (The Console limit covers the whole month; the dollar cap in my code covers one run. The code checks that cap only after a call is paid for, so a run can end above five cents, by up to one call's cost.)
- Confirm or change the "Done when" sentence my co-founder drafted.
- Read the three step-2 rows in the decision log (my co-founder wrote them while I let it use its recommended options), and confirm or change each one.
- Fill in every empty section below.
- Read the whole diff, then commit, tag and push, when I decide.

## The six words, in my own words

- **Model:**
- **Token:**
- **Tool:**
- **Agent loop:**
- **MCP server:**
- **AI Worker:**

## Dr. Gilsdorf grades

My co-founder ran the academy's end-of-step prompt (`docs/panaversity-ai-method.md`). Three separate AI graders (Claude agents, not people), which could only read files, graded each area out of 10. After each round, my co-founder fixed what they found and ran the tests again.

| Round | Correctness | Safety, tenant isolation and privacy | Clarity |
| --- | --- | --- | --- |
| 1 | 9.0 | 9.4 | 8.5 |
| 2 | 9.3 | 9.5 | 9.0 |
| 3 (the last) | 9.6 | 9.7 | 9.3 |

The last round, in the academy's words: correctness 9.6/10, safety 9.7/10, clarity 9.3/10.

- **Correctness 9.6:** the loop stops on the model's answer, at 5 calls or once the run passes 5 cents, whichever comes first. Every cost in the trace, the fixtures and these notes adds up. Each test checks what its name says, and each new or changed check was shown failing first. The prices in `src/loop.ts` match Anthropic's Claude API guidance that comes with Claude Code.
- **Safety, tenant isolation and privacy 9.7:** no key in any file I will commit, and Git ignores `.env`. The worker won't run without my academy key. All the data is made up. There is one made-up business, so no tool can reach another company's data. The decision log says honestly who decided.
- **Clarity 9.3:** the notes and the comments explain the API, tokens, stop reasons, both caps, message roles and blocks in plain words. Round 3's last small fixes were made after the grading and not graded again: what "type mistakes" means, what `as` does, why the five terminal settings matter, and that every call also resends the system prompt and the tool's description. Round 3 also added `.dev.vars.*` to the root `.gitignore`, so the per-environment secret files that Cloudflare's tools can use later stay out of Git.
- **Tests:** all 14 pass after every round.
- **Still open:** only my own items, listed under "Still open" above.
- **Not checked:** how server-side fallback behaves in a real decline (my run had none), and the Console spending limit, which only I can confirm.

## What I would do differently

## Practice questions

Score: /11. Domains of my misses:

## Reflection

- What I learned:
- What was hard, and how I got past it:
- What I will learn next on my own:
