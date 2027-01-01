// The Start screen: the front door of the review desk.
//
// It shows one sentence, one live example and two ways in. The example is a
// real payment of the sample week. The core works it out twice: once with its
// paper on the desk, and once with the paper taken away. Nothing in the
// example is a fixed picture, and no number on this screen is typed in.
//
// This file only draws and sends. It decides nothing about a payment.
import { importBankCsv } from "../../core/import.ts";
import type { BankExport, DeskResult, Evidence, FieldName, ImportResult, Payment, WeekInput } from "../../core/types.ts";
import { SAMPLE_PROFILE } from "../../sample/profile.ts";
import { loadSampleWeek, SAMPLE_BANK_CSV } from "../../sample/week.ts";
import { amountWords, evidenceTag, formatMoney, longDay, shortDay, tag } from "../format.ts";
import { cx, h, type Child } from "../h.ts";
import { startExample, type Example } from "../models.ts";
import { button, draftMark, linkButton, mark, markOf, statusLine, tagFor, trio, type Ctx } from "../parts.ts";
import { go } from "../router.ts";
import { builderStart, deskAsks, deskFilled, filesReport, paperOnDesk, WORDS } from "../words.ts";

// ---------------------------------------------------------------- words that words.ts does not have yet
//
// Every other word on this screen comes from words.ts. These few are missing
// there, so they are written here once, with a name, and can be moved later.

/** The word of the headline that stands in the pink blank. It must be a word of WORDS.start.headline. */
const ASK_WORD = "asks";
/** The name of the example card, for a screen reader. */
const EXAMPLE_LABEL = "One payment from the sample week";
/** The builder's name shown when a visitor opens their own bank file. */
const OWN_BUILDER_NAME = "Your files";
const SAMPLE_FILE_LINK = "Download the sample bank file";
const SAMPLE_FILE_HINT = "Change one figure in it and load it here to see what the desk does.";

/** A number with the right form of its word: "1 house", "3 houses". */
const count = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;

/** "A made-up builder with 3 houses: 20 bank lines, 14 photos of receipts and 9 messages." */
const sampleSentence = (houses: number, lines: number, receipts: number, messages: number): string =>
  `A made-up builder with ${count(houses, "house", "houses")}: ${count(lines, "bank line", "bank lines")}, ${count(receipts, "photo of a receipt", "photos of receipts")} and ${count(messages, "message", "messages")}.`;

/** "3 Nov 2026 to 9 Nov 2026". Both days arrive already written. */
const dayRange = (first: string, last: string): string => (first === last ? first : `${first} to ${last}`);

// ---------------------------------------------------------------- fixed things that are not words

const FIELDS: FieldName[] = ["for", "site", "category"];
/** The payment of the sample week that the example shows: all three of its fields rest on one paper. */
const EXAMPLE_LINE_ID = "L15";
/** "Open" goes to the first bank line of the week. */
const FIRST_LINE = 1;
/** The name the sample bank file gets when a visitor downloads it. */
const SAMPLE_FILE_NAME = "sample-bank-export.csv";
/** The sample bank file as a link the browser can save. Nothing is fetched from a server. */
const SAMPLE_FILE_URL = `data:text/csv;charset=utf-8,${encodeURIComponent(SAMPLE_BANK_CSV)}`;

// The sample week is loaded once, when the page starts. The example is worked
// out from it by the real core, also once.
const SAMPLE: WeekInput = loadSampleWeek();
const EXAMPLE: Example | undefined = startExample(SAMPLE, EXAMPLE_LINE_ID);

// ---------------------------------------------------------------- the visitor's own bank file

type DateOrder = "DMY" | "MDY";

/** A bank file the visitor chose, and what the import said about it. */
interface Pending {
  fileName: string;
  /** The text of the file. It is kept in this page's memory only, to read it again with an order for day and month. */
  text: string;
  result: ImportResult;
  /** True when the file was refused because it does not show if the day or the month comes first. */
  askOrder: boolean;
}

// The page is drawn again from nothing after every change, so the file that
// was read is kept here and not in a page element. It is never saved or sent.
let pending: Pending | null = null;

/**
 * Is the first problem the order of day and month? We do not read the words of
 * the problem to find out. We ask the import again with an order: if the first
 * problem is then gone, the order was the problem.
 */
function orderIsTheProblem(fileName: string, text: string, result: ImportResult): boolean {
  if (result.ok) return false;
  const first = result.problems[0];
  if (!first || first.field !== "date") return false;
  const again = importBankCsv(text, { fileName, dateOrder: "DMY" });
  return again.ok || again.problems[0]?.problem !== first.problem;
}

function readBank(fileName: string, text: string, order: DateOrder | null): Pending {
  const result = importBankCsv(text, order ? { fileName, dateOrder: order } : { fileName });
  return { fileName, text, result, askOrder: order === null && orderIsTheProblem(fileName, text, result) };
}

/** The week a visitor opens from their own bank file: the sample builder's setup, the file's lines, and no papers or messages. */
function ownWeek(bank: BankExport): WeekInput {
  // Days are written year-month-day, so sorting the text sorts the days.
  const days = bank.lines.map((line) => line.date).sort();
  const first = days[0];
  const last = days[days.length - 1];
  return {
    profile: { ...structuredClone(SAMPLE_PROFILE), builderName: OWN_BUILDER_NAME },
    weekLabel: first && last ? dayRange(longDay(first), longDay(last)) : bank.fileName,
    bank,
    receipts: [],
    messages: [],
    photoSends: [],
    messageReadings: [],
  };
}

/** "20 of 20 rows read. Money out 570,650.00. Money in 655,000.00. 0 photos. 0 messages in this week." */
function reportOf(week: WeekInput): string {
  const control = week.bank.control;
  return filesReport(week.bank.lines.length, control.count, formatMoney(control.outMinor), formatMoney(control.inMinor), week.receipts.length, week.messages.length);
}

/** The sentence for the status line after a file was read. */
function importNote(file: Pending): string {
  return file.result.ok ? `${file.fileName}: ${reportOf(ownWeek(file.result.export))}` : WORDS.errors.noLinesLoaded;
}

/** The file's words, or null when they are not in UTF-8: read anyway, a payee's name would lose its letters. */
export function decodeBankFile(bytes: ArrayBuffer | Uint8Array): string | null {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return null;
  }
}

/** Reads the chosen file as text, here in the browser, and draws the page again with the result. */
async function loadBankFile(ctx: Ctx, file: File): Promise<void> {
  const refused = (problem: string): Pending => ({ fileName: file.name, text: "", askOrder: false, result: { ok: false, problems: [{ row: 0, field: "file", problem }] } });
  let next: Pending;
  try {
    const text = decodeBankFile(await file.arrayBuffer());
    next = text === null ? refused(WORDS.errors.bankFileLetters) : readBank(file.name, text, null);
  } catch {
    // The browser could not hand over the file's text at all.
    next = refused(WORDS.errors.bankFile);
  }
  pending = next;
  ctx.store.setUi({ changed: [], note: importNote(next) });
}

// ---------------------------------------------------------------- 1. the small line at the top

/** The mark (three squares for the three fields, the third a pink blank), the name, and the note about the data. */
function brandLine(): HTMLElement {
  return h(
    "p",
    { class: "topbar__meta" },
    h(
      "span",
      {},
      h("span", { class: "trio", "aria-hidden": "true" }, mark("filled", true), mark("filled", true), mark("ask", true)),
      " ",
      h("span", { class: "brand__name" }, WORDS.nav.product),
      ` · ${WORDS.nav.desk.toLowerCase()}`,
    ),
    h("span", { class: "chip" }, WORDS.tags.madeUpOnly),
  );
}

// ---------------------------------------------------------------- 2. the headline

/** "It never guesses. It asks." with the word "asks" in a pink blank, so the page shows what pink means. */
function headline(): HTMLElement {
  const words: string = WORDS.start.headline;
  const at = words.lastIndexOf(ASK_WORD);
  if (at < 0) return h("h1", { class: "headline" }, words);
  return h("h1", { class: "headline" }, words.slice(0, at), h("span", { class: "blank headline__ask" }, ASK_WORD), words.slice(at + ASK_WORD.length));
}

// ---------------------------------------------------------------- 3. the one-payment example

/** One tag for each different piece of evidence: R-12 a paper, M-03 a message, B the bank's words. */
function evidenceTags(evidence: Evidence[], result: DeskResult): HTMLElement[] {
  const seen = new Set<string>();
  const tags: HTMLElement[] = [];
  for (const piece of evidence) {
    const text = evidenceTag(piece, result);
    if (seen.has(text)) continue;
    seen.add(text);
    tags.push(tagFor(piece, result));
  }
  return tags;
}

/** One field of the example: a value with its evidence tag, or a pink blank with the question the core asks. */
function exampleField(ctx: Ctx, example: Example, payment: Payment, name: FieldName): HTMLElement {
  const field = payment[name];
  // The store lists the fields the switch just changed, so the change is shown once and not on every redraw.
  const changed = ctx.state.ui.changed.includes(`${example.lineId}.${name}`);
  const label = h("div", { class: "field__label" }, WORDS.fields[name]);

  // A question has no value anywhere: only the word "Asked" and the question itself.
  if (field.state === "question") {
    const question = example.offQuestions.find((q) => q.id === field.questionId);
    // A question that settles several fields is written once, on the first of them.
    const first = question?.settles.find((s) => s.lineId === example.lineId)?.field === name;
    return h(
      "div",
      { class: cx("field field--question switchcard__field", changed && "is-appearing") },
      label,
      h(
        "div",
        { class: "field__body" },
        h("div", { class: "field__asked" }, mark("ask"), WORDS.states.asked),
        question ? h("p", { class: first ? "field__question" : "" }, first ? question.text : "Asked with the question above.") : null,
      ),
    );
  }

  return h(
    "div",
    { class: cx("field switchcard__field", changed && "is-draining") },
    label,
    h(
      "div",
      { class: "field__body" },
      h(
        "div",
        { class: "field__value" },
        mark(markOf(field)),
        h("span", {}, field.text),
        h("span", { class: "visually-hidden" }, `${WORDS.desk.labels.basedOn}:`),
        // The tags of papers and messages do not depend on the week that is open, so this result is fine to pass.
        evidenceTags(field.evidence, ctx.state.result),
        field.draft ? draftMark() : null,
      ),
    ),
  );
}

/** The fields whose state differs between "paper on the desk" and "paper taken away", as the store names them. */
function fieldsTheSwitchChanges(example: Example): string[] {
  return FIELDS.filter((name) => example.on[name].state !== example.off[name].state).map((name) => `${example.lineId}.${name}`);
}

function exampleCard(ctx: Ctx, example: Example): HTMLElement {
  const off = ctx.state.ui.exampleOff;
  const payment = off ? example.off : example.on;
  const line = example.on.line;
  const paperTag = tag(example.receiptId);

  const flip = (): void => {
    const takeAway = !off;
    const filled = FIELDS.filter((name) => example.on[name].state === "supported").length;
    ctx.store.setUi({
      exampleOff: takeAway,
      changed: fieldsTheSwitchChanges(example),
      note: `${paperOnDesk(paperTag, !takeAway)}. ${takeAway ? deskAsks(example.offQuestions.length) : deskFilled(filled)}`,
    });
  };

  return h(
    "article",
    { class: "pane switchcard" },
    h("h2", { class: "visually-hidden" }, EXAMPLE_LABEL),
    // The bank line as the bank printed it. Nothing in it can change.
    h(
      "header",
      { class: "switchcard__line" },
      h("span", { class: "second" }, shortDay(line.date)),
      h("span", { class: "bankwords" }, line.words),
      h("span", {}, trio(payment), " ", WORDS.states.line[payment.status]),
      h("span", { class: "switchcard__amount" }, amountWords(line)),
    ),
    h(
      "div",
      { class: "fields switchcard__fields" },
      FIELDS.map((name) => exampleField(ctx, example, payment, name)),
    ),
    h(
      "div",
      { class: "switchcard__foot" },
      // A real checkbox that says it is a switch. The browser tells a screen reader if it is on or off.
      h(
        "label",
        { class: "switch" },
        h("input", { type: "checkbox", role: "switch", class: "switch__input", checked: !off, "data-focus": "example-switch", onchange: flip }),
        paperOnDesk(paperTag, true),
      ),
      off ? h("p", {}, h("strong", {}, WORDS.start.withoutPaper)) : h("p", {}, WORDS.start.takeItAway),
    ),
  );
}

// ---------------------------------------------------------------- 4a. the sample week

function sampleEntry(ctx: Ctx): HTMLElement {
  // When a visitor's own file is open, the counts still describe the sample week.
  const week = ctx.state.mode === "sample" ? ctx.state.input : SAMPLE;
  const open = linkButton(WORDS.start.openSample, { name: "desk", line: FIRST_LINE }, { kind: "main", large: true, focus: "open-sample" });
  open.addEventListener("click", (event) => {
    // The link alone is enough while the sample week is open. After a visitor's
    // own file was opened, the sample week has to be put back first.
    if (ctx.state.mode === "sample") return;
    event.preventDefault();
    ctx.store.open("sample", structuredClone(SAMPLE));
    go({ name: "desk", line: FIRST_LINE });
  });
  return h(
    "section",
    { class: "pane entry" },
    h("h2", { class: "entry__title" }, WORDS.start.sampleTitle),
    h("p", {}, sampleSentence(week.profile.sites.length, week.bank.lines.length, week.receipts.length, week.messages.length)),
    h("div", { class: "btnrow" }, open),
  );
}

// ---------------------------------------------------------------- 4b. your own files

/** What the import said about the chosen file: every problem as a sentence, or a short report and the way in. */
function importResult(ctx: Ctx, file: Pending): Child {
  if (!file.result.ok) {
    const readAgain = (order: DateOrder): void => {
      const next = readBank(file.fileName, file.text, order);
      pending = next;
      ctx.store.setUi({ changed: [], note: importNote(next) });
    };
    return [
      h(
        "div",
        { role: "alert" },
        h("p", {}, h("strong", {}, WORDS.errors.noLinesLoaded)),
        h(
          "ul",
          {},
          file.result.problems.map((problem) => h("li", {}, problem.problem)),
        ),
      ),
      // The desk does not guess day and month. The visitor says which comes first, and the same file is read again.
      file.askOrder
        ? h(
            "div",
            { class: "btnrow" },
            button(WORDS.errors.dayFirst, () => readAgain("DMY"), { focus: "order-day-first" }),
            button(WORDS.errors.monthFirst, () => readAgain("MDY"), { focus: "order-month-first" }),
          )
        : null,
    ];
  }

  const week = ownWeek(file.result.export);
  return [
    h("p", { class: "label" }, week.weekLabel),
    h("p", {}, reportOf(week)),
    h(
      "div",
      { class: "btnrow" },
      button(
        WORDS.start.openDesk,
        () => {
          ctx.store.open("own", week);
          go({ name: "desk", line: FIRST_LINE });
        },
        { focus: "open-own" },
      ),
    ),
  ];
}

function ownEntry(ctx: Ctx): HTMLElement {
  const file = pending;
  const pick = h("input", {
    class: "visually-hidden",
    type: "file",
    accept: ".csv",
    "data-focus": "pick-bank",
    "aria-label": `${WORDS.start.bankExport}: ${WORDS.start.chooseFile}`,
    onchange: (event: Event) => {
      const chosen = (event.target as HTMLInputElement).files?.[0];
      if (chosen) void loadBankFile(ctx, chosen);
    },
  });
  return h(
    "section",
    { class: "pane entry" },
    h("h2", { class: "entry__title" }, WORDS.start.ownTitle),
    h("p", {}, WORDS.start.filesStay),
    h(
      "div",
      { class: "filefield" },
      h("span", {}, h("span", { class: "label" }, WORDS.start.bankExport), file ? [" ", h("span", { class: "quote" }, file.fileName)] : null),
      h("label", { class: "btn btn--quiet filefield__pick" }, WORDS.start.chooseFile, pick),
    ),
    file ? importResult(ctx, file) : null,
    h("p", { class: "second" }, WORDS.start.aiOff),
    // The sample bank file, to save, change and load again.
    h(
      "p",
      { class: "btnrow" },
      h("a", { class: "btn btn--bare", href: SAMPLE_FILE_URL, download: SAMPLE_FILE_NAME, "data-focus": "download-sample" }, SAMPLE_FILE_LINK),
      h("span", { class: "second" }, SAMPLE_FILE_HINT),
    ),
  );
}

// ---------------------------------------------------------------- 5. the builder's own page

/** The way to the builder's page, which is made for a phone. The number of questions comes from the core. */
function builderLink(ctx: Ctx): HTMLElement {
  const questions = ctx.state.result.questions.filter((q) => q.askWho === "builder" && q.state === "open").length;
  return h(
    "div",
    { class: "btnrow" },
    h("span", { class: "label" }, WORDS.start.onAPhone),
    linkButton(builderStart(questions), { name: "answer" }, { kind: "quiet", large: true, focus: "open-builder" }),
  );
}

// ---------------------------------------------------------------- 6. the closing lines

/** What you get back, what the desk does not do, and what the word "guess" means here. */
function closing(): HTMLElement {
  return h("div", {}, h("p", {}, WORDS.start.getBack), h("p", {}, WORDS.start.doesNot), h("p", { class: "second" }, WORDS.notes.guess));
}

// ---------------------------------------------------------------- the whole screen

export function renderStart(ctx: Ctx): HTMLElement {
  return h(
    "div",
    { class: "shell" },
    // No top bar and no week strip here: only the small line with the mark.
    h("header", { class: "page" }, brandLine()),
    h(
      "main",
      { class: "page" },
      h(
        "div",
        { class: "start" },
        headline(),
        // If the core could not build the example, the page says in words what the desk does.
        EXAMPLE ? exampleCard(ctx, EXAMPLE) : h("p", {}, WORDS.start.what),
        h("div", { class: "entries" }, sampleEntry(ctx), ownEntry(ctx)),
        builderLink(ctx),
        closing(),
      ),
    ),
    statusLine(ctx),
  );
}
