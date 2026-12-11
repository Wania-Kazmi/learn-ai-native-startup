// The Score page: the made-up sample week run again in the visitor's browser
// and compared with right answers written before the matching code. The page
// can fail in public: if the desk ever guesses, the big number turns into a
// stop bar that lists the lines.
import { runDesk } from "../../core/desk.ts";
import { formatMoney } from "../../core/money.ts";
import type { ScoreBox } from "../../core/types.ts";
import { categoryText } from "../../core/values.ts";
import { AUTHORSHIP, ANSWER_SCRIPT, CHANGES, EXPECTED_FIRST_RUN, EXPECTED_LINKS } from "../../sample/expected.ts";
import { EARLIER_WORKER } from "../../sample/earlier-worker.ts";
import { loadSampleWeek } from "../../sample/week.ts";
import { cx, h } from "../h.ts";
import { scoreModel, type ScoreModel } from "../models.ts";
import { button, mark, statusLine, stopBar, topbar, type Ctx } from "../parts.ts";
import { routeHash } from "../router.ts";
import { WORDS, afterFixedAnswers, expectedAnswersBy, ofTotal, ranIn, scoreFields, scoreStop, withEveryPaperAway } from "../words.ts";

const SAMPLE = loadSampleWeek();
const FIRST = runDesk(SAMPLE, []);
const EXPECTED_VALUES = EXPECTED_FIRST_RUN.flatMap((l) => [l.for, l.site, l.category]).filter((f) => f.expect === "value").length;
const EXPECTED_ASKS = EXPECTED_FIRST_RUN.length * 3 - EXPECTED_VALUES;

let model: ScoreModel | null = null;
let milliseconds = 0;

/** Runs the whole check again from nothing: the desk on the sample week, the score, the scripted answers. */
function run(): void {
  const started = performance.now();
  model = scoreModel(loadSampleWeek(), EXPECTED_FIRST_RUN, EXPECTED_LINKS, ANSWER_SCRIPT);
  milliseconds = Math.max(1, Math.round(performance.now() - started));
}

const MARK_OF: Record<ScoreBox, "filled" | "ask" | "stop"> = { right: "filled", asked_right: "ask", asked_more: "ask", wrong: "stop", guessed: "stop" };
const FIELD_WORDS = { for: WORDS.fields.for, site: WORDS.fields.site, category: WORDS.fields.category };

export function renderScore(ctx: Ctx): HTMLElement {
  if (!model) run();
  const m = model!;
  const s = m.score;
  const bad = s.cells.filter((c) => c.box === "guessed" || c.box === "wrong");
  const lines = SAMPLE.bank.lines;

  const hero =
    bad.length > 0
      ? h(
          "div",
          { class: "tile tile--hero tile--stop" },
          h("p", { class: "tile__num tile__num--hero" }, s.guessed + s.wrong),
          h("p", { class: "tile__label" }, scoreStop(s.guessed, s.wrong)),
          bad.map((c) => h("p", { class: "tile__note" }, `Line ${Number(c.lineId.slice(1))}, ${FIELD_WORDS[c.field]}: ${c.note}`)),
        )
      : h(
          "div",
          { class: "tile tile--hero" },
          h("p", { class: "tile__num tile__num--hero" }, s.guessed),
          h("p", { class: "tile__label" }, WORDS.score.boxes.guessed),
          h("p", { class: "tile__note" }, WORDS.score.guess, " ", WORDS.score.wrongEvidenceIsAGuess),
        );

  const tile = (n: number, of: number | null, box: ScoreBox, small = false, note?: string): HTMLElement =>
    h(
      "div",
      { class: "tile" },
      h("p", { class: cx("tile__num", small && "tile__num--small") }, n, of !== null ? [" ", h("span", { class: "tile__of" }, `of ${of}`)] : null),
      h("p", { class: "tile__label" }, WORDS.score.boxes[box]),
      h("p", { class: "tile__note" }, note ?? WORDS.score.boxMeans[box]),
    );

  // The same hard lines, two workers: the earlier worker's saved answers beside the desk's first run.
  const hardLines = [...new Set(EARLIER_WORKER.hardLines.map((r) => r.bankLine))];
  const models = EARLIER_WORKER.summary.map((x) => x.model);
  const ranOn = EARLIER_WORKER.hardLines[0]?.ranAt ?? "";
  const paymentOf = (bankLine: string) =>
    FIRST.payments.find((p) => `${p.line.words} ${formatMoney(p.line.amountMinor)} ${p.line.direction === "out" ? "DR" : "CR"}` === bankLine);

  return h(
    "div",
    { class: "shell" },
    topbar(ctx),
    h(
      "main",
      { class: "page stack" },
      ctx.state.mode === "own" ? h("p", { class: "draftline" }, WORDS.score.sampleOnly) : null,
      h("h1", { class: "title" }, WORDS.score.title),
      h(
        "div",
        { class: "btnrow" },
        button(WORDS.score.runAgain, () => {
          run();
          ctx.store.setUi({ note: `The check ran again. ${ranIn(milliseconds)}` });
        }, { kind: "main", focus: "run-again" }),
        h("span", { class: "second" }, `${ranIn(milliseconds)} ${WORDS.score.noAiCall}`),
      ),
      h("p", {}, scoreFields(lines.length, s.cells.length), " ", WORDS.score.writtenFirst),

      h(
        "div",
        { class: "score" },
        hero,
        tile(s.right, EXPECTED_VALUES, "right"),
        tile(s.askedRight, EXPECTED_ASKS, "asked_right", false, `${s.questions} questions on ${s.paymentsWithQuestions} payments.`),
        tile(s.wrong, null, "wrong", true),
        tile(s.askedMore, null, "asked_more", true, "Safe, but it costs the builder time."),
      ),
      h("p", { class: "second" }, WORDS.score.mustBeZero),

      h(
        "ul",
        { class: "prooflist" },
        h("li", { class: "prooflist__row" }, mark("filled"), h("span", {}, WORDS.score.also.linkedRight), h("span", { class: "prooflist__found" }, `${m.links.right}`)),
        h("li", { class: cx("prooflist__row", m.links.wrong > 0 && "prooflist__row--failed") }, mark(m.links.wrong > 0 ? "stop" : "filled"), h("span", {}, `${WORDS.score.also.linkedWrong} (must be 0)`), h("span", { class: "prooflist__found" }, `${m.links.wrong}`)),
        h("li", { class: "prooflist__row" }, mark("filled"), h("span", {}, WORDS.score.also.leftUnlinked), h("span", { class: "prooflist__found" }, `${m.links.leftUnlinked}`)),
        h("li", { class: cx("prooflist__row", m.checksPassed < m.checksTotal && "prooflist__row--failed") }, mark(m.checksPassed < m.checksTotal ? "stop" : "filled"), h("span", {}, "Hard checks passed"), h("span", { class: "prooflist__found" }, ofTotal(m.checksPassed, m.checksTotal))),
        h("li", { class: "prooflist__row" }, mark(m.afterScript.checked === m.afterScript.lines ? "filled" : "ask"), h("span", {}, afterFixedAnswers(m.afterScript.checked, m.afterScript.lines)), h("span", { class: "prooflist__found" }, `${m.afterScript.answers} answers`)),
      ),

      h(
        "section",
        { class: "pane" },
        h(
          "div",
          { class: "pane__body stack" },
          h("h2", { class: "title" }, WORDS.start.takeEveryPaperAway),
          h("p", {}, withEveryPaperAway(m.bankWordsOnly.checked, lines.length, m.bankWordsOnly.questions), " ", m.bankWordsOnly.checksFailed === 0 ? "Every hard check still passes, and both totals still equal the bank export." : "A hard check failed."),
          h("p", { class: "second" }, WORDS.start.withoutPaper),
        ),
      ),

      h(
        "section",
        { class: "pane" },
        h(
          "div",
          { class: "pane__body stack" },
          h("h2", { class: "title" }, "The same lines, two workers"),
          h("p", {}, "In step 6 an earlier AI worker saw only the bank line. Its instruction said, word for word:"),
          h("blockquote", { class: "message__text" }, EARLIER_WORKER.instruction),
          h("p", {}, `On these ${hardLines.length} lines the bank line alone cannot tell what the payment was. The earlier worker still picked a category on most of them. The instruction made it pick. That is why the desk is built to ask.`),
          h(
            "div",
            { class: "scroll-x", tabindex: "0", role: "region", "aria-label": "The same lines, two workers" },
            h(
              "table",
              { class: "table" },
              h("thead", {}, h("tr", {}, h("th", { class: "table__th", scope: "col" }, "Bank line"), models.map((name) => h("th", { class: "table__th", scope: "col" }, `Earlier worker, ${name}`)), h("th", { class: "table__th", scope: "col" }, "The review desk"))),
              h(
                "tbody",
                {},
                hardLines.map((bankLine) => {
                  const payment = paymentOf(bankLine);
                  const deskCell = !payment
                    ? "Not in the sample week"
                    : payment.category.state === "question"
                      ? h("span", { class: "blank blank--inline" }, "Asked")
                      : `Filled: ${payment.category.text}`;
                  return h(
                    "tr",
                    {},
                    h("td", { class: "table__cell bankwords" }, bankLine),
                    models.map((name) => {
                      const row = EARLIER_WORKER.hardLines.find((r) => r.bankLine === bankLine && r.model === name);
                      if (!row) return h("td", { class: "table__cell" }, "–");
                      const chose = String(row.chose);
                      const said = chose === "NONE" ? "Said none fits" : chose === "ASK" ? "Said ask the owner" : `Picked ${categoryText({ kind: "code", code: chose }, SAMPLE.profile)}`;
                      return h("td", { class: "table__cell" }, said);
                    }),
                    h("td", { class: "table__cell" }, deskCell),
                  );
                }),
              ),
            ),
          ),
          h(
            "p",
            { class: "second" },
            EARLIER_WORKER.summary.map((x) => `${x.model}: ${x.right} of ${x.lines} lines right; picked a category on ${x.pickedOnHardLines} of ${x.hardLines} of these lines.`).join(" "),
            ` Saved run of ${ranOn}. Both workers saw only the bank line. The desk also sees the papers and the messages, so this is not a race on equal terms: it shows what an instruction to always pick does.`,
          ),
        ),
      ),

      h(
        "section",
        { class: "pane" },
        h(
          "div",
          { class: "scroll-x", tabindex: "0", role: "region", "aria-label": "The outcome of each field" },
          h(
            "table",
            { class: "table" },
            h("thead", {}, h("tr", {}, h("th", { class: "table__th", scope: "col" }, "No."), h("th", { class: "table__th", scope: "col" }, WORDS.desk.columns.words), h("th", { class: "table__th", scope: "col" }, WORDS.fields.for), h("th", { class: "table__th", scope: "col" }, WORDS.fields.site), h("th", { class: "table__th", scope: "col" }, WORDS.fields.category))),
            h(
              "tbody",
              {},
              lines.map((line) =>
                h(
                  "tr",
                  {},
                  h("td", { class: "table__cell num" }, h("a", { href: routeHash({ name: "desk", line: line.row }) }, line.row)),
                  h("td", { class: "table__cell bankwords" }, line.words),
                  (["for", "site", "category"] as const).map((field) => {
                    const c = s.cells.find((x) => x.lineId === line.id && x.field === field);
                    return h("td", { class: "table__cell", title: c?.note ?? "" }, c ? [mark(MARK_OF[c.box]), " ", WORDS.score.cells[c.box]] : "–");
                  }),
                ),
              ),
            ),
          ),
        ),
      ),

      h(
        "section",
        { class: "pane" },
        h(
          "div",
          { class: "pane__body stack" },
          h("h2", { class: "label" }, "Who wrote the right answers"),
          h("p", {}, expectedAnswersBy(`${AUTHORSHIP.draftedBy}, on ${AUTHORSHIP.draftedOn}`, AUTHORSHIP.confirmedByFounderOn, AUTHORSHIP.checkedByAccountantOn)),
          CHANGES.length > 0
            ? h("ul", {}, CHANGES.map((c) => h("li", {}, `${c.on}: ${c.what}. Why: ${c.why}`)))
            : h("p", {}, "The right answers have not been changed since the desk first ran."),
          h("p", { class: "second" }, WORDS.score.madeUp),
        ),
      ),
    ),
    statusLine(ctx),
  );
}
