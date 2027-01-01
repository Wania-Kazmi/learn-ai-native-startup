// Breaks one thing on a COPY of a good result, to prove the checks catch it.
//
// The tests use these, and so do the "Try to break it" buttons on the screens.
// Nothing here ever touches the real result: every function copies first.
import { buildView } from "./view.ts";
import { runChecks } from "./checks.ts";
import type { Workbook } from "./workbook.ts";
import type { Action, CheckResult, DeskResult, Supported, WeekInput } from "./types.ts";

// The result is plain data, so a text round trip makes a full copy.
const copy = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

export type Sabotage =
  | "remove_line"
  | "double_line"
  | "change_amount"
  | "fill_without_evidence"
  | "false_quote"
  | "paper_on_two_lines"
  | "drop_question"
  | "unknown_category"
  | "wrong_group_total"
  | "false_status";

/** Which check each kind of damage must trip. */
export const TRIPS: Record<Sabotage, string> = {
  remove_line: "K1",
  double_line: "K1",
  change_amount: "K2",
  fill_without_evidence: "K5",
  false_quote: "K5",
  paper_on_two_lines: "K4",
  drop_question: "K6",
  unknown_category: "K7",
  wrong_group_total: "K9",
  false_status: "K10",
};

export function sabotage(result: DeskResult, how: Sabotage): DeskResult {
  const out = copy(result);
  const waiting = out.payments.find((p) => p.status === "WAITING");
  const withPaper = out.payments.find((p) => p.receiptIds.length > 0 && p.site.state === "supported" && p.site.evidence.some((e) => e.kind === "receipt"));
  switch (how) {
    case "remove_line":
      out.payments.splice(Math.min(7, out.payments.length - 1), 1);
      break;
    case "double_line":
      out.payments.splice(1, 0, copy(out.payments[0]!));
      break;
    case "change_amount":
      out.payments[0]!.line.amountMinor += 1;
      break;
    case "fill_without_evidence": {
      // The very thing the desk promises never to do: a value with nothing behind it.
      const field = waiting && (["for", "site", "category"] as const).find((name) => waiting[name].state === "question");
      if (waiting && field) {
        const guess: Supported<unknown> = {
          state: "supported",
          value: field === "for" ? "Probably small site items" : field === "site" ? { kind: "office" } : { kind: "code", code: "6010" },
          text: "A guess",
          ruleIds: [],
          draft: false,
          evidence: [],
          why: "",
          by: "desk",
          basis: "bank",
          accepted: false,
        };
        (waiting as unknown as Record<string, unknown>)[field] = guess;
      }
      break;
    }
    case "false_quote":
      if (withPaper && withPaper.site.state === "supported") {
        const e = withPaper.site.evidence.find((x) => x.kind === "receipt");
        if (e && e.kind === "receipt") e.quote = "Deliver to: Plot 99";
      }
      break;
    case "paper_on_two_lines":
      if (withPaper) {
        const other = out.payments.find((p) => p !== withPaper && p.receiptIds.length === 0 && p.line.direction === withPaper.line.direction);
        other?.receiptIds.push(withPaper.receiptIds[0]!);
      }
      break;
    case "drop_question": {
      const open = out.questions.findIndex((q) => q.state !== "answered");
      if (open >= 0) out.questions.splice(open, 1);
      break;
    }
    case "unknown_category": {
      const p = out.payments.find((x) => x.category.state === "supported" && x.category.value.kind === "code");
      if (p && p.category.state === "supported") p.category.value = { kind: "code", code: "9999" };
      break;
    }
    case "wrong_group_total": {
      const group = out.siteSummary.groups.find((g) => g.outMinor > 0);
      if (group) group.outMinor -= 1;
      break;
    }
    case "false_status":
      if (waiting) waiting.status = "CHECKED";
      break;
  }
  return out;
}

/** Runs the hard checks again on a result that may have been damaged. */
export function recheck(input: WeekInput, actions: Action[], result: DeskResult): CheckResult[] {
  const rejected = new Set(result.rejectedActions.map((r) => r.seq));
  const view = buildView(
    input,
    [...actions].sort((a, b) => a.seq - b.seq).filter((a) => !rejected.has(a.seq)),
  );
  return runChecks(input, view, result);
}

export type SheetSabotage = "remove_row" | "change_amount" | "drop_question_row";

/** The same idea for the spreadsheet's own rows. */
export function sabotageWorkbook(workbook: Workbook, how: SheetSabotage): Workbook {
  const out = copy(workbook);
  const [payments, questions] = out.sheets;
  if (how === "remove_row") {
    payments.rows.splice(Math.min(7, out.paymentRows - 1), 1);
    out.paymentRows -= 1;
  } else if (how === "change_amount") {
    const row = payments.rows.find((r) => typeof r[3] === "number");
    if (row) row[3] = (row[3] as number) + 0.01;
  } else {
    const at = questions.rows.findIndex((r) => /^Q\d+$/.test(String(r[0] ?? "")) && ["Open", "Not sure yet"].includes(String(r[14])));
    if (at >= 0) questions.rows.splice(at, 1);
  }
  return out;
}
