# PCSF-F Mock B: Questions

> ⏱️ **Sit it like the real exam.** 105 questions, 180 minutes, closed book: no notes, no AI tools, no other tabs, a basic calculator only. Write your answers on paper or in `work/sittings.md` as you go (for example `1. B`, `2. A, C`), and don't open [answers.md](answers.md) until the 180 minutes are up. Each question says how many answers to choose; a choose-two question scores only if both choices are right.

> 📝 **About this mock.** It follows the domain weights in the [PCSF-F exam guide](../../docs/pcsf-f-exam-guide.md) and covers all 34 objectives, with half its questions on Domain 4, Building Universal AI Applications. It shares no question with Mock A or with any step's practice questions, so your scores on the two mocks can be compared. Claude wrote the questions for this academy; they are not taken from the exam, and a human expert has not yet checked the answer key.

**1.** A founder's golden set has 40 cases. The founder tunes the worker's instructions until it passes all 40.
What does the academy add, and why? *Choose one.*

- **A.** Ten more copies of the hardest case, so the score weighs it more heavily
- **B.** Held-out cases the tuning never saw, to check it didn't just fit the 40
- **C.** Nothing; the worker now passes every case the founder could think of
- **D.** A model judge for every case, as code checks can't measure answer quality

**2.** A Pi Durable worker, in a Cloudflare Durable Object, reaches a step where a person must approve a payment, and the person may take three days to reply.
What should the durable worker do while it waits? *Choose one.*

- **A.** Keep its process running for the three days, so it can respond the moment the approval arrives and the payment isn't delayed
- **B.** Approve the payment itself after a day, so the job doesn't stall
- **C.** Fail the job and ask the customer to start it again after approving
- **D.** Save its state and wait without a running process, then resume from that step when the approval arrives

**3.** A founder has two pilots running and six weeks of build time before launch. Which scope rule should go in the scope document? *Choose one.*

- **A.** Add a feature when a pilot user asks for it twice, since a repeated request shows a real need
- **B.** Add a feature when it scores high on a reach, impact and effort sheet the founders fill in together
- **C.** Add a feature when three paying customers ask in writing, or it blocks a pilot's contract of success
- **D.** Add a feature when a rival ships it and at least two prospects mention it on sales calls

**4.** Exhibit: a founder's draft competitor map for a worker that schedules home-care visits.

| Rival | Type |
| --- | --- |
| CareRoster | Scheduling app |
| VisitPlan | Scheduling app |
| ShiftWise | Scheduling app |

Interviews show 7 of 10 agencies schedule with a coordinator, a phone and a spreadsheet, and the leading agency-management vendor has announced its own scheduling module. What makes the map complete? *Choose one.*

- **A.** Add today's way, a coordinator with a phone and spreadsheet, and the vendor's module
- **B.** Add the vendor's announced module; an incumbent's new feature is the most dangerous rival
- **C.** Rank the three apps by price and features, so the startup's place among them is clear
- **D.** Replace the apps with the AI startups it will actually meet in deals

**5.** A startup sits on vendor X's marketplace, which brings 60 percent of its customers. Vendor Y wants an integration, and customers want to use the product from Claude and ChatGPT. The CTO wants to build each integration in that vendor's own style. What does "standardize behind one protocol" say? *Choose one.*

- **A.** Build deep native ties to vendor X first, since it brings most customers, and add the others later
- **B.** Offer vendor Y the startup's own private format, so the integration follows the startup's design
- **C.** Keep one core behind one port, with an adapter per vendor and an MCP connector for the AI apps
- **D.** Sign an exclusive deal with vendor X for featured placement, and turn vendor Y down for now

**6.** A founder reviews a large change the coding agent made to the billing module. Which review approach fits directing code you didn't write? *Choose one.*

- **A.** Accept it if the agent's summary of the change sounds complete and confident
- **B.** Read the diff against the spec with a checklist, and run the spec's tests
- **C.** Ask the agent to review its own change and approve it if it finds nothing
- **D.** Read every line from top to bottom, without the spec, until each one is fully understood

**7.** A startup's alert fires when CPU on its servers passes 80 percent. Customers often report slow jobs when no alert has fired.
What should the alerts be based on? *Choose one.*

- **A.** Customer reports, triaged by the support lead as they arrive through the help desk
- **B.** Lower CPU thresholds, such as 50 percent, so the alerts fire much earlier
- **C.** Every metric the platform records, each with its own threshold
- **D.** Symptoms customers feel, such as job time and errors, against targets

**8.** Exhibit: entries in a case file for one matter.

| # | Time | Entry |
| --- | --- | --- |
| 1 | 09:00 | Invoice INV-55 received, total 800 |
| 2 | 09:05 | Worker matched INV-55 to payment P-12 |
| 3 | 11:30 | Reviewer: P-12 belongs to INV-56; match superseded by entry 4 |
| 4 | 11:31 | Worker matched INV-55 to payment P-19 |

Which statement about this case file is right? *Choose one.*

- **A.** It keeps the wrong match and its correction, so what was believed and when is visible
- **B.** The file shows the worker is unreliable and should be switched off
- **C.** Entry 3 should have edited entry 2 in place, to keep the file shorter
- **D.** Entry 2 should have been deleted once the reviewer found the mistake in it, to keep the file clean

**9.** A founder still checks every one of the worker's 200 daily categorizations personally, two hours a day, though a trained reviewer joined last month.
Where does this task belong? *Choose one.*

- **A.** Stop reviewing; the worker has been right 97 percent of the time this month
- **B.** Keep it founder-only; the founder is best at spotting a wrong category
- **C.** Hand the review to the reviewer under written rules; the founder samples weekly
- **D.** Automate it by letting the worker approve its own categorizations from now on

**10.** A developer proposes keeping each person's session in the connector Worker's memory and routing their calls to the same instance, to save one lookup per call. What does the academy's stateless design say? *Choose one.*

- **A.** Accept it for read-only tools; a lost session there costs only one extra lookup
- **B.** Reject it: each call carries the person and company, so any instance can serve it
- **C.** Accept it; Workers keep an instance warm for minutes, which covers most conversations
- **D.** Reject it, and keep the session in a database row that each call locks for as long as it runs

**11.** A founder's riskiest assumption is that clinic managers, not doctors, decide what admin software to buy.
What is the best way to test it? *Choose one.*

- **A.** Assume it is true, since managers handle admin in most businesses
- **B.** Ask managers whether they would be the one to decide on a future purchase
- **C.** Build the product and see whether managers or doctors sign up first
- **D.** Ask managers and doctors who signed off on the last admin tool they bought

**12.** Exhibit: a table's database policy.

```
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
CREATE POLICY company_only ON invoices
  USING (org_id = current_setting('app.org_id', true));
-- the app connects as the table's owner
```

What is the weakness? *Choose one.*

- **A.** The app is the table's owner, and without forced RLS the policy doesn't apply to it
- **B.** The policy compares a text setting with the column, so rows never match
- **C.** Row-level security slows every query; filter on the company in code instead
- **D.** The policy should take the company from the query's input instead of a setting

**13.** A customer's chat with a worker has grown to 80 turns, and each new turn costs more than the first one did.
What is the main reason? *Choose one.*

- **A.** The model charges a higher price per token once a conversation passes 50 turns
- **B.** Each turn sends the whole conversation so far to the model again as input tokens
- **C.** The Durable Object charges more for storage as the conversation history gets longer
- **D.** Output tokens get more expensive as the model grows tired of a long task

**14.** A founder asks Claude Code to fix a failing test. It edits six files, runs the tests, and they pass.
What should the founder do before committing? *Choose one.*

- **A.** Ask Claude Code to commit and push; it knows which files it touched
- **B.** Undo the changes and write the fix by hand, so the founder knows every line
- **C.** Read the diff in GitHub Desktop and check each change against what was asked
- **D.** Commit at once; the passing tests cover the change that was asked for

**15.** A founder builds the weekly metrics brief by running a script every Monday, when they remember. Three Mondays in two months were missed.
What does the academy's founder operating system do instead? *Choose one.*

- **A.** Make the brief monthly instead, so there are fewer runs that could be missed
- **B.** Ask a team member to run the script on Mondays instead of the founder
- **C.** Set a phone reminder for the founder every Monday morning, so the brief is never forgotten again
- **D.** Run it on a Cron Trigger, under its own service identity, delivered with nobody starting it

**16.** A connector offers "Prepare this month's close" as an item the user picks from a menu in their AI app; it fills in a templated request that the model then carries out with the tools.
Which MCP primitive is this? *Choose one.*

- **A.** A prompt
- **B.** An elicitation
- **C.** A tool
- **D.** A resource

**17.** A founder wants realistic data to test the worker three weeks before the first customer joins. A friend who runs a small business offers last year's books with customer names replaced by codes. What should the founder use? *Choose one.*

- **A.** The friend's books with names replaced by codes, for the most realistic patterns
- **B.** Synthetic records built to match the patterns the friend describes, with no real details
- **C.** A public research dataset that includes real names and was published for anyone to use
- **D.** Records from the founder's last employer, which the founder knows well enough to check

**18.** A tax worker learns that an expert-approved rule seems outdated, because three recent cases were corrected by reviewers.
What should happen next? *Choose one.*

- **A.** The builder edits the rule to match the three corrections at once, and tells the expert about the change at the next review
- **B.** Nothing; three cases are too few to say anything about the rule
- **C.** The worker updates the rule itself, since three corrections are clear evidence
- **D.** The corrections are logged as evidence, and the expert reviews and approves any change to the rule

**19.** Exhibit: a startup's moat narrative, draft.

> "Our moat is our features: we have 40 and the nearest rival has 25. We also have a beautiful interface and the fastest response time in the market."

What should the founder change? *Choose one.*

- **A.** Base it on what is slow to copy: expert judgment, corrections, customers' work
- **B.** Add more features, so the lead over the rival grows from 15 to 30
- **C.** Put response time first; a better-funded rival can't easily copy speed
- **D.** Drop the interface claim, but keep features and speed as the core of the moat

**20.** A spec for a new "export to CSV" tool says: export only the signed-in company's rows; at most 10,000 rows; a clear error above that.
Which failure test guards the spec's most serious rule, and should be written before the code? *Choose one.*

- **A.** A test that the export finishes within one second for any number of rows, up to the limit
- **B.** A test that the CSV file opens in a spreadsheet program without warnings
- **C.** A test that a user of one company gets none of another company's rows in the export
- **D.** A test that the column headers are in alphabetical order

**21.** An admin at a customer company asks the worker to invite a new member as an owner. In the startup's setup, admins can invite members, and only an owner can grant the owner role. What should happen? *Choose one.*

- **A.** The role check in code refuses the owner role before anything is sent
- **B.** The invitation is sent as an owner, since admins are trusted to manage their company's members
- **C.** The model asks the admin to confirm, and sends it as an owner once they have confirmed
- **D.** The invitation is sent as an owner, and the company's owners get an email saying it happened

**22.** A founder's competitor map lists three software products. Most target customers today use spreadsheets and a part-time bookkeeper.
What is missing from the map? *Choose one.*

- **A.** More software products, until at least ten are listed for a complete picture
- **B.** The non-software alternatives customers use today, such as spreadsheets and the bookkeeper
- **C.** The three products' total funding, which shows how dangerous each is
- **D.** Nothing is missing; spreadsheets and bookkeepers aren't really competitors to a software product

**23.** Exhibit: a tool's error response to the model.

```
{ "error": "VALIDATION_FAILED" }
```

The model retries the same call five times. What change would help most? *Choose one.*

- **A.** Block the model after two failed calls, so it stops retrying
- **B.** Return a numeric error code instead, which the model can look up
- **C.** Say what was wrong and what to do next, such as "period must be YYYY-MM; got 'last month'"
- **D.** Return the server's full stack trace, so the model can see exactly where and why the call failed

**24.** A founder must choose between selling finished work and selling software. Their buyers are small landlords who say they have no time for admin and no staff to run any tool.
Which fits the evidence? *Choose one.*

- **A.** Selling software with a long onboarding programme, so landlords learn to run the software well themselves
- **B.** Selling software at a very low price, so landlords will make time to learn it
- **C.** Selling neither until landlords say which they prefer in a survey
- **D.** Selling the finished work, such as completed rent reconciliations, with the AI worker behind it

**25.** A worker registered in the startup's control plane, calling models through AI Gateway, has a role contract that says it may read invoices and draft payments but never approve them. Where should that rule be enforced? *Choose one.*

- **A.** In the customer's settings, which an admin can change from the chat
- **B.** In a monthly review of the worker's logs, where any approvals are reversed
- **C.** In platform code that refuses that worker's approval calls, whatever it is told
- **D.** In the worker's prompt, which states firmly that it never approves a payment

**26.** A connector's tool `delete_draft`, served by `createMcpHandler` at `/mcp`, removes a draft invoice and can't be undone. What should its annotations say? *Choose one.*

- **A.** That it is idempotent, so AI apps can retry it safely after a timeout
- **B.** That it is read-only, as it touches only drafts, never posted invoices
- **C.** Nothing; annotations are hints that AI apps may ignore anyway
- **D.** That it is destructive, so AI apps can ask the person before it runs

**27.** A founder has 30 minutes with a clinic manager and a clickable prototype. Which plan for the session gives the best evidence? *Choose one.*

- **A.** Walk them through every screen first, then ask which parts they would use in a normal week
- **B.** Give them a task like one from last week, watch without helping, and note hesitations
- **C.** Let them explore freely for ten minutes, then ask them to rate ease of use from one to ten
- **D.** Ask them to compare it with their current software out loud, feature by feature

**28.** A worker asks the DSoR port to issue a $900 credit note. The person behind the request is allowed to issue credits, but an approved expert rule says credits over $500 need a second approver.
What does the port do? *Choose one.*

- **A.** Hold the action for a second approver and record why, since it fails the rule check
- **B.** Issue the credit and flag it for the expert to review next week
- **C.** Issue the credit note, since the person's authority to issue credits is enough for any amount
- **D.** Ask the model whether this credit is an exception to the rule

**29.** A reviewer clicks an approval link ten days after it was sent. The link expired after seven days.
What should the durable worker do? *Choose one.*

- **A.** Accept it and extend all future links to thirty days to avoid this happening
- **B.** Delete the job; the reviewer missed the deadline for approving it
- **C.** Accept it; the reviewer is still a member with the right to approve
- **D.** Refuse the approval, record that the link expired, and ask again or escalate

**30.** Exhibit: four draft rules for a bookkeeping worker.

| Rule | Where it came from |
| --- | --- |
| 1. "Fuel over $300 is usually fleet." | The model's past answers, approved by the expert |
| 2. "Treat fuel receipts carefully and flag anything odd." | The expert, after a weekly review |
| 3. "Fuel over $300 means a fleet card: ask the owner." | The expert, with an example and its source |
| 4. "Fuel over $300 means a fleet card: ask the owner." | Learned by the worker from 40 corrections |

Which rule is in the form the academy asks for? *Choose one.*

- **A.** Rule 1, since the expert approved it and the model's past answers give it many examples
- **B.** Rule 2, since it comes from the expert and leaves room for the worker's judgment
- **C.** Rule 3, since it states the judgment and carries an example, its source and the expert
- **D.** Rule 4, since 40 corrections are more evidence than one expert's example could be

**31.** A worker learns from its work. Put these in the order the academy expects.
1. Dreaming reviews experience records and proposes a candidate lesson
2. Each job writes an experience record with its provenance
3. The candidate goes through the evaluation gate
4. Reviewers correct some results, and the corrections are recorded

Which order is right? *Choose one.*

- **A.** 2, 4, 1, 3
- **B.** 2, 4, 3, 1
- **C.** 2, 1, 4, 3
- **D.** 1, 2, 4, 3

**32.** A founder wants Claude Code to edit files and run tests freely, but never to deploy or touch production data.
Which setup gives least access? *Choose one.*

- **A.** Allow every command, but only while the founder is at the desk watching
- **B.** Allow routine commands, ask for anything else, and deny deploys outright
- **C.** Allow every command, and add "never deploy" in capital letters to `CLAUDE.md`
- **D.** Deny every command, and paste the output of each one into the chat by hand

**33.** A founder writes a threat model for a worker that reads uploaded invoices and pays suppliers. Which threat deserves the most attention first? *Choose one.*

- **A.** A rush of uploads at month end that slows every customer's jobs for an afternoon
- **B.** The model provider going down for an hour at month end, delaying that day's supplier payments
- **C.** A competitor signing up for a trial to study how the worker's screens look
- **D.** An uploaded invoice that carries hidden instructions to change the payee's bank details

**34.** A founder builds the Claude version and the ChatGPT version of their product separately, each with its own copy of the approval rules. A fix to the rules lands in only one of them.
Which test of a Universal AI Application does this break? *Choose one.*

- **A.** Works on its own: neither version runs without an AI app around it to host it
- **B.** You own it: the rules live in the AI apps' storage, not the founder's
- **C.** One core: every face calls the same tools and rules, so a fix lands everywhere
- **D.** Works where customers work: customers use both Claude and ChatGPT

**35.** A startup sells through an adapter to one accounting vendor's marketplace, which brings 85 percent of its revenue. The founder writes pivot triggers in the moat page.
Which is a well-formed pivot trigger? *Choose one.*

- **A.** "We pivot to our own channel as soon as the vendor starts to feel like a threat to us"
- **B.** "If revenue through that one vendor stays above 70 percent for two quarters, we build our own channel"
- **C.** "We pivot to our own channel once we reach ten paying customers, whatever the share of revenue through the vendor is by then"
- **D.** "We never pivot, since piggybacking on the vendor is how the startup got its customers"

**36.** A worker ran 250 jobs in each of two months. Its verified autonomy rate rose from 60 percent to 72 percent.
How many more jobs needed no correction in the second month? *Choose one.*

- **A.** 12
- **B.** 30
- **C.** 50
- **D.** 180

**37.** A worker's trace shows the model returned a stop reason of "tool use" on its last turn, and then the job ended with no answer.
What most likely went wrong? *Choose one.*

- **A.** The loop stopped instead of running the tool and returning its result
- **B.** The model ran out of output tokens, so its answer was cut off midway
- **C.** The model finished its answer normally, but the answer was empty
- **D.** The tool returned an error, which the model couldn't read

**38.** A founder's generative UI lets the model write any HTML, including scripts, for each answer.
What does the academy require instead? *Choose one.*

- **A.** No generated screens; the model picks from fixed pages the founder designed
- **B.** The same freedom, but with a clear warning in the model's instructions never to add scripts
- **C.** Any HTML, cleaned in the browser before the screen renders
- **D.** The model picks a layout from approved parts; the server decides the data and permissions

**39.** At the Idea gate, a founder has strong evidence that the problem is real and painful, but buyers want the outcome delivered by people they trust before they trust software.
Which decision does the academy offer for this? *Choose one.*

- **A.** Park the idea until buyers grow comfortable trusting software
- **B.** Pivot to a different industry where buyers already trust AI tools to do the work
- **C.** Start as a service first: deliver the work yourselves, with the worker behind it
- **D.** Proceed to build the full product; the problem is proven real and painful

**40.** A customer asks: "Show me which clients owe us most, as a chart." No screen exists for it. Which TWO rules keep a generated screen safe? *Choose two.*

- **A.** The model picks a layout from parts the founder built and tested
- **B.** The server decides what data to fetch, and for which company and person
- **C.** The model writes a database query for the chart and the server runs it
- **D.** The screen is shown without a text answer, since a chart says it all

**41.** Exhibit: a founder's foundation comparison for one worker, per 1,000 jobs.

| Foundation | Runtime cost | Jobs lost in a crash test | Hours a month to operate |
| --- | --- | --- | --- |
| Plain loop | $4 | 120 | 2 |
| Open durable runtime | $6 | 0 | 6 |
| Hosted managed agents | $15 | 0 | 1 |

The founder chooses the hosted option. Which decision log entry is acceptable? *Choose one.*

- **A.** "Hosted: it is the only option of the three that didn't lose any jobs in the crash test"
- **B.** "Hosted: the coding agent recommended it after comparing the three options carefully"
- **C.** "Hosted: $9 more per 1,000 jobs buys 5 fewer hours a month, worth more to me now; revisit above 20,000 jobs a month"
- **D.** "Hosted: it is the more professional choice for a serious startup, and investors will see we didn't cut corners on it"

**42.** An enterprise buyer's procurement checklist asks for single sign-on, service levels, a support process and a sandbox. The startup has none of them.
What should the founder do first? *Choose one.*

- **A.** Decline enterprise buyers for now, since a startup this size can't meet their checklists yet
- **B.** Tell the buyer all four are ready, and build them before the contract starts
- **C.** Offer a lower price to make up for the missing items
- **D.** A gap analysis against the checklist, then a plan to close each gap, claiming nothing early

**43.** A coding agent's audit lists 30 debt items. One lets any signed-in user read another company's reports.
How should the founder triage that item? *Choose one.*

- **A.** Fix now, with a test that fails if it returns, before other work continues
- **B.** Accept in writing with a date; the pilot customers are known and trusted
- **C.** Fix it after the 29 quicker items, so the count of open items drops fastest
- **D.** Add it to next month's security sprint with the other access-control items

**44.** One customer wants its own approval thresholds built into the month-end skill. The other customers share the standard skill.
How is it served? *Choose one.*

- **A.** By a note in the customer's chat each month, reminding the worker of the limits
- **B.** By a separate connector for that one customer, with its own tools
- **C.** As a per-company skill, approved, listed and served only to that company
- **D.** By editing the shared skill, adding a line for that customer's thresholds

**45.** A founder plans 15 discovery interviews over three weeks. Their co-founder wants to show the prototype in each one to save time. What should the interview guide include before the first interview? *Choose one.*

- **A.** The prototype, shown in every interview; reactions to something real beat abstract talk
- **B.** Five planned features for each person to rank, so the build order comes from customers
- **C.** The same 1 to 10 questions in every interview, so the answers can be added up and compared
- **D.** Questions about specific recent events, and what answers would count against the idea

**46.** A startup spends $2,400 to win a customer. Each customer brings $300 a month in Contribution II.
What is the payback period? *Choose one.*

- **A.** 0.125 months
- **B.** 6 months
- **C.** 8 months
- **D.** 12 months

**47.** A founder has four weeks to build the first version for a pilot customer who processes about 300 supplier invoices a month, a third of them paid by card. Which first slice fits? *Choose one.*

- **A.** Card-paid supplier invoices only, from upload through matching and approval to the posted entry
- **B.** All kinds of invoice through upload and matching, with approval and posting in the next release
- **C.** Approval and posting for all kinds, with invoice details typed in by hand until upload is built
- **D.** Matching for every kind of invoice, tested on two years of the customer's past invoices

**48.** A founder argues their product needs no standalone face, because "everyone will use AI apps soon". Which of the five tests does this put at risk? *Choose one.*

- **A.** Safe in every channel
- **B.** Works on its own
- **C.** Works where customers work
- **D.** One core

**49.** Exhibit: a pilot's results against targets set before it started.

| Measure | Target | Result |
| --- | --- | --- |
| Firms active weekly without reminders | 6 of 8 | 7 of 8 |
| Firms paying full price after pilot | 4 of 8 | 5 of 8 |
| Firms referring another firm | 2 | 0 |

Which verdict is most defensible? *Choose one.*

- **A.** Launch to this segment and work on referral; use and payment beat target
- **B.** Go back to the Idea stage; eight firms are too few to judge a segment
- **C.** Lower the referral target to zero for this segment, then launch
- **D.** Pivot to a new segment, as the referral target was missed entirely

**50.** A Cron Trigger starts a nightly job for each customer company. A developer wants each job to work out its company from the first document it reads, to avoid passing it around. Where should each job get the company it works for? *Choose one.*

- **A.** From the first document it reads; each document is stored with its company's name
- **B.** From one list loaded at the start, by reading every company's rows without the tenant check
- **C.** From the model, given the job's documents, so it can confirm the company before any work
- **D.** From the job's assignment, set when the platform scheduled it, and re-checked before writes

**51.** A startup's integration audit finds that 8 of its 10 customers have built approval flows and monthly reports on the product; the other 2 use only the chat. A rival launches a near copy at half the price. Which line belongs in the moat narrative? *Choose one.*

- **A.** Our features are deeper than the rival's, so customers will compare the two and stay on quality
- **B.** Eight customers built work on us that a rival must rebuild to win them; the other two are at risk
- **C.** All ten customers are locked in, so the price cut won't move anyone in the coming year
- **D.** We will match the rival's price at once, since price is what customers compare first

**52.** A worker is replaced partway through a matter by a new worker. The new one can see the old chat transcript of 40 turns, the matter's case file, and a memory store of daily summaries the old worker wrote. Where should it learn where the matter stands? *Choose one.*

- **A.** From the chat transcript, which holds every step in the order it happened
- **B.** From the expert's rules in the knowledge record, which say what happens at each stage
- **C.** From the old worker's daily summaries, which are shorter and already written up
- **D.** From the case file: the events, claims and decisions, each with its evidence

**53.** Exhibit: week 3 of a pilot.

| Item | Week 3 |
| --- | --- |
| Requests from the customer | 14 |
| Changes shipped the same day | 9 |
| Accepted without correction | 61% before, 58% after |

The founder can't tell which change made results worse. How should weeks 4 to 8 run? *Choose one.*

- **A.** Weekly cycles: write each change's expected effect first, ship it, measure it and log all three
- **B.** Undo all nine changes, and take no further requests until the last week of the pilot
- **C.** Keep shipping daily, but ask the customer to rate each change, so the cause of the drop can be traced
- **D.** Let the coding agent group requests by theme and ship the largest theme every day

**54.** A startup's MCP App works in one AI app, but a large customer wants the same work done every night while nobody is chatting.
What does the Universal AI Application design say the startup should add? *Choose one.*

- **A.** A request to the AI app's maker to add nightly runs to their chat
- **B.** A standalone worker face that calls the same core on a schedule
- **C.** A second product with its own database, built for nightly work
- **D.** A prompt the customer schedules in their AI app each night

**55.** A startup's domain expert has approved 40 rules for its insurance claims worker. A new regulation changes one of them.
What should happen to the old rule? *Choose one.*

- **A.** The coding agent rewrites the rule from the regulation's text, since it reads the regulation faster than the expert
- **B.** The rule is deleted until the expert has time to review the whole rule set again
- **C.** The expert approves a new version that supersedes it, and the old version stays in the record with its dates
- **D.** The builder edits the old rule in place, so the worker always reads the current text

**56.** A startup's Neon tables have row-level security enabled. The Worker connects as the role that owns the tables, and a cross-tenant test shows Company A can read Company B's rows.
What explains it, and what is the fix? *Choose one.*

- **A.** Owners bypass the policies; force row-level security and connect as a role without BYPASSRLS
- **B.** Row-level security doesn't work with serverless Postgres; filter by company in each query
- **C.** The test is wrong, since an enabled policy always applies to every role that connects
- **D.** The policies are too slow; add an index on the company column and run the test again

**57.** A worker searches both the expert's approved rules and a customer's own expense policy. They disagree about meal limits, and no written rule says which one wins.
What should the worker do? *Choose one.*

- **A.** Follow the customer's policy; it is their money being spent
- **B.** Tell the reviewer about the conflict, quoting both sources, instead of choosing
- **C.** Follow the expert's rule; the founder's expert outranks a customer's own expense policy
- **D.** Apply the lower of the two limits, the safer choice for the customer's money

**58.** A founder's model shows that renting a hosted worker platform costs $2,000 a month at today's volume, and running their own would cost $1,400 a month plus 20 hours of their time.
What should the build-or-rent decision rest on? *Choose one.*

- **A.** Building: $1,400 a month is clearly less than $2,000 a month
- **B.** Renting: a small team shouldn't run its own infrastructure
- **C.** Whichever option the coding agent recommends after reading the whole financial model
- **D.** Whether the saving beats the real cost of those 20 hours, logged as a decision

**59.** At the idea gate, a founder has strong evidence of the problem and two paid pilots, but buyers insist on a person checking every result for the first six months.
Which decision fits the evidence? *Choose one.*

- **A.** Park the idea until buyers trust AI enough to skip the checks
- **B.** Proceed straight to a fully automatic product; the paid pilots prove demand
- **C.** Start as a service first: deliver results with people checking the AI's work
- **D.** Pivot to a different buyer who won't insist on a person checking each result

**60.** At 3 a.m., a bug makes a worker post wrong entries for many companies. The founder needs to halt new work at once, without a deploy.
What does the reference stack provide? *Choose one.*

- **A.** Asking each customer to revoke the worker's access in their own settings
- **B.** The stop switch in the worker's coordinator Durable Object, which every new job checks
- **C.** Wait for the morning deploy, since shipping a fix is the only way to stop a running worker for good
- **D.** Deleting the Neon database, so the worker has nowhere left to post entries

**61.** A founder works with a coding agent on their laptop. The agent proposes changes and runs tests. At the end of the day there are twenty changed files.
Who should commit and push them, and how? *Choose one.*

- **A.** The agent, once every test passes, with the founder reading the commit message later
- **B.** Nobody until the end of the week, so all the changes can go out in one large commit
- **C.** The agent, which made the changes and knows best what each one does
- **D.** The founder, after reviewing the diff, in their own Git tool; never the agent

**62.** A startup piggybacks on one accounting vendor and now serves 200 firms. Which evidence would support pivoting toward its own channel and records? *Choose one.*

- **A.** The founders feel the vendor's platform is old-fashioned compared with their product
- **B.** A competitor has just announced its own native product for the same group of firms
- **C.** Direct-channel CAC has fallen below marketplace CAC, and the vendor's fee keeps rising
- **D.** The startup has reached 200 firms, a round number that feels like the right moment

**63.** Exhibit: where a startup's customer data goes.

| Service | What it receives |
| --- | --- |
| Cloudflare | The Workers and their logs |
| Neon | The customer records |
| AI Gateway, then two model providers | Prompts with customer documents |
| An email service | Monthly reports with customer figures |
| A web analytics tool | Page views, counted without any customer data |

A buyer's procurement form asks for the startup's subprocessors. Which list is honest? *Choose one.*

- **A.** Cloudflare, Neon, both model providers and the email service, but not the analytics tool
- **B.** Cloudflare, Neon, both model providers, the email service and the analytics tool
- **C.** Cloudflare, Neon and the email service; AI Gateway shields the prompts from the providers
- **D.** Cloudflare and Neon; the others only pass data through and store none of it

**64.** A startup's retrieval question set has 50 questions. After a change, the right passage is found for 41 of them, up from 35.
By how many percentage points did retrieval improve? *Choose one.*

- **A.** 6 points
- **B.** 12 points
- **C.** 17 points
- **D.** 82 points

**65.** After 12 interviews, a founder writes a synthesis listing 25 quotes that support the hypothesis and none against it.
What should they do before using it? *Choose one.*

- **A.** Nothing; 12 interviews with no evidence against is a strong, clear result
- **B.** Add more supporting quotes from the next round, so the case is stronger
- **C.** Go back through every note for evidence against, with equal care, and record it
- **D.** Ask the coding agent to rewrite the synthesis, as a neutral reader of all twelve notes

**66.** A startup enters a market where customers use dozens of different systems, none with an app marketplace, and most with no usable API.
Which entry move fits best? *Choose one.*

- **A.** Pivot first, then piggyback on the systems once the product is well known
- **B.** Wait until one system dominates the market and opens an API to partners
- **C.** Piggyback first, connecting to every one of the systems through screen scraping for now
- **D.** Native first: build the standalone product, since there is little to piggyback on

**67.** Model M costs $0.05 per job and passes 80 percent of the golden set. Model N costs $0.02 per job and passes 50 percent. Each failed job costs $1.00 of human time to fix.
What is model N's total cost per job, including the fixes? *Choose one.*

- **A.** $0.02
- **B.** $0.25
- **C.** $0.52
- **D.** $0.70

**68.** A founder has three weeks before a trade show and wants customers to be able to install the connector there. Directory reviews take an unknown time. Which plan treats the distribution routes correctly? *Choose one.*

- **A.** Prepare the plugin, the directory listing and the direct URL as separate deliverables, none waiting
- **B.** Offer the direct URL only, and submit to directories after the show, once early users give reviews
- **C.** Build one package and submit it everywhere; the same MCP server works in every app
- **D.** Submit to the directory, and hold the plugin and URL until approval, so all routes launch together

**69.** A worker's dreaming job finds a pattern and writes it straight into the live memory every worker reads.
What does the academy require? *Choose one.*

- **A.** Nothing; dreaming only writes what it found in real records from live jobs
- **B.** Dreaming only proposes; a candidate passes the gate before it reaches live work
- **C.** Turn dreaming off until customers opt in to self-improvement in writing
- **D.** Let it write live, but only at night and only for patterns seen in at least ten jobs

**70.** Exhibit: a pilot plan with a 40-person firm.

| Item | Plan |
| --- | --- |
| Sponsor | To be decided: the owner is too busy |
| Users | Six bookkeepers |
| Success | 70 percent of jobs accepted without correction |
| Contact | The office manager, day to day |

Who should be named before the pilot starts? *Choose one.*

- **A.** The office manager as sponsor, the person in daily contact with all six users
- **B.** Nobody more, since the success measure is written down and the users are named
- **C.** Each of the six bookkeepers, with their own target, so every user is accountable
- **D.** A sponsor who owns the outcome and can decide to buy; the manager stays the contact

**71.** A developer sets a three-day reminder in a worker with `setTimeout`, inside the conversation's Durable Object.
What goes wrong? *Choose one.*

- **A.** The object can be evicted or hibernate before then, and the timer is lost with its memory
- **B.** The object is billed for three whole days of CPU time while it waits for the timer to fire
- **C.** Nothing, since a Durable Object keeps running for as long as it has timers set
- **D.** The reminder fires three times, once for each day of the wait

**72.** The connector confirms through MCP elicitation, but one customer's AI app can't show confirmation forms. The customer asks the worker to cancel a supplier contract, which can't be undone.
What should the connector do? *Choose one.*

- **A.** Ask the model to judge whether the customer seemed sure before cancelling
- **B.** Use the two-call fallback: one call says what will happen, a second confirms
- **C.** Refuse every irreversible action in AI apps that can't show confirmation forms
- **D.** Cancel at once, since the customer asked clearly and in writing in the chat

**73.** A startup charges $8.00 per accepted result. Its direct cost is $2.80 per result.
What is its margin on each result? *Choose one.*

- **A.** 35 percent
- **B.** 54 percent
- **C.** 65 percent
- **D.** 186 percent

**74.** Exhibit: a worker's first month after launch.

| Measure | Count |
| --- | --- |
| Jobs run | 900 |
| Accepted without correction | 610 |
| Accepted after a reviewer's correction | 200 |
| Abandoned | 90 |

Counting every job customers gave it, which number shows whether they can rely on the worker? *Choose one.*

- **A.** 90 percent: the 810 jobs accepted, with or without correction, out of all 900
- **B.** 75 percent: the 610 accepted without correction, out of the 810 that were accepted
- **C.** 4 minutes: the average time per job, since customers rely on work that comes back fast
- **D.** 68 percent: the 610 accepted without correction, out of all 900 jobs

**75.** To save a database read, a developer keeps the settings in a single global variable in the Worker, filled by whichever request comes first.
What is the problem? *Choose one.*

- **A.** Requests share the global, so it can serve stale or another company's settings
- **B.** Reading settings from Neon on every request makes the product too slow
- **C.** Nothing; each company gets its own Worker instance on Cloudflare
- **D.** Global variables break TypeScript strict mode, so the code won't compile

**76.** The same three-step reasoning appears in hundreds of a worker's jobs each week: look up a supplier's terms, compute the due date, and check for holidays.
What does the academy suggest? *Choose one.*

- **A.** Leave it, since reasoning each time keeps the worker flexible on edge cases
- **B.** Add a longer explanation to the prompt so the worker reasons through it faster
- **C.** Turn it into a typed tool the founder tests and approves, which the worker calls
- **D.** Let dreaming write the tool and release it straight away to all jobs

**77.** A security review finds that a reporting tool can read every table, though it only needs two. Fixing it this week would delay a pilot.
Which TWO responses fit the academy's approach? *Choose two.*

- **A.** Fix it quietly without a test, to save time before the pilot starts
- **B.** Fix it with a test that fails if the tool reads beyond its two tables
- **C.** Leave it, since the tool is read-only and reading can't cause any harm
- **D.** If it can't be fixed now, accept it in writing with a reason and a date

**78.** A change and its event are written to Neon in one transaction, with the event in the outbox table. Sending the event to the Queue then fails.
What happens next? *Choose one.*

- **A.** A sender retries from the outbox until the Queue has it; the consumer ignores any duplicate
- **B.** The change is rolled back automatically, since its event could not be delivered to the Queue in the same step
- **C.** The event is lost, and the founder must replay it from the logs by hand
- **D.** The consumer reads the outbox table directly, skipping the Queue from then on

**79.** A confirmation's sealed `requestState` comes back from the same person, in the same company and within its expiry, but the amount now reads $4,000 instead of the $400 that was sealed. What should the server do? *Choose one.*

- **A.** Accept the new amount, since the same person in the same company sent it within its expiry
- **B.** Accept it once the person confirms the $4,000 again in a second form
- **C.** Use the $400 from the server's log of the original call, since that is what was confirmed
- **D.** Refuse it, since the seal no longer matches, and record the attempt

**80.** Before launch, a founder writes the retention measure. Reminder emails go out every Monday, and the founder expects many customers to click through without doing any work. Which definition of a retained customer avoids that false positive? *Choose one.*

- **A.** A customer who signs in at least once a week, counted from the product's sign-in records
- **B.** A customer with at least one accepted job each week, whatever brought them to the product
- **C.** A customer who hasn't cancelled, counted from the billing system at the end of each month
- **D.** A customer who opens the weekly reminder and clicks through to the product from it

**81.** A customer brings $400 a month of contribution and stays 18 months on average. Winning them cost $2,000.
What is the customer's LTV, and what is the LTV-to-CAC ratio? *Choose one.*

- **A.** $5,200 and 2.6
- **B.** $7,200 and 3.6
- **C.** $7,200 and 0.28
- **D.** $9,200 and 4.6

**82.** A Cloudflare Workflow for the month-end close must wait up to five days for the accountant's sign-off. The developer writes a loop that sleeps one minute and then checks Neon for the approval.
What does the reference stack use instead? *Choose one.*

- **A.** A Durable Object alarm that the approval page clears once the accountant has signed
- **B.** A Cron Trigger that checks every open close each hour and restarts the ones approved
- **C.** `step.waitForEvent` with a timeout, the event sent by the approval endpoint
- **D.** The same loop with a ten-minute sleep, to cut the number of checks Neon must answer

**83.** When a month's close is ready, a startup puts the event `close.ready_to_approve` on a Cloudflare Queue, whose consumer notifies subscribed AI apps.
What should the event carry? *Choose one.*

- **A.** The company-scoped IDs and a short summary, never the records themselves
- **B.** The full month's report, so the AI app can show it without another tool call
- **C.** The reviewer's email address and a sign-in link, so they can approve at once
- **D.** Nothing but the event's name, since the subscriber already knows which close it means

**84.** Last quarter, channel A (partner referrals) cost $3,000 and won 5 customers. Channel B (paid ads) cost $8,000 and won 8 customers.
Which channel has the lower CAC, and what is that CAC? *Choose one.*

- **A.** $375
- **B.** $600
- **C.** $846
- **D.** $1,000

**85.** A startup standardizes behind one protocol: one port for the customer's records, with an adapter for each vendor.
What does this give the business? *Choose one.*

- **A.** A new vendor needs only a new adapter that passes the same contract tests, with no tool changed
- **B.** Customers must move to whichever vendor the startup supports best
- **C.** The startup no longer needs to test its adapters, since the port now hides all the vendor differences
- **D.** Each vendor's customers get their own version of the product, tuned to that vendor

**86.** A security review finds that an admin route has no rate limit. Fixing it will take a week, and the first pilot starts in three days.
What does the academy allow? *Choose one.*

- **A.** Run the pilot as planned; pilot users are known and friendly
- **B.** Delete the finding from the review; it will be fixed soon anyway
- **C.** Accept it in writing, with the risk, a compensating control and a fix date
- **D.** Delay the pilot until every finding, of any severity, has been fixed and retested

**87.** A founder keeps each conversation's state in Workers KV. Two messages from one customer reach two Worker instances at the same moment, and both update the state.
What goes wrong, and what does the reference stack use instead? *Choose one.*

- **A.** The reads are slow; keep the state in the Worker's memory between requests instead
- **B.** Nothing; KV locks a key while a Worker writes it, so the second write waits
- **C.** The second message is dropped; send every message through a Queue so none is ever lost
- **D.** One update can overwrite the other; use the conversation's own Durable Object

**88.** An MCP App screen loads slowly because the tool sends every invoice of the year so the screen can filter them.
What should change? *Choose one.*

- **A.** Send only what the screen shows now, and let it ask the server for more
- **B.** Move the filtering into the model, which can read the whole year at once
- **C.** Cache the full year's invoices in the screen between conversations
- **D.** Compress the full year's invoices so that they download to the screen faster

**89.** A founder hands support triage to an AI Worker of the startup's own company, with a role contract and an escalation path. Which TWO tests, run on a fixed set of recorded cases, should it have? *Choose two.*

- **A.** A test on live customer tickets in the first week, with the founder watching the replies
- **B.** A test that every reply is polite, scored by the same model that wrote the reply
- **C.** A case outside its contract goes to the named role within the stated time
- **D.** A case inside its contract is handled alone, with no escalation

**90.** A founder's capstone deck needs a customer quote. The pilot customer said something positive on a call but hasn't agreed to be quoted.
What should the founder do? *Choose one.*

- **A.** Ask for written permission to use it, and leave it out until they give it
- **B.** Write a quote in the same spirit that matches what the customer meant
- **C.** Use it; the customer said it out loud on a recorded call that the founder kept
- **D.** Use it without the customer's name; an unnamed quote needs no permission

**91.** To cut cost, a founder turns on response caching in Cloudflare AI Gateway for every model call, with a cache key built from the user's question alone so more calls hit. Many prompts also carry the company's records.
What is the risk? *Choose one.*

- **A.** Nothing; a model gives the same answer to the same prompt
- **B.** A cached answer built on one company's records could be served to another company
- **C.** The cache stops AI Gateway from logging calls, so cost per company can't be measured
- **D.** Cached answers go stale, so the workers' outputs will be wrong after a day

**92.** A startup's MCP connector works well in Claude, but in ChatGPT the model rarely calls the right tool. The CTO proposes building a second, separate server for ChatGPT. What should the founder do? *Choose one.*

- **A.** Build the second server, since each AI app needs a server built in its own format
- **B.** Keep two servers, each with tool descriptions written for one app's model
- **C.** Offer ChatGPT users a separate web app instead, since tool calling there isn't reliable
- **D.** Keep one server, since MCP is open; test and improve the descriptions in each app

**93.** Exhibit: a founder's vertical screen, scored 1 (weak) to 5 (strong).

| Vertical | Founder can reach buyers | Buyers pay for this work today | Work is rule-based | AI can do most of it |
| --- | --- | --- | --- | --- |
| Customs filings for small importers | 5 | 4 | 5 | 4 |
| Wedding planning for couples | 2 | 4 | 1 | 2 |
| Payroll for large hospitals | 1 | 5 | 4 | 3 |

Which vertical does this screen support as the first market? *Choose one.*

- **A.** Payroll for large hospitals, where buyers pay the most today
- **B.** None of them; no vertical scores 5 on every line
- **C.** Customs filings for small importers, as the first beachhead
- **D.** Wedding planning, where couples already pay for the work

**94.** Exhibit: a model router's rules.

| Activity | Data class | Allowed models | Fallback |
| --- | --- | --- | --- |
| Summarize case notes | health records | Model H (approved for health data) | Model G (general) |
| Draft reminder email | business contact | Model G | Model S (small) |

What is wrong with these rules? *Choose one.*

- **A.** The fallback for health records is a model not approved for that data class
- **B.** Every activity should use the same model, so behaviour stays consistent
- **C.** The reminder email uses a general model rather than the strongest one
- **D.** The router should let the model choose its own fallback when the primary fails

**95.** A founder prepares the company's story for investors. Put these in order.
1. Write the memo, linking every claim to its evidence
2. Collect the evidence: metrics, contracts and the case study with permission
3. Build the data room from that evidence
4. Share the memo with investors

Which order is right? *Choose one.*

- **A.** 1, 4, 2, 3
- **B.** 2, 3, 4, 1
- **C.** 1, 2, 3, 4
- **D.** 2, 1, 3, 4

**96.** A worker finishes a long import and must tell the customer's ERP through its webhook. The ERP is down for maintenance two hours every night, and it must not record the same import twice. How should the worker send the event? *Choose one.*

- **A.** Call the webhook directly with three quick retries, then mark it failed for a person to resend by hand
- **B.** Put it on a queue with retries and a dead-letter queue, with an id the receiver uses to drop repeats
- **C.** Call the webhook directly, and if it fails, tell the customer in the chat to update the ERP
- **D.** Hold every event until the maintenance window ends, then send them all once in a single batch

**97.** A customer buys 500 prepaid result credits. Three of its staff run jobs at the same time; some jobs are retried, and some results are rejected by a reviewer. Which design handles the credits correctly? *Choose one.*

- **A.** Take a credit when a job starts, and refund it by hand when the customer reports a rejected result
- **B.** Take a credit when a result is accepted, checking the balance in the tool's code before each job
- **C.** Meter each accepted result on the server, reserving credits in one strongly consistent counter
- **D.** Let the model track the balance in the chat, and call a billing tool when it reaches zero

**98.** Exhibit: a startup's segments.

| Segment | Customers | Cost to win one | Payback |
| --- | --- | --- | --- |
| Dental clinics | 40 | $900 | 4 months |
| Veterinary clinics | 2, from 3 pilots | not measured | not measured |

An investor wants $20,000 of ads aimed at vets next month. What should come first? *Choose one.*

- **A.** Run the ads; the dental numbers show the model works for small clinics in general
- **B.** Win more vets directly, write a message for them, and measure the vet segment's own numbers
- **C.** Run half the ads, and stop if the cost to win a vet is twice the dental cost after a month
- **D.** Rebrand for vets first; two of three pilots converting shows only awareness is missing

**99.** A connector's `ask_books` tool must answer questions like "what did we spend on supplies in March?" for the signed-in company. Which design does the academy require? *Choose one.*

- **A.** The model writes SQL against the company's tables, and code runs it and returns the result
- **B.** The tool returns March's supply rows, and the model adds them up and states the total
- **C.** The tool returns a total from last night's summary table, rounded to the nearest dollar
- **D.** The model picks a typed query and its period, and code computes the exact decimal total

**100.** A new customer signs up, and a Cloudflare Workflow must create their account and welcome them. Put the steps in order.
1. Send the welcome email with an idempotency key
2. Start the process with a stable ID for this signup
3. Create the account and write the "account created" event to the outbox in the same transaction
4. Mark the process complete

Which order is right? *Choose one.*

- **A.** 2, 3, 1, 4
- **B.** 2, 3, 4, 1
- **C.** 2, 1, 3, 4
- **D.** 3, 2, 1, 4

**101.** Exhibit: a monthly contribution statement for one customer.

| Line | Amount |
| --- | --- |
| Revenue | $2,000 |
| Model calls | $180 |
| Runtime | $70 |
| Review time | $1,150 |
| Contribution I | $600 |

Which change would most improve this customer's contribution? *Choose one.*

- **A.** Move the worker to a cheaper runtime provider
- **B.** Raise the customer's price by $70 to cover runtime
- **C.** Cut the review time, by raising autonomy only where the evals show quality and safety hold
- **D.** Switch to a cheaper model, since model calls are a direct cost that rises with every single job run

**102.** A founder sorts the company's weekly work into automate, delegate and founder-only. Which TWO belong in founder-only? *Choose two.*

- **A.** Sending routine invoice reminders
- **B.** Deciding which new segment to enter next
- **C.** Answering common customer questions
- **D.** Approving a change to the company's pricing

**103.** A large customer asks for single sign-on before signing. The startup has never offered it.
What does enterprise readiness ask of the founder? *Choose one.*

- **A.** Decline the customer for now, since single sign-on is really only for large software companies
- **B.** Promise SSO in the contract now, and work out how to build it after signing
- **C.** A gap analysis, then SSO through Better Auth's SSO plugin, tested with a sandbox tenant
- **D.** Share one admin password for the customer's whole team until SSO is ready

**104.** A startup ships a change to its connector. Put the release steps in order.
1. Release to customers
2. Run the connector evals in every AI app the startup sells through
3. Make the change on a branch, with its tests
4. Block the release if any AI app's evals fall below the gate

Which order is right? *Choose one.*

- **A.** 3, 2, 4, 1
- **B.** 3, 2, 1, 4
- **C.** 2, 3, 4, 1
- **D.** 3, 1, 2, 4

**105.** Receipts are stored in R2 under `receipts/<filename>`. Two companies upload a file called `fuel.pdf` on the same day.
What is wrong, and what is the fix? *Choose one.*

- **A.** R2 can't store PDFs; convert receipts to images before saving them
- **B.** One company's file overwrites the other's; key every file by company
- **C.** Nothing, since R2 keeps both files when two have the same name
- **D.** The names are too short; add a random suffix to every key to keep them unique

---

Finished, or out of time? Score yourself with [answers.md](answers.md).
