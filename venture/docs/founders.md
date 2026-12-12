# Founders: who owns what, how we decide, our time

> **Draft, 12 December 2026.** My co-founder (Claude Code) wrote it from my answers in a question dialog that day. Lines marked *(co-founder's suggestion)* are its proposals, for my accountant and me to confirm or change. My accountant hasn't read it yet: it is ours once they have read it and agreed.

Ledger Desk has one founder, me, and a committed expert: my accountant, a qualified accountant who has said yes by word. Their yes isn't in writing yet. Step 8 calls this "solo, with a committed expert". In this repo they are only ever "my accountant": no name and no personal details.

## Who owns what

The academy's split, which I chose (12 December 2026):

- **My accountant owns:**
  - the problem, as a professional sees it;
  - the judgment: the bookkeeping rules in `venture/ksor/knowledge/rules/`, which only they approve;
  - the review contract (`venture/docs/review-contract.md`), which they sign;
  - the customer relationships: the builders they introduce, and what we promise those builders.
- **I own** the stack, the specs and the tests: everything Ledger Desk runs on, and how we know it works.
- **We both own** the evidence (what real builders say and do) and the decisions (`venture/docs/decision-log.md`).
- **My AI co-founder** (Claude Code or Codex) owns nothing. It drafts, builds and challenges; we decide. Its bookkeeping knowledge is a draft until my accountant confirms it.
- **Partner or paid adviser:** not agreed yet. My accountant and I agree it together (`venture/docs/expert-profile.md`, section 8). The fee is between us.

## How we decide

- **My accountant decides alone:** every bookkeeping rule (approve it or change it), what the review contract checks, and whether a week or a month is signed. Whatever else is decided, they can always refuse to sign (an academy rail: a qualified professional signs what customers rely on).
  - `venture/ksor/.ksor/governance.yaml` enforces the first part. Only my accountant's role (`human:expert`) can approve a rule in `venture/ksor/knowledge/rules/`.
  - `ksor build` refuses a rule whose approval names anyone else, me included. My co-founder tested this on 12 December 2026 in a throwaway copy outside the repo.
  - The build checks only the name written in an approval, not who wrote it. So the proof of each approval is my accountant's written message, kept outside the repo and noted in step 8's `NOTES.md`.
- **Either of us can withdraw a rule at once** if we think it's wrong; my accountant then decides what happens to it *(co-founder's suggestion: stopping a wrong rule fast is the safer default, and a withdrawn rule only makes the worker ask more often)*.
- **I decide alone:** the product, the stack, the specs and the tests, prices, money, and everything not listed above.
- **We decide together** *(co-founder's suggestion)*: a change to this file; taking on a new builder (their relationship, my time to serve them); a new kind of work, such as the monthly close; and any change to what a customer is promised.
- **When we disagree, by area** (my choice): on bookkeeping rules and what gets signed, my accountant has the last word. On the product, money and everything else, I do. Before the last word, each of us writes our view and what would change our mind in the decision log *(co-founder's suggestion)*.
- **Still open, where my two answers meet:** my accountant owns the customer relationships, but the last word on "everything else" is mine. So who has the last word when we disagree about a customer isn't settled. My accountant and I settle it together.

## Time and commitment

- **Me:** 20 to 30 hours a week (my answer, 12 December 2026).
- **My accountant:** not agreed yet. I ask in our first session (`venture/docs/expert-session-1.md`): hours a week or sessions a month, and whether they review in writing or on a call.
- **If either of us can give less time** *(co-founder's suggestion)*: we say so as soon as we know, read this file again together, change it, and log the change.
- **If I switch ideas after step 51** (the academy's Domain Switch Fork): what happens to our arrangement isn't agreed yet. We agree it together.
- **Equity, payment and any agreement between us** need a lawyer. Nothing in this file is a legal term.
