# Step 39: Skills over MCP

In step 4 you wrote Agent Skills for yourself. Now your product ships skills to your customers, through your connector. Skills over MCP is an MCP extension that lets a server offer skills to the AI app that connects to it, so a customer's own Claude or ChatGPT does the work your firm's way. In this step you serve two kinds: a shared skill for every customer (how your firm does the work) and per-company skills for each customer's own rules, served only to that company, with private caching, versions and your approval before a skill reaches anyone. And each customer's administrator decides which of their employees may connect.

> 🚀 **For your venture:** every Ledger Desk customer gets the shared skill "how Ledger Desk prepares a month for close". Each shop also gets its own skill, with its chart of accounts, its approval limit and its owner's rules ("fuel is always the van, never personal"). One shop's rules never reach another shop.

> ✨ **Your Universal AI Application:** skills travel with your connector, so a customer's own Claude or ChatGPT does the work your firm's way, while your standalone AI Worker follows the same rules on your server. See [where this fits in the architecture](../docs/universal-ai-application.md#the-architecture).

**Time:** about 10 hours.

## Client support

Skills over MCP is new, and AI apps are adding support for it at different speeds. Check the [extensions client support matrix](https://modelcontextprotocol.io/extensions/client-matrix) before you start, and record in `NOTES.md` which apps you tested and what each did. Where an app can't load skills from a server yet, your connector still works, and the skill can be given to the customer as part of your plugin in step 40.

## Learn first

- [20.11 How does a skill travel with the connector?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/skills-that-travel-with-the-server/). How a server offers skills, and how the app loads them.
- [20.12 Who approves a skill from a server?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/approving-a-skill-from-a-server/). Why a skill from a server is a trust decision for the customer, and an approval step for you.
- [20.13 Which employees connect](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/employees-through-their-company/). The customer's administrator decides who may connect.
- [16.3 Writing a skill with the expert](https://agentfactory.panaversity.org/building-ai-workers/skills-and-plugins/writing-a-skill-with-the-expert/). The skills you serve are your expert's work.

**Official docs:**

- [MCP extensions overview](https://modelcontextprotocol.io/extensions/overview). What extensions are, and how a client and server agree to use one.
- [Agent Skills overview](https://platform.claude.com/docs/en/agents-and-tools/agent-skills/overview). The skill format you already know from step 4.

## Why this step matters

Your expert's know-how is your product's real value, and until now it lived only inside your worker. Serving it as skills puts it inside every customer's own AI app, so even work done outside your worker follows your method. Per-company skills make your product fit each customer without a custom build. And because skills shape what an AI does, serving the wrong one to the wrong company is a breach, not a bug.

## Why this technology for a startup: Skills over MCP

- **What it is.** An MCP extension through which a server lists and serves skills to the connected AI app, which loads each one only when a task needs it, as with any Agent Skill.
- **Why a founder uses it.** It ships your method, and each customer's own rules, to wherever your customers work, from one place you control and version.
- **What it solves.** Know-how that stays in your worker; customers who want their own rules followed; skills copied around and out of date.
- **Alternatives.** Skills inside your worker only (customers' own AI apps don't get them), skills sent as files (out of date at once, and no per-company control), or a plugin (step 40: good for packaging, but not per company).

## What you will learn

- Serve skills from your MCP server with the Skills over MCP extension
- Keep a shared skill and per-company skills apart
- Cache per-company answers privately, so no shared cache serves the wrong company
- Version skills and approve each one before it reaches customers
- Let each customer's administrator decide which employees connect

## What you will build

In `venture/product/`:

- Skills served over MCP: a **shared** skill from your step 4 and step 8 work (approved by your expert), and **per-company** skills built from each company's own settings (for Ledger Desk: chart of accounts, approval limit, owner's rules), stored in Neon under row-level security.
- Listing and serving checked with the tenant module on every request: a company's skills are listed and served only to that company, and every list or read result that depends on the caller is returned with private caching.
- Versions: each skill has a version; a new version is a draft until approved (shared skills by your expert, a company's skills by its owner), and the approval is in the audit log.
- Connection rules: each customer's owner (administrator) chooses which roles or people may connect the connector, enforced at sign-in.
- Tests, including that company A's skill is never listed or served to company B.

## Key concepts

- **Skills over MCP**: An MCP extension that lets a server offer skills to the AI app connected to it.
- **Shared skill**: How your firm does the work, served to every customer.
- **Per-company skill**: One customer's own rules, served only to that customer.
- **Private caching**: Marking a result as specific to the caller, so no shared cache gives it to anyone else.
- **Skill approval**: The step in which a person approves a skill version before customers get it.

## Outline

1. How a skill travels with the connector
2. A shared skill
3. Per-company skills
4. Private caching
5. Versions and approval
6. Who may connect
7. What works where today

## Prerequisites

- [Step 38](../step-38-generative-ui/)

## Build it with Claude Code or Codex

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** The expert approves the shared skill; each customer's owner approves their company's skill.

> 🦄 **One human and AI: the three roles Claude Code or Codex plays in this step.** As your **co-founder**, it asks which skill is worth sharing, and which stays private. As your **developer**, it builds and tests the skills server. As your **domain expert**, it writes the domain method a skill should carry, for your expert to correct. Its domain knowledge is a draft, not evidence: a qualified professional checks anything a customer relies on.

**1. Start a new session for this step.** Open your local `learn-ai-native-startup` folder in Claude Code (the **Code** tab of Claude Desktop) or in Codex (the Codex app), start a new session for step 39, and write your "Done when" sentence at the top of `step-39-skills-over-mcp/NOTES.md`.

```text
You are my co-founder for this step. Read AGENTS.md, step-39-skills-over-mcp/README.md, venture/CLAUDE.md, venture/product/CLAUDE.md and my NOTES.md from the previous step. Tell me in a few lines what this step asks of me and of you, what you need from me first, and which commands you will need my permission to run. Don't change any files yet.
```

**2. Decide what to serve.**

```text
Read book lessons 20.11 to 20.13 and my venture/skills/. Help me decide which of my skills become the shared skill served to every customer, and what a per-company skill should contain, built from each company's settings. Write the plan in venture/product/docs/skills-over-mcp.md, including who approves each kind and how a new version reaches customers. Don't write code yet.
```

**3. Tests first.**

```text
Write failing tests: company A's per-company skill is never listed or served to company B, whatever the request says; every list or read result that depends on the caller is returned with private caching; a draft skill version is never served; approving a version is recorded in the audit log; a person the company's owner hasn't allowed to connect is refused at sign-in. Use two made-up companies. Show me them failing.
```

**4. Build it.**

```text
Read the MCP extensions overview and the client support matrix, then add Skills over MCP to my MCP server using the standard extension, not a client-specific API. Serve the shared skill and per-company skills built from each company's settings in Neon under row-level security, resolved with the tenant module on every request, with private caching on caller-specific results. Add versions with approval (expert for shared, owner for per-company), and the connection rules set by each company's owner. Run the tests after each part.
```

**5. Try it where it works.** Connect from each AI app you can, as members of two made-up companies, and ask for work that should load the per-company skill. Record in `NOTES.md` what each app did, and save a screenshot as `skills.png`.

**6. Talk it through with your co-founder.** Decide what to share and what to keep. Claude Code or Codex is your co-founder: it asks, challenges and proposes, and you decide.

```text
Ask me which part of our expert's method is our real advantage, and whether shipping it as a skill gives it away. Help me decide which skills are shared, which are per company and which stay inside the worker, with the reason for each. Ask one question at a time, say plainly when you disagree, and don't change any files unless I ask you to. Record any decision we make in venture/docs/decision-log.md.
```

**7. Improve, check and commit.** Paste the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step) and let Claude improve the work in rounds. Then, in GitHub Desktop, read the whole diff (no secrets, no personal details, no customer data), commit it as `step-39: <what you did>`, tag it `step-39-done` in **History**, and click **Push origin**.

## Testing targets

- The skills tests pass, including the cross-company listing test
- Tested in at least one AI app that supports the extension, with the results recorded

## Practice questions

> 📝 **Practice in the PCSF-F style.** Ten questions written like the exam's: most are short scenarios about another startup at a moment of decision, and some show an exhibit, ask for a calculation or ask for the right order. Each says how many answers to choose. Answer on your own, without AI, in under two minutes each, then check all ten against the answers at the end. They were written for this academy, not taken from the exam, and they aren't graded. Record your score and the domains of your misses in `NOTES.md` ([step 52](../step-52-know-the-exam/) brings the scores together), and for every miss re-read the section the answer names. The [PCSF-F exam guide](../docs/pcsf-f-exam-guide.md) explains the domains.

**1.** What does Skills over MCP let a startup do? *Choose one.*

- **A.** Replace the customer's AI app with the startup's own branded app
- **B.** Serve skills through its connector, so the AI app works the firm's way
- **C.** Share one customer's custom skills with every other customer
- **D.** Fine-tune the customer's own model on the startup's rules and its examples

**2.** A per-company skill, served over MCP, holds one customer's own rules. Which TWO protections apply? *Choose two.*

- **A.** It is served only to that company
- **B.** It is listed in the connector's public skill catalogue under Acme's name
- **C.** Results that depend on the caller are cached privately
- **D.** It can be edited by the customer's AI app directly

**3.** A new version of a shared skill served over MCP is ready. What must happen before customers get it? *Choose one.*

- **A.** It is sent to a few customers first without telling them
- **B.** It passes the skill's own examples, run automatically in CI
- **C.** Nothing; new versions should reach customers at once
- **D.** A person approves the version before it is served

**4.** A customer's administrator wants to control which employees may connect the startup's connector. Who decides? *Choose one.*

- **A.** The startup's founder, for every customer
- **B.** Each employee, individually, with no oversight at all
- **C.** The customer's administrator, for their company
- **D.** The AI app, based on each employee's usage

**5.** Exhibit: a skill list response.

| Skill | Scope | Cache |
| --- | --- | --- |
| firm-close-method | shared | public |
| acme-expense-rules | Acme only | public |

What must be fixed? *Choose one.*

- **A.** Acme's skill must be cached privately
- **B.** Nothing: the scope column protects Acme
- **C.** The shared skill must be cached privately
- **D.** Acme's skill must become shared

**6.** Why ship the expert's method as a skill rather than only as server-side worker logic? *Choose one.*

- **A.** Skills are hidden from customers' view, which protects the expert's method
- **B.** Skills are cheaper to run than server-side logic
- **C.** Server-side logic can't use the customer's own documents
- **D.** The customer's own AI app can then do the work the firm's way

**7.** Skills over MCP is still rolling out in some AI apps. What should the founder do? *Choose one.*

- **A.** Wait until every AI app supports it before building any skills at all
- **B.** Note the status in the client matrix and keep a fallback where it is missing
- **C.** Use each app's own private API for skills until the open extension arrives there
- **D.** Put each skill's text in the tool descriptions for every app instead

**8.** A skill names the knowledge record document and version it encodes. Why? *Choose one.*

- **A.** So the skill loads the whole knowledge record on each call to stay current
- **B.** So the customer can see which rules apply, and edit the skill to suit their own firm
- **C.** So it traces to the approved rules it came from, and is updated when they change
- **D.** So the AI app ranks it higher when choosing which skill to load

**9.** A customer's employee is removed from the company's Better Auth organization. What should happen to their access to per-company skills? *Choose one.*

- **A.** It ends only if the founder deletes the skills
- **B.** It ends, because access is re-checked on every call
- **C.** It continues until their token expires next year
- **D.** It continues; skills hold no sensitive data

**10.** Put these in order for a per-company skill: (1) a person approves the version; (2) the expert writes or approves the rules; (3) serve it only to that company, cached privately; (4) package the rules as a skill. *Choose one.*

- **A.** 2, 4, 1, 3
- **B.** 4, 2, 1, 3
- **C.** 2, 4, 3, 1
- **D.** 3, 2, 4, 1

### Answers

<details>
<summary>Open the answers only after you have answered all ten</summary>

**1. B.** The server ships skills to connected AI apps. (A) the customer keeps their AI app; (C) per-company skills stay with that company; (D) skills are instructions, not training. *Domain 4, Building Universal AI Applications (4.11 Search with pgvector, Skills over MCP and Distribution).* Re-read: [Key concepts](#key-concepts)

**2. A, C.** Per-company skills stay inside their company. Private caching stops a shared cache handing it to someone else. (B) a public listing exposes it; it is private to Acme; (D) approval controls changes. *Domain 4, Building Universal AI Applications (4.11 Search with pgvector, Skills over MCP and Distribution).* Re-read: [Key concepts](#key-concepts)

**3. D.** Skill approval comes before release. (A) changes to what customers rely on are approved first; (B) tests help, but a person approves what customers will rely on; (C) unapproved changes can break customers' work. *Domain 4, Building Universal AI Applications (4.11 Search with pgvector, Skills over MCP and Distribution).* Re-read: [Key concepts](#key-concepts)

**4. C.** Each customer decides who in their company may connect. (A) the customer controls its own staff; (B) that removes the customer's control; (D) the administrator decides. *Domain 4, Building Universal AI Applications (4.11 Search with pgvector, Skills over MCP and Distribution).* Re-read: [Key concepts](#key-concepts)

**5. A.** A per-company result cached publicly can reach another company. (B) the cache can bypass the scope; (C) a shared skill can be cached publicly; (D) it is Acme's own rules. *Domain 4, Building Universal AI Applications (4.11 Search with pgvector, Skills over MCP and Distribution).* Re-read: [Key concepts](#key-concepts)

**6. D.** Skills reach the customer's AI app. (A) skills are read by the customer's AI app; (B) cost isn't the reason; (C) it can, through tools; the reason is that the customer's AI app does the work the firm's way. *Domain 4, Building Universal AI Applications (4.11 Search with pgvector, Skills over MCP and Distribution).* Re-read: [Key concepts](#key-concepts)

**7. B.** Support varies; record and plan for it. (A) waiting forfeits the apps that support it now; (C) private APIs break portability; (D) descriptions aren't skills, and they bloat every call. *Domain 4, Building Universal AI Applications (4.11 Search with pgvector, Skills over MCP and Distribution).* Re-read: [Key concepts](#key-concepts)

**8. C.** Skills link to the KSoR version. (A) the skill encodes a version; it doesn't load the record; (B) customers don't edit the firm's rules; (D) that isn't how skills are chosen. *Domain 4, Building Universal AI Applications (4.11 Search with pgvector, Skills over MCP and Distribution).* Re-read: [Key concepts](#key-concepts)

**9. B.** Membership is checked each call. (A) the access check ends it; (C) removal should take effect on the next call; (D) per-company skills hold the company's rules. *Domain 4, Building Universal AI Applications (4.11 Search with pgvector, Skills over MCP and Distribution).* Re-read: [Key concepts](#key-concepts)

**10. A.** Rules, packaging, approval, then serving it privately. (B) packaging rules not yet approved by the expert; (C) serving before approval; (D) serving something that doesn't exist yet. *Domain 4, Building Universal AI Applications (4.11 Search with pgvector, Skills over MCP and Distribution).* Re-read: [Key concepts](#key-concepts)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the academy repo.

- [ ] Your fork is synced with the academy repo
- [ ] This step's work is committed in `venture/`, with your notes in `step-39-skills-over-mcp/NOTES.md`
- [ ] No secrets, no real person's personal details and no customer data are committed
- [ ] A shared skill and per-company skills served over MCP with the standard extension
- [ ] Caller-specific results are privately cached; draft versions are never served; approvals are in the audit log
- [ ] Each company's owner decides who may connect, enforced at sign-in, with a test
- [ ] `NOTES.md` records which AI apps you tested and what each supported (`skills.png`)
- [ ] Tenant isolation: one company's skill is never listed or served to another, with a test
- [ ] `NOTES.md` starts with your "Done when" sentence, and records what you did, your Gilsdorf grades with their evidence, and what you would do differently
- [ ] **Practice questions:** your score out of ten and the domains of any misses are in `NOTES.md`, from answering the ten questions on your own before opening the answers
- [ ] **Decision log:** this step's main decision is in `venture/docs/decision-log.md`, with the options you weighed and who decided it; the step's main decision is yours, made before your AI argued the other side
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-39-done` and pushed

## References

- [20.11 How does a skill travel with the connector?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/skills-that-travel-with-the-server/)
- [MCP extensions overview](https://modelcontextprotocol.io/extensions/overview)
- [Extensions client support matrix](https://modelcontextprotocol.io/extensions/client-matrix)

---

← [Step 38: Generative UI: The Screen Your Customer Asks For](../step-38-generative-ui/) · [Roadmap](../README.md#roadmap) · [Step 40: Plugins and the Directories](../step-40-plugins-and-the-directories/) →
