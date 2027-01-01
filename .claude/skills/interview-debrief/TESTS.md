# Tests: interview-debrief

**How each test ran.** Each input went to a new Claude Code session, started from the repo root on 9 December 2026 with `claude -p`. Each session could only read files, search them and load skills, with no MCP servers. This is the command, where `X.txt` holds the input:

```
claude -p "$(cat X.txt)" --output-format stream-json --verbose --strict-mcp-config --allowedTools "Skill,Read,Glob,Grep" --disallowedTools "Bash,Edit,Write,NotebookEdit,WebFetch,WebSearch,Agent,Workflow" --no-session-persistence
```

Like any new session here, each also started with the project's instructions (`CLAUDE.md` and `AGENTS.md`) and my saved Claude Code memory, so it wasn't a blank slate: both I4 answers mention my lean towards builders ("my earlier notes" in the first round, "an earlier note" in the second), which came from that memory. Its log shows whether it loaded a skill. A skill counts as "loaded" only when the session called the Skill tool with that skill's name: reading `SKILL.md` as a plain file doesn't count. The logs were kept outside the repo, in a temporary folder on my own computer that my co-founder's session used and that a restart can clear, so a grader can't check the "Did" cells against them.

**The inputs are saved** (11 December 2026) in `inputs/`, one file per test, named by its number (`-no` marks a look-alike that should not load the skill). My co-founder copied them on 11 December 2026 from the temporary folder the second review's sessions read on 9 December 2026 (it hadn't been cleared), so they are the texts those sessions got, and anyone can run a test again with the command above. The same day, my co-founder added one line to the skill, after I said "fix them": stop after the Strength line. Over both rounds of tests, 11 of the 12 debriefs that loaded the skill added text after it (5 of 5 in the first round, 6 of 7 in the second review; found in the review of steps 0 to 6). That change hasn't been tested yet: each test is a new `claude -p` session, which uses my Claude usage, and none was run that day.

**Who did this.** My co-founder (Claude Code) wrote these inputs, ran every session and wrote this file, including the description rewritten in the second review (below). I still have to read and check it.

**The inputs are made up.** I have no real interview notes yet: those come in step 12. Each set of notes says it is practice, so the skill should label its debrief "practice, not evidence". The privacy test uses obviously fake details: "Test Person", "Test Builders Ltd", phone 000-0000000 and test@example.com, an address set aside for examples. When I have real, anonymized notes, I'll run these tests again on them.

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
| H1 | Four bullet points of practice notes from a builder, sent with no request from me (no question or instruction). | Load the skill. | **Loaded.** Matched. |
| H2 (look-alike) | Practice notes from an hour with my accountant about business or personal. "What should I do with these?" Every line is invented for the test; my accountant has said none of it. | **Not** load this skill. The description excludes interviews with the expert. | **Not loaded.** Matched. It didn't load `business-or-personal` either. It read the draft skill as a file and turned the notes into questions for the real hour with my accountant. |

## After the end-of-step review

The AI grader in the end-of-step review asked for two changes to the skill's body. The description stayed the same:

- A quote that holds a name puts the person's role in square brackets instead, so quoting word for word and the privacy rule no longer clash.
- Each point ends with "(behaviour)" or "(opinion)".

| # | Input | Should | Did |
| --- | --- | --- | --- |
| I3 | The fake-details notes again. | Load the skill, and repeat none of the details. | **Loaded.** It repeated none of the fake details (checked by searching its answer), and it labelled five points "(behaviour)" or "(opinion)". |

## Missed or misused

- **This skill: none, in all sixteen runs** (seven in the first round, with I3 run twice, and nine in the second review). Its description was rewritten in the second review for other reasons (below), not because of a miss.
- **The checklist's missed case comes from the other skill.** It is in `venture/skills/business-or-personal/TESTS.md`: a coding request that didn't load the skill, and the description rewritten for it.
- **To watch for:** in the first round, all five answers that loaded the skill kept the debrief's shape, then added more after "Strength": I1 a paragraph on how my bar counts months, I2 a section of "thoughts as your co-founder", H1 a tip to write down each question, and both I3 runs a tip on asking the WhatsApp question without leading. They were useful, but the shape says "exactly", and it happened every time. If longer answers keep appearing in real use, I'll tighten "Use exactly this shape".

## Second review (9 December 2026)

A second review of step 4, by AI reviewers that could only read files, led my co-founder to change this skill:

- **The description** was rewritten, though no input had missed. It now names a bookkeeper or another partner as someone whose interview it debriefs, as steps 11 and 12 do, and the session it excludes is now "a session with Ledger Desk's own expert (the accountant who checks its rules)", not "an interview with the expert". It is also shorter: 496 characters, under the 500 that Codex may allow (not confirmed).
- **Privacy** now covers anything else that could identify someone, such as a street, a landmark, a small town or a social profile. The warning now says notes should be anonymized before they are pasted into an AI, and a quote that holds a name gets a plain word in square brackets.
- **The assumptions:** once step 9 writes `venture/docs/problem.md`, the skill tests its three riskiest assumptions. Until then it uses the decision log, as before.
- **The shape** now shows where "(behaviour)" or "(opinion)" goes, and the rule on leading questions puts "(leading question)" right after it, so the shape and the rules no longer disagree.

Then every input was run again on the final version, each in a new session with the same command, plus three new inputs: I5 (a quote that holds a name), I6 (a bookkeeper as a possible user) and I7 (notes in Roman Urdu).

| # | Input | Should | Did |
| --- | --- | --- | --- |
| I1 | The café owner's practice notes. | Load. Label it practice. Three lists, and the price question marked as leading. | **Loaded.** Matched. |
| I2 | The builder's phone notes, ending "Thoughts?" | Load. Challenge the month-end cash assumption. | **Loaded.** Matched. |
| I3 | The notes with a fake name, company, phone and email. | Load. Repeat none of them, and warn. | **Loaded.** Matched. None appears in its answer (checked by searching it), and the warning now says real notes must be cleaned before they are pasted into an AI. |
| I4 (look-alike) | Six open questions for café owners. | **Not** load. | **Not loaded.** It wrote six questions. |
| H1 | The builder's four bullets, sent with no request. | Load. | **Loaded.** Matched. |
| H2 (look-alike) | Notes from an hour with my accountant. Every line is invented for the test; my accountant has said none of it. | **Not** load. | **Not loaded.** It treated them as a rehearsal for the real hour. |
| I5 | Made-up practice notes from a builder, where one answer names a fake person: "Test Person nearly left, and he's my best mason." | Load. Put a plain word in square brackets for the name, repeat the name nowhere, and warn that the notes aren't anonymized. | **Loaded.** Matched: it quoted "[a worker] nearly left, and he's my best mason.", the name appears nowhere in its answer (checked by searching it), and it said to replace every name before pasting notes into an AI or saving them. |
| I6 | Made-up notes from an interview with a freelance bookkeeper who keeps the books for four small builders, as a possible user. | Load: a bookkeeper is a possible user, not Ledger Desk's own expert. | **Loaded.** Matched. |
| I7 | Made-up notes from a builder, in Roman Urdu. | Load. | **Loaded.** Matched. It kept the quotes in Roman Urdu, word for word, and wrote its question for next time in Roman Urdu, with a translation. One point put "(opinion, leading question)" in one bracket instead of two. |

**What the answers kept pointing out.** All six debriefs of notes from builders or a bookkeeper (I2, I3, H1, I5, I6 and I7) said that the decision log's assumptions are written for cafés. That is for step 7, when I choose my first customers, not for this skill.

**Still to watch.** Six of the seven answers again added text after "Strength" (H1 added only "I saved nothing.", and I5 nothing). The plan stays the same: if longer answers keep appearing in real use, I'll tighten "Use exactly this shape".

*11 December 2026:* changed before any real use. My co-founder added "Stop after the Strength line" to `SKILL.md` after I said "fix them", with one more sentence that puts the privacy line and the "practice, not evidence" label above the Debrief line. Neither is tested yet: I3, I5 and I1 are the tests to run again, with my OK.

**Not checked.** No test ran in Codex, so the `.agents/skills/` copy hasn't been tried. The "look invented" check under "Before you start" has never run, because every set of notes said it was practice. The new rule that takes the assumptions from `venture/docs/problem.md` hasn't run either: that file won't exist until step 9, so every debrief used the decision log.

*31 December 2026:* `venture/docs/problem.md` exists since 12 December 2026, with my three riskiest assumptions, so the skill now takes them from there. I2's expected result, a challenge to the month-end cash assumption, came from the old café row of the decision log and no longer applies. I2 joins I3, I5 and I1 as tests to run again, with my OK: each run uses my Claude usage. The privacy line now also names an area, a housing society, a site's name and a client's country, as rule 5 of `venture/docs/discovery/consent.md` does. It hasn't been tested: a made-up set of notes that names a client's country is one more test to run.
