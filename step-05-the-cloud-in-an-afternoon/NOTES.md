# Step 5: The Cloud in an Afternoon

**Done when** (my co-founder's draft, mine to confirm or change; reworded on 10 December 2026 for my choice B): a Worker named `ledger-desk-toolkit` has run on Cloudflare with `/hello`, `/count/<company>` and `/rows`; three tests prove that one made-up company can't read the other's rows in Neon, even when it asks for them, and that a query with no company set sees nothing; run as the table's owner, each test failed while row-level security wasn't forced; and everything I made is deleted, as `CLEANUP.md` records.

- **Who wrote what.** My co-founder (Claude Code) drafted these notes in my voice, from the official docs it checked on 10 December 2026. The parts only I can see are marked *(mine to fill in)*.
- **Session.** Step 5 started in the same session as the second review of steps 3 and 4, not in a new one, so step 1's new-session check is still open.

## Before anything is deployed

The step says nothing is deployed until a billing notification is set and the Neon plan's limits are written down.

### Cloudflare

- **Billing alert:** *(mine to fill in: whether my account offers one, and what I set)*. Cloudflare's budget alerts are "available to Pay-as-you-go accounts only" ([budget alerts](https://developers.cloudflare.com/billing/manage/budget-alerts/)), and its Usage Based Billing notification needs a Professional plan or higher ([available notifications](https://developers.cloudflare.com/notifications/notification-available/)). So a new free account may offer neither. Where to look: **Manage Account → Billing → Billable Usage → Create budget alert**, and **Notifications** (called **Alerts** in newer dashboards) **→ Add**.
- **What protects me on the Workers Free plan instead:**
  - I add no payment method to the account.
  - Past 100,000 requests a day, Cloudflare returns Error 1027 instead of charging ([limits](https://developers.cloudflare.com/workers/platform/limits/)).
  - Past any Durable Objects free limit, "further operations of that type will fail with an error" ([Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)).
- **Workers Free limits:** 100,000 requests a day, reset at midnight UTC, and 10 ms of CPU time per request (time spent waiting for Neon doesn't count). Durable Objects, which are SQLite-backed only on this plan: 100,000 requests, 13,000 GB-s, 5 million rows read and 100,000 rows written a day, and 5 GB stored in total.
- **Two-step sign-in:** *(mine to fill in: on or not)*. Cloudflare recommends it for every account ([two-factor authentication](https://developers.cloudflare.com/fundamentals/user-profiles/2fa/)).

### Neon

- **Spending notification:** none on the Free plan. Neon offers them only on its paid Launch and Scale plans ([spending notifications](https://neon.com/docs/introduction/spending-notifications)).
- **Free plan limits** ([plans](https://neon.com/docs/introduction/plans), [pricing](https://neon.com/pricing)), *(mine to check against the Console's Billing page)*:
  - 1 GB of storage per project, and 20 GB across all projects. Going over blocks writes.
  - 100 CU-hours of compute per project a month. When they run out, the project's compute is suspended until the next month.
  - 5 GB of data transfer out per project a month, with the same suspension.
  - 10 branches per project, and 100 projects.
  - The compute sleeps after 5 idle minutes, and the first query after that waits a moment while it wakes.
  - No card is needed, and none of these limits deletes data.
- **My project:** `ledger-desk-toolkit`, default branch `production`, as `neon init` showed on 10 December 2026.

## Choices

**Defaults my co-founder used.** Each can be changed, with a reason in the decision log:

- The Worker is `ledger-desk-toolkit`, and the two made-up companies are two shops, `shop-a` and `shop-b`, as the step's README suggests.
- The Worker reaches Neon with Neon's serverless driver over HTTP, through the pooled connection string, as [Neon's Cloudflare guide](https://neon.com/docs/guides/cloudflare-workers) does. The book's lab uses Hyperdrive with node-postgres instead, which adds one more Cloudflare resource to create and delete. Neon's own agent skill (`neon-postgres`, checked on 10 December 2026) now says "On Cloudflare, use `node-postgres` with Cloudflare Hyperdrive", and also says to keep a project's existing driver. My co-founder kept the serverless driver; switching is my call.
- The Durable Object is declared with `exports` in `wrangler.jsonc`, the way Cloudflare's docs now recommend for new Workers, not with the older `migrations` list.
- `compatibility_date` is today's date in UTC, because Cloudflare rejects a date later than today's UTC date.
- Table changes (making the roles, and the migration) go through Neon's direct connection, and the Worker through the pooled one, as Neon's agent skill recommends.
- `.env.local`, which Neon's CLI writes, holds Neon's admin connection (`neondb_owner`). Only `npm run db:roles` uses it, to make the two roles. Wrangler ignores it while `.dev.vars` exists.

**Required by the step, not a choice:** the Worker and the tests never connect as `neondb_owner` or as any role made in Neon's Console. On Neon those roles have BYPASSRLS, so they skip row-level security even when it is forced ([Neon](https://neon.com/docs/guides/rls-query-execution)). The roles are made with SQL instead, as in the book's lab.

**My decision: which role owns the `notes` table.** Forcing row-level security changes anything only for the table's owner. So the test the step asks for, one that fails when FORCE is removed, needs an owner without BYPASSRLS. On 10 December 2026 I chose **(B)**. It's in `venture/docs/decision-log.md`, where my *Why* and *What would change it* are still *(mine to fill in)*.

- **(A) The Worker's own role owns the table.** One role, made with SQL. Without FORCE the Worker sees both shops' rows; with it, only one shop's, exactly as the README asks. Cost: as the owner, the Worker's role can also switch row-level security off or drop the policy, so a bug or an injected query in the Worker could take the wall down.
- **(B) Two roles, as in the book's lab.** An owner role makes and owns the table, and the Worker connects as a second role that may only read. The same three tests run as both roles: without FORCE, the owner's runs fail and the Worker's still pass. That shows both what FORCE does and why the Worker shouldn't own the table. Cost: two roles, two passwords and two connection strings in `.dev.vars` (the owner's never leaves my Mac), and more setup in Neon.

## What I did

### Instruction 3: a Worker and a Durable Object, on my Mac (10 December 2026)

- **The project.** My co-founder made `venture/toolkit/cloud-afternoon/` with Cloudflare's project creator (`npm create cloudflare@2.75.6`, TypeScript, no Git, no deploy). It installed Wrangler 4.172.1, Vitest 5.0.5 and Cloudflare's Vitest plugin 1.11.1, then added Neon's driver, `@neondatabase/serverless` 1.2.2. I said yes to both installs.
- **Tests first.** My co-founder wrote nine tests in `test/index.spec.ts` before the code, and all nine failed on the creator's starter code. They test:
  - `/hello`;
  - that two shops' counters stay apart;
  - that the count is kept in the object named `company:<company>`;
  - that the count survives the object leaving memory;
  - that a bad company name is refused;
  - three checks `/rows` makes before it touches the database;
  - that any other address isn't found.
- **The code.** `src/index.ts` has the three routes and the `CompanyCounter` object, and `src/notes.ts` reads the notes table as one company. Then all nine tests passed, and both TypeScript checks (the Worker's and the tests') were clean.
- **On my Mac** (`wrangler dev`, no account needed):
  - `shop-a` counted 1, 2, then 3, while `shop-b` counted 1, then 2, in between;
  - `/count/Shop-A` was refused with 400.
- **Why the object's name decides whose counter it is.** `getByName("company:shop-a")` always reaches the same single object, and no other object can read that object's storage. So the name is the key to a company's state: whoever picks the name picks whose counter changes. Here the name comes from the URL, so any caller can add to any shop's counter. From step 20 on, the company comes from the sign-in, never from the request.
- **Other defaults my co-founder used:**
  - company ids are lower-case letters, digits and dashes, up to 40 characters;
  - `/rows` reads the company from an `x-company-id` header, and `?company=` asks for one company's rows by name, to show that asking for another shop's rows returns nothing;
  - the Worker has one public address, with preview addresses turned off;
  - the count is kept in the object's storage, not in memory;
  - `/rows` logs only the kind of error, never its message, which could name the database's address.
- **Optional:** Wrangler sends Cloudflare anonymous usage data. `npx wrangler telemetry disable` turns that off.

### Neon, set up with Neon's own CLI (10 December 2026)

I made the project `ledger-desk-toolkit` in Neon's Console, then gave my co-founder Neon's setup prompts. It ran Neon's CLI. Here is what that changed:

- **The CLI** ran as `npx neon@latest` (version 9.15.3). Installing it for every project on my Mac needs my administrator password.
- **Sign-in:** I signed in with my browser. This sign-in can manage every project in my Neon account, and it's saved in `~/.config/neon/credentials.json`. I sign it out at the end (`CLEANUP.md`).
- **Neon's plugin for Claude Code** (Neon's skills and its MCP server) was already installed for my user account. `neon init` reinstalled the same version, and its skill matches the one on neon.com. Its MCP server isn't signed in, and doesn't need to be while the CLI is.
- **`neon init`** linked this folder to my project (`.neon`, git-ignored), wrote `neon.ts` and added `@neon/config` and `@neon/env` to `package.json`. `neon.ts` holds Neon's starter settings: Auth off, the default branch unchanged, and new branches expire after 7 days. It also pulled five Neon values into `.env.local` (git-ignored). `neon config plan` and `neon deploy` found nothing to change.

### Instruction 4: Neon with row-level security (10 December 2026)

- **The two roles.** I ran `npm run db:roles` myself, after declining when my co-founder asked to run it. It made `toolkit_owner` and `toolkit_worker` with SQL (`migrations/0000_roles.sql`), and neither can skip row-level security. It wrote their connection strings into `.dev.vars` (git-ignored, never printed). Their passwords were made at random on my Mac and sent as settings of one transaction, so no SQL text or query history holds them.
- **The table.** I ran `npm run db:migrate` myself. As `toolkit_owner`, it created `notes` with row-level security enabled and forced, the policy, and read-only access for `toolkit_worker` (`migrations/0001_notes.sql`). Then it added two made-up rows for each shop.
- **`/rows`** reads in one read-only transaction: it sets `app.company_id` with `set_config(..., true)` from the `x-company-id` header, then reads the rows (`src/notes.ts`).
- **`.dev.vars.example`** has placeholders for both connection strings.
- **The policy, line by line** (my co-founder's explanation; I explain it back in instruction 7):
  - `ALTER TABLE notes ENABLE ROW LEVEL SECURITY` turns the wall on. From then on, a row is visible only if a policy allows it, and with no policy, no row is.
  - `ALTER TABLE notes FORCE ROW LEVEL SECURITY` makes the wall hold for the table's owner, `toolkit_owner`, too. Without it, the owner sees every row.
  - `CREATE POLICY notes_by_company ON notes` names the rule and the table it guards.
  - `FOR ALL` applies it to reading, adding, changing and deleting rows.
  - `USING (company_id = current_setting('app.company_id', true))` decides which rows a query can see or change: only those whose `company_id` is the company set for this transaction. The `true` means "no error if it isn't set". Then it gives nothing (or an empty string, on a connection used before), which matches no row. So no company set means no rows.
  - `WITH CHECK (company_id = current_setting('app.company_id', true))` refuses, with an error, a new or changed row that belongs to another company.
  - `GRANT SELECT ON notes TO toolkit_worker` lets the Worker's role read, and nothing else. It can't add, change, delete or empty the table.
  - In `/rows`, `set_config('app.company_id', ..., true)`: the `true` makes the setting last only until the transaction ends, so it can't leak into the next request on the same connection.

### Instruction 5: proving the wall (10 December 2026)

- **The tests** are in `test/wall.spec.ts`. The three wall tests run twice, as `toolkit_worker` and as `toolkit_owner`. Four more check the setup: neither role can skip row-level security, `toolkit_owner` owns `notes`, row-level security is on and forced, and the Worker's role can't add a row.
- **With FORCE:** all 19 tests passed (the 9 from instruction 3, plus the 10 wall tests).
- **FORCE removed** (`npm run db:unforce`): 4 failed and 6 passed.
  - As `toolkit_owner`, shop A saw 4 rows instead of its 2.
  - Shop A asking for shop B's rows got B's 2 rows instead of none.
  - With no company set, it saw all 4 rows instead of none.
  - The "forced" check failed.
  - As `toolkit_worker`, all three still passed. FORCE matters only for the table's owner, which is why the Worker doesn't own it.
- **FORCE back on** (`npm run db:force`): all 19 tests passed again.
- **Build** (`npm run build`): the type checks passed, and Wrangler bundled the Worker without deploying it: 203.34 KiB, 54.94 KiB compressed.
- **On my Mac, against Neon** (`wrangler dev`):
  - `/rows` as `shop-a` returned its 2 rows, and as `shop-b` its 2;
  - `shop-a` asking for `shop-b`'s rows got an empty list;
  - with no company, it was refused with 400;
  - the Worker loaded only `.dev.vars`, never `.env.local`.
- **A limit, in the toolkit only:** on my Mac, `wrangler dev` also gives the Worker `OWNER_DATABASE_URL`, because the wall tests read it from `.dev.vars`. The code never reads it, and the deployed Worker gets only `DATABASE_URL`.

## Still open

- **Fill in** every *(mine to fill in)* above: the billing alert and two-step sign-in. Check Neon's limits against the Console's Billing page.
- **Confirm or change** the "Done when" sentence. It was reworded for my choice B.
- **Write** my *Why* and *What would change it* for choice B in `venture/docs/decision-log.md`.
- **Instruction 6:**
  - sign Wrangler out and back in to my academy Cloudflare account only;
  - deploy, once I approve it;
  - put the Worker's `DATABASE_URL` in myself with `wrangler secret put`;
  - call the three routes;
  - save a screenshot of `/rows` as `cloud.png`;
  - finish `venture/toolkit/cloud-afternoon/CLEANUP.md`, then delete everything myself.
- Then instructions 7 and 8, the practice questions and my reflection.

## Reflection

- **What I learned:**
- **What was hard, and how I got past it:**
- **What I will learn next on my own:**
