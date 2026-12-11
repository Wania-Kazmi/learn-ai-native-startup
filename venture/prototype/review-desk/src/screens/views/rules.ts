// The rule book, shown openly. Every rule here is read from src/core/rules.ts,
// the same data the desk runs on, so this page cannot drift from what the desk
// does. Every rule that touches bookkeeping keeps its Draft mark until a
// qualified accountant confirms it.
import {
  AMOUNT_DIFFERS,
  ANSWER_TABLES,
  BANK_WORD_ROWS,
  DATE_WINDOW_DAYS,
  FAR_DAYS,
  ITEM_TABLE,
  PERSONAL_WORDS,
  RULES,
  categoryOfItem,
  type AnswerEffect,
  type BankWordRow,
} from "../../core/rules.ts";
import type { Evidence, PaperKind } from "../../core/types.ts";
import { categoryText, siteText } from "../../core/values.ts";
import { h, type Child } from "../h.ts";
import { draftMark, plainTag, statusLine, topbar, type Ctx } from "../parts.ts";
import { WORDS } from "../words.ts";

const EVIDENCE_WORDS: Record<Evidence["kind"], string> = {
  receipt: "a paper",
  message: "a message",
  bank: "the bank's words",
  answer: "the builder's answer",
  reviewer: "a reviewer",
  follows: "follows another line",
};

const KIND_WORDS: Record<PaperKind, string> = {
  goods: "goods",
  work: "a bill for work",
  fee: "an official fee",
  hire: "equipment hire",
  money_back: "money back",
  not_a_bill: "not a bill",
};

function part(title: string, draft: boolean, ...body: Child[]): HTMLElement {
  return h(
    "section",
    { class: "pane" },
    h("div", { class: "pane__head" }, h("h2", { class: "title" }, title), draft ? draftMark() : null),
    h("div", { class: "pane__body stack" }, body),
  );
}

function table(head: string[], rows: Child[][]): HTMLElement {
  return h(
    "div",
    { class: "scroll-x", tabindex: "0", role: "region" },
    h(
      "table",
      { class: "table" },
      h("thead", {}, h("tr", {}, head.map((name) => h("th", { class: "table__th", scope: "col" }, name)))),
      h("tbody", {}, rows.map((cells) => h("tr", {}, cells.map((cell) => h("td", { class: "table__cell" }, cell))))),
    ),
  );
}

export function renderRules(ctx: Ctx): HTMLElement {
  const { profile } = ctx.state.input;
  const code = (c: string): string => categoryText({ kind: "code", code: c }, profile);
  const drafts = RULES.filter((r) => r.draft).length;

  // How many fields of the week on screen rest on each rule right now.
  const uses = (ruleId: string): number =>
    ctx.state.result.payments.reduce((n, p) => n + [p.for, p.site, p.category].filter((f) => f.state === "supported" && f.ruleIds.includes(ruleId)).length, 0);

  const bankRowSays = (row: BankWordRow): { site: Child; category: Child } => {
    if (row.kind === "cash_withdrawal") return { site: "asks what the cash was for", category: "asks what the cash was for" };
    if (row.kind === "owner_transfer") return { site: "asks the owner", category: "asks the owner" };
    if (row.kind === "refund") return { site: "follows the purchase it refunds", category: "follows the purchase it refunds" };
    if (row.kind === "client_money") return { site: "from a site name in the words", category: "asks if the work was finished" };
    if (row.personal === "phone") return { site: "asks whose phone", category: "asks whose phone" };
    return { site: row.site ? siteText(row.site, profile) : "from a site name in the words, or asks", category: row.category ? code(row.category) : "asks" };
  };

  const effectWords = (effect: AnswerEffect): string => {
    const parts: string[] = [];
    if (effect.forText) parts.push(`What for: ${effect.forText === "typed" ? "the words typed" : effect.forText}`);
    if (effect.site) parts.push(`Site: ${siteText(effect.site, profile)}`);
    if (effect.category) parts.push(`Category: ${effect.category.kind === "none" ? "None of these" : code(effect.category.code)}`);
    if (effect.becomesRefund) parts.push("then asks which purchase it refunds");
    if (effect.toReviewer) parts.push(`goes to the reviewer (${effect.toReviewer.reason})`);
    if (effect.note) parts.push(`note for the accountant: ${effect.note}`);
    if (!effect.site && !effect.toReviewer && !effect.becomesRefund) parts.push("the site is asked next if it is still open");
    return parts.join(". ") + ".";
  };

  const examples: [string, PaperKind][] = [
    ["Stainless steel sink", "goods"],
    ["Sand paper, 10 sheets", "goods"],
    ["Wiring, 38 points", "goods"],
    ["Steel bar 1/2 inch, 380 kg", "goods"],
    ["Wiring, 38 points", "work"],
  ];

  const fields = ["What for", "Site", "Category"] as const;

  return h(
    "div",
    { class: "shell" },
    topbar(ctx),
    h(
      "main",
      { class: "page stack" },
      h("h1", { class: "title" }, "The rule book"),
      h("p", {}, "Every rule here was drafted by an AI. No accountant has checked any of them yet. A rule keeps its Draft mark until a qualified accountant confirms it."),
      h("p", { class: "second" }, `${RULES.length} rules. ${drafts} of them are bookkeeping drafts. The others only say where a value came from.`),

      part("How a field gets filled", false, h("ul", {}, WORDS.rules.promises.map((p) => h("li", {}, p))), h("p", {}, h("strong", {}, WORDS.rules.guess)), h("p", {}, WORDS.rules.modelOnlyReads), h("p", {}, WORDS.rules.noneOfThese)),

      part(
        "The rules",
        false,
        fields.map((field) => [
          h("h3", { class: "label" }, field),
          table(
            ["Rule", "What it says", "It may rest on", "Status", "Fields resting on it now"],
            RULES.filter((r) => r.field === field).map((r) => [plainTag(r.id), r.words, r.allows.map((k) => EVIDENCE_WORDS[k]).join(", "), r.draft ? draftMark() : "Not a bookkeeping rule", h("span", { class: "num" }, uses(r.id))]),
          ),
        ]),
      ),

      part(
        "The bank's own words",
        true,
        h("p", {}, "A payee's name is never a row. Only these phrases, as whole words in the bank's own text, can fill a field."),
        table(
          ["Row", "Phrases", "Money", "What for", "Site", "Category"],
          BANK_WORD_ROWS.map((row) => {
            const says = bankRowSays(row);
            return [plainTag(row.id), h("span", { class: "bankwords" }, row.phrases.join(", ")), row.direction === "out" ? "out" : "in", row.forText ?? "asks", says.site, says.category];
          }),
        ),
      ),

      part(
        "What is on a paper",
        true,
        h("p", {}, "An item's name is its text before the first comma, colon or digit. It maps to a category only when that name ends with one of these phrases, the paper is of the right kind, and only one category fits."),
        table(
          ["Category", "Kind of paper", "Phrases"],
          ITEM_TABLE.map((row) => [code(row.code), row.kinds.map((k) => KIND_WORDS[k]).join(", "), row.phrases.join(", ")]),
        ),
        h("p", {}, "Worked out live by the same code the desk runs:"),
        table(
          ["Item", "Kind of paper", "Result"],
          examples.map(([text, kind]) => {
            const found = categoryOfItem(text, kind);
            return [text, KIND_WORDS[kind], found.code ? code(found.code) : found.personal ? h("span", { class: "blank blank--inline" }, "Asked: can be personal") : h("span", { class: "blank blank--inline" }, "Asked")];
          }),
        ),
        h("p", {}, `Things that can be personal, so the desk asks what they were for: ${PERSONAL_WORDS.flatMap((g) => g.phrases).join(", ")}.`),
      ),

      part(
        "What each answer does",
        true,
        ANSWER_TABLES.map((t) => [h("h3", { class: "label" }, t.title), table(["Answer", "What it fills"], t.choices.map((c) => [c.label, effectWords(c.effect)]))]),
        h("h3", { class: "label" }, "When a paper's amount differs from the payment"),
        h("ul", {}, AMOUNT_DIFFERS.map((r) => h("li", {}, r.label))),
      ),

      part(
        "Linking a paper",
        true,
        h("p", {}, `A paper's date must be at most ${DATE_WINDOW_DAYS} calendar days from the bank line. A paper dated ${DATE_WINDOW_DAYS + 1} to ${FAR_DAYS} days before is only a near miss: the desk asks.`),
        h(
          "ul",
          {},
          h("li", {}, "The amount still to pay (the balance written on the paper, or its total) must equal the bank amount exactly."),
          h("li", {}, "The name or the number must agree, and neither may differ."),
          h("li", {}, "The desk links a paper only when the fit is the only one on both sides."),
          h("li", {}, "A paper marked as paid in cash never backs a bank line."),
          h("li", {}, "A near miss or a tie is asked, never linked."),
        ),
      ),

      h("p", { class: "second" }, WORDS.start.doesNot, " ", WORDS.rules.onlyAsRight),
    ),
    statusLine(ctx),
  );
}
