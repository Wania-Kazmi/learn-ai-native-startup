// The answer card: one payment and its open question, made for a phone.
// The builder's own page (#/answer) and the live preview on the Ask screen use
// this same card, so what the reviewer sees is exactly what the builder sees.
//
// Three promises the card keeps:
//   1. No answer is chosen in advance, ranked or marked as likely.
//   2. "I am not sure" is always there, the same size as the other answers.
//   3. It shows the payment exactly as the bank printed it.
import { paperName, trusted } from "../core/readings.ts";
import type { Action, Choice, Question, ReceiptReading } from "../core/types.ts";
import { formatMoney, shortDay } from "./format.ts";
import { cx, h, type Child } from "./h.ts";
import { phoneLine, type PaymentCard } from "./models.ts";
import { strip, type Ctx } from "./parts.ts";
import { isLast } from "./store.ts";
import { WORDS } from "./words.ts";

/** The answer whose "type a few words" box is open, if any. Kept here because the page is drawn again from nothing. */
let typing: { questionId: string; choiceId: string } | null = null;
/** The last answer saved on this card, shown with "Undo". */
let lastSaved: { label: string; action: Action } | null = null;

/** A category code means nothing to a builder on a phone: "5010 Materials: cement and steel" shows as "Materials: cement and steel". */
const withoutCode = (label: string): string => label.replace(/^\d{4} /, "");

/** "House 1 (Plot 7)" shows as "House 1" with "Plot 7" beside it, in smaller words. */
function choiceLabel(choice: Choice): Child {
  const label = withoutCode(choice.label);
  const m = /^(.*) \((.*)\)$/.exec(label);
  if (choice.id.startsWith("site:") && m) return [m[1], " ", h("span", { class: "answer__also" }, m[2])];
  return label;
}

function answer(ctx: Ctx, question: Question, choice: Choice, by: "builder" | "reviewer", text?: string): void {
  const label = withoutCode(choice.label);
  const action = text === undefined
    ? { type: "answer" as const, by, questionId: question.id, choiceId: choice.id }
    : { type: "answer" as const, by, questionId: question.id, choiceId: choice.id, text };
  typing = null;
  // Remember the answer first, because sending it redraws the page.
  lastSaved = { label: text ? `${label}: ${text}` : label, action: ctx.store.numbered(action) };
  const refused = ctx.store.dispatch(action, `Saved: ${text ? `${label}, "${text}"` : label}.`);
  if (refused) lastSaved = null;
}

/** The photo of the paper a question is about, in a box of fixed shape so the page does not jump. */
function paperPhoto(ctx: Ctx, reading: ReceiptReading): HTMLElement {
  return h(
    "figure",
    { class: "photo" },
    h(
      "button",
      { type: "button", class: "photo__frame", "data-focus": `card-photo-${reading.id}`, "aria-label": `${WORDS.desk.actions.larger}: ${paperName(reading)}`, onclick: () => ctx.store.setUi({ zoom: reading.id }) },
      h("img", { src: `receipts/${reading.image}`, alt: `A picture of ${paperName(reading)} from ${trusted(reading.supplier) ?? "a supplier"}. ${WORDS.tags.madeUpSample}.`, loading: "lazy" }),
    ),
    h("figcaption", { class: "photo__caption" }, "A drawn picture, not a real paper."),
  );
}

export function answerCard(
  ctx: Ctx,
  card: PaymentCard,
  opts: { index: number; total: number; by: "builder" | "reviewer"; framed?: boolean; nav?: boolean; notSure?: boolean },
): HTMLElement {
  const { input, result, actions } = ctx.state;
  const payment = result.payments.find((p) => p.line.id === card.lineId)!;
  const question = card.questions[0]!;
  const line = payment.line;
  const papers = question.receiptIds.map((id) => input.receipts.find((r) => r.id === id)).filter((r): r is ReceiptReading => r !== undefined);
  const choices = question.choices.filter((c) => c.id !== "not_sure");
  const notSure = question.choices.find((c) => c.id === "not_sure");
  const open = typing?.questionId === question.id ? question.choices.find((c) => c.id === typing?.choiceId) : undefined;
  // "Undo" takes back this answer and nothing else, so it is offered only while the answer is the week's last action.
  const saved = lastSaved && isLast(actions, lastSaved.action) ? lastSaved : null;

  const row = (choice: Choice): HTMLElement =>
    h(
      "li",
      {},
      h(
        "button",
        {
          type: "button",
          class: "answer",
          "data-focus": `answer-${question.id}-${choice.id}`,
          onclick: () => {
            if (choice.needsText) {
              typing = { questionId: question.id, choiceId: choice.id };
              ctx.store.setUi({});
            } else {
              answer(ctx, question, choice, opts.by);
            }
          },
        },
        choiceLabel(choice),
      ),
    );

  // The box to type in, for "Something else".
  let typeBox: HTMLElement | null = null;
  if (open) {
    const field = h("input", { class: "input", type: "text", dir: "auto", "aria-label": open.label, "data-focus": `type-${question.id}` }) as HTMLInputElement;
    const problem = h("p", { class: "second", role: "status" });
    typeBox = h(
      "form",
      { class: "editor" },
      h("label", {}, h("span", { class: "label" }, WORDS.phone.typeLabel), field),
      problem,
      h(
        "div",
        { class: "btnrow" },
        h("button", { type: "submit", class: "btn btn--main btn--phone" }, WORDS.phone.save),
        h("button", { type: "button", class: "btn btn--bare btn--phone", onclick: () => { typing = null; ctx.store.setUi({}); } }, WORDS.desk.actions.cancel),
      ),
    );
    typeBox.addEventListener("submit", (event) => {
      event.preventDefault();
      const text = field.value.trim();
      if (!text) {
        problem.textContent = WORDS.errors.needsWords;
        return;
      }
      answer(ctx, question, open, opts.by, text);
    });
  }

  const nav: Child = opts.nav
    ? h(
        "footer",
        { class: "card__nav" },
        opts.index > 0 ? h("button", { type: "button", class: "btn btn--bare btn--phone", onclick: () => ctx.store.setUi({ card: opts.index - 1 }) }, WORDS.phone.back) : h("span", {}),
        opts.index < opts.total - 1 ? h("button", { type: "button", class: "btn btn--bare btn--phone", onclick: () => ctx.store.setUi({ card: opts.index + 1 }) }, WORDS.phone.skip) : null,
      )
    : null;

  return h(
    "article",
    { class: cx("card", opts.framed && "card--framed", ctx.state.ui.changed.length > 0 && "is-advancing"), "aria-label": `Payment ${opts.index + 1} of ${opts.total}` },
    h("header", { class: "card__top" }, h("span", { class: "card__brand" }, WORDS.nav.product), h("span", { class: "num" }, `${opts.index + 1} of ${opts.total}`)),
    strip(ctx, { mini: true, selected: card.lineId, link: false }),
    // Not on a card the builder's page no longer shows: none of those still needs them.
    opts.notSure ? null : h("p", { class: "card__count" }, phoneLine(result)),
    saved
      ? h(
          "div",
          { class: "saved", role: "status" },
          h("span", {}, `${WORDS.phone.saved} `, h("span", { class: "person" }, saved.label)),
          h("button", { type: "button", class: "btn btn--bare btn--phone", "data-focus": "undo", onclick: () => { lastSaved = null; ctx.store.undo(saved.action); } }, WORDS.phone.undo),
        )
      : null,
    h(
      "div",
      { class: "blank card__blank" },
      h("p", { class: "card__date num" }, `${shortDay(line.date)} ${line.date.slice(0, 4)}`),
      h("p", { class: "bankwords" }, line.words),
      h("p", { class: "card__amount num" }, `${formatMoney(line.amountMinor)} ${line.direction === "out" ? WORDS.phone.paidOut : WORDS.phone.paidIn}`),
      h("h3", { class: "card__question" }, h("span", { class: "card__q", "aria-hidden": "true" }, "?"), " ", question.text),
    ),
    h(
      "div",
      { class: "card__have" },
      papers.map((reading) => paperPhoto(ctx, reading)),
      question.known.map((sentence) => h("p", {}, sentence)),
      h("p", { class: "second" }, `${WORDS.phone.whyWeAsk}: ${question.why}`),
    ),
    typeBox ??
      h(
        "ul",
        { class: "answers" },
        choices.map(row),
        notSure ? h("li", { class: "answers__apart" }, h("button", { type: "button", class: "answer", "data-focus": `answer-${question.id}-not_sure`, onclick: () => answer(ctx, question, notSure, opts.by) }, notSure.label)) : null,
      ),
    card.questions.length > 1 ? h("p", { class: "second" }, "One more question about this payment comes after this one.") : null,
    nav,
  );
}
