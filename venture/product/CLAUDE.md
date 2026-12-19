# venture/product: Ledger Desk's one codebase

From step 16 on, this folder is the product: one Cloudflare Worker, built tests first. `venture/CLAUDE.md` applies here too, and wins wherever the two differ.

## Versions (don't change them without a task that says so)

- `agents` 0.35.x, `@earendil-works/pi-durable` 1.8.x and `@earendil-works/pi-ai` 1.8.x. `@earendil-works/pi-schema` and `@earendil-works/chord` 1.8.x come with them, because `agents` 0.35 needs them.
  - `agents` 0.35 is the first release that supports Pi 1.8, so they always move together.
- **Pi 1.8 changes its stored data's format the first time it opens, and there is no way back.** Never move a worker with stored conversations to another Pi version, except first on a dev branch and a dev Durable Object.
- `@openai/agents` 0.23.x, for the comparison worker only.
- The tools:
  - TypeScript in strict mode, and Node 24;
  - the Cloudflare CLI (`cf`), with `cloudflare.config.ts`;
  - Vitest in the Workers runtime (`@cloudflare/vitest-plugin`);
  - Promptfoo, for evals.

## Rules

- **Read the installed docs before you use a Pi API.** Pi Durable is experimental and changes in minor releases. Read `node_modules/@earendil-works/pi-durable/README.md` and `node_modules/agents/docs/harnesses/pi.md` first.
- **Never guess an API from memory**, Pi's or any other library's. If a name isn't in the installed docs or `.d.ts` files, it doesn't exist.
- **One Durable Object per conversation.** Create Pi's registry inside each object, never at module scope.
- **A tool with side effects saves its idempotency key with `api.memo()` before the outside call.** Only then is it replay-safe. A tool that only reads may be marked `replay: "safe"`.
- **The company comes from the conversation:** the Durable Object's name for now, and the sign-in from step 20. It never comes from a tool's input, a document or the model.
- **Money is an exact decimal with a currency.** It is added in whole paisa, never in floating point.
- **Keys**, word for word from `venture/CLAUDE.md`: Keys never go in files, prompts or chat: only in `.env`, `.env.local` and `.dev.vars` (all git-ignored) and in `cf workers secrets update`, which I run myself in a separate Terminal window, never with `!` in the chat and never with the value on the command line. Never open or print those three files, any other `.env.*` or `.dev.vars.*` file (only the committed examples, `.env.example` and `.dev.vars.example`, may be read), or the sign-in files of Neon, Wrangler, GitHub, Anthropic and Codex, `~/.ssh` and `~/.npmrc`. Leave them out of every search over a folder: search with `git grep` or ripgrep (`rg`), which skip git-ignored files, or exclude them by name.
- **Tests run with recorded model answers**, written into the test models of `src/recorded.ts`. They need no key and no network. Never put a key in a test.
- **`spec.md`, the tests in `test/`, the made-up records in `data/` and the test models in `src/recorded.ts` are mine.** Never change them to make code pass. If one looks wrong, tell me why.
- **Never write or change a right answer to the golden questions** (step 16, instruction 5): I write every one myself.
- **A task isn't done until `npm test` and `npm run typecheck` pass.**
- **Ask me first, each time,** before every command that:
  - costs money (a live model run, an eval, a judge check);
  - deploys;
  - creates a cloud resource;
  - or changes a live database.
- **Made-up data only, in `data/`.** No real builder, person or payment.

## Commands

- `npm test` runs the tests in the Workers runtime.
- `npm run typecheck` writes the Worker's types (`cf workers types`), then checks the code and the tests with TypeScript.
- You run every `cf` command for me, and I approve each one, except `cf workers secrets update`: I run that one myself, in a separate Terminal window, never with `!` in the chat and never with the value on the command line.
