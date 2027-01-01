# Session template

Every AI session on the product starts from files, not from a long chat. At the start, copy the block below to the end of [log.md](log.md) and fill in the first part. At the end, fill in the rest. In "Read first", paths start from the repo root. In "What changed", a path that doesn't start with `venture/` starts from `venture/product/`.

```markdown
## <date>: <one-line goal>

**Tool:** Claude Code or Codex. **Step:** <step number, or none>

**Read first, in this order:**
1. venture/CLAUDE.md, then venture/product/CLAUDE.md
2. venture/docs/scope.md
3. venture/product/docs/architecture.md
4. venture/product/spec.md
5. The last three entries of this log
6. For a step: its README.md and my NOTES.md for it

**Goal:** one sentence: what this session changes.

**Done when:** one yes-or-no sentence. A task is done only when `npm test` and `npm run typecheck` pass.

**Out of bounds this session:** anything the scope says waits, and anything else I name here.

**The plan:** what the AI will change, file by file, and how it will be tested. The AI writes it before it changes any code, and waits until I approve it.

### At the end

- **Done when met?** Yes or no, and why.
- **What changed:** the files.
- **Decisions:** each one, with its row in venture/docs/decision-log.md.
- **Assumptions not yet checked:** each one.
- **Tests:** what `npm test` and `npm run typecheck` said.
- **Scope or architecture touched?** If yes, the decision-log row that allowed it.
- **Left open for next time:** what's next.
```
