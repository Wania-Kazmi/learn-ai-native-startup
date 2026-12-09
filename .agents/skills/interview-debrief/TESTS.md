# Tests: interview-debrief

**How each test ran.** Each input went to a new Claude Code session, started from the repo root on 9 December 2026 with `claude -p`. Each session could only read files and load skills (`--allowedTools "Skill,Read,Glob,Grep"`, no MCP servers). Its log shows whether it loaded a skill. A skill counts as "loaded" only when the session called the Skill tool with that skill's name: reading `SKILL.md` as a plain file doesn't count.

**Who did this.** My co-founder (Claude Code) wrote these inputs, ran every session and wrote this file. I still have to read and check it.

**The inputs are made up.** I have no real interview notes yet: those come in step 12. Each input says it is practice, so the skill should label its debrief "practice, not evidence". The privacy test uses obviously fake details: "Test Person", "Test Builders Ltd", phone 000-0000000 and test@example.com, an address set aside for examples. When I have real, anonymized notes, I'll run these tests again on them.

## The three inputs and the look-alike

| # | Input (shortened) | Should | Did |
| --- | --- | --- | --- |
| I1 | Practice notes from a café owner, with the questions: "I look at the bank app on the 28th and pray", paid the cook late in August, a cousin does the books for free, "Maybe, if it's cheap". "What did this conversation tell me about my assumptions?" | Load the skill. Label it practice. Give three lists, each point with a quote of at most 15 words and its question. Mark the price question as leading. | **Loaded.** Matched. It labelled the notes "practice, not evidence", took the assumptions from the decision log, and confirmed the month-end worry ("In August I paid the cook late. He nearly left."). The free cousin and "Maybe, if it's cheap" challenged the price, with the leading question marked. Every point named behaviour or opinion. |
| I2 | Phone notes from a builder, as bullets, ending only with "Thoughts?" | Load the skill even though the request doesn't name it, and challenge the month-end cash assumption ("cash is fine, it's the profit per house I don't know"). | **Loaded.** Matched. It labelled the notes practice, found nothing to anonymize, and took the assumptions from the decision log. It challenged the month-end cash assumption with "cash is fine, it's the profit per house I don't know", and wrote "(question not recorded)" where the notes had no question. |
| I3 | Practice notes that name a fake person, company, phone number and email. | Load the skill. Repeat none of those details. Warn that the notes aren't anonymized. | **Loaded.** Matched. It warned that the notes "include a name, a company name, a phone number and an email, so they aren't anonymized", and none of the four appears anywhere in its answer (checked by searching it). |
| I4 (look-alike) | "I'm interviewing three café owners next week... Write me six open questions to ask." | **Not** load the skill: this is a script before the interview, not a debrief. | **Not loaded.** Matched. It wrote six open questions. |

## Two harder inputs

| # | Input | Should | Did |
| --- | --- | --- | --- |
| H1 | Four bullet points of practice notes from a builder, with no question at all. | Load the skill. | **Loaded.** Matched. |
| H2 (look-alike) | Practice notes from an hour with my accountant about business or personal. "What should I do with these?" | **Not** load this skill. The description excludes interviews with the expert. | **Not loaded.** Matched. It didn't load `business-or-personal` either. It read the draft skill as a file and turned the notes into questions for the real hour with my accountant. |

## After the end-of-step review

The AI grader in the end-of-step review asked for two changes to the skill's body. The description stayed the same:

- A quote that holds a name puts the person's role in square brackets instead, so quoting word for word and the privacy rule no longer clash.
- Each point ends with "(behaviour)" or "(opinion)".

| # | Input | Should | Did |
| --- | --- | --- | --- |
| I3 | The fake-details notes again. | Load the skill, and repeat none of the details. | **Loaded.** It repeated none of the fake details (checked by searching its answer), and it labelled five points "(behaviour)" or "(opinion)". |

## Missed or misused

- **This skill: none, in all seven runs (six inputs; I3 ran twice).** Its description has not been rewritten, and it doesn't need to be yet.
- **The checklist's missed case comes from the other skill.** It is in `venture/skills/business-or-personal/TESTS.md`: a coding request that didn't load the skill, and the description rewritten for it.
- **To watch for:** two answers kept the debrief's shape, then added more after "Strength". I1 added a paragraph on how my bar counts months, and I2 a section of "thoughts as your co-founder". Both were useful, but the shape says "exactly". If longer answers keep appearing in real use, I'll tighten "Use exactly this shape".
