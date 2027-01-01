// The style of Ledger Desk's pages, served at /app/style.css (spec.md, sections 13.5 and 13.6). My
// co-founder's draft of 28 December 2026, in the review desk's own look
// (../prototype/review-desk/src/screens/styles/tokens.css): "pink means ask". Kept here as text, so it
// holds no backtick and no dollar-brace.
export const STYLE = String.raw`/*
  Ledger Desk's pages: the builder's (/app) and our reviewer's (/review), and step 21's two, which ask
  whether an AI app may connect (/app/connect) and take a receipt sent through a link (/app/receipt).
  Six colours, each with one job, as on the review desk:
    Slab       the ground                                    #E2E4DF
    Slip       paper: messages, panels, boxes to type in     #FBFBF7
    Ink        everything Ledger Desk says, and the buttons  #17233A
    Graphite   second-rank words and hairlines               #5A6475
    Ballpoint  a person's own writing, and nothing else      #2340C8
    Pink       an open question, and nothing else            #FF5A9D
  Pink always has Ink words and a dashed Ink border, so it reads without colour too.
  No font file is loaded: the device's own fonts cover the script a builder writes in.
*/

:root {
  color-scheme: light;
  --slab: #E2E4DF;
  --slip: #FBFBF7;
  --ink: #17233A;
  --graphite: #5A6475;
  --ballpoint: #2340C8;
  --pink: #FF5A9D;
  --hairline: rgba(90, 100, 117, 0.35);
  --perforation: rgba(23, 35, 58, 0.4);

  --font-display: "Arial Narrow", "Roboto Condensed", "Helvetica Neue", system-ui, sans-serif;
  --font-body: system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", Arial, sans-serif;
  --font-data: ui-monospace, "SF Mono", "Cascadia Mono", "Roboto Mono", Menlo, Consolas, monospace;

  --space-1: 0.25rem;
  --space-2: 0.5rem;
  --space-3: 0.75rem;
  --space-4: 1rem;
  --space-5: 1.5rem;
  --space-6: 2rem;
  --space-7: 3rem;

  --radius: 4px;
  --target: 2.75rem;
  --card-max: 30rem;
  --motion-drain: 240ms;
  --motion-ease: cubic-bezier(0.2, 0, 0, 1);
}

*,
*::before,
*::after {
  box-sizing: border-box;
}

html {
  -webkit-text-size-adjust: 100%;
}

body {
  margin: 0;
  background: var(--slab);
  color: var(--ink);
  font-family: var(--font-body);
  font-size: 1rem;
  line-height: 1.5;
}

h1, h2, p, ol, ul, dl, dd, fieldset {
  margin: 0;
}

ol, ul {
  padding: 0;
  list-style: none;
}

fieldset {
  min-width: 0;
  padding: 0;
  border: 0;
}

button, input, select, textarea {
  font: inherit;
}

img {
  display: block;
  max-width: 100%;
}

[hidden] {
  display: none !important;
}

/* A 3px Ink ring on everything that takes the keyboard, never pink. */
:focus-visible {
  outline: 3px solid var(--ink);
  outline-offset: 2px;
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}

/* ------------------------------------------------------------------ the page */

.shell {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
}

.bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2) var(--space-4);
  padding: var(--space-3) var(--space-4);
  border-bottom: 1px solid var(--hairline);
  background: var(--slip);
}

.bar__brand {
  font-family: var(--font-display);
  font-size: 1.5rem;
  font-stretch: condensed;
  font-weight: 700;
  line-height: 1;
}

.bar__who {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-1) var(--space-3);
  color: var(--graphite);
  font-size: 0.875rem;
}

.bar__company {
  color: var(--ink);
  font-weight: 600;
}

.page {
  flex: 1;
  width: 100%;
  max-width: 72rem;
  margin: 0 auto;
  padding: var(--space-5) var(--space-4) var(--space-7);
}

.page:focus {
  outline: none;
}

.foot {
  padding: var(--space-4);
  border-top: 1px solid var(--hairline);
  color: var(--graphite);
  font-size: 0.8125rem;
  text-align: center;
}

.stack > * + * {
  margin-top: var(--space-3);
}

.quiet {
  color: var(--graphite);
}

.data {
  font-family: var(--font-data);
  font-size: 0.9em;
}

/* A small mark: a role, a kind of file. */
.tag {
  display: inline-block;
  padding: 0 0.375rem;
  border: 1px solid var(--ink);
  border-radius: 2px;
  color: var(--ink);
  font-family: var(--font-data);
  font-size: 0.75rem;
  line-height: 1.5;
}

/* ------------------------------------------------------------------ cards: sign-in, invitations, the review page */

.card {
  display: grid;
  gap: var(--space-4);
  width: 100%;
  max-width: var(--card-max);
  margin: 0 auto;
  padding: var(--space-5) var(--space-4);
  border: 1px solid var(--hairline);
  border-radius: var(--radius);
  background: var(--slip);
}

.card + .card {
  margin-top: var(--space-4);
}

.card__title {
  font-family: var(--font-display);
  font-size: 2.25rem;
  font-stretch: condensed;
  font-weight: 700;
  line-height: 1.05;
}

.card__lead {
  font-size: 1.0625rem;
}

.invite {
  display: grid;
  gap: var(--space-2);
  padding-top: var(--space-3);
  border-top: 2px dashed var(--perforation);
}

/* ------------------------------------------------------------------ boxes to type in, and buttons */

.field {
  display: grid;
  gap: var(--space-1);
}

.field__label {
  font-size: 0.8125rem;
  font-weight: 600;
}

.field__hint {
  color: var(--graphite);
  font-size: 0.8125rem;
}

/* What a person types is Ballpoint, at 16px, so a phone doesn't zoom in. */
.input {
  width: 100%;
  min-height: var(--target);
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--ink);
  border-radius: var(--radius);
  background: var(--slip);
  color: var(--ballpoint);
  font-size: 1rem;
}

textarea.input {
  min-height: 4.5rem;
  line-height: 1.4;
  resize: vertical;
}

select.input {
  color: var(--ink);
}

.input--code {
  font-family: var(--font-data);
  font-size: 1.75rem;
  letter-spacing: 0.4em;
  text-align: center;
}

.note {
  min-height: 1.5em;
  font-size: 0.9375rem;
}

.note:empty {
  min-height: 0;
}

/* Something went wrong: Ink, bold, with a bar, since red isn't one of the six. */
.note--bad {
  padding: var(--space-2) var(--space-3);
  border-left: 4px solid var(--ink);
  background: var(--slab);
  font-weight: 600;
}

.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  min-height: var(--target);
  padding: var(--space-2) var(--space-4);
  border: 1px solid var(--ink);
  border-radius: var(--radius);
  background: var(--slip);
  color: var(--ink);
  font-weight: 600;
  line-height: 1.2;
  text-align: center;
  text-decoration: none;
  cursor: pointer;
}

.btn:hover {
  background: var(--slab);
}

.btn--main {
  background: var(--ink);
  color: var(--slip);
}

.btn--main:hover {
  background: #26344F;
}

.btn--wide {
  width: 100%;
  justify-content: flex-start;
}

.btn--bare {
  min-height: 2rem;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font-weight: 400;
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.btn--bare:hover {
  background: none;
}

.btn:disabled {
  border-style: dashed;
  cursor: progress;
}

.btn-row {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

/* A file picker that looks like a button: the input sits inside the label, out of sight. */
.file-btn:focus-within {
  outline: 3px solid var(--ink);
  outline-offset: 2px;
}

/* ------------------------------------------------------------------ the week desk */

.desk {
  display: grid;
  gap: var(--space-5);
}

.desk__main {
  min-width: 0;
}

.weekbar {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-3);
}

.weekbar__title {
  font-family: var(--font-display);
  font-size: 2.5rem;
  font-stretch: condensed;
  font-weight: 700;
  line-height: 1;
}

.weekbar__title .data {
  font-size: 0.85em;
  letter-spacing: -0.02em;
}

.weekbar__open {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: var(--space-2);
}

.weekbar__open .input {
  width: 12rem;
  font-family: var(--font-data);
}

.state {
  margin-top: var(--space-4);
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--hairline);
  border-radius: var(--radius);
  background: var(--slip);
}

/* The conversation: Ledger Desk's words on paper, a person's in Ballpoint on the right. */
.thread {
  display: grid;
  gap: var(--space-3);
  margin-top: var(--space-5);
}

.msg {
  display: grid;
  gap: var(--space-1);
  width: fit-content;
  max-width: min(100%, 36rem);
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--hairline);
  border-radius: var(--radius);
  background: var(--slip);
}

.msg__who {
  color: var(--graphite);
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.msg--person {
  justify-self: end;
}

.msg--person .msg__words {
  color: var(--ballpoint);
  font-size: 1.0625rem;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.msg--asks {
  width: 100%;
  max-width: 40rem;
  padding: var(--space-3);
  border: 0;
  background: none;
}

.msg__ref,
.msg__status {
  color: var(--graphite);
  font-size: 0.8125rem;
}

.msg__photo {
  max-height: 15rem;
  border: 1px solid var(--hairline);
  border-radius: 2px;
}

/*
  The one loud thing on the page: what Ledger Desk doesn't know. A blank on a form, square, pink,
  with a dashed Ink border and a large "?". When the builder's answer is kept, the pink wipes off,
  left to right, and the question leaves the list.
*/
.asks {
  display: grid;
  gap: var(--space-3);
  margin-top: var(--space-2);
}

.ask {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: start;
  gap: var(--space-1) var(--space-3);
  padding: var(--space-3) var(--space-4);
  border: 2px dashed var(--ink);
  border-radius: 0;
  background: var(--pink) linear-gradient(var(--slip), var(--slip)) no-repeat left top / 0% 100%;
  color: var(--ink);
  transition: background-size var(--motion-drain) var(--motion-ease);
}

.ask__q {
  grid-row: 1 / span 4;
  font-family: var(--font-display);
  font-size: 3.25rem;
  font-stretch: condensed;
  font-weight: 700;
  line-height: 0.8;
}

.ask__where {
  font-family: var(--font-data);
  font-size: 0.8125rem;
  font-weight: 600;
}

.ask__what {
  font-size: 0.9375rem;
  font-weight: 600;
  overflow-wrap: anywhere;
}

.ask__words {
  font-size: 1.1875rem;
  font-weight: 600;
  line-height: 1.25;
}

.ask__why {
  font-size: 0.875rem;
}

.ask__actions {
  grid-column: 2;
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-top: var(--space-2);
}

.ask.is-answering {
  outline: 3px solid var(--ink);
  outline-offset: 3px;
}

.ask--settled {
  background-size: 100% 100%;
}

/* Where the builder writes. */
.composer {
  display: grid;
  gap: var(--space-2);
  margin-top: var(--space-5);
  padding: var(--space-3);
  border: 1px solid var(--ink);
  border-radius: var(--radius);
  background: var(--slip);
}

.composer__answering {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-1) var(--space-3);
  padding: var(--space-1) var(--space-2);
  border: 1px dashed var(--ink);
  background: var(--pink);
  font-size: 0.875rem;
  font-weight: 600;
}

.composer__photo {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2) var(--space-3);
}

.composer__thumb {
  width: 4rem;
  height: 4rem;
  border: 1px solid var(--hairline);
  object-fit: cover;
}

.composer__name {
  overflow-wrap: anywhere;
}

.composer__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}

/* The panels beside the conversation: this week, approvals, people. */
.panel {
  display: grid;
  gap: var(--space-3);
  padding: var(--space-4);
  border: 1px solid var(--hairline);
  border-radius: var(--radius);
  background: var(--slip);
}

.panel + .panel {
  margin-top: var(--space-4);
}

.panel__title {
  font-size: 0.8125rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.panel__part {
  padding-top: var(--space-3);
  border-top: 2px dashed var(--perforation);
}

.facts {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  gap: var(--space-1) var(--space-3);
  font-size: 0.9375rem;
}

.facts dt {
  color: var(--graphite);
}

.facts dd {
  font-weight: 600;
  overflow-wrap: anywhere;
}

.confirm {
  display: grid;
  gap: var(--space-2);
  padding: var(--space-3);
  border: 2px solid var(--ink);
  border-radius: var(--radius);
}

.approval {
  display: grid;
  gap: var(--space-2);
}

/* Our reviewer's two choices: large rows to press, the same size, neither chosen in advance. */
.choices {
  display: grid;
  gap: var(--space-2);
}

.choice {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-height: 3.5rem;
  padding: var(--space-2) var(--space-4);
  border: 1px solid var(--ink);
  border-radius: var(--radius);
  background: var(--slip);
  font-size: 1.125rem;
  cursor: pointer;
}

.choice:has(input:checked) {
  box-shadow: inset 0 0 0 2px var(--ink);
  font-weight: 600;
}

.choice input {
  width: 1.25rem;
  height: 1.25rem;
  margin: 0;
  accent-color: var(--ink);
}

/* From 64rem, the panels sit beside the conversation and stay in view. */
@media (min-width: 64rem) {
  .desk {
    grid-template-columns: minmax(0, 1fr) 21rem;
    align-items: start;
  }

  .desk__side {
    position: sticky;
    top: var(--space-4);
  }
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    transition: none !important;
    animation: none !important;
  }
}

/* A choice that waits for something else first. */
.is-off { opacity: 0.55; cursor: not-allowed; }
`;
