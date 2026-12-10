# Step 5 clean-up

This is everything step 5 created, with how to delete each item. My co-founder never deletes anything: I delete each item myself and write the date in the last column. Step 5 is done only when every row has a date.

My co-founder started this list on 10 December 2026, before the deploy. The Cloudflare rows are filled in when we deploy (instruction 6).

| # | What | Where | How I delete it | How I check it's gone | Deleted on |
| --- | --- | --- | --- | --- | --- |
| 1 | The Neon project `ledger-desk-toolkit`, with everything in it: the `production` branch, the `neondb` database, the roles `toolkit_owner` and `toolkit_worker`, and the `notes` table with its four made-up rows | Neon | In Neon's Console, open the project's **Settings** page and choose **Delete project**. Neon keeps a deleted project for 7 days, so I can still restore it until then | The project is no longer in the Console's list of projects | |
| 2 | The Neon CLI's sign-in (the profile `DEFAULT`), which can manage every project in my Neon account | `~/.config/neon/credentials.json` on my Mac | `! npx neon@latest profile remove DEFAULT` | `! npx neon@latest profile list` shows no signed-in account | |
| 3 | The three files that hold keys or point at my account: `.dev.vars` (the two roles' connection strings), `.env.local` (Neon's admin connection) and `.neon` (which project this folder is linked to) | `venture/toolkit/cloud-afternoon/`, all three git-ignored | Delete them in Finder. Command-Shift-Period shows hidden files | They no longer appear in the folder, with hidden files shown | |
| 4 | Local data from `wrangler dev` and the tests (`.wrangler/`), and the build's bundle (`dist/`) | `venture/toolkit/cloud-afternoon/`, both git-ignored | Delete both folders in Finder | They no longer appear in the folder | |
| 5 | Cloudflare: the Worker `ledger-desk-toolkit`, its Durable Object namespace and its `DATABASE_URL` secret | Cloudflare *(added when we deploy)* | `! npx wrangler delete` removes the Worker, its Durable Objects and its secrets | *(added when we deploy)* | |
| 6 | Wrangler's sign-in to my Cloudflare account | My Mac | `! npx wrangler logout` | `! npx wrangler whoami` says I'm not signed in | |

**Kept on purpose:**

- **Neon's plugin for Claude Code** (Neon's skills and MCP server, installed for my user account), for later steps.
- **The code in this folder,** which I commit.
- **`node_modules/`,** which is git-ignored.
