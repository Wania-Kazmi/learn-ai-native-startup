# Founders: who owns what, how we decide, our time

> **Version 2, 14 December 2026.** My co-founder (Claude Code) wrote version 1 on 12 December 2026 from my answers in a question dialog. My accountant read it and replied in writing on 14 December 2026. They agreed to the split, and proposed three changes before calling the draft agreed. I accepted all three the same day (`venture/docs/decision-log.md`). This version puts them in, marked *(agreed with my accountant)*. It is ours once my accountant confirms this version. Lines still marked *(co-founder's suggestion)* are proposals for us both to confirm or change. This is a practice agreement inside the academy, not a legal one.

> **Version 2.1, 31 December 2026.** My co-founder's review changed five places in this file: what it says about my accountant's qualification, whether their yes covers the review contract, how fast a suspended rule stops in the product, what ksor's build can't see, and the date of the first hour. So my accountant confirms version 2.1, not the text of 14 December. I check first whether I had already sent them that text.

Ledger Desk has one founder, me, and a committed expert: my accountant, a qualified accountant as far as I know (their professional body, level and current membership aren't recorded yet). Their yes has been in writing since 14 December 2026: they review Ledger Desk's bookkeeping rules, and they can refuse to sign off on work they haven't checked. Their message stays outside the repo. Step 8 calls this "solo, with a committed expert". In this repo they are only ever "my accountant": no name and no personal details.

## Who owns what

The academy's split, which I chose (12 December 2026) and my accountant agreed to (14 December 2026):

- **My accountant owns:**
  - the problem, as a professional sees it;
  - the judgment: the bookkeeping rules in `venture/ksor/knowledge/rules/`, which only they approve;
  - the review contract (`venture/docs/review-contract.md`), which they sign; *(Open, 31 December 2026: step 8's notes say that their written yes doesn't cover this contract yet. I check their message, then make every file say the same.)*
  - their introductions: whether to introduce me to a builder they know *(agreed with my accountant)*.
- **I own** the stack, the specs and the tests: everything Ledger Desk runs on, and how we know it works.
- **We both own** the evidence (what real builders say and do), the decisions (`venture/docs/decision-log.md`), and any promise to a builder that depends on my accountant's review *(the last part agreed with my accountant)*.
- **My AI co-founder** (Claude Code or Codex) owns nothing. It drafts, builds and challenges; we decide. Its bookkeeping knowledge is a draft until my accountant confirms it.
- **Partner or paid adviser:** left open for now *(agreed with my accountant)*. We agree it together later (`venture/docs/expert-profile.md`, section 8). The fee is between us.

## How we decide

- **My accountant decides alone:** every bookkeeping rule (approve it or change it), what the review contract checks, and whether a week or a month is signed. Whatever else is decided, they can always refuse to sign, for example work they haven't checked (an academy rail: a qualified professional signs what customers rely on).
  - `venture/ksor/.ksor/governance.yaml` enforces the first part. Only my accountant's role (`human:expert`) can approve a rule in `venture/ksor/knowledge/rules/`.
  - `ksor build` refuses a rule whose approval names anyone else, me included. My co-founder tested this on 12 December 2026 in a throwaway copy outside the repo.
  - The build checks only the name written in an approval, not who wrote it. So the proof of each approval is my accountant's written message, kept outside the repo and noted in step 8's `NOTES.md`.
- **A disputed rule stops working at once** *(agreed with my accountant)*:
  - Either of us can suspend a rule immediately if we think it's wrong. Only my accountant can approve it again.
  - In ksor, a suspension is a takedown, which `governance.yaml` lets either of us record. ksor also lets either of us lift a takedown, so I lift one on a rule only after my accountant's written approval.
  - *(Note, 31 December 2026: in the product this isn't instant yet. The online worker keeps a suspended rule until I record the takedown, build again and deploy. So when either of us suspends a rule, I do all three the same day. Until then our reviewer approves no week, because nothing in the product holds one back yet: its stop switch has no page or command. After the deploy, the product itself refuses a week that still uses the rule. No rule is approved yet, so none is in use. Mine to confirm, and to tell my accountant.)*
  - Before a rule is used on a builder's real records, I keep my accountant's written approval tied to the exact version they reviewed: their message names the rule's file and that version. If the rule's text changes, it needs a new approval. ksor's build also refuses an approved rule whose text changed after the approved version was committed. It can't see a change made before that commit, so I commit each approval by itself, straight away. *(Corrected 31 December 2026, from ksor's own guide.)*
- **Customers** *(agreed with my accountant; this settles the gap version 1 left open)*:
  - My accountant decides whether to introduce a builder.
  - I decide the fee, and whether I have time to take the work.
  - We both approve any promise that depends on my accountant's review, such as a week they check.
  - If we disagree, we don't take on that builder under those terms.
- **I decide alone:** the product, the stack, the specs and the tests, prices, money, and everything not listed above.
- **We decide together** *(co-founder's suggestion)*: a change to this file, and a new kind of work, such as the monthly close.
- **When we disagree, by area** (my choice): on bookkeeping rules and what gets signed, my accountant has the last word. On a builder, the customer rule above settles it. On the product, money and everything else, I do. Before the last word, each of us writes our view and what would change our mind in the decision log *(co-founder's suggestion)*.

## Time and commitment

- **Me:** 20 to 30 hours a week (my answer, 12 December 2026).
- **My accountant, for now:** a small first commitment *(agreed with my accountant)*. One hour this week to review the first rule list and walk through a sample builder week, then written comments on that draft. *("This week" was the week of 14 December 2026. Whether the hour was held is mine to write here.)* It is a rule review: not a promise to review every customer's week, and not a promise to sign a monthly close. Their ongoing hours stay open.
- **If either of us can give less time** *(co-founder's suggestion)*: we say so as soon as we know, read this file again together, change it, and log the change.
- **If I switch ideas after step 51** (the academy's Domain Switch Fork): what happens to our arrangement isn't agreed yet. We agree it together.
- **Equity, payment and any agreement between us** need a lawyer. Nothing in this file is a legal term.
