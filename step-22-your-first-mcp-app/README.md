# Step 22: Your First MCP App: Approve in the Chat

Your connector can answer in words. Now it gets a screen. MCP Apps let a tool return its own interactive screen, which Claude and ChatGPT render inside the conversation from your server through one standard API. In this step, still in the MVP, you build the one screen your first users will touch most: the review screen, where a customer accepts or corrects the worker's work and approves it. Every screen has a text answer behind it for apps that show none, every click is a tool call checked on your server as the signed-in person, customer data is never run as page code, the screen follows the host's theme, and its payload stays small.

> 🚀 **For your venture:** the owner asks Claude "What do you need from me for October?" and a screen appears in the chat with the month's open questions, each with the worker's suggested answer to accept or change. Their accountant opens the same close in ChatGPT and approves it. Neither left their AI app, and neither learned a new website.

> ✨ **Your Universal AI Application:** this is where your product becomes an interactive app inside Claude and ChatGPT, not only a connector that talks. The standalone AI Worker from step 18 does the work; this screen is where your customer approves it. See [where this fits in the architecture](../docs/universal-ai-application.md#the-architecture).

**Time:** about 10 hours.

## Learn first

- [Chapter 20. Interactive connectors](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/overview/), above all [20.2 When does a screen beat text?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/when-a-screen-beats-text/), [20.3 How does a tool get a screen?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/how-an-mcp-app-works/), [20.4 Who does a click act as?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/who-a-click-acts-as/), [20.5 Does hiding a tool protect it?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/hidden-is-not-protected/), [20.6 What can the page reach?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/the-sandbox/) and [20.9 What if the AI app shows no screens?](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/a-text-answer-behind-every-screen/).
- [MCP Apps field guide F1, Testing a page](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/field-guide-mcp-apps/#f1-testing-a-page). How to test a screen before a customer sees it.
- [How it works on Claude and on OpenAI](https://agentfactory.panaversity.org/from-skills-to-income/how-it-works-on-claude-and-openai/). The same app in both.

**Official docs:**

- [MCP Apps overview](https://modelcontextprotocol.io/extensions/apps/overview). How a tool declares a screen, and how the host renders it.
- [MCP Apps: build an app](https://modelcontextprotocol.io/extensions/apps/build). Linking a tool to its screen, and how the screen talks to the host.
- [MCP Apps SDK (`@modelcontextprotocol/ext-apps`)](https://github.com/modelcontextprotocol/ext-apps). The standard API you use, in Claude and ChatGPT alike.
- [MCP extensions client support](https://modelcontextprotocol.io/extensions/client-matrix). Which AI apps show screens today.

## Why this step matters

Approval is the moment your business is paid for: the customer accepts the work, and you can charge for it. In text, a review of twenty items is slow and easy to get wrong. On a screen inside the chat it takes a glance and a click, in the AI app the customer already uses. Building it now, before your first users (step 26), means your pilot measures the product customers will really use, and your security review (step 24) covers the screen too. A screen is also a new door: a click must be checked as carefully as any API call, and a hidden button is not a locked one.

## Why this technology for a startup: MCP Apps

- **What it is.** An MCP extension that lets a tool return an interactive screen (HTML, built here with React) that the AI app renders in a sandbox inside the conversation. The screen calls your server's tools through the host, as the signed-in person.
- **Why a founder uses it.** Your product's key moments (review, approve, check status) happen where your customers already are, in Claude and ChatGPT, without you building and marketing a separate web app.
- **What it solves.** Long text exchanges for work that needs a glance and a click; customers leaving the chat to approve something; one integration per AI app.
- **Alternatives.** Text only (works everywhere, slow for reviews), a link out to your own web app (more to build, breaks the flow), or a vendor-only app format (one channel, their rules).

**In the Agent Factory Stack.** Only the standard MCP Apps API (`@modelcontextprotocol/ext-apps`), so the same screen works in Claude and ChatGPT. Never client-specific APIs. Screens are React, bundled into self-contained `ui://` resources served by the same Worker as `/mcp`.

## What you will learn

- When a screen beats text, and when it doesn't
- How a tool gets a screen, and how the host renders it in a sandbox
- Build a review screen with React and the MCP Apps SDK
- Put a complete text answer behind every screen
- Check every click on the server as the signed-in person, and why hiding a tool doesn't protect it
- Keep customer data out of page code, follow the host's theme and keep payloads small

## What you will build

In `venture/product/`:

- **A review screen** on one tool (for Ledger Desk, `review_open_questions`): the items to review, each with the worker's suggestion and its reason, accept and correct controls, and a submit that calls a tool on your server. The person who may approve (for Ledger Desk, the accountant) sees an approve button; others don't, and the server refuses them anyway.
- **A half-finished review that survives:** the person's accepted and corrected items are kept as a draft in a Durable Object named from the verified company and person (`org:<orgId>:user:<userId>`), never from tool input, so they can close the chat and finish later, in Claude or in ChatGPT.
- **A text answer** behind the screen with the same content and the same actions by text, for apps that show no screens.
- **Every action is a tool call** checked on the server with the step 20 tenant module and role contract. Tools meant only for the screen are hidden from the model, and still checked.
- **Safe rendering:** customer data shown as text, never as HTML or script; the host's theme followed; the payload kept under a size you set and test.
- **One screen, two faces:** the same React review component also renders the page behind the worker's signed approval links from step 20, so a reviewer who gets a link by email sees the screen they know from the chat.
- A `build:screens` script that bundles the screen into a self-contained `ui://` resource, and screen tests that run in CI.
- Screenshots in your step folder: `claude.png` and `chatgpt.png` showing the review screen, and `text.png` showing the text answer.

## Key concepts

- **MCP App**: An interactive screen a tool returns, rendered by the AI app in a sandbox inside the conversation.
- **`ui://` resource**: The self-contained bundle (HTML, script and styles) your server serves for a screen.
- **Sandbox**: The isolated frame the screen runs in; it can reach your server only through the host.
- **Text answer**: The complete answer behind a screen, for apps and people that use text.
- **Hidden tool**: A tool meant only for a screen, not shown to the model; still checked on every call.
- **Payload budget**: The maximum size of the data a screen receives.

## Outline

1. When a screen beats text
2. How a tool gets a screen
3. The review screen
4. A text answer behind every screen
5. Who does a click act as?
6. Hidden is not protected
7. Theme, safety and size
8. Claude and ChatGPT

## Prerequisites

- [Step 21](../step-21-your-product-as-an-mcp-connector/)

## Build it with Claude Code or Codex

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** Design the screen on paper first: what the person needs to see, and the one decision it helps them make.

> 🦄 **One human and AI: the three roles Claude Code or Codex plays in this step.** As your **co-founder**, it asks whether a screen is better than text for this moment. As your **developer**, it builds and tests the MCP App screen and its text answer. As your **domain expert**, it checks that the screen shows what a professional needs before they approve. Its domain knowledge is a draft, not evidence: a qualified professional checks anything a customer relies on.

**1. Start a new session for this step.** Open your local `learn-ai-native-startup` folder in Claude Code (the **Code** tab of Claude Desktop) or in Codex (the Codex app), start a new session for step 22, and write your "Done when" sentence at the top of `step-22-your-first-mcp-app/NOTES.md`.

```text
You are my co-founder for this step. Read AGENTS.md, step-22-your-first-mcp-app/README.md, venture/CLAUDE.md, venture/product/CLAUDE.md and my NOTES.md from the previous step. Tell me in a few lines what this step asks of me and of you, what you need from me first, and which commands you will need my permission to run. Don't change any files yet.
```

**2. Design the screen.** Sketch it in `venture/product/docs/screens.md` yourself: what the person sees, what they can do, which tool each action calls, which role it needs, and what the text answer says. Then:

```text
Read book lessons 20.2 and 20.9 and my venture/product/docs/screens.md. Tell me whether this moment really needs a screen or whether text would do, what a reviewer would miss on my design, and whether the text answer lets someone do the same review without the screen. Suggest changes as a table; don't edit the file.
```

**3. Tests first.**

```text
Read book lessons 20.3, 20.4, 20.5 and 20.6 and my docs/screens.md. Write failing tests in venture/product/test/screens/: the screen's tool also returns a complete text answer; an accept or approve click is a tool call checked on the server as the signed-in person; a hidden screen-only tool called directly by a viewer is refused; a customer record containing HTML or script is shown as text, never run; the payload never exceeds my budget; the screen works with the keyboard alone, with visible focus, screen-reader labels and a phone-width layout; a user of company A can't load company B's screen data; a half-finished review is kept in the person's own Durable Object and resumes in another client, and another person can't reach it. Use made-up data. Show me them failing.
```

**4. Build the screen.**

```text
Read the MCP Apps overview, the MCP Apps build guide and the @modelcontextprotocol/ext-apps README, and the build-mcp-app skill if it's available. Build the review screen from docs/screens.md as a React screen bundled into a self-contained ui:// resource on my existing tool, with a build:screens script, using only the standard MCP Apps API (no client-specific calls). Follow the host's theme, render customer data as text, and keep the payload within budget. Every action is a tool call to my server, checked with the tenant module and role contract. Run the tests after each part.
```

**5. Try it in Claude and ChatGPT.** Deploy to staging, open your connector in Claude and in ChatGPT, and review a made-up company's work on the screen. Then turn off screens (or use an app without them) and do the same review by text. Save `claude.png`, `chatgpt.png` and `text.png`.

**6. Talk it through with your co-founder.** Question the screen. Claude Code or Codex is your co-founder: it asks, challenges and proposes, and you decide.

```text
Use our review screen as a busy customer would, and tell me where you would hesitate or click the wrong thing. Then ask me which decision the screen helps the customer make, and challenge anything on it that is there only because it looks good. Ask one question at a time, say plainly when you disagree, and don't change any files unless I ask you to. Record any decision we make in venture/docs/decision-log.md.
```

**7. Improve, check and commit.** Paste the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step) and let Claude improve the work in rounds. Then, in GitHub Desktop, read the whole diff (no secrets, no personal details, no customer data), commit it as `step-22: <what you did>`, tag it `step-22-done` in **History**, and click **Push origin**.

## Testing targets

- The screen tests pass, including the hidden-tool, injection and payload tests
- The same review done on the screen in Claude and ChatGPT, and by text alone

## Practice questions

> 📝 **Practice in the PCSF-F style.** Ten questions written like the exam's: most are short scenarios about another startup at a moment of decision, and some show an exhibit, ask for a calculation or ask for the right order. Each says how many answers to choose. Answer on your own, without AI, in under two minutes each, then check all ten against the answers at the end. They were written for this academy, not taken from the exam, and they aren't graded. Record your score and the domains of your misses in `NOTES.md` ([step 52](../step-52-know-the-exam/) brings the scores together), and for every miss re-read the section the answer names. The [PCSF-F exam guide](../docs/pcsf-f-exam-guide.md) explains the domains.

**1.** A startup's tool returns an interactive review screen built with `@modelcontextprotocol/ext-apps`. Some AI apps can't show screens. What must the tool also return? *Choose one.*

- **A.** A short note asking the user to open the connector in an app that shows screens
- **B.** A complete text answer, so apps and people that use text get the same result
- **C.** A link to the same screen in the startup's own web app, with the user signed in
- **D.** A summary line such as "review ready", leaving the details for apps with screens

**2.** A screen's "Approve" button calls a hidden tool that only the screen uses. What should the hidden tool do on every call? *Choose one.*

- **A.** Ask the model whether the approval looks reasonable before acting on it
- **B.** Trust the call; only the screen can call a tool that the model itself can't see
- **C.** Log the approval and act: the screen already showed the details
- **D.** Check the signed-in person's role and company on the server, like any tool

**3.** A review screen shows a supplier's name taken from an invoice. One supplier's name contains HTML and script. What must the screen do? *Choose one.*

- **A.** Strip anything inside angle brackets from the name before it is shown
- **B.** Ask the model to rewrite the name in plain words before showing it
- **C.** Show customer data as text, and never run it as code in the page
- **D.** Show the name only after the reviewer clicks to reveal it

**4.** A screen is built with `@modelcontextprotocol/ext-apps`. Which TWO describe how an MCP App screen runs? *Choose two.*

- **A.** In a sandbox the AI app provides, inside the conversation
- **B.** It runs on the startup's own server, and the AI app shows it as an image
- **C.** It reaches the server only through the host, as the signed-in person
- **D.** It can read the rest of the conversation and the user's other chats

**5.** A founder's MCP App review screen receives the whole month's 3,000 transactions as data. What should change? *Choose one.*

- **A.** Move the data into the text answer, so the screen gets nothing at all
- **B.** Send a small payload, such as the items to review, and fetch more on request
- **C.** Compress the 3,000 transactions, so the same data takes up much less space
- **D.** Split the 3,000 into pages of 500, all sent to the screen at once

**6.** A screen looks fine in one AI app's light theme but unreadable in another's dark theme. What should the screen do? *Choose one.*

- **A.** Follow the host's theme, so colours work in light and dark
- **B.** Pick colours with good contrast in light mode, and reuse them in dark mode
- **C.** Force a white background everywhere, so it always looks the same
- **D.** Use only black and white, which work in every theme by default

**7.** Why might a founder build the review screen as an MCP App rather than a link to their own web app? *Choose one.*

- **A.** MCP Apps can show more data at once than a web page can
- **B.** MCP Apps can call the server directly, without the host in between
- **C.** MCP Apps are listed in the AI apps' directories, which bring new customers
- **D.** The review happens where customers already are, without leaving the chat

**8.** Exhibit: a screen test log.

| Check | Claude | ChatGPT | Text-only app |
| --- | --- | --- | --- |
| Screen renders | Yes | Yes | n/a |
| Approve checked on server | Yes | Yes | Yes |
| Text answer complete | Yes | Yes | No |

What must be fixed? *Choose one.*

- **A.** The text answer, which is incomplete where no screen is shown
- **B.** The screen in the text-only app, which should render like the others
- **C.** The ChatGPT screen, which should be tested in dark mode as well
- **D.** Nothing yet; text-only apps are rare, so the fix can wait for a later release

**9.** A founder wants the same screen to work in Claude and ChatGPT. What should the screen use? *Choose one.*

- **A.** The standard API, plus ChatGPT's own calls wherever they work better
- **B.** Each app's own private API, with a separate build for each AI app
- **C.** Whichever app's API has the most features, and accept the other may break
- **D.** The standard MCP Apps API only, with no client-specific calls

**10.** Put these in order for an approve click on an MCP App screen: (1) the server checks the person's role and company; (2) the person clicks Approve; (3) the host passes the call to the server; (4) the action runs and the screen updates. *Choose one.*

- **A.** 3, 2, 1, 4
- **B.** 2, 1, 3, 4
- **C.** 2, 3, 1, 4
- **D.** 2, 3, 4, 1

### Answers

<details>
<summary>Open the answers only after you have answered all ten</summary>

**1. B.** Every screen has a text answer behind it. (A) a note isn't the result; every screen has a complete text answer behind it; (C) a link pulls the customer out of their app, and the result belongs in the answer; (D) a summary isn't the same result; people using text need the full answer. *Domain 4, Building Universal AI Applications (4.9 MCP Apps and Generative UI).* Re-read: [Key concepts](#key-concepts)

**2. D.** Hidden from the model doesn't mean trusted; every call is checked. (A) the model isn't the authority on approvals; (B) anything that can call the server can call the tool; (C) showing details isn't checking rights. *Domain 4, Building Universal AI Applications (4.9 MCP Apps and Generative UI).* Re-read: [Key concepts](#key-concepts)

**3. C.** Customer data is never run as code in the screen. (A) stripping misses other forms of code and mangles real names; show data as text; (B) a model rewrite is not a reliable defence; (D) hiding it until a click still runs the code once it is shown. *Domain 5, Trust: Security, Compliance and Honest Evidence (5.1 Security Review and Threats).* Re-read: [Key concepts](#key-concepts)

**4. A, C.** The host renders the screen in an isolated frame. The sandbox can't call the server directly; calls go through the host. (B) the host renders a live page in a sandbox; it isn't a server-side image; (D) the sandbox can't see the rest of the conversation. *Domain 4, Building Universal AI Applications (4.9 MCP Apps and Generative UI).* Re-read: [Key concepts](#key-concepts)

**5. B.** A payload budget keeps screens fast and within limits. (A) the screen needs the data it shows; (C) compression helps a little, but the screen still loads everything; (D) pages sent at once are still 3,000 rows in one payload. *Domain 4, Building Universal AI Applications (4.9 MCP Apps and Generative UI).* Re-read: [Key concepts](#key-concepts)

**6. A.** Screens respect host theming. (B) light-mode colours can fail in dark mode; follow the host's theme; (C) it clashes with dark themes and can still be unreadable; (D) black text on a dark background is unreadable. *Domain 4, Building Universal AI Applications (4.9 MCP Apps and Generative UI).* Re-read: [Key concepts](#key-concepts)

**7. D.** MCP Apps put the key moments inside Claude and ChatGPT. (A) screens have a payload budget; the reason is where the customer works; (B) calls go through the host; the reason is that review happens in the chat; (C) listing is a channel, but the reason here is reviewing where the customer already works. *Domain 4, Building Universal AI Applications (4.9 MCP Apps and Generative UI).* Re-read: [Key concepts](#key-concepts)

**8. A.** Text-only apps depend on the text answer. (B) text-only apps don't render screens; (C) theming matters, but the log's only failure is the incomplete text answer; (D) customers in that app get an incomplete answer now. *Domain 4, Building Universal AI Applications (4.9 MCP Apps and Generative UI).* Re-read: [Key concepts](#key-concepts)

**9. D.** Standard APIs keep the screen portable. (A) client-specific calls break in the other app unless there is a standard fallback; (B) separate builds break the one core; (C) it gives up customers in the other app. *Domain 4, Building Universal AI Applications (4.9 MCP Apps and Generative UI).* Re-read: [Key concepts](#key-concepts)

**10. C.** Click, the host relays it, the server checks, then it acts. (A) the host has nothing to pass before the click; (B) the server can't check before the host passes the call; (D) acting before the check is the failure the check prevents. *Domain 4, Building Universal AI Applications (4.9 MCP Apps and Generative UI).* Re-read: [Key concepts](#key-concepts)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the academy repo.

- [ ] Your fork is synced with the academy repo
- [ ] This step's work is committed in `venture/`, with your notes in `step-22-your-first-mcp-app/NOTES.md`
- [ ] No secrets, no real person's personal details and no customer data are committed
- [ ] A review screen built with the standard MCP Apps API, working in Claude and ChatGPT (`claude.png`, `chatgpt.png`)
- [ ] The same review works by text alone (`text.png`), and the same React component renders the worker's signed approval-link page
- [ ] Every click is a tool call checked on the server; a hidden tool called directly is still refused for a person without the role, with a test
- [ ] Customer data is never run as page code, and the payload stays within budget, with tests
- [ ] Tenant isolation: a user of one company can't load another company's screen data, with a test
- [ ] `NOTES.md` starts with your "Done when" sentence, and records what you did, your Gilsdorf grades with their evidence, and what you would do differently
- [ ] **Practice questions:** your score out of ten and the domains of any misses are in `NOTES.md`, from answering the ten questions on your own before opening the answers
- [ ] **Decision log:** this step's main decision is in `venture/docs/decision-log.md`, with the options you weighed and who decided it; the step's main decision is yours, made before your AI argued the other side
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-22-done` and pushed

## References

- [Chapter 20. Interactive connectors](https://agentfactory.panaversity.org/building-ai-workers/mcp-apps/overview/)
- [MCP Apps overview](https://modelcontextprotocol.io/extensions/apps/overview)
- [MCP Apps SDK](https://github.com/modelcontextprotocol/ext-apps)

---

← [Step 21: Your Product as an MCP Connector](../step-21-your-product-as-an-mcp-connector/) · [Roadmap](../README.md#roadmap) · [Step 23: Long Work in the Chat: Tasks, Events and Confirmations](../step-23-long-work-in-the-chat/) →
