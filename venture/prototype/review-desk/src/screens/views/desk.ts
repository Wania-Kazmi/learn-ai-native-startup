// The review desk: the whole bank export on the left, in the bank's order, and
// everything about one payment on the right, in fixed places.
//
// This file only draws what the core returned and sends actions to the store.
// It decides nothing about a payment.
import { daysBefore } from "../../core/dates.ts";
import { fitChecks } from "../../core/link.ts";
import { categoryChoices, siteChoices } from "../../core/questions.ts";
import { amountToPay, isUsable, paperName, trusted } from "../../core/readings.ts";
import { namesAgree, referencesAgree } from "../../core/text.ts";
import type { CategoryValue, Evidence, Field, FieldName, FieldValue, FitCheck, Payment, Read, ReceiptReading, SiteValue, Supported } from "../../core/types.ts";
import { amountWords, formatMoney, lineNumber, longDay, shortDay, tag } from "../format.ts";
import { cx, h, type Child } from "../h.ts";
import { listedPayments, nextLine, type Filter } from "../models.ts";
import { button, draftMark, linkButton, mark, markOf, plainTag, statusLine, tagFor, topbar, trio, type Ctx } from "../parts.ts";
import { go, routeHash } from "../router.ts";
import { WORDS } from "../words.ts";

const FIELDS: FieldName[] = ["for", "site", "category"];
const lineIdOf = (row: number): string => `L${String(row).padStart(2, "0")}`;

function selectedPayment(ctx: Ctx): Payment | undefined {
  return ctx.route.line ? ctx.state.result.payments.find((p) => p.line.row === ctx.route.line) : undefined;
}

/** How many open questions a payment waits on. */
function waitingCount(ctx: Ctx, payment: Payment): number {
  return ctx.state.result.questions.filter((q) => q.state !== "answered" && q.settles.some((s) => s.lineId === payment.line.id)).length;
}

function statusWords(ctx: Ctx, payment: Payment): string {
  if (payment.status === "CHECKED") return `${WORDS.states.line.CHECKED} · ${(payment.lookedAt ? WORDS.states.lookedAt : WORDS.states.notLookedAt).toLowerCase()}`;
  const n = waitingCount(ctx, payment);
  return `Waiting for ${n} ${n === 1 ? "answer" : "answers"}`;
}

// ---------------------------------------------------------------- actions

/** Accepts every supported field of a line (or one field), keeping what was accepted before. */
function accept(ctx: Ctx, payment: Payment, only?: FieldName): void {
  const seen: Partial<Record<FieldName, string>> = {};
  for (const name of FIELDS) {
    const field = payment[name];
    if (field.state !== "supported") continue;
    if (!only || only === name || field.accepted) seen[name] = field.text;
  }
  const note = only ? `Line ${payment.line.row}: ${WORDS.fields[only].toLowerCase()} accepted.` : `Line ${payment.line.row} accepted.`;
  ctx.store.dispatch({ type: "accept", by: "reviewer", lineId: payment.line.id, seen }, note);
}

function acceptLine(ctx: Ctx, payment: Payment): void {
  accept(ctx, payment);
  const next = nextLine(ctx.store.get().result, payment.line.row, (p) => !p.lookedAt);
  if (next && next.line.id !== payment.line.id) {
    ctx.store.setUi({ note: `Line ${payment.line.row} accepted. Next to look at: line ${next.line.row}.` });
    go({ name: "desk", line: next.line.row });
  }
}

// ---------------------------------------------------------------- the statement

function statement(ctx: Ctx, selected: Payment | undefined): HTMLElement {
  const { result, input, ui } = ctx.state;
  const listed = listedPayments(result, ui.filter as Filter);
  const filters: [Filter, string, number][] = [
    ["all", WORDS.desk.filters.all, result.payments.length],
    ["waiting", WORDS.desk.filters.waiting, result.counts.waiting],
    ["to_look_at", WORDS.desk.filters.toLookAt, result.payments.length - result.counts.lookedAt],
  ];
  const next = nextLine(result, selected?.line.row ?? 0, (p) => p.status === "WAITING" && p.line.id !== selected?.line.id);

  return h(
    "section",
    { class: cx("pane workspace__pane workspace__pane--statement", selected && "narrow-hide"), "data-scroll": "statement", "aria-label": WORDS.desk.statementTitle },
    h(
      "div",
      { class: "pane__head" },
      h(
        "div",
        { class: "filters", role: "group", "aria-label": "Which lines to list" },
        filters.map(([key, label, count]) =>
          h(
            "button",
            { type: "button", class: cx("filter", ui.filter === key && "filter--on"), "aria-pressed": String(ui.filter === key), "data-focus": `filter-${key}`, onclick: () => ctx.store.setUi({ filter: key }) },
            label,
            h("span", { class: "num" }, count),
          ),
        ),
      ),
      next ? h("a", { class: "btn btn--quiet", href: routeHash({ name: "desk", line: next.line.row }) }, WORDS.desk.nextWaiting, h("kbd", { class: "btn__key" }, "W")) : null,
    ),
    h(
      "table",
      { class: "statement__table" },
      h(
        "thead",
        { class: "statement__thead" },
        h(
          "tr",
          { class: "statement__headrow" },
          h("th", { class: "statement__th statement__th--end", scope: "col" }, WORDS.desk.columns.no),
          h("th", { class: "statement__th", scope: "col" }, WORDS.desk.columns.day),
          h("th", { class: "statement__th", scope: "col" }, WORDS.desk.columns.words),
          h("th", { class: "statement__th statement__th--end", scope: "col" }, "Out"),
          h("th", { class: "statement__th statement__th--end", scope: "col" }, "In"),
          h("th", { class: "statement__th", scope: "col" }, WORDS.desk.columns.state),
        ),
      ),
      h(
        "tbody",
        { class: "statement__tbody" },
        listed.map((p, i) => {
          const isSelected = selected?.line.id === p.line.id;
          const newDay = i > 0 && listed[i - 1]!.line.date !== p.line.date;
          return h(
            "tr",
            {
              class: cx("statement__row", isSelected && "statement__row--selected", newDay && "statement__row--daystart"),
              "aria-selected": isSelected ? "true" : null,
              onclick: () => go({ name: "desk", line: p.line.row }),
            },
            h(
              "td",
              { class: cx("statement__num", p.status === "WAITING" && "statement__num--waiting") },
              h("a", { class: "statement__link", href: routeHash({ name: "desk", line: p.line.row }), "data-focus": `row-${p.line.id}`, "aria-label": `Line ${p.line.row}, ${p.line.words}, ${amountWords(p.line)}, ${statusWords(ctx, p)}` }, p.line.row),
            ),
            h("td", { class: "statement__day" }, shortDay(p.line.date).replace(/ [A-Z][a-z]{2}$/, "")),
            h("td", { class: "statement__words bankwords", title: p.line.words }, p.line.words),
            h("td", { class: "statement__out" }, p.line.direction === "out" ? [formatMoney(p.line.amountMinor), " ", h("span", { class: "statement__dir" }, "out")] : null),
            h("td", { class: "statement__in" }, p.line.direction === "in" ? [formatMoney(p.line.amountMinor), " ", h("span", { class: "statement__dir" }, "in")] : null),
            h("td", { class: "statement__state" }, trio(p), " ", h("span", { class: "statement__stateword" }, statusWords(ctx, p))),
          );
        }),
      ),
      h(
        "tfoot",
        { class: "statement__tfoot" },
        h(
          "tr",
          { class: "statement__totalrow" },
          h("td", { class: "statement__sum statement__sum--pad" }),
          h("td", { class: "statement__sum statement__sum--label", colspan: "2" }, `${input.bank.control.count} lines`),
          h("td", { class: "statement__sum statement__sum--end" }, h("span", { class: "compared" }, formatMoney(result.siteSummary.outMinor)), " ", h("span", { class: "statement__dir" }, "out")),
          h("td", { class: "statement__sum statement__sum--end" }, h("span", { class: "compared" }, formatMoney(result.siteSummary.inMinor)), " ", h("span", { class: "statement__dir" }, "in")),
          h("td", { class: "statement__sum statement__sum--pad" }),
        ),
      ),
    ),
    h(
      "p",
      { class: "statement__note" },
      ui.filter === "all"
        ? "Both totals are the same as the bank export."
        : `Showing ${listed.length} of ${result.payments.length} payments. All ${result.payments.length} are still in the spreadsheet.`,
    ),
  );
}

// ---------------------------------------------------------------- one field row

/** The words a field rests on: a tag and the quote, for each piece of evidence. */
function basedOn(ctx: Ctx, evidence: Evidence[]): Child[] {
  const out: Child[] = [];
  evidence.forEach((e, i) => {
    if (i > 0) out.push(" ");
    out.push(tagFor(e, ctx.state.result), " ");
    if (e.kind === "follows") out.push(h("a", { href: routeHash({ name: "desk", line: lineNumber(e.lineId) }) }, `the ${WORDS.fields[e.field].toLowerCase()} of line ${lineNumber(e.lineId)}`));
    else out.push(h("span", { class: "quote" }, `"${e.quote}"`));
  });
  return out;
}

function fieldRow(ctx: Ctx, payment: Payment, name: FieldName, index: number): HTMLElement {
  const field = payment[name] as Field<unknown>;
  const key = `${payment.line.id}.${name}`;
  const changed = ctx.state.ui.changed.includes(key);
  const label = h("h3", { class: "field__label" }, h("kbd", { class: "field__key" }, index + 1), " ", WORDS.fields[name]);

  if (ctx.state.ui.editing === key) return h("div", { class: "field" }, label, editor(ctx, payment, name));

  if (field.state === "question") {
    const question = ctx.state.result.questions.find((q) => q.id === field.questionId);
    // A question that settles several fields is written out once, on the first of them.
    const first = question?.settles.find((s) => s.lineId === payment.line.id)?.field === name;
    const elsewhere = question && question.lineId !== payment.line.id;
    return h(
      "div",
      { class: cx("field field--question", changed && "is-appearing") },
      label,
      h(
        "div",
        { class: "field__body" },
        h(
          "p",
          { class: "field__asked" },
          h("span", { class: "field__q", "aria-hidden": "true" }, "?"),
          question ? (first && !elsewhere ? ` Asked: Q${question.number}` : ` Asked with Q${question.number}`) : ` ${WORDS.states.asked}`,
          question?.askWho === "reviewer" ? [" ", plainTag("For the reviewer")] : null,
        ),
        question && first && !elsewhere ? h("p", { class: "field__question" }, question.text) : null,
        question
          ? h(
              "dl",
              { class: "basis" },
              h("dt", { class: "basis__term" }, WORDS.desk.labels.whyWeAsk),
              h(
                "dd",
                { class: "basis__words" },
                elsewhere
                  ? ["This refund follows ", h("a", { href: routeHash({ name: "desk", line: lineNumber(question.lineId) }) }, `line ${lineNumber(question.lineId)}`), ". One answer there fills both."]
                  : first
                    ? question.why
                    : name === "category" && question.kind === "what_for"
                      ? "We cannot choose a category before we know what was bought."
                      : question.settlesLink
                        ? WORDS.desk.waitsOnPaper
                        : "The same answer settles this field.",
              ),
            )
          : null,
      ),
      h(
        "div",
        { class: "field__actions" },
        button(WORDS.desk.actions.answerFromEvidence, () => ctx.store.setUi({ editing: key }), { focus: `edit-${key}` }),
        question && first && question.askWho === "builder" ? linkButton("See the question", { name: "questions" }, { kind: "bare" }) : null,
      ),
    );
  }

  const f = field as Supported<unknown>;
  const person = f.by !== "desk";
  const stateWord = f.by === "reviewer" ? WORDS.states.changed : f.accepted ? WORDS.states.accepted : f.by === "builder" ? WORDS.states.buildersAnswer : "";
  return h(
    "div",
    { class: cx("field", changed && "is-draining") },
    label,
    h(
      "div",
      { class: "field__body" },
      h(
        "p",
        { class: "field__value" },
        h("span", {}, mark(markOf(f)), " ", f.was ? [h("span", { class: "struck" }, f.was), " "] : null, h("span", { class: cx(person && "person") }, f.text)),
        f.draft ? draftMark() : null,
        stateWord ? h("span", { class: cx("field__state", (person || f.accepted) && "field__state--person") }, stateWord) : null,
      ),
      h(
        "dl",
        { class: "basis" },
        h("dt", { class: "basis__term" }, WORDS.desk.labels.basedOn),
        h("dd", { class: "basis__words" }, basedOn(ctx, f.evidence)),
        h("dt", { class: "basis__term" }, WORDS.desk.labels.why),
        h("dd", { class: "basis__words" }, f.why),
        f.differsFrom && f.differsFrom.length > 0
          ? [h("dt", { class: "basis__term" }, "Differs"), h("dd", { class: "basis__words" }, "The evidence says something else: ", basedOn(ctx, f.differsFrom), ". The answer stays, and both are shown.")]
          : null,
      ),
    ),
    h(
      "div",
      { class: "field__actions" },
      f.accepted ? null : button(WORDS.desk.actions.accept, () => accept(ctx, payment, name), { focus: `accept-${key}` }),
      button(WORDS.desk.actions.correct, () => ctx.store.setUi({ editing: key }), { focus: `edit-${key}` }),
      f.by === "desk"
        ? button(WORDS.desk.actions.ask, () => ctx.store.dispatch({ type: "ask", by: "reviewer", lineId: payment.line.id, field: name }, `Line ${payment.line.row}: ${WORDS.fields[name].toLowerCase()} is now a question for the builder.`), { focus: `ask-${key}` })
        : button(WORDS.desk.actions.reopen, () => ctx.store.dispatch({ type: "reopen", by: "reviewer", lineId: payment.line.id, field: name }, `Line ${payment.line.row}: ${WORDS.fields[name].toLowerCase()} reopened.`), { focus: `reopen-${key}` }),
    ),
  );
}

// ---------------------------------------------------------------- changing a field

function siteValueOf(choiceId: string): SiteValue | undefined {
  if (choiceId === "office") return { kind: "office" };
  if (choiceId === "not_a_site_cost") return { kind: "not_a_site_cost" };
  if (choiceId === "shared") return { kind: "shared", siteIds: [] };
  const m = /^site:(.+)$/.exec(choiceId);
  return m ? { kind: "site", siteId: m[1]! } : undefined;
}

function categoryValueOf(choiceId: string): CategoryValue | undefined {
  if (choiceId === "none") return { kind: "none" };
  const m = /^code:(.+)$/.exec(choiceId);
  return m ? { kind: "code", code: m[1]! } : undefined;
}

/** The editor a reviewer uses to fill or change a field. Nothing is chosen in advance, and it cannot be saved without a basis. */
function editor(ctx: Ctx, payment: Payment, name: FieldName): HTMLElement {
  const { input } = ctx.state;
  const key = `${payment.line.id}.${name}`;
  const current = payment[name];
  const options: { value: string; label: Child }[] =
    name === "site"
      ? siteChoices(input.profile).map((c) => ({ value: c.id, label: c.id === "shared" ? WORDS.fields.values.shared : c.label }))
      : name === "category"
        ? categoryChoices(input.profile).map((c) => ({ value: c.id, label: c.label }))
        : [];
  const bases: { value: string; label: Child }[] = [
    ...payment.receiptIds.map((id) => {
      const reading = input.receipts.find((r) => r.id === id);
      return { value: id, label: [plainTag(tag(id)), " ", reading ? paperName(reading) : "the paper"] as Child };
    }),
    ...payment.messageIds.map((id) => ({ value: id, label: [plainTag(tag(id)), " the message"] as Child })),
    { value: payment.line.id, label: [plainTag("B"), " ", WORDS.desk.labels.bankLineWords] as Child },
    { value: "told", label: WORDS.desk.labels.builderToldMe },
  ];
  const radio = (group: string, option: { value: string; label: Child }): HTMLElement =>
    h("label", { class: "choice" }, h("input", { class: "choice__input", type: "radio", name: group, value: option.value }), " ", option.label);

  const rule = h("p", { class: "editor__rule", role: "status" }, WORDS.errors.noBasis);
  const form = h(
    "form",
    { class: "editor" },
    name === "for"
      ? h("label", {}, h("span", { class: "label" }, WORDS.fields.for), h("input", { class: "input", type: "text", name: "value", value: current.state === "supported" ? current.text : "", dir: "auto", "data-focus": `editor-${key}` }))
      : h("fieldset", {}, h("legend", { class: "label" }, WORDS.fields[name]), h("div", { class: "choices" }, options.map((o) => radio("value", o)))),
    h("fieldset", {}, h("legend", { class: "label" }, WORDS.desk.labels.whatShowsThis), h("div", { class: "choices" }, bases.map((b) => radio("basis", b)))),
    rule,
    h(
      "div",
      { class: "btnrow" },
      h("button", { type: "submit", class: "btn btn--main" }, WORDS.desk.actions.save),
      h("button", { type: "button", class: "btn btn--bare", onclick: () => ctx.store.setUi({ editing: null }) }, WORDS.desk.actions.cancel, h("kbd", { class: "btn__key" }, "Esc")),
    ),
  );
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = new FormData(form);
    const raw = String(data.get("value") ?? "").trim();
    const basis = String(data.get("basis") ?? "");
    const value: FieldValue | undefined = name === "for" ? raw || undefined : name === "site" ? siteValueOf(raw) : categoryValueOf(raw);
    if (value === undefined) {
      rule.textContent = `Choose a value for ${WORDS.fields[name].toLowerCase()} first.`;
      return;
    }
    if (!basis) {
      rule.textContent = WORDS.errors.noBasis;
      return;
    }
    const refused = ctx.store.dispatch(
      { type: "correct", by: "reviewer", lineId: payment.line.id, field: name, value, basis: basis === "told" ? { toldByBuilder: true } : { evidenceId: basis } },
      `Line ${payment.line.row}: ${WORDS.fields[name].toLowerCase()} changed by the reviewer.`,
    );
    if (refused) rule.textContent = refused;
  });
  return form;
}

// ---------------------------------------------------------------- evidence: papers and messages

/** A part of a reading in words. A part that could not be read says so and is never filled in. */
function readingRow<T>(term: string, part: Read<T>, write: (value: T) => Child, compare: Child = null, same = false): HTMLElement | null {
  if (part.state === "absent") return null;
  const unread = part.state === "unsure" || part.state === "unreadable";
  return h(
    "div",
    { class: "reading__row" },
    h("dt", { class: "reading__term" }, term),
    unread || part.value === null ? h("dd", { class: "reading__value reading__value--unread" }, WORDS.fields.values.couldNotRead.toLowerCase()) : h("dd", { class: "reading__value" }, write(part.value)),
    compare ? h("dd", { class: cx("compare", same && "compare--same") }, same ? h("span", { class: "compare__sign", "aria-hidden": "true" }, "=") : null, compare) : null,
  );
}

/** How one paper's parts compare with a bank line, in short words. */
function comparisons(payment: Payment, reading: ReceiptReading): { supplier?: [string, boolean]; number?: [string, boolean]; date?: [string, boolean]; total?: [string, boolean]; balance?: [string, boolean] } {
  const line = payment.line;
  const out: ReturnType<typeof comparisons> = {};
  const same = WORDS.desk.reading.sameAsBankLine.toLowerCase();
  const supplier = trusted(reading.supplier);
  if (supplier) {
    const names = namesAgree(line.words, supplier);
    out.supplier = names === "agree" ? [same, true] : [names === "differ" ? "not the name on the bank line" : "cannot be compared with the bank line", false];
  }
  const refs = referencesAgree(line.reference, trusted(reading.number));
  out.number = refs === "agree" ? [same, true] : [refs === "differ" ? "not the number on the bank line" : WORDS.desk.reading.notOnBankLine.toLowerCase(), false];
  const date = trusted(reading.date);
  if (date) {
    const gap = daysBefore(date, line.date);
    const days = Math.abs(gap);
    out.date = gap === 0 ? ["the same day as the bank line", true] : [`${days} ${days === 1 ? "day" : "days"} ${gap > 0 ? "before" : "after"} the bank line`, false];
  }
  const amount = (value: number | null): [string, boolean] | undefined => {
    if (value === null) return undefined;
    const diff = value - line.amountMinor;
    return diff === 0 ? [same, true] : [`${formatMoney(Math.abs(diff))} ${diff > 0 ? "more" : "less"} than the bank line`, false];
  };
  const total = amount(trusted(reading.totalMinor));
  if (total) out.total = total;
  const balance = amount(trusted(reading.balanceMinor));
  if (balance) out.balance = balance;
  return out;
}

function photo(ctx: Ctx, reading: ReceiptReading): HTMLElement {
  const send = ctx.state.input.photoSends.find((s) => s.receiptId === reading.id);
  const caption = ctx.state.input.messages.find((m) => m.captionOf === reading.id);
  return h(
    "figure",
    { class: "photo" },
    h(
      "button",
      { type: "button", class: "photo__frame", "data-focus": `photo-${reading.id}`, "aria-label": `${WORDS.desk.actions.larger}: ${paperName(reading)}`, onclick: () => ctx.store.setUi({ zoom: reading.id }) },
      h("img", { src: `receipts/${reading.image}`, alt: `A picture of ${paperName(reading)} from ${trusted(reading.supplier) ?? "a supplier"}. ${WORDS.tags.madeUpSample}.`, loading: "lazy" }),
    ),
    h(
      "figcaption",
      { class: "photo__caption" },
      send ? `Sent by the ${WORDS.desk.roles[send.role].toLowerCase()} on ${shortDay(send.date)} at ${send.time}, ${caption ? `with message ${tag(caption.id)}` : "with no words"}. ` : "",
      "A drawn picture, not a real paper.",
    ),
  );
}

/** One linked paper: its photo, what was read from it, and how each part compares with the bank line. */
function paperPanel(ctx: Ctx, reading: ReceiptReading, payment: Payment): HTMLElement {
  const { result } = ctx.state;
  const second = result.secondPhotos.filter((s) => s.sameAs === reading.id).map((s) => s.receiptId);
  const cmp = comparisons(payment, reading);
  const checks = isUsable(reading) ? fitChecks(payment.line, reading) : [];
  const siteQuotes = new Set(
    FIELDS.flatMap((name) => {
      const field = payment[name];
      return field.state === "supported" && name === "site" ? field.evidence.filter((e) => e.kind === "receipt" && e.receiptId === reading.id).map((e) => (e.kind === "receipt" ? e.quote : "")) : [];
    }),
  );
  return h(
    "div",
    { class: "paper" },
    h(
      "div",
      { class: "paper__head" },
      plainTag(tag(reading.id)),
      h("h3", { class: "paper__title" }, `${paperName(reading)}, ${trusted(reading.supplier) ?? "supplier not read"}`),
      h("span", { class: "chip" }, WORDS.tags.madeUpSample.toLowerCase()),
    ),
    h(
      "dl",
      { class: "basis" },
      h("dt", { class: "basis__term" }, "Linked"),
      h(
        "dd",
        { class: "basis__words" },
        payment.linkedBy === "desk"
          ? "By the desk. This is the only paper that fits this line, and this is the only line it fits."
          : payment.linkedBy === "builder"
            ? "By the builder's word. The desk asked first."
            : "By the reviewer.",
        second.length > 0 ? ` ${second.map(tag).join(", ")} is a second photo of the same paper. It counts once.` : "",
      ),
      checks.length > 0 ? [h("dt", { class: "basis__term" }, WORDS.desk.labels.why), h("dd", { class: "basis__words" }, checks.map((c) => c.words).join(" "))] : null,
    ),
    h(
      "div",
      { class: "paper__body" },
      photo(ctx, reading),
      h(
        "div",
        { class: "reading" },
        h("p", { class: "label" }, reading.readBy === "typed" ? "Reading · typed by hand from the sample records" : `Reading · by ${reading.model ?? "a model"}${reading.readOn ? `, ${longDay(reading.readOn)}` : ""}, saved`),
        h(
          "dl",
          {},
          readingRow(WORDS.desk.reading.parts.supplier, reading.supplier, (v) => v, cmp.supplier?.[0], cmp.supplier?.[1]),
          readingRow(WORDS.desk.reading.parts.number, reading.number, (v) => v, cmp.number?.[0], cmp.number?.[1]),
          readingRow(WORDS.desk.reading.parts.date, reading.date, (v) => longDay(v), cmp.date?.[0], cmp.date?.[1]),
          readingRow(WORDS.desk.reading.parts.totalMinor, reading.totalMinor, (v) => formatMoney(v), cmp.total?.[0], cmp.total?.[1]),
          readingRow(WORDS.desk.reading.parts.paidBeforeMinor, reading.paidBeforeMinor, (v) => formatMoney(v)),
          readingRow(WORDS.desk.reading.parts.balanceMinor, reading.balanceMinor, (v) => formatMoney(v), cmp.balance?.[0], cmp.balance?.[1]),
          readingRow(WORDS.desk.reading.parts.paidInCash, reading.paidInCash, (v) => (v ? WORDS.states.yes : WORDS.states.no)),
          readingRow(WORDS.desk.reading.parts.againstNumber, reading.againstNumber, (v) => v),
          readingRow(WORDS.desk.reading.parts.sites, reading.sites, (v) => v.map((phrase, i) => [i > 0 ? h("br", {}) : null, siteQuotes.has(phrase) ? [h("mark", { class: "quoted" }, `"${phrase}"`), h("span", { class: "quoted__field" }, WORDS.fields.site)] : `"${phrase}"`])),
          readingRow(WORDS.desk.reading.parts.items, reading.items, (v) => v.map((item, i) => [i > 0 ? h("br", {}) : null, item.text])),
        ),
        reading.unreadableNotes.length > 0 ? h("p", { class: "second" }, reading.unreadableNotes.join(" "), " ", WORDS.desk.reading.neverEvidence) : null,
        h("p", { class: "second" }, WORDS.desk.reading.noAiCall),
      ),
    ),
    h(
      "div",
      { class: "btnrow" },
      button(WORDS.desk.actions.setAside, () => ctx.store.dispatch({ type: "set_aside", by: "reviewer", evidenceId: reading.id }, `${tag(reading.id)} is set aside. The desk now decides without it.`), { focus: `aside-${reading.id}` }),
      button(WORDS.desk.actions.unlink, () => ctx.store.dispatch({ type: "unlink", by: "reviewer", receiptId: reading.id }, `${tag(reading.id)} is unlinked from line ${payment.line.row}.`), { kind: "bare", focus: `unlink-${reading.id}` }),
    ),
  );
}

const checkLine = (c: FitCheck): HTMLElement =>
  h("li", { class: cx("check", !c.passed && "check--failed") }, h("span", { class: "check__sign", "aria-hidden": "true" }, c.passed ? "=" : "≠"), h("span", {}, c.words));

/** A paper that looks close to this payment. The desk never links it; the reviewer may. */
function nearPaper(ctx: Ctx, reading: ReceiptReading, checks: FitCheck[], payment: Payment): HTMLElement {
  const caption = ctx.state.input.messages.find((m) => m.captionOf === reading.id);
  const question = ctx.state.result.questions.find((q) => q.lineId === payment.line.id && q.state !== "answered" && q.receiptIds.includes(reading.id));
  return h(
    "div",
    { class: "near__paper" },
    h(
      "p",
      { class: "near__title" },
      plainTag(tag(reading.id)),
      ` ${paperName(reading)} · ${trusted(reading.supplier) ?? "supplier not read"} · ${trusted(reading.date) ? longDay(trusted(reading.date)!) : "date not read"} · ${amountToPay(reading) === null ? "amount not read" : `to pay ${formatMoney(amountToPay(reading)!)}`}`,
    ),
    h("ul", { class: "checks" }, checks.map(checkLine)),
    question ? h("p", { class: "second" }, `The desk asks the builder about this paper in Q${question.number}.`) : null,
    caption
      ? h(
          "div",
          { class: "message" },
          h("p", { class: "message__head" }, plainTag(tag(caption.id)), ` ${shortDay(caption.date)}, ${caption.time} · ${WORDS.desk.roles[caption.role].toLowerCase()} · sent with the photo of ${tag(reading.id)}`),
          h("blockquote", { class: "message__text message__text--fills-nothing", dir: "auto" }, caption.text),
          h("p", { class: "message__note" }, "This message came with a paper that is not linked to this payment. It fills nothing here."),
        )
      : null,
    h(
      "div",
      { class: "btnrow" },
      button(WORDS.desk.actions.lookAtIt, () => ctx.store.setUi({ zoom: reading.id }), { focus: `look-${reading.id}` }),
      payment.kind === "cash_withdrawal"
        ? null
        : button(WORDS.desk.actions.link, () => ctx.store.dispatch({ type: "link", by: "reviewer", lineId: payment.line.id, receiptId: reading.id }, `${tag(reading.id)} is linked to line ${payment.line.row} by the reviewer. The difference stays on the screen.`), { focus: `link-${reading.id}` }),
    ),
  );
}

/** A message with the exact words a field rests on underlined where they stand. */
function messageBlock(ctx: Ctx, messageId: string, payment: Payment): HTMLElement | null {
  const { input } = ctx.state;
  const message = input.messages.find((m) => m.id === messageId);
  if (!message) return null;
  const reading = input.messageReadings.find((r) => r.messageId === messageId);

  // Which words of this message a field of this payment rests on.
  const marks: { quote: string; field: FieldName }[] = [];
  for (const name of FIELDS) {
    const field = payment[name];
    if (field.state !== "supported") continue;
    for (const e of [...field.evidence, ...(field.differsFrom ?? [])]) {
      if (e.kind === "message" && e.messageId === messageId && !marks.some((m) => m.quote === e.quote && m.field === name)) marks.push({ quote: e.quote, field: name });
    }
  }
  const parts: Child[] = [];
  let rest = message.text;
  while (rest.length > 0) {
    let best: { at: number; quote: string; field: FieldName } | undefined;
    for (const m of marks) {
      const at = rest.indexOf(m.quote);
      if (at >= 0 && (!best || at < best.at)) best = { at, ...m };
    }
    if (!best) {
      parts.push(rest);
      break;
    }
    if (best.at > 0) parts.push(rest.slice(0, best.at));
    parts.push(h("mark", { class: "quoted" }, best.quote), h("span", { class: "quoted__field" }, WORDS.fields[best.field]));
    rest = rest.slice(best.at + best.quote.length);
  }
  const kind = reading?.kind ?? "noise";
  const builderSide = message.role === "owner" || message.role === "site_supervisor" || message.role === "office";
  const fills = marks.length > 0;
  const note = fills
    ? "Tied to this payment. The underlined words are what a field rests on."
    : kind !== "fact"
      ? `${WORDS.desk.messageKinds[kind]}, not something that happened. It is shown beside this payment and fills nothing.`
      : !builderSide
        ? "From outside the builder's side. It is shown beside this payment and fills nothing."
        : WORDS.desk.messageFillsNothing;
  return h(
    "div",
    { class: "message" },
    h("p", { class: "message__head" }, plainTag(tag(messageId)), ` ${shortDay(message.date)}, ${message.time} · ${WORDS.desk.roles[message.role].toLowerCase()}${message.captionOf ? ` · sent with the photo of ${tag(message.captionOf)}` : ""}`),
    h("blockquote", { class: cx("message__text", !fills && "message__text--fills-nothing"), dir: "auto" }, parts),
    h("p", { class: "message__note" }, note),
    h("div", { class: "btnrow" }, button(WORDS.desk.actions.setAside, () => ctx.store.dispatch({ type: "set_aside", by: "reviewer", evidenceId: messageId }, `${tag(messageId)} is set aside. The desk now decides without it.`), { kind: "bare", focus: `aside-${messageId}` })),
  );
}

// ---------------------------------------------------------------- the desk pane

function historyWords(ctx: Ctx, payment: Payment): string {
  const { result } = ctx.state;
  const supported = FIELDS.filter((name) => payment[name].state === "supported" && payment[name].state === "supported").length;
  const parts: string[] = [];
  const asks = waitingCount(ctx, payment);
  parts.push(asks > 0 ? `the desk filled in ${supported} of 3 fields and asks ${asks} ${asks === 1 ? "question" : "questions"}` : `the desk and the answers fill all 3 fields`);
  for (const action of ctx.state.actions) {
    if (action.type === "answer") {
      const question = result.questions.find((q) => q.id === action.questionId);
      if (question?.lineId !== payment.line.id) continue;
      const label = question.choices.find((c) => c.id === action.choiceId)?.label ?? action.choiceId;
      parts.push(`${action.by === "builder" ? "the builder" : "the reviewer"} answered Q${question.number}: "${label}"`);
    } else if ("lineId" in action && action.lineId === payment.line.id) {
      if (action.type === "correct") parts.push(`the reviewer changed ${WORDS.fields[action.field].toLowerCase()}`);
      else if (action.type === "ask") parts.push(`the reviewer turned ${WORDS.fields[action.field].toLowerCase()} into a question`);
      else if (action.type === "reopen") parts.push(`the reviewer reopened ${WORDS.fields[action.field].toLowerCase()}`);
      else if (action.type === "link") parts.push(`the reviewer linked ${tag(action.receiptId)}`);
    }
  }
  const text = parts.join("; ");
  return `${WORDS.desk.labels.history}: ${text}. ${payment.lookedAt ? WORDS.desk.personLooked : WORDS.desk.nobodyLooked}`;
}

function deskPane(ctx: Ctx, payment: Payment): HTMLElement {
  const { result, input, ui } = ctx.state;
  const total = result.payments.length;
  const prev = result.payments.find((p) => p.line.row === payment.line.row - 1);
  const next = result.payments.find((p) => p.line.row === payment.line.row + 1);
  const aside = result.setAside.filter((id) => input.receipts.some((r) => r.id === id) || input.messages.some((m) => m.id === id));
  const papers = payment.receiptIds.map((id) => input.receipts.find((r) => r.id === id)).filter((r): r is ReceiptReading => r !== undefined);
  const near = payment.nearPapers
    .map((n) => ({ reading: input.receipts.find((r) => r.id === n.receiptId), checks: n.checks }))
    .filter((n): n is { reading: ReceiptReading; checks: FitCheck[] } => n.reading !== undefined);
  const canAccept = FIELDS.some((name) => payment[name].state === "supported") && !payment.lookedAt;

  return h(
    "article",
    { class: "pane workspace__pane desk", "data-scroll": "desk", "aria-label": `Line ${payment.line.row} of ${total}` },
    h(
      "nav",
      { class: "desk__nav", "aria-label": "Move between payments" },
      h("a", { class: "btn btn--bare narrow-only", href: "#/desk" }, WORDS.desk.narrow.backToAll),
      h("span", { class: "second num" }, `${payment.line.row} of ${total}`),
      prev ? linkButton(WORDS.desk.narrow.previous, { name: "desk", line: prev.line.row }, { kind: "bare" }) : null,
      next ? linkButton(WORDS.desk.narrow.next, { name: "desk", line: next.line.row }, { kind: "bare" }) : null,
    ),
    h(
      "header",
      { class: "desk__head" },
      h("p", { class: "desk__num" }, payment.line.row),
      h("p", { class: "desk__date" }, `${shortDay(payment.line.date)} ${payment.line.date.slice(0, 4)}`),
      h("p", { class: "desk__words bankwords" }, payment.line.words),
      h("p", { class: "desk__amount" }, amountWords(payment.line)),
      h("p", { class: "desk__status" }, trio(payment), " ", statusWords(ctx, payment)),
    ),
    h(
      "div",
      { class: "fields" },
      FIELDS.map((name, i) => fieldRow(ctx, payment, name, i)),
    ),
    payment.notices.length + payment.accountantNotes.length > 0
      ? h(
          "section",
          { class: "desk__section", "aria-label": WORDS.desk.labels.notices },
          payment.notices.map((notice) => h("p", { class: "draftline" }, notice)),
          payment.accountantNotes.map((note) => h("p", { class: "draftline" }, h("strong", {}, `${WORDS.desk.labels.forYourAccountant}: `), note)),
        )
      : null,
    h(
      "section",
      { class: "desk__section", "aria-label": WORDS.desk.labels.paper },
      papers.length > 0 ? papers.map((reading) => paperPanel(ctx, reading, payment)) : h("p", { class: "empty" }, "No paper is linked to this payment."),
    ),
    h(
      "section",
      { class: "desk__section", "aria-label": WORDS.desk.labels.messages },
      payment.messageIds.length > 0 ? payment.messageIds.map((id) => messageBlock(ctx, id, payment)) : h("p", { class: "empty" }, "No message is tied to this payment."),
    ),
    near.length > 0
      ? h(
          "section",
          { class: "desk__section", "aria-label": WORDS.desk.labels.nearlyTheSame },
          h("h3", { class: "label" }, WORDS.desk.labels.nearlyTheSame),
          h("div", { class: "near" }, near.map((n) => nearPaper(ctx, n.reading, n.checks, payment))),
        )
      : null,
    aside.length > 0
      ? h(
          "section",
          { class: "desk__section", "aria-label": WORDS.states.setAside },
          h("h3", { class: "label" }, WORDS.states.setAside),
          aside.map((id) =>
            h(
              "p",
              { class: "btnrow" },
              plainTag(tag(id)),
              h("span", {}, WORDS.desk.setAsideNote),
              button(WORDS.desk.actions.putBack, () => ctx.store.dispatch({ type: "put_back", by: "reviewer", evidenceId: id }, `${tag(id)} is back on the desk.`), { focus: `back-${id}` }),
            ),
          ),
        )
      : null,
    h(
      "footer",
      { class: "desk__foot" },
      h("p", { class: "history" }, historyWords(ctx, payment)),
      button(WORDS.desk.actions.acceptLine, () => acceptLine(ctx, payment), {
        kind: canAccept ? "main" : "quiet",
        key: "Enter",
        focus: "accept-line",
        ...(canAccept ? {} : { off: payment.lookedAt ? "A person has already looked at this line." : "There is nothing to accept yet: every field is a question." }),
      }),
    ),
    ui.zoom ? zoom(ctx, ui.zoom) : null,
  );
}

/** A photo opened large. Escape or a click closes it. */
export function zoom(ctx: Ctx, receiptId: string): HTMLElement {
  const reading = ctx.state.input.receipts.find((r) => r.id === receiptId);
  const close = (): void => ctx.store.setUi({ zoom: null });
  return h(
    "div",
    { class: "zoom", role: "dialog", "aria-modal": "true", "aria-label": reading ? paperName(reading) : "Paper", onclick: close },
    h("img", { class: "zoom__img", src: `receipts/${reading?.image ?? ""}`, alt: reading ? `${paperName(reading)}. ${WORDS.tags.madeUpSample}.` : "" }),
    button(WORDS.desk.actions.close, close, { kind: "main", focus: "zoom-close" }),
  );
}

export function renderDesk(ctx: Ctx): HTMLElement {
  const selected = selectedPayment(ctx);
  // On a wide screen there is always a payment on the desk.
  if (!selected && window.matchMedia("(min-width: 720px)").matches) {
    const first = ctx.state.result.payments[0];
    if (first) queueMicrotask(() => go({ name: "desk", line: first.line.row }));
  }
  return h(
    "div",
    { class: "shell" },
    topbar(ctx),
    h("main", { class: "page", id: "payments" }, h("div", { class: "workspace" }, statement(ctx, selected), selected ? deskPane(ctx, selected) : null)),
    statusLine(ctx, "↑ ↓ move · W next waiting line · Enter accept line"),
  );
}

/** Keys on the desk. They are off while the reader types in a box. */
export function deskKeys(ctx: Ctx, event: KeyboardEvent): void {
  const target = event.target as HTMLElement | null;
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  if (event.key === "Escape") {
    if (ctx.state.ui.zoom || ctx.state.ui.editing) ctx.store.setUi({ zoom: null, editing: null });
    return;
  }
  if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable)) return;
  const payments = ctx.state.result.payments;
  const row = ctx.route.line ?? 0;
  const move = (to: Payment | undefined): void => {
    if (!to) return;
    event.preventDefault();
    go({ name: "desk", line: to.line.row });
  };
  const key = event.key.toLowerCase();
  if (key === "arrowdown" || key === "j") move(payments.find((p) => p.line.row === row + 1));
  else if (key === "arrowup" || key === "k") move(payments.find((p) => p.line.row === row - 1));
  else if (key === "w") move(nextLine(ctx.state.result, row, (p) => p.status === "WAITING" && p.line.row !== row));
  else if (key === "n") move(nextLine(ctx.state.result, row, (p) => !p.lookedAt && p.line.row !== row));
  else if (key === "enter" && target?.tagName !== "BUTTON" && target?.tagName !== "A") {
    const payment = payments.find((p) => p.line.id === lineIdOf(row));
    if (payment && !payment.lookedAt && FIELDS.some((name) => payment[name].state === "supported")) {
      event.preventDefault();
      acceptLine(ctx, payment);
    }
  }
}
