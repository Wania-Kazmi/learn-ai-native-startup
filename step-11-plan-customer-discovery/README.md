# Step 11: Plan Customer Discovery

Interviews are the Idea stage's most valuable evidence, and the easiest to waste. In this step you plan them: whom to talk to, where to find them, whom to reach first, and what to ask. You write your interview guide by hand first, then have Claude audit it for questions that lead, ask about the future, are too broad or invite a polite answer. You draft outreach and follow-ups, set up an anonymized tracker, and write the consent script and privacy rules you will follow for every conversation.

> 🚀 **For your venture:** "Would you use an AI bookkeeper?" gets a polite yes and tells you nothing. "Tell me about the last time you closed a month. What took longest?" gets a story, and the story is the evidence.

**Time:** about 5 hours.

## Learn first

- [*The Founder's Playbook*](https://claude.com/resources/guides/the-founders-playbook-building-an-ai-native-startup), the Idea stage: planning and designing customer discovery, and outreach and scheduling.
- [Agree the checks](https://agentfactory.panaversity.org/managing-ai-workers/the-review-contract/agree-the-checks/). The same discipline you use on AI work, used on your own interview guide.
- [docs/privacy-and-evidence.md](../docs/privacy-and-evidence.md). This academy's rules for real people's data: what goes in Git, what never does.

## Why this step matters

Ten interviews with the wrong people, or the right people asked the wrong questions, give you confident evidence for a wrong idea. A careful plan doesn't take long, and it decides whether the next three weeks of conversations teach you anything.

## The trap to avoid

Questions about the future. People are poor at predicting what they will do and kind to whoever is asking. Ask about the past ("the last time", "walk me through", "what did you do then"), about what they already spend, and about what they have tried. Never pitch in a discovery interview.

## What you will learn

- Write a target profile and find where those people can be reached
- Write interview questions about the past, and probes for when people deflect
- Audit a guide for leading, future-facing, broad or socially desirable questions
- Write outreach that gets a reply, and a follow-up cadence
- Keep a tracker with no personal details, and ask for consent properly

## What you will build

In `venture/docs/discovery/`:

- `target-profile.md`: titles, company types and sizes, seniority, where to reach them, and who to reach first and why. One profile per persona if you have more than one (for example, owners and their outside bookkeepers).
- `interview-guide.md`: written by hand first, then audited by Claude, with the audit's findings and what you changed. Questions about the last time, the current alternative, what it costs, and what they have tried; probes for the moments people deflect; no pitch.
- `outreach.md`: message drafts for each channel, and a follow-up cadence.
- `consent.md`: what you say before an interview (who you are, why, how notes are kept, that they can stop at any time, and a request to record only if they agree).

And `venture/evidence/discovery-tracker.csv`: interview ID, role, segment, company size band, channel, status and date. Never a name, an email, a phone number or a company name. Your outreach list with real names stays **outside the repo**, in a place only you can open.

## Key concepts

- **Target profile**: The kind of person whose problem you are testing, described precisely enough to find them.
- **Leading question**: A question that suggests its answer.
- **Probe**: A follow-up that turns a vague answer into a story ("What happened then?").
- **Consent**: Agreement, asked before the conversation, to take notes or record.
- **Anonymized tracker**: A list of interviews with no detail that identifies a person or company.

## Outline

1. Whom to talk to, and where they are
2. A guide written by hand
3. Claude audits it
4. Outreach and follow-ups
5. Consent and privacy
6. An anonymized tracker

## Prerequisites

- [Step 10](../step-10-market-and-competitors/)

## Build it with Claude Code or Codex

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** From this step on, every prompt that touches real people reminds Claude of the privacy rule.

> 🦄 **One human and AI: the three roles Claude Code or Codex plays in this step.** As your **co-founder**, it audits your interview guide for leading questions. As your **developer**, it builds the tracker. As your **domain expert**, it plays an interviewee from your target profile so you can rehearse. Its domain knowledge is a draft, not evidence: a qualified professional checks anything a customer relies on.

**1. Start a new session for this step.** Open your local `learn-ai-native-startup` folder in Claude Code (the **Code** tab of Claude Desktop) or in Codex (the Codex app), start a new session for step 11, and write your "Done when" sentence at the top of `step-11-plan-customer-discovery/NOTES.md`.

```text
You are my co-founder for this step. Read AGENTS.md, step-11-plan-customer-discovery/README.md, venture/CLAUDE.md and my NOTES.md from the previous step. Tell me in a few lines what this step asks of me and of you, what you need from me first, and which commands you will need my permission to run. Don't change any files yet.
```

**2. Write the target profile.**

```text
From venture/docs/vertical-decision.md, problem.md and market.md, help me write venture/docs/discovery/target-profile.md: titles, company types and sizes, seniority, where these people gather (online and in person), and a priority order for whom to reach first with a reason for each. If there is more than one persona, give each its own section. Don't name any real person or company.
```

**3. Audit your guide.** Write `interview-guide.md` yourself first: about ten questions, from your three riskiest assumptions in `problem.md`.

```text
Audit my venture/docs/discovery/interview-guide.md. For each question, say whether it is leading, about the future, too broad, or likely to get a socially desirable answer, and suggest a rewrite about the last time it happened. Add two probes for the moments people deflect. Check that every one of my three riskiest assumptions is tested by at least one question and that nothing in it pitches my idea. Show the findings as a table I can accept or reject; don't rewrite the file until I say which.
```

**4. Outreach, consent and the tracker.**

```text
Draft venture/docs/discovery/outreach.md: a short message for each channel in my target profile, asking for 20 minutes to learn about how they handle [the problem] today, not to sell anything, and a follow-up cadence (when to follow up, at most twice). Draft consent.md from this step's README. Then create venture/evidence/discovery-tracker.csv with the columns in this README and no rows. Remind me that real names and contact details stay outside the repo, and never write any here.
```

**5. Talk it through with your co-founder.** Rehearse an interview before the real ones. Claude Code or Codex is your co-founder: it asks, challenges and proposes, and you decide.

```text
Rehearse an interview with me. You play a busy person from my target profile who is polite but not very interested. I'll ask my questions; answer as a real person would, vague answers included. Afterwards, tell me which of my questions asked for opinions or the future instead of the past, and how to rephrase each. Ask one question at a time, say plainly when you disagree, and don't change any files unless I ask you to. Record any decision we make in venture/docs/decision-log.md.
```

**6. Improve, check and commit.** Paste the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step) and let Claude improve the work in rounds. Then, in GitHub Desktop, read the whole diff (no secrets, no personal details, no customer data), commit it as `step-11: <what you did>`, tag it `step-11-done` in **History**, and click **Push origin**.

## Testing targets

- Every riskiest assumption is tested by at least one question about the past
- The tracker has no column that could hold a name, email, phone or company name

## Practice questions

> 📝 **Practice in the PCSF-F style.** Ten questions written like the exam's: most are short scenarios about another startup at a moment of decision, and some show an exhibit, ask for a calculation or ask for the right order. Each says how many answers to choose. Answer on your own, without AI, in under two minutes each, then check all ten against the answers at the end. They were written for this academy, not taken from the exam, and they aren't graded. Record your score and the domains of your misses in `NOTES.md` ([step 52](../step-52-know-the-exam/) brings the scores together), and for every miss re-read the section the answer names. The [PCSF-F exam guide](../docs/pcsf-f-exam-guide.md) explains the domains.

**1.** A founder's interview guide includes: "Would you pay $50 a month for an AI that does your payroll?" What is wrong with the question? *Choose one.*

- **A.** It asks about the future and pitches the product, so it invites a polite yes that predicts nothing
- **B.** It names a price, so the answer depends more on the price than on the problem
- **C.** It mentions AI, which makes many people nervous, so the word should be replaced with "software" throughout
- **D.** It is a closed question, so the founder should ask for a 1-to-10 rating instead

**2.** Which question is the best opener for a discovery interview with a small-hotel manager about guest invoicing? *Choose one.*

- **A.** "How do you feel about the way invoicing works at most hotels these days?"
- **B.** "If an assistant handled all invoicing, how much time would you save each week?"
- **C.** "Tell me about the last time an invoice to a guest went wrong. What happened?"
- **D.** "Don't you find that invoicing takes much more time than it really should?"

**3.** A manager answers, "Oh, invoicing is fine, mostly." What is the best probe? *Choose one.*

- **A.** "OK. Let's move on to the next question, about staff schedules."
- **B.** "When was the last time it wasn't fine? Walk me through it."
- **C.** "Are you sure? Most managers I've spoken to say it is a real problem."
- **D.** "Could you rate it from 1 to 10, so I can compare your answer with other managers?"

**4.** Which TWO belong in a founder's consent script before an interview? *Choose two.*

- **A.** Asking permission to take notes or record, before the conversation starts
- **B.** A short pitch of the product, so the person knows why the founder is asking questions
- **C.** A note that the founder may quote them by name in a later pitch deck
- **D.** Saying how the notes will be anonymized and stored, and that the person can stop at any time

**5.** A founder sets up an interview tracker in the company repository. Which row is acceptable? *Choose one.*

- **A.** "Owner of the bakery on 5th Street next to the station | 12 Mar | debrief done"
- **B.** "Maria Lopez, Sunrise Bakery | maria@sunrise.example | 12 Mar | debrief done"
- **C.** "I-07 | bakery owner, 2 outlets | 12 Mar | consented to notes | debrief done"
- **D.** "B-07 | Sunrise Bakery, owner, 2 outlets | 12 Mar | consented | debrief done"

**6.** A founder's target profile reads: "small business owners". What makes it more useful? *Choose one.*

- **A.** Keeping it broad until after the interviews, then narrowing it to whoever liked the idea most
- **B.** Naming the type of business, its size, the role of the person and where they can be found
- **C.** Adding an age range and gender, so the founder can compare answers across groups
- **D.** Adding "who are interested in AI", so that every interviewee will be open to the founder's idea

**7.** A founder asks their coding agent to audit their interview guide. Which kinds of question should the audit flag? *Choose one.*

- **A.** Questions about money: people won't discuss their spending with a stranger
- **B.** Open questions without a 1-to-10 scale; numbered answers are easier to analyse
- **C.** Questions longer than one sentence, which should be split so each asks only one thing
- **D.** Questions that lead, look to the future, are too broad, or invite a socially desirable answer

**8.** A founder's outreach message to busy clinic managers gets no replies. Which revision is most likely to work? *Choose one.*

- **A.** A short note: who the founder is, why this manager, and a request for 20 minutes about one task
- **B.** The same message with a large discount on the future product offered to anyone who agrees to talk
- **C.** The same message sent to five times as many clinics, to reach enough replies
- **D.** A longer message explaining the product's features in detail, so the manager sees its value first

**9.** Exhibit: three questions from a founder's interview guide.

1. "What did you do the last time a supplier invoice was wrong?"
2. "How much would you pay for software that fixes wrong invoices?"
3. "How many wrong invoices did you get last month, roughly?"

Which questions should stay? *Choose one.*

- **A.** Question 2 only: pricing is the most important thing a founder must learn as early as possible
- **B.** All three; each one asks about a different part of the same problem
- **C.** Questions 1 and 2: one asks about the past and one tests willingness to pay
- **D.** Questions 1 and 3, which ask about the past; question 2 asks for a prediction and should go

**10.** Put these in the right order for planning customer discovery: (1) audit the guide for bias with the agent; (2) write the target profile; (3) write the interview guide by hand; (4) draft outreach and set up the anonymized tracker. *Choose one.*

- **A.** 2, 1, 3, 4
- **B.** 4, 2, 3, 1
- **C.** 2, 3, 1, 4
- **D.** 3, 2, 1, 4

### Answers

<details>
<summary>Open the answers only after you have answered all ten</summary>

**1. A.** People are poor at predicting what they will do and kind to whoever asks; ask about the past instead. (B) price matters, but the flaw is asking about a hypothetical future; (C) changing the word still leaves a hypothetical pitch; (D) a rating is still an opinion about a hypothetical. *Domain 2, Idea Validation and Customer Discovery (2.4 Customer Discovery and Prototypes).* Re-read: [Key concepts](#key-concepts)

**2. C.** A question about a specific past event gets a story, and the story is the evidence. (A) it asks for opinions about hotels in general, not this manager's past; (B) it asks for a prediction about a hypothetical product; (D) it leads the manager toward the answer the founder wants. *Domain 2, Idea Validation and Customer Discovery (2.4 Customer Discovery and Prototypes).* Re-read: [Key concepts](#key-concepts)

**3. B.** A probe turns a vague answer into a specific story. (A) it abandons the chance to get a real story; (C) it leads, and pressures the person to agree; (D) a rating turns a vague answer into a vague number; a past story is the evidence. *Domain 2, Idea Validation and Customer Discovery (2.4 Customer Discovery and Prototypes).* Re-read: [Key concepts](#key-concepts)

**4. A, D.** Consent is asked before the conversation, for notes or recording. People should know what happens to what they say and that they can withdraw. (B) pitching before discovery biases the interview; (C) quoting someone by name needs separate, specific consent, and a consent script asks rather than tells. *Domain 5, Trust: Security, Compliance and Honest Evidence (5.3 Real People, Privacy and Honest Evidence).* Re-read: [Key concepts](#key-concepts)

**5. C.** An anonymized ID with a role and no identifying details keeps personal data out of the repository. (A) a precise location identifies the person as surely as a name; (B) a real name, company and email don't belong in the repository; (D) an ID doesn't help when the business name identifies the person. *Domain 5, Trust: Security, Compliance and Honest Evidence (5.3 Real People, Privacy and Honest Evidence).* Re-read: [Key concepts](#key-concepts)

**6. B.** A target profile is precise enough to find people and test the problem with them. (A) narrowing to whoever liked the idea rewrites the evidence; (C) demographics don't say which business or role has the problem, or where to find them; (D) choosing for interest in AI biases the sample toward yes. *Domain 2, Idea Validation and Customer Discovery (2.4 Customer Discovery and Prototypes).* Re-read: [Key concepts](#key-concepts)

**7. D.** These four kinds all produce answers that sound like evidence and aren't. (A) what people spend today is essential, and most will say when asked about real events; (B) scales invite opinions; stories about the past are the evidence; (C) length can matter, but the audit's main targets are bias and future-facing questions. *Domain 2, Idea Validation and Customer Discovery (2.4 Customer Discovery and Prototypes).* Re-read: [Key concepts](#key-concepts)

**8. A.** Specific, brief requests that respect the person's time get replies. (B) a discount pitch attracts bargain-seekers and biases what they say; (C) volume doesn't fix a message that doesn't work; (D) pitching features in outreach turns discovery into sales. *Domain 2, Idea Validation and Customer Discovery (2.4 Customer Discovery and Prototypes).* Re-read: [Key concepts](#key-concepts)

**9. D.** Past behaviour and recent counts are evidence; a hypothetical price is not. (A) price is learned from what people spend today, not a hypothetical; (B) question 2 still asks for a prediction; (C) question 2 asks for a prediction; what people pay is learned from what they spend today. *Domain 2, Idea Validation and Customer Discovery (2.4 Customer Discovery and Prototypes).* Re-read: [Key concepts](#key-concepts)

**10. C.** Know who first, write the guide yourself, have it audited, then reach out with a tracker ready. (A) there is nothing to audit before the guide is written; (B) outreach before the guide is ready books interviews with nothing to ask; (D) a guide written before the profile doesn't know whom it is for. *Domain 2, Idea Validation and Customer Discovery (2.4 Customer Discovery and Prototypes).* Re-read: [Key concepts](#key-concepts)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the academy repo.

- [ ] Your fork is synced with the academy repo
- [ ] This step's work is committed in `venture/`, with your notes in `step-11-plan-customer-discovery/NOTES.md`
- [ ] No secrets, no real person's personal details and no customer data are committed
- [ ] `target-profile.md`, `interview-guide.md`, `outreach.md` and `consent.md` are in `venture/docs/discovery/`
- [ ] The guide was written by hand first, and the audit's findings and your changes are recorded
- [ ] `discovery-tracker.csv` is anonymized, and your outreach list with real names is kept outside the repo
- [ ] `NOTES.md` starts with your "Done when" sentence, and records what you did, your Gilsdorf grades with their evidence, and what you would do differently
- [ ] **Practice questions:** your score out of ten and the domains of any misses are in `NOTES.md`, from answering the ten questions on your own before opening the answers
- [ ] **Decision log:** this step's main decision is in `venture/docs/decision-log.md`, with the options you weighed and who decided it; the step's main decision is yours, made before your AI argued the other side
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-11-done` and pushed

## References

- [*The Founder's Playbook*](https://claude.com/resources/guides/the-founders-playbook-building-an-ai-native-startup)
- [docs/privacy-and-evidence.md](../docs/privacy-and-evidence.md)

---

← [Step 10: Market and Competitors](../step-10-market-and-competitors/) · [Roadmap](../README.md#roadmap) · [Step 12: Talk to Real People](../step-12-talk-to-real-people/) →
