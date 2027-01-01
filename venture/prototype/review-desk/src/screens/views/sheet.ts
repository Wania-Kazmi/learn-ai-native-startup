// The Send screen: the proof first, then the download, then the two tabs
// exactly as the spreadsheet file has them. When any hard check fails, the
// download button is not drawn at all: the stop bar takes its place.
import { formatMoney } from "../../core/money.ts";
import type { CellValue, SheetSpec } from "../../core/xlsx.ts";
import { cx, h, type Child } from "../h.ts";
import { refusedActions, sheetModel, type Break } from "../models.ts";
import { button, mark, statusLine, stopBar, topbar, type Ctx } from "../parts.ts";
import { WORDS, allLinesOnFirstTab, fileNote, lookedAtOf, stillWaiting } from "../words.ts";

/** Which tab of the preview is open. */
let tab: 0 | 1 = 0;

const BREAKS: { id: Exclude<Break, null>; label: string; done: string }[] = [
  { id: "remove_line", label: WORDS.sheet.breakIt.removeLine, done: WORDS.sheet.breakIt.removed },
  { id: "change_amount", label: WORDS.sheet.breakIt.changeAmount, done: WORDS.sheet.breakIt.changed },
  { id: "fill_without_evidence", label: WORDS.sheet.breakIt.fillWithNoEvidence, done: WORDS.sheet.breakIt.filled },
];

function download(bytes: Uint8Array, fileName: string): void {
  const blob = new Blob([new Uint8Array(bytes)], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** One tab, drawn from the same rows the file is written from. */
function tabTable(sheet: SheetSpec): HTMLElement {
  const money = new Set(sheet.moneyColumns ?? []);
  const bold = new Set(sheet.boldRows ?? []);
  const pink = new Set((sheet.pinkCells ?? []).map(([r, c]) => `${r},${c}`));
  const write = (value: CellValue, col: number): string => {
    if (value === null || value === "") return "";
    if (typeof value === "number") return money.has(col) ? formatMoney(Math.round(value * 100)) : String(value);
    return value;
  };
  return h(
    "div",
    { class: "scroll-x focus-inset", tabindex: "0", role: "region", "aria-label": sheet.name },
    h("div", { class: "sheet__notes" }, (sheet.preamble ?? []).filter((row) => row.length > 0).map((row, i) => h("p", { class: cx("second", i === 0 && "label") }, String(row[0] ?? "")))),
    h(
      "table",
      { class: "sheet__table" },
      h("thead", {}, h("tr", {}, sheet.header.map((name) => h("th", { class: "sheet__th", scope: "col" }, name)))),
      h(
        "tbody",
        {},
        sheet.rows.map((row, r) =>
          h(
            "tr",
            {},
            row.map((value, c) => {
              const text = write(value, c);
              const asked = pink.has(`${r},${c}`);
              return h(
                "td",
                { class: cx("sheet__cell", typeof value === "number" && "sheet__cell--num", asked && "sheet__cell--asked") },
                bold.has(r) ? h("strong", {}, text) : text,
              );
            }),
          ),
        ),
      ),
    ),
  );
}

export function renderSheet(ctx: Ctx): HTMLElement {
  const { input, actions, result, ui } = ctx.state;
  const broken = ui.broken as Break;
  const model = sheetModel(input, actions, result, broken);
  const { proof } = model;
  const failed = model.failed;
  const sheetFailed = failed.some((c) => c.id === "K11" || c.id === "K12");

  const sign = (same: boolean): HTMLElement =>
    h(
      "span",
      { class: "proof__sign", role: "cell" },
      same
        ? [h("span", { "aria-hidden": "true" }, "="), h("span", { class: "visually-hidden" }, "the same")]
        : h("span", { class: "proof__differs" }, h("span", { "aria-hidden": "true" }, "≠"), h("span", { class: "visually-hidden" }, "not the same")),
    );
  const num = (value: string, compared: boolean): HTMLElement => h("span", { class: "proof__num", role: "cell" }, compared ? h("span", { class: "compared" }, value) : value);
  const linesSame = proof.bank.lines === proof.sheet.lines && proof.missing.length === 0 && proof.doubled.length === 0;
  const outSame = proof.bank.outMinor === proof.sheet.outMinor;
  const inSame = proof.bank.inMinor === proof.sheet.inMinor;

  const proofTable = h(
    "div",
    { class: "proof", role: "table", "aria-label": "The bank export and this spreadsheet, side by side" },
    h(
      "div",
      { class: "proof__row", role: "row" },
      h("span", { class: "proof__corner", role: "columnheader" }, h("span", { class: "visually-hidden" }, "Measured from")),
      h("span", { class: "proof__th", role: "columnheader" }, WORDS.sheet.proof.lines),
      h("span", { class: "proof__th", role: "columnheader" }, WORDS.sheet.proof.moneyOut),
      h("span", { class: "proof__th", role: "columnheader" }, WORDS.sheet.proof.moneyIn),
    ),
    h("div", { class: "proof__row", role: "row" }, h("span", { class: "proof__source", role: "rowheader" }, WORDS.sheet.proof.bankExport), num(String(proof.bank.lines), false), num(formatMoney(proof.bank.outMinor), false), num(formatMoney(proof.bank.inMinor), false)),
    h(
      "div",
      { class: "proof__row", role: "row" },
      h("span", { class: "proof__source", role: "rowheader" }, WORDS.sheet.proof.thisSpreadsheet),
      num(String(proof.sheet.lines), linesSame),
      num(formatMoney(proof.sheet.outMinor), outSame),
      num(formatMoney(proof.sheet.inMinor), inSame),
    ),
    h("div", { class: "proof__row", role: "row" }, h("span", { class: "proof__corner", role: "rowheader" }, h("span", { class: "visually-hidden" }, "Compared")), sign(linesSame), sign(outSame), sign(inSame)),
  );

  const checks = h(
    "ul",
    { class: "prooflist" },
    model.checks.map((c) => h("li", { class: cx("prooflist__row", !c.passed && "prooflist__row--failed") }, mark(c.passed ? "filled" : "stop"), h("span", {}, c.title), h("span", { class: "prooflist__found" }, c.detail))),
  );
  const facts = h(
    "ul",
    { class: "prooflist" },
    h("li", { class: "prooflist__row" }, mark(result.counts.questionsOpen > 0 ? "ask" : "filled"), h("span", {}, WORDS.sheet.facts.stillWaiting), h("span", { class: "prooflist__found" }, stillWaiting(result.counts.paymentsWithQuestions, result.counts.questionsOpen))),
    h("li", { class: "prooflist__row" }, mark("looked"), h("span", {}, WORDS.sheet.facts.lookedAt), h("span", { class: "prooflist__found" }, lookedAtOf(result.counts.lookedAt, result.counts.lines))),
  );

  let handOver: Child;
  if (failed.length === 0 && model.bytes) {
    const bytes = model.bytes;
    handOver = h(
      "div",
      { class: "download" },
      button(WORDS.sheet.download, () => {
        try {
          download(bytes, model.workbook.fileName);
          ctx.store.setUi({ note: `Downloaded ${model.workbook.fileName}.` });
        } catch {
          ctx.store.setUi({ note: WORDS.errors.downloadFailed });
        }
      }, { kind: "main", large: true, focus: "download" }),
      h("span", { class: "download__file" }, fileNote(model.workbook.fileName, 2)),
    );
  } else {
    handOver = stopBar(
      sheetFailed ? WORDS.sheet.stop : "Stop. A check failed. The spreadsheet is not ready.",
      failed.map((c) => `${c.id}: ${c.detail}`),
      broken ? h("div", { class: "btnrow" }, h("button", { type: "button", class: "btn btn--onink", "data-focus": "undo-break-bar", onclick: () => ctx.store.setUi({ broken: null, note: WORDS.sheet.breakIt.undone }) }, WORDS.sheet.breakIt.undo)) : null,
    );
  }

  const breakPanel = h(
    "section",
    { class: "pane" },
    h(
      "div",
      { class: "pane__body stack" },
      h("h2", { class: "title" }, WORDS.sheet.breakIt.title),
      h("p", {}, WORDS.sheet.breakIt.intro),
      h(
        "div",
        { class: "btnrow" },
        BREAKS.map((b) =>
          button(b.label, () => ctx.store.setUi({ broken: b.id, note: `${b.done} ${WORDS.sheet.breakIt.held}` }), { kind: broken === b.id ? "main" : "quiet", focus: `break-${b.id}` }),
        ),
        broken ? button(WORDS.sheet.breakIt.undo, () => ctx.store.setUi({ broken: null, note: WORDS.sheet.breakIt.undone }), { kind: "bare", focus: "undo-break" }) : null,
      ),
      broken ? h("p", { class: "draftline" }, `${BREAKS.find((b) => b.id === broken)?.done ?? ""} ${failed.length > 0 ? WORDS.sheet.breakIt.held : WORDS.sheet.breakIt.missed}`) : null,
    ),
  );

  // An action that could not be applied is never dropped without a word, such as an answer an older version saved.
  const refused = refusedActions(actions, result);
  const [first, second] = model.workbook.sheets;
  const questionRows = second.rows.filter((row) => /^Q\d+$/.test(String(row[0] ?? ""))).length;

  return h(
    "div",
    { class: "shell" },
    topbar(ctx),
    h(
      "main",
      { class: "page stack" },
      h("h1", { class: "title" }, WORDS.sheet.title),
      h(
        "section",
        { class: "pane" },
        h(
          "div",
          { class: "pane__body stack" },
          proofTable,
          h("p", { class: "second" }, WORDS.sheet.measuredTwice),
          h("p", { class: "label" }, "Every check must hold before the spreadsheet is offered"),
          checks,
          h("p", { class: "label" }, "Also true now. These two are facts, not conditions"),
          facts,
          refused.length > 0
            ? [h("p", { class: "label" }, WORDS.sheet.lists.rejected), h("ul", { class: "prooflist" }, refused.map((words) => h("li", { class: "prooflist__row" }, mark("ask"), h("span", {}, words)))), h("p", { class: "second" }, WORDS.sheet.listsNote)]
            : null,
          handOver,
          h("p", { class: "second" }, WORDS.notes.limits.all),
        ),
      ),
      breakPanel,
      h(
        "section",
        { class: "sheet", "aria-label": "The spreadsheet's two tabs" },
        tabTable(tab === 0 ? first : second),
        h(
          "div",
          { class: "sheet__tabs" },
          h("button", { type: "button", class: cx("sheet__tab", tab === 0 && "sheet__tab--on"), "aria-pressed": String(tab === 0), "data-focus": "tab-0", onclick: () => { tab = 0; ctx.store.setUi({}); } }, `${WORDS.sheet.tabs.checked} `, h("span", { class: "num" }, model.workbook.paymentRows)),
          h("button", { type: "button", class: cx("sheet__tab", tab === 1 && "sheet__tab--on"), "aria-pressed": String(tab === 1), "data-focus": "tab-1", onclick: () => { tab = 1; ctx.store.setUi({}); } }, `${WORDS.sheet.tabs.questions} `, h("span", { class: "num" }, questionRows)),
        ),
      ),
      h("p", { class: "second" }, allLinesOnFirstTab(result.counts.lines)),
    ),
    statusLine(ctx),
  );
}
