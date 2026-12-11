// Money paid from the bank account this week, by site and by category. Money
// whose site is still a question has its own pink column, so the table always
// adds up to the bank export: waiting money is never spread across houses and
// never left out. This page never calls a figure what a house cost.
import { siteText } from "../../core/values.ts";
import { formatMoney } from "../format.ts";
import { cx, h } from "../h.ts";
import { sitesTable } from "../models.ts";
import { linkButton, mark, statusLine, stopBar, topbar, type Ctx } from "../parts.ts";
import { routeHash } from "../router.ts";
import { WORDS, sitesHeading, sitesWaiting } from "../words.ts";

const money = (minor: number): string => formatMoney(minor);

export function renderSites(ctx: Ctx): HTMLElement {
  const { input, result } = ctx.state;
  const table = sitesTable(input, result);
  const summary = result.siteSummary;
  const outPayments = result.payments.filter((p) => p.line.direction === "out").length;

  // ---- the bar of money out by site: tints of Ink, and pink only where the site is a question
  const shown = summary.groups.filter((g) => g.outMinor > 0);
  const bar = h(
    "div",
    { class: "sitesbar", role: "img", "aria-label": `Money out by site. ${summary.groups.map((g) => `${g.label}: ${money(g.outMinor)}`).join(". ")}.` },
    shown.map((g) => {
      const index = summary.groups.indexOf(g);
      return h("span", { class: cx("sitesbar__seg", g.key === "unknown" ? "sitesbar__seg--unknown" : `sitesbar__seg--${Math.min(index + 1, 6)}`), style: `flex-grow: ${g.outMinor}`, title: `${g.label}: ${money(g.outMinor)}` });
    }),
  );
  const legend = h(
    "ul",
    { class: "legend" },
    summary.groups.map((g, index) =>
      h(
        "li",
        { class: "legend__item" },
        g.key === "unknown" ? mark("ask") : h("span", { class: `legend__swatch legend__swatch--${Math.min(index + 1, 6)}` }),
        h("span", {}, g.label),
        h("span", { class: "num" }, money(g.outMinor)),
      ),
    ),
  );

  // ---- the table of money out by category and site
  const cell = (value: number, waiting: boolean, total = false): HTMLElement => {
    if (value === 0 && !total) return h("td", { class: "sitetable__cell sitetable__cell--none" }, "–");
    const text = money(value);
    return h("td", { class: cx("sitetable__cell", total && "sitetable__cell--total") }, waiting && value > 0 ? h("span", { class: "blank blank--inline" }, text) : text);
  };
  const sitesTableEl = h(
    "div",
    { class: "scroll-x", tabindex: "0", role: "region", "aria-label": "Money out by category and site" },
    h(
      "table",
      { class: "sitetable" },
      h(
        "thead",
        {},
        h(
          "tr",
          {},
          h("th", { class: "sitetable__th sitetable__th--corner", scope: "col" }, WORDS.sites.moneyOut),
          table.columns.map((c) => h("th", { class: "sitetable__th", scope: "col" }, c.waiting ? h("span", { class: "blank blank--inline" }, c.label) : c.label)),
          h("th", { class: "sitetable__th", scope: "col" }, WORDS.sites.total),
        ),
      ),
      h(
        "tbody",
        {},
        table.rows.map((row) =>
          h(
            "tr",
            {},
            h("th", { class: "sitetable__rowhead", scope: "row" }, row.waiting ? h("span", { class: "blank blank--inline" }, row.label) : row.label),
            row.cells.map((value, i) => cell(value, row.waiting || table.columns[i]!.waiting)),
            cell(row.totalMinor, row.waiting, true),
          ),
        ),
        h(
          "tr",
          {},
          h("th", { class: "sitetable__rowhead", scope: "row" }, h("strong", {}, WORDS.sites.moneyOutAll)),
          table.columns.map((c) => cell(c.outMinor, c.waiting, true)),
          h("td", { class: "sitetable__cell sitetable__cell--total" }, table.outSameAsBank ? h("span", { class: "compared" }, money(table.outMinor)) : money(table.outMinor)),
        ),
      ),
    ),
  );

  // ---- money in, shown apart and never taken off a site
  const moneyIn = result.payments.filter((p) => p.line.direction === "in");

  // ---- money out by what it rests on: tints of Ink, never pink
  const basisShown = summary.byBasis.filter((b) => b.outMinor > 0);
  const basisBar = h(
    "div",
    { class: "basisbar", role: "img", "aria-label": `Money out by what it rests on. ${summary.byBasis.map((b) => `${b.label}: ${money(b.outMinor)}`).join(". ")}.` },
    basisShown.map((b) => h("span", { class: `basisbar__seg basisbar__seg--${b.key}`, style: `flex-grow: ${b.outMinor}`, title: `${b.label}: ${money(b.outMinor)}` })),
  );
  const basisLegend = h(
    "ul",
    { class: "legend" },
    summary.byBasis.map((b) =>
      h(
        "li",
        { class: "legend__item" },
        h("span", { class: cx("legend__swatch", b.key !== "nothing" && `legend__swatch--${b.key}`) }),
        h("span", {}, `${WORDS.sites.basis[b.key]} · ${b.lineIds.length} ${b.lineIds.length === 1 ? "payment" : "payments"}`),
        h("span", { class: "num" }, money(b.outMinor)),
      ),
    ),
  );
  const paper = summary.byBasis.find((b) => b.key === "paper")?.outMinor ?? 0;
  const word = (summary.byBasis.find((b) => b.key === "answer")?.outMinor ?? 0) + 0;
  const nothing = summary.byBasis.find((b) => b.key === "nothing")?.outMinor ?? 0;

  return h(
    "div",
    { class: "shell" },
    topbar(ctx),
    h(
      "main",
      { class: "page stack" },
      h(
        "section",
        { class: "pane" },
        h(
          "div",
          { class: "pane__body stack" },
          h("h1", { class: "title" }, WORDS.sites.title),
          h("p", {}, sitesHeading(money(summary.outMinor), outPayments), "."),
          bar,
          legend,
          table.outSameAsBank ? sitesTableEl : [stopBar("Stop. Money by site does not add up to the bank export.", [`The table adds up to ${money(table.outMinor)}. The bank export says ${money(input.bank.control.outMinor)}.`]), sitesTableEl],
          h(
            "p",
            {},
            `${WORDS.sites.moneyIn}, shown apart: `,
            moneyIn.map((p, i) => [
              i > 0 ? " · " : "",
              h("a", { href: routeHash({ name: "desk", line: p.line.row }) }, `line ${p.line.row}`),
              ", ",
              p.site.state === "supported" ? siteText(p.site.value, input.profile) : h("span", { class: "blank blank--inline" }, "site not known yet"),
              ", ",
              h("span", { class: "num" }, money(p.line.amountMinor)),
            ]),
            `. ${WORDS.sites.moneyInAll} `,
            h("span", { class: cx("num", table.inSameAsBank && "compared") }, money(table.inMinor)),
            ".",
          ),
          table.waitingPayments > 0 ? h("div", { class: "btnrow" }, h("span", {}, sitesWaiting(table.waitingPayments)), linkButton(WORDS.sites.goToQuestions, { name: "questions" })) : null,
        ),
      ),
      h(
        "section",
        { class: "pane" },
        h(
          "div",
          { class: "pane__body stack" },
          h("h2", { class: "title" }, WORDS.sites.basisTitle),
          basisBar,
          basisLegend,
          h(
            "p",
            {},
            `Of the ${money(summary.outMinor)} paid out, ${money(paper)} rests on a paper the builder sent. `,
            word > 0 ? `${money(word)} rests on the builder's word alone, with no paper yet. ` : "",
            nothing > 0 ? `${money(nothing)} rests on nothing yet and waits for an answer.` : "Nothing waits for an answer.",
          ),
        ),
      ),
      h(
        "section",
        { class: "pane" },
        h(
          "div",
          { class: "pane__body" },
          [WORDS.sites.notes.followsPayments, WORDS.sites.notes.notIncluded, WORDS.sites.notes.doNotUse, WORDS.sites.notes.waitingMoney, WORDS.sites.notes.moneyInApart, WORDS.sites.notes.sharedNotSplit, WORDS.sites.notes.draft].map((note) =>
            h("p", { class: "second" }, note),
          ),
        ),
      ),
    ),
    statusLine(ctx),
  );
}
