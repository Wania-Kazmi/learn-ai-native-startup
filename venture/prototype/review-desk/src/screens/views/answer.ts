// The builder's own page, made for a phone: one payment at a time, the pink
// blank at the top, large answers to tap, and no answer chosen in advance.
// It has no top bar: a builder needs nothing else here.
import { answerCard } from "../answer-card.ts";
import { h } from "../h.ts";
import { builderCards } from "../models.ts";
import { statusLine, type Ctx } from "../parts.ts";
import { routeHash } from "../router.ts";
import { WORDS, phoneEnd } from "../words.ts";
import { zoom } from "./desk.ts";

function endOfQuestions(ctx: Ctx): HTMLElement {
  const { counts } = ctx.state.result;
  return h(
    "article",
    { class: "card", "aria-label": WORDS.phone.thankYou },
    h("header", { class: "card__top" }, h("span", { class: "card__brand" }, WORDS.nav.product)),
    h("h2", { class: "card__title" }, WORDS.phone.thankYou),
    h("p", {}, phoneEnd(counts.checked, counts.lines, counts.waiting)),
    h("a", { class: "btn btn--main btn--phone", href: routeHash({ name: "sheet" }), "data-focus": "see-sheet" }, WORDS.phone.seeSpreadsheet),
    h("a", { class: "btn btn--quiet btn--phone", href: routeHash({ name: "questions" }) }, WORDS.phone.changeOne),
    h("p", {}, WORDS.phone.nothingPaid),
  );
}

export function renderAnswer(ctx: Ctx): HTMLElement {
  const cards = builderCards(ctx.state.result);
  const index = Math.max(0, Math.min(ctx.state.ui.card, cards.length - 1));
  const card = cards[index];
  return h(
    "div",
    { class: "shell" },
    h(
      "main",
      { class: "page" },
      card ? answerCard(ctx, card, { index, total: cards.length, by: "builder", nav: true }) : endOfQuestions(ctx),
      h(
        "p",
        { class: "card second" },
        "This page is the builder's. ",
        h("a", { href: routeHash({ name: "desk", line: 1 }) }, "Open the reviewer's desk"),
        ctx.state.actions.length > 0 ? [" · ", h("button", { type: "button", class: "btn btn--bare", onclick: () => ctx.store.startAgain() }, WORDS.nav.startAgain)] : null,
      ),
    ),
    statusLine(ctx),
    ctx.state.ui.zoom ? zoom(ctx, ctx.state.ui.zoom) : null,
  );
}
