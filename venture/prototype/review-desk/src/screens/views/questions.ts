// The Ask screen: every question under its payment, in the bank's order, with
// the builder's real answer card live beside the list. A tap on that card
// fills the field, drains the pink and changes the spreadsheet at once.
import type { Question } from "../../core/types.ts";
import { answerCard } from "../answer-card.ts";
import { amountWords, shortDay } from "../format.ts";
import { h, type Child } from "../h.ts";
import { builderCards, everyCard, questionLists, questionsAsMessage } from "../models.ts";
import { button, linkButton, statusLine, topbar, type Ctx } from "../parts.ts";
import { routeHash } from "../router.ts";
import { WORDS, answeredHeading, questionsSummary, takenBackHeading } from "../words.ts";
import { zoom } from "./desk.ts";

/** The questions as text, when the browser would not copy them. */
let copyFallback: string | null = null;

const FIELD_WORDS = { for: WORDS.fields.for, site: WORDS.fields.site, category: WORDS.fields.category };

function about(question: Question): string {
  const fields = question.settles.filter((s) => s.lineId === question.lineId).map((s) => FIELD_WORDS[s.field]);
  const list = fields.length <= 1 ? fields.join("") : `${fields.slice(0, -1).join(", ")} and ${fields.at(-1)}`;
  const others = question.settles.filter((s) => s.lineId !== question.lineId).map((s) => Number(s.lineId.slice(1)));
  const also = others.length > 0 ? ` One answer also settles line ${[...new Set(others)].join(" and ")}.` : "";
  if (question.settlesLink) return `About: the paper for this payment. Then ${list || "the fields it settles"}.${also}`;
  return `About: ${list}.${also}`;
}

function questionItem(ctx: Ctx, question: Question): HTMLElement {
  const answered = question.state === "answered";
  const takenBack = question.answer?.takenBack === true;
  const answerTag = answered && !takenBack ? `A-${String(question.number).padStart(2, "0")}` : `Q${question.number}`;
  const offered = question.choices.map((c) => h("li", { class: "q__offer" }, c.label));
  return h(
    "div",
    { class: "q" },
    h("span", { class: takenBack ? "tag q__num" : answered ? "tag tag--answer q__num" : "blank blank--inline q__num" }, answerTag),
    h(
      "div",
      { class: "q__body" },
      h(
        "p",
        { class: "q__top" },
        h("span", { class: "label" }, about(question)),
        h("span", { class: "q__state" }, takenBack ? "Taken back" : question.askWho === "reviewer" && !answered ? "For the reviewer" : WORDS.questions.states[question.state]),
      ),
      h("p", { class: "q__text" }, question.text),
      answered && question.answer
        ? h(
            "p",
            {},
            h("span", { class: "person" }, question.answer.text ? `${question.answer.label}: ${question.answer.text}` : question.answer.label),
            h("span", { class: "second" }, `${question.answer.by === "builder" ? " · the builder's answer" : " · entered by the reviewer"}${takenBack ? ". It no longer counts" : ""}`),
          )
        : h(
            "dl",
            { class: "basis" },
            question.known.length > 0 ? [h("dt", { class: "basis__term" }, "We have"), h("dd", { class: "basis__words" }, question.known.join(" "))] : null,
            h("dt", { class: "basis__term" }, WORDS.desk.labels.whyWeAsk),
            h("dd", { class: "basis__words" }, question.why),
            question.choices.length > 0 ? [h("dt", { class: "basis__term" }, "Answers"), h("dd", { class: "basis__words" }, h("ul", { class: "q__offers" }, offered))] : null,
          ),
      h("div", { class: "btnrow" }, linkButton(WORDS.questions.openPayment, { name: "desk", line: Number(question.lineId.slice(1)) }, { kind: "quiet" })),
    ),
  );
}

function group(ctx: Ctx, lineId: string, questions: Question[]): HTMLElement {
  const payment = ctx.state.result.payments.find((p) => p.line.id === lineId)!;
  const line = payment.line;
  return h(
    "section",
    { class: "qgroup", "aria-label": `Line ${line.row}` },
    h(
      "p",
      { class: "qgroup__line" },
      h("a", { class: "qgroup__num", href: routeHash({ name: "desk", line: line.row }) }, line.row),
      h("span", { class: "second" }, shortDay(line.date).replace(/ [A-Z][a-z]{2}$/, "")),
      h("span", { class: "bankwords" }, line.words),
      h("span", { class: "qgroup__amount" }, amountWords(line)),
    ),
    questions.map((q) => questionItem(ctx, q)),
  );
}

function grouped(ctx: Ctx, questions: Question[]): HTMLElement[] {
  const order: string[] = [];
  const byLine = new Map<string, Question[]>();
  for (const q of questions) {
    if (!byLine.has(q.lineId)) order.push(q.lineId);
    byLine.set(q.lineId, [...(byLine.get(q.lineId) ?? []), q]);
  }
  return order.map((lineId) => group(ctx, lineId, byLine.get(lineId)!));
}

async function copyQuestions(ctx: Ctx): Promise<void> {
  const text = questionsAsMessage(ctx.state.input, ctx.state.result);
  try {
    await navigator.clipboard.writeText(text);
    copyFallback = null;
    ctx.store.setUi({ note: WORDS.questions.copied });
  } catch {
    copyFallback = text;
    ctx.store.setUi({ note: WORDS.errors.copyFailed });
  }
}

export function renderQuestions(ctx: Ctx): HTMLElement {
  const { result } = ctx.state;
  const { open, answered, takenBack } = questionLists(result);
  // The builder's own first card. When they have none left, what they weren't sure about, so our reviewer can still answer it.
  const asked = builderCards(result);
  const cards = asked.length > 0 ? asked : everyCard(result);
  const notSure = asked.length === 0 && cards.length > 0;
  const first = cards[0];

  const list: Child = h(
    "section",
    { class: "pane" },
    h(
      "div",
      { class: "pane__body qlist" },
      h(
        "div",
        {},
        h("h1", { class: "title" }, WORDS.questions.title),
        h("p", {}, h("strong", {}, questionsSummary(result.counts.questionsOpen, result.counts.paymentsWithQuestions, answered.length))),
        h(
          "div",
          { class: "btnrow" },
          button(WORDS.questions.copy, () => void copyQuestions(ctx), { focus: "copy" }),
          linkButton(WORDS.questions.openBuilderPage, { name: "answer" }, { kind: "quiet" }),
        ),
        h("p", { class: "second" }, WORDS.questions.fixedOrder),
        copyFallback ? h("textarea", { class: "input", rows: "10", readonly: true, "aria-label": WORDS.questions.copy }, copyFallback) : null,
      ),
      open.length > 0 ? grouped(ctx, open) : h("p", { class: "empty" }, WORDS.empty.noQuestions),
      answered.length > 0 ? [h("h2", { class: "label" }, answeredHeading(answered.length)), grouped(ctx, answered)] : null,
      takenBack.length > 0 ? [h("h2", { class: "label" }, takenBackHeading(takenBack.length)), grouped(ctx, takenBack)] : null,
    ),
  );

  const preview: Child = h(
    "aside",
    { "aria-label": notSure ? WORDS.questions.previewNotSure : WORDS.questions.preview },
    h("h2", { class: "label" }, notSure ? WORDS.questions.previewNotSure : WORDS.questions.preview),
    notSure ? h("p", { class: "second" }, WORDS.questions.previewNotSureNote) : null,
    h("p", { class: "second" }, "An answer you tap here is recorded as entered by the reviewer, for the builder."),
    first ? answerCard(ctx, first, { index: 0, total: cards.length, by: "reviewer", framed: true, notSure }) : h("p", { class: "empty" }, WORDS.empty.noQuestionsForBuilder),
  );

  return h(
    "div",
    { class: "shell" },
    topbar(ctx),
    h("main", { class: "page" }, h("div", { class: "asklayout" }, list, preview)),
    statusLine(ctx),
    ctx.state.ui.zoom ? zoom(ctx, ctx.state.ui.zoom) : null,
  );
}
