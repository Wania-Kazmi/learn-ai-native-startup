# Step 14: The Prototype as a Prop

A prototype in the Idea stage is a prop for a conversation, not proof that you have a business. In this step you build only the single interaction your solution depends on, with Claude Code or Codex and nothing more: a Claude artifact, a small page, or a script run on sample files. You show it to five people from your target profile and write down what each one did with it, not what they said about it. Then you change your solution concept based on what you saw.

> 🚀 **For your venture:** for Ledger Desk, the core interaction might be "the owner gets three questions about unclear transactions on their phone, answers them in a minute, and sees the month close". Watching five owners answer those questions tells you more than any survey.

**Time:** about 6 hours, plus five sessions.

## Learn first

- [*The Founder's Playbook*](https://claude.com/resources/guides/the-founders-playbook-building-an-ai-native-startup), the Idea stage: designing the solution concept and building a lightweight prototype, and its warning against scaling before the evidence is in.
- [27.1 Workflow or agent](https://agentfactory.panaversity.org/building-ai-workers/agent-architecture/workflow-or-agent/). Whether the interaction you are showing needs an agent at all, or a fixed sequence of steps.
- [docs/privacy-and-evidence.md](../docs/privacy-and-evidence.md). Consent before every session, and what you may keep about the people you watch.

## Why this step matters

People can't tell you whether they would use something they can't picture. A prop lets them show you, and showing beats telling. It also keeps you honest: if five people can't use the one interaction your solution depends on, no amount of features behind it will help.

## The trap to avoid

Building the product. Claude Code or Codex makes it tempting to keep going: sign-in, a database, a second screen. Every hour spent there is an hour not spent learning whether the core interaction works, and code written before the evidence is in becomes debt you carry into the MVP. Build one interaction, with made-up data, and stop.

## What you will learn

- Find the one interaction your solution depends on
- Build it as a prop, in hours, with Claude Code or Codex
- Run a session where you watch instead of pitch
- Record behaviour, not opinions
- Change the solution concept from what you saw

## What you will build

- `venture/docs/solution-concept.md`: the solution in a paragraph, the one core interaction, and what the prop leaves out on purpose.
- `venture/prototype/`: the prop, with **synthetic data only**, and a `README.md` saying how to run it. No sign-in, no database, no real customer data.
- `venture/evidence/prototype-sessions.md`: five sessions with people from your target profile (anonymized like your interviews): what you asked them to do, what each one did, where they hesitated or got it wrong, and anything they tried that the prop didn't support.
- A new version of `solution-concept.md` with at least one change that came from watching.

## Key concepts

- **Prop**: A prototype built to provoke behaviour in a conversation, not to run a business.
- **Core interaction**: The one exchange your solution can't work without.
- **Behaviour over opinion**: What someone did with the prop, not what they said about it.
- **Synthetic data**: Made-up data shaped like the real thing.

## Outline

1. The one interaction
2. A prop in an afternoon
3. Watching, not pitching
4. Five sessions
5. What changes

## Prerequisites

- [Step 13](../step-13-price-it-before-you-build/)

## Build it with Claude Code or Codex

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** Keep the prop small: the brief's constraints are part of the work.

> 🦄 **One human and AI: the three roles Claude Code or Codex plays in this step.** As your **co-founder**, it asks what the prop must prove, and what it must not promise. As your **developer**, it builds the prop. As your **domain expert**, it plays a user from the field so you can rehearse a session before the real five. Its domain knowledge is a draft, not evidence: a qualified professional checks anything a customer relies on.

**1. Start a new session for this step.** Open your local `learn-ai-native-startup` folder in Claude Code (the **Code** tab of Claude Desktop) or in Codex (the Codex app), start a new session for step 14, and write your "Done when" sentence at the top of `step-14-the-prototype-as-a-prop/NOTES.md`.

```text
You are my co-founder for this step. Read AGENTS.md, step-14-the-prototype-as-a-prop/README.md, venture/CLAUDE.md and my NOTES.md from the previous step. Tell me in a few lines what this step asks of me and of you, what you need from me first, and which commands you will need my permission to run. Don't change any files yet.
```

**2. Find the core interaction.**

```text
From venture/docs/problem.md, my interview syntheses and my vertical decision, help me write venture/docs/solution-concept.md: the solution in one paragraph, the single interaction it depends on most, and what a prop should leave out. Challenge me if the interaction I pick isn't the riskiest one. Don't build anything yet.
```

**3. Build the prop.**

```text
Build the core interaction from solution-concept.md as a prop in venture/prototype/, as small as possible: [a single page / a Claude artifact / a script on sample files]. Use synthetic data only, shaped like my venture's real data. No sign-in, no database, no deploy. Add a README with how to run it. Stop when the interaction works; tell me what you left out.
```

**4. Run five sessions.** Show the prop to five people from your target profile. Open each session with your consent script from step 11 (`venture/docs/discovery/consent.md`), and ask before recording the screen or their voice. Give each a task ("You've just got this on your phone. Do what you'd do."), then watch and stay quiet. Write raw notes outside the repo.

```text
Here are my anonymized notes from five prototype sessions: [paste]. Write venture/evidence/prototype-sessions.md, one section per session: the task, what they did, where they hesitated or erred, and what they tried that the prop didn't support. Keep what they said apart from what they did. Then list the patterns, and suggest changes to solution-concept.md that follow from what they did.
```

**5. Talk it through with your co-founder.** Predict, then compare. Claude Code or Codex is your co-founder: it asks, challenges and proposes, and you decide.

```text
Before my sessions, ask me what I expect each person to do with the prop, and write my predictions in this step's NOTES.md. After the sessions, compare what people did with what I predicted, and tell me what the difference says about my solution concept. Ask one question at a time, say plainly when you disagree, and don't change any files unless I ask you to. Record any decision we make in venture/docs/decision-log.md.
```

**6. Improve, check and commit.** Paste the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step) and let Claude improve the work in rounds. Then, in GitHub Desktop, read the whole diff (no secrets, no personal details, no customer data), commit it as `step-14: <what you did>`, tag it `step-14-done` in **History**, and click **Push origin**.

## Testing targets

- Five sessions recorded as behaviour, kept apart from opinions
- The prop runs from its README with synthetic data only

## Practice questions

> 📝 **Practice in the PCSF-F style.** Ten questions written like the exam's: most are short scenarios about another startup at a moment of decision, and some show an exhibit, ask for a calculation or ask for the right order. Each says how many answers to choose. Answer on your own, without AI, in under two minutes each, then check all ten against the answers at the end. They were written for this academy, not taken from the exam, and they aren't graded. Record your score and the domains of your misses in `NOTES.md` ([step 52](../step-52-know-the-exam/) brings the scores together), and for every miss re-read the section the answer names. The [PCSF-F exam guide](../docs/pcsf-f-exam-guide.md) explains the domains.

**1.** A founder plans a prototype for a worker that drafts insurance appeals. Which prototype fits the Idea stage? *Choose one.*

- **A.** A slide deck describing every feature, shown at a conference to as many people as possible
- **B.** The single interaction the solution depends on, with made-up data, shown to five people
- **C.** A full product with sign-in and a database, so that people see exactly what they will buy
- **D.** A landing page with a sign-up button, so the founder can count people who want it

**2.** While testing a prototype, a clinic manager says "this is brilliant" but never uploads a file, and a second manager says nothing and tries to paste a real referral letter. What should the founder record as the stronger signal? *Choose one.*

- **A.** Neither yet; the founder should ask both managers in a follow-up which they preferred
- **B.** The first manager's praise: it was clearly stated and enthusiastic
- **C.** The second manager's attempt to use it on a real referral letter, without being asked
- **D.** Both equally; each shows interest in the product in a different way

**3.** A founder wants to use a real customer's documents in the prototype to make it realistic. What should they use instead? *Choose one.*

- **A.** Synthetic documents made to look like the real ones, with made-up names and details
- **B.** Real documents with names and addresses blacked out by hand before the session
- **C.** Real documents from a public court case, which anyone is allowed to read online
- **D.** Real documents, shown only on the founder's screen and never shared or stored

**4.** Which TWO are signs a founder has gone too far with the prototype? *Choose two.*

- **A.** It was built in an afternoon with the coding agent
- **B.** It shows one interaction with made-up data
- **C.** It has sign-in and a database
- **D.** It has a second screen nobody asked to see

**5.** After five prototype sessions, three people used the core interaction without help, and two got stuck at the same point. What should the founder do? *Choose one.*

- **A.** Find five new people who are more familiar with technology and test the same prototype again
- **B.** Change the solution concept where people got stuck, and record what each person did
- **C.** Add a help video, so that people who get stuck can learn how to use the prototype
- **D.** Start building the MVP: three of five succeeding shows the concept is finished

**6.** Exhibit: a founder's prototype log.

| Person | Said | Did |
| --- | --- | --- |
| P1 | "Love it" | Closed it after 30 seconds |
| P2 | "Not sure" | Asked to try it on last month's file |
| P3 | "Nice idea" | Asked about price |

Which reading is best? *Choose one.*

- **A.** P2's request to try real work and P3's price question outrank P1's praise
- **B.** None of the three counts; a prototype session can't produce real evidence
- **C.** P3 is a negative signal: asking the price so early suggests they expect it to cost too much
- **D.** P1 is the strongest signal: they said out loud that they loved the product

**7.** Why is code written for the prototype risky to carry into the MVP? *Choose one.*

- **A.** Prototype code has no tests, so tests would have to be written for it before reuse
- **B.** Prototype code was written by the coding agent, so the founder may not understand it well
- **C.** Prototype code is shaped as a chat artifact, which can't be deployed as a product
- **D.** It was written fast, before the evidence, with made-up data, so it becomes debt the MVP carries

**8.** A founder's core interaction is "upload a receipt photo, see the expense recorded with its category". What is the least the prototype needs? *Choose one.*

- **A.** A mobile app published in the app stores, so people can use it on their phones
- **B.** A complete set of expense categories approved by an accountant for every industry
- **C.** A page or artifact that takes a photo and shows a believable categorized result
- **D.** A working connection to a real accounting system, so results are truly recorded

**9.** Put these in order: (1) change the solution concept; (2) build one core interaction with made-up data; (3) show it to five people and record what each did; (4) name the core interaction your solution depends on. *Choose one.*

- **A.** 4, 2, 3, 1
- **B.** 4, 2, 1, 3
- **C.** 2, 4, 3, 1
- **D.** 4, 3, 2, 1

**10.** A founder's prototype session was a long demo by the founder, after which each person gave feedback. What should change next time? *Choose one.*

- **A.** Ask each person to score the demo out of ten, so that the feedback becomes measurable
- **B.** Have each person try the prop on a task with little help, and record what they do
- **C.** Make the demo shorter, leaving more time at the end of the session for opinions
- **D.** Show the demo to a larger group at once, so that many people can give feedback together

### Answers

<details>
<summary>Open the answers only after you have answered all ten</summary>

**1. B.** A prop provokes behaviour in a conversation; one core interaction is enough. (A) slides record opinions, not behaviour with the core interaction; (C) that is building the product, before the evidence says it is worth building; (D) sign-ups measure interest, not whether the core interaction works. *Domain 2, Idea Validation and Customer Discovery (2.4 Customer Discovery and Prototypes).* Re-read: [Key concepts](#key-concepts)

**2. C.** Behaviour over opinion: what someone did is stronger evidence than what they said. (A) asking for a preference collects opinion; what the second manager did is already evidence; (B) praise is a compliment, not evidence of use; (D) doing and saying aren't equal evidence. *Domain 2, Idea Validation and Customer Discovery (2.4 Customer Discovery and Prototypes).* Re-read: [Key concepts](#key-concepts)

**3. A.** Made-up data that looks real avoids exposing anyone's information in an Idea-stage prop. (B) hand-redaction misses details and still exposes the customer's data; (C) public doesn't mean free to reuse, and it still involves real people; (D) showing them still exposes the customer's data to everyone in the session. *Domain 5, Trust: Security, Compliance and Honest Evidence (5.3 Real People, Privacy and Honest Evidence).* Re-read: [Key concepts](#key-concepts)

**4. C, D.** Sign-in and a database are product work; the prop needs neither. Extra screens spend time not spent learning whether the core interaction works. (A) fast is fine; the risk is building beyond the core interaction; (B) that is exactly what a prop should be. *Domain 2, Idea Validation and Customer Discovery (2.4 Customer Discovery and Prototypes).* Re-read: [Key concepts](#key-concepts)

**5. B.** The point of the prop is to learn and change the concept from behaviour. (A) choosing easier testers hides the problem; (C) a video papers over a confusing core interaction; (D) the two who got stuck at the same point show something to fix. *Domain 2, Idea Validation and Customer Discovery (2.4 Customer Discovery and Prototypes).* Re-read: [Key concepts](#key-concepts)

**6. A.** Actions and questions that cost the person something outrank compliments. (B) sessions with a prop produce behaviour, which is the evidence it exists to gather; (C) a price question usually shows interest in buying; (D) praise followed by leaving is a weak signal at best. *Domain 2, Idea Validation and Customer Discovery (2.4 Customer Discovery and Prototypes).* Re-read: [Key concepts](#key-concepts)

**7. D.** Prop code isn't built to the MVP's standards and drags shortcuts into the product. (A) missing tests are one symptom; the deeper problem is code built fast, before the evidence, on made-up data; (B) MVP code is written with the agent too; the risk is that the prop was built to be thrown away; (C) its format isn't the issue; it was built before the evidence, to be thrown away. *Domain 2, Idea Validation and Customer Discovery (2.4 Customer Discovery and Prototypes).* Re-read: [Key concepts](#key-concepts)

**8. C.** The prop needs only the core exchange to look real enough to provoke behaviour. (A) publishing an app is far more than the prop needs; (B) the prop can use a few made-up categories; (D) real recording is MVP work and needs permission and security. *Domain 2, Idea Validation and Customer Discovery (2.4 Customer Discovery and Prototypes).* Re-read: [Key concepts](#key-concepts)

**9. A.** Name the interaction, build only that, watch five people use it, then change the concept from what they did. (B) changing the concept before the sessions ignores the evidence they would give; (C) building before naming the core interaction risks building the wrong thing; (D) people can't use a prototype that hasn't been built yet. *Domain 2, Idea Validation and Customer Discovery (2.4 Customer Discovery and Prototypes).* Re-read: [Key concepts](#key-concepts)

**10. B.** Behaviour, not opinion, is the evidence a prop exists to gather. (A) a score of a demo is still opinion; (C) more opinion time still gathers opinions; (D) groups produce polite consensus, not individual behaviour. *Domain 2, Idea Validation and Customer Discovery (2.4 Customer Discovery and Prototypes).* Re-read: [Key concepts](#key-concepts)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the academy repo.

- [ ] Your fork is synced with the academy repo
- [ ] This step's work is committed in `venture/`, with your notes in `step-14-the-prototype-as-a-prop/NOTES.md`
- [ ] No secrets, no real person's personal details and no customer data are committed
- [ ] `solution-concept.md` names the one core interaction, and has a new version after the sessions
- [ ] `venture/prototype/` runs from its README and uses synthetic data only
- [ ] `prototype-sessions.md` records five real sessions, anonymized, keeping what people did apart from what they said
- [ ] Every session is real and began with consent: you can show a grader one session's consent and raw notes privately if asked (invented sessions fail the step)
- [ ] At least one change to the solution concept came from watching people use the prop
- [ ] `NOTES.md` starts with your "Done when" sentence, and records what you did, your Gilsdorf grades with their evidence, and what you would do differently
- [ ] **Practice questions:** your score out of ten and the domains of any misses are in `NOTES.md`, from answering the ten questions on your own before opening the answers
- [ ] **Decision log:** this step's main decision is in `venture/docs/decision-log.md`, with the options you weighed and who decided it; the step's main decision is yours, made before your AI argued the other side
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-14-done` and pushed

## References

- [*The Founder's Playbook*](https://claude.com/resources/guides/the-founders-playbook-building-an-ai-native-startup)
- [27.1 Workflow or agent](https://agentfactory.panaversity.org/building-ai-workers/agent-architecture/workflow-or-agent/)

---

← [Step 13: Price It Before You Build](../step-13-price-it-before-you-build/) · [Roadmap](../README.md#roadmap) · [Step 15: The Idea Gate](../step-15-the-idea-gate/) →
