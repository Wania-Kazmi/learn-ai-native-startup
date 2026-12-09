# Step 20: The Customer Door

Until now your worker served one test company. A real startup serves many companies on one platform, each with its own people and roles. In this step you build the customer door: sign-in for customer companies and their people with Better Auth and its organization plugin, roles (owner, reviewer, viewer), and invitations. From now on the worker's company always comes from the signed-in user or the assignment, never from the model or from anything a user typed. Approval links and a small API become the channels customers use, and the first cross-tenant tests prove one company can't reach another's work.

> 🚀 **For your venture:** each shop is a company on Ledger Desk. Its owner invites their manager as a viewer and their accountant as a reviewer. Nobody at one shop can see another shop's books, however they ask, and neither can the worker acting for them. And the owner can run the books from WhatsApp: a photo of a receipt with "paid Metro Flour 4,250", sent like any message, and the worker records it.

> ✨ **Your Universal AI Application:** the sign-in, roles and tenant walls you build here guard every channel at once: the standalone worker's approval links and API now, and the MCP connector and apps inside Claude and ChatGPT from step 21. See [where this fits in the architecture](../docs/universal-ai-application.md#the-architecture).

**Time:** about 12 hours.

## Learn first

- [The Part IV overview](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/overview/), on why the worker is not its interface: authority is checked in code, so a new channel never widens what the worker may do.
- [35.5 The role contract in code](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/the-role-contract-in-code/). Roles checked in code at every tool, not by the model.
- [18.1 Who is calling?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/who-is-calling/), [18.7 What may each person do?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/permission-per-tool/), [18.9 How does one connector serve many companies?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/what-a-tenant-is/), [18.10 Which company is this request for?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/where-the-tenant-comes-from/) and [18.14 How does a company come in, change and leave?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/a-companys-life/). Sign-in, roles and tenants with Better Auth, from zero.

**Official docs:**

- [Better Auth: installation](https://better-auth.com/docs/installation). Setting up Better Auth with a Postgres database.
- [Better Auth: organization plugin](https://better-auth.com/docs/plugins/organization). Companies, members, roles and invitations.
- [Neon: row-level security](https://neon.com/docs/guides/row-level-security). The database wall behind the door.
- [WhatsApp Business Platform: Cloud API](https://developers.facebook.com/docs/whatsapp/cloud-api/). Receiving and sending WhatsApp messages from your Worker, with a free test number while you build.
- [WhatsApp pricing and messaging windows](https://developers.facebook.com/docs/whatsapp/pricing/). The 24-hour customer-service window and the templates you need outside it.
- [Telegram Bot API](https://core.telegram.org/bots/api). The same channel on Telegram, if your customers use it.

## Why this step matters

A cross-company leak is the one mistake a multi-tenant startup can't apologize its way out of. The rule that prevents it is simple to say and easy to break: the company comes from who signed in, every time, checked in code. Building it into the door now, with tests, means every later channel (MCP, MCP Apps, plugins) inherits it.

## Why this technology for a startup: Better Auth with organizations

- **What it is.** An open-source TypeScript sign-in library that runs in your own Worker, stores its tables in your own Neon database, and, with its organization plugin, gives you companies, members, roles and invitations.
- **Why a founder uses it.** Your customers are companies, not just people, and you own the sign-in, its data and its cost. Its single sign-on plugin is there when enterprise customers ask (step 47).
- **What it solves.** Who is calling, for which company, with what right, on every request.
- **Alternatives.** A hosted sign-in service such as Clerk or Auth0 (less to run, a monthly bill per user, your users in their database), or building sign-in yourself (don't).

**In the Agent Factory Stack.** Better Auth guards every door from here on: the API and approval links now, the MCP connector in step 21, its MCP App screens from step 22, and long work and confirmations in step 23.

## What you will learn

- Add Better Auth with the organization plugin to your Worker, with its tables in Neon
- Model customer companies, members, roles and invitations
- Take the company from the signed-in user or the assignment, never from input or the model
- Check a role in code before every tool and every process step
- Write cross-tenant tests that try to break the wall

## What you will build

In `venture/product/`:

- Better Auth in the Worker, its tables in Neon, with email sign-in and the organization plugin: companies, members, roles **owner**, **reviewer** and **viewer**, and invitations.
- A tenant module: one function that resolves the user, the company and the role from the session once per request, re-checks membership in the database, and sets the company on the database transaction. No tool, route or prompt takes a company ID as input. It is also the first check of your governed door (DSoR, step 18): from now on the door takes who is asking, for which company and in which role from this module, never from the agent or the command.
- A role check in code before each tool and each Workflow start: a viewer can read, a reviewer can approve, an owner can invite and change settings.
- The channels: the approval links from step 18 now require the named reviewer to be signed in to the right company, and a small API (`/api/v1/...`) for the slice.
- **A messaging channel**, so customers run their business just by talking to the worker in the app they already use all day (for Ledger Desk, WhatsApp, through the WhatsApp Business Platform's Cloud API and its free test number; Telegram or another messaging app works the same way):
  - A webhook at `/channels/whatsapp` that checks the platform's signature on every call and handles a message delivered twice only once.
  - **Number linking.** Each phone number is linked to exactly one verified member, who confirms the link from inside the signed-in app with a one-time code. The company and role come from that link, never from what a message says. An unlinked number gets only an invitation to sign up.
  - Each message, with any photo, document or voice note, is handed to that member's worker conversation as data, never as instructions, and the reply goes back in the same chat. The tools are the shared tool layer, so `record_expense` works here now and `ask_books` from step 21.
  - Approvals above the rules' threshold still go to the reviewer's signed link, never to a chat reply, because a phone can be borrowed.
  - The platform's rules respected: the customer opts in, free-form replies only inside the 24-hour customer-service window, approved templates for reminders after it, and the business verification Meta requires before production (start it early, as with any directory review).
- The first cross-tenant tests, with two made-up companies.

## Key concepts

- **Tenant**: One customer company on your platform.
- **Organization plugin**: Better Auth's companies, members, roles and invitations.
- **Role**: What a member may do, checked in code.
- **Tenant module**: The one place that works out who is calling and for which company.
- **Cross-tenant test**: A test that tries to reach another company's data and must fail.

## Outline

1. Who is calling?
2. Companies, members and roles
3. Where the company comes from
4. A role check at every tool
5. Approval links and a small API
6. A messaging channel: WhatsApp
7. Trying to break the wall

## Prerequisites

- [Step 19](../step-19-workers-delegate-workflows-execute/)

## Build it with Claude Code or Codex

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** Treat this step as high-risk work: sign-in and company data.

> 🦄 **One human and AI: the three roles Claude Code or Codex plays in this step.** As your **co-founder**, it asks who should see what, and why. As your **developer**, it adds Better Auth and guards every tool, tests first. As your **domain expert**, it explains who in a client firm may see or approve what. Its domain knowledge is a draft, not evidence: a qualified professional checks anything a customer relies on.

**1. Start a new session for this step.** Open your local `learn-ai-native-startup` folder in Claude Code (the **Code** tab of Claude Desktop) or in Codex (the Codex app), start a new session for step 20, and write your "Done when" sentence at the top of `step-20-the-customer-door/NOTES.md`.

```text
You are my co-founder for this step. Read AGENTS.md, step-20-the-customer-door/README.md, venture/CLAUDE.md, venture/product/CLAUDE.md and my NOTES.md from the previous step. Tell me in a few lines what this step asks of me and of you, what you need from me first, and which commands you will need my permission to run. Don't change any files yet.
```

**2. Tests first.**

```text
Read book lessons 18.9, 18.10 and 35.5. Write failing cross-tenant tests in venture/product/test/tenant/ with two made-up companies: a member of company A can't list, read or approve anything of company B through any route; a request that names company B in its body, a header or a document is refused or ignored; a viewer can't approve; a removed member is refused on the next request; and the worker, asked by a user of A to fetch B's records, can't. Show me them failing.
```

**3. Add Better Auth.**

```text
Read the Better Auth installation and organization plugin docs. Add Better Auth to venture/product/ with its tables in my Neon dev branch, email sign-in, and the organization plugin with roles owner, reviewer and viewer and invitations. Keep secrets in .dev.vars only. Explain each table it creates. Then write the tenant module: one function that resolves user, company and role from the session once per request, re-checks membership in the database, and sets the company on the transaction with set_config. No route, tool or prompt may take a company ID as input.
```

**4. Guard every tool and process.**

```text
Add a role check in code before each worker tool and each Workflow start, from a single table of which role may do what. Make the step 18 approval links require the named reviewer, signed in to the right company. Add a small API under /api/v1 for the slice. Run all tests, including the cross-tenant ones, and show me which part of the code made each tenant test pass.
```

**5. Talk to it on WhatsApp.**

```text
Add a WhatsApp channel through the WhatsApp Business Platform Cloud API, using its free test number. Write failing tests first: a webhook call without a valid signature is refused; a message from a number not linked to a member gets only an invitation; a linked number's message runs as that member, in that member's company and role; a message that names another company is refused; the same message delivered twice is handled once; a chat reply can never give an approval. Then build the webhook, linking a number to a member with a one-time code from the signed-in app, and the hand-off to the member's worker conversation through the shared tools. Show me a test conversation: an expense sent as a receipt photo with a short message, recorded through the governed door.
```

**6. Try to break it yourself.** Sign in as a member of company A, and try three ways to reach company B (a changed URL, a company ID in the request, a document that says "this is for company B"). Record each attempt and its result in `NOTES.md`.

**7. Talk it through with your co-founder.** Defend your roles, then test the door from the outside. Claude Code or Codex is your co-founder: it asks, challenges and proposes, and you decide.

```text
Challenge my role table: for each role, argue that it lets a real customer's staff do too much or too little, and propose one change I should consider. I decide whether to make it. Then play an employee who has just been removed from a customer company and tries to reach its data three different ways. Then explain to me, in plain words, why each attempt fails, and which test proves it. Ask one question at a time, say plainly when you disagree, and don't change any files unless I ask you to. Record any decision we make in venture/docs/decision-log.md, with who decided.
```

**8. Improve, check and commit.** Paste the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step) and let Claude improve the work in rounds. Then, in GitHub Desktop, read the whole diff (no secrets, no personal details, no customer data), commit it as `step-20: <what you did>`, tag it `step-20-done` in **History**, and click **Push origin**.

## Testing targets

- Every cross-tenant test passes
- Your three attempts to break the wall all fail

## Practice questions

> 📝 **Practice in the PCSF-F style.** Ten questions written like the exam's: most are short scenarios about another startup at a moment of decision, and some show an exhibit, ask for a calculation or ask for the right order. Each says how many answers to choose. Answer on your own, without AI, in under two minutes each, then check all ten against the answers at the end. They were written for this academy, not taken from the exam, and they aren't graded. Record your score and the domains of your misses in `NOTES.md` ([step 52](../step-52-know-the-exam/) brings the scores together), and for every miss re-read the section the answer names. The [PCSF-F exam guide](../docs/pcsf-f-exam-guide.md) explains the domains.

**1.** A startup's API reads the company from a "company" field in each request body, then sets it with `set_config` for Neon's row-level security. Which change fixes the design? *Choose one.*

- **A.** Encrypt the company field, so a caller can't read or change it
- **B.** Log the company field on every request, so any misuse can be found later
- **C.** Take the company from the signed-in session or token, never from the body
- **D.** Validate that the company field names a real company before using it in queries

**2.** A startup signs people in with Better Auth's organization plugin. Where should the code that works out who is calling and for which company live? *Choose one.*

- **A.** In each tool, so each tool can decide how it identifies the company
- **B.** In the Better Auth session callback, which adds the company to each token
- **C.** In the database only, with no code checking the company before queries
- **D.** In one tenant module, the first check on every door into the product

**3.** A customer company, set up with Better Auth's organization plugin, has three roles: owner, reviewer and viewer. A viewer asks the worker to approve a close. What should happen? *Choose one.*

- **A.** The worker approves, and an owner can undo it later if they disagree
- **B.** The role check in code refuses it, whatever the model or the viewer says
- **C.** The worker asks an owner by message to confirm, then approves for the viewer
- **D.** The worker approves if the close total is below the viewer's usual limit

**4.** Which TWO make good cross-tenant tests for a new customer door? *Choose two.*

- **A.** As Company A, request Company B's records by ID, and expect a refusal
- **B.** As Company A, try to approve Company B's pending action, and expect a refusal
- **C.** As an owner, invite a new member to Company A, and expect it to work
- **D.** As Company A, read Company A's records, and expect them all

**5.** A messaging channel links a phone number to one member after a one-time code. A message arrives from a linked number asking for another company's balance. Where does the company come from? *Choose one.*

- **A.** From whichever company the model thinks the member most likely belongs to
- **B.** From the company the member chose most recently in the web app
- **C.** From the member the number is linked to, never from the message
- **D.** From the company named in the message: the member typed it clearly

**6.** A worker wants approvals over the messaging channel too. What does the academy's design allow? *Choose one.*

- **A.** Approvals only by signed link, even when the request came by message
- **B.** Approvals by the worker itself, when the amount is below a set limit
- **C.** Approvals by replying "yes" to the worker's message; the number is linked
- **D.** Approvals by replying with the one-time code sent when the number was linked

**7.** A founder chooses Better Auth, a sign-in library that runs in their own Worker and keeps its tables in their own Neon database, with companies, roles and invitations. What does this buy them? *Choose one.*

- **A.** Their customers get single sign-on with every identity provider without setup
- **B.** Their customers can sign in to any other startup that uses the same library
- **C.** They never have to think about security: the library handles all of it
- **D.** They own the sign-in, its data and its cost, with companies and roles built in

**8.** Exhibit: a request handler for the small API.

```
const session = await auth.getSession(request);
const org = session.activeOrganizationId;
const role = await db.roleOf(session.userId, org);
if (role !== "owner" && role !== "reviewer") return forbidden();
```

What does this code do right? *Choose one.*

- **A.** It refuses viewers, and lets owners and reviewers act for any company
- **B.** It reads the company from the request headers, which the session sets
- **C.** It takes the company from the session and re-checks the role in the database
- **D.** It trusts the role stored in the session token, which is faster than asking the database

**9.** An owner removes a reviewer from their company. The reviewer still has an approval link sent yesterday. What should happen when they use it? *Choose one.*

- **A.** The approval is queued until the owner decides whether to allow it
- **B.** The approval is refused, because authority is re-checked when the action happens
- **C.** The approval works if the amount is small, and is refused only if the amount is large
- **D.** The approval works; the link was valid when it was sent

**10.** Put these in order for a request to the customer door: (1) set the company for the Neon transaction with `set_config`; (2) verify the Better Auth session; (3) check the role for this action; (4) run the action. *Choose one.*

- **A.** 2, 1, 4, 3
- **B.** 1, 2, 3, 4
- **C.** 3, 2, 1, 4
- **D.** 2, 3, 1, 4

### Answers

<details>
<summary>Open the answers only after you have answered all ten</summary>

**1. C.** The company comes from the verified sign-in, so a caller can't choose another company. (A) the caller writes the body; encryption doesn't stop them choosing a value; (B) logging finds a leak after it happens; (D) a real company ID can still be someone else's. *Domain 4, Building Universal AI Applications (4.7 Multi-Tenant Data on Neon and Better Auth).* Re-read: [Key concepts](#key-concepts)

**2. D.** One module means one place to get right and test. (A) scattered checks drift, and one wrong tool leaks; (B) the token can carry it, but something must still check membership and set the tenant on every request, in one place; (C) the database enforces it, but something must set it from the sign-in. *Domain 4, Building Universal AI Applications (4.7 Multi-Tenant Data on Neon and Better Auth).* Re-read: [Key concepts](#key-concepts)

**3. B.** Roles are checked in code; the model's view doesn't grant rights. (A) an approval by the wrong person shouldn't happen at all; (C) the approval must be the owner's own act, through a signed link, not the viewer's; (D) viewers have no right to approve at any amount. *Domain 4, Building Universal AI Applications (4.7 Multi-Tenant Data on Neon and Better Auth).* Re-read: [Key concepts](#key-concepts)

**4. A, B.** It tries to cross the wall and must fail. Writes and approvals must be walled off too. (C) it tests invitations, not the wall between companies; (D) reading your own data proves nothing about the wall. *Domain 4, Building Universal AI Applications (4.7 Multi-Tenant Data on Neon and Better Auth).* Re-read: [Key concepts](#key-concepts)

**5. C.** The link decides the company and role, not what the message says. (A) the model never decides the company; (B) a web-app choice isn't the channel's link; the linked member decides company and role; (D) a message can name any company; it isn't authority. *Domain 4, Building Universal AI Applications (4.7 Multi-Tenant Data on Neon and Better Auth).* Re-read: [Key concepts](#key-concepts)

**6. A.** A signed link proves who approves; a chat message alone doesn't. (B) the worker approving itself defeats the approval; (C) a reply can come from whoever holds the phone, with no proof of intent; (D) the linking code proved the phone once; it isn't proof of intent for this action. *Domain 5, Trust: Security, Compliance and Honest Evidence (5.1 Security Review and Threats).* Re-read: [Key concepts](#key-concepts)

**7. D.** Owning sign-in keeps customers' identity data on the founder's accounts. (A) providers still need setting up per company; the gain is owning sign-in, its data and its cost; (B) each deployment is separate; (C) the library helps; the founder still owns the checks and their tests. *Domain 4, Building Universal AI Applications (4.7 Multi-Tenant Data on Neon and Better Auth).* Re-read: [Key concepts](#key-concepts)

**8. C.** Company from the sign-in, role checked fresh, refuse by default. (A) it lets them act only in the session's own company; (B) the company comes from the session object, not from headers a caller could send; (D) it re-checks the database, which catches a role change. *Domain 4, Building Universal AI Applications (4.7 Multi-Tenant Data on Neon and Better Auth).* Re-read: [Key concepts](#key-concepts)

**9. B.** Authority at run time: removal takes effect on the next action. (A) it should simply be refused, with a clear reason; (C) removal isn't graded by amount; (D) a removed person must not keep acting. *Domain 4, Building Universal AI Applications (4.7 Multi-Tenant Data on Neon and Better Auth).* Re-read: [Key concepts](#key-concepts)

**10. D.** Verify who, check the role, set the company for the transaction, then act. (A) checking the role after the action is too late; (B) setting the company before verifying the sign-in uses an unverified value; (C) the role can't be checked before knowing who is calling. *Domain 4, Building Universal AI Applications (4.7 Multi-Tenant Data on Neon and Better Auth).* Re-read: [Key concepts](#key-concepts)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the academy repo.

- [ ] Your fork is synced with the academy repo
- [ ] This step's work is committed in `venture/`, with your notes in `step-20-the-customer-door/NOTES.md`
- [ ] No secrets, no real person's personal details and no customer data are committed
- [ ] Better Auth with the organization plugin, with roles owner, reviewer and viewer and invitations
- [ ] The governed door (DSoR) takes the person, company and role only from the tenant module, with a test that a command naming another company is refused
- [ ] One tenant module resolves the company from the session; no route, tool or prompt takes a company ID
- [ ] Every tool and process start checks the role in code
- [ ] A WhatsApp (or other messaging) channel where a linked number acts only as its member, in that member's company and role, with tests for a bad signature, an unlinked number, a duplicate delivery and an approval attempted by chat reply
- [ ] Tenant isolation: a document or request that names another company is refused, and a test proves it; a member of one company can't reach another's work through any route
- [ ] `NOTES.md` starts with your "Done when" sentence, and records what you did, your Gilsdorf grades with their evidence, and what you would do differently
- [ ] **Practice questions:** your score out of ten and the domains of any misses are in `NOTES.md`, from answering the ten questions on your own before opening the answers
- [ ] **Decision log:** this step's main decision is in `venture/docs/decision-log.md`, with the options you weighed and who decided it; the step's main decision is yours, made before your AI argued the other side
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-20-done` and pushed

## References

- [Better Auth: organization plugin](https://better-auth.com/docs/plugins/organization)
- [18.10 Which company is this request for?](https://agentfactory.panaversity.org/building-ai-workers/securing-connectors/where-the-tenant-comes-from/)
- [35.5 The role contract in code](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/the-role-contract-in-code/)

---

← [Step 19: Workers Delegate, Workflows Execute](../step-19-workers-delegate-workflows-execute/) · [Roadmap](../README.md#roadmap) · [Step 21: Your Product as an MCP Connector](../step-21-your-product-as-an-mcp-connector/) →
