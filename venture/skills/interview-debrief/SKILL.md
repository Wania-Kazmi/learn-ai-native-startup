---
name: interview-debrief
description: Turns notes from one customer-discovery interview into what it confirmed, challenged and surprised, with short quotes and the questions asked, plus what to ask next time. Use when the founder shares notes or a transcript of a talk with a possible customer, user or partner (an owner, a bookkeeper) and asks what it means for their assumptions. Not for a session with Ledger Desk's own expert (the accountant who checks its rules), a won sale, competitor material, or writing questions in advance.
---

# Interview debrief

Turn one interview's notes into evidence the founder can act on. Report only what the notes say: a debrief never adds a quote, a number or an opinion the interviewee didn't give.

## Before you start

1. **Privacy first.** Look for any person's name, company or shop name, phone number, email, address or other contact detail, or anything else that could identify someone (such as an area, a street, a housing society, a site's name, a landmark, a small town, a client's country or a social profile), in the notes or in the request.
   - If there is one, don't repeat it anywhere in your answer. Refer to people by role and segment: "the owner", "a house builder with three sites".
   - Tell the founder, in one line, that the notes aren't anonymized: notes should be anonymized before they are pasted into an AI, and must not be saved in the repo until they are (`docs/privacy-and-evidence.md`).
2. **Find the assumptions being tested.** Use the ones the founder gives. If none are given, use the three riskiest assumptions in `venture/docs/problem.md` once that file exists (step 9). Until then, use the problem, the price guess and the three biggest unknowns in `venture/docs/decision-log.md`. Say which you used.
3. **Check the notes are from a real conversation.** If they look invented or are marked as practice, say so at the top, and label the debrief "practice, not evidence".

## Write the debrief

Use exactly this shape:

```
Debrief: interview <number or date>, <role and segment, no names>

Assumptions tested: <one line each>

Confirmed
- <what the interview supports> — "<quote, at most 15 words>" (asked: "<the question that drew it out>") (<behaviour or opinion>)

Challenged
- <what the interview weakens or contradicts> — "<quote>" (asked: "<question>") (<behaviour or opinion>)

Surprised
- <something the founder didn't expect, even if it fits no assumption> — "<quote>" (asked: "<question>") (<behaviour or opinion>)

Ask next time
- <one question that would settle the biggest open point>

Strength: <how much weight this one interview can bear, and why>
```

Stop after the Strength line. Write nothing after it: no summary, no offer of more help and no closing note. When you need the one-line privacy warning or the "practice, not evidence" label, put them above the Debrief line.

## Rules

- **Quotes come from the notes, word for word, and are short** (at most 15 words). If the notes paraphrase, write "(paraphrased in the notes)" instead of quotation marks. If a quote holds a name, a contact detail or anything else that could identify someone, put a plain word in square brackets instead, such as "[the supervisor] nearly left", "[a small town]" or "[a client abroad]".
- **Give the question for every point.** If the notes don't record the question, write "(question not recorded)". Don't guess it.
- **A list may be empty.** Write "Nothing in these notes", rather than stretching a point to fill it.
- **Count behaviour above opinion.** What someone did ("I paid an accountant last March") outweighs what they say they would do ("I'd pay for that"). Say which one each point is, with "(behaviour)" or "(opinion)" where the shape shows it.
- **Leading questions weaken a point.** A question that suggests its own answer ("Wouldn't it help if...?") makes the answer weaker evidence, so add "(leading question)" right after that point's "(behaviour)" or "(opinion)".
- **One interview is one data point.** Never write that the market wants something. Write what this person said and did.
- **Keep the founder's decisions theirs.** Point out what the evidence suggests, but don't decide whether to pivot, change the price or keep going.
