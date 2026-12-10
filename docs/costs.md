# Costs

Unlike the other Panaversity bootcamps, this one costs real money once real users arrive, because you are running a company. This page lists what you will pay for, when, the limits to set before anything can spend, and how to clean up what you no longer need. Prices change: check each provider's pricing page when you sign up, and write the date and the numbers in your step's `NOTES.md`.

## Set these first

Before the first deploy or the first model call:

- **Model provider:** a workspace or project for your company with a **monthly spending limit**, and a key that lives only in `.env`, `.dev.vars` and Worker secrets (step 2).
- **Cloudflare:** a **billing notification** (step 5).
- **Neon:** know your plan's limits for compute and storage, and turn on any spending notification your plan offers (step 5).
- **Stripe:** **test mode** until step 37 is reviewed.
- **A monthly budget** for the company, written in Step 00.

## What you pay for, and when

| Item | From step | What drives the cost | Usually |
| --- | --- | --- | --- |
| Claude plan with Claude Code, or ChatGPT plan with Codex | Step 00 | Your plan | Your existing subscription |
| Model calls (API) | 2 | Tokens per job, the model, and how many jobs | Cents during the toolkit and the build; grows with customers, and is the line [32.3](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/choosing-the-foundation/the-model-is-the-biggest-bill/) calls the biggest bill |
| Cloudflare Workers, Durable Objects, Workflows, Queues, AI Gateway | 5 | Requests, duration and storage | Free tier during the toolkit; a paid Workers plan is likely from step 26 or at launch |
| Cloudflare R2 (receipts and documents) | 18 | Storage and operations, with no fee for downloads | Free tier while building; storage grows with each customer's receipts |
| WhatsApp Business Platform (Cloud API) | 20 | Meta's per-message charges for templates sent outside the 24-hour window, which vary by country; replies inside the window are free | Free test number while building; check [Meta's current pricing](https://developers.facebook.com/docs/whatsapp/pricing/) before launch |
| Neon serverless Postgres | 5 | Compute time and storage, per branch | Free tier while building; a paid plan once production has real customers |
| ksor, your approved knowledge record | 8 | Nothing: it is open source and runs on your machine and in CI. `ksor serve` for your coding agent needs a Postgres database and an embedding key, both on free tiers | Free |
| A domain | 26 | Registration | A small yearly fee |
| A Cloudflare Container for the privacy filter | 31 | Instance size and the time it runs; it sleeps when idle | Needs the Workers Paid plan, whose included usage may cover a pilot's volume; on the free plan, run the filter on your own computer while building |
| Workers AI embeddings (`bge-m3`) | 32 | Text embedded per document | A daily free allowance covers most of the build |
| Eval runs through the Claude API | 34 | Requests in the eval set, runs per week | Cents to a few dollars a run; step 34 asks Claude to estimate it first |
| Stripe | 37 | A percentage of each payment once live | Nothing in test mode |
| Load test | 35 | Model calls at ten times pilot volume | Estimate it first; step 35 asks Claude to, and to cap it |
| Your time and your expert's | Throughout | Review minutes per job | Usually the biggest line in your contribution statement ([37.3](https://agentfactory.panaversity.org/affordable-self-improving-ai-workers/the-economics-of-digital-ftes/the-biggest-line-is-people/)) |
| PCSF-F exam | Step 54 | The exam fee Panaversity publishes with each sitting | Steps 52 to 54 themselves cost nothing: they deploy nothing and use no paid service |

## Keeping it small

- Tests run from **recorded model answers**, so CI and most test runs cost nothing.
- Use an **economy model** where step 6 and step 16 show it is good enough, and the router of step 29 for the rest.
- Durable Objects **hibernate** while a worker waits for a person, so waiting costs nothing (step 18).
- Delete what you don't use (below).

## Cleanup

| What | When to delete it |
| --- | --- |
| The toolkit Worker, Durable Object and Neon table | At the end of step 5 (the step has you do it) |
| The step 16 comparison worker | Once the foundation memo is committed and graded |
| Short-lived Neon branches (tests, migrations, restore drills) | As soon as the test, migration or drill is done |
| Unused model-provider keys | When you stop using them |
| The load-test companies and their data | After step 35 is graded |

Keep production and staging running while your steps are graded, and as long as you have customers. Never delete production data without following your own deletion process (step 30).

---

[Back to the academy README](../README.md)
