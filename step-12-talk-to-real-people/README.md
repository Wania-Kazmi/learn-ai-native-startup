# Step 12: Talk to Real People

This is the step that separates founders from people with ideas. You hold at least ten real interviews with people from your target profile, keep anonymized notes, and debrief each one the same day: what confirmed your hypothesis, what challenged it, what surprised you. After every five, you write a synthesis with two lists, the evidence for and the evidence against, and ask Claude whether any imbalance reflects the data or your hopes.

> 🚀 **For your venture:** ten shop owners and bookkeepers, each telling you about the last month they closed. Some will tell you the problem is real and painful. Some will tell you they solved it years ago. Both are worth hearing.

**Time:** about 15 hours of work, spread over two to six weeks of waiting for people's calendars.

## Learn first

- [*The Founder's Playbook*](https://claude.com/resources/guides/the-founders-playbook-building-an-ai-native-startup), the Idea stage: post-interview analysis, and keeping both lists honest.
- [docs/privacy-and-evidence.md](../docs/privacy-and-evidence.md). What you may keep, where, and for how long.

## Why this step matters

Everything you decide at the Idea gate (step 15) rests on these conversations. Real interviews are the evidence a grader, a partner and an investor will trust, and the evidence that will most often surprise you. A founder who has heard ten people describe the problem in their own words writes a better product, a better price and a better pitch than one who hasn't.

## The trap to avoid

Hearing what you hope. It is easy to remember the owner who said "I'd pay for that tomorrow" and forget the three who shrugged. Write the evidence against with the same care as the evidence for, and let Claude check the balance. And never invent an interview: a fabricated interview fails the step outright, and the academy grades the honesty of your evidence, not whether your idea worked.

## What you will learn

- Hold an interview that gets stories, not opinions
- Take notes that are useful and anonymized
- Debrief the same day, with your step 4 skill
- Synthesize evidence for and against, every five interviews
- Notice when you are hearing what you hope

## What you will build

- At least **ten real interviews** with people from your target profile (five is the floor for a pass, with the reason you couldn't reach ten in `NOTES.md`).
- `venture/evidence/interviews/INT-01.md` to `INT-10.md`: anonymized notes (role, segment, company size band, date; never a name or company name), short quotes, and the debrief from your `interview-debrief` skill.
- `venture/evidence/interviews/synthesis-1.md` and `synthesis-2.md`, after every five: evidence for, evidence against, patterns by segment, and Claude's check on the balance.
- The tracker, updated after each conversation.

Recordings and raw notes with any identifying detail stay **outside the repo**. A grader may ask to see one interview's consent and raw notes privately, on a call.

## Key concepts

- **Debrief**: A short write-up the same day: confirmed, challenged, surprised.
- **Synthesis**: The pattern across interviews, with evidence for and against side by side.
- **Disconfirming evidence**: What your interviewees said that cuts against your hypothesis.
- **Segment**: A group within your target profile that may answer differently.

## Outline

1. Before each interview
2. In the conversation
3. Notes that are useful and anonymous
4. The same-day debrief
5. Every five: evidence for and against
6. Hope or data?

## Prerequisites

- [Step 11](../step-11-plan-customer-discovery/)

## Build it with Claude Code or Codex

> 🧭 **Work with the [Panaversity AI Method](../docs/panaversity-ai-method.md).** Claude helps you prepare and analyse. The interviews are yours alone.

> 🦄 **One human and AI: the three roles Claude Code or Codex plays in this step.** As your **co-founder**, it asks what surprised you after each interview. As your **developer**, it keeps the tracker and the synthesis tidy. As your **domain expert**, it helps you understand the terms and workflows people mention, which you then check with them. Its domain knowledge is a draft, not evidence: a qualified professional checks anything a customer relies on.

**1. Start a new session for this step.** Open your local `learn-ai-native-startup` folder in Claude Code (the **Code** tab of Claude Desktop) or in Codex (the Codex app), start a new session for step 12, and write your "Done when" sentence at the top of `step-12-talk-to-real-people/NOTES.md`.

```text
You are my co-founder for this step. Read AGENTS.md, step-12-talk-to-real-people/README.md, venture/CLAUDE.md and my NOTES.md from the previous step. Tell me in a few lines what this step asks of me and of you, what you need from me first, and which commands you will need my permission to run. Don't change any files yet.
```

**2. Prepare.** Send your outreach and book the conversations. Before each one, read your guide and consent script. While you wait for replies, you may start step 13 or 14, but you may not pass step 15 until your interviews are in.

**3. Debrief each interview the same day.** Write your raw notes outside the repo. Then:

```text
Here are my notes from today's interview, already anonymized (role, segment, size band, date, no names or company names): [paste]. Check them again for anything that could identify the person or their company and flag it. Then use the interview-debrief skill to write venture/evidence/interviews/INT-NN.md, and update the row in venture/evidence/discovery-tracker.csv. Quote only short phrases, exactly as I wrote them. Don't add anything I didn't write.
```

**4. Synthesize every five.**

```text
Read INT-01 to INT-05 in venture/evidence/interviews/ and venture/docs/problem.md. Write synthesis-1.md with two lists, evidence for and evidence against each of my three riskiest assumptions, each point linked to the interviews it comes from, and any pattern by segment. Then check the balance: if one list is much longer, say whether that reflects what people said or what I chose to write down, citing the notes. Tell me what to ask differently in the next five.
```

**5. After ten, update the problem.**

```text
Read both syntheses. Tell me, with links to the evidence, which parts of venture/docs/problem.md the interviews support, which they contradict, and what I didn't expect. Suggest a version of the problem statement that fits the evidence, and add it to problem.md as a new version only if I agree.
```

**6. Talk it through with your co-founder.** Debrief with someone who wasn't in the room. Claude Code or Codex is your co-founder: it asks, challenges and proposes, and you decide.

```text
Debrief this batch of interviews with me as a co-founder who wasn't there, from the anonymized notes only. Ask me what surprised me, what I'm tempted to ignore, and what I would need to hear to change my mind. Point out anywhere I'm quoting my hopes rather than what was said. Ask one question at a time, say plainly when you disagree, and don't change any files unless I ask you to. Record any decision we make in venture/docs/decision-log.md.
```

**7. Improve, check and commit.** Paste the [end-of-step prompt](../docs/panaversity-ai-method.md#a-prompt-for-the-end-of-each-step) and let Claude improve the work in rounds. Then, in GitHub Desktop, read the whole diff (no secrets, no personal details, no customer data), commit it as `step-12: <what you did>`, tag it `step-12-done` in **History**, and click **Push origin**.

## Testing targets

- At least ten anonymized interviews (five is the floor, with a reason), each with a same-day debrief
- Two syntheses, each with evidence for and against linked to the interviews

## Practice questions

> 📝 **Practice in the PCSF-F style.** Ten questions written like the exam's: most are short scenarios about another startup at a moment of decision, and some show an exhibit, ask for a calculation or ask for the right order. Each says how many answers to choose. Answer on your own, without AI, in under two minutes each, then check all ten against the answers at the end. They were written for this academy, not taken from the exam, and they aren't graded. Record your score and the domains of your misses in `NOTES.md` ([step 52](../step-52-know-the-exam/) brings the scores together), and for every miss re-read the section the answer names. The [PCSF-F exam guide](../docs/pcsf-f-exam-guide.md) explains the domains.

**1.** After eight interviews, a founder remembers the owner who said "I'd pay for that tomorrow" and forgets the three who shrugged. What practice counters this? *Choose one.*

- **A.** Recording every interview on video and keeping the videos in the repository
- **B.** Doing all the interviews in one week, so the founder's memory of each one is still fresh
- **C.** Writing a debrief the same day and a synthesis with evidence for and against side by side
- **D.** Asking a co-founder to sit in on each interview and give their own reading afterwards

**2.** A founder has only six real interviews after a month and a deadline next week. A friend suggests "filling in" four more from what people in that industry usually say. What does the academy say? *Choose one.*

- **A.** It is acceptable if the four are based on real conversations the founder overheard elsewhere
- **B.** Never invent one: fabricated evidence fails the step outright; submit six and explain in the notes
- **C.** It is acceptable if the invented interviews are marked as estimates in the tracker
- **D.** It is acceptable if an AI writes the four from the six real ones, as variations on them

**3.** Which TWO belong in a same-day debrief? *Choose two.*

- **A.** What confirmed the hypothesis and what challenged it, with the person's words
- **B.** The person's name and contact details, so the founder can send a thank-you note
- **C.** The founder's guess at which outcome the person would pay for, and roughly how much
- **D.** What surprised the founder, including anything that changes who has the problem

**4.** A synthesis after ten interviews shows seven confirmed the problem, but the three who didn't all run shops with more than five outlets. What is the most useful reading? *Choose one.*

- **A.** Large shops have the problem too but hide it, so they should be asked more pointed questions
- **B.** The hypothesis holds; seven of ten clears the bar, so the three can be noted and set aside
- **C.** The problem may belong to a segment, small shops, and the target profile should narrow to them
- **D.** The founder should interview ten more large shops to prove those three were wrong

**5.** A founder asks their coding agent whether the imbalance in their synthesis reflects the data or the founder's hopes. What should the agent be given? *Choose one.*

- **A.** The anonymized debriefs and the synthesis, with an instruction to check each claim
- **B.** Only the synthesis, so the agent judges the writing without being swayed by details
- **C.** The founder's pitch deck, so the agent understands what the founder hopes to prove
- **D.** The interview recordings with names, so the agent can hear each person's tone and judge for itself

**6.** Exhibit: one row from a synthesis.

| Claim | Evidence for | Evidence against |
| --- | --- | --- |
| Owners spend 6+ hours a month on books | I-02, I-04, I-05, I-09 | I-03 (bookkeeper does it, owner spends 1 hour) |

What is the best next step for this claim? *Choose one.*

- **A.** Ask I-03 again, to see whether they will change their answer on a second call
- **B.** Keep both columns, and check whether owners with a bookkeeper are a separate segment
- **C.** Move I-03 to a footnote; one interview is outweighed by four in support
- **D.** Mark the claim as supported, and revisit it if more owners say the same as I-03

**7.** A founder takes notes during interviews. Which note is most useful later? *Choose one.*

- **A.** "Typical owner with the usual bookkeeping problems that everyone mentions in these talks"
- **B.** "Would probably buy if the price is right, maybe around fifty dollars a month or so"
- **C.** "She was very positive about the idea and seemed excited to try something new"
- **D.** "Close took 3 evenings last month; missing invoice found on the 12th; paid $90 for a fix"

**8.** A founder plans to hold ten interviews. People's calendars mean they will take five weeks. What should the founder do meanwhile? *Choose one.*

- **A.** Debrief each as it happens, synthesize after five, and start the next step's reading
- **B.** Start building the core interaction now, so it is ready on the day the interviews finish
- **C.** Pass the Idea gate now, using the first three interviews, to keep the project on schedule
- **D.** Replace the remaining interviews with an online survey, which can be finished in a day

**9.** A grader asks to see the raw notes and consent of one interview. What does the academy expect the founder to do? *Choose one.*

- **A.** Refuse unless the grader signs a confidentiality agreement covering the notes
- **B.** Show them privately to the grader, without putting them in the repository
- **C.** Show an AI summary of the notes instead: a summary hides personal details
- **D.** Commit the raw notes to the repository, so the grader can read them there

**10.** Put these in the right order for one interview: (1) write the same-day debrief; (2) ask for consent; (3) ask about the last time the problem happened, and probe; (4) update the anonymized tracker. *Choose one.*

- **A.** 2, 3, 4, 1
- **B.** 3, 2, 1, 4
- **C.** 2, 3, 1, 4
- **D.** 2, 1, 3, 4

### Answers

<details>
<summary>Open the answers only after you have answered all ten</summary>

**1. C.** Same-day debriefs and balanced syntheses stop memory from keeping only the hopeful parts. (A) recordings with faces are personal data and don't belong in the repository; (B) speed helps a little, but without written evidence the bias remains; (D) a second listener helps, but memory still fades toward hope unless the evidence for and against is written down the same day. *Domain 2, Idea Validation and Customer Discovery (2.4 Customer Discovery and Prototypes).* Re-read: [Key concepts](#key-concepts)

**2. B.** Honest evidence passes; invented evidence fails, whatever the result. (A) without consent and the target profile, they aren't interviews; (C) marked or not, invented interviews aren't evidence; (D) variations on real interviews are still invented; an AI's guess isn't a person's experience. *Domain 5, Trust: Security, Compliance and Honest Evidence (5.3 Real People, Privacy and Honest Evidence).* Re-read: [Key concepts](#key-concepts)

**3. A, D.** A debrief records confirmed, challenged and surprised, with evidence. Surprises are often the most valuable signal. (B) personal details stay out of the repository; (C) a guess about the future isn't evidence; what the person spends today belongs in the notes. *Domain 2, Idea Validation and Customer Discovery (2.4 Customer Discovery and Prototypes).* Re-read: [Key concepts](#key-concepts)

**4. C.** Different answers from a group within the profile point to a segment. (A) pushing people toward the answer biases the evidence; read the split as a possible segment; (B) setting them aside loses the pattern; all three share a trait that may mark where the problem stops; (D) seeking evidence against the three is the bias the synthesis guards against. *Domain 2, Idea Validation and Customer Discovery (2.4 Customer Discovery and Prototypes).* Re-read: [Key concepts](#key-concepts)

**5. A.** The check works only if the agent compares the synthesis with the underlying debriefs. (B) without the debriefs, the agent can't tell what was left out; (C) the hopes are what the check is meant to separate from the data; (D) personal data shouldn't go to the agent, and debriefs are enough. *Domain 2, Idea Validation and Customer Discovery (2.4 Customer Discovery and Prototypes).* Re-read: [Key concepts](#key-concepts)

**6. B.** The evidence against points to a group where the problem looks different. (A) re-asking to get a different answer biases the evidence; (C) one honest counterexample can reveal a segment; (D) four supporters don't settle it, and waiting ignores what I-03 already shows: a possible segment. *Domain 2, Idea Validation and Customer Discovery (2.4 Customer Discovery and Prototypes).* Re-read: [Key concepts](#key-concepts)

**7. D.** Specific events, times and money are evidence that can be compared across interviews. (A) "usual problems" records nothing that can be checked; (B) a guess about the future isn't evidence; (C) impressions of mood aren't evidence about the problem. *Domain 2, Idea Validation and Customer Discovery (2.4 Customer Discovery and Prototypes).* Re-read: [Key concepts](#key-concepts)

**8. A.** Building and reading can continue while waiting, but the gate waits for the evidence. (B) building before the evidence is in is the trap the stage warns about; (C) a gate isn't passed until its evidence is in; (D) a survey of opinions doesn't replace stories about the past. *Domain 2, Idea Validation and Customer Discovery (2.4 Customer Discovery and Prototypes).* Re-read: [Key concepts](#key-concepts)

**9. B.** Real evidence can be shown privately; personal details never go in the repository. (A) private review is how honesty is checked; a formal agreement isn't what the academy asks for; (C) a summary isn't the raw evidence the grader asked for; (D) raw notes with personal details stay out of the repository. *Domain 5, Trust: Security, Compliance and Honest Evidence (5.3 Real People, Privacy and Honest Evidence).* Re-read: [Key concepts](#key-concepts)

**10. C.** Consent first, then the conversation, then the debrief the same day, then the tracker. (A) updating the tracker first is harmless, but the debrief should come while memory is fresh; (B) consent must come before the conversation, not after it starts; (D) a debrief before the conversation has nothing to record. *Domain 2, Idea Validation and Customer Discovery (2.4 Customer Discovery and Prototypes).* Re-read: [Key concepts](#key-concepts)

</details>

## Submission checklist

Submit through your **fork**, following [SUBMITTING.md](../SUBMITTING.md). ⛔ Do not open a pull request to the academy repo.

- [ ] Your fork is synced with the academy repo
- [ ] This step's work is committed in `venture/`, with your notes in `step-12-talk-to-real-people/NOTES.md`
- [ ] No secrets, no real person's personal details and no customer data are committed
- [ ] At least ten interview files, each anonymized, with a debrief; or at least five, with the reason in `NOTES.md`
- [ ] Two syntheses, each with evidence for and against, and Claude's check on the balance
- [ ] The tracker matches the interview files, and holds no personal details
- [ ] Every interview is real: you can show a grader one interview's consent and raw notes privately if asked (invented interviews fail the step)
- [ ] `NOTES.md` starts with your "Done when" sentence, and records what you did, your Gilsdorf grades with their evidence, and what you would do differently
- [ ] **Practice questions:** your score out of ten and the domains of any misses are in `NOTES.md`, from answering the ten questions on your own before opening the answers
- [ ] **Decision log:** this step's main decision is in `venture/docs/decision-log.md`, with the options you weighed and who decided it; the step's main decision is yours, made before your AI argued the other side
- [ ] **[Reflection](../docs/take-charge-of-your-own-learning.md#after-each-step-reflect):** `NOTES.md` ends with three lines in your own words: what you learned, what was hard and how you got past it, and what you will learn next on your own
- [ ] Tagged `step-12-done` and pushed

## References

- [*The Founder's Playbook*](https://claude.com/resources/guides/the-founders-playbook-building-an-ai-native-startup)
- [docs/privacy-and-evidence.md](../docs/privacy-and-evidence.md)

---

← [Step 11: Plan Customer Discovery](../step-11-plan-customer-discovery/) · [Roadmap](../README.md#roadmap) · [Step 13: Price It Before You Build](../step-13-price-it-before-you-build/) →
