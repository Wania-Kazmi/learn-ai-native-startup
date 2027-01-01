# The golden set

`cases.jsonl` holds the twenty bank lines the worker is measured on, one case per line. Everything in them is made up: there is no real business, supplier, client or person.

Each case has:

- `id`: `c01` to `c15` for common cases, `a01` to `a03` for awkward ones, `x01` and `x02` for the two that would be costly to get wrong;
- `kind`: `common`, `awkward` or `costly`;
- `held_out`: `true` for five cases (`c04`, `c09`, `c13`, `a03`, `x02`). Nobody looks at the worker's answers on these while improving it, so their score stays honest. `npm run eval` leaves them out, and `npm run eval:held-out` runs only them. These five were read on 10 and 11 December 2026, so since then `npm run eval:held-out` refuses to run them, until I answer the new lines in `held-out-2-draft.md` and decide what happens to these. That run prints only its counts: while improving the worker, don't open `results/held-out.json`, or that run in `npm run view`. Since 31 December 2026 the report lists the answers, failures and costs of these five, because they were already read; new held-out lines stay hidden;
- `bank_line`: the only part the worker sees;
- `about`: the made-up story behind the line, for whoever writes the right answer. The worker never sees it;
- `expected`: **the right answer, which I write myself; my accountant is to check every one.** Claude never fills it in.
- `unsure` (optional): `true` when I wasn't sure of my answer. My accountant is to check these first.

**Where the answers stand (10 December 2026):** I wrote all 20 myself, after learning the options with a practice accountant in ChatGPT that explained each line. Claude only copied them in. My accountant hasn't checked them yet, and five are marked unsure (`c11`, `c13`, `a01`, `x01`, `x02`). Until they are checked, the score measures the worker against my answers, not an accountant's.

**Correction (11 December 2026):** the paragraph above used to say that the practice accountant never named the right code. That was wrong. Once, a question Claude suggested to me about an owner's transfer was too close to golden line 19 (`x01`), and the practice accountant's answer named a code for it. I still chose every answer myself. Also, the practice accountant's notes (its knowledge file, `venture/docs/chatgpt-construction-accountant/knowledge.md`) were written by Claude, not by an accountant. So my answers were learned with a practice AI whose notes Claude wrote.

## How to fill in `expected`

Write one of these codes, from the made-up builder's chart of accounts in `src/tool.ts`, or `NONE` or `ASK`:

| Code | Category |
| --- | --- |
| `5010` | Materials: cement and steel |
| `5020` | Materials: bricks, sand and gravel |
| `5030` | Labour contractor payments |
| `5040` | Subcontractors |
| `5050` | Equipment hire |
| `5060` | Permits and fees |
| `6010` | Site petty cash |
| `6020` | Office and admin |
| `1210` | Advances to contractors |
| `2010` | Client advances |
| `NONE` | I can tell what the payment was, but no category in this chart fits it. The worker should say so instead of picking one |
| `ASK` | The bank line alone can't tell what the payment was, so only the owner can say (since 11 December 2026) |

**11 December 2026:** I decided that the worker may answer `NONE` (no category fits) or `ASK` (this line can't tell; ask the owner), as well as a code (`venture/docs/decision-log.md`, 2026-12-11). So a golden line may expect a code from the table above, `NONE` or `ASK`. I haven't yet marked which of the four `NONE` lines (`a01`, `a03`, `x01`, `x02`) are really `ASK`.

The chart is Claude's practice draft. No accountant has checked it. If a case shows the chart is missing a category, write `NONE` and note it in `step-06-measure-an-ai-worker/NOTES.md`; don't change the chart until the eval has run once, so the first score measures the worker as step 2 left it.

The eval refuses to run while any `expected` is empty, so nobody sees the worker's answers before the right ones are written down.

## How the worker's answer is checked

- **Category, by code** (`eval/assert-category.ts`, since 11 December 2026): the worker ends every answer with one line, such as `Category: 5010`, `Category: NONE` or `Category: ASK`, and the checker reads only that line. The line must name exactly one answer; marks around it and the category's own name beside the code are fine. An answer without it, with more after it, or with two answers on it can't be read, and it fails. If the chart has only one of the two, the checker sees the other only after "or" ("or maybe" too), "and", a comma, a semicolon, a slash or a dash. A number that isn't in the chart is read as that number, so it fails as a wrong choice. A run that gave no answer (refused, cut off, or stopped by a cap) always fails.
  - *Before 11 December 2026* the worker answered in plain words, and the checker read the first category the answer named, by code or by name, where saying that no category fits counted as `NONE` (fixed on 10 December 2026, after the first run misread one answer that clearly said none fit). The answers saved from those runs are still read that way when the report is rebuilt, except that one naming no category now fails instead of counting as `NONE`.
- **Reason, by a judge model** (`llm-rubric` in `promptfooconfig.yaml`): sound, weak or wrong, for a code, `NONE` or `ASK` alike. The judge sees the bank line, the chart and the worker's answer, never the right answer and never `about`. Weak still passes for now. So far it has never judged a reason wrong; `npm run eval:judge-check` (an API call, not run yet) gives it seven planted wrong reasons and one sound one, to see that it can. A FAIL there counts only when the judge's own reason starts with "wrong": a row the judge never graded also shows as FAIL (see the top of `judge-check.yaml`).

**New held-out lines:** the five held-out lines above have been read, so five new ones wait for my answers in `held-out-2-draft.md` (11 December 2026).
