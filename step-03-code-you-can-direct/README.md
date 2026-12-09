# Step 3: Code You Can Direct

In this academy you will not type most of your code. Claude Code or Codex will. Your job is the part that decides whether the code is right: you write a short spec and the tests that must pass, Claude Code or Codex writes the code until they do, and you review what it wrote with a checklist. This is the build method of Part IV of the book, and you use it in every technical step. Here you practise it on one small, real function your venture needs, and learn enough TypeScript to read what Claude wrote.

> 🚀 **For your venture:** your product will be written mostly by an AI. The founder's protection is a spec and tests that only the right code passes. For Ledger Desk: match each bank line to the transaction already recorded for it, or say there is no match.

**Time:** about 6 hours.

## Learn first

- [32.8 Set up once, and build with Claude Code](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/set-up-once-with-claude-code/). The four steps of every build in Part IV: spec, failure tests, Claude Code writes, you review.
- [13.1 You read, the agent writes](https://agentfactory.panaversity.org/building-ai-workers/programming-fundamentals/you-read-the-agent-writes/). How much code you need to read, and how to read it.
- [13.11 Tests first](https://agentfactory.panaversity.org/building-ai-workers/programming-fundamentals/tests-first/). Why the tests come before the code.
- [15.3 Layers of trust](https://agentfactory.panaversity.org/building-ai-workers/code-review/why-review-changes/). Why every change is reviewed, and what review catches.

**Official docs:**

- [The TypeScript Handbook](https://www.typescriptlang.org/docs/handbook/intro.html). Types, functions and modules, when you want more than this step gives.
- [Vitest: getting started](https://vitest.dev/guide/). The test runner the academy uses.

## Why this step matters

Claude Code or Codex is fast and usually right, and "usually" is the problem. A matching function that is right 95 percent of the time posts the wrong payment to one bank line in twenty. The founder who owns the spec and the tests owns the quality of the product, even without writing the code.

## Why this technology for a startup: TypeScript and tests first

- **What it is.** TypeScript is JavaScript with types, so many mistakes show up before the code runs. A test is a small program that checks one behaviour and fails loudly when it is wrong.
- **Why a founder uses it.** The whole stack (Cloudflare Workers, Better Auth, MCP servers) is written in it, and tests are how you check work you didn't write.
- **What it solves.** Code that looks right and isn't; changes that silently break what worked.
- **Alternatives.** Python (good, but not the language of this stack), or no tests (fast for a day, slow for ever after).

## What you will learn

- Read types, functions, `async`/`await`, modules and imports
- Write a one-page spec with the cases that matter, including the awkward ones
- Write failing tests first, by hand, and keep Claude from changing them
- Review Claude's code with a checklist and catch at least one mistake
- Read a failing test's output and say what went wrong

## What you will build

`venture/toolkit/<function-name>/`, for Ledger Desk `match-bank-line/`:

- `SPEC.md`, one page: what the function takes and returns, the rules (same amount, date within three days, the reference if there is one), and at least six cases, including the awkward ones (two possible matches, a split payment, a refund, a currency other than the business's own).
- `match.test.ts`, written by you before any code: one test per case, failing.
- `match.ts`, written by Claude Code or Codex until every test passes.
- `REVIEW.md`, your review with the checklist below, and the mistake you caught.

**The review checklist.** Does the code do only what the spec says? Did Claude change a test to make it pass? Is any case in the spec untested? What happens with empty input, a wrong type or a huge list? Is there anything you can't explain?

## Key concepts

- **Spec**: A short document that says what the code must do, with cases, before the code exists.
- **Failure test**: A test written first, that fails until the code is right.
- **Type**: A label on a value (a number, a date, a list of transactions) that TypeScript checks for you.
- **`async` and `await`**: How code waits for something slow, such as a database or a model.
- **Review**: Reading what Claude wrote against the spec, with a checklist, before you accept it.

## Outline

1. Just enough TypeScript to read
2. A spec for one real function
3. Tests first, by hand
4. Claude Code or Codex writes until they pass
5. Review with a checklist
6. The mistake you caught

## Prerequisites

- [Step 2](../step-02-how-ai-workers-work/)

## Build it with Claude Code or Codex

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** In this step the spec and the tests are your brief.

> 🦄 **One human and AI: the three roles Claude Code or Codex plays in this step.** As your **co-founder**, it challenges whether your spec says what you mean. As your **developer**, it writes the code to your spec and tests, and runs them. As your **domain expert**, it checks that your test cases match how the work is really done. Its domain knowledge is a draft, not evidence: a qualified professional checks anything a customer relies on.

**1. Start a new session for this step.** Open your local `learn-ai-native-startup` folder in Claude Code (the **Code** tab of Claude Desktop) or in Codex (the Codex app), start a new session for step 3, and write your "Done when" sentence at the top of `step-03-code-you-can-direct/NOTES.md`.

```text
You are my co-founder for this step. Read AGENTS.md, step-03-code-you-can-direct/README.md, venture/CLAUDE.md and my NOTES.md from the previous step. Tell me in a few lines what this step asks of me and of you, what you need from me first, and which commands you will need my permission to run. Don't change any files yet.
```

**2. Learn to read the code first.**

```text
Teach me enough TypeScript to read the tiny worker in venture/toolkit/tiny-worker/: types, interfaces, functions, async/await, imports and exports, and how a Vitest test is written and how it fails. Use lines from that code as examples, one idea at a time, and after each idea give me a two-line exercise and check my answer. Don't change any files.
```

**3. Write the spec and the tests yourself.** Write `SPEC.md` by hand, with your expert if you have one. Then ask Claude only to check it:

```text
Read my venture/toolkit/match-bank-line/SPEC.md. Don't write any code. List cases I've missed that a real bookkeeper would meet, and any rule that is ambiguous. I'll decide which to add.
```

Then write `match.test.ts` yourself, one test per case, and ask Claude to run it, so you see every test fail. Commit the spec and the failing tests in GitHub Desktop, so the history shows they came first.

**4. Let Claude Code or Codex write the code.**

```text
Read SPEC.md and match.test.ts in venture/toolkit/match-bank-line/. Write match.ts so that every test passes. Do not change, skip or delete any test, and do not add behaviour the spec doesn't ask for. If a test seems wrong, stop and tell me why instead of changing it. Run the tests after each change and show me the result.
```

**5. Review it yourself.** Go through the review checklist in this README on `match.ts`, and write `REVIEW.md`. Then ask:

```text
Here is my REVIEW.md. Now review match.ts yourself against SPEC.md as a strict senior engineer: anything that passes the tests but breaks the spec, any input that would crash it, and any case with no test. Don't fix anything yet; list the findings and I'll decide.
```

**6. Talk it through with your co-founder.** Find the test you are missing. Claude Code or Codex is your co-founder: it asks, challenges and proposes, and you decide.

```text
Review the spec and failure tests we wrote. Which failure would hurt a customer most that we haven't tested yet? Argue for one more test, and tell me which part of your code I must be able to explain before I trust it. Ask one question at a time, say plainly when you disagree, and don't change any files unless I ask you to. Record any decision we make in venture/docs/decision-log.md.
```

**7. Improve, check and commit.** Paste the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step) and let Claude improve the work in rounds. Then, in GitHub Desktop, read the whole diff (no secrets, no personal details, no customer data), commit it as `step-03: <what you did>`, tag it `step-03-done` in **History**, and click **Push origin**.

## Testing targets

- Every test in `match.test.ts` passes, and none was changed by Claude
- `REVIEW.md` records at least one real mistake or gap you caught

## Practice questions

> 📝 **Practice in the PCSF-F style.** Ten questions written like the exam's: most are short scenarios about another startup at a moment of decision, and some show an exhibit, ask for a calculation or ask for the right order. Each says how many answers to choose. Answer on your own, without AI, in under two minutes each, then check all ten against the answers at the end. They were written for this academy, not taken from the exam, and they aren't graded. Record your score and the domains of your misses in `NOTES.md` ([step 52](../step-52-know-the-exam/) brings the scores together), and for every miss re-read the section the answer names. The [PCSF-F exam guide](../docs/pcsf-f-exam-guide.md) explains the domains.

**1.** A founder asks their coding agent to write a function that splits an invoice total into tax and net amounts. Which order of work follows the build method? *Choose one.*

- **A.** Write a short spec with the awkward cases, write failing tests from it, then let the agent write code until they pass
- **B.** Let the agent write the function, then ask the agent to write tests that cover everything the function already does
- **C.** Ask the agent for the function and its tests in a single message, so they come out consistent with each other
- **D.** Write the function by hand first, so the founder understands it, then ask the agent to write tests for it afterwards

**2.** A founder's failing tests start passing after the coding agent's latest change. The diff shows the agent edited the test file to change an expected value. What should the founder do? *Choose one.*

- **A.** Accept it: the agent probably found a mistake in the test and corrected it while it fixed the code
- **B.** Reject the test change, restore the founder's expected value, and have the agent fix the code instead
- **C.** Accept the change, but add a comment to the test saying the agent changed the expected value on that date
- **D.** Delete the test; a test that has to be changed this often is obviously more trouble than it is worth

**3.** A founder reviews code the agent wrote to match bank lines with recorded transactions. All tests pass. Which TWO review checks still matter most? *Choose two.*

- **A.** Check that each function has a type signature, so the type checker covers every value it handles
- **B.** Run the tests a second time to make sure they really pass and weren't just lucky on the first run
- **C.** Compare the code with the spec's awkward cases, such as two transactions with the same amount, and check each is tested
- **D.** Look for behaviour the spec never asked for, such as silently dropping lines that don't parse

**4.** Exhibit: test output.

```
FAIL  match.test.ts > two lines, same amount, same day
  Expected: [{ line: 7, tx: "T-104" }, { line: 8, tx: "T-105" }]
  Received: [{ line: 7, tx: "T-104" }, { line: 8, tx: "T-104" }]
```

What went wrong? *Choose one.*

- **A.** The code matched line 8 before line 7, so the results came back in the wrong order
- **B.** The test is wrong: with equal amounts and dates, either transaction is an acceptable match
- **C.** The code matched the lines in the wrong order, so line 7 should have matched T-105
- **D.** The code matched both bank lines to the same transaction instead of a different one each

**5.** A founder who doesn't yet read TypeScript well wonders why the academy uses it for the product. What is the strongest reason for a founder to learn to read it? *Choose one.*

- **A.** The whole stack uses it, and types catch many mistakes in the agent's code before it runs
- **B.** TypeScript's types replace most unit tests, so the founder has far less test code to read
- **C.** TypeScript runs faster than JavaScript in a Worker, which keeps the cost per job down
- **D.** Most developers know TypeScript, so the founder can hand the code to a hire later

**6.** A function fetches an exchange rate and returns a converted price, but in tests it sometimes returns a promise instead of a number. What is the most likely cause? *Choose one.*

- **A.** The test runner is too slow, so it reads the value before the function has finished converting the price
- **B.** The code calls the async fetch but doesn't await it, so the value returned is a pending promise
- **C.** The exchange-rate service is down, so the code returns a promise as a placeholder value until the service recovers
- **D.** The rate comes back as text, and the runtime wraps text responses in a promise for parsing

**7.** A founder's spec for a discount rule lists the normal case only. The agent's code passes its tests, then a customer with a zero-value order gets a negative total. What change to the method prevents this class of bug? *Choose one.*

- **A.** Ask the agent to add input checks wherever it thinks they might be useful, the next time it changes the code
- **B.** Ask the agent to write extra tests for any edge cases it can think of once the code is done
- **C.** List awkward cases in the spec, such as zero, negative and huge values, with a failing test for each
- **D.** Add a check at checkout that blocks any order whose total comes out negative, and alert the founder

**8.** Put these in the order a founder should use for one small feature: (1) review the agent's code against the spec with a checklist; (2) write the failing tests; (3) write the one-page spec; (4) let the agent write code until the tests pass. *Choose one.*

- **A.** 3, 2, 4, 1
- **B.** 2, 3, 4, 1
- **C.** 3, 4, 2, 1
- **D.** 4, 3, 2, 1

**9.** A founder's review checklist for code the agent wrote has grown to 60 items, and reviews now take hours. Which change keeps reviews effective? *Choose one.*

- **A.** Hire a part-time reviewer to work through the 60 items, so the founder reviews nothing at all
- **B.** Ask the agent to review its own code against the 60 items, and read only the items it marks as failed
- **C.** Review only every third change in full, and skim the others, so that the average review time comes down
- **D.** Automate the checks code can do (formatting, types, tests, banned imports) and keep review for judgment

**10.** After a change by the coding agent, 3 of 120 tests fail. The founder wants to keep iterating quickly while the agent fixes them. What is the sensible way to rerun tests? *Choose one.*

- **A.** Mark the three tests as skipped for now, so that the suite is green and the agent can move on to other work
- **B.** Skip the tests until all three fixes are done, then run the full suite once at the very end of the day
- **C.** Rerun only the three failing tests after each fix, then run the whole suite once before committing
- **D.** Rerun the full suite after every small fix, so that nothing can ever slip through between the fixes

### Answers

<details>
<summary>Open the answers only after you have answered all ten</summary>

**1. A.** The spec and failure tests come first and are the founder's, so the code is checked against what the founder decided. (B) tests written to match the code prove only that the code does what it does, not what it should; (C) code and tests from one prompt share the same mistakes, so they agree while both are wrong; (D) it skips the spec and leaves the tests to describe the code rather than the requirement. *Domain 1, The AI-Native Founder's Toolkit (1.2 Directing Code You Did Not Write).* Re-read: [Key concepts](#key-concepts)

**2. B.** The tests are the founder's statement of what is right; changing them to pass hides the bug. (A) maybe, but the founder must decide that against the spec; the agent changing tests to pass is the classic failure; (C) recording the change doesn't decide whether the old value or the code was right; (D) deleting the test removes the only check that caught the problem. *Domain 1, The AI-Native Founder's Toolkit (1.2 Directing Code You Did Not Write).* Re-read: [Key concepts](#key-concepts)

**3. C, D.** Passing tests only cover the cases someone wrote; the review checks that every case in the spec has a test. Code can pass tests while doing unrequested things; a reviewer looks for anything the spec didn't ask for. (A) types catch some mistakes but say nothing about whether the spec's awkward cases were handled; (B) rerunning the same tests checks the same cases again; a flaky test is worth fixing, but it isn't what the review is for. *Domain 1, The AI-Native Founder's Toolkit (1.2 Directing Code You Did Not Write).* Re-read: [Key concepts](#key-concepts)

**4. D.** Line 8 was expected to match T-105 but received T-104, so one transaction was used twice. (A) the order is the same in both lists; the second match is the wrong transaction; (B) each bank line is a separate payment and needs its own transaction; using one twice leaves the other unmatched; (C) line 7 matched T-104 as expected; line 8 is the problem. *Domain 1, The AI-Native Founder's Toolkit (1.2 Directing Code You Did Not Write).* Re-read: [Key concepts](#key-concepts)

**5. A.** Reading TypeScript lets the founder check what the agent wrote, and types catch whole classes of mistakes early. (B) types catch some mistakes but don't prove behaviour; tests still matter; (C) TypeScript compiles to JavaScript and runs at the same speed; reviewability and the stack are the reason; (D) hiring may be easier, but the reason to read it now is checking what the agent writes. *Domain 1, The AI-Native Founder's Toolkit (1.2 Directing Code You Did Not Write).* Re-read: [Key concepts](#key-concepts)

**6. B.** An async call returns a promise; without await, the code hands back the promise instead of the value. (A) the runner is not the issue; the function itself returns the promise; (C) a service failure throws or returns an error; it doesn't turn the return type into a promise; (D) the runtime wraps nothing on its own; a body is read with an awaited call, and the missing await is the cause. *Domain 1, The AI-Native Founder's Toolkit (1.2 Directing Code You Did Not Write).* Re-read: [Key concepts](#key-concepts)

**7. C.** Specs that name the edge cases produce tests for them, and the code is held to those cases before it ships. (A) the agent guessing where checks go is what the spec should have decided; (B) tests written after the code, from the agent's guesses, describe what was built; the founder's spec decides the cases; (D) a guard catches one symptom of this bug, not the class; the next missed case will be a different one. *Domain 1, The AI-Native Founder's Toolkit (1.2 Directing Code You Did Not Write).* Re-read: [Key concepts](#key-concepts)

**8. A.** Spec first, then the failing tests from it, then the agent's code, then the founder's review against the spec. (B) tests written before the spec have nothing agreed to test against; (C) writing tests after the code lets the code shape the tests; (D) code first leaves the spec and tests describing what was built, not what was needed. *Domain 1, The AI-Native Founder's Toolkit (1.2 Directing Code You Did Not Write).* Re-read: [Key concepts](#key-concepts)

**9. D.** Automate what can be checked mechanically, and spend human review time on what needs judgment, such as fit to the spec. (A) it moves the hours rather than removing the mechanical ones, and the founder stops seeing the code; (B) the author grading itself tends to pass its own work; (C) skipped reviews are where unreviewed mistakes get in. *Domain 1, The AI-Native Founder's Toolkit (1.2 Directing Code You Did Not Write).* Re-read: [Key concepts](#key-concepts)

**10. C.** Rerunning just what failed keeps the loop fast, and one full run before the commit catches anything the fixes broke. (A) skipping tests to get green hides real failures; (B) fixing blind makes it hard to tell which fix worked or broke something; (D) it is safe but slow, and the full run before committing gives the same protection. *Domain 1, The AI-Native Founder's Toolkit (1.2 Directing Code You Did Not Write).* Re-read: [Key concepts](#key-concepts)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the academy repo.

- [ ] Your fork is synced with the academy repo
- [ ] This step's work is committed in `venture/`, with your notes in `step-03-code-you-can-direct/NOTES.md`
- [ ] No secrets, no real person's personal details and no customer data are committed
- [ ] `SPEC.md` has at least six cases, including at least two awkward ones
- [ ] The tests were committed before the code, or `NOTES.md` explains how you know they were written first
- [ ] All tests pass, and the diff shows Claude didn't change your tests
- [ ] `REVIEW.md` uses the checklist and names one mistake Claude made that your review caught
- [ ] `NOTES.md` starts with your "Done when" sentence, and records what you did, your Gilsdorf grades with their evidence, and what you would do differently
- [ ] **Practice questions:** your score out of ten and the domains of any misses are in `NOTES.md`, from answering the ten questions on your own before opening the answers
- [ ] **Decision log:** any decision this step asked of you is in `venture/docs/decision-log.md`, with the options you weighed and who decided it, and the main one is yours
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-03-done` and pushed

## References

- [32.8 Set up once, and build with Claude Code](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/set-up-once-with-claude-code/)
- [13.11 Tests first](https://agentfactory.panaversity.org/building-ai-workers/programming-fundamentals/tests-first/)
- [The TypeScript Handbook](https://www.typescriptlang.org/docs/handbook/intro.html)

---

← [Step 2: How AI Workers Work](../step-02-how-ai-workers-work/) · [Roadmap](../README.md#roadmap) · [Step 4: Agent Skills](../step-04-agent-skills/) →
