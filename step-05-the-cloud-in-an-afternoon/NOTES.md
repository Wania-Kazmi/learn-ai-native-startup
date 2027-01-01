# Step 5: The Cloud in an Afternoon

**Done when** (my co-founder's draft, mine to confirm or change; reworded on 10 December 2026 for my choice B): a Worker named `ledger-desk-toolkit` has run on Cloudflare with `/hello`, `/count/<company>` and `/rows`; three tests prove that one made-up company can't read the other's rows in Neon, even when it asks for them, and that a query with no company set sees nothing; run as the table's owner, each test failed while row-level security wasn't forced; and everything I made is deleted, as `CLEANUP.md` records.

- **Who wrote what.** My co-founder (Claude Code) drafted these notes in my voice, from the official docs it checked on 10 December 2026. The parts only I can see are marked *(mine to fill in)*.
- **Corrected on 11 December 2026:** the reviewers and skeptics in these notes were AI, not people: Claude agents that my co-founder ran. The grades came from AI too. My co-founder added "AI" where the notes didn't say so (11 December 2026, after I said "fix them").
- **Session.** Step 5 started in the same session as the second review of steps 3 and 4, not in a new one, so step 1's new-session check is still open.
- **11 December 2026, from the review of steps 0 to 6:** my co-founder added 12 tests to `test/wall.spec.ts`: three that call `/rows` end to end against Neon, four writes across the wall, each tried as both roles (8 tests, each inside a block that always rolls back, so nothing is ever saved), and one for a new rule that a company id can't be empty. Of 33 tests, 32 passed and 1 was skipped: the empty-id test waited until I added the rule myself with `npm run db:no-empty-company` (`migrations/0002_company_id_not_empty.sql`). I ran it the same day (it printed "Done: notes refuses an empty company_id."). My co-founder then turned the skip into a normal test, so a missing rule now fails it, and all 33 pass. With FORCE removed (`npm run db:unforce`), 8 tests should now fail, not 4: a prediction, not yet seen failing, because `db:unforce` changes the live database, so only with my OK. The same day, the older test that the Worker's role can't add a row was moved into the same always-undo block, and `npm run db:migrate` was changed to add the empty-id rule to a table it creates.
- **Where it stands** (10 December 2026): the Worker was deployed, checked and deleted. The toolkit then moved to `cf`, with nothing deployed again. All 21 tests pass. What's left is mine, in **Still open** at the end.
  - *11 December 2026:* 33 tests, all pass, since I added the empty-id rule that day (above).

## Before anything is deployed

The step says nothing is deployed until a billing notification is set and the Neon plan's limits are written down.

### Cloudflare

- **Billing alert:** none, and none needed. I use Cloudflare's free plan and haven't set up billing, so there's nothing to charge (my answer on 10 December 2026). Cloudflare's budget alerts are "available to Pay-as-you-go accounts only" ([budget alerts](https://developers.cloudflare.com/billing/manage/budget-alerts/)), and its Usage Based Billing notification needs a Professional plan or higher ([available notifications](https://developers.cloudflare.com/notifications/notification-available/)). So a free account offers neither. The free plan's hard limits, below, protect me instead. On 10 December 2026 the academy changed this instruction to set the alert with cf (`npx cf alerting policies create`, alert type `billing_usage_alert`). That alert type is the same usage-based billing notification: `npx cf docs search` returned Cloudflare's page saying it needs "a Professional plan or higher" ([usage-based billing notifications](https://developers.cloudflare.com/billing/understand/usage-based-billing/#usage-based-billing-notifications)), and cf's own help says some alert types "depend on entitlements or account type". So nothing changes for me. Checking my own account's list of alert types would need a cf sign-in; I didn't make one.
- **What protects me on the Workers Free plan instead:**
  - I add no payment method to the account.
  - Past 100,000 requests a day, Cloudflare returns Error 1027 instead of charging ([limits](https://developers.cloudflare.com/workers/platform/limits/)).
  - Past any Durable Objects free limit, "further operations of that type will fail with an error" ([Durable Objects pricing](https://developers.cloudflare.com/durable-objects/platform/pricing/)).
- **Workers Free limits:** 100,000 requests a day, reset at midnight UTC, and 10 ms of CPU time per request (time spent waiting for Neon doesn't count). Durable Objects, which are SQLite-backed only on this plan: 100,000 requests, 13,000 GB-s, 5 million rows read and 100,000 rows written a day, and 5 GB stored in total.
- **Which account:** my Wrangler sign-in reaches four Cloudflare accounts. The one named after the email I sign in with is the one this step uses. The other three are named after other emails. The deploy goes only to the first one: my co-founder pins its account ID for the deploy command and checks it first. This was checked on 10 December 2026.
- **Two-step sign-in:** *(mine to fill in: on or not)*. Cloudflare recommends it for every account ([two-factor authentication](https://developers.cloudflare.com/fundamentals/user-profiles/2fa/)).

### Neon

- **Spending notification:** none on the Free plan. Neon offers them only on its paid Launch and Scale plans ([spending notifications](https://neon.com/docs/introduction/spending-notifications)).
- **Free plan limits** ([plans](https://neon.com/docs/introduction/plans), [pricing](https://neon.com/pricing)). On 10 December 2026 my co-founder checked through Neon's API that my organization is on the Free plan (`free_v3`), with 10 branches per project:
  - 1 GB of storage per project, and 20 GB across all projects. Going over blocks writes.
  - 100 CU-hours of compute per project a month. When they run out, the project's compute is suspended until the next month.
  - 5 GB of data transfer out per project a month, with the same suspension.
  - 10 branches per project, and 100 projects.
  - The compute sleeps after 5 idle minutes, and the first query after that waits a moment while it wakes.
  - No card is needed, and none of these limits deletes data.
- **My project:** `ledger-desk-toolkit`, Postgres 18, default branch `production`, as `neon init` and Neon's API showed on 10 December 2026.

## Choices

**Defaults my co-founder used.** Each can be changed, with a reason in the decision log:

- The Worker is `ledger-desk-toolkit`, and the two made-up companies are two shops, `shop-a` and `shop-b`, as the step's README suggests.
- The Worker reaches Neon with Neon's serverless driver over HTTP, through the pooled connection string, as [Neon's Cloudflare guide](https://neon.com/docs/guides/cloudflare-workers) does. The book's lab uses Hyperdrive with node-postgres instead, which adds one more Cloudflare resource to create and delete. Neon's own agent skill (`neon-postgres`, checked on 10 December 2026) now says "On Cloudflare, use `node-postgres` with Cloudflare Hyperdrive", and also says to keep a project's existing driver. My co-founder kept the serverless driver; switching is my call.
- The Durable Object is declared with `exports` in `wrangler.jsonc`, the way Cloudflare's docs now recommend for new Workers, not with the older `migrations` list. Since the move to cf, it is declared the same way in `cloudflare.config.ts`.
- `compatibility_date` (now `compatibilityDate` in `cloudflare.config.ts`) is today's date in UTC, because Cloudflare rejects a date later than today's UTC date.
- Table changes (making the roles, and the migration) go through Neon's direct connection, and the Worker through the pooled one, as Neon's agent skill recommends.
- `.env.local`, which Neon's CLI writes, holds Neon's admin connection (`neondb_owner`). Only `npm run db:roles` uses it, to make the two roles. Wrangler, and `cf dev`, which runs through Wrangler, ignore it while `.dev.vars` exists.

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
- **Sign-in:** I signed in with my browser. This sign-in can manage every project in my Neon account, and it's saved in `~/.config/neon/credentials.json`. I sign it out at the end (`CLEANUP.md`). *Update, 31 December 2026:* not now: the product has used this sign-in since step 16, so it stays until I decide otherwise (the note above row 3 in `CLEANUP.md`).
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
- **A limit, in the toolkit only:** on my Mac, `wrangler dev` also gives the Worker `OWNER_DATABASE_URL`, because the wall tests read it from `.dev.vars`. The code never reads it, and the deployed Worker gets only `DATABASE_URL`. The move to cf fixed this: with `cf dev`, the Worker gets only `DATABASE_URL` (see below).

### Before the deploy: an independent security check (10 December 2026)

My co-founder had four AI reviewers (Claude agents, not people) read the code from four angles:
- secrets;
- the database wall;
- what anyone on the internet could do once it's deployed;
- the deploy and the clean-up.

They only read files, and never opened the key files. Each angle's findings then went to an AI skeptic, who tried to disprove them.

- **13 findings; 12 held up, and none blocked the deploy.** The one rejected: anyone can create new counters through `/count/<anything>`. That's the toolkit's design, and the free plan's limits stop it from costing anything.
- **Two were worth fixing before the deploy,** both in my co-founder's own plan:
  - Only the deploy was pinned to my account, not the command that adds the secret or the delete. Now every Wrangler command is pinned. The secret goes in with one command that never shows the value and can only pick up the Worker's line (in `wrangler.jsonc` then; in `cloudflare.config.ts` since the move to cf).
  - After the clean-up, the wall tests can't run, but the end-of-step review reruns every check. Now the clean-up has two parts: the public Worker goes right after the checks, and the Neon project goes at the very end, after a last recorded run of all the tests.
- **Smaller fixes:**
  - ten broken patterns restored in the folder's `.gitignore` (for example `_.log` instead of `*.log`), which came from Cloudflare's project template, `create-cloudflare` 2.75.6;
  - the key files are now emptied from the Trash, not just moved there;
  - the Worker's logs and my workers.dev subdomain are listed in `CLEANUP.md`;
  - I check the address in `cloud.png` before committing it.
- **Two new tests:**
  - the only policy on `notes` is exactly the one in the migration, so a change that let an unset company through would fail;
  - the Worker's role can only read `notes`: it can't empty the table (TRUNCATE, which row-level security doesn't cover), it has no rights on the schema, and it belongs to no other role.
- **All 21 tests passed.**

### Instruction 6: deployed (10 December 2026)

- **The deploy.** My co-founder deployed `ledger-desk-toolkit` with Wrangler 4.172.1, pinned to my own Cloudflare account. Wrangler created the `CompanyCounter` Durable Object namespace with it, and the Worker's only binding is `env.COUNTER`. Version `3fa665ee-4b45-40cf-bb4f-834956f21766`, on its workers.dev address.
- **The first minute.** `/hello` answered at once. For under a minute, `/count` returned Cloudflare's error 1042 and `/rows` a 404. Both came from Cloudflare, not from my code: some of Cloudflare's servers didn't know the new Worker yet. After the delete, the address gave the same 1042, so it means "no Worker here". A minute after the deploy, every route answered as it should.
- **The counters, in the cloud.** Each company kept its own count: over three rounds, shop-a went from 1 to 6 while shop-b went from 1 to 3.
- **`/rows` before the Worker had its key:** a 500 with only "the database query failed". It named no host and no role, and didn't fall back to showing any rows.
- **The key.** I put `DATABASE_URL` in myself with the pinned one-line command. It first checked that the line names `toolkit_worker`, and it never showed the value. Wrangler answered "Success! Uploaded secret DATABASE_URL". `wrangler secret list` shows that one name and nothing else (it never shows values), so `OWNER_DATABASE_URL` never left my Mac.
- **The wall, in the cloud** (three rounds, all the same):
  - shop-a got only its own two rows, and shop-b only its own two;
  - shop-a asking for shop-b's rows got an empty list;
  - with no company header, `/rows` refused with a 400.
- **`cloud.png`** (in this folder) shows the three `/rows` calls on the deployed Worker, which I ran myself: shop-a, shop-b, and shop-a asking for shop-b's rows. My co-founder checked it before saving it here. The only part of the address that comes from my account is its workers.dev name, a plain word, so there was nothing to crop or blur. *(1 January 2027: the name itself is taken out here, because a later test version's address may hold it too. The picture still shows it.)*
- **Deleted** (`CLEANUP.md` row 1, 10 December 2026). I ran the pinned delete myself.
  - Under `!` there's no terminal to answer "Are you sure?", so Wrangler answered yes itself, then said "Successfully deleted ledger-desk-toolkit".
  - It also warned that it couldn't check for Cloudflare Containers, because its sign-in isn't allowed to look at them. This Worker never had any: `wrangler.jsonc` declares none, and the deploy listed only the Durable Object.
  - **Checks:** the address now answers 404, and Wrangler, pinned to my account, says the Worker doesn't exist and finds no secret for it.
  - **Still mine:** the dashboard's Durable Objects page should no longer list `CompanyCounter`.

### Moving to the Cloudflare CLI, cf (10 December 2026)

The academy moved its steps from Wrangler to `cf` 1.0, Cloudflare's new command-line tool, and asked developers to move their own steps too. Step 5's Worker had already been deployed and deleted with Wrangler, so nothing was deployed again.

- **What changed** (all in `venture/toolkit/cloud-afternoon/`):
  - **cf itself:** `cf` 1.0.0 is a dev package of this folder, run with `npx cf`. It needs Node 24.22 or later, so I updated Node from 24.18 to 24.24 with the official installer.
  - **The settings:** `npx cf migrate --dry-run` showed the plan, then `npx cf migrate` made `cloudflare.config.ts` (cf's settings, in TypeScript) and `wrangler.config.ts` (Wrangler's build settings: source maps). It left no TODO items. cf reads only `cloudflare.config.ts` now. `wrangler.jsonc` stays, marked unused, until a deploy with cf, as Cloudflare advises.
  - **Why `--force`:** `cf migrate` refuses to run while anything in the fork is uncommitted. The only other change was the bypass line in `.claude/settings.json`, which the migration doesn't touch.
  - **The counter:** the Worker now reaches its counter objects as `ctx.exports.CompanyCounter`, and the tests as `exports.CompanyCounter`. The `env.COUNTER` binding that `cf migrate` wrote failed the type check, a known Cloudflare issue. Cloudflare's docs say a Worker reaches its own class through `ctx.exports`, which is typed. The class is still SQLite.
  - **The keys:** `cloudflare.config.ts` declares `DATABASE_URL` by name only. It doesn't declare the owner's key, `OWNER_DATABASE_URL`, so a deploy can't take it. `vitest.config.mts` hands it to the wall tests from `.dev.vars` instead.
  - **Scripts:**
    - `dev` and `start` run `cf dev`;
    - `build` runs the type checks, then `cf build`;
    - `deploy` runs `cf deploy`;
    - `cf-typegen` runs `cf workers types`.
    - `package.json` now says `"type": "module"`, as cf asks.
  - **Types:** `cf workers types` writes them into `.cloudflare/types`, from `cloudflare.config.ts`. They replace `worker-configuration.d.ts` (made by `wrangler types`) and `src/env.d.ts`, both deleted. `.cloudflare/` is git-ignored.
  - **CI:** my fork has no CI workflow, so none calls Wrangler.
- **Checks** (all passed, with nothing deployed and no sign-in):
  - **Both type checks.**
  - **A type probe** in my co-founder's scratch folder: the counter's `increment()` is typed and a wrong method fails; the old `COUNTER` binding is gone; the owner's key isn't in the Worker's types.
  - **`npx cf build`.** The build's settings show:
    - `CompanyCounter` as a SQLite Durable Object;
    - `DATABASE_URL` as a secret with no value;
    - previews off and source maps on.
  - **The bundle** holds no connection string, no Neon host and no `OWNER_DATABASE_URL`. One look-alike match is the Neon driver's own code, which builds an address at run time.
  - **`npx cf deploy --prebuilt --dry-run`** said "Dry run" and uploaded nothing.
  - **`cf dev`** on my Mac:
    - `/hello` answered;
    - shop-a's counter went 1, 2, 3 while shop-b's was 1;
    - a bad company name got a 400.
    - In local runs the Worker now gets only `DATABASE_URL`. Wrangler used to hand it every line of `.dev.vars`.
  - **All 21 tests**, the 12 wall tests included, against my Neon database.
- **Signing in:** cf keeps its own sign-in, separate from Wrangler's. I'm not signed in to cf (`npx cf auth whoami` says "Not logged in"), and none of these checks needed it. A deployed Worker would now get its key with `npx cf workers secrets update`. The pinned line is in `cloudflare.config.ts`'s comment.
- **Optional:** cf sends Cloudflare anonymous usage data, separately from Wrangler. `npx cf cli telemetry disable` turns that off.
- **My agent's command rules** (`.claude/settings.json`, from the academy's new [Cloudflare CLI guide](../docs/cloudflare-cli-with-your-agent.md), 10 December 2026). The old rules named only Wrangler, so after the move a deploy through `cf` no longer made Claude Code ask first. My co-founder added the `cf` rules next to Wrangler's:
  - **Run without asking:** `npm run dev` and `npx cf dev`, as well as the tests.
  - **Ask me first:** every deploy, rollback, delete and remote D1 migration, with `cf`, Wrangler or `npm run deploy`. The rules start with `*`, so they also catch a command with `CLOUDFLARE_ACCOUNT_ID=...` in front.
  - **Always refused:** setting a secret with `cf` or Wrangler. I set each key myself.
  - **Proof:** `npx cf workers secrets update TEST_ONLY` was refused, with and without `CLOUDFLARE_ACCOUNT_ID=...` in front. `npx cf build`, then `npx cf deploy --prebuilt --dry-run`, ran (upload 203.36 KiB, nothing sent). Claude Code's docs say an "ask" rule still stops a command in bypass mode, and that deny and ask rules see past a `NAME=value` in front ([permissions](https://code.claude.com/docs/en/permissions)). Did a prompt appear for that dry run? *(mine to fill in: yes or no)*
  - **Not covered:** a command I type myself with `!` may skip these rules. I set secrets that way, or in my own terminal.
- **Fork synced** with the academy on 10 December 2026, after committing the move. Its four new changes merged with no clash. They move the whole academy to `cf`, add the [Cloudflare CLI guide](../docs/cloudflare-cli-with-your-agent.md) and change step 5's billing alert to a `cf` command (see **Billing alert** above).

### Instruction 7: what we deployed, what it would cost, what breaks first (10 December 2026)

My co-founder researched this from Cloudflare's and Neon's official pages on 10 December 2026, and two separate AI reviewers (Claude agents, not people) checked every figure against the pages again. Prices change: these are that day's.

**Where each piece runs**

- **The Worker:** on Cloudflare's network, in whichever data center receives each request, usually one near the shop. There is no server of mine.
- **The counters:** each company's object lives in one Cloudflare data center, picked on its first use, and never moves. Later calls, from anywhere, are sent there.
- **The key (`DATABASE_URL`):** Cloudflare holds it, encrypted and tied to this one Worker. Nobody can read it back once it's set. Where Cloudflare stores it isn't documented.
- **Neon:** in the one region I picked when I made the project, which can't change. Its compute sleeps after 5 quiet minutes. Every `/rows` call travels from the Worker to that region.
- **The logs:** Cloudflare keeps them 7 days. With no data-location setting, they may be stored in any of Cloudflare's core data centers.
  - **Checked on 11 December 2026** (my co-founder read Cloudflare's own pages that day): 7 days is right for my free account. Since 1 December 2026, Workers Logs follow [Cloudflare Observability pricing](https://developers.cloudflare.com/observability/pricing/), and that page gives the Free plan "Seven days of retention". (The [Workers Logs](https://developers.cloudflare.com/workers/observability/logs/workers-logs/) page's "Maximum log retention period" of 7 days is the most any plan keeps, so it doesn't settle the Free plan by itself.) `CLEANUP.md` row 2 said 3 days. My co-founder corrected it to 7 days the same day, so both files now agree.

**What it would cost.** Each customer is a small shop making 100 requests a day: 50 to `/count` and 50 to `/rows`.

| | 10 shops, in business hours | 1,000 shops, round the clock |
| --- | --- | --- |
| Free plans | $0 a month, with room to spare. The tightest is Neon: about 75 of its 100 compute hours | $0, but it doesn't hold. 100,000 requests a day is exactly Cloudflare's Free daily limit, and Neon runs out of compute hours on about day 17 |
| Cheapest paid plans | About $13 a month ($5 Workers Paid and about $8 on Neon Launch). It buys nothing this size needs | About $24 a month ($5 Workers Paid and about $19 on Neon Launch): about 2.4 cents a shop |

Neon's 100 compute hours a month are shared by every branch in the project, so my own tests and dev work use the same hours.

**What would break first**, with the step that fixes it:

1. **Any caller picks the company.** `/rows` trusts the `x-company-id` header and `/count` trusts the URL. Anyone who guesses `shop-a` reads shop-a's notes: a cross-tenant leak from day one. Step 20 takes the company from the sign-in, and step 30 proves it.
2. **A public address with no sign-in and no limit.** Steps 20, 24 and 29 fix these:
   - one script sending about 1.2 requests a second uses the account's whole Free day, and every Worker on the account stops until midnight UTC;
   - each new name on `/count` makes an object that stays stored, so a script could fill the Free plan's 5 GB in about four days, and that doesn't reset;
   - one `/rows` call every 5 minutes keeps Neon awake and uses up its month.
3. **Neon waking up.** After 5 quiet minutes Neon sleeps, and the next query waits a few hundred milliseconds. It's worst with 2 or 3 pilot shops: about 4 queries in 10. It means a slow answer, not an error.
4. **Neon Free's compute hours.** They run out once the database is busy more than about 13 hours a day. Then every `/rows` fails until next month. Step 26 expects a paid Neon plan.
5. **Cloudflare Free's daily limit.** It's 100,000 requests a day for the whole account, reached at 1,000 shops, or sooner with bots or tests. Workers Paid ($5) removes it, from step 26 or launch.
6. **`/count` doesn't catch errors.** If a counter call fails, the shop sees Cloudflare's error page 1101. Step 35.
7. **Later, as data grows:**
   - there's no index on `notes.company_id`, so every `/rows` reads every company's rows (step 28);
   - `/rows` returns all of a shop's rows, with no paging.

**Not documented, so these are guesses:**

- how many rows one counter read or write counts as;
- whether counter calls count toward Cloudflare's Free daily limit (if they do, it comes at 667 shops);
- the size of one log event;
- what a route does by default when the Free limit is reached.

**My turn:** I explain the row-level security policy back, in my own words, and my co-founder corrects me.

- *(mine to fill in)*

### A fix from the review of steps 0 to 21 (31 December 2026)

- **A mistyped database address would have been printed, password included.** When Neon's driver can't read an address, its error shows all of it. The two small database commands (`scripts/db.mjs` and `npm run db:no-empty-company`) now read the address first (`scripts/address.mjs`). One that can't be read is named by its setting only. Three tests of my co-founder's hold that (`test/address.spec.ts`), and the nine tests of instruction 3 still pass. My tests of the wall between companies weren't run again: they need the live practice database.

## Gilsdorf grades (instruction 8, 10 December 2026)

My co-founder ran the academy's end-of-step prompt: the tests, the submission checklist item by item, then grades out of 10 with evidence, improved in rounds. Nothing was committed or pushed.

**Checks**

- Both type checks: clean.
- All 21 tests passed, the 12 wall tests against Neon included (10 December 2026, 21:02 my time).
- A scan of the step's 26 committed text files (the toolkit, these notes, the decision log, the agent's rules) found no connection string, Neon password or host, account ID, email address, token or workers.dev address.

**The checklist**

| Item | Where it stands |
| --- | --- |
| Fork synced | Done, 10 December 2026 |
| Work in `venture/`, notes here | Done once I commit these notes |
| No secrets, personal details or customer data | The scan above found none |
| Billing notification before the first deploy | Not possible on a free account. **Billing alert**, at the top, explains why and links Cloudflare's pages |
| Connection string only in `.dev.vars` and Worker secrets | Yes. The Worker is deleted, so now only `.dev.vars` holds it |
| Tenant isolation, proven by tests | Yes: instruction 5, with FORCE removed and put back, and in the cloud in instruction 6 |
| `cloud.png` and `CLEANUP.md` | `cloud.png` is saved. Rows 1 and 2 are done or need nothing; rows 3 to 7 wait for the very end |
| "Done when", what I did, grades, what I'd do differently | "Done when" is mine to confirm. What I'd do differently is mine, below |
| Practice questions, decision log, reflection | Mine |
| Tag | Only when I say so |

**Grades**

| Area | Before | After round 1 | Evidence |
| --- | --- | --- | --- |
| Correctness | 9 | 9.5 | Tests, type checks and the build pass. Instruction 7's figures were checked twice against official pages. Five lines still described Wrangler after the move; round 1 updated them |
| Safety, tenant isolation, privacy | 9 | 9.5 | The wall was proven red, then green, and held in the cloud. A deploy can't take the owner's key. The agent can't set a secret, proven by test. The scan is clean. The `cf` rules filled the gap the move had made |
| Clarity | 8.5 | 9.5 | Round 1 added **Where it stands** at the top, this section and the missing checklist parts, and marked what changed with the move. The notes are long because they keep the step's history; **Still open** lists what's left |

The last round, in the academy's words: correctness 9.5/10, safety 9.5/10, clarity 9.5/10.

**Still not checked:** whether my own Cloudflare account can create a billing alert (it needs a `cf` sign-in), and the dashboard's Durable Objects page (mine).

## What I would do differently

- *(mine to fill in)*

## Still open

- **Fill in** two-step sign-in above *(mine: on or not)*. Cloudflare recommends it, but the deploy doesn't wait for it.
- **Confirm or change** the "Done when" sentence. It was reworded for my choice B.
- **Write** my *Why* and *What would change it* for choice B in `venture/docs/decision-log.md`.
- **Instruction 6** (deployed, checked, `cloud.png` saved, Worker deleted). One check left, mine: in the Cloudflare dashboard, the Durable Objects page no longer lists `CompanyCounter`.
- **The move to cf:** confirm or change my co-founder's two choices (the counter through `ctx.exports`; the owner's key only in `vitest.config.mts`), and write my *Why* in `venture/docs/decision-log.md`.
- **Instruction 7:** my explanation of the row-level security policy, in its section above. Then my co-founder corrects it.
- **The dry run:** did a prompt appear? *(mine: yes or no, in the command rules above)*
- **Then** the ten practice questions on my own, without AI (score and missed domains here), what I would do differently, and my reflection.
- **At the very end,** after the review rounds:
  - ~~`npm run db:no-empty-company`~~: done 11 December 2026 (I ran it myself), and the test that was skipped now runs;
  - optionally, with my OK: `npm run db:unforce`, the tests (the 8 predicted failures, recorded here), then `npm run db:force` straight after;
  - a last run of all the tests, recorded here;
  - the rest of `CLEANUP.md`: rows 3, 5 and 6. Rows 4 and 7, the two sign-ins, stay for now, because the product uses them (its "Read this first" note, 31 December 2026).

## Reflection

- **What I learned:**
- **What was hard, and how I got past it:**
- **What I will learn next on my own:**
