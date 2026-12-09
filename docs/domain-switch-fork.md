# The Domain Switch Fork

You finished the academy on the default venture, **Ledger Desk**. You now have a working Universal AI Application, built and defended step by step: an AI Worker that does real work, an MCP connector and apps inside Claude and ChatGPT, the three governed records, the tenant walls, the evals, billing and the PPP strategy. The **Domain Switch Fork** is how you turn that into **your own company**: you make a second copy of your finished work, and with Claude Code or Codex you rewrite it from bookkeeping to the domain you want to build in, or to the client problem you were brought in to solve.

This is the second half of the academy's **structured way of starting your own AI-native startup**: first learn the whole company on a guided example, then switch it to your own market and follow the same stages, gates and checks a second time, on your own venture. You don't start from a blank page; you start from a working company you built and understand.

It works because most of what you built doesn't know it is about accounting. The tenant module, the governed door, the case files, the workflows, sign-in, the MCP server, the evals harness and the release gate are the same in any field. What changes is the **domain layer**: the work itself, the expert's rules, the tools, the screens and the adapters. And what can never be copied across is the **evidence**: real conversations, a real pilot and real customers in the new field.

> [!IMPORTANT]
> **AI rewrites the code and the documents. It never rewrites the evidence.** Interviews, pilots, payments and an expert's approval of the rules are redone with real people in the new domain. A switch fork that carries Ledger Desk's interviews or pilot results over to a new field fails, just as inventing them would.

## Who it is for

- **A founder** who learned the academy on Ledger Desk and now has a domain of their own, or wants to choose one from the [list of domains](#domains-you-can-choose) below.
- **A Forward Deployed Engineer** who has a client problem to solve. Choose the [type of problem](#types-of-problem-you-can-solve) below that fits it, and rewrite Ledger Desk for that client's work, with the differences in [If you are an FDE](#if-you-are-an-fde-solving-one-clients-problem).
- **A founder who started with their own idea** and wants a second venture later. The same steps apply, starting from your own finished fork.

The Domain Switch Fork comes **after step 51**. It isn't one of the 51 graded steps, and you don't need it for PCSF-F. It is where the academy ends and your company begins.

## Before you switch

1. **Decide what happens to Ledger Desk's customers.** If your Ledger Desk pilots or customers are real, they rely on you. Keep running Ledger Desk, hand it over, or close it properly: tell them in writing, give them their data, and delete it with your deletion script and its lineage record (step 30). Their data **never** moves to the new venture.
2. **Tag where you start.** Your first fork must be tagged `step-51-done`. The switch fork starts from that tag, so your graded work stays exactly as the grader saw it.
3. **Choose the domain or the problem** with step 7's eight tests and the PPP strategy's four market questions ([The PPP Strategy](piggyback-protocol-pivot.md#choosing-a-market-for-ppp)). Write down why, in a paragraph you could read to an investor. Read [Finding your Domain Switch Fork](finding-your-domain-switch-fork.md) before you choose: its Domain Discovery Framework walks you through the choice, with an anchored scoring rubric, a customer evidence ladder, a worksheet and a worked example.
4. **Find the expert.** A new field needs a new professional who knows the work and will approve the rules your worker follows (step 8). Claude Code or Codex can teach you the field while you look, but its knowledge is a draft until that person signs.

## Make the second copy

GitHub allows only one fork of a repository in each account, and giving the second one a different name doesn't get around this: you can't fork your own repository into the same account. There are two ways to make the second copy:

- **A private copy in your account (recommended).** Duplicate your finished fork into a new private repository named after your venture, as the steps below show. It keeps all your history and tags, and your company's code and strategy stay private.
- **A real fork in your venture's organization.** Create a free [GitHub organization](https://docs.github.com/en/organizations/collaborating-with-groups-in-organizations/creating-a-new-organization-from-scratch) for your venture, then fork your finished fork into it. GitHub allows this because the organization is a different owner. A fork of a public repository is public, so choose this only if you are happy to build your company in the open. Its link to your first fork isn't worth keeping, because you won't sync a rewritten company back to Ledger Desk. You can make it private later, or straight away: in its **Settings**, under **Danger Zone**, click **Leave fork network** ([Detaching a fork](https://docs.github.com/en/pull-requests/how-tos/work-with-forks/detaching-a-fork)), and then change its visibility to private. Leaving is permanent: the repository keeps all its commits but loses the link to the fork it came from, its **Sync fork** button and its issues and pull requests. And everything it showed while it was public may already have been copied, which is why a secret committed to a public repository must be rotated, not just made private.

For the private copy:

1. On GitHub, create a new, **empty**, private repository named after your venture (for example `<venture-name>`). Don't add a README, a licence or a `.gitignore`.
2. Copy your finished fork into it with GitHub's [duplicating a repository](https://docs.github.com/en/repositories/creating-and-managing-repositories/duplicating-a-repository) steps, which keep all its history and tags. Or, if your first fork is public, use [Import a repository](https://github.com/new/import) and paste its URL.
   <details>
   <summary>The duplicating commands, run once from a terminal</summary>

   ```bash
   git clone --bare https://github.com/<your-username>/learn-ai-native-startup.git
   cd learn-ai-native-startup.git
   git push --mirror https://github.com/<your-username>/<venture-name>.git
   cd .. && rm -rf learn-ai-native-startup.git
   ```

   You run these yourself: as everywhere in the academy, Claude Code and Codex never push.
   </details>

3. Clone the new repository in GitHub Desktop, open it in Claude Code or Codex, and start a new session.
4. Use **new accounts and resources** for the new venture: a new Neon project, new Worker names (`<venture>-staging`, `<venture>-prod`), new secrets, a new model workspace with its own spending limit, and a new WhatsApp number if you use one. Nothing points at Ledger Desk's production.
5. **Don't sync it with the academy or with your first fork.** Once you rewrite it for a new domain, syncing would bring back Ledger Desk files and cause conflicts on almost every one. The switch fork is a standalone repository: your company's own. When the academy publishes an update you want, such as a new security rule, read it on GitHub and ask Claude Code or Codex to apply the idea to your code.

Tag each finished switch stage `switch-NN-done` (`switch-01-done` and so on, with the stage numbers below), so your history shows the rewrite step by step.

## What you keep, rewrite and redo

| | What it covers | Steps where you built it | In the switch |
| --- | --- | --- | --- |
| **Keep** | Your skills from the Founder's Toolkit; the foundation and stack; the Workflow, schedule and outbox machinery; the customer door (sign-in, roles, tenant module, signed approval links, the WhatsApp channel); the MCP server and the app framework; long work in the chat; the platform, tenant walls and deletion; the search machinery; the security review and compliance process; releases across clients; production readiness; billing; the learning machinery (with Ledger Desk's lessons removed); plugins and directories; the founder operating system; typed tools and releases; enterprise readiness | 1 to 6, 16, 19 to 21, 23, 24, 28 to 35, 37, 39, 40, 42 to 44, 46, 47 | Reused as they are. Their tests (cross-tenant, door, no blind retry, release gate) **must keep passing at every switch stage**. Change a domain-neutral file only when the new work needs it, and say why in the decision log |
| **Rewrite with AI** | The company's instructions and architecture scope; the worker's domain tools (Ledger Desk's `record_expense` and `ask_books` become your domain's tools, with the same shape: tell it, ask it); the business process each Workflow runs (the monthly close becomes your domain's process); the DSoR adapters to the new field's systems; the domain's Agent Skills; the documents search reads; the screens and generative UI parts; the golden sets' structure; the plans and prices in billing; the numbers, the channel, the moat and PPP route; go-to-market, the financial model and the company story | 4, 17 to 19, 21, 22, 25, 32, 36 to 38, 41, 45, 48 to 50 | Claude Code or Codex rewrites them from your switch plan, layer by layer, with tests first |
| **Redo with real people** | The vertical decision and its evidence; the expert and the founding pair; customer discovery, interviews and pricing; the Idea gate; the KSoR's approved rules; the golden sets' real cases, labelled by the expert; the first users, the pilot and the PMF verdict; the Demo Day | 7 to 15, 25 (cases), 26, 27, 50, and the rules in steps 8 and 43 | Done again, for real, in the new domain. AI may help you prepare and analyse, never stand in |

Ledger Desk's accounting rules, its learned lessons (step 43) and its golden cases are **removed** from the switch fork, not edited: an accountant's approval doesn't approve a clinic's rules. Your old evidence stays in your first fork, where the grader can still see it. The step folders' `NOTES.md` files come across as history; leave them as they are, and keep each switch stage's notes in `venture/docs/switch-notes/`.

## The switch, stage by stage

The numbers in the table above are where you built each part; the stages below are the order you switch them in. Each stage is a session in Claude Code or Codex, ending with tests run, a review in GitHub Desktop, a commit and a `switch-NN-done` tag. You commit; it never does.

**1. Plan the switch.**

```text
Read AGENTS.md, docs/domain-switch-fork.md and everything in venture/. We are switching this company from Ledger Desk (bookkeeping and the monthly close) to [your domain or client problem, in one sentence]. Classify every file and folder in venture/ as keep, rewrite or redo, using the table in docs/domain-switch-fork.md, and list the tests that must keep passing throughout. For each rewrite, say what replaces it in the new domain. Ask me what you need to know about the new work, one question at a time. Then write venture/docs/domain-switch-plan.md. Don't change any other files yet.
```

**2. Clear the old domain out.** Remove Ledger Desk's evidence, approved rules, learned lessons and golden cases from the switch fork, rename the company in `venture/CLAUDE.md` and the product's instructions, and rewrite `vertical-decision.md` as a draft for the new domain marked "to be tested in stage 3". Run the domain-neutral tests: they must still pass.

**3. Redo the Idea stage with real people.** Follow steps 7 to 15 again for the new domain, from their READMEs: the body of work, the expert, the problem statement, market and competitors, discovery, interviews, pricing, the prototype as a prop and the Idea gate. This is the longest stage, because real people set its pace. An honest "no" at the gate is a pass: choose another domain and start this stage again.

**4. Rewrite the domain layer.**

```text
Read venture/docs/domain-switch-plan.md, the Idea gate in venture/docs/, and the interview evidence. Rewrite the domain layer one part at a time, in this order: the architecture scope and CLAUDE.md (step 17); the worker's domain tools and their input schemas (step 18); the DSoR adapters for [the new field's systems], following the entry route (piggyback first or native first) recorded in vertical-decision.md, each behind the same port and contract tests; the business process each Workflow runs (step 19); the Agent Skills (step 4). For each part, write the failure tests first from the evidence, show me the plan, and wait for my yes. Keep every domain-neutral test passing. Don't write any approved rule into the KSoR: rules go in as drafts for my expert.
```

**5. The expert approves the rules.** Your new expert reviews the KSoR drafts and approves them in the governed way of step 8, with their role as the only approval authority. The worker reads approved rules only.

**6. Rewrite the screens and the conversation.** Rewrite the MCP tools and screens (steps 21, 22 and 38) for the new work, including the conversational tools: how a customer tells the worker something, and asks it something, in the new field. Load the new field's documents into search (step 32) and re-run its retrieval questions. Re-run the accessibility checks.

**7. Measure before anyone uses it.** Build new golden sets from real or properly anonymized cases of the new work, labelled by your expert, and run the release gate (steps 25 and 34). Re-run the security review for the new domain's risks (step 24), and the compliance pack for its rules (step 33), especially any data the new field treats as sensitive, such as health, legal or employee records.

**8. Pilot, launch and scale again.** Follow steps 26 and 27 for a real pilot and the PMF verdict (with each pilot customer's records brought in through the door, as step 26 describes), then the new plans and prices in billing (step 37), steps 36, 41, 45 and 48 to 50 for the numbers, the channel, the moat and PPP route, and the company story. Present it as your own Demo Day (step 51).

How long it takes depends mostly on how fast you can talk to people in the new field. The code moves fast, because most of it is kept; the evidence moves at the speed of real conversations and a real pilot.

## If you are an FDE solving one client's problem

A founder switches to a market; an FDE switches to one client. The stages are the same, with these differences:

- **Stage 3 is discovery inside the client.** Your interviews are with the client's people who do the work and the people who own the result, not with a market. Instead of pricing for a market, agree a **contract of success** with the client: the result, how it is measured, and who signs it off (steps 26 and 27). The Idea gate becomes a go or no-go with the client's sponsor.
- **The expert is the client's.** Their professional approves the rules (stage 5), under the client's own policies.
- **The client's data stays in the client's systems and accounts.** Deploy into the client's cloud and database accounts if their rules require it, connect to their systems through adapters with their own credentials, and never copy their records, documents or messages into your repository or your own accounts. Golden cases are built with the client, anonymized, or kept in the client's environment.
- **Stage 8 is the handover.** Run the pilot as the engagement, then hand over something that runs without you: the runbook, the release gate and the operating model (steps 35, 42 and 46). Billing, the channel and the company story apply only if you turn the solution into a product.
- **Ask before you reuse.** Who owns the code you write for a client is a contract question. Agree it in writing before you start, and keep any client's confidential details out of anything you reuse.

## Domains you can choose

Each of these has recurring, checkable work an AI Worker can do inside systems customers already run, an expert who can approve the rules, and incumbents a PPP route can work with or around. There are 61 of them, in twelve sectors. They are starting points, not recommendations: test any of them with step 7's eight tests and the [PPP strategy's four questions](piggyback-protocol-pivot.md#choosing-a-market-for-ppp), and check the rules where your customers are ([Founding across borders](founding-across-borders.md)). Narrow the one you choose to a beachhead (step 7): "clinics" is a sector, "booking and reminders for two-to-five-chair dental practices" is a business.

Bookkeeping and the monthly close for small businesses is Ledger Desk itself, so it isn't listed.

### Finance and back office

| Domain | Recurring work an AI Worker does | The expert who approves the rules | Systems it may work inside | Watch out for |
| --- | --- | --- | --- | --- |
| **Accounts payable** for distributors and retailers | Match supplier invoices to orders and receipts, chase mismatches, prepare payments for approval | An accounts payable lead or accountant | Accounting systems, supplier email, bank portals | Paying the wrong supplier: approvals by signed link only |
| **Accounts receivable and collections** | Send invoices, match incoming payments, chase late payers politely and on schedule, escalate disputes | A credit controller or accountant | Accounting systems, bank feeds, email and messaging | Debt collection rules; tone with valued customers |
| **Payroll and HR administration** for small firms | Collect timesheets and leave, prepare the payroll run, answer staff questions from the policy | A payroll or HR professional | Payroll and HR systems | Personal data, employment law that differs by country |
| **Tax preparation support** for sole traders and small firms | Gather documents, sort transactions, prepare a return for the professional to file | A qualified tax professional | Accounting systems, tax authority portals | In many countries only a registered professional may file: the worker prepares, the professional files |
| **Expense management** | Collect receipts, check them against the expense policy, prepare claims for approval and reimbursement | A finance manager | Expense, card and accounting systems | Policy exceptions need a person; duplicate claims |
| **Audit preparation** | Collect the evidence an auditor asks for, check it is complete, track open requests | An accountant or audit lead | Accounting and document systems | The auditor's judgment is never automated |
| **Cash-flow forecasting** for small firms | Build a rolling forecast from the books, invoices and bills, and warn before cash runs short | An accountant or finance manager | Accounting systems, bank feeds | A forecast is an estimate: say how sure it is |
| **Procurement and supplier onboarding** | Collect supplier documents and bank details, check them, compare quotes, raise orders for approval | A procurement or finance manager | Procurement and accounting systems | Bank-detail fraud: verify changes by a second channel |

### Professional services

| Domain | Recurring work an AI Worker does | The expert who approves the rules | Systems it may work inside | Watch out for |
| --- | --- | --- | --- | --- |
| **Legal intake and contract review** for small practices | Take in new matters, check conflicts, compare contracts against a firm's playbook and flag deviations | A lawyer | Practice management and document systems | Legal advice stays with the lawyer; privilege and confidentiality |
| **Immigration and visa paperwork** | Collect a client's documents, check them against the checklist, track deadlines and application status | A licensed adviser or lawyer | Case management systems, government portals | Advice is a regulated act in many countries; personal data |
| **Accounting-firm practice operations** | Chase clients for their documents, track each job's status, prepare engagement letters | A practice manager | Practice management and document systems | Every client's data stays behind its own wall |
| **Proposals and tender responses** | Draft answers from the firm's approved content library, track requirements and deadlines | A bid manager | Document systems, tender portals | Never promise what the firm hasn't approved |
| **Translation and localization quality** | Check translations against the client's glossary and style rules, flag issues for a linguist | A senior linguist | Translation management systems | Meaning, not just words: the linguist decides |

### Health and care

| Domain | Recurring work an AI Worker does | The expert who approves the rules | Systems it may work inside | Watch out for |
| --- | --- | --- | --- | --- |
| **Clinic front office** | Book and remind, take in patient forms, prepare insurance claims for review | A practice manager, and a clinician for anything clinical | Practice management and scheduling systems | Health data rules; nothing clinical without a clinician |
| **Medical billing and claim denials** | Check claims before they are sent, sort denials by reason, prepare appeals for review | A medical billing specialist | Billing systems, insurer portals | Coding rules change; health data |
| **Dental and veterinary practices** | Recalls and reminders, treatment plan follow-ups, stock of consumables | A practice manager | Practice management systems | Clinical decisions stay with the clinician |
| **Pharmacy operations** | Refill reminders, stock and expiry tracking, supplier orders | A pharmacist | Pharmacy and inventory systems | Dispensing is the pharmacist's act |
| **Home care and care homes** | Schedule visits, collect visit notes, flag missed visits and changes for the care manager | A care manager | Care management and scheduling systems | Vulnerable people: escalate fast, never decide care |

### Education and training

| Domain | Recurring work an AI Worker does | The expert who approves the rules | Systems it may work inside | Watch out for |
| --- | --- | --- | --- | --- |
| **School and course administration** | Answer learner questions from course rules, chase late work, prepare grade reports for teachers | A teacher or academic administrator | Learning management systems | Grades are the teacher's decision; minors' data |
| **Tutoring and coaching centres** | Schedule sessions, take payments, send progress reports to parents | A centre manager or head tutor | Scheduling and payment systems | Minors' data; parent consent |
| **Admissions** | Collect application documents, check completeness, answer applicants' questions, track decisions | An admissions officer | Admissions and student systems | Decisions stay with people; fairness |
| **Workforce training compliance** | Track who must complete which training by when, remind, report completion | A training or compliance manager | Learning and HR systems | Regulated training records must be exact |

### Commerce and retail

| Domain | Recurring work an AI Worker does | The expert who approves the rules | Systems it may work inside | Watch out for |
| --- | --- | --- | --- | --- |
| **E-commerce operations** | Handle order exceptions, returns and refunds within policy, keep the catalogue consistent | An operations manager | Store platforms and their marketplaces | Refunds spend money: approvals and limits |
| **Marketplace sellers** | Keep listings accurate and within each marketplace's rules, watch prices and stock, answer buyers | A marketplace account manager | Marketplace seller tools | Marketplace rules and suspensions |
| **Wholesale order entry** | Turn orders arriving by message, email or phone notes into confirmed orders in the system | A sales administrator | Order, inventory and messaging systems | Misread quantities: confirm before committing |
| **Inventory and purchasing** for shops and distributors | Watch stock, propose purchase orders, reconcile deliveries | A purchasing or stores manager | Inventory and accounting systems | Orders spend money: approvals and limits |
| **Restaurants and hospitality** | Reconcile supplier invoices, track food cost, manage bookings and reviews | An owner or operations manager | Point-of-sale, booking and accounting systems | Thin margins: prove what it saves |
| **Franchise and multi-site operations** | Collect each site's reports, check them against standards, chase what is missing | An operations or area manager | Point-of-sale, reporting and messaging systems | One site's data is not another's to see |

### Property, construction and facilities

| Domain | Recurring work an AI Worker does | The expert who approves the rules | Systems it may work inside | Watch out for |
| --- | --- | --- | --- | --- |
| **Property management** for small landlords | Log and route maintenance requests, chase rent, prepare owner statements | A property manager | Property management systems, accounting systems | Tenant law that differs by place |
| **Real estate agencies** | Follow up enquiries, book viewings, track offers and paperwork to completion | An agent or branch manager | Agency CRM and listing portals | Offers and advice are the agent's acts |
| **Trades and construction** | Turn site notes into quotes, schedule jobs, invoice on completion | An estimator or business owner | Job management and accounting systems | Quotes bind the business: approval first |
| **Facilities maintenance** for multi-site businesses | Take in faults, dispatch contractors, check work is done, match their invoices | A facilities manager | Facilities and accounting systems | Safety issues go straight to a person |
| **Solar and energy installers** | Qualify enquiries, prepare quotes and permit paperwork, schedule service visits | A technical or operations manager | Job management systems, utility portals | Permits and grid rules differ by place |

### Logistics and mobility

| Domain | Recurring work an AI Worker does | The expert who approves the rules | Systems it may work inside | Watch out for |
| --- | --- | --- | --- | --- |
| **Logistics and freight** | Track shipments, chase missing documents, prepare customs paperwork for the broker | A freight forwarder or customs broker | Shipping and freight systems, carrier portals | Customs declarations are often a licensed broker's act |
| **Delivery exceptions** | Handle failed and late deliveries: rebook, inform the customer, claim from the carrier | An operations lead | Delivery and carrier systems | Customer promises need the business's approval |
| **Fleet maintenance and compliance** | Track services, inspections, licences and fines; book work; flag vehicles that must stop | A fleet manager | Fleet and maintenance systems | Safety: an unsafe vehicle is a person's call, fast |
| **Export documentation** | Prepare and check export documents and certificates, track them to shipment | An export manager | Trade portals, document systems | Sanctions and export controls need a person |

### People and hiring

| Domain | Recurring work an AI Worker does | The expert who approves the rules | Systems it may work inside | Watch out for |
| --- | --- | --- | --- | --- |
| **Recruitment administration** | Schedule interviews, keep candidates informed, collect documents and references | A recruiter or HR manager | Applicant tracking systems | Fairness: hiring decisions stay with people |
| **Employee onboarding and offboarding** | Run the checklist: documents, accounts, equipment, training, access removal | An HR or IT manager | HR, identity and IT systems | Access removed on the last day, every time |
| **Staffing agencies** | Match shifts to available workers, collect timesheets, invoice clients and pay workers | An agency manager | Staffing, payroll and accounting systems | Worker rights and pay rules |

### Insurance and financial services

| Domain | Recurring work an AI Worker does | The expert who approves the rules | Systems it may work inside | Watch out for |
| --- | --- | --- | --- | --- |
| **Insurance brokerage** | Prepare renewals, collect claim documents, compare quotes for the broker | A licensed broker | Broker and insurer portals | Advice and placement are licensed acts in many countries |
| **Claims handling support** | Collect and check claim evidence, keep the claimant informed, prepare the file for the handler | A claims handler | Claims systems | The decision is the handler's; fraud signals go to a person |
| **Lending applications** for small lenders | Collect application documents, check completeness, prepare the file for the credit officer | A credit officer | Loan origination systems | Credit decisions and fairness rules stay with people |
| **Customer identity checks (KYC)** | Collect identity and business documents, check them against the rules, track renewals | A compliance officer | Onboarding and screening systems | A wrong pass is a regulatory failure: escalate doubt |

### Marketing, media and events

| Domain | Recurring work an AI Worker does | The expert who approves the rules | Systems it may work inside | Watch out for |
| --- | --- | --- | --- | --- |
| **Agency client reporting** | Pull each client's results into a monthly report, explain changes, flag what needs attention | An account manager | Ad, analytics and reporting tools | Claims about results must be true |
| **Content approvals** | Prepare posts and campaigns from the brand rules, route them for approval, schedule them | A brand or marketing manager | Content and social media tools | Nothing is published without approval |
| **Travel agencies** | Build itineraries, handle changes and cancellations, chase travellers for documents | A travel consultant | Booking systems | Bookings spend money and have deadlines |
| **Events** | Track registrations, suppliers and run sheets; answer attendees; chase deadlines | An event manager | Registration and supplier systems | Last-minute changes need a person |

### Technology services

| Domain | Recurring work an AI Worker does | The expert who approves the rules | Systems it may work inside | Watch out for |
| --- | --- | --- | --- | --- |
| **IT help desk** for small firms | Answer staff questions, reset what policy allows, log and route the rest | An IT manager | Help desk, identity and device systems | Access changes are security changes |
| **Customer support with actions** | Answer from the help content and the customer's own records, and carry out allowed changes | A support lead | Help desks, the product's own systems | Actions beyond the policy; escalation to a person |
| **Software customer onboarding** | Guide a new customer through setup, import their data, check they reach first value | A customer success manager | The product, CRM and help desk | Their data is theirs: imports through the door |
| **Software licence and subscription management** | Track every tool's seats, renewals and cost; flag unused seats before renewal | An IT or finance manager | Identity, billing and procurement systems | Cancelling the wrong tool stops work |

### Public, non-profit and community

| Domain | Recurring work an AI Worker does | The expert who approves the rules | Systems it may work inside | Watch out for |
| --- | --- | --- | --- | --- |
| **Grants and donors** for non-profits | Track grant deadlines and reports, record donations, prepare donor receipts | A finance or development manager | Donor management and accounting systems | Donor privacy; funders' reporting rules |
| **Programme reporting** for non-profits | Collect field data, check it, prepare reports for funders | A programme manager | Survey, data and reporting tools | Beneficiaries' privacy |
| **Membership associations** | Run renewals and payments, answer members, track continuing education records | An association manager | Membership and payment systems | Members' data; renewal deadlines |
| **Housing associations and cooperatives** | Take in repair requests, collect dues, prepare members' statements | A housing or cooperative manager | Property and accounting systems | Residents' rights; urgent repairs go to a person |

### Agriculture, manufacturing and regulated operations

| Domain | Recurring work an AI Worker does | The expert who approves the rules | Systems it may work inside | Watch out for |
| --- | --- | --- | --- | --- |
| **Farm records and certification** | Keep field, input and harvest records; prepare certification and subsidy paperwork | An agronomist or certification adviser | Farm management systems, certifier portals | Certification rules differ by scheme and place |
| **Supplier quality in manufacturing** | Collect supplier certificates and test reports, check them against specifications, chase what is missing | A quality manager | Quality and supplier systems | A wrong pass reaches customers: escalate doubt |
| **Maintenance planning** for small factories | Schedule preventive maintenance, log breakdowns, order parts | A maintenance manager | Maintenance and inventory systems | Safety stops are a person's call |
| **Compliance monitoring** | Track licences and renewals, collect and check required documents, flag gaps | A compliance officer | Document stores, regulators' portals | Rules change: version them in the KSoR |
| **Environmental and safety reporting** | Collect incidents, inspections and readings; prepare the reports a regulator requires | A health and safety or environmental officer | Safety and reporting systems | Reported figures must be exact and traceable |

## Types of problem you can solve

An FDE usually meets a problem before a domain: "our invoices never match", "we answer the same question a hundred times", "month-end takes two weeks". Most client problems are one of these types, and each one is a pattern you already built in Ledger Desk, so you know which parts to keep and which to rewrite.

| Type of problem | What the AI Worker does | Where you built the pattern in Ledger Desk |
| --- | --- | --- |
| **Reconciliation and matching** | Makes two records agree and explains every difference | Bank reconciliation in the worker (step 18) |
| **Intake and triage** | Takes in a request, classifies it, asks for what is missing, routes it | Recording an expense from a message and a receipt (steps 18 and 20) |
| **Documents to records** | Reads a document, extracts what matters, files it with its source | Receipts stored in R2 and linked to entries (step 18) |
| **Questions answered from the client's own records** | Answers in plain language, cites the records, says as of when | Asking the books (step 21) |
| **A process with steps, waits and deadlines** | Runs the process, waits for people, never pays twice | The monthly close as a workflow (step 19) |
| **Approvals and authority** | Prepares the action, gets the right person's approval, acts once, keeps the evidence | Signed approval links and the governed door (steps 18 and 20) |
| **Chasing and follow-up** | Reminds the right person at the right time until it is done | Scheduled reminders and the WhatsApp channel (steps 19 and 20) |
| **Checking work against rules** | Applies the expert's approved rules and escalates what they don't cover | The KSoR and the edge-case suite (steps 8, 43 and 45) |
| **Working inside the client's existing systems** | Does the work in the system the client already runs, through one contract | The DSoR port and its QuickBooks or Xero adapter (steps 17, 18 and 45) |
| **Reports and dashboards on demand** | Builds the view a person asks for, from approved parts | Generative UI (step 38) |
| **A worker that improves** | Learns from corrections, with the expert approving what becomes shared | The worker that learns (step 43) |
| **Moving and cleaning data** | Brings records from an old system or spreadsheets into a new one, checks them and reports what it couldn't bring | Importing a shop's records through the door (step 26) |
| **Keeping two systems in step** | Keeps the same facts consistent between systems, with one of them as the source of truth | The DSoR adapters and the mirror rule (steps 18 and 45) |
| **Scheduling and coordination** | Finds times that work, books them, and rebooks when plans change | Workflows that wait for people, and reminders (steps 19 and 20) |
| **Deadlines and renewals** | Knows every date that matters, and starts the work early enough | Schedules that start each company's close (step 19) |
| **Watching for exceptions** | Notices what is late, missing or unusual, and puts it in front of the right person | Exceptions and open questions in the close (steps 19 and 21) |
| **Drafting for approval** | Prepares a letter, quote, reply or report for a person to approve and send | Reports prepared for the accountant's sign-off (steps 19 and 20) |
| **Onboarding a new customer, employee or supplier** | Runs the checklist, collects documents, sets up accounts, checks it is complete | Onboarding a new company (step 26) |
| **Searching a body of documents** | Finds the passage that answers a question, cites it, or says it can't | Search by meaning that cites or abstains (step 32) |
| **Disputes and claims with evidence** | Builds the file for a dispute or claim from the records, with the origin of every fact | Case files and the door's evidence (steps 18 and 19) |
| **Capturing an expert's know-how** | Turns how an expert works into written rules the expert approves, so others can follow them | Drafts the expert approves in the KSoR (step 8) |
| **Checking people's or AI's work** | Samples finished work, checks it against the rules, and reports quality over time | Golden sets, evals and the release gate (steps 25 and 34) |
| **Plans, forecasts and what-ifs** | Answers "what happens if" from the client's own numbers, computed in code, with its assumptions shown | Typed queries computed in code (step 21) and the financial model (step 49) |
| **Comparing options** | Puts quotes, suppliers or plans side by side on the facts that matter, for a person to choose | Generative UI from approved parts (step 38) |

Write the client's problem as one of these types, or a combination, in stage 1's switch plan. The type tells you which of the worker's tools, workflows and screens you rewrite, and which Ledger Desk tests show the pattern still works.

## Submitting it

The Domain Switch Fork isn't part of the 51-step grade. If your cohort reviews switch forks, submit the new repository's URL through the submission form with the grader account added as a collaborator, and keep the `switch-NN-done` tags and a `NOTES.md` for each stage at `venture/docs/switch-notes/`. The privacy rules don't change: no secrets, no real person's details and no customer's data in the repository, and a client's data never leaves the client's systems.

---

[Back to the README](../README.md)
