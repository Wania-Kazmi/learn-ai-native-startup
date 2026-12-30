# Step 21: Your Product as an MCP Connector

**Done when** *(mine to write, in my own words)*:

## My choices for this step

In a question dialog on 29 December 2026, before my co-founder recommended anything. Their rows are in `venture/docs/decision-log.md`.

- **Builders use the connector first.**
- **A builder can** see their week, answer its questions and send a receipt. "I've sent everything" stays on Ledger Desk's page.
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

**Not checked yet:** the MCP Inspector, and Claude and ChatGPT themselves.

**Tool choice (instruction 6): built, not measured yet.** Twenty made-up requests are in `venture/product/evals/tool-selection.jsonl`, drafted by my co-founder with the tool each one expects *(mine to confirm)*. `npm run eval:tools` asks a live model each one and writes the score. The first try, on 29 December 2026, got no answer to any request: my Cloudflare account has no AI credits. So there is no score, and the script now stops at the first refusal. Two more tries on 30 December 2026, on two other accounts, were refused for the same reason. It waits until I buy credits (my choice that day). Twenty requests should cost about one US cent.

**A clash between two tests:** `npm test` in one go can fail now and then with "Invalid OTP". My test 5 in `test/week-worker.spec.ts` moves its clock a day ahead and signs our reviewer in, and the sign-in library then deletes other tests' fresh codes from the database they share. My co-founder proved it with a throwaway test. Sign-in itself isn't at fault. Until I choose a fix, that file is run apart from the rest.

**A gap I should know about:** signing out of Ledger Desk doesn't disconnect an AI app, and there is no "Disconnect" button on Ledger Desk's page yet. A person disconnects in the AI app itself; removing them from the company stops it at once.

## Waiting for me

1. The "Done when" sentence and my answer above.
2. The tool descriptions.
3. The *(mine to fill in)* columns of today's rows in the decision log.
4. My co-founder's defaults, in `venture/product/spec.md`, section 14: an app's token lasts an hour and its connection 30 days, a receipt link lasts 15 minutes, a viewer sees totals without the bank lines behind them, and only Claude and ChatGPT can connect.
