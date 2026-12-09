# PCSF-F Mock B: Answers

> Score yourself only after the full 180 minutes. Count a choose-two question as right only if both letters match. Then fill in the domain table at the end, and copy your score and your weakest domains into `work/sittings.md`. For every question you missed, read the explanation, then the section it names, and log the miss in `work/missed-b.md` as step 54 describes.

## Answer key

| Q | Key | Q | Key | Q | Key | Q | Key | Q | Key |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | B | 22 | B | 43 | A | 64 | B | 85 | A |
| 2 | D | 23 | C | 44 | C | 65 | C | 86 | C |
| 3 | C | 24 | D | 45 | D | 66 | D | 87 | D |
| 4 | A | 25 | C | 46 | C | 67 | C | 88 | A |
| 5 | C | 26 | D | 47 | A | 68 | A | 89 | C, D |
| 6 | B | 27 | B | 48 | B | 69 | B | 90 | A |
| 7 | D | 28 | A | 49 | A | 70 | D | 91 | B |
| 8 | A | 29 | D | 50 | D | 71 | A | 92 | D |
| 9 | C | 30 | C | 51 | B | 72 | B | 93 | C |
| 10 | B | 31 | A | 52 | D | 73 | C | 94 | A |
| 11 | D | 32 | B | 53 | A | 74 | D | 95 | D |
| 12 | A | 33 | D | 54 | B | 75 | A | 96 | B |
| 13 | B | 34 | C | 55 | C | 76 | C | 97 | C |
| 14 | C | 35 | B | 56 | A | 77 | B, D | 98 | B |
| 15 | D | 36 | B | 57 | B | 78 | A | 99 | D |
| 16 | A | 37 | A | 58 | D | 79 | D | 100 | A |
| 17 | B | 38 | D | 59 | C | 80 | B | 101 | C |
| 18 | D | 39 | C | 60 | B | 81 | B | 102 | B, D |
| 19 | A | 40 | A, B | 61 | D | 82 | C | 103 | C |
| 20 | C | 41 | C | 62 | C | 83 | A | 104 | A |
| 21 | A | 42 | D | 63 | A | 84 | B | 105 | B |

## Explanations

**1. B.** A score on cases used for tuning overstates how the worker does on new work. (A) duplicates don't test anything new; (C) tuned-on cases can't show how it handles new work; (D) check with code first, and a judge only where code can't. *Domain 1, The AI-Native Founder's Toolkit (1.3 Measuring and Costing an AI Worker).* Re-read: [Step 6, Key concepts](../../step-06-measure-an-ai-worker/#key-concepts)

**2. D.** Durable workers wait for people without holding a running process; only the small saved state costs anything. (A) a running process costs money and dies in a crash; (B) the worker never approves on the person's behalf; (C) waiting is a normal part of the job. *Domain 4, Building Universal AI Applications (4.4 Durable Workers on Pi Durable and Durable Objects).* Re-read: [Step 18, Key concepts](../../step-18-build-the-durable-worker/#key-concepts)

**3. C.** A well-formed rule names evidence from paying customers, or the pilot's agreed measure, that anyone can check. (A) one user asking twice is one user's preference; (B) a scoring sheet the founders fill in is still their own opinion; (D) a rival's roadmap and passing mentions aren't commitments from customers. *Domain 4, Building Universal AI Applications (4.3 Foundation, Architecture and Scope on the Reference Stack).* Re-read: [Step 28, Key concepts](../../step-28-pay-down-the-debt/#key-concepts)

**4. A.** The strongest competitor is often how the work is done today, and a vendor that can add the feature belongs on the map too. (B) the vendor matters, but leaving out the way 7 of 10 agencies work misses the main rival; (C) ranking doesn't add what is missing; (D) incumbents and manual work win most deals. *Domain 2, Idea Validation and Customer Discovery (2.3 Problem Hypotheses and Markets).* Re-read: [Step 10, Key concepts](../../step-10-market-and-competitors/#key-concepts)

**5. C.** One core and one protocol, with thin adapters at the edges, let the startup reach every channel while no channel owns the product. (A) deep ties to one vendor are the dependence PPP plans to escape; (B) a private format isn't an open protocol and puts the burden on Y; (D) exclusivity deepens the dependence. *Domain 3, Market Entry and Defensibility (3.1 Market Entry with the PPP Strategy).* Re-read: [Step 45, Key concepts](../../step-45-your-moat/#key-concepts)

**6. B.** You still read the diff, but you judge it against what the spec asked for and its tests, not line by line from memory. (A) the summary is the agent's own claim, not evidence; (C) self-review shares the author's blind spots; (D) reading every line with nothing to check it against catches typos, not a missing case or behaviour the spec never asked for. *Domain 1, The AI-Native Founder's Toolkit (1.2 Directing Code You Did Not Write).* Re-read: [Step 3, Key concepts](../../step-03-code-you-can-direct/#key-concepts)

**7. D.** Alert on symptoms, not on causes that may not matter. (A) customers shouldn't be the alerting system; (B) a lower threshold still misses symptoms that aren't CPU; (C) too many alerts get ignored. *Domain 4, Building Universal AI Applications (4.14 Production Readiness and Release Gates).* Re-read: [Step 35, Key concepts](../../step-35-production-ready/#key-concepts)

**8. A.** The SSoR is append-only: corrections supersede earlier entries rather than erasing them. (B) one corrected match is normal, recorded work; (C) editing in place breaks the append-only rule; (D) deleting it loses the history the case file exists to keep. *Domain 4, Building Universal AI Applications (4.6 The Three Governed Records).* Re-read: [Step 18, Key concepts](../../step-18-build-the-durable-worker/#key-concepts)

**9. C.** Routine review is delegated; the founder keeps oversight, not the queue. (A) unreviewed work loses the evidence the autonomy rate needs; (B) a trained reviewer under rules can do routine checks; (D) the worker checking itself removes the review. *Domain 8, Scaling a Company That Runs Without Its Founder (8.1 The Founder Bottleneck and Operations on Workers).* Re-read: [Step 42, Key concepts](../../step-42-the-founder-operating-system/#key-concepts)

**10. B.** State lives in stores, never in a Worker's memory between calls, so any instance can serve any call and a restart loses nothing. (A) a session in memory can also be the wrong person's if routing slips, which no lookup saving justifies; (C) a warm instance can be replaced at any moment; (D) a lock per call serializes every request for no gain. *Domain 4, Building Universal AI Applications (4.8 The Product as an MCP Connector).* Re-read: [Step 21, Key concepts](../../step-21-your-product-as-an-mcp-connector/#key-concepts)

**11. D.** Past buying decisions show who really decides. (A) the riskiest assumption is the one to test, not assume; (B) a future claim isn't evidence of who decides; (C) building first costs months to test one assumption. *Domain 2, Idea Validation and Customer Discovery (2.3 Problem Hypotheses and Markets).* Re-read: [Step 9, Key concepts](../../step-09-a-problem-you-can-test/#key-concepts)

**12. A.** Row-level security must be forced, or owners bypass it. (B) the comparison works; the bypass is the problem; (C) code filters are easy to forget; policies enforce; (D) input can be changed; the setting comes from the verified session. *Domain 4, Building Universal AI Applications (4.7 Multi-Tenant Data on Neon and Better Auth).* Re-read: [Step 20, Key concepts](../../step-20-the-customer-door/#key-concepts)

**13. B.** The context grows every turn, and input tokens are paid for each time. (A) the price per token doesn't change with length; (C) storage is small; the cost is the resent context; (D) models don't tire; the input grows. *Domain 4, Building Universal AI Applications (4.2 How AI Workers, Skills and MCP Work).* Re-read: [Step 2, Key concepts](../../step-02-how-ai-workers-work/#key-concepts)

**14. C.** The person who commits reviews what the agent changed. (A) in the academy, the person reviews and commits; (B) the work is to review the agent's code, not to discard it; (D) tests show what they test, not that nothing else changed. *Domain 1, The AI-Native Founder's Toolkit (1.1 Working with an AI Teammate Under Human Control).* Re-read: [Step 1, Key concepts](../../step-01-your-founder-workspace/#key-concepts)

**15. D.** A brief on a schedule arrives whether or not the founder remembers. (A) fewer runs still depend on someone remembering; (B) it moves the chore to another person instead of automating it; (C) it still waits for the founder, which is the bottleneck. *Domain 8, Scaling a Company That Runs Without Its Founder (8.1 The Founder Bottleneck and Operations on Workers).* Re-read: [Step 42, Key concepts](../../step-42-the-founder-operating-system/#key-concepts)

**16. A.** A prompt is a template the user picks; it then uses the tools. (B) an elicitation asks the person for input during a call; (C) a tool is an action the model chooses to call; (D) a resource is data the model can read. *Domain 4, Building Universal AI Applications (4.2 How AI Workers, Skills and MCP Work).* Re-read: [Step 21, Key concepts](../../step-21-your-product-as-an-mcp-connector/#key-concepts)

**17. B.** Synthetic data gives realistic patterns with no real person's details. (A) the friend's customers never agreed, and coded records can still identify them; (C) published doesn't mean consented for this use; (D) that data was shared for that job only. *Domain 5, Trust: Security, Compliance and Honest Evidence (5.3 Real People, Privacy and Honest Evidence).* Re-read: [Step 26, Key concepts](../../step-26-first-users/#key-concepts)

**18. D.** Only approved knowledge reaches the worker, so corrections lead to a review, not an automatic change. (A) the expert approves rules before they reach the worker; (B) they are evidence worth the expert's review; (C) the worker never changes approved knowledge. *Domain 4, Building Universal AI Applications (4.6 The Three Governed Records).* Re-read: [Step 8, Key concepts](../../step-08-the-founding-pair/#key-concepts)

**19. A.** Features, design and speed can all be copied. (B) a rival can close a feature lead; (C) speed can be bought by a richer rival; (D) features and speed can be copied too. *Domain 3, Market Entry and Defensibility (3.2 The Moat).* Re-read: [Step 45, Key concepts](../../step-45-your-moat/#key-concepts)

**20. C.** Failure tests encode what must never happen, such as a cross-company export. (A) the spec sets no speed limit; (B) useful, but it isn't the failure the spec most guards against; (D) the spec says nothing about column order. *Domain 1, The AI-Native Founder's Toolkit (1.2 Directing Code You Did Not Write).* Re-read: [Step 17, Key concepts](../../step-17-architecture-scope-and-claude-md/#key-concepts)

**21. A.** Better Auth's roles are checked in code before the action, and the admin lacks the right to grant ownership. (B) inviting members isn't the right to grant ownership; (C) a confirmation from someone without the right doesn't add it; (D) telling the owners afterwards doesn't undo an owner the admin wasn't allowed to create. *Domain 4, Building Universal AI Applications (4.7 Multi-Tenant Data on Neon and Better Auth).* Re-read: [Step 20, Key concepts](../../step-20-the-customer-door/#key-concepts)

**22. B.** The real competitor is often how customers do the work now. (A) adding products still misses how most customers work; (C) funding matters less than what customers actually use; (D) they are what the startup must replace. *Domain 2, Idea Validation and Customer Discovery (2.3 Problem Hypotheses and Markets).* Re-read: [Step 10, Key concepts](../../step-10-market-and-competitors/#key-concepts)

**23. C.** Errors written for the model tell it how to recover. (A) blocking hides the problem rather than fixing the call; (B) the model has nothing to look it up in; (D) a stack trace leaks internals and doesn't say what to send. *Domain 4, Building Universal AI Applications (4.8 The Product as an MCP Connector).* Re-read: [Step 21, Key concepts](../../step-21-your-product-as-an-mcp-connector/#key-concepts)

**24. D.** Buyers with no time or staff want results, not tools. (A) they have said they have no time for that; (B) price doesn't create time or staff; (C) they have already shown what they need through how they work. *Domain 2, Idea Validation and Customer Discovery (2.1 Vertical, Beachhead and Business Model).* Re-read: [Step 7, Key concepts](../../step-07-choose-your-vertical/#key-concepts)

**25. C.** Role contracts are enforced in code, not only stated in prompts. (A) customers don't set worker roles from a chat; (B) reversing later isn't enforcement; (D) a prompt can be overridden by injected text. *Domain 4, Building Universal AI Applications (4.12 Running Workers as a Platform with AI Gateway).* Re-read: [Step 29, Key concepts](../../step-29-the-worker-platform/#key-concepts)

**26. D.** Honest annotations let clients treat risky tools with care. (A) that may be true but hides that it destroys data; (B) deleting anything isn't read-only; (C) hints still guide clients that honour them. *Domain 4, Building Universal AI Applications (4.8 The Product as an MCP Connector).* Re-read: [Step 21, Key concepts](../../step-21-your-product-as-an-mcp-connector/#key-concepts)

**27. B.** A prototype is a prop for watching behaviour on a real task, not for collecting opinions. (A) a walkthrough shows them the answers before they try; (C) free exploration has no task to succeed at, and a rating is an opinion; (D) a feature comparison is opinion, not use. *Domain 2, Idea Validation and Customer Discovery (2.4 Customer Discovery and Prototypes).* Re-read: [Step 14, Key concepts](../../step-14-the-prototype-as-a-prop/#key-concepts)

**28. A.** Every action passes identity, authority and rules, and keeps its evidence, whatever the outcome. (B) the rule must hold before the action, not after it; (C) rules apply as well as authority; (D) the model can't waive an approved rule. *Domain 4, Building Universal AI Applications (4.6 The Three Governed Records).* Re-read: [Step 19, Key concepts](../../step-19-workers-delegate-workflows-execute/#key-concepts)

**29. D.** An expired link proves nothing about today's decision. (A) a longer link widens the risk for every approval; (B) the work can still be asked again or escalated; (C) expiry exists because circumstances change. *Domain 4, Building Universal AI Applications (4.4 Durable Workers on Pi Durable and Durable Objects).* Re-read: [Step 18, Key concepts](../../step-18-build-the-durable-worker/#key-concepts)

**30. C.** A rule carries the expert's judgment in a form the worker can apply, with an example, a source and the expert's approval. (A) "usually" isn't a rule, and the model's guesses aren't the expert's judgment; (B) "carefully" can't be applied the same way twice; (D) a learned pattern is a proposal until the expert approves it. *Domain 2, Idea Validation and Customer Discovery (2.2 The Founding Pair and the Expert's Judgment).* Re-read: [Step 8, Key concepts](../../step-08-the-founding-pair/#key-concepts)

**31. A.** Records and corrections come first; dreaming proposes from them; the gate decides. (B) the gate evaluates a candidate dreaming has proposed; (C) dreaming would miss the corrections that teach most; (D) dreaming needs experience records to review. *Domain 4, Building Universal AI Applications (4.13 Improving the Worker Safely).* Re-read: [Step 43, Key concepts](../../step-43-the-worker-that-learns/#key-concepts)

**32. B.** Permissions decide what runs alone, what asks and what never runs. (A) timing doesn't limit what a command can do; (C) an instruction isn't a permission, however loud; (D) it blocks the routine work the agent is there to do. *Domain 1, The AI-Native Founder's Toolkit (1.1 Working with an AI Teammate Under Human Control).* Re-read: [Step 1, Key concepts](../../step-01-your-founder-workspace/#key-concepts)

**33. D.** It combines an easy door with the worst harm: money paid to an attacker. (A) slowness is a service-level issue, not the worst harm; (B) an outage delays work, but nothing is lost or stolen; (C) screens aren't secrets; the money path matters more. *Domain 5, Trust: Security, Compliance and Honest Evidence (5.1 Security Review and Threats).* Re-read: [Step 24, Key concepts](../../step-24-security-review-before-any-user/#key-concepts)

**34. C.** Two copies of the rules drift apart; one core keeps every channel the same. (A) the problem is the duplicated core, not a missing face; (B) the rules are in the founder's code, just twice; (D) both faces exist, so this test is met. *Domain 4, Building Universal AI Applications (4.1 The Universal AI Application).* Re-read: [Step 17, Key concepts](../../step-17-architecture-scope-and-claude-md/#key-concepts)

**35. B.** A trigger is a measure with a threshold the founder set, checked against where it stands today. (A) a feeling isn't a measure, so nobody can tell when it is met; (C) the count says nothing about the dependence the trigger is meant to watch; (D) staying can be the answer, but it is a decision, not a trigger. *Domain 3, Market Entry and Defensibility (3.2 The Moat).* Re-read: [Step 45, Key concepts](../../step-45-your-moat/#key-concepts)

**36. B.** 60 percent of 250 is 150 and 72 percent is 180, so 30 more jobs. (A) this is the change in percentage points, not in jobs; (C) this is 20 percent of 250, the relative rise applied to all jobs; (D) this is the second month's total, not the increase. *Domain 6, Product-Market Fit (6.1 Measures Before Launch).* Re-read: [Step 25, Key concepts](../../step-25-measure-before-launch/#key-concepts)

**37. A.** A tool-use stop means the model is waiting for a tool result; the loop must continue. (B) that would show a token-limit stop reason, not tool use; (C) a normal finish has its own stop reason; (D) the trace shows no tool was run at all. *Domain 4, Building Universal AI Applications (4.2 How AI Workers, Skills and MCP Work).* Re-read: [Step 2, Key concepts](../../step-02-how-ai-workers-work/#key-concepts)

**38. D.** Generated screens are assembled from parts the founder approved. (A) fixed pages lose the generative part; approved parts keep it safe; (B) instructions don't make generated code safe; (C) cleaning arbitrary model-written HTML is a filter that can be bypassed; approved parts remove the risk. *Domain 4, Building Universal AI Applications (4.9 MCP Apps and Generative UI).* Re-read: [Step 38, Key concepts](../../step-38-generative-ui/#key-concepts)

**39. C.** Selling the finished work first can win buyers who aren't ready to buy software. (A) they may buy the result before they buy the tool; (B) the problem is validated here; the delivery is what changes; (D) the evidence says buyers won't adopt software yet. *Domain 2, Idea Validation and Customer Discovery (2.5 Gate Decisions from Evidence).* Re-read: [Step 15, Key concepts](../../step-15-the-idea-gate/#key-concepts)

**40. A, B.** Approved parts keep the screen reliable. The model never decides data access. (C) model-written queries bypass the server's control; (D) every screen keeps a text answer behind it. *Domain 4, Building Universal AI Applications (4.9 MCP Apps and Generative UI).* Re-read: [Step 38, Key concepts](../../step-38-generative-ui/#key-concepts)

**41. C.** A design call names the trade-off from the numbers and what would change it. (A) the open runtime also lost none; (B) the founder decides; the agent's view isn't a reason; (D) that gives no reason from the numbers. *Domain 4, Building Universal AI Applications (4.3 Foundation, Architecture and Scope on the Reference Stack).* Re-read: [Step 16, Key concepts](../../step-16-choose-the-foundation/#key-concepts)

**42. D.** Procurement readiness starts by knowing the gaps. (A) many gaps can be closed with planned work; (B) claiming what isn't ready misleads the buyer; (C) price doesn't replace required controls. *Domain 5, Trust: Security, Compliance and Honest Evidence (5.2 Compliance and Enterprise Readiness).* Re-read: [Step 47, Key concepts](../../step-47-enterprise-ready/#key-concepts)

**43. A.** A cross-company leak is fixed immediately and guarded by a check. (B) a leak can't be accepted; (C) speed of fixing doesn't set priority; (D) a live leak can't wait. *Domain 4, Building Universal AI Applications (4.14 Production Readiness and Release Gates).* Re-read: [Step 28, Key concepts](../../step-28-pay-down-the-debt/#key-concepts)

**44. C.** Per-company skills are private to their company. (A) a note isn't a governed skill; (B) one connector serves many companies' skills; (D) other customers would see that company's rules. *Domain 4, Building Universal AI Applications (4.11 Search with pgvector, Skills over MCP and Distribution).* Re-read: [Step 39, Key concepts](../../step-39-skills-over-mcp/#key-concepts)

**45. D.** Past events show behaviour, and writing down first what would count against the idea keeps the founder honest. (A) showing the prototype turns discovery into a pitch; the prototype has its own sessions; (B) ranking features asks about a product that doesn't exist; (C) ratings are opinions, however neatly they add up. *Domain 2, Idea Validation and Customer Discovery (2.4 Customer Discovery and Prototypes).* Re-read: [Step 11, Key concepts](../../step-11-plan-customer-discovery/#key-concepts)

**46. C.** $2,400 ÷ $300 = 8 months. (A) it divides the wrong way round; (B) it adds $100 a month that isn't there; (D) it assumes the cost is paid back in a year. *Domain 7, Unit Economics, Pricing and Growth (7.2 Unit Economics).* Re-read: [Step 36, Key concepts](../../step-36-know-your-numbers/#key-concepts)

**47. A.** A slice works end to end for a narrow case, so the customer can use it on real work and the founder can measure it. (B) without approval and posting, nothing reaches the books; (C) hand typing removes the work the product is for; (D) a tested engine alone does no work a customer can accept. *Domain 4, Building Universal AI Applications (4.3 Foundation, Architecture and Scope on the Reference Stack).* Re-read: [Step 17, Key concepts](../../step-17-architecture-scope-and-claude-md/#key-concepts)

**48. B.** Without a standalone face, the product can't run without an AI app. (A) one face can still be safe; (C) this is the test the founder is relying on; (D) the founder isn't proposing a second core. *Domain 4, Building Universal AI Applications (4.1 The Universal AI Application).* Re-read: [Step 17, Key concepts](../../step-17-architecture-scope-and-claude-md/#key-concepts)

**49. A.** Two key targets were beaten honestly; the referral miss is a known gap to work on. (B) small numbers call for care, not for discarding clear results; (C) moving the goalposts hides the gap; (D) a referral miss alone doesn't undo strong use and payment. *Domain 6, Product-Market Fit (6.2 Pilots and the Product-Market Fit Verdict).* Re-read: [Step 27, Key concepts](../../step-27-the-pmf-verdict/#key-concepts)

**50. D.** Background work takes its company from the assignment the platform set, never from content or the model. (A) a document can name any company, including a planted one; (B) skipping the tenant check is exactly how data crosses companies; (C) the model must never decide the company. *Domain 4, Building Universal AI Applications (4.7 Multi-Tenant Data on Neon and Better Auth).* Re-read: [Step 5, Key concepts](../../step-05-the-cloud-in-an-afternoon/#key-concepts)

**51. B.** What customers built on the product is a switching cost a rival must pay, and the audit shows where it is missing. (A) features can be copied; (C) the two chat-only customers have built nothing to lose; (D) a price war isn't a moat. *Domain 3, Market Entry and Defensibility (3.2 The Moat).* Re-read: [Step 45, Key concepts](../../step-45-your-moat/#key-concepts)

**52. D.** The case file in the SSoR is the governed record a worker resumes from. (A) a chat transcript isn't the governed record, and it mixes talk with what was decided; (B) the rules say what should happen, not what has happened; (C) summaries are the old worker's account, not the evidence. *Domain 4, Building Universal AI Applications (4.6 The Three Governed Records).* Re-read: [Step 19, Key concepts](../../step-19-workers-delegate-workflows-execute/#key-concepts)

**53. A.** Logged cycles link each change to its measured effect, so the founder learns which changes help. (B) stopping iteration throws away the point of a pilot; (C) ratings are opinions and still can't separate nine changes; (D) shipping daily repeats the same problem, and the founder, not the agent, decides what changes. *Domain 6, Product-Market Fit (6.2 Pilots and the Product-Market Fit Verdict).* Re-read: [Step 26, Key concepts](../../step-26-first-users/#key-concepts)

**54. B.** The second face reuses the core, so nightly work costs little extra. (A) the founder owns the faces, not the AI app's features; (C) a second core doubles the work and drifts; (D) the customer wants the work done with no chat. *Domain 4, Building Universal AI Applications (4.1 The Universal AI Application).* Re-read: [Step 40, Key concepts](../../step-40-plugins-and-the-directories/#key-concepts)

**55. C.** Rules are versioned, so past decisions can be traced to the rule in force at the time. (A) the expert approves rules, not the agent; (B) deleting it leaves the worker without guidance in the meantime; (D) editing in place loses which rule applied to past claims. *Domain 2, Idea Validation and Customer Discovery (2.2 The Founding Pair and the Expert's Judgment).* Re-read: [Step 8, Key concepts](../../step-08-the-founding-pair/#key-concepts)

**56. A.** Forced row-level security and a non-owner role make the policies apply to the app. (B) it works on Neon; a filter in each query is the thing that gets forgotten; (C) enabled isn't forced: table owners skip policies unless they are forced; (D) an index speeds queries; it doesn't make an owner obey the policies. *Domain 4, Building Universal AI Applications (4.7 Multi-Tenant Data on Neon and Better Auth).* Re-read: [Step 20, Key concepts](../../step-20-the-customer-door/#key-concepts)

**57. B.** The worker says whose words it quotes and lets a person decide a conflict. (A) choosing silently hides the conflict; (C) a customer's own policy may rightly differ; (D) picking the lower limit is still the worker choosing silently. *Domain 4, Building Universal AI Applications (4.11 Search with pgvector, Skills over MCP and Distribution).* Re-read: [Step 32, Key concepts](../../step-32-search-by-meaning/#key-concepts)

**58. D.** Build or rent turns on volume and the full cost of running it. (A) that ignores the 20 hours of running it; (B) the numbers decide, not a rule; (C) the founder decides. *Domain 7, Unit Economics, Pricing and Growth (7.4 The Financial Model and the Company Story).* Re-read: [Step 49, Key concepts](../../step-49-the-financial-model/#key-concepts)

**59. C.** The evidence supports the work, and buyers want a person in the loop for now. (A) they are paying for pilots; trust can be built; (B) buyers have said they won't accept that yet; (D) these buyers are already paying. *Domain 2, Idea Validation and Customer Discovery (2.5 Gate Decisions from Evidence).* Re-read: [Step 15, Key concepts](../../step-15-the-idea-gate/#key-concepts)

**60. B.** One object holds the switch, so flipping it stops new work everywhere. (A) it is slow and puts the founder's job on customers; (C) a stop switch exists so no deploy is needed; (D) it destroys the records it is meant to protect. *Domain 4, Building Universal AI Applications (4.5 Business Processes on Workflows, Queues and Cron Triggers).* Re-read: [Step 19, Key concepts](../../step-19-workers-delegate-workflows-execute/#key-concepts)

**61. D.** A person reviews, commits and pushes; the agent proposes. (A) passing tests don't replace review; (B) a week of changes in one commit is hard to review or undo; (C) the agent's work still needs a person's review before it is recorded. *Domain 1, The AI-Native Founder's Toolkit (1.1 Working with an AI Teammate Under Human Control).* Re-read: [Step 1, Key concepts](../../step-01-your-founder-workspace/#key-concepts)

**62. C.** Pivot triggers are measures that show independence now pays. (A) a feeling isn't a trigger; (B) a rival's move doesn't show what pays for this startup; (D) a count without a threshold tied to the dependence isn't a trigger. *Domain 3, Market Entry and Defensibility (3.1 Market Entry with the PPP Strategy).* Re-read: [Step 45, Key concepts](../../step-45-your-moat/#key-concepts)

**63. A.** Every outside company that receives the buyer's data is a subprocessor; the analytics tool receives none. (B) a service that gets no customer data isn't a subprocessor; (C) AI Gateway routes prompts to the providers, so they still receive the data; (D) passing data through still counts. *Domain 5, Trust: Security, Compliance and Honest Evidence (5.2 Compliance and Enterprise Readiness).* Re-read: [Step 33, Key concepts](../../step-33-security-and-compliance-as-product/#key-concepts)

**64. B.** 35 of 50 is 70 percent and 41 of 50 is 82 percent, a rise of 12 points. (A) this counts questions, not percentage points; (C) this divides the 6 extra questions by 35, a relative rise of about 17 percent; (D) this is the new rate, not the change. *Domain 4, Building Universal AI Applications (4.11 Search with pgvector, Skills over MCP and Distribution).* Re-read: [Step 32, Key concepts](../../step-32-search-by-meaning/#key-concepts)

**65. C.** Evidence for and against gets equal care; one-sided synthesis hides the risk. (A) it is more likely the evidence against wasn't recorded; (B) that makes the bias worse; (D) the agent will follow the notes it is given. *Domain 2, Idea Validation and Customer Discovery (2.4 Customer Discovery and Prototypes).* Re-read: [Step 12, Key concepts](../../step-12-talk-to-real-people/#key-concepts)

**66. D.** Without mature APIs or marketplaces, piggybacking has nothing to stand on. (A) the pivot follows piggybacking, not the other way round; (B) waiting hands the market to others; (C) scraping dozens of systems is fragile and slow. *Domain 3, Market Entry and Defensibility (3.1 Market Entry with the PPP Strategy).* Re-read: [Step 41, Key concepts](../../step-41-a-repeatable-channel/#key-concepts)

**67. C.** 0.02 + 0.50 × 1.00 = $0.52; model M costs 0.05 + 0.20 × 1.00 = $0.25. (A) this is the model price alone, ignoring the cost of fixing failures; (B) this is model M's total cost per job, not model N's; (D) this adds a full fix to every job and subtracts nothing. *Domain 1, The AI-Native Founder's Toolkit (1.3 Measuring and Costing an AI Worker).* Re-read: [Step 13, Key concepts](../../step-13-price-it-before-you-build/#key-concepts)

**68. A.** Each route has its own package and review, and none should wait on another. (B) skipping directories loses the customers who search there; (C) each app and directory has its own format and review; (D) holding two routes for one review risks having nothing to show. *Domain 4, Building Universal AI Applications (4.11 Search with pgvector, Skills over MCP and Distribution).* Re-read: [Step 40, Key concepts](../../step-40-plugins-and-the-directories/#key-concepts)

**69. B.** A lesson is released, not written live. (A) real data can still produce a wrong lesson; (C) the gate makes it safe without switching it off; (D) timing and a count don't make an untested lesson safe. *Domain 4, Building Universal AI Applications (4.13 Improving the Worker Safely).* Re-read: [Step 43, Key concepts](../../step-43-the-worker-that-learns/#key-concepts)

**70. D.** A sponsor with the authority to act on the result makes the verdict count; a contact runs the day to day. (A) a contact who can't decide to buy can't turn a good result into a sale; (B) a measure with nobody to own it decides nothing; (C) six targets blur one outcome. *Domain 6, Product-Market Fit (6.2 Pilots and the Product-Market Fit Verdict).* Re-read: [Step 26, Key concepts](../../step-26-first-users/#key-concepts)

**71. A.** A durable wait uses saved state and an alarm, not memory. (B) the issue is the lost reminder, not the bill; (C) objects are evicted; timers in memory don't survive it; (D) setTimeout fires once, if it survives at all. *Domain 4, Building Universal AI Applications (4.4 Durable Workers on Pi Durable and Durable Objects).* Re-read: [Step 18, Key concepts](../../step-18-build-the-durable-worker/#key-concepts)

**72. B.** A fallback keeps the confirmation in apps without forms. (A) the model isn't the person confirming; (C) the fallback serves them safely; (D) an irreversible action still needs a confirmation. *Domain 4, Building Universal AI Applications (4.10 Long Work and Confirmations in the Chat).* Re-read: [Step 23, Key concepts](../../step-23-long-work-in-the-chat/#key-concepts)

**73. C.** (8.00 − 2.80) ÷ 8.00 = 65 percent of the price. (A) this is the cost's share of the price, not the margin; (B) this divides the cost by the profit, 2.80 ÷ 5.20; (D) this is the markup on cost, 5.20 ÷ 2.80. *Domain 7, Unit Economics, Pricing and Growth (7.1 Pricing per Result and Getting Paid).* Re-read: [Step 36, Key concepts](../../step-36-know-your-numbers/#key-concepts)

**74. D.** The verified autonomy rate counts jobs accepted without correction out of all jobs, abandoned ones included. (A) corrected jobs needed a person, so they don't show the worker can be relied on; (B) leaving out the abandoned jobs flatters the rate; (C) speed says nothing about whether the work was right. *Domain 6, Product-Market Fit (6.1 Measures Before Launch).* Re-read: [Step 25, Key concepts](../../step-25-measure-before-launch/#key-concepts)

**75. A.** Settings come from a store keyed by company, such as KV, read per request. (B) that is the cost the global tries to avoid, not the problem with it; (C) instances are shared between companies' requests; (D) it compiles; the problem is what the global holds. *Domain 4, Building Universal AI Applications (4.3 Foundation, Architecture and Scope on the Reference Stack).* Re-read: [Step 17, Key concepts](../../step-17-architecture-scope-and-claude-md/#key-concepts)

**76. C.** Repeated reasoning becomes a typed tool that is cheaper and more reliable. (A) a fixed calculation doesn't need flexibility; (B) it still pays to reason every time; (D) dreaming proposes; the founder approves and the gate releases. *Domain 4, Building Universal AI Applications (4.13 Improving the Worker Safely).* Re-read: [Step 44, Key concepts](../../step-44-releases-and-typed-tools/#key-concepts)

**77. B, D.** Findings are fixed with tests so they stay fixed. An accepted finding is a written, dated decision. (A) without a test, the next change can undo it; (C) reading other data can leak it. *Domain 5, Trust: Security, Compliance and Honest Evidence (5.1 Security Review and Threats).* Re-read: [Step 24, Key concepts](../../step-24-security-review-before-any-user/#key-concepts)

**78. A.** The outbox keeps the event until it is delivered, so nothing is lost. (B) the change committed; only the send failed; (C) the outbox still holds it; (D) the outbox feeds the Queue; it doesn't replace it. *Domain 4, Building Universal AI Applications (4.5 Business Processes on Workflows, Queues and Cron Triggers).* Re-read: [Step 19, Key concepts](../../step-19-workers-delegate-workflows-execute/#key-concepts)

**79. D.** The HMAC binds the arguments, so any change fails the check, whoever sends it. (A) the person and expiry match, but the arguments don't; (B) a new amount needs a new request and a new seal, not a patch on a tampered one; (C) a tampered request is refused, not repaired. *Domain 4, Building Universal AI Applications (4.10 Long Work and Confirmations in the Chat).* Re-read: [Step 23, Key concepts](../../step-23-long-work-in-the-chat/#key-concepts)

**80. B.** Counting accepted work measures value received, so visits driven by reminders don't count. (A) a reminder-driven sign-in still counts as retained; (C) paying without using is its own false positive; (D) it counts exactly the visits the founder expects to be empty. *Domain 6, Product-Market Fit (6.1 Measures Before Launch).* Re-read: [Step 25, Key concepts](../../step-25-measure-before-launch/#key-concepts)

**81. B.** LTV is 400 × 18 = 7,200, and 7,200 ÷ 2,000 = 3.6. (A) this subtracts the CAC from LTV before comparing; (C) this divides CAC by LTV, the wrong way round; (D) this adds the CAC to the LTV. *Domain 7, Unit Economics, Pricing and Growth (7.2 Unit Economics).* Re-read: [Step 36, Key concepts](../../step-36-know-your-numbers/#key-concepts)

**82. C.** The Workflow waits at no cost, and an expiry is handled as a path, not an error. (A) it moves the wait out of the process that owns the close; (B) it rebuilds the wait outside the Workflow and loses its saved steps; (D) fewer polls still poll, and the wait is still built by hand. *Domain 4, Building Universal AI Applications (4.5 Business Processes on Workflows, Queues and Cron Triggers).* Re-read: [Step 19, Key concepts](../../step-19-workers-delegate-workflows-execute/#key-concepts)

**83. A.** An event is a notice; the app fetches the details through tools that check the caller. (B) it puts record contents where the tenant and role checks don't run; (C) an event isn't the approval path; the signed link is; (D) a bare name can't say which company's close is ready. *Domain 4, Building Universal AI Applications (4.10 Long Work and Confirmations in the Chat).* Re-read: [Step 23, Key concepts](../../step-23-long-work-in-the-chat/#key-concepts)

**84. B.** A: 3,000 ÷ 5 = $600; B: 8,000 ÷ 8 = $1,000. A is cheaper. (A) this divides channel A's spend by channel B's customers; (C) this is the blended CAC of both channels, 11,000 ÷ 13; (D) this is channel B's CAC, the dearer one. *Domain 7, Unit Economics, Pricing and Growth (7.3 Channels and Go-to-Market).* Re-read: [Step 41, Key concepts](../../step-41-a-repeatable-channel/#key-concepts)

**85. A.** One port and one contract keep the product the same across vendors. (B) the point is to work where customers already are; (C) every adapter must pass the contract tests; (D) that multiplies the product, which the protocol avoids. *Domain 3, Market Entry and Defensibility (3.1 Market Entry with the PPP Strategy).* Re-read: [Step 41, Key concepts](../../step-41-a-repeatable-channel/#key-concepts)

**86. C.** A finding is fixed with a test or accepted in writing with a date. (A) known users don't stop attackers, and the risk goes unrecorded; (B) hiding a finding breaks the review's record; (D) accepting a finding with a date is the allowed path. *Domain 5, Trust: Security, Compliance and Honest Evidence (5.1 Security Review and Threats).* Re-read: [Step 24, Key concepts](../../step-24-security-review-before-any-user/#key-concepts)

**87. D.** A Durable Object gives the conversation one place where its updates run in order, with strongly consistent storage. (A) a Worker can't count on anything it keeps in memory between requests; (B) KV has no locks and is eventually consistent, so the last write wins; (C) the message isn't lost; its update to the state is. *Domain 4, Building Universal AI Applications (4.4 Durable Workers on Pi Durable and Durable Objects).* Re-read: [Step 18, Key concepts](../../step-18-build-the-durable-worker/#key-concepts)

**88. A.** Small payloads keep screens fast and the model's context small. (B) the model's context isn't a database; (C) screens don't keep data between conversations; (D) it still loads a year of data the screen doesn't show. *Domain 4, Building Universal AI Applications (4.9 MCP Apps and Generative UI).* Re-read: [Step 22, Key concepts](../../step-22-your-first-mcp-app/#key-concepts)

**89. C, D.** It proves escalation works before a real customer needs it. It proves the worker takes work off people, not just passes it on. (A) recorded answers test it before customers are involved; (B) tone matters less than the contract, and a model grading itself is weak evidence. *Domain 8, Scaling a Company That Runs Without Its Founder (8.1 The Founder Bottleneck and Operations on Workers).* Re-read: [Step 46, Key concepts](../../step-46-the-company-runs-on-workers/#key-concepts)

**90. A.** Every claim about a real customer needs their permission and evidence. (B) that fabricates a customer's words; (C) saying it on a call isn't agreeing to be quoted; (D) a recognizable quote still needs permission. *Domain 5, Trust: Security, Compliance and Honest Evidence (5.3 Real People, Privacy and Honest Evidence).* Re-read: [Step 50, Key concepts](../../step-50-the-company-story/#key-concepts)

**91. B.** A cache shared across companies can leak; cache only calls with no company data, or key per company. (A) the issue is who receives it, not whether it repeats; (C) a cache hit is still logged, so cost can still be counted; (D) staleness is a tuning question; the leak is the real risk. *Domain 4, Building Universal AI Applications (4.12 Running Workers as a Platform with AI Gateway).* Re-read: [Step 29, Key concepts](../../step-29-the-worker-platform/#key-concepts)

**92. D.** MCP is an open protocol, so one server serves every app that supports it; tool choice depends on the descriptions, which can be improved and tested in each app. (A) there is no per-app server format; (B) two servers drift apart and double the work for a fix that belongs in the descriptions; (C) it gives up a face the product can serve with the same core. *Domain 4, Building Universal AI Applications (4.2 How AI Workers, Skills and MCP Work).* Re-read: [Step 21, Key concepts](../../step-21-your-product-as-an-mcp-connector/#key-concepts)

**93. C.** It scores well on every line, above all on reach, which a beachhead needs. (A) the founder scores 1 on reaching them; (B) a screen ranks options; it doesn't need perfect scores; (D) the work is neither rule-based nor suited to AI. *Domain 2, Idea Validation and Customer Discovery (2.1 Vertical, Beachhead and Business Model).* Re-read: [Step 7, Key concepts](../../step-07-choose-your-vertical/#key-concepts)

**94. A.** A fallback must obey the same data rule as the primary. (B) routing by activity is the point; (C) a general model can suit a simple activity; (D) the rules decide, not the model. *Domain 4, Building Universal AI Applications (4.12 Running Workers as a Platform with AI Gateway).* Re-read: [Step 29, Key concepts](../../step-29-the-worker-platform/#key-concepts)

**95. D.** Evidence first, then a memo that links to it, then the room that holds it, then sharing. (A) sharing before collecting evidence means sharing unbacked claims; (B) investors would receive the room before the memo exists; (C) a memo written before the evidence invites claims that can't be backed. *Domain 7, Unit Economics, Pricing and Growth (7.4 The Financial Model and the Company Story).* Re-read: [Step 50, Key concepts](../../step-50-the-company-story/#key-concepts)

**96. B.** A queue keeps retrying through the outage, and an event id lets the receiver handle a repeat once. (A) three quick retries all land inside a two-hour outage; (C) the model isn't a delivery channel for systems; (D) holding events assumes the window never moves and still needs repeats handled. *Domain 4, Building Universal AI Applications (4.10 Long Work and Confirmations in the Chat).* Re-read: [Step 23, Key concepts](../../step-23-long-work-in-the-chat/#key-concepts)

**97. C.** Metering happens on the server from accepted results, and one strongly consistent counter stops three people spending the same credits. (A) pricing is per accepted result, and refunds by hand depend on someone noticing; (B) without one consistent counter, three jobs can pass the same check and overspend; (D) the model's count can be wrong or changed. *Domain 7, Unit Economics, Pricing and Growth (7.1 Pricing per Result and Getting Paid).* Re-read: [Step 37, Key concepts](../../step-37-get-paid/#key-concepts)

**98. B.** A segment needs its own proof, message and numbers before money is spent to grow it. (A) dental numbers don't transfer to a segment with different buyers; (C) a stop rule limits the loss but still spends before there is a message or proof; (D) two customers from three pilots isn't proof that only awareness is missing. *Domain 7, Unit Economics, Pricing and Growth (7.3 Channels and Go-to-Market).* Re-read: [Step 48, Key concepts](../../step-48-build-go-to-market/#key-concepts)

**99. D.** The model picks from typed queries, and code does the arithmetic exactly, inside the company's scope. (A) model-written SQL can reach anything the query can, and is hard to check; (B) models make arithmetic mistakes; (C) a stale, rounded total isn't an exact answer from the books. *Domain 4, Building Universal AI Applications (4.8 The Product as an MCP Connector).* Re-read: [Step 21, Key concepts](../../step-21-your-product-as-an-mcp-connector/#key-concepts)

**100. A.** A stable ID first, then the account and its event together, then the safe email, then completion. (B) marking the process complete before the email leaves the email unguarded; (C) welcoming a customer before the account exists can fail or mislead; (D) the process needs its stable ID before it acts, so a restart finds it. *Domain 4, Building Universal AI Applications (4.5 Business Processes on Workflows, Queues and Cron Triggers).* Re-read: [Step 19, Key concepts](../../step-19-workers-delegate-workflows-execute/#key-concepts)

**101. C.** Review is by far the biggest line, so it is where the most can be gained, as long as the evals and approval rules show quality and safety still hold. (A) runtime is the smallest line; (B) that adds little and ignores the biggest line; (D) model calls are a small line here. *Domain 7, Unit Economics, Pricing and Growth (7.2 Unit Economics).* Re-read: [Step 36, Key concepts](../../step-36-know-your-numbers/#key-concepts)

**102. B, D.** Strategy is the founder's. Pricing is a founder decision. (A) rule-based, frequent work suits a worker; (C) a worker with escalation can answer them. *Domain 8, Scaling a Company That Runs Without Its Founder (8.1 The Founder Bottleneck and Operations on Workers).* Re-read: [Step 42, Key concepts](../../step-42-the-founder-operating-system/#key-concepts)

**103. C.** Enterprise features are planned from gaps and tested before the buyer relies on them. (A) SSO is a standard enterprise request a startup can meet; (B) promising what isn't built or tested is a risk the founder takes blind; (D) shared passwords break accountability and access reviews. *Domain 5, Trust: Security, Compliance and Honest Evidence (5.2 Compliance and Enterprise Readiness).* Re-read: [Step 47, Key concepts](../../step-47-enterprise-ready/#key-concepts)

**104. A.** Change, evaluate in every client, apply the gate, then release. (B) a gate after release blocks nothing; (C) evals before the change measure the old version; (D) evaluating after release lets customers meet the break. *Domain 4, Building Universal AI Applications (4.14 Production Readiness and Release Gates).* Re-read: [Step 34, Key concepts](../../step-34-every-client-every-release/#key-concepts)

**105. B.** The company belongs in every store's key. (A) R2 stores any file type; (C) R2 overwrites an object with the same key; (D) unique names still leave the company out of the key, so access can't be limited by company. *Domain 4, Building Universal AI Applications (4.7 Multi-Tenant Data on Neon and Better Auth).* Re-read: [Step 30, Key concepts](../../step-30-tenant-walls-and-deletion/#key-concepts)

## Score by domain

| Domain | Questions | Question numbers | Your right answers | Your percent |
| --- | --- | --- | --- | --- |
| 1. The AI-Native Founder's Toolkit | 7 | 1, 6, 14, 20, 32, 61, 67 | | |
| 2. Idea Validation and Customer Discovery | 12 | 4, 11, 22, 24, 27, 30, 39, 45, 55, 59, 65, 93 | | |
| 3. Market Entry and Defensibility | 7 | 5, 19, 35, 51, 62, 66, 85 | | |
| 4. Building Universal AI Applications | 52 | 2, 3, 7, 8, 10, 12, 13, 16, 18, 21, 23, 25, 26, 28, 29, 31, 34, 37, 38, 40, 41, 43, 44, 47, 48, 50, 52, 54, 56, 57, 60, 64, 68, 69, 71, 72, 75, 76, 78, 79, 82, 83, 87, 88, 91, 92, 94, 96, 99, 100, 104, 105 | | |
| 5. Trust: Security, Compliance and Honest Evidence | 8 | 17, 33, 42, 63, 77, 86, 90, 103 | | |
| 6. Product-Market Fit | 6 | 36, 49, 53, 70, 74, 80 | | |
| 7. Unit Economics, Pricing and Growth | 9 | 46, 58, 73, 81, 84, 95, 97, 98, 101 | | |
| 8. Scaling a Company That Runs Without Its Founder | 4 | 9, 15, 89, 102 | | |
| **Total** | **105** | | | |

The readiness gate in [step 54](../#the-readiness-gate) asks for 80 percent or better on Mock B with no domain below 70 percent, after 75 percent or better on Mock A. The exam's pass mark is 72 percent (76 of 105).
