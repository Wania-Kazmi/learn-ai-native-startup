# Step 10: Market and Competitors

Every problem worth solving already has someone solving it, even if that someone is a spreadsheet and a tired owner. In this step you map your competitors in four tiers, make the strongest case for why each one would win and you would not, mine their customers' public reviews for complaints, size your market from public data with every assumption stated, find who holds the budget, and check three trends that help or hurt you. Then you work back from the size of company you want to build to the revenue and customers it needs, and judge whether your market can carry it. Every number has a source.

> 🚀 **For your venture:** Ledger Desk competes with bookkeeping software, local bookkeepers and accounting firms, the bank's own tools, and the owner who does it at midnight. Each one wins for some buyers, and you need to know which.

**Time:** about 7 hours.

## Learn first

- [*The Founder's Playbook*](https://claude.com/resources/guides/the-founders-playbook-building-an-ai-native-startup), the Idea stage: sizing up competitors, market research and trend analysis, and the two challenges it names there, competitor neglect and the loss of objectivity.
- [How AI-native firms change whole industries](https://agentfactory.panaversity.org/from-skills-to-income/how-ai-native-firms-change-industries/). Why the services firms in your vertical, not only the software, are your competitors and your opportunity.

**Research tools:** Claude with web search, in your project. Every claim it brings back needs a link you open yourself.

## Why this step matters

Founders who ignore competitors find out about them from their first lost customer. Founders who overstate their market lose investors' trust in the first meeting. A small, honest market size and a clear view of who wins today tell you where you can win, and where not to try.

## The trap to avoid

Two traps, both named in the playbook. **Competitor neglect**: assuming that because your approach is new, nobody else is in the way. **Loss of objectivity**: using an AI research engine to collect evidence that you are right. A tool that finds anything will find support for anything. Here you ask Claude for the case for each competitor, and the market size is the smallest number you can defend, not the largest.

## What you will learn

- Map competitors in four tiers, including the ones that aren't software
- Make the strongest case for each competitor
- Mine public reviews for what customers already hate
- Size a market bottom-up, with every assumption stated and challenged
- Separate the person who pays from the people who influence the decision
- Mark trends as tailwinds or headwinds
- Work back from a target valuation to the revenue and customers it needs, and judge whether your market, or a path of markets, can get you there

## What you will build

`venture/docs/market.md`:

1. **Competitors in four tiers**: direct (doing the same work for the same buyers), indirect (solving the same problem another way, including doing nothing), possible acquirers, and adjacent players who could move in. For each: who they serve, how they charge, and the strongest case for why they win and you don't. For the incumbent systems your buyers already run, also note their API and their app marketplace: they are the ones you may [piggyback on](../docs/piggyback-protocol-pivot.md) before you compete with them.
2. **What their customers complain about**: the top complaints from public reviews, grouped, each with links. No reviewer's name is copied.
3. **Market size**: TAM, SAM and SOM, built bottom-up (number of buyers times what each spends), every assumption stated, sourced and challenged. The smallest defensible number is the headline.
4. **Who decides**: who holds the budget, who influences, who can block.
5. **Three trends**: one regulatory, one technological, one about the people you serve, each marked tailwind or headwind with a source.
6. **The road to scale**: the size of company you are aiming for, as a target valuation; the yearly revenue it needs at a revenue multiple you choose and label as an assumption (multiples are not a market benchmark: they move with growth, margins, retention and the market of the day); how many customers that revenue needs at your price; and what share of your SAM that is. If one market can't carry it, add an **expansion path**: your beachhead first, then two or three adjacent markets (the same buyer with a new job, the same job for a new buyer, or a new country), each sized bottom-up like the first. End with your verdict in your own words: a venture-scale market, a strong profitable company in a smaller market, or a reason to change market. All three are honest answers, and the evidence decides, not the ambition.

## Key concepts

- **TAM, SAM, SOM**: The total market, the part you can serve, and the part you can realistically win in the next few years.
- **Bottom-up sizing**: Buyers you can count times what each spends, instead of a share of a big number.
- **Indirect competitor**: Anything the buyer uses instead of you, including a person or a spreadsheet.
- **Budget holder**: The person who signs.
- **Work back**: Starting from the size of company you want and calculating the revenue and customers it needs.
- **Expansion path**: The order of adjacent markets you plan to enter after your beachhead, each sized on its own.

## Outline

1. Four tiers of competitors
2. The case for each
3. What their customers complain about
4. A market size you can defend
5. Who decides
6. Three trends
7. The road to scale

## Prerequisites

- [Step 9](../step-09-a-problem-you-can-test/)

## Build it with Claude Code or Codex

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** Check every link Claude gives you yourself, before it goes in the file.

> 🦄 **One human and AI: the three roles Claude Code or Codex plays in this step.** As your **co-founder**, it argues each competitor's case. As your **developer**, it has no code to write yet. As your **domain expert**, it explains how buyers in the field choose, buy and switch today. Its domain knowledge is a draft, not evidence: a qualified professional checks anything a customer relies on.

**1. Start a new session for this step.** Open your local `learn-ai-native-startup` folder in Claude Code (the **Code** tab of Claude Desktop) or in Codex (the Codex app), start a new session for step 10, and write your "Done when" sentence at the top of `step-10-market-and-competitors/NOTES.md`.

```text
You are my co-founder for this step. Read AGENTS.md, step-10-market-and-competitors/README.md, venture/CLAUDE.md and my NOTES.md from the previous step. Tell me in a few lines what this step asks of me and of you, what you need from me first, and which commands you will need my permission to run. Don't change any files yet.
```

**2. Map the competitors.**

```text
Using web search, list competitors for my vertical (venture/docs/vertical-decision.md) and beachhead in four tiers: direct, indirect (including doing nothing or a spreadsheet), possible acquirers and adjacent players. For each, give who they serve, how they charge and a link to a page that shows it; for the systems my buyers already run, also their public API and app marketplace. Mark anything you couldn't confirm from a source. Don't start market.md yet.
```

**3. Argue their case.**

```text
For each of the five most important competitors, make the strongest case for why a buyer in my beachhead chooses them and not me, as their best salesperson would. Then search public reviews of each and group the top complaints, with links, without copying any reviewer's name. Create venture/docs/market.md with sections 1 and 2.
```

**4. Size the market, smallest first.**

```text
Help me size the market bottom-up: how many buyers in my beachhead and in the wider vertical, and what each spends today on the problem, from public sources. State every assumption, link its source, and then challenge each one as a sceptical investor would. Give TAM, SAM and SOM, and make the smallest defensible SOM the headline. Write section 3.
```

**5. Who decides, and the trends.**

```text
From my vertical and what we found, help me write who holds the budget, who influences and who can block a purchase (section 4), and three trends (regulatory, technological, about the people we serve), each marked tailwind or headwind with a source (section 5). Then reread market.md and tell me where I'm being optimistic.
```

**6. The road to scale.** Before you open the prompt, write in `NOTES.md`, on your own: the valuation you are aiming for, the revenue multiple you will assume and why, and your guess at whether your market can carry it. Your AI checks the arithmetic and argues with you; the ambition and the verdict are yours.

```text
Read venture/docs/market.md and my road-to-scale guess in NOTES.md. Work back from my target valuation: the yearly and monthly revenue it needs at my multiple, and the number of customers that needs at my price, showing every calculation. Compare that number with my SAM and tell me what share of it I would need. If it is more than I can defend, help me size two or three adjacent markets bottom-up, the same way as section 3, and order them as an expansion path. Then argue the opposite of my verdict as a sceptical investor would. Write section 6 with my verdict in my words, and don't soften it.
```

**7. Talk it through with your co-founder.** Let the strongest competitor attack you. Claude Code or Codex is your co-founder: it asks, challenges and proposes, and you decide.

```text
Play the best-funded competitor in my map. Tell me how you would beat my venture in the next year, and what you would never bother to copy. Then step out of the role and tell me what that means for where we should start. Ask one question at a time, say plainly when you disagree, and don't change any files unless I ask you to. Record any decision we make in venture/docs/decision-log.md.
```

**8. Improve, check and commit.** Paste the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step) and let Claude improve the work in rounds. Then, in GitHub Desktop, read the whole diff (no secrets, no personal details, no customer data), commit it as `step-10: <what you did>`, tag it `step-10-done` in **History**, and click **Push origin**.

## Testing targets

- Every number and every claim about a competitor has a link that opens and says what the file says
- The market size states every assumption
- The road to scale shows each calculation, labels the multiple as an assumption, and checks the customers it needs against your SAM

## Practice questions

> 📝 **Practice in the PCSF-F style.** Twelve questions written like the exam's: most are short scenarios about another startup at a moment of decision, and some show an exhibit, ask for a calculation or ask for the right order. Each says how many answers to choose. Answer on your own, without AI, in under two minutes each, then check all twelve against the answers at the end. They were written for this academy, not taken from the exam, and they aren't graded. Record your score and the domains of your misses in `NOTES.md` ([step 52](../step-52-know-the-exam/) brings the scores together), and for every miss re-read the section the answer names. The [PCSF-F exam guide](../docs/pcsf-f-exam-guide.md) explains the domains.

**1.** A founder sizes their market by saying "the global accounting market is $600 billion, and if we win 1 percent we make $6 billion". What is the main problem? *Choose one.*

- **A.** One percent is too ambitious; the founder should use 0.1 percent to be more conservative instead
- **B.** It counts revenue, not profit; a market should be sized by what buyers could save
- **C.** It uses a global figure; the founder should take the share for their own country instead
- **D.** It is top-down: a share of a huge number with no count of buyers you can reach or what each spends

**2.** A founder sizes the serviceable market for a worker that prepares month-end reports for small restaurants. There are 12,000 restaurants in the founder's region; 40 percent have no in-house accountant; each would pay $150 a month. What is the annual serviceable market? *Choose one.*

- **A.** $1.8 million
- **B.** $8.64 million
- **C.** $21.6 million
- **D.** $720,000

**3.** A founder researches competitors with an AI research tool and finds strong support for their idea in every source. What trap does the academy warn about? *Choose one.*

- **A.** Loss of objectivity: a tool that can find anything finds support for anything, so ask for the case against
- **B.** Scope creep: the founder is adding features because the research makes every one of them look needed
- **C.** Competitor neglect: the founder has assumed that no other company is already working on the same problem
- **D.** Price anchoring: the founder will set a price too low because competitors' prices seem low

**4.** Which TWO count as indirect competitors for a startup that schedules shifts for small cafés? *Choose two.*

- **A.** A large hospital's rostering system, sold only to health services
- **B.** A bank's business account, which cafés use to pay their staff
- **C.** The owner's group chat with staff, where shifts are swapped by message
- **D.** A printed weekly rota pinned up in the café's back room

**5.** A founder mines public reviews of a competitor's bookkeeping app. What is the most useful thing to look for? *Choose one.*

- **A.** Repeated complaints about work the app leaves undone, in the buyers' own words
- **B.** The app's star rating compared with other apps, to see which competitor is most popular
- **C.** Reviewers' names and companies, to contact them directly with an offer to switch
- **D.** Positive reviews only, to learn which features the founder must copy to compete

**6.** A founder maps competitors for a worker that serves small accounting firms. Two incumbents hold most firms' books. What should the map record about them, beyond their features? *Choose one.*

- **A.** Their market share and growth, to judge which one the startup should attack first
- **B.** Whether each has a stable API with writes and an app marketplace the firms actually use
- **C.** Their support quality: unhappy customers of an incumbent are the easiest to win
- **D.** Their prices, so the startup can position its offer below the incumbents' plans

**7.** A founder makes the strongest case for each competitor winning instead of them. Why is this useful? *Choose one.*

- **A.** It makes the founder's pitch more credible; investors trust founders who know rivals
- **B.** It prepares the founder to counter each competitor's pitch in sales calls with buyers
- **C.** It shows which buyers each competitor will keep, so the founder aims at the ones they can win
- **D.** It shows which features each competitor lacks, so the first version can fill those gaps

**8.** Exhibit: a founder's trends.

| Trend | Effect |
| --- | --- |
| New e-invoicing rule from next year | ? |
| Owners' rising trust in AI tools | Tailwind |
| A large bank launching free bookkeeping | ? |

For a startup that closes small businesses' books, how should the two unknown trends be marked? *Choose one.*

- **A.** Both should stay unmarked until the founder has interviewed owners about each one
- **B.** The e-invoicing rule is likely a tailwind (new work); the bank's free tool is a headwind (a free alternative)
- **C.** The e-invoicing rule is a headwind (new compliance cost); the bank's tool a tailwind (owners go online)
- **D.** Both are headwinds: new rules and a new free competitor each make the market harder to enter

**9.** A founder's market size rests on the assumption that each customer pays $200 a month. Interviews later show most pay $60 a month for help today. What should the founder do? *Choose one.*

- **A.** Resize the market with the evidence from interviews, state the new assumption, and reconsider the price
- **B.** Average the two figures and use $130 a month, so that both the original assumption and the evidence are respected
- **C.** Keep $200 but halve the number of reachable customers, so the total stays defensible
- **D.** Keep $200; the product will be much better than what owners pay $60 for today

**10.** Two incumbents hold most small firms' books, and both run busy marketplaces. Their APIs are read-only: a worker can read entries but not post them. The founder's worker must post entries.
What does the competitor map suggest for the route? *Choose one.*

- **A.** Piggyback first anyway, reading through the API and asking customers to type the entries
- **B.** Build its own accounting system first, then invite firms to move their books across
- **C.** Native first for the work that needs writes, and check again if the vendors open writes
- **D.** Piggyback first, posting entries by driving the vendors' screens with a browser

**11.** A founder selling a scheduling worker to small clinics finds that the nurses love it, the practice manager would recommend it, and the owner-doctor signs every purchase over $100. Who is the budget holder? *Choose one.*

- **A.** The nurses, who would use it every day and feel the problem most
- **B.** The practice manager, who would recommend it and run the rollout
- **C.** The owner-doctor, who signs every purchase over $100 for the practice
- **D.** Whoever replies first to the outreach, as the one most interested

**12.** A founder aims for a $1 billion company. At a revenue multiple of 10, labelled as an assumption, it needs $100 million a year. At $2,000 per customer a year that is 50,000 customers, but the SAM holds 8,000. What does the road to scale call for? *Choose one.*

- **A.** Raising the price to $12,500 a year, which brings the customers it needs inside the SAM
- **B.** Choosing a multiple of 50 instead, the figure that makes 8,000 customers enough for the target
- **C.** An expansion path into further markets, or an honest verdict that one market can't carry it
- **D.** Leaving the target valuation out of the plan, as valuations can't be predicted at this stage

### Answers

<details>
<summary>Open the answers only after you have answered all twelve</summary>

**1. D.** Bottom-up sizing counts buyers you can reach times what each spends, with every assumption stated. (A) a smaller share of a top-down number is still a guess; (B) sizing uses what buyers spend; the flaw is the top-down method, not revenue versus savings; (C) a country's share of a top-down number is still a guess; count reachable buyers and what each spends. *Domain 2, Idea Validation and Customer Discovery (2.3 Problem Hypotheses and Markets).* Re-read: [Key concepts](#key-concepts)

**2. B.** 12,000 × 0.4 = 4,800 restaurants, × $150 × 12 months = $8,640,000 a year. (A) this counts all 12,000 restaurants for one month and ignores the 40 percent filter; (C) this counts all 12,000 restaurants for a year without the 40 percent filter; (D) this is the monthly figure, 4,800 × $150, not the annual one. *Domain 2, Idea Validation and Customer Discovery (2.3 Problem Hypotheses and Markets).* Re-read: [Key concepts](#key-concepts)

**3. A.** Ask the tool for the case for each competitor; evidence you went looking for is biased. (B) the research isn't about features here; (C) the problem here is biased research, not ignoring competitors; (D) pricing isn't what the research found; support for the idea is. *Domain 2, Idea Validation and Customer Discovery (2.3 Problem Hypotheses and Markets).* Re-read: [Key concepts](#key-concepts)

**4. C, D.** Anything the buyer uses instead of you counts, including a chat thread. A paper rota is a current alternative that solves the problem today. (A) it doesn't serve cafés, so buyers don't choose between it and you; (B) paying staff isn't scheduling shifts; it isn't an alternative for this job. *Domain 2, Idea Validation and Customer Discovery (2.3 Problem Hypotheses and Markets).* Re-read: [Key concepts](#key-concepts)

**5. A.** Recurring complaints show unmet needs and the words buyers use for them. (B) ratings rank apps but don't say what buyers still need; (C) reviewers didn't agree to be contacted, and privacy rules apply; (D) praise shows what works for them, not the gap the founder can fill. *Domain 2, Idea Validation and Customer Discovery (2.3 Problem Hypotheses and Markets).* Re-read: [Key concepts](#key-concepts)

**6. B.** The map feeds the entry route: incumbents can be a platform to ride, not only rivals. (A) share helps, but the route depends on whether their platforms can carry the worker; (C) support gaps can be an opening, but the map must show whether the incumbents can be a platform; (D) price alone doesn't decide the route. *Domain 3, Market Entry and Defensibility (3.1 Market Entry with the PPP Strategy).* Re-read: [Key concepts](#key-concepts)

**7. C.** Knowing why each competitor wins shows where the founder's real opening is. (A) credibility is a side effect; the value is learning which buyers the founder can win; (B) criticizing competitors isn't the purpose; finding your opening is; (D) feature gaps aren't the point; knowing which buyers each competitor keeps is. *Domain 2, Idea Validation and Customer Discovery (2.3 Problem Hypotheses and Markets).* Re-read: [Key concepts](#key-concepts)

**8. B.** A rule that creates work helps; a free alternative from a trusted brand hurts. (A) trends are judged from public facts now, then rechecked in interviews; (C) the rule creates work the startup can do; a free tool from a trusted bank competes for the same owners; (D) the new rule creates demand the startup can serve. *Domain 2, Idea Validation and Customer Discovery (2.3 Problem Hypotheses and Markets).* Re-read: [Key concepts](#key-concepts)

**9. A.** Every assumption is stated so evidence can change it; the defended number is the one evidence supports. (B) averaging a guess with evidence still keeps the guess; (C) that changes the wrong number; the evidence was about price; (D) "much better" is untested; what buyers spend today anchors the price. *Domain 2, Idea Validation and Customer Discovery (2.3 Problem Hypotheses and Markets).* Re-read: [Key concepts](#key-concepts)

**10. C.** API maturity includes writes; read-only APIs can't do the job. (A) customers retyping the worker's output defeats the product; (B) that is the pivot, a later option on evidence; native first for the work that needs writes is the entry route; (D) screen-driving is fragile and usually breaks the vendors' terms. *Domain 3, Market Entry and Defensibility (3.1 Market Entry with the PPP Strategy).* Re-read: [Key concepts](#key-concepts)

**11. C.** The budget holder is the person who signs. (A) users can champion a product, but they don't pay for it; (B) an influencer can recommend a purchase but can't sign it; (D) interest isn't the authority to buy. *Domain 2, Idea Validation and Customer Discovery (2.3 Problem Hypotheses and Markets).* Re-read: [What you will build](#what-you-will-build)

**12. C.** When one market can't carry the target, the road to scale adds an expansion path, or says honestly that it can't. (A) a price the interviews don't support isn't evidence; (B) picking the multiple to fit the answer defeats labelling it an assumption; (D) the step asks for the calculation with its assumptions labelled, not for leaving it out. *Domain 2, Idea Validation and Customer Discovery (2.3 Problem Hypotheses and Markets).* Re-read: [What you will build](#what-you-will-build)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the academy repo.

- [ ] Your fork is synced with the academy repo
- [ ] This step's work is committed in `venture/`, with your notes in `step-10-market-and-competitors/NOTES.md`
- [ ] No secrets, no real person's personal details and no customer data are committed
- [ ] `market.md` has all six sections, with competitors in four tiers and the strongest case for each
- [ ] The market size is built bottom-up, and its headline is the smallest defensible number, not the largest
- [ ] Section 6, the road to scale: your target worked back to revenue and customers, checked against your SAM, an expansion path if one market isn't enough, and your verdict in your own words
- [ ] Every source is linked, and you opened and checked each one (say so in `NOTES.md`)
- [ ] No reviewer's or other person's name is copied into the repo
- [ ] `NOTES.md` starts with your "Done when" sentence, and records what you did, your Gilsdorf grades with their evidence, and what you would do differently
- [ ] **Practice questions:** your score out of ten and the domains of any misses are in `NOTES.md`, from answering the ten questions on your own before opening the answers
- [ ] **Decision log:** this step's main decision is in `venture/docs/decision-log.md`, with the options you weighed and who decided it; the step's main decision is yours, made before your AI argued the other side
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-10-done` and pushed

## References

- [*The Founder's Playbook*](https://claude.com/resources/guides/the-founders-playbook-building-an-ai-native-startup)
- [How AI-native firms change whole industries](https://agentfactory.panaversity.org/from-skills-to-income/how-ai-native-firms-change-industries/)

---

← [Step 9: A Problem You Can Test](../step-09-a-problem-you-can-test/) · [Roadmap](../README.md#roadmap) · [Step 11: Plan Customer Discovery](../step-11-plan-customer-discovery/) →
