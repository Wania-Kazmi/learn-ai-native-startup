// The hard checks. SPEC.md section 9.
//
// They run at the end of every build, on the finished result. If one fails, the
// spreadsheet is not offered. Each one compares the result with something it was
// not built from (the import's own control totals, the raw readings, the rule
// book), because a check that compares data with itself proves nothing.
// Checks K11 and K12 are about the spreadsheet itself and live in workbook.ts.
import { formatMoney } from "./money.ts";
import { receiptWords, trusted } from "./readings.ts";
import { ruleById } from "./rules.ts";
import { quoteIsIn } from "./text.ts";
import type { CheckResult, DeskResult, Evidence, Payment, Supported, WeekInput } from "./types.ts";
import type { View } from "./view.ts";

type Checked = Omit<DeskResult, "rejectedActions" | "checks">;

const supportedFields = (payment: Payment): { name: string; field: Supported<unknown> }[] =>
  (["for", "site", "category"] as const)
    .map((name) => ({ name, field: payment[name] }))
    .filter((f): f is { name: "for" | "site" | "category"; field: Supported<never> } => f.field.state === "supported");

export function runChecks(input: WeekInput, view: View, result: Checked): CheckResult[] {
  const bank = input.bank;
  const checks: CheckResult[] = [];
  const check = (id: string, title: string, problems: string[], good: string): void => {
    checks.push({ id, title, passed: problems.length === 0, detail: problems.length === 0 ? good : problems.slice(0, 3).join(" ") });
  };

  // K1: every bank line once, in bank order.
  {
    const problems: string[] = [];
    const ids = result.payments.map((p) => p.line.id);
    for (const line of bank.lines) {
      const times = ids.filter((id) => id === line.id).length;
      if (times === 0) problems.push(`Line ${line.row} is missing.`);
      if (times > 1) problems.push(`Line ${line.row} is there ${times} times.`);
    }
    if (ids.length !== bank.control.count) problems.push(`The bank export has ${bank.control.count} lines. The result has ${ids.length}.`);
    if (problems.length === 0 && !ids.every((id, i) => id === bank.lines[i]?.id)) problems.push("The lines are not in the bank's order.");
    check("K1", "Every bank line is here once, in the bank's order", problems, `${ids.length} of ${bank.control.count} lines`);
  }

  // K2: no bank fact has changed.
  {
    const problems: string[] = [];
    const original = new Map(bank.lines.map((line) => [line.id, line]));
    for (const { line } of result.payments) {
      const was = original.get(line.id);
      if (!was) continue;
      if (was.date !== line.date || was.words !== line.words || was.amountMinor !== line.amountMinor || was.direction !== line.direction) {
        problems.push(`Line ${line.row} does not match the bank export.`);
      }
    }
    check("K2", "No date, description or amount differs from the bank export", problems, "All the same");
  }

  // K3: money out and money in equal the import's control totals.
  {
    const problems: string[] = [];
    let out = 0;
    let moneyIn = 0;
    for (const { line } of result.payments) {
      if (line.direction === "out") out += line.amountMinor;
      else moneyIn += line.amountMinor;
    }
    if (out !== bank.control.outMinor) problems.push(`Bank export: ${formatMoney(bank.control.outMinor)} out. Result: ${formatMoney(out)} out.`);
    if (moneyIn !== bank.control.inMinor) problems.push(`Bank export: ${formatMoney(bank.control.inMinor)} in. Result: ${formatMoney(moneyIn)} in.`);
    const { openingMinor, closingMinor } = bank.control;
    if (openingMinor !== undefined && closingMinor !== undefined && openingMinor + moneyIn - out !== closingMinor) {
      problems.push("The opening balance, the money in and the money out do not give the closing balance.");
    }
    check("K3", "Money out and money in are the same as the bank export", problems, `${formatMoney(out)} out, ${formatMoney(moneyIn)} in`);
  }

  // K4: every receipt is in exactly one place, and no paper backs more money than it shows.
  {
    const problems: string[] = [];
    const linked = new Map<string, number>();
    for (const payment of result.payments) {
      for (const id of payment.receiptIds) linked.set(id, (linked.get(id) ?? 0) + payment.line.amountMinor);
    }
    const second = new Set(result.secondPhotos.map((s) => s.receiptId));
    const unused = new Set(result.unusedReceipts.map((u) => u.receiptId));
    const aside = new Set(result.setAside);
    for (const reading of input.receipts) {
      const places = [linked.has(reading.id), second.has(reading.id), unused.has(reading.id), aside.has(reading.id)].filter(Boolean).length;
      if (places !== 1) problems.push(`Paper ${reading.id} is in ${places} places.`);
    }
    for (const [id, backed] of linked) {
      const reading = view.receipts.get(id);
      const total = reading ? trusted(reading.totalMinor) : null;
      if (total === null) problems.push(`Paper ${id} is linked but its total cannot be trusted.`);
      else if (backed > total) problems.push(`Paper ${id} shows ${formatMoney(total)} but backs ${formatMoney(backed)}.`);
    }
    check("K4", "Every paper is in one place, and none backs more money than it shows", problems, `${input.receipts.length} papers`);
  }

  // K5: every supported field has a rule, a reason and evidence the rule allows; every quote is in its source.
  // K8: no unsure reading is evidence (a quote from an unsure part is not among the paper's trusted words).
  {
    const problems: string[] = [];
    const unsure: string[] = [];
    const lineWords = new Map(bank.lines.map((line) => [line.id, line.words]));
    const quoteHolds = (e: Evidence, lineId: string): boolean => {
      if (e.kind === "receipt") {
        const reading = view.receipts.get(e.receiptId);
        return reading !== undefined && receiptWords(reading).some((words) => quoteIsIn(e.quote, words));
      }
      if (e.kind === "message") {
        const message = view.messages.get(e.messageId);
        return message !== undefined && quoteIsIn(e.quote, message.message.text);
      }
      if (e.kind === "bank") return quoteIsIn(e.quote, lineWords.get(e.lineId) ?? "") && e.lineId === lineId;
      if (e.kind === "follows") return lineWords.has(e.lineId);
      return e.quote.trim().length > 0;
    };
    for (const payment of result.payments) {
      for (const { name, field } of supportedFields(payment)) {
        const where = `Line ${payment.line.row}, ${name}`;
        const rules = field.ruleIds.map(ruleById);
        if (rules.length === 0 || rules.some((rule) => rule === undefined)) problems.push(`${where}: no rule from the rule book.`);
        if (field.why.trim().length === 0) problems.push(`${where}: no reason.`);
        if (field.evidence.length === 0) problems.push(`${where}: no evidence.`);
        for (const e of field.evidence) {
          if (!rules.some((rule) => rule?.allows.includes(e.kind))) problems.push(`${where}: evidence of a kind its rule does not allow.`);
          if (!quoteHolds(e, payment.line.id)) {
            problems.push(`${where}: a quote that is not in its source.`);
            if (e.kind === "receipt") unsure.push(`${where}: rests on a part of paper ${e.receiptId} that cannot be trusted.`);
          }
        }
        if (field.by !== "desk" && field.by !== "builder" && field.by !== "reviewer") unsure.push(`${where}: a value with no known origin.`);
      }
    }
    check("K5", "Nothing is filled in without a rule, a reason and quoted evidence", problems, `${result.payments.reduce((n, p) => n + supportedFields(p).length, 0)} fields`);
    check("K8", "No unsure reading is used as evidence, and no value came from a model", unsure, "None");
  }

  // K6: every waiting field points at one open question that settles it, and every open question settles a waiting field.
  {
    const problems: string[] = [];
    const open = new Map(result.questions.filter((q) => q.state !== "answered").map((q) => [q.id, q]));
    const waiting = new Set<string>();
    for (const payment of result.payments) {
      for (const name of ["for", "site", "category"] as const) {
        const field = payment[name];
        if (field.state !== "question") continue;
        waiting.add(`${payment.line.id}|${name}`);
        const question = open.get(field.questionId);
        if (!question) problems.push(`Line ${payment.line.row}, ${name}: waits on a question that is not open.`);
        else if (!question.settles.some((s) => s.lineId === payment.line.id && s.field === name)) problems.push(`Line ${payment.line.row}, ${name}: its question does not settle it.`);
      }
    }
    for (const question of open.values()) {
      if (!question.settles.some((s) => waiting.has(`${s.lineId}|${s.field}`))) problems.push(`Question ${question.number} settles no waiting field.`);
    }
    if (new Set(result.questions.map((q) => q.id)).size !== result.questions.length) problems.push("Two questions share one id.");
    check("K6", "Every waiting field has exactly one open question", problems, `${open.size} open questions`);
  }

  // K7: every category and site is one the builder has.
  {
    const problems: string[] = [];
    const codes = new Set(input.profile.categories.map((c) => c.code));
    const sites = new Set(input.profile.sites.map((s) => s.id));
    for (const payment of result.payments) {
      if (payment.category.state === "supported" && payment.category.value.kind === "code" && !codes.has(payment.category.value.code)) {
        problems.push(`Line ${payment.line.row}: category ${payment.category.value.code} is not on the builder's list.`);
      }
      if (payment.site.state === "supported") {
        const value = payment.site.value;
        const ids = value.kind === "site" ? [value.siteId] : value.kind === "shared" ? value.siteIds : [];
        if (!ids.every((id) => sites.has(id))) problems.push(`Line ${payment.line.row}: a site that is not on the builder's list.`);
      }
    }
    check("K7", "Every category and every site is one of the builder's own", problems, "All known");
  }

  // K9: the groups add up.
  {
    const problems: string[] = [];
    const s = result.siteSummary;
    const sum = (values: number[]): number => values.reduce((a, b) => a + b, 0);
    if (sum(s.groups.map((g) => g.outMinor)) !== bank.control.outMinor) problems.push("Money out by site does not add up to the bank export's money out.");
    if (sum(s.groups.map((g) => g.inMinor)) !== bank.control.inMinor) problems.push("Money in by site does not add up to the bank export's money in.");
    if (sum(s.byBasis.map((g) => g.outMinor)) !== bank.control.outMinor) problems.push("Money out by what it rests on does not add up to the bank export's money out.");
    for (const g of s.groups) {
      if (sum(Object.values(g.outByCategory)) !== g.outMinor) problems.push(`${g.label}: its categories do not add up to its money out.`);
    }
    check("K9", "Money by site adds up to the bank export, with nothing left out", problems, `${formatMoney(s.outMinor)} out in ${s.groups.length} groups`);
  }

  // K10: Checked means all three fields are supported; Looked at means every supported field was accepted.
  {
    const problems: string[] = [];
    for (const payment of result.payments) {
      const fields = supportedFields(payment);
      if ((payment.status === "CHECKED") !== (fields.length === 3)) problems.push(`Line ${payment.line.row}: its status does not match its fields.`);
      if (payment.lookedAt && !fields.every((f) => f.field.accepted)) problems.push(`Line ${payment.line.row}: marked as looked at, but a field was not accepted.`);
    }
    check("K10", "Checked means all three fields rest on evidence", problems, `${result.payments.filter((p) => p.status === "CHECKED").length} checked`);
  }

  const order = ["K1", "K2", "K3", "K4", "K5", "K6", "K7", "K8", "K9", "K10"];
  return checks.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
}
