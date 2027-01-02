# Step 21: Your Product as an MCP Connector

**Done when** *(mine to write, in my own words)*:

## My choices for this step

In a question dialog on 29 December 2026, before my co-founder recommended anything. Their rows are in `venture/docs/decision-log.md`.

- **Builders use the connector first.**
- **A builder can** see their week, answer its questions and send a receipt. "I've sent everything" stays on Ledger Desk's page. *(2 January 2027, my co-founder's note: step 23 added a tool that says it in the chat too, after a yes. That changes this choice, and is mine to confirm or undo: decision log, 2 January 2027.)*
- **Approval stays on the review page.** The chat only gives our reviewer the link.
- **Money questions:** spend by category and spend by supplier, added up in code.

## My co-founder's case against my main choice

I chose builders first. The other side:

- No builder has told me they use Claude or ChatGPT, so the connector may wait for its first user.
- Our reviewer goes through every week, so they would test it sooner and more often.
- A builder's records would sit in their own AI account, whose terms I haven't checked.

**My answer** *(mine to write)*:

## Instruction 2: the tools on paper

`venture/product/docs/mcp-tools.md` is my co-founder's draft. The step asks me to write the descriptions, so I confirm or rewrite each one.

## Instruction 3: the failing tests

`venture/product/test/mcp/connector.spec.ts` holds 10 tests, my co-founder's drafts. On 29 December 2026 all 10 failed, each at the same first step: the sign-in tables for AI apps don't exist yet (`relation "auth.oauthClient" does not exist`). So they haven't yet shown that they catch each fault they name.

I said yes to three packages that day: `@modelcontextprotocol/server` 2.4.0, `@better-auth/mcp` and `@better-auth/cimd` 1.7.32.

## Instruction 4: the build

Built on 29 December 2026, on my computer only. My 10 tests pass, and so do my co-founder's 18 (`cofounder-tests/connector.spec.ts`).

- **The sign-in for AI apps:** `src/auth.ts` and `migrations/0005_connector.sql`. **The connector:** `src/mcp.ts`. **The tools:** `src/tools/for-people.ts`. **The two pages:** `src/pages/connect-js.ts` and `src/pages/receipt-js.ts`.
- **Do the tests catch faults?** My co-founder broke the code in ten ways, one at a time. The tests noticed nine. The tenth, a log line holding too much, was missed, so test 9 now fixes the line's exact fields, and catches it.
- **The review:** five read-only agents looked for faults and others tried to refute them. Eleven were real and are fixed. Tests hold most of the fixes; four have none yet: the token limit for each address, https being required, the limit of 50 groups, and a week sent back on step 18's release. None let one company see another. The most useful: a refused answer for a mistyped week used to create that week, and a short outage at Claude would have disconnected builders.
- **My co-founder changed its own draft tests** as it built: the made-up app is now linked to the connector's address and sends the page's word, as real ones do, and `cofounder-tests/door.spec.ts` lists the new tables' rights.

**Tried on my computer** (29 December 2026, by my co-founder with my yes; made-up people and records, on Neon's dev branch, where I applied migration 0005):

- A small stand-in app, using Claude Code's public document, connected through the page. Allow gave it a token, and "Don't allow" gave it nothing. Signing out and in again kept the request.
- It listed the weeks, gave where a week stands, and gave totals that match the made-up bank exports. It was refused the review link, as a builder should be.
- A receipt went in through the link. The same one under another name was found, and not added twice.
- This run also explained an old log message, "Network connection lost": the database driver reports a closed connection, and nothing listened. `src/connection.ts` now does, and the log is quiet.

**The MCP Inspector** (instruction 5, 30 December 2026, version 2.21.0 from the command line, by my co-founder with my yes; the connector on my computer, the made-up builder, Neon's dev branch):

| Tried | Result |
| --- | --- |
| Connect with no token, or a made-up one | Told to sign in |
| List the tools | All seven, each with its hints and an output schema |
| `list_weeks`, `get_week_status`, `list_open_questions`, `ask_books`, `get_receipt_upload_link` | Each answered for the made-up company |
| `get_review_link`, as a builder | Refused: only a reviewer may |
| `record_answer`, for a question that doesn't exist | Refused, and nothing kept |
| `list_weeks` with a company in its input | Refused: no tool takes a company |

The Inspector used a token from the small stand-in app, because Ledger Desk lets only Claude and ChatGPT ask a person to connect. So the Inspector's own sign-in wasn't tried, and neither was a real answer through `record_answer`: no question was open.

**Online** (30 December 2026): the staging version runs on Cloudflare's free plan, with the recorded models and Neon's dev branch, so made-up data only. I ran the first upload myself, and said yes to the second. From outside, the pages open, a stranger is told to sign in, and the internal doors are closed.

**In Claude** (30 December 2026, `claude.png`): I added Ledger Desk as a custom connector, signed in and allowed it for the made-up company. Asked how week 2026-W52 is going and what was spent by supplier, Claude used Ledger Desk and answered with the right total, PKR 164,500.00 in 3 payments, and the right next step. Signing in worked on the free plan; whether it always fits the 10 ms of computing time for each request isn't measured.

**In ChatGPT** (30 December 2026, `chatgpt.png`): I added Ledger Desk as a custom MCP server and asked the same question in a new chat. ChatGPT answered with the same total, PKR 164,500 in 3 payments (85,000, 48,000 and 31,500), and the same next step.

**Not checked in either app:** answering an open question, spend by category, and a receipt link. *(1 January 2027: an open question has been answered in both since, on step 22's screen, and in words in Claude. The other two still haven't been tried.)*

**Tool choice (instruction 6): built, not measured yet.** Twenty made-up requests are in `venture/product/evals/tool-selection.jsonl`, drafted by my co-founder with the tool each one expects *(mine to confirm)*. `npm run eval:tools` asks a live model each one and writes the score. The first try, on 29 December 2026, got no answer to any request: my Cloudflare account has no AI credits. So there is no score, and the script now stops at the first refusal. Two more tries on 30 December 2026, on two other accounts, were refused for the same reason. It waits until I buy credits (my choice that day). Twenty requests should cost about one US cent. *(2 January 2027: step 23 added two tools, and three requests for them. There are 23 now, and the target is 21 right, the same nine in ten as before. My co-founder's draft, mine to confirm.)*

**A clash between two tests:** `npm test` in one go can fail now and then with "Invalid OTP". My test 5 in `test/week-worker.spec.ts` moves its clock a day ahead and signs our reviewer in, and the sign-in library then deletes other tests' fresh codes from the database they share. My co-founder proved it with a throwaway test. Sign-in itself isn't at fault. Until I choose a fix, that file is run apart from the rest: `npx vitest run test/week-worker.spec.ts`, then `npx vitest run --exclude '**/week-worker.spec.ts'`. *(31 December 2026: fixed, with no change to my tests. `vitest.config.mts` now gives that file a throwaway database of its own. My co-founder's choice, mine to change. `npm test` in one go then passed three times out of three.)*

**A slow start in another test** (30 December 2026): in my `test/sdk-model.spec.ts`, the first test that asks the Pi worker loads all of it, about 3 seconds alone and over the 5-second limit when the whole suite has just been rebuilt. It then spoils the next few. They pass alone, and with `npx vitest run --testTimeout 30000`. The fix is a longer limit, in that test or for all; which one is mine to choose. *(31 December 2026: my co-founder set 30 seconds for all, in `vitest.config.mts`, because that changes no test of mine. Mine to change.)*

**A gap I should know about:** signing out of Ledger Desk doesn't disconnect an AI app, and there is no "Disconnect" button on Ledger Desk's page yet. A person disconnects in the AI app itself; removing them from the company stops it at once.

## The end-of-step review (instruction 8)

On 30 December 2026 my co-founder ran the Dr. Gilsdorf rounds with separate AI reviewers that could only read files, checked each finding in the code, and fixed what was real. No reviewer found a way from one company to another.

| Round | Correctness | Safety | Clarity | Findings |
| --- | --- | --- | --- | --- |
| 1 | 8 | 8.5 | 7.5 | 19, some of them the same problem |
| 2, after round 1's fixes | 8.5 | 9 | 8.4 | 9, two of them reported twice |
| 3, the newest changes | 8.7 | 9.3 | 8.5 | 4, one of them reported twice |

The last round, in the academy's words: correctness 8.7/10, safety 9.3/10, clarity 8.5/10.

**Fixed:**

- **What the tools say.** The list of weeks said a bank export was missing when it was in. A total for one supplier read as the whole week's. "No questions are open" was said of a week that never came in. A week on step 18's release that was rejected, expired or sent back was shown as waiting, or offered a spreadsheet that doesn't exist.
- **A receipt link** now warns when our reviewer already has the week, because a new receipt stops it from going back on that approval.
- **Someone removed** from a company: their AI app gets no new token, and being invited back doesn't revive the old connection. *(31 December 2026: nor the token it still held, for the hour or less it had left.)*
- **The receipt address,** which anyone can post to, reads no more than one receipt's worth of data.
- **Refusals** and the receipt page's messages are in plain words.
- **Documents** that still said the connector wasn't online, or listed decisions I had already made as open.

Twelve new tests in `cofounder-tests/connector.spec.ts` hold these. My own tests weren't changed.

**The grades stop short of 9.5.** Three rounds are the most the method asks for, so no reviewer has read round 3's own fixes. The fixes went online the same day, with my yes. From outside, the pages open, a stranger is told to sign in, the internal doors are closed, and an upload too large for a receipt is refused. Asked again in ChatGPT afterwards, the list of weeks says the bank export is in, and the earlier connection still worked. Claude hasn't been asked again since. *(It has now, for step 22: see "Instruction 5" in that step's `NOTES.md`.)*

**Found and left open, for me to decide:** items 5 to 7 below.

## Since then: the review of steps 0 to 21 (31 December 2026)

My co-founder reviewed this step's code again with the rest (`venture/docs/review-steps-00-21.md`). What changed here:

- **What the tools say** is true once our reviewer has the week or its check is over: no more "a new check may read it".
- **A link to Ledger Desk's page** says which company it is for, so someone in two companies isn't shown the wrong week. The page asks them to switch.
- **The week's report** says plainly when it can't be read, where it used to hand over a failure as if it were the report.
- **The tool-choice test** stops at any request the model doesn't answer, so a failed run never looks like a score.
- **An app of someone removed from a company** no longer works again by itself if they come back within the hour: they connect it again.
- **An upload can't carry this Mac's settings any more.** `cloudflare.config.ts` refuses any upload that isn't the whole staging one, and the Worker on my Mac is now called `ledger-desk-local`. Its Workflow, Queue and papers' bucket have names of their own too. Because of the new names, the made-up weeks I ran on this Mac before are still on its disk, but nothing reads them any more.
- **The connector's fixes are online since 1 January 2027, 11:45,** with my yes. Nothing had to be connected again because of the upload (ChatGPT's connection ended every hour anyway: see the next line). Claude read the new version by itself the same day, and ChatGPT after "Refresh tools" was pressed in ChatGPT's own settings.
- **ChatGPT's connection lasted only an hour** *(found online on 2 January 2027, in step 23)*. These notes said that an app's connection ends after 30 days without use. That was true of Claude only: ChatGPT never asks to stay connected, so it had to be connected again after each hour. Now Ledger Desk lets a known AI app that can renew stay connected whether it asks or not, and the page where a person allows the app says for how long: until they disconnect it in that app, or the app hasn't used it for 30 days. ChatGPT has renewed by itself since.

## Waiting for me

1. The "Done when" sentence and my answer above.
2. The tool descriptions.
3. The *(mine to fill in)* columns of today's rows in the decision log.
4. My co-founder's defaults, in `venture/product/spec.md`, section 14: an app's token lasts an hour, its connection ends once the app hasn't used it for 30 days, a receipt link lasts 15 minutes, a viewer sees totals without the bank lines behind them, and only Claude and ChatGPT can connect.
5. **Whether an app's connection should end for good after 30 days.** Today each renewal starts another 30, so an app in use never asks again. A fixed end needs a new migration.
6. **A daily limit on emails, before I use my own domain.** One address can be sent up to 480 sign-in codes a day, and one builder can invite any number of different addresses. A daily limit for each address would stop the flood, but someone could use it up to keep a person out for the day.
7. **One line in `venture/product/CLAUDE.md`** says the worker and the connector list the same tools. They share one folder, and each lists its own; only `record_answer` is shared, with the page's chat. *(My co-founder corrected the line on 31 December 2026: mine to read.)*
8. Instruction 7, the talk-through; the practice questions; what I would do differently; and the reflection.
