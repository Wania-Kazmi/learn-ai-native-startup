# Step 2: How AI Workers Work

Your company will sell work done by an AI Worker, so you need to know what one is under the hood. In this step you build a tiny worker for your venture, by hand, in TypeScript with Claude Code or Codex: one model call, one tool, a loop that keeps going until the job is done or a cap is reached, and a trace of every call. Its test runs from a recorded model answer, so it needs no key and costs nothing. Along the way you learn the words every later step uses: model, token, tool, agent loop, MCP server and AI Worker.

> 🚀 **For your venture:** before you promise a customer that an AI Worker will do their work, see one do a small piece of it, and see exactly what it did and what it cost. For Ledger Desk: given a bank line, look up the business's categories with a tool and suggest one.

**Time:** about 5 hours.

## Learn first

- [21.1 What is an agent, in code?](https://agentfactory.panaversity.org/building-ai-workers/agent-loop-by-hand/what-an-agent-is-in-code/). An agent is a loop around a model call: the model asks for a tool, your code runs it, and the result goes back.
- [21.8 The stops you add yourself](https://agentfactory.panaversity.org/building-ai-workers/agent-loop-by-hand/the-stops-you-add-yourself/). Why every loop needs a turn limit and a spending cap that you write.
- [17.1 MCP in one picture](https://agentfactory.panaversity.org/building-ai-workers/connectors-and-mcp/mcp-in-one-picture/). How the Model Context Protocol lets any AI app use your tools.

**Official docs:**

- [Messages API](https://platform.claude.com/docs/en/api/messages). The one call every worker makes.
- [Tool use](https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview). How a model asks for a tool, and how you send the result back.
- [MCP introduction](https://modelcontextprotocol.io/docs/getting-started/intro). What an MCP server is.
- [Workspaces](https://platform.claude.com/docs/en/manage-claude/workspaces). Keep this academy's key in its own workspace, with a spending limit.

## Why this step matters

Founders who don't understand the machine either promise too much ("it does the books on its own") or too little. After this step you can say exactly what a worker does in one turn, where it can go wrong, what stops it, and why each call costs money. Every product decision in this academy rests on that.

## Why this technology for a startup: an agent loop

- **What it is.** A model call in a loop. Each turn, the model either answers or asks for a tool; your code runs the tool and sends back the result; the loop stops when the model is done or a cap is hit.
- **Why a founder uses it.** It is the smallest true AI Worker. Everything later (durable workers, Workflows, the platform) is this loop made reliable, safe and cheap.
- **What it solves.** Work that needs judgment over several steps, with tools for facts the model doesn't have.
- **Alternatives.** A single prompt with no tools (it can't look anything up), or a framework that hides the loop (fine later, but you should see it once by hand).

**The six words, in one picture:**

```
 you ──task──▶ ┌──────────── agent loop (your code) ────────────┐
               │  model call ──"use tool X"──▶ your tool runs    │
               │      ▲                             │            │
               │      └──────── tool result ────────┘            │
               │  stops when: done · turn cap · dollar cap       │
               └──────────────────────────────┬──────────────────┘
                                              ▼
                                   answer + trace (tokens, cost)
```

A **model** reads text and writes text, counted in **tokens** (pieces of words, which you pay for). A **tool** is a function your code runs when the model asks. The **agent loop** is the code above. An **MCP server** offers tools in a standard way, so Claude, ChatGPT and your own worker can all use them (you build one in step 21). An **AI Worker**, or Digital FTE, is an agent loop made into a dependable employee: it has a job, tools, memory, limits, a reviewer and a cost per result.

## What you will learn

- What a model call sends and receives, and what a token costs
- How a model asks for a tool, and how your code answers
- Why the loop needs a turn cap and a dollar cap that you write
- How a trace shows what ran and what it cost
- How to test a worker from a recorded answer, with no key

## What you will build

`venture/toolkit/tiny-worker/`: a TypeScript project with one tool for your venture (for Ledger Desk, `lookupCategories`, which returns a made-up business's chart of accounts), a loop that stops on the model's answer, a five-turn cap or a five-cent cap, whichever comes first, and a trace file (`trace.json`) with each call's tokens and cost. A test runs the loop from a recorded model answer and checks that the tool was called and the loop stopped for the right reason. All data is made up.

## Key concepts

- **Token**: The unit a model reads and writes in, and is billed by.
- **Tool**: A function your code runs when the model asks for it.
- **Stop reason**: Why the model's turn ended: it answered, or it wants a tool.
- **Turn and dollar caps**: Limits your code enforces, so a confused loop can't run forever or spend without end.
- **Trace**: A record of each call in a run, with its tokens, cost and time.
- **Recorded answer**: A saved model response that lets a test run with no key and no cost.

## Outline

1. A model call, and what it costs
2. One tool for your venture
3. The loop, and the caps you write
4. A trace of every call
5. A test from a recorded answer
6. Where MCP fits

## Prerequisites

- [Step 1](../step-01-your-founder-workspace/)
- An Anthropic Console account with a workspace for this academy, a monthly spending limit, and an API key

## Build it with Claude Code or Codex

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** Write your "Done when" sentence in `NOTES.md` before the first prompt.

> 🦄 **One human and AI: the three roles Claude Code or Codex plays in this step.** As your **co-founder**, it asks what you want the worker to do, and why. As your **developer**, it builds the first loop, runs it and tests it with no key. As your **domain expert**, it plays a professional in your field so the worker has a realistic task. Its domain knowledge is a draft, not evidence: a qualified professional checks anything a customer relies on.

**1. Start a new session for this step.** Open your local `learn-ai-native-startup` folder in Claude Code (the **Code** tab of Claude Desktop) or in Codex (the Codex app), start a new session for step 2, and write your "Done when" sentence at the top of `step-02-how-ai-workers-work/NOTES.md`.

```text
You are my co-founder for this step. Read AGENTS.md, step-02-how-ai-workers-work/README.md, venture/CLAUDE.md and my NOTES.md from the previous step. Tell me in a few lines what this step asks of me and of you, what you need from me first, and which commands you will need my permission to run. Don't change any files yet.
```

**2. Set the key and the limit first.** In the [Console](https://platform.claude.com/), create a workspace for this academy, set its monthly spending limit, and create a key in it.

```text
Set up venture/toolkit/tiny-worker/ as a small TypeScript project (strict mode, Node 24, Vitest for tests). Put ANTHROPIC_API_KEY in a git-ignored .env and add an .env.example with a placeholder. Check that .env is ignored before you do anything else. Explain each file you create in one line.
```

**3. Build the loop.**

```text
Read the Messages API and tool use docs. Build a tiny worker for my venture in venture/toolkit/tiny-worker/: one tool, [for Ledger Desk: lookupCategories, returning a made-up chart of accounts for a made-up bakery], and a loop that sends the task, runs the tool when the model asks, sends back the result, and stops on the model's answer, after five turns, or when the run's cost passes five cents, whichever comes first. Write each call's input tokens, output tokens, cost and time to trace.json. Keep the code short enough that I can read every line, with a comment on why each part exists. Plan first and show me the plan before writing.
```

**4. Run it once, for real.**

```text
Run the worker once on this task: [for Ledger Desk: "Suggest a category for the bank line 'METRO FLOUR SUPPLY 4,250.00 DR' and say why"]. Show me the trace: each call, whether the model asked for the tool, the stop reason, and the total cost. Then walk me through the loop line by line and ask me three questions to check I understood it.
```

**5. Test it with no key.**

```text
Save the model's answers from that run as a recorded fixture, and write tests that run the loop from the fixture with no key and no network: the tool is called once with the right input, the loop stops for the model's answer, and a fixture that keeps asking for the tool stops at the turn cap with a clear reason. Show me the tests failing first by breaking the cap, then passing.
```

**6. Talk it through with your co-founder.** Check that you can explain your own worker. Claude Code or Codex is your co-founder: it asks, challenges and proposes, and you decide.

```text
Ask me five questions, one at a time, to check that I understand the agent loop, tools, MCP servers and AI Workers well enough to tell a customer what my venture's worker will and won't do on its own. Where my answer is shaky, explain it again with my venture as the example. Ask one question at a time, say plainly when you disagree, and don't change any files unless I ask you to. Record any decision we make in venture/docs/decision-log.md.
```

**7. Improve, check and commit.** Paste the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step) and let Claude improve the work in rounds. Then, in GitHub Desktop, read the whole diff (no secrets, no personal details, no customer data), commit it as `step-02: <what you did>`, tag it `step-02-done` in **History**, and click **Push origin**.

## Testing targets

- One real run, with its trace and cost
- The fixture tests pass with no key, including the turn-cap test

## Practice questions

> 📝 **Practice in the PCSF-F style.** Eleven questions written like the exam's: most are short scenarios about another startup at a moment of decision, and some show an exhibit, ask for a calculation or ask for the right order. Each says how many answers to choose. Answer on your own, without AI, in under two minutes each, then check all eleven against the answers at the end. They were written for this academy, not taken from the exam, and they aren't graded. Record your score and the domains of your misses in `NOTES.md` ([step 52](../step-52-know-the-exam/) brings the scores together), and for every miss re-read the section the answer names. The [PCSF-F exam guide](../docs/pcsf-f-exam-guide.md) explains the domains.

**1.** A founder's first agent loop keeps calling a search tool again and again on a confusing question, and a test run cost $40 overnight. What should the loop's own code include? *Choose one.*

- **A.** A line in the system prompt asking the model to stop after five tool calls and to keep its costs low
- **B.** A bigger model: a smarter model would understand the question and would stop searching sooner
- **C.** A larger context window, so the model can see every earlier search result and notice that it is repeating itself
- **D.** A turn cap and a dollar cap that the code enforces, stopping the loop when either is reached

**2.** A worker's loop receives a model response whose stop reason says the model wants a tool. What should the loop's code do next? *Choose one.*

- **A.** Send the request back to the model with a note asking it to confirm the tool is really needed
- **B.** Treat the response as the final answer and show it to the user; the model has stopped writing text
- **C.** Run the requested tool, send its result back to the model in the next call, and continue the loop
- **D.** Run the tool, then show the tool's result to the user as the run's final answer

**3.** Exhibit: a trace from one run of a support worker.

| Call | Input tokens | Output tokens | Tool requested |
| --- | --- | --- | --- |
| 1 | 2,000 | 100 | lookup_order |
| 2 | 2,600 | 120 | lookup_order |
| 3 | 3,200 | 150 | none |

What does the trace show? *Choose one.*

- **A.** Each call resends the conversation so far, so input tokens grow every turn, and the same tool ran twice
- **B.** The worker should be moved to a bigger model: three calls show that it can't do the job in one call
- **C.** The run failed; the last call requested no tool and therefore produced no answer for the customer
- **D.** The model's output is the main cost of the run, so shorter answers would make the most difference to the cost

**4.** A founder wants the worker's test suite to run in CI on every change, without an API key and without spending money. What makes that possible? *Choose one.*

- **A.** Tests that call the cheapest model available, so each run costs only a few cents rather than nothing at all
- **B.** Tests that run from recorded model answers, so the loop's logic is checked against saved responses
- **C.** Tests that call the model on a free tier, with the key held in the CI system's secret store
- **D.** Tests that mock the whole loop function, so only the code around the loop is exercised

**5.** Which TWO statements about an MCP server are accurate? *Choose two.*

- **A.** It is a model that a company trains on its own data, so that the AI app can answer about that company
- **B.** It replaces the agent loop: the server decides which tool to call next and when the job is finished
- **C.** It offers tools, resources and prompts in a standard way that different AI apps can use
- **D.** One remote MCP server can be used from Claude, from ChatGPT and from the founder's own worker

**6.** A worker answers questions about shipping times. A model call costs $3 per million input tokens and $15 per million output tokens. A typical job uses 20,000 input tokens and 1,000 output tokens. What does one job cost in model calls? *Choose one.*

- **A.** $0.060
- **B.** $0.075
- **C.** $0.090
- **D.** $0.360

**7.** A founder's teammate asks what makes an AI Worker different from a single agent loop. Which answer is best? *Choose one.*

- **A.** A worker is a loop made dependable: it has a job, tools, memory, limits, a reviewer and a known cost per result
- **B.** A worker is an agent loop deployed on a server, so it keeps running while the founder's laptop is off
- **C.** A worker uses a much larger model than a loop does, which lets it handle whole jobs instead of single questions
- **D.** A worker is several agent loops working together, each with its own model and its own role in the job

**8.** A founder's trace shows a run stopped at the turn cap with no answer. The question was simple. What should they look at first? *Choose one.*

- **A.** The model choice; a stronger model would have answered a simple question like this in a single turn
- **B.** The turn cap, which should be raised until simple questions like this one can finish without hitting it
- **C.** The tool results in the trace, to see whether a tool returned something the model couldn't use and kept retrying
- **D.** The system prompt, which should tell the model that the question is simple and it should answer at once

**9.** Put these parts of one agent loop turn in the right order: (1) your code runs the requested tool; (2) the model's response asks for a tool; (3) your code sends the model the conversation and the tool list; (4) your code sends the tool result back in the next call. *Choose one.*

- **A.** 1, 3, 2, 4
- **B.** 2, 3, 1, 4
- **C.** 3, 1, 2, 4
- **D.** 3, 2, 1, 4

**10.** A founder compares the per-token prices of two models and picks the cheaper one for their worker. Why can this choice raise the cost of the business? *Choose one.*

- **A.** The cheaper model may get more jobs wrong, and rework costs money; cost per successful job counts
- **B.** Cheaper models can't call tools at all, so the worker would need extra code that costs more to maintain
- **C.** Per-token prices change every week, so a choice based on today's prices will be wrong within a month
- **D.** A cheaper model has a smaller context window, so long jobs would have to be split into several runs

**11.** A founder's worker has one tool, `lookup`, described as "Looks things up." The model often skips it and guesses a category instead. What should change first? *Choose one.*

- **A.** Add a line to the system prompt telling the model to use its tools before it answers
- **B.** Name and describe the tool for what it does and when to use it, with a typed input schema
- **C.** Switch to a larger model that is better at judging when a tool would help with a question
- **D.** Raise the turn cap, so the model gets more chances to decide to call the tool on its own

### Answers

<details>
<summary>Open the answers only after you have answered all eleven</summary>

**1. D.** Caps written in code stop a confused loop whatever the model decides, so a bad run can't run forever or spend without end. (A) a prompt asks; the model can ignore it when confused, which is exactly when the cap matters; (B) a bigger model may loop less, but nothing stops it when it does, and it costs more per call; (C) more context doesn't stop a loop; only a limit the code enforces does. *Domain 4, Building Universal AI Applications (4.2 How AI Workers, Skills and MCP Work).* Re-read: [Key concepts](#key-concepts)

**2. C.** A tool request means the turn isn't finished: the code runs the tool and returns the result so the model can continue. (A) asking for confirmation spends a call and adds nothing; the request is the model's decision, and running it is the code's job; (B) the model hasn't answered yet; it has asked for a fact it needs; (D) the tool result is raw data for the model, which still has to write the answer. *Domain 4, Building Universal AI Applications (4.2 How AI Workers, Skills and MCP Work).* Re-read: [Key concepts](#key-concepts)

**3. A.** The input grows because each call includes everything before it; two lookup_order calls suggest a repeated lookup worth checking. (B) several calls are how a loop works; the trace doesn't show the model is too weak; (C) a call with no tool request is normally the model giving its final answer; (D) output here is a few hundred tokens against thousands of input tokens, so input dominates. *Domain 4, Building Universal AI Applications (4.2 How AI Workers, Skills and MCP Work).* Re-read: [Key concepts](#key-concepts)

**4. B.** Recorded answers let tests check the loop's code exactly and repeatably, with no key and no cost. (A) it still needs a key in CI and costs money on every run, and answers vary between runs; (C) it still needs a key in CI, free tiers are rate-limited, and answers vary between runs; (D) mocking the loop skips the very logic the tests should check; recorded answers replace only the model. *Domain 4, Building Universal AI Applications (4.2 How AI Workers, Skills and MCP Work).* Re-read: [Key concepts](#key-concepts)

**5. C, D.** MCP is a standard: one server describes its tools, resources and prompts, and any MCP client can list and use them. Because it is a standard, the same server reaches several AI apps and the founder's own code. (A) MCP connects AI apps to tools and data; it isn't a model and involves no training; (B) the model and the loop decide; the server offers tools and runs them when asked. *Domain 4, Building Universal AI Applications (4.2 How AI Workers, Skills and MCP Work).* Re-read: [Key concepts](#key-concepts)

**6. B.** 20,000 × $3 / 1,000,000 = $0.06, plus 1,000 × $15 / 1,000,000 = $0.015, so $0.075 a job. (A) this counts only the input tokens and leaves out the output; (C) this prices the input tokens at $3 and adds output as if it were 2,000 tokens; (D) this prices all 21,000 tokens at the $15 output rate. *Domain 1, The AI-Native Founder's Toolkit (1.3 Measuring and Costing an AI Worker).* Re-read: [Key concepts](#key-concepts)

**7. A.** An AI Worker, or Digital FTE, is an agent loop made into a dependable employee with a job, tools, limits, review and a cost per result. (B) hosting isn't what makes a worker; its job, limits, review and cost per result do; (C) model size doesn't make a worker; dependability, limits and review do; (D) one loop can be a worker; several cooperating loops are a design choice, not the definition. *Domain 4, Building Universal AI Applications (4.2 How AI Workers, Skills and MCP Work).* Re-read: [Key concepts](#key-concepts)

**8. C.** The trace shows what each call received; a confusing or failing tool result is a common cause of a loop that never finishes. (A) a stronger model may help, but the trace usually shows why it looped; check that before spending more per call; (B) raising the cap lets the same loop run longer and cost more without fixing why it loops; (D) the prompt doesn't fix a tool returning results the model can't use. *Domain 4, Building Universal AI Applications (4.2 How AI Workers, Skills and MCP Work).* Re-read: [Key concepts](#key-concepts)

**9. D.** The code calls the model with the conversation and tools, the model asks for a tool, the code runs it, and the result goes back in the next call. (A) running a tool before the model has asked for one skips the model's decision; (B) the model can't ask for a tool before the code has called it with the tool list; (C) the code runs a tool only after the model has asked for it. *Domain 4, Building Universal AI Applications (4.2 How AI Workers, Skills and MCP Work).* Re-read: [Key concepts](#key-concepts)

**10. A.** Price per token ignores failures; a model that gets more jobs wrong can cost more per successful job once rework is counted. (B) many cheaper models call tools; the question is quality per job; (C) prices change, but measuring quality and cost per successful job is the lasting fix; (D) some do, but that is a design detail; the lasting cost is wrong jobs and the rework they cause. *Domain 1, The AI-Native Founder's Toolkit (1.3 Measuring and Costing an AI Worker).* Re-read: [Key concepts](#key-concepts)

**11. B.** The model chooses a tool from its name, description and schema, so those must say what it is for. (A) a general instruction still doesn't tell the model what this tool does or when it fits; (C) a bigger model can't know what "Looks things up" means either; (D) more turns don't help a model that doesn't know the tool fits the question. *Domain 4, Building Universal AI Applications (4.2 How AI Workers, Skills and MCP Work).* Re-read: [What you will build](#what-you-will-build)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the academy repo.

- [ ] Your fork is synced with the academy repo
- [ ] This step's work is committed in `venture/`, with your notes in `step-02-how-ai-workers-work/NOTES.md`
- [ ] No secrets, no real person's personal details and no customer data are committed
- [ ] `venture/toolkit/tiny-worker/` runs one tool in a loop with a turn cap and a dollar cap
- [ ] `trace.json` from one real run is committed, with no key in it
- [ ] The tests run from a recorded answer, with no key, and one proves the turn cap stops the loop
- [ ] Your Console workspace has a spending limit, and the key is only in a git-ignored `.env`
- [ ] `NOTES.md` explains the six words (model, token, tool, agent loop, MCP server, AI Worker) in your own words
- [ ] `NOTES.md` starts with your "Done when" sentence, and records what you did, your Gilsdorf grades with their evidence, and what you would do differently
- [ ] **Practice questions:** your score out of ten and the domains of any misses are in `NOTES.md`, from answering the ten questions on your own before opening the answers
- [ ] **Decision log:** any decision this step asked of you is in `venture/docs/decision-log.md`, with the options you weighed and who decided it, and the main one is yours
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-02-done` and pushed

## References

- [21.1 What is an agent, in code?](https://agentfactory.panaversity.org/building-ai-workers/agent-loop-by-hand/what-an-agent-is-in-code/)
- [Tool use](https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview)
- [MCP introduction](https://modelcontextprotocol.io/docs/getting-started/intro)

---

← [Step 1: Your Founder Workspace](../step-01-your-founder-workspace/) · [Roadmap](../README.md#roadmap) · [Step 3: Code You Can Direct](../step-03-code-you-can-direct/) →
