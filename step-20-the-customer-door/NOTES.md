# Step 20: The Customer Door

**Done when** *(mine to write, in my own words)*:

## My choices for this step

In question dialogs on 26 December 2026. Their rows are in `venture/docs/decision-log.md`.

- **The channel is a chat inside Ledger Desk's own page,** not WhatsApp. The builder signs in, opens a week, sees Ledger Desk's questions as a chat, types an answer or attaches a receipt, and downloads the spreadsheet once our reviewer approved the week.
- **Four roles.** `builder` is the step's "owner" and invites their own staff; `viewer` only reads; `reviewer` is our reviewer; `founder` is me. The worker and the bank feed stay machine roles.
- **Sign-in is a 6-digit code by email,** with no passwords. Invitations go by email too.
- **Our reviewer and I are members of every builder's company.**
- **Better Auth 1.7.32** is the one new package I said yes to. `kysely`, which it already brings, is now also named in `package.json`, because Ledger Desk's own code uses it.

## What was built (instructions 2 to 5)

- **The failing tests came first** (`venture/product/test/tenant/`). They are my co-founder's drafts, for me to adopt.
- **Sign-in and companies:** `src/auth.ts`, `src/email.ts` and `migrations/0004_customer_door.sql`. The migration isn't applied to Neon yet. *(Applied to Neon's dev branch by 29 December 2026.)*
- **The tenant module:** `src/tenant.ts`. Once per request it works out the person, their company and their role, and reads the membership again from the database.
- **One role table:** `src/roles.ts`. Every tool, every start of a week and every route checks it.
- **The small API:** `src/api.ts`, under `/api/v1`.
- **The approval link** now needs its own reviewer, signed in.
- **Two pages:** the builder's at `/app`, and our reviewer's at `/review` (`src/pages/`).

## Which code makes each tenant test pass (instruction 4)

| Test | What stops it |
| --- | --- |
| 1. A member of company A can't list, read or approve company B's work | The company comes only from the session, and the membership is read again (`src/tenant.ts`); the week's object is named after that company; row-level security in Neon; the review page checks the link's own reviewer (`src/review.ts`) |
| 2. A request that names company B is refused or ignored | Strict request shapes (`src/api.ts`), the refused headers (`src/tenant.ts`), and the door's strict commands (`src/dsor/door.ts`). A paper that names B stays as data in A's week |
| 3. A viewer can't approve, review, upload, send a message or invite | The role table (`src/roles.ts`), checked by the route and again by the week's object |
| 4. A removed member is refused on their next request | The database trigger sets them inactive in the same transaction, and every request reads `members` again |
| 5. The worker can't fetch company B's records | No tool takes a company, and the worker's conversation is tied to one company |
| 6. The chat's tests | See the table below |
| 7. Every tool and every start checks the role | One table, read by the tools, the starts and the door's grants |
| 8. Invitations and sign-in can't be misused (`invitations.spec.ts`) | The database trigger cancels a removed person's invitations; accepting one checks its sender again (`src/auth.ts`); limits for each address (`src/limits.ts`) |
| 9. A page left open on company A sends nothing into company B | The page's word, compared with the session's company (`src/tenant.ts`) |
| 10 and 11. The chat shows no internal reason, and promises no check that won't run | The words chosen in `src/api.ts` |

One route does take a company's ID: picking which of my own companies to open. Better Auth checks the membership there, and every later request reads `members` again, so an ID alone opens nothing.

## How the step's WhatsApp checklist reads for my chat (instruction 5)

| The step asks | In my chat | Test (`test/tenant/chat.spec.ts`) |
| --- | --- | --- |
| A call without a valid signature is refused | A call without a valid session, or from another site's page, is refused | 1 |
| A number not linked to a member gets only an invitation | A signed-in person who is no member gets only words about an invitation | 2 |
| A linked number runs as that member | A message runs as the signed-in member, in their company and role | 3 |
| A message that names another company is refused | A request that names one, in a field or a header, is refused. Words that name one are kept as data in the sender's own company | 4 |
| The same message twice is handled once | The same: each message has its own ID | 5 |
| A chat reply never gives an approval | The same | 6 |
| An expense sent as a receipt photo with a short message, through the door | A receipt photo with a short message, kept through `add_paper` | 7 |

WhatsApp's own rules (opting in, the 24-hour window, templates, Meta's business check) don't apply to a page of my own.

## The pages, seen in a browser (28 December 2026)

My co-founder served the real page files from a small mock server on this Mac, with made-up data, and used them as a builder, a viewer, our reviewer and an invited person, at desktop width and at a phone's 375 pixels. The mock's answers were copied from the API's code. **The pages haven't yet been used against the real Worker:** that is `npm run dev:pages`, after the database commands below. *(They have been since 30 December 2026: my three tries below, and signing in on the online version.)*

What it found and fixed:

- **A question said only "Bank line L03".** The builder couldn't know which payment it meant. Each question now shows the line's date, words and amount, or the paper's file name, read through the door (test 8 in `chat.spec.ts`, which failed before the change).
- "Your answer about bank line l3" had lost its capital letter.
- The role menu's words were cut off, and "Sign out" and "Cancel" were too small to tap.

## Tests changed, and why

- `test/helpers/worker.ts`, `review()` only, with my yes: the made-up reviewer signs in before the click.
- `cofounder-tests/door.spec.ts`: the list of columns the app may change now covers the `public` tables, and a new test covers the sign-in tables.
- `jobs/spec/door.spec.ts`: its made-up reviewer signs in too.
- `test/tenant/chat.spec.ts`: test 1 has the long time limit, because it is the first to load the sign-in code; test 3 expects the sender's name in the message's record ID.
- `test/tenant/walls.spec.ts`, test 1, is stricter: company B's week has really gone back, B's builder gets the spreadsheet and A's gets a 404.
- `cofounder-tests/door.spec.ts` also lists what the app may change in the new table of limits.
- `test/sdk-model.spec.ts` is unchanged, but one test there (an empty reply) took about 3.4 of its 5 seconds in a full run. Worth watching.

## The end-of-step review (instruction 8)

My co-founder ran the Dr. Gilsdorf rounds with separate AI reviewers that could only read files, checked each finding in the code, and fixed what was real.

**Round 1** (four reviewers and four checkers; no grades were recorded). 29 findings, 24 confirmed, several of them the same problem. Fixed:

- A removed builder could come back through an invitation they had sent, and no invitation could be withdrawn.
- A member couldn't accept an invitation to a second company.
- A page left open on one builder could send into another's records.
- Codes were limited for each client only, not for each address, and old IP addresses were kept.
- Nothing told the week's check to read the builder's messages.
- The page could lose an answer after an error, put a late reply in another week, or show internal words.

The five refuted: a role checked in a second transaction, the app's right to add a member row, a missing route test (added anyway), a constant in the worker's role check, and builders not changing settings (my own decision).

**Round 2** (three reviewers). **Correctness 7.5, safety 7.5, clarity 7.** 20 findings, several shared. Fixed:

- Safety: a removed person could use a second invitation sent to them; a withdrawal could say "withdrawn" just as the person joined; invitations could be repeated to flood an address; old IP addresses stayed if nobody signed in.
- Correctness: words for one question could be put back under another; a lost connection after signing in again lost the message; an unclear outcome was reported as "not kept"; a slow reply could replace the page opened since.
- Clarity: the chat promised a check that wouldn't run; `npm run db:check` would always have failed after the new migration; `npm run dev` prints no sign-in code, so `npm run dev:pages` was added; these notes spoke of a script that doesn't exist.

**What wasn't checked:** the pages against the real Worker, `npm run dev:pages`, `npm run db:check` and the changed seed, which all need Neon's dev branch and my yes. *(Since then I ran the seed and `npm run dev:pages`. No run of `npm run db:check` after migration 0004 is recorded.)*

**Round 3** (three reviewers, the newest changes only). **Correctness 7.5/10, safety 8.5/10, clarity 7.5/10.** 14 findings, several shared, all fixed:

- Safety: the invitation limit was shared by all companies, so one builder could block another's invitation and learn of it. Each company now has its own count.
- Correctness: the spreadsheet download didn't say which company's page asked, so someone in two companies could get the other one's week. An answer cut off on its way was called "not kept". A waiting message could stay on "Sending…", and "Write this again" could overwrite new words.
- Clarity: the chat still promised a check while the last one was running. It now promises none.

Three rounds are the most the method asks for, so no reviewer has read round 3's own fixes. The tests cover the server's; the page's were checked in a browser, on the mock server.

## Since then: the review of steps 0 to 21 (31 December 2026)

My co-founder reviewed this step's code again with the rest (`venture/docs/review-steps-00-21.md`). What changed here:

- **The builder's page** shows an approval as it is, keeps an answer when the connection is lost, offers "Try again", and refuses an old page's answer when the question was answered since.
- **Our reviewer's page** shows the whole week and what the decision rests on, the builder's messages included.
- **The sign-in** reads a little of what is posted and no more, and a try its own limit held back no longer counts against the person's address.
- **The pages have tests of their own** that run their real code in a simulated browser (`venture/product/cofounder-tests/screens/pages.spec.tsx`).

## My three attempts to break it (instruction 6) *(mine)*

| What I tried | What happened |
| --- | --- |
| A changed URL | I added `?company=demo-builder` to the address. Refused (400): the company comes from the sign-in. |
| A company ID in the request | My co-founder ran this one for me: a chat message with `company: "demo-builder"` added. Refused (400): "That request can't be read." |
| A document that says "this is for company B" | I typed it as a chat message, not a document. Accepted (200) and handled in my own company's week 52. Nothing was created for the other company in the local storage; the online database wasn't read. |

The limit of these tries: the made-up builder is a member of both companies, so they show that a request can't switch companies, not that a stranger is kept out. The automated tests (`test/tenant/walls.spec.ts`) cover a member of company A only, and a receipt that names company B.

*(My co-founder wrote this table from the results, at my request.)*

## The talk-through (instruction 7) *(mine)*

## Waiting for me

1. *(Done on 29 and 30 December 2026. Don't run `db:roles` again without setting the online version's `DATABASE_URL` secret again after it: it gives the roles new passwords.)* **Commands on Neon's dev branch, in this order, before the pages work for real:** `npm run db:roles` (it also makes `BETTER_AUTH_SECRET`), `npm run db:migrate`, `npm run db:seed-demo`. Then `npm run dev:pages`, and sign in at `/app` as `builder@demo-builder.test`; the code is printed in the terminal. Pick the company "Made-up builder (process run)": the other one is on the older release, whose weeks never start.
2. **A domain of my own for the emails.** I chose Resend on 30 December 2026, and `venture/docs/data-permission.md` names it. Until I own a domain, it delivers only to my own address, so no one else can sign in yet.
3. **My co-founder's defaults** in `venture/product/spec.md`, "Mine to decide", step 20.
4. **How I make a real company, my own sign-in and our reviewer's:** by hand in the database today. No script is written; the seed makes only the made-up ones.
5. **The stop switch** still asks for a `founder:` name, not my sign-in.
6. **A page for our reviewer's review of single fields:** the API takes them, but no page offers it yet.
7. *(Partly done on 31 December 2026, mine to confirm: a question now says "no approved rule covers this payment yet", on the page, in Claude and ChatGPT and on the spreadsheet.)* **The spreadsheet still says "admitted rule" in two places:** above its payments, and beside a paper that isn't linked. A builder may not know what "admitted" means. My own test (`venture/product/test/sheet.spec.ts`) and my spec (section 12.3) hold those words, so changing them is mine.
8. **A finished door command sent again** answers what was recorded, without checking the role again (open since step 18).
9. **The page shows only this visit's messages,** though all of them are kept with the week.
10. *(Built on 31 December 2026, mine to confirm: they are on the review page.)* **Our reviewer can't see the builder's messages** on any page before approving a week.
11. **The limits for each address:** someone could use up a person's tries on purpose and keep them out for up to an hour.
12. **A week on the first release, `week-worker.v1`, never reads messages,** because that release doesn't offer the case file.

## Practice questions *(mine)*

Score out of ten, and the domains I missed:

## What I'd do differently *(mine)*

## Reflection *(mine, three lines in my own words)*

- What I learned:
- What was hard, and how I got past it:
- What I will learn next on my own:
