# Step 5 clean-up

This is everything step 5 created, with how to delete each item. My co-founder never deletes anything: I delete each item myself and write the date in the last column. Step 5 is done only when every row has a date.

- **Order** (my co-founder's default, which I can change): the public part goes first, right after the checks in instruction 6. The private parts go last, after the end-of-step review in instruction 8, so the wall tests can still run during the review rounds.
- **The same account every time.** My Wrangler sign-in reaches four Cloudflare accounts. Every Wrangler or cf command here that reaches Cloudflare runs from `venture/toolkit/cloud-afternoon/` and starts with `CLOUDFLARE_ACCOUNT_ID=<my account ID>`, the account named after my own sign-in email, the same one the deploy used. My co-founder gives me each command with the ID filled in when it's time. The ID isn't written in this file, because my fork is public.
- **Running a command:** in Claude Code, I type `!` in front of it. In Terminal, I run it as it is.

## First: right after the checks (instruction 6)

| # | What | Where | How I delete it | How I check it's gone | Deleted on |
| --- | --- | --- | --- | --- | --- |
| 1 | The Worker `ledger-desk-toolkit`, its Durable Object namespace (`CompanyCounter`, with the counters in it) and its `DATABASE_URL` secret | My own Cloudflare account | `CLOUDFLARE_ACCOUNT_ID=<my account ID> npx wrangler delete`, from this folder, only once `cloud.png` is saved. Run with `!`, Wrangler answers its own "Are you sure?" with yes. The secret goes with the Worker, and Cloudflare's API docs say a Worker's own Durable Object namespaces do too ([Delete Worker](https://developers.cloudflare.com/api/resources/workers/subresources/beta/subresources/workers/methods/delete/)). The check confirms it | Its `/hello` address no longer answers. `CLOUDFLARE_ACCOUNT_ID=<my account ID> npx wrangler deployments list` says the Worker doesn't exist. The dashboard's **Workers & Pages** list no longer shows it, and its **Durable Objects** page no longer shows `CompanyCounter` | 10 December 2026. My co-founder checked the address (404) and Wrangler (the Worker doesn't exist). The dashboard check is mine: *(to do)* |
| 2 | The Worker's logs (observability is on) | Cloudflare | Nothing to delete: Workers Logs expire on their own after the Free plan's retention period (7 days; corrected on 11 December 2026 from 3 days, see the note below this table) | They stop appearing in the dashboard after that | *(expires on its own)* |

**Row 2, corrected on 11 December 2026:** row 2 said the logs are kept 3 days, and my step 5 notes said 7. My co-founder checked Cloudflare's own pages that day. Since 1 December 2026, Workers Logs follow [Cloudflare Observability pricing](https://developers.cloudflare.com/observability/pricing/), and that page gives the Free plan "Seven days of retention". My account is on the free plan, so 7 days applies. The logs from 10 December 2026 should be gone by about 17 December 2026.

## Last: after the end-of-step review (instruction 8)

**Read this first (31 December 2026, from my co-founder's review of steps 0 to 21).** My product came after this list, and it uses some of the same things:
- **The product has its own Neon project, `ledger-desk`. Never delete that one.** Row 3 is only about `ledger-desk-toolkit`, this exercise's project.
- **The two sign-ins stay for now.** The product has used Neon's since step 16 and cf's since step 21. For rows 4 and 7, write "kept: the product uses it" and the date in the last column, and end them when I no longer build from this Mac. Wrangler's own sign-in, in row 7, may still be ended: only the read-only look at the online Workflow uses it.
- Row 5's three files are this folder's own, not the product's, so they can go.

**Before row 3:** the empty-id rule is in the live database since 11 December 2026 (`npm run db:no-empty-company`, which I ran myself), so all the wall tests run. Optionally, with my OK: `npm run db:unforce`, the tests (8 should fail), then `npm run db:force` straight after. Then I run all the tests once more and write the date and the result in `step-05-the-cloud-in-an-afternoon/NOTES.md`. After row 3, the wall tests (12 until 11 December 2026, 24 since) can't run any more, so that recorded run is the wall's evidence. The 9 local tests, the type checks and the build still run.

| # | What | Where | How I delete it | How I check it's gone | Deleted on |
| --- | --- | --- | --- | --- | --- |
| 3 | The Neon project `ledger-desk-toolkit`, with everything in it: the `production` branch, the `neondb` database, the roles `toolkit_owner` and `toolkit_worker`, and the `notes` table with its four made-up rows | Neon | In Neon's Console, open the project's **Settings** page and choose **Delete project**. Neon keeps a deleted project for 7 days, so I can still restore it until then | It's no longer in the Console's list of projects | |
| 4 | The Neon CLI's sign-in (the profile `DEFAULT`), which can manage every project in my Neon account | `~/.config/neon/credentials.json` on my Mac | `npx neon@latest profile remove DEFAULT` | `npx neon@latest profile list` shows no signed-in account | |
| 5 | The three files that hold keys or point at my account: `.dev.vars` (the two roles' connection strings), `.env.local` (Neon's admin connection) and `.neon` (which project this folder is linked to) | This folder, all three git-ignored | Delete them in Finder, then empty the Trash. Or select them and press Option-Command-Delete to delete them at once. Command-Shift-Period shows hidden files | They're not in the folder, and not in the Trash | |
| 6 | Local data from `wrangler dev`, `cf dev` and the tests, with my co-founder's two helper scripts (`.wrangler/`); the old Wrangler build's bundle (`dist/`); and cf's build output, generated types and local data (`.cloudflare/`) | This folder, all three git-ignored | Delete the three folders, then empty the Trash | They're not in the folder | |
| 7 | Wrangler's sign-in, which reaches four Cloudflare accounts, and cf's own sign-in if I ever make one (cf doesn't reuse Wrangler's: on 10 December 2026, `npx cf auth whoami` said "Not logged in") | My Mac | `npx wrangler logout`, and `npx cf auth logout` if I signed in to cf | `npx wrangler whoami` and `npx cf auth whoami` both say I'm not signed in | |

## Kept on purpose

- **Neon's plugin for Claude Code** (Neon's skills and its MCP server, installed for my user account), for later steps.
- **My account's workers.dev subdomain:** it belongs to the whole account, not to this Worker, and stays after row 1.
- **The code in this folder,** which I commit.
- **`node_modules/`,** which is git-ignored.
