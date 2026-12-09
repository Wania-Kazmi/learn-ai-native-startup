# Step 31: Keep Personal Data in Its Place

Your customers' text is full of people: the owner's messages name staff, receipts carry phone numbers, bank lines carry account numbers and the names of the people who were paid. Step 30 listed every store and every copy. In this step you stop personal data reaching the places that don't need it: the model provider, logs and traces, AI Gateway's logs, eval sets and, from step 43, the worker's memory. You do it with **OpenAI Privacy Filter**, an open-weight model that finds personal data in text, run on your own infrastructure so the text never leaves it to be checked. You measure it on your own field's text before you trust it, decide yourself what each flow does with what it finds, and prove with tests that planted personal data never arrives where it shouldn't.

> 🚀 **For your venture:** an owner sends Ledger Desk a WhatsApp message: "Paid Ayesha Khan 45,000 for October, her account 0123-4567-8901, call her on 555 0142 if the bank asks." The categorizing worker needs to know this is a salary payment. It doesn't need Ayesha's account number, phone number or full name to know that, and none of them should land in a log line or a provider's request log. The close worker, which posts the entry, does need the real payee, and gets it back from your own database, never from the model.

**Time:** about 13 hours.

## Learn first

- [35.4 Model routing](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/model-routing/). Data classes, and why a model is allowed only the data its terms permit. This step adds the part that tells you which class a piece of text belongs to.
- [35.7 Tenants, connectors and deletion](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/tenants-connectors-and-deletion/). Every store and every copy: the fewer copies of personal data, the less there is to delete.
- [28.3 Layers of defense that keep the agent working](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/layers-of-defense/). Every layer that is itself a model lowers the odds instead of guaranteeing anything, and costs something. A privacy filter is such a layer.
- [28.6 Fail closed](https://agentfactory.panaversity.org/building-ai-workers/guardrails-and-agent-security/fail-closed/). What a flow does when the filter can't answer.
- [25.5 Sanitizing input](https://agentfactory.panaversity.org/building-ai-workers/prompts-and-structured-output/sanitizing-input/). Cleaning text before a model reads it.

**Official docs:**

- [Introducing OpenAI Privacy Filter](https://openai.com/index/introducing-openai-privacy-filter/). What it is, the eight labels it finds, its benchmarks and its stated limits.
- [OpenAI Privacy Filter model card (PDF)](https://cdn.openai.com/pdf/c66281ed-b638-456a-8ce1-97e9f5264a90/OpenAI-Privacy-Filter-Model-Card.pdf). Architecture, label policy, decoding controls, evaluation and known failure modes. Read the limitations before you write a single prompt.
- [The model on Hugging Face](https://huggingface.co/openai/privacy-filter) and [its source repository](https://github.com/openai/privacy-filter). The weights (Apache 2.0), a Transformers.js example and the failure modes; the repository's own tools are in Python and are not used in this step.
- [Transformers.js](https://huggingface.co/docs/transformers.js/index). Runs the model from TypeScript; support for Privacy Filter arrived in release 4.2.0.
- [Cloudflare Containers](https://developers.cloudflare.com/containers/), its [limits and instance types](https://developers.cloudflare.com/containers/platform-details/limits/) and [pricing](https://developers.cloudflare.com/containers/platform/pricing/). Where the filter runs beside your Worker, and what that costs.
- [Workers limits](https://developers.cloudflare.com/workers/platform/limits/). Why the model can't run inside the Worker itself (128 MB of memory per isolate).

## Why this step matters

Every copy of personal data is something you must protect, list, explain to a buyer and delete on request. Most copies are accidents: a debug log that printed the whole message, a trace that recorded the prompt, a golden case pasted from a pilot. The cheapest copy to protect is the one you never made. An open-weight filter you run yourself finds names that regular expressions miss, without sending the text to another company to be checked. But it is a model: it misses some names and was trained mostly on English. Trusting it unmeasured swaps one risk for another.

## Why this technology for a startup: an open-weight privacy filter

- **What it is.** OpenAI Privacy Filter, released in April 2026 as a preview under the Apache 2.0 licence, is a small token-classification model (OpenAI reports 1.5 billion parameters, about 50 million active per token, and up to 128,000 tokens of context) that labels spans of text with eight categories: `private_person`, `private_address`, `private_email`, `private_phone`, `private_url`, `private_date`, `account_number` and `secret`. Its decoding controls trade recall (finding more) against precision (marking less that isn't personal).
- **Why a founder uses it.** It runs on your own infrastructure, so checking text doesn't create another copy at another company, and the Apache 2.0 licence allows commercial use. It turns "we try not to log personal data" into a measured control you can show a buyer.
- **Alternatives.** Regular expressions alone (good for emails, phone numbers and account formats, poor at names); a hosted detection API (another subprocessor, and another copy); other open-source detectors; or sending everything only to models whose terms allow personal data (simpler, but logs and traces still need cleaning). Rules for fixed formats plus the model for names, measured together, is a common mix.
- **Its limits, in OpenAI's words and yours.** OpenAI says it is not an anonymization tool, a compliance certification or a replacement for policy review, and that it can miss uncommon names, initials, regional naming conventions and new credential formats, and over-mark public entities and high-entropy strings. It is primarily English, and its accuracy may drop on other languages and scripts. Its label policy is fixed: changing what counts as personal means fine-tuning, which this step doesn't do. It cannot run inside a Worker: even the 4-bit weights are close to a gigabyte, far past a Worker's 128 MB, so on the reference stack it runs in a Cloudflare Container beside your Worker, which needs the Workers Paid plan. Memory decides the instance type: `lite` (256 MiB) and `basic` (1 GiB) can't hold the model and its runtime, so start from `standard-1` (4 GiB) and measure.

> ✨ **Your Universal AI Application:** both faces share the filter. Text that reaches your standalone worker on WhatsApp and text that reaches your MCP connector from Claude or ChatGPT pass through the same flows in your core. See [where this fits in the architecture](../docs/universal-ai-application.md#the-architecture).

## What you will learn

- Find every flow where text leaves your control or is kept longer than the job needs
- Run an open-weight model beside a Worker, in a Container, from TypeScript
- Measure a detector on your own field's text: precision, recall and misses per label
- Choose, per flow, whether to pass, mask, mask and restore, route or refuse
- Prove with planted canary values that personal data never arrives where it shouldn't
- Say honestly what the filter does and doesn't guarantee

## What you will build

In `venture/product/`:

- `docs/personal-data-flows.md`: every flow in which customer text goes somewhere (each model call by worker and activity, logs, OpenTelemetry traces, AI Gateway logs, the messaging webhook, eval sets, the search index, and from step 43 memory), what personal data it carries, whether the destination needs it, and the action you chose for it: **pass** (the destination is allowed it and needs it), **mask** (replace spans with a label such as `[PRIVATE_PERSON]`), **mask and restore** (replace with numbered placeholders, keep the mapping in your own database, put the real values back only where code needs them), **route** (send to a model whose data class allows it, through step 29's router) or **refuse**.
- `privacy-filter/`: a small Node 24 TypeScript service that loads Privacy Filter with Transformers.js and answers one request shape (text in, labelled spans out, validated with Zod), packaged as a container image and run as a Cloudflare Container beside your Worker, with the weights built into the image so a cold start never downloads them.
- `src/privacy/`: the one module the rest of the code calls (`detect`, `mask`, `maskAndRestore`), which applies the action from `personal-data-flows.md`, adds rules for fixed formats where your evaluation shows the model misses them, and fails closed when the filter can't answer. The placeholder mapping is itself personal data, so it is stored in Neon under row-level security with the company as its tenant key, kept only as long as your retention decision says (a scheduled job deletes older rows), and added to `docs/stores.md` and to step 30's deletion scripts.
- `evals/privacy/`: at least 100 synthetic, labelled texts in your field's shapes, with the names, scripts and number formats of your customers' regions, and `docs/privacy-filter-eval.md`: precision and recall per label, the misses by kind, the operating point per flow, the worker's accuracy with and without masking, and the filter's cost.
- `test/privacy/`: canary tests (unique made-up personal values planted in test inputs, then searched for in every recorded model request, log line and trace), a fail-closed test with the container stopped, and the placeholder mapping added to the cross-tenant suite.

In `venture/toolkit/`: a `privacy-check` script that lists anything personal-looking in the files you are about to commit, a second check beside reading your diff, never a replacement for it.

## Key concepts

- **Personal data flow**: A path along which customer text leaves your control or is kept, such as a model call, a log or an eval set.
- **Precision and recall**: Of what the filter marked, the share that was really personal; of what was really personal, the share the filter found.
- **Operating point**: The decoding setting that trades recall against precision, chosen per flow from your own measurements.
- **Mask and restore**: Replacing personal spans with placeholders before a model sees the text, and putting the real values back in code afterwards, from a mapping only your database holds.
- **Canary value**: A unique made-up personal value planted in a test, so that finding it anywhere it shouldn't be proves a leak.

## Outline

1. Every flow, and what it needs
2. The filter beside the Worker
3. Measure it on your own text
4. Decide each flow's action
5. Canaries, and failing closed
6. What it doesn't guarantee

## Prerequisites

- [Step 30](../step-30-tenant-walls-and-deletion/)
- The Workers Paid plan for the Container. On the free plan, run the filter service on your own computer for the evaluation and tests, and write down in `NOTES.md` that production needs the paid plan (see the [Quratulain Zero-Cost AI Workflow](../docs/quratulain-zero-cost-ai-workflow.md)).

## Build it with Claude Code or Codex

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** Write the flows table and each flow's action yourself: they are policy, not code. Claude Code or Codex builds and measures; you decide.

> 🦄 **One human and AI: the three roles Claude Code or Codex plays in this step.** As your **co-founder**, it asks which copies of your customers' personal data you could defend to a buyer, and argues against one of your flow decisions. As your **developer**, it builds the filter service, the privacy module, the evaluation and the canary tests. As your **domain expert**, it explains which personal data your field's documents usually carry and which of it the work genuinely needs, for your expert to confirm. Its domain knowledge is a draft, not evidence: a qualified professional checks anything a customer relies on.

**1. Start a new session for this step.** Open your local `learn-ai-native-startup` folder in Claude Code (the **Code** tab of Claude Desktop) or in Codex (the Codex app), start a new session for step 31, and write your "Done when" sentence at the top of `step-31-keep-personal-data-in-its-place/NOTES.md`.

```text
You are my co-founder for this step. Read AGENTS.md, step-31-keep-personal-data-in-its-place/README.md, venture/CLAUDE.md, venture/product/CLAUDE.md, venture/product/docs/stores.md and my NOTES.md from the previous step. Tell me in a few lines what this step asks of me and of you, what you need from me first, and which commands you will need my permission to run. Don't change any files yet.
```

**2. Every flow, and what it needs.**

```text
Read venture/product/ and venture/product/docs/stores.md. List every flow in which customer text goes somewhere: each model call (by worker and activity, with the data classes step 29's router allows for it), every log line and trace that records message or document text, AI Gateway's logs, the messaging webhook, eval sets, and the search index. For each, say what personal data it can carry and what the destination does with it. Write the table into venture/product/docs/personal-data-flows.md with an empty "action" column, and don't fill that column: I will.
```

Now fill the action column yourself, flow by flow: pass, mask, mask and restore, route or refuse, with one line on why. Then decide how long the placeholder mapping is kept: it is personal data itself, so keep it no longer than the flows that restore from it need it, and write that retention under the table. Record the two hardest choices in `venture/docs/decision-log.md`.

**3. Read the limits, then run the filter beside the Worker.** Read the model card's limitations and write, in `NOTES.md`, three ways you expect it to fail on your field's text. Then:

```text
Read the Transformers.js documentation and the Privacy Filter model page, and the Cloudflare Containers docs, before writing code: these change between releases. Build venture/product/privacy-filter/ as a small Node 24 TypeScript service that loads openai/privacy-filter with @huggingface/transformers (4.2.0 or later) on the CPU, takes text and returns labelled spans with their positions and scores, and validates both with Zod. Build the weights into the container image. Run it locally first and show me it labels one made-up sentence correctly. Then bind it to the Worker as a Cloudflare Container on staging, starting from standard-1 or larger (lite and basic have too little memory for the model), and tell me the instance type you chose, why, its memory use, its cold-start time, its time per 1,000 characters, and its cost per 1,000 messages at my pilot's volume from the Containers pricing page. Don't deploy to production.
```

**4. Measure it on your own text.** Decide first, yourself, which mistake costs more in each flow (a missed name, or a business name masked as a person) and write it in `venture/docs/decision-log.md`.

```text
Write venture/product/evals/privacy/: at least 100 synthetic, labelled texts in the shapes of my field (for Ledger Desk: owner messages, receipt text, bank lines and invoices), with the names, scripts and number formats of the regions in my target customers list, business names that look like people's names, initials, and texts with no personal data. Use only made-up people. Run the filter on them and report precision and recall per label, every miss grouped by kind, and every false mark. Compare it with simple rules for the fixed formats (emails, phone numbers, account numbers) and with both together. Write venture/product/docs/privacy-filter-eval.md. Don't choose an operating point: show me the trade-off and I will.
```

Choose the operating point for each flow yourself from the report, and record it with the numbers that justified it.

**5. Build the privacy module.**

```text
Build venture/product/src/privacy/ as the only module that calls the filter: detect, mask and maskAndRestore, applying the action and operating point each flow has in personal-data-flows.md, plus the rules for fixed formats where my evaluation showed they help. Store the placeholder mapping in Neon under row-level security with the company as tenant key, with a scheduled job that deletes rows older than the retention I wrote in personal-data-flows.md (with a test), add it to stores.md and to scripts/delete-conversation.ts and delete-company.ts, and add it to the cross-tenant suite. When the filter can't answer, fail closed with the action I chose for each flow, never by sending the text unfiltered. Wire it into every flow in the table, then run the worker's golden set with and without masking and add the task accuracy, and the filter's cost per 1,000 messages, to privacy-filter-eval.md.
```

**6. Canaries, and failing closed.**

```text
Write venture/product/test/privacy/: plant unique made-up personal values (a person's name, a phone number, an account number, an email) in test inputs for every flow marked mask, mask and restore or refuse, run each flow with recorded model answers, and search every recorded model request, log line and trace for the canaries. Any canary found where the table says it mustn't be fails the test. Add a test with the filter container stopped that proves each flow fails closed as I chose. Add a test that the close worker posts the real payee from our database, not from the model. Add the suite to CI.
```

Then write `venture/toolkit/privacy-check` with your AI, run it on your own staged files before this step's commit, and note in `NOTES.md` what it found and what you did.

**7. Talk it through with your co-founder.** Defend your flows. Claude Code or Codex is your co-founder: it asks, challenges and proposes, and you decide.

```text
Play a privacy reviewer at an accounting practice that wants to resell my product. Take one flow I marked "pass" and argue that it should be masked, and one I marked "mask" and argue that masking makes the worker worse; make me answer from privacy-filter-eval.md. Then ask me what I would say if they asked "is the data anonymized?". Accept only answers that point to a measurement or a test. Ask one question at a time, say plainly when you disagree, don't recommend a choice before I have made mine, and don't change any files unless I ask you to. Record any decision we make in venture/docs/decision-log.md with who decided it.
```

**8. Improve, check and commit.** Paste the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step) and let Claude improve the work in rounds. Then, in GitHub Desktop, read the whole diff (no secrets, no personal details, no customer data), commit it as `step-31: <what you did>`, tag it `step-31-done` in **History**, and click **Push origin**.

## Testing targets

- `privacy-filter-eval.md` gives precision and recall per label on at least 100 synthetic texts in your field's shapes, with the misses by kind and the chosen operating point per flow
- Every flow in `personal-data-flows.md` has an action you chose, and the canary suite passes for every flow that masks or refuses
- With the filter stopped, every flow fails closed as you chose
- The worker's golden-set accuracy with masking is recorded beside its accuracy without it
- The placeholder mapping is covered by the cross-tenant suite, by deletion and by your retention job

## Practice questions

> 📝 **Practice in the PCSF-F style.** Ten questions written like the exam's: most are short scenarios about another startup at a moment of decision, and some show an exhibit, ask for a calculation or ask for the right order. Each says how many answers to choose. Answer on your own, without AI, in under two minutes each, then check all ten against the answers at the end. They were written for this academy, not taken from the exam, and they aren't graded. Record your score and the domains of your misses in `NOTES.md` ([step 52](../step-52-know-the-exam/) brings the scores together), and for every miss re-read the section the answer names. The [PCSF-F exam guide](../docs/pcsf-f-exam-guide.md) explains the domains.

**1.** A clinic-scheduling startup wants to check patient messages for personal data before they reach its model provider. Its first plan sends each message to a hosted detection API run by another company. What is the main weakness of that plan? *Choose one.*

- **A.** Hosted detectors are tuned on general text and will miss the clinic's own kinds of names
- **B.** Each check adds a network round trip, which slows every message the clinic sends
- **C.** Checking the text makes another copy at another company, which is one more subprocessor
- **D.** Per-call detection fees will cost more than the model call the check protects

**2.** A founder runs an open-weight privacy filter in a Container beside the Worker. Which TWO statements about it can the founder honestly put on the security page? *Choose two.*

- **A.** Personal data is detected in our own infrastructure before text is sent to model providers
- **B.** Names and contact details are removed from text before it reaches any of our providers
- **C.** Because the filter runs on our own hardware, our logs hold no personal data
- **D.** Our measured recall per type of personal data is published, with how we tested it

**3.** Why does the reference stack run the privacy filter in a Cloudflare Container rather than inside the Worker? *Choose one.*

- **A.** Containers start faster than Workers, so the check adds less delay to each request
- **B.** The model's weights are far larger than the memory a Worker isolate gets
- **C.** Workers run only JavaScript, and the filter's model needs a Python runtime
- **D.** The model's open-weight licence forbids running it on serverless platforms

**4.** A payroll startup measures a privacy filter on 300 made-up payslips. It finds names well in English text but misses a third of names written in Arabic script, which half its target customers use. What should it do first? *Choose one.*

- **A.** Ship it; the filter's published multilingual benchmark scores are high
- **B.** Send Arabic-script payslips unmasked, and note the gap on the security page
- **C.** Raise the filter's sensitivity until Arabic names are caught, then ship to everyone
- **D.** Record the gap, add a second check for those texts, and fail closed until it closes

**5.** Exhibit: one flow's evaluation at two operating points, on 400 made-up texts containing 250 real personal spans.

| Setting | Personal spans found | Non-personal spans marked |
| --- | --- | --- |
| Precise | 215 | 5 |
| Broad | 245 | 45 |

The flow sends text to a model whose terms do not allow personal data. Which setting fits, and what is its recall? *Choose one.*

- **A.** Broad, 98 percent recall, accepting more business names masked by mistake
- **B.** Precise, 86 percent recall, with fewer business names masked by mistake
- **C.** Broad, 84 percent recall, counting the 290 spans it marks
- **D.** Precise, 98 percent precision, the measure that matters most here

**6.** A bookkeeping worker categorizes bank lines on a model that may not see personal data, so payee names are masked. The close worker must post the entry with the real payee. How should the real name reach the entry? *Choose one.*

- **A.** Have the first model return the real name alongside the category it chose
- **B.** Pass the real name to the close worker's model, which is a different model
- **C.** Restore it in code from a placeholder mapping in the company's own database
- **D.** Keep the real name in the job's prompt history so the close worker can read it back

**7.** The privacy filter container stops responding during a busy afternoon. A flow is marked "mask" before calling a model that may not see personal data. What should the flow do? *Choose one.*

- **A.** Send the text unmasked, and log a warning for the founder to review later
- **B.** Hold the work or route it to an allowed model, but never send it unmasked
- **C.** Retry the container until it answers, sending unmasked after five failures
- **D.** Send the text with an instruction telling the model to ignore personal data

**8.** What is a canary value in a privacy test? *Choose one.*

- **A.** A real customer value, hashed, that the test checks the filter masks every time
- **B.** A sample of real inputs replayed after each release to check they are still masked
- **C.** A first test that stops the whole suite early whenever the filter is down
- **D.** A made-up personal value planted in input, then searched for in logs and outputs

**9.** A founder adds a placeholder mapping table so masked names can be restored. Which TWO must follow before it holds customer data? *Choose two.*

- **A.** The table carries the company as its tenant key and joins the cross-tenant suite
- **B.** The table is left out of backups so a restore can't bring masked names back
- **C.** The table is shared across companies so the same person gets one placeholder
- **D.** The deletion scripts erase its rows when a customer's data is deleted

**10.** Put these in order for adding a privacy filter to a product: (1) choose each flow's action and operating point; (2) list every flow and what it needs; (3) measure the filter on synthetic text in your field's shapes; (4) prove it with canary tests. *Choose one.*

- **A.** 3, 2, 1, 4
- **B.** 2, 3, 1, 4
- **C.** 2, 1, 4, 3
- **D.** 1, 2, 3, 4

### Answers

<details>
<summary>Open the answers only after you have answered all ten</summary>

**1. C.** Sending text out to be checked creates the very copy the check was meant to prevent, at one more company. (A) any detector, hosted or not, must be measured on the startup's own text; that is a measuring task, not the plan's flaw; (B) a round trip adds little delay, and a fast check would still make the copy; (D) cost can be measured and budgeted, and a free check would still make the copy. *Domain 5, Trust: Security, Compliance and Honest Evidence (5.2 Compliance and Enterprise Readiness).* Re-read: [Why this technology for a startup](#why-this-technology-for-a-startup-an-open-weight-privacy-filter)

**2. A, D.** Both describe what is done and measured. (B) not every flow masks, and a filter misses some spans, so "removed" claims more than was measured; the filter's own makers say it is not an anonymization tool; (C) where the filter runs says nothing about what reaches the logs, which need their own controls and canary tests. *Domain 5, Trust: Security, Compliance and Honest Evidence (5.3 Real People, Privacy and Honest Evidence).* Re-read: [Why this technology for a startup](#why-this-technology-for-a-startup-an-open-weight-privacy-filter)

**3. B.** Even the 4-bit weights are close to a gigabyte, and a Worker isolate has 128 MB. (A) Worker isolates start faster than containers; the reason is memory; (C) the language isn't the limit; the weights wouldn't fit in an isolate whatever ran them; (D) the Apache 2.0 licence allows it. *Domain 4, Building Universal AI Applications (4.3 Foundation, Architecture and Scope on the Reference Stack).* Re-read: [Why this technology for a startup](#why-this-technology-for-a-startup-an-open-weight-privacy-filter)

**4. D.** A measured gap is recorded and covered, and the flow stays closed until it is. (A) a public benchmark isn't this startup's text; (B) disclosing the gap doesn't stop the copy the flow forbids; (C) a new threshold is untested until it is re-measured, and it masks many ordinary words; the gap still needs recording and a fail-closed path. *Domain 5, Trust: Security, Compliance and Honest Evidence (5.3 Real People, Privacy and Honest Evidence).* Re-read: [What you will build](#what-you-will-build)

**5. A.** 245 of 250 is 98 percent recall; when the destination may not see personal data, a miss costs more than a masked business name. (B) 215 of 250 is 86 percent recall, too many misses for this flow; (C) recall counts real spans found, 245 of 250, not spans marked; (D) precision is the wrong measure when misses are the risk. *Domain 4, Building Universal AI Applications (4.12 Running Workers as a Platform with AI Gateway).* Re-read: [Key concepts](#key-concepts)

**6. C.** Code restores the value from the company's own records; the model never needs it. (A) the first model only saw the placeholder, and would have to see the name to return it; (B) it sends personal data to a model that may not see it, unless that model's terms allow it; (D) prompt history is sent to the model too, and it isn't a governed record. *Domain 4, Building Universal AI Applications (4.6 The Three Governed Records).* Re-read: [Key concepts](#key-concepts)

**7. B.** Fail closed: hold, route to an allowed model or refuse, as the founder chose. (A) it sends exactly what the flow forbids; (C) retrying is fine, but it still ends by sending what the flow forbids; (D) an instruction to a model doesn't stop the data reaching the provider. *Domain 5, Trust: Security, Compliance and Honest Evidence (5.1 Security Review and Threats).* Re-read: [Outline](#outline)

**8. D.** A planted, unique, made-up value shows a leak wherever it is found. (A) real personal data never goes in tests, hashed or not; (B) that is a regression set, and real inputs don't belong in it; (C) that is a health check. *Domain 4, Building Universal AI Applications (4.14 Production Readiness and Release Gates).* Re-read: [Key concepts](#key-concepts)

**9. A, D.** The mapping is customer data, so it needs a tenant wall and deletion like every store. (B) the table still needs backups; deletion reaches them through the retention schedule, not by skipping them; (C) sharing across companies is a cross-tenant leak. *Domain 4, Building Universal AI Applications (4.7 Multi-Tenant Data on Neon and Better Auth).* Re-read: [What you will build](#what-you-will-build)

**10. B.** List the flows, measure the filter, choose actions from the measurements, then prove them. (A) you can't measure what matters before you know the flows; (C) the canaries prove actions, so the measurement must come before the actions; (D) actions chosen before the flows are listed miss flows. *Domain 4, Building Universal AI Applications (4.12 Running Workers as a Platform with AI Gateway).* Re-read: [Outline](#outline)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the academy repo.

- [ ] Your fork is synced with the academy repo
- [ ] This step's work is committed in `venture/`, with your notes in `step-31-keep-personal-data-in-its-place/NOTES.md`
- [ ] No secrets, no real person's personal details and no customer data are committed
- [ ] `personal-data-flows.md` lists every flow, with an action you chose and a reason
- [ ] `privacy-filter-eval.md` gives precision and recall per label on at least 100 synthetic texts, including names and scripts from your customers' regions, with the operating point you chose per flow
- [ ] The filter runs beside the Worker on staging (or on your computer on the free plan, noted in `NOTES.md`), with its instance type, memory, timing and cost per 1,000 messages recorded
- [ ] The canary suite passes for every flow that masks or refuses, and runs in CI
- [ ] Every flow fails closed when the filter is down, with a test
- [ ] Your security page and `NOTES.md` describe the filter as a measured layer, never as anonymization or a guarantee
- [ ] Tenant isolation: the placeholder mapping carries the company, is in the cross-tenant suite, is erased by the deletion scripts, and is kept no longer than the retention you chose
- [ ] `NOTES.md` starts with your "Done when" sentence, and records what you did, your Gilsdorf grades with their evidence, and what you would do differently
- [ ] **Practice questions:** your score out of ten and the domains of any misses are in `NOTES.md`, from answering the ten questions on your own before opening the answers
- [ ] **Decision log:** this step's main decision is in `venture/docs/decision-log.md`, with the options you weighed and who decided it; the step's main decision is yours, made before your AI argued the other side
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-31-done` and pushed

## References

- [Introducing OpenAI Privacy Filter](https://openai.com/index/introducing-openai-privacy-filter/)
- [OpenAI Privacy Filter model card (PDF)](https://cdn.openai.com/pdf/c66281ed-b638-456a-8ce1-97e9f5264a90/OpenAI-Privacy-Filter-Model-Card.pdf)
- [openai/privacy-filter on Hugging Face](https://huggingface.co/openai/privacy-filter)
- [35.4 Model routing](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-worker-platform/model-routing/)
- [Cloudflare Containers](https://developers.cloudflare.com/containers/)

---

← [Step 30: Tenant Walls and Deletion](../step-30-tenant-walls-and-deletion/) · [Roadmap](../README.md#roadmap) · [Step 32: Search by Meaning: Answers That Cite or Abstain](../step-32-search-by-meaning/) →
