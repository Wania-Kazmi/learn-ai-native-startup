// The pieces every screen shares: the top bar, the week strip, marks, tags and
// buttons. A screen builds its page from these, so the same thing looks and
// reads the same everywhere. Styles are in styles/components.css.
import type { DeskResult, Evidence, Field, Payment } from "../core/types.ts";
import { formatMoney } from "../core/money.ts";
import { evidenceTag } from "./format.ts";
import { cx, h, type Child } from "./h.ts";
import { stripCells, stripSentence } from "./models.ts";
import { routeHash, type Route, type RouteName } from "./router.ts";
import type { AppState, Store } from "./store.ts";
import { WORDS } from "./words.ts";

/** Everything a screen needs to draw itself and to act. */
export interface Ctx {
  state: AppState;
  store: Store;
  route: Route;
}

// ---------------------------------------------------------------- marks, tags, buttons

export type MarkKind = "filled" | "ask" | "answer" | "accepted" | "corrected" | "looked" | "stop";

/** One small mark. The shape says the state, so it reads without colour. */
export function mark(kind: MarkKind, large = false): HTMLElement {
  return h("span", { class: cx("mark", `mark--${kind}`, large && "mark--large"), "aria-hidden": "true" }, kind === "ask" ? "?" : null);
}

export function markOf(field: Field<unknown>): MarkKind {
  if (field.state === "question") return "ask";
  if (field.by === "reviewer") return "corrected";
  if (field.accepted) return "accepted";
  return field.by === "builder" ? "answer" : "filled";
}

/** The three marks of a payment: What for, Site, Category, always in that order. */
export function trio(payment: Payment): HTMLElement {
  return h("span", { class: "trio", "aria-hidden": "true" }, mark(markOf(payment.for)), mark(markOf(payment.site)), mark(markOf(payment.category)));
}

/** An evidence tag: R-02 a paper, M-03 a message, B the bank's words, A-03 the builder's answer. */
export function tagFor(evidence: Evidence, result: DeskResult): HTMLElement {
  return h("span", { class: cx("tag", (evidence.kind === "answer" || evidence.kind === "reviewer") && "tag--answer") }, evidenceTag(evidence, result));
}

export function plainTag(text: string): HTMLElement {
  return h("span", { class: "tag" }, text);
}

type ButtonKind = "main" | "quiet" | "bare";

/** A button that says exactly what happens when it is pressed. */
export function button(label: string, onclick: () => void, opts: { kind?: ButtonKind; key?: string; large?: boolean; off?: string; focus?: string } = {}): HTMLElement {
  const off = opts.off !== undefined;
  return h(
    "button",
    {
      type: "button",
      class: cx("btn", `btn--${opts.kind ?? "quiet"}`, opts.large && "btn--large", off && "btn--off"),
      "aria-disabled": off ? "true" : null,
      title: off ? opts.off : null,
      "data-focus": opts.focus ?? null,
      onclick: () => {
        if (!off) onclick();
      },
    },
    label,
    opts.key ? h("kbd", { class: "btn__key" }, opts.key) : null,
  );
}

export function linkButton(label: string, route: Route, opts: { kind?: ButtonKind; large?: boolean; focus?: string } = {}): HTMLElement {
  return h("a", { class: cx("btn", `btn--${opts.kind ?? "quiet"}`, opts.large && "btn--large"), href: routeHash(route), "data-focus": opts.focus ?? null }, label);
}

/** The draft-rule mark: shown wherever a field rests on a rule no accountant has checked. */
export function draftMark(): HTMLElement {
  return h("a", { class: "draft", href: routeHash({ name: "rules" }), title: WORDS.desk.draftRule }, "Draft rule");
}

// ---------------------------------------------------------------- the top bar

function brandMark(): HTMLElement {
  return h("span", { class: "trio", "aria-hidden": "true" }, mark("filled", true), mark("filled", true), mark("ask", true));
}

function navLink(ctx: Ctx, name: RouteName, label: string, num?: number, count?: number): HTMLElement {
  const current = ctx.route.name === name || (name === "questions" && ctx.route.name === "answer");
  const route: Route = name === "desk" ? { name, line: ctx.state.result.payments[0]?.line.row ?? 1 } : { name };
  return h(
    "li",
    {},
    h(
      "a",
      { class: cx("navlink", current && "navlink--current"), href: routeHash(route), "aria-current": current ? "page" : null },
      num ? h("span", { class: "navlink__num" }, num) : null,
      label,
      count ? h("span", { class: "navlink__count" }, h("span", { class: "visually-hidden" }, "Open questions: "), count) : null,
    ),
  );
}

export function topbar(ctx: Ctx): HTMLElement {
  const { state } = ctx;
  const open = state.result.questions.filter((q) => q.state !== "answered").length;
  return h(
    "header",
    { class: "topbar" },
    h(
      "div",
      { class: "topbar__inner" },
      h(
        "div",
        { class: "topbar__row" },
        h("a", { class: "brand", href: "#/", "aria-label": `${WORDS.nav.product}: ${WORDS.nav.desk}` }, brandMark(), h("span", { class: "brand__name" }, WORDS.nav.product)),
        h(
          "nav",
          { class: "steps", "aria-label": WORDS.nav.stepsLabel },
          h(
            "ol",
            { class: "steps__list" },
            h("li", {}, h("a", { class: cx("navlink", ctx.route.name === "start" && "navlink--current"), href: "#/" }, h("span", { class: "navlink__num" }, 1), WORDS.nav.load)),
            navLink(ctx, "desk", WORDS.nav.check, 2),
            navLink(ctx, "questions", WORDS.nav.ask, 3, open),
            navLink(ctx, "sheet", WORDS.nav.send, 4),
          ),
        ),
        h(
          "nav",
          { class: "views", "aria-label": WORDS.nav.sideViewsLabel },
          h("ul", { class: "views__list" }, navLink(ctx, "sites", WORDS.nav.sites), state.mode === "sample" ? navLink(ctx, "score", WORDS.nav.score) : null, navLink(ctx, "rules", "Rules")),
        ),
      ),
      h(
        "div",
        { class: "topbar__meta" },
        h("span", {}, h("span", { class: "num" }, state.input.profile.builderId), ` · ${state.input.weekLabel}`),
        h(
          "span",
          { class: "topbar__tags" },
          h("span", { class: "chip" }, state.mode === "sample" ? WORDS.tags.sampleWeek : WORDS.tags.ownFiles),
          h("a", { class: "draft", href: routeHash({ name: "rules" }) }, WORDS.tags.draftRules),
          state.actions.length > 0
            ? button(WORDS.nav.startAgain, () => ctx.store.startAgain(), { kind: "bare" })
            : null,
        ),
      ),
      strip(ctx),
    ),
  );
}

// ---------------------------------------------------------------- the week strip

/** One cell for each bank line, never filtered. Full height: checked. A pink dip: a question waits. */
export function strip(ctx: Ctx, opts: { mini?: boolean; selected?: string; link?: boolean } = {}): HTMLElement {
  const { result, input } = ctx.state;
  const selected = opts.selected ?? (ctx.route.name === "desk" && ctx.route.line ? `L${String(ctx.route.line).padStart(2, "0")}` : undefined);
  const cells = stripCells(result, selected);
  const control = input.bank.control;
  const failed = result.checks.filter((c) => !c.passed);
  const label =
    failed.length > 0
      ? h("span", { class: "strip__label strip__label--stop" }, h("span", { class: "cross", "aria-hidden": "true" }), `${WORDS.states.stop} ${failed[0]!.detail}`)
      : h(
          "p",
          { class: "strip__label" },
          `${result.payments.length} of ${control.count} lines · out `,
          h("span", { class: "compared" }, formatMoney(result.siteSummary.outMinor)),
          " · in ",
          h("span", { class: "compared" }, formatMoney(result.siteSummary.inMinor)),
          ` · ${WORDS.states.sameAsBankExport.toLowerCase()}`,
        );
  return h(
    "div",
    { class: "strip" },
    h(
      "div",
      { class: cx("strip__cells", opts.mini && "strip__cells--mini"), role: "img", "aria-label": stripSentence(result) },
      cells.map((cell) =>
        h(opts.link === false ? "span" : "a", {
          class: cx(
            "strip__cell",
            `strip__cell--${cell.state}`,
            cell.selected && "strip__cell--selected",
            cell.dayStart && "strip__cell--daystart",
            cell.corrected ? "strip__cell--corrected" : cell.looked && "strip__cell--looked",
            ctx.state.ui.changed.some((key) => key.startsWith(cell.lineId)) && cell.state === "checked" && "is-rising",
          ),
          href: opts.link === false ? null : routeHash({ name: "desk", line: cell.row }),
          title: `Line ${cell.row}: ${cell.state === "checked" ? WORDS.states.line.CHECKED : WORDS.states.line.WAITING}`,
          tabindex: "-1",
        }),
      ),
    ),
    opts.mini ? null : label,
  );
}

/** The bottom line: what just happened on the left (screen readers read it out), and a hint on the right. */
export function statusLine(ctx: Ctx, keys: Child = null): HTMLElement {
  return h(
    "div",
    { class: "statusline" },
    h("div", { class: "statusline__inner" }, h("span", { class: "statusline__said", role: "status", "aria-live": "polite" }, ctx.state.ui.note), keys ? h("span", { class: "statusline__keys" }, keys) : null),
  );
}

/** The stop bar: an inverted Ink bar with a cross. Used when a check fails, and for nothing else. */
export function stopBar(title: string, details: string[] = [], action: Child = null): HTMLElement {
  return h(
    "div",
    { class: "stopbar", role: "alert" },
    h("p", { class: "stopbar__title" }, h("span", { class: "cross", "aria-hidden": "true" }), " ", title),
    details.map((detail) => h("p", { class: "stopbar__detail" }, detail)),
    action,
  );
}
