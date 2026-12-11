# Step 7: Choose Your Vertical

**Done when** *(Claude's draft, mine to confirm in my own words)*: `venture/docs/vertical-decision.md` names one body of work for my first customers, scores it on the eight tests with evidence or an open question for each, answers my co-founder's strongest objection, and records my beachhead, my choice between finished work and software, and my entry route. `venture/CLAUDE.md` describes the company, and the decision log has this step's decisions.

## Where it stands (11 December 2026)

- Step 7 started in the same session as step 6, while a review of steps 0 to 6 ran in the background. Steps 5 and 6 aren't tagged, and their own-words items wait.
- **My favourite, chosen before my co-founder argued against it (11 December 2026):** small house builders, meaning small firms that build houses for clients, with a few houses under way at once. Until today my decision log said small cafés (7 December). A family building its own house was the third option I was offered, and I didn't choose it.
- **My decision, confirmed (11 December 2026):** builders. I work for one group only, so cafés are dropped as first customers. It is in `venture/docs/decision-log.md`; my reason in my own words is still to write. My bar for "useful" in the decision log was written for café owners, so I rewrite it for builders before my step 12 interviews.
- **The work I chose (11 December 2026):** the books kept, and closed every month. The other options I was offered were the month-end cash picture alone, and the cost of each house alone.
- **My accountant (11 December 2026):** has said yes by word. Their yes isn't in writing yet. Step 7's test 8 is scored with their agreement, so I ask them to confirm in a message, and I keep that message outside the repo. Until it arrives, test 8's 2 rests on a verbal yes (`venture/docs/expert-profile.md` asks for the agreement in writing). My answers that day said both "agreed to join" and "said yes to helping me"; which one is true is mine to say, because test 8 asks for a committed expert on my team.
- **The case against** (instruction 3): my co-founder argued against small house builders as a sceptical investor, after my choice and before any score. Its five reasons, each with the evidence that would prove it wrong, are in section 5 of `venture/docs/vertical-decision.md`.
- **My co-founder's own suggestion (11 December 2026, after my choice and its case against, because I asked for it):** keep small house builders as my favourite, but don't lock it in until my accountant answers two questions: have they kept a builder's books, and can they introduce me to builders? Its other suggestion is to keep "books kept and closed monthly" as the work, and to promise the builder one page per house each month (cost so far, what the client has paid, what is still owed). Its fallback, one rule since 11 December 2026 (the same in my decision log and `venture/docs/vertical-decision.md`): if my accountant and I can't reach twenty builders in a month (test 5's number), first add group 2 or 3 (builders who build for clients living abroad, or small registered building firms); only if that fails too, go back to cafés, which are easier to reach. Nothing here is decided: the choices are mine.
- **Correction (11 December 2026):** earlier today I pasted a message about two builders, and told my co-founder it came from my real accountant, so it was recorded as real evidence. My own plan (`venture/docs/plan.md`) says those two builders were fictional. My co-founder removed them from the scores, the decision log and the review file the same day. What is true (my answers that day): my real accountant wrote the message, the two builders in it were made-up examples, and a real, qualified accountant has said yes to helping me. No real builder has been asked anything yet.
- **My plan (11 December 2026):** `venture/docs/plan.md`. First offer: one week of checked payment records as a service; software after builders pay again; a monthly close later. I also want a basic software version of it for a hackathon (deadline more than a week away; the judges need a live link, a demo video, a GitHub repo and a live pitch).
- **`venture/docs/vertical-decision.md`** is started as a draft. Section 1 is my co-founder's draft of the body of work, from my two choices. Sections 2 and 6 list what the repo already shows for each test and each route question. Every score, and sections 3, 4 and my answer in section 5, are still mine to fill in. *Update, 11 December 2026:* the scores are in. Still mine: confirming section 1, my reasons in sections 3, 4 and 6, and my answer in section 5.
- **Background research** (11 December 2026; public web pages only; no names, no venture name in any search) is in `venture/docs/vertical-research.md`: the required reading, the AI bookkeeping market, small house builders, small cafés, and local market facts. Five AI researchers found 106 facts, and five AI checkers opened every source: 84 stood, 19 were corrected, and 3 pages couldn't be opened. It is a draft with sources, not evidence about my own buyers: only steps 11 and 12 give that. Three things it found for later steps: Meta's rules for AI services on WhatsApp need checking before step 20, Stripe doesn't serve my country (step 37), and the big accounting products have no edition for my country (step 45).

## The hackathon prototype (started 11 December 2026)

- It lives in `venture/prototype/review-desk/`. I approved installing TypeScript, Vite, Vitest and one small spreadsheet library. My co-founder installed TypeScript, Vite, Vitest, Node's type definitions and `fflate` (a small zip library with no known security notices). It first installed `write-excel-file`, found a moderate security notice in a package that one pulls in, removed it, and wrote the spreadsheet writer by hand on top of `fflate` instead. Node's type definitions and `fflate` weren't approved by name (`fflate` took the place of the spreadsheet library I approved), so keeping them is mine to accept.
- **Status, 11 December 2026: a working first version, on my machine only.** Seven screens: Start, the review desk, the questions with the builder's phone card beside them, the builder's own page, money by site, the score and the spreadsheet with its proof. It runs entirely in the browser on the made-up sample week. Nothing is deployed.
- **What it does on the sample week:** 10 of 20 payments are checked from the papers, 10 wait on 12 questions, and nothing is guessed. Both totals equal the bank export. After the 12 scripted answers, all 20 are checked. The "Try to break it" buttons on Send make the checks fail and hide the download, as they should.
- **Tests:** 568 pass. Four of the test files were written from the spec alone by separate AI testers who never saw the code. They found one real bug (a second link of one paper moved it instead of being refused); it is fixed.
- **The spec** is `venture/prototype/review-desk/SPEC.md`. Its section 2 lists 20 choices my co-founder made where the three design documents disagreed. Each is marked "Default" and is mine to confirm or change.
- **The helper agents stopped on 11 December** because my monthly spend limit for the Fable model was reached. That was Claude Code's limit on the helper agents it runs, not the Console spending limit on my API key that step 2 asks for. My co-founder wrote the last six screens itself.
- **Still mine to decide before the hackathon:**
  - [ ] Confirm or change the 20 defaults in SPEC.md section 2 *(mine)*
  - [ ] Confirm the 60 right answers in `src/sample/expected.ts` myself, from the papers; the Score page says I have not yet *(mine)*
  - [ ] Whether to record real AI readings of the receipts (one small paid model run, my key in my own terminal) *(mine)*
  - [ ] Whether to photograph hand-written made-up slips instead of the drawn pictures *(mine)*
  - [ ] Where judges see it: a clean repository for the desk alone, or this folder *(mine)*
  - [ ] Approve a deploy to a live link *(mine; my co-founder deploys only when I approve)*
  - [ ] The hackathon's name, rules, deadline and judging criteria, so the pitch fits them *(mine to share)*
- Step 7 itself is not finished: my own-words items wait.

## To do

- [ ] The required reading: the four book pages and the Founder's Playbook *(mine)*
- [ ] Ask my accountant to confirm in a message that they join *(mine; a real person sets the pace)*
- [ ] Confirm or rewrite the one-sentence body of work, and set the day of the month the books are closed by *(mine)*
- [x] Score the eight tests (11 December 2026, first scores: 2, 1, 2, 1, 1, 2, 1, 2; now 2, 1, 1, 1, 1, 2, 1, 2, since test 3 became 1). My co-founder challenged tests 3 and 8 as resting on opinion, not evidence
- [x] Tests 3 and 8 settled (11 December 2026): test 3 is now 1; I kept test 8 at 2 because I have an accountant
- [ ] Confirm my evidence for tests 1 and 6 *(mine)*
- [x] Beachhead chosen (11 December 2026): the builders my accountant already knows. To find out first: how many that is
- [ ] Finished work, not software (11 December 2026). I want an AI worker that solves every builder's problem, starting with the builders my accountant knows. My co-founder read my words as finished work: confirming that reading is mine *(mine)*
- [x] Entry route (11 December 2026): native first, as a review desk, not a full accounting system. It is my first version; closed books every month stay the goal for later
- [ ] Add my reasons, and who wrote the review-desk plan, to `venture/docs/vertical-decision.md` and the decision log *(mine)*
- [ ] Answer the strongest objection in section 5 *(mine)*
- [x] Rewrite `venture/CLAUDE.md` for the company, under 60 lines: my co-founder drafted it on 11 December 2026 from my decisions. It also closes three gaps the review found (`.env.local`, the `cf` secrets command, made-up data only in demos). I read it before I commit it
- [x] Add this step's decisions to `venture/docs/decision-log.md` (11 December 2026; the reasons are mine to add)
- [ ] Update `venture/founder-bio.md`: it still says cafés and "no accountant on the team yet" *(mine)*
- [ ] Talk it through with my co-founder; the end-of-step rounds; "Done when" in my own words; the practice questions on my own; my reflection *(mine, later)*
