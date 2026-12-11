# The golden set

`cases.jsonl` holds the twenty bank lines the worker is measured on, one case per line. Everything in them is made up: there is no real business, supplier, client or person.

Each case has:

- `id`: `c01` to `c15` for common cases, `a01` to `a03` for awkward ones, `x01` and `x02` for the two that would be costly to get wrong;
- `kind`: `common`, `awkward` or `costly`;
- `held_out`: `true` for five cases (`c04`, `c09`, `c13`, `a03`, `x02`). Nobody looks at the worker's answers on these while improving it, so their score stays honest. `npm run eval` leaves them out, and `npm run eval:held-out` runs only them;
- `bank_line`: the only part the worker sees;
- `about`: the made-up story behind the line, for whoever writes the right answer. The worker never sees it;
- `expected`: **the right answer, which my expert and I write ourselves.** Claude never fills it in.
- `unsure` (optional): `true` when I wasn't sure of my answer. My accountant checks these first.

**Where the answers stand (10 December 2026):** I wrote all 20 myself, after learning the options with a practice accountant in ChatGPT that explained each line but never named the right code. Claude only copied them in. My accountant hasn't checked them yet, and five are marked unsure (`c11`, `c13`, `a01`, `x01`, `x02`). Until they are checked, the score measures the worker against my answers, not an accountant's.

## How to fill in `expected`

Write one of these codes, from the made-up builder's chart of accounts in `src/tool.ts`, or `NONE`:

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
| `NONE` | No category in this chart fits. The worker should say so instead of picking one |

The chart is Claude's practice draft. No accountant has checked it. If a case shows the chart is missing a category, write `NONE` and note it in `step-06-measure-an-ai-worker/NOTES.md`; don't change the chart until the eval has run once, so the first score measures the worker as step 2 left it.

The eval refuses to run while any `expected` is empty, so nobody sees the worker's answers before the right ones are written down.

## How the worker's answer is checked

- **Category, by code** (`eval/assert-category.ts`): the worker answers in plain words, so its choice is the first category its answer names, by code or by name. Saying that no category fits (for example "none of the existing ones fit") counts as naming `NONE`, so an answer that says so before any code is `NONE`, even if it names codes later to explain why they don't fit. An answer that names no category at all is `NONE` too. (Fixed on 10 December 2026, after the first run misread one answer that clearly said none fit.) A run that gave no answer (refused, cut off, or stopped by a cap) always fails.
- **Reason, by a judge model** (`llm-rubric` in `promptfooconfig.yaml`): sound, weak or wrong. The judge sees the bank line, the chart and the worker's answer, never the right answer and never `about`. Weak still passes for now.
