# Step 8: The Founding Pair

**Done when** *(Claude's draft, mine to confirm in my own words)*: three things are true. First, my accountant has read `venture/docs/founders.md`, which says who owns what, how we decide and settle a disagreement, and the time each of us gives. Second, `venture/ksor/` holds twenty of my accountant's rules, each with an anonymized example and a source, all approved by them; `ksor build` admits all twenty and refuses any other approver. Third, my accountant has signed version 1 of `venture/docs/review-contract.md`.

## Update, 14 December 2026

- **My accountant replied in writing** to `founders.md`. The message stays outside the repo *(mine: I keep it safe)*.
  - Their yes: they review Ledger Desk's bookkeeping rules. They agree to the split: I own the build and the tests; they review the rules and can refuse to sign off on work they haven't checked.
  - They called `founders.md` our "mock agreement" and this first hour "the rehearsal": a practice run, not a legal agreement.
  - Not covered yet: reviewing customers' weeks, signing a monthly close, the review contract, ongoing hours, fees, and partner or paid adviser.
- **Their three changes, which I accepted** (decision log, 2026-12-14). `founders.md` is now version 2, waiting for their confirmation:
  1. Customers: they decide whether to introduce a builder; I decide the fee and whether I have time; we both approve any promise that depends on their review; if we disagree, we don't take on that builder under those terms. This settles the gap version 1 left open.
  2. A small first commitment: one hour this week, then written comments on the rule list.
  3. A disputed rule stops working at once: either of us can suspend it; only they approve it again; before a rule is used on real records, I keep their written approval tied to the exact version they reviewed.
- **How I record an approval from now on:** their message names each rule's file and the version they reviewed, and I record it only from that message. ksor lets either of us lift a takedown, so I lift one on a rule only after their written approval.
- **For the hour, they asked me to bring** the rule list, the 20-line sample and one payment that could belong to either of two houses, to decide when Ledger Desk may suggest a house and when it must ask. All three are ready: `venture/docs/rule-list.md` and section 0 of `venture/docs/expert-session-1.md`.
- **Changed by my co-founder, for me to read before I commit:** `founders.md` (version 2); two rows in the decision log; the takedown comment in `venture/ksor/.ksor/governance.yaml`; one paragraph in `venture/ksor/knowledge/how-rules-are-kept.md`; section 0 and an update note in `expert-session-1.md`; the new `rule-list.md`; the expert line in `venture/CLAUDE.md`; and notes in `venture/docs/discovery/outreach.md` (choices 1 and 3) and `venture/docs/problem.md` (item 7), because a week my accountant checks is now a promise we both approve.

## Where it stands (12 December 2026)

Ledger Desk is "solo, with a committed expert": me and my accountant. Their yes is by word; it isn't in writing yet.

**My decisions (12 December 2026, in a question dialog; all in `venture/docs/decision-log.md`, with the reasons still mine to write):**

- Who owns what: the step's split. My accountant owns the problem, the rules, the review contract and the customer relationships. I own the stack, the specs and the tests. We share the evidence and the decisions.
- Disagreements: by area. My accountant has the last word on rules and on what gets signed; I have it on the product, money and everything else.
- My time: 20 to 30 hours a week.
- My co-founder may run `npx @panaversity/ksor@latest init ksor`.

**Done by my co-founder, for me to read before I commit:**

- `venture/docs/founders.md` is drafted from my answers. Its suggestions are marked *(co-founder's suggestion)*.
  - One gap it names: who has the last word on a customer relationship. My answers give it to my accountant (they own the relationships) and to me ("everything else"). My accountant and I settle it.
- `venture/ksor/` was created with ksor 0.0.61: 145 files, about 2 MB. No `npm install` has run.
  - `.ksor/governance.yaml`: my accountant's role (`human:expert`) owns `knowledge/rules/` and is its only approver. My role (`human:founder`) owns and approves the rest of the record. Either of us may take a document down.
  - `.ksor/people.yaml`: the site prints "The accountant" and "The founder", roles only.
  - `instance.md` says what the record covers and what it doesn't. My co-founder drafted it from `venture/CLAUDE.md` instead of running ksor's three-question intake interview, so it is mine to confirm.
- Checks run on 12 December 2026:
  - ksor's format checker: ok.
  - First `ksor build`: 5 documents, 5 admitted. They were ksor's five starter samples, approved by ksor's sample approver, `ksor-starter/0.0.61`. No rules yet.
  - I deleted the samples, and my co-founder took `ksor-starter/0.0.61` off the approver list.
  - ksor refuses an empty record, so my co-founder added one draft page of mine outside `rules/`: `knowledge/how-rules-are-kept.md`. It states no bookkeeping rule. Approving it is mine, and step 8 doesn't need it.
  - Build now: 1 document, 0 admitted, which is right until my accountant approves a rule. The format checker still passes.
  - The build says "source: unspecified" until `venture/ksor/` is committed. After my commit it runs again.
- The approval block was tested in a throwaway copy outside the repo. Nothing was approved in my record.
  - A draft in `rules/` was not admitted: 6 documents, still 5 admitted.
  - A rule approved by `human:founder` was refused (`ksor-approver-unauthorised`). So was one approved by `ksor-starter/0.0.61`. Both times the build named `human:expert` as the only approver.
  - Not tested: a rule approved by `human:expert` being admitted. That would mean writing an approval in my accountant's name, even in a copy, so it waits for their first real approval.
  - What no build can check: who actually wrote an approval. ksor checks only that the name in it is allowed (its own status page lists the rest as designed, not built). So the proof of each approval is my accountant's written message, kept outside the repo and noted here.
- `venture/docs/expert-session-1.md`: a guide for my first session with my accountant.
  - It covers their yes, their qualification, whether they accept a public repository, their time, and `founders.md`.
  - Then the cases, as questions only, and the questions for the review contract and the lists already waiting.
  - A separate AI checker reviewed it on 12 December 2026, and all its fixes are in: 2 must-fix, 15 should-fix. The worst: case 5 was nearly my held-out test line h03 (a connection fee), so it is now a soil test the client pays back.
- `founders.md` now also lists two open points from `venture/docs/expert-profile.md`, section 8: partner or paid adviser, and what happens if I switch ideas after step 51.
- `venture/CLAUDE.md` gained one rule (my co-founder's addition, mine to confirm). In `venture/ksor/`, my rules come before ksor's own: its `add-sources` skill tells an agent to record an approval once the owner says "approved", and in my company only I record one, from my accountant's written message.

## How a rule will look in `venture/ksor/knowledge/rules/`

- One Markdown file per rule, with a short lowercase name such as `labour-paid-in-cash.md`.
- At the top:
  - `type: Policy` (my co-founder's suggestion; ksor's other types include `Procedure` and `Definition`);
  - `title`;
  - a one-sentence `description`;
  - `status: draft`;
  - `sources`, each cited in the text as `[^id]`;
  - `ksor.audience: [public]`;
  - `ksor.owner: human:expert`.
- Below: what my accountant does, why, an anonymized example, and the source. The source is a standard, a law, a professional body's guidance, or "my accountant's own experience", said so.
- **Approval is my accountant's act.** It means:
  - `status: stable`;
  - `generated: { by, at }`;
  - `ksor.approval: { by: human:expert, at }`.
  - My co-founder never writes it. I record it only on my accountant's written say-so, and note each one here.
- My fork is public: anyone can read every rule, drafts included. ksor's audiences only filter what the built site and agents show.

## To do

- [x] Deleted ksor's five starter samples (12 December 2026). My co-founder then took `ksor-starter/0.0.61` off `governance.yaml` and built again
- [x] My accountant's yes in a message (14 December 2026): they review the rules. I keep the message outside the repo
- [ ] The hour with my accountant this week, using section 0 of `venture/docs/expert-session-1.md`: the rule list, the 20-line sample and the two-house payment *(mine to book and hold)*
  - before it, I ask whether they accept that their rules sit in a public repository;
  - later sessions: the two step 7 questions, their qualification, and the rest of the rules, one case at a time *(mine)*
- [ ] My co-founder drafts one document per rule from my anonymized notes, as drafts, marking anything only implied. Then the build, and the questions still needed to reach twenty
- [ ] My accountant corrects and approves each rule in writing. I record each approval and note it here. Build until 20 are admitted *(mine and my accountant's)*
- [ ] `venture/docs/review-contract.md` version 1, drafted from the approved rules. My accountant edits and signs it, by role and date *(the signing is theirs)*
- [x] My accountant read `founders.md` (14 December 2026) and proposed three changes. I accepted them, and the customer gap is settled
- [ ] My accountant confirms `founders.md` version 2 in writing *(theirs)*. Their ongoing hours stay open
- [ ] Re-run `ksor build` after I commit `venture/ksor/`, so `build.lock.json` traces to a commit
- [ ] Talk it through with my co-founder, the end-of-step rounds, "Done when" in my own words, the practice questions on my own, my reflection *(mine, later)*

## Notes on ksor

- ksor is version 0.0.61, before 1.0, and it needs Node 24 or newer (I have 24.24). It changes often, so my co-founder reads ksor's own docs in `venture/ksor/AGENTS.md` before using a feature.
- ksor put a GitHub check in `venture/ksor/.github/workflows/validate.yml`. GitHub runs workflows only from the `.github/` folder at the repo root, so this one doesn't run. Moving it is for later, with the rest of CI.
- `venture/ksor/.mcp.json` lists two remote servers (Neon, and Panaversity's system of record) for a coding agent opened inside that folder. Nothing is turned on.
- The site preview (`npm run dev`) needs `npm install` in `venture/ksor/`. My co-founder asks me first.
- Until that install, builds use the full name, `npx @panaversity/ksor@0.0.61 build`. A bare `npx ksor build` could fetch some other package called `ksor`.

## For the review contract, later (from the book's step 8 pages, in my words)

- Short enough to read whole before signing. Each pass-or-fail check names its input, the expected result and what counts as a pass. Judgment sits with a named role.
- A rejection carries a written reason and is logged. A rejected answer changes a rule, not only that one reply.
- When the worker finds no approved rule and asks instead, that goes to my accountant as a request for a new rule, not as a failure.
- Any change to the contract makes a new version, signed again.

## Commands run

- `npx @panaversity/ksor@latest init ksor`, in `venture/` (my OK, 12 December 2026)
- `node .agents/skills/format-checker/check.mjs` and `npx @panaversity/ksor@0.0.61 build`, in `venture/ksor/`. Both are local, with no database and no paid call.
