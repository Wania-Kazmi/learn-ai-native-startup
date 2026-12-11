// How a bank line finds its paper. SPEC.md section 8.3.
//
// Decided over the whole week at once, so the order the files arrive in never
// matters. The desk links a paper to a line only when the fit is the only one on
// both sides. Every tie and every near miss becomes a question: the desk never
// picks.
import { daysApart, daysBefore, longDay } from "./dates.ts";
import { formatMoney } from "./money.ts";
import { amountToPay, isUsable, paperName, trusted, whyNotUsable } from "./readings.ts";
import { DATE_WINDOW_DAYS, FAR_DAYS, matchBankWords } from "./rules.ts";
import { namesAgree, referencesAgree } from "./text.ts";
import type { BankLine, FitCheck, LineKind, Minor, NearPaper, ReceiptReading } from "./types.ts";
import type { View } from "./view.ts";

export type NearHow = "amount" | "date" | "name" | "reference";

export interface LinkAnswer {
  questionId: string;
  choiceId: string;
  seq: number;
}

export interface LinkResult {
  /** The kind of each line, from the bank's own words. */
  kinds: Map<string, LineKind>;
  /** Papers linked to each line. */
  linked: Map<string, { receiptIds: string[]; by: "desk" | "builder" | "reviewer" }>;
  /** A second photo, and the paper it repeats. */
  secondPhotos: Map<string, string>;
  /** Lines with two or more papers that fit: the desk asks which one. */
  whichPaper: Map<string, string[]>;
  /** Lines with exactly one near miss: the desk asks whether it is the paper. */
  nearMiss: Map<string, { receiptId: string; how: NearHow }>;
  /** Cash lines and the one bill that says it received the same sum in cash. */
  cashBill: Map<string, string>;
  /** Why each paper that backs no line backs none. */
  unused: Map<string, string>;
  /** Papers that look close to a line and are not linked to it. */
  nearPapers: Map<string, NearPaper[]>;
  /** For a paper linked although its amount differs: the reason the builder gave. */
  differs: Map<string, string>;
}

const directionFits = (line: BankLine, reading: ReceiptReading): boolean =>
  (trusted(reading.kind) === "money_back") === (line.direction === "in");

const markedCash = (reading: ReceiptReading): boolean => trusted(reading.paidInCash) === true;

interface Compared {
  amountOk: boolean;
  /** Days the paper is dated before the bank line. Negative when it is dated after. */
  gap: number;
  dateOk: boolean;
  names: "agree" | "differ" | "unknown";
  refs: "agree" | "differ" | "none";
}

function compare(line: BankLine, reading: ReceiptReading): Compared {
  const gap = daysBefore(trusted(reading.date)!, line.date);
  return {
    amountOk: amountToPay(reading) === line.amountMinor,
    gap,
    dateOk: Math.abs(gap) <= DATE_WINDOW_DAYS,
    names: namesAgree(line.words, trusted(reading.supplier)!),
    refs: referencesAgree(line.reference, trusted(reading.number)),
  };
}

/** A paper and a line fit strongly when everything agrees and nothing differs. */
function strongFit(line: BankLine, reading: ReceiptReading): boolean {
  if (!directionFits(line, reading) || markedCash(reading)) return false;
  const c = compare(line, reading);
  return c.amountOk && c.dateOk && (c.names === "agree" || c.refs === "agree") && c.names !== "differ" && c.refs !== "differ";
}

/** Off in exactly one way, or not a near miss at all. */
function nearMissHow(line: BankLine, reading: ReceiptReading): NearHow | undefined {
  if (!directionFits(line, reading) || markedCash(reading)) return undefined;
  const c = compare(line, reading);
  const nameOk = c.names === "agree";
  const refDiffers = c.refs === "differ";
  if (!c.amountOk && c.dateOk && nameOk && !refDiffers) return "amount";
  if (c.amountOk && c.gap > DATE_WINDOW_DAYS && c.gap <= FAR_DAYS && nameOk && !refDiffers) return "date";
  if (c.amountOk && c.dateOk && !nameOk && !refDiffers) return "name";
  if (c.amountOk && c.dateOk && nameOk && refDiffers) return "reference";
  return undefined;
}

/** Each check between a paper and a line, in plain words, for "Nearly the same, not linked". */
export function fitChecks(line: BankLine, reading: ReceiptReading): FitCheck[] {
  const c = compare(line, reading);
  const checks: FitCheck[] = [];
  checks.push({
    what: "name",
    passed: c.names === "agree",
    words: c.names === "agree" ? "The name is the same." : c.names === "differ" ? "The name is different." : "The name cannot be compared.",
  });
  const days = Math.abs(c.gap);
  checks.push({
    what: "date",
    passed: c.dateOk,
    words:
      c.gap === 0
        ? "The day is the same."
        : `It is dated ${days} ${days === 1 ? "day" : "days"} ${c.gap > 0 ? "before" : "after"} the bank line.`,
  });
  const toPay = amountToPay(reading)!;
  const difference = toPay - line.amountMinor;
  checks.push({
    what: "amount",
    passed: c.amountOk,
    words:
      difference === 0
        ? "The amount is the same."
        : `The amount is ${formatMoney(Math.abs(difference))} ${difference > 0 ? "more" : "less"} than the bank line.`,
  });
  if (c.refs !== "none") {
    checks.push({ what: "reference", passed: c.refs === "agree", words: c.refs === "agree" ? "The number is the same." : "The number is different." });
  }
  if (markedCash(reading)) checks.push({ what: "cash", passed: false, words: "It is marked as paid in cash." });
  return checks;
}

/** The bank amounts a paper may back can never add up to more than its total. */
export function capHolds(reading: ReceiptReading, alreadyLinked: Minor, adding: Minor): boolean {
  const total = trusted(reading.totalMinor);
  return total !== null && alreadyLinked + adding <= total;
}

export function linkReceipts(
  view: View,
  manual: { links: Map<string, string[]>; unlinked: Set<string> },
  answers: LinkAnswer[],
): LinkResult {
  const lines = view.input.bank.lines;
  const lineById = new Map(lines.map((line) => [line.id, line]));
  const result: LinkResult = {
    kinds: new Map(),
    linked: new Map(),
    secondPhotos: new Map(),
    whichPaper: new Map(),
    nearMiss: new Map(),
    cashBill: new Map(),
    unused: new Map(),
    nearPapers: new Map(),
    differs: new Map(),
  };

  for (const line of lines) {
    const matched = view.setAside.has(line.id) ? undefined : matchBankWords(line);
    result.kinds.set(line.id, matched?.kind ?? "ordinary");
  }
  const takesPapers = (line: BankLine): boolean => {
    const kind = result.kinds.get(line.id);
    return kind !== "cash_withdrawal" && kind !== "owner_transfer";
  };

  // 1. Papers the desk may fit. The rest are listed with the reason.
  const usable: ReceiptReading[] = [];
  for (const reading of view.receipts.values()) {
    if (isUsable(reading)) usable.push(reading);
    else result.unused.set(reading.id, whyNotUsable(reading));
  }

  // 2. The same paper photographed twice counts once.
  const papers: ReceiptReading[] = [];
  for (const reading of usable) {
    const first = papers.find(
      (p) =>
        namesAgree(trusted(p.supplier)!, trusted(reading.supplier)!) === "agree" &&
        referencesAgree(trusted(p.number), trusted(reading.number)) === "agree" &&
        trusted(p.date) === trusted(reading.date) &&
        trusted(p.totalMinor) === trusted(reading.totalMinor),
    );
    if (first) result.secondPhotos.set(reading.id, first.id);
    else papers.push(reading);
  }
  const paperById = new Map(papers.map((p) => [p.id, p]));

  // How much bank money each paper already backs.
  const backed = new Map<string, Minor>();
  const link = (lineId: string, receiptId: string, by: "desk" | "builder" | "reviewer"): void => {
    const entry = result.linked.get(lineId) ?? { receiptIds: [], by };
    if (!entry.receiptIds.includes(receiptId)) entry.receiptIds.push(receiptId);
    // A reviewer's link outranks the builder's word, which outranks the desk's own link.
    if (by === "reviewer" || (by === "builder" && entry.by === "desk")) entry.by = by;
    result.linked.set(lineId, entry);
    backed.set(receiptId, (backed.get(receiptId) ?? 0) + lineById.get(lineId)!.amountMinor);
  };

  // 3. The reviewer's own links and unlinks come first.
  const handled = new Set<string>(manual.unlinked);
  for (const [receiptId, lineIds] of manual.links) {
    const reading = paperById.get(receiptId) ?? view.receipts.get(receiptId);
    if (!reading || result.secondPhotos.has(receiptId)) continue;
    for (const lineId of lineIds) {
      const line = lineById.get(lineId);
      // The backing cap: a link that would make the paper back more money than it shows does not take hold.
      if (!line || !capHolds(reading, backed.get(receiptId) ?? 0, line.amountMinor)) continue;
      link(lineId, receiptId, "reviewer");
      handled.add(receiptId);
      result.unused.delete(receiptId);
    }
  }
  for (const receiptId of manual.unlinked) {
    if (view.receipts.has(receiptId) && !result.secondPhotos.has(receiptId)) result.unused.set(receiptId, "Unlinked by the reviewer.");
  }
  const free = papers.filter((p) => !handled.has(p.id));
  const openLines = lines.filter((line) => takesPapers(line) && !result.linked.has(line.id));

  // 4. Strong fits, over the whole week.
  const candidates = new Map<string, string[]>();
  const candidateOf = new Map<string, string[]>();
  for (const line of openLines) {
    let fits = free.filter((p) => strongFit(line, p));
    const byNumber = fits.filter((p) => referencesAgree(line.reference, trusted(p.number)) === "agree");
    if (byNumber.length > 0) fits = byNumber;
    if (fits.length === 0) continue;
    candidates.set(
      line.id,
      fits.map((p) => p.id),
    );
    for (const p of fits) candidateOf.set(p.id, [...(candidateOf.get(p.id) ?? []), line.id]);
  }

  // 5. Link only when the fit is the only one on both sides.
  for (const [lineId, ids] of candidates) {
    if (ids.length === 1 && candidateOf.get(ids[0]!)!.length === 1) link(lineId, ids[0]!, "desk");
    else if (ids.length >= 2) result.whichPaper.set(lineId, ids);
  }

  // 6. Near misses, for lines with no paper that fits.
  const nearOf = new Map<string, { receiptId: string; how: NearHow }[]>();
  const nearLinesOf = new Map<string, string[]>();
  for (const line of openLines) {
    if (candidates.has(line.id)) continue;
    for (const p of free) {
      if (candidateOf.has(p.id)) continue;
      const how = nearMissHow(line, p);
      if (!how) continue;
      nearOf.set(line.id, [...(nearOf.get(line.id) ?? []), { receiptId: p.id, how }]);
      nearLinesOf.set(p.id, [...(nearLinesOf.get(p.id) ?? []), line.id]);
    }
  }
  for (const [lineId, list] of nearOf) {
    if (list.length === 1 && nearLinesOf.get(list[0]!.receiptId)!.length === 1) result.nearMiss.set(lineId, list[0]!);
  }

  // 7. Cash and a bill: a bill that says it got the same sum in cash, within the window.
  const cashFits = new Map<string, string[]>();
  const cashLinesOf = new Map<string, string[]>();
  for (const line of lines) {
    if (result.kinds.get(line.id) !== "cash_withdrawal") continue;
    for (const p of free) {
      if (trusted(p.paidBeforeMinor) !== line.amountMinor) continue;
      if (daysApart(trusted(p.date)!, line.date) > DATE_WINDOW_DAYS) continue;
      cashFits.set(line.id, [...(cashFits.get(line.id) ?? []), p.id]);
      cashLinesOf.set(p.id, [...(cashLinesOf.get(p.id) ?? []), line.id]);
    }
  }
  for (const [lineId, ids] of cashFits) {
    if (ids.length === 1 && cashLinesOf.get(ids[0]!)!.length === 1) result.cashBill.set(lineId, ids[0]!);
  }

  // 8. The builder's answers to the link questions, latest first decided by the caller.
  const saidNo = new Map<string, number>(); // receipt id -> the line it is not for
  for (const answer of answers) {
    const m = /^Q-(L\d+)-(which_paper|confirm_paper|cash_for_bill)(?:-(R\d+))?$/.exec(answer.questionId);
    if (!m) continue;
    const line = lineById.get(m[1]!);
    if (!line) continue;
    const kind = m[2]!;
    let receiptId: string | undefined;
    let yes = false;
    if (kind === "which_paper") {
      const chosen = /^paper:(R\d+)$/.exec(answer.choiceId)?.[1];
      const offered = result.whichPaper.get(line.id) ?? [];
      if (chosen && offered.includes(chosen)) {
        receiptId = chosen;
        yes = true;
      }
      if (answer.choiceId === "none") for (const id of offered) saidNo.set(id, line.row);
    } else if (kind === "confirm_paper") {
      receiptId = m[3];
      if (result.nearMiss.get(line.id)?.receiptId !== receiptId) continue;
      yes = answer.choiceId.startsWith("yes");
      if (answer.choiceId === "no" && receiptId) saidNo.set(receiptId, line.row);
    } else {
      receiptId = m[3];
      if (result.cashBill.get(line.id) !== receiptId) continue;
      yes = answer.choiceId === "yes";
    }
    if (!yes || !receiptId || manual.unlinked.has(receiptId)) continue;
    const reading = paperById.get(receiptId);
    if (!reading || !capHolds(reading, backed.get(receiptId) ?? 0, line.amountMinor)) continue;
    link(line.id, receiptId, "builder");
    if (kind === "which_paper") {
      for (const other of result.whichPaper.get(line.id) ?? []) if (other !== receiptId) saidNo.set(other, line.row);
    }
    if (kind === "confirm_paper" && answer.choiceId !== "yes") result.differs.set(receiptId, answer.choiceId);
  }

  // 9. Every paper ends in exactly one place.
  const linkedIds = new Set([...result.linked.values()].flatMap((entry) => entry.receiptIds));
  for (const p of papers) {
    if (linkedIds.has(p.id) || result.unused.has(p.id)) continue;
    const rows = (ids: string[]): string => ids.map((id) => lineById.get(id)!.row).join(" and ");
    let why = "No payment in this bank export fits it.";
    if (markedCash(p)) why = "Marked as paid in cash, so no bank line pays it.";
    else if (saidNo.has(p.id)) why = `The builder said it is not the paper for line ${saidNo.get(p.id)}.`;
    else if ((candidateOf.get(p.id) ?? []).length >= 2) why = `It fits more than one payment (lines ${rows(candidateOf.get(p.id)!)}), so the desk linked it to none.`;
    else if (candidateOf.has(p.id)) why = `It fits line ${rows(candidateOf.get(p.id)!)} and so does another paper. Waiting for the builder's answer.`;
    else if ((nearLinesOf.get(p.id) ?? []).length >= 1) why = `It is close to line ${rows(nearLinesOf.get(p.id)!)}, but not the same. The desk did not link it.`;
    result.unused.set(p.id, why);
  }

  // 10. For each line with no paper: papers that look close, with every check in words.
  for (const line of lines) {
    if (result.linked.has(line.id) || result.kinds.get(line.id) === "owner_transfer") continue;
    const near: NearPaper[] = [];
    for (const p of papers) {
      if (linkedIds.has(p.id)) continue;
      const isCashBill = (cashFits.get(line.id) ?? []).includes(p.id);
      const close =
        takesPapers(line) && directionFits(line, p) && namesAgree(line.words, trusted(p.supplier)!) === "agree" && daysApart(trusted(p.date)!, line.date) <= FAR_DAYS;
      const asked = result.nearMiss.get(line.id)?.receiptId === p.id || (result.whichPaper.get(line.id) ?? []).includes(p.id);
      if (isCashBill) {
        near.push({
          receiptId: p.id,
          checks: [
            {
              what: "cash",
              passed: true,
              words: `${paperName(p)} of ${longDay(trusted(p.date)!)} says ${formatMoney(trusted(p.paidBeforeMinor)!)} was paid before.`,
            },
          ],
        });
      } else if (close || asked) {
        near.push({ receiptId: p.id, checks: fitChecks(line, p) });
      }
    }
    if (near.length > 0) result.nearPapers.set(line.id, near);
  }
  // A bill already linked to its own payment can still be the bill a cash line asks about.
  for (const [lineId, receiptId] of result.cashBill) {
    if (result.linked.has(lineId) || (result.nearPapers.get(lineId) ?? []).some((n) => n.receiptId === receiptId)) continue;
    const p = paperById.get(receiptId)!;
    result.nearPapers.set(lineId, [
      ...(result.nearPapers.get(lineId) ?? []),
      {
        receiptId,
        checks: [
          { what: "cash", passed: true, words: `${paperName(p)} of ${longDay(trusted(p.date)!)} says ${formatMoney(trusted(p.paidBeforeMinor)!)} was paid before.` },
        ],
      },
    ]);
  }

  return result;
}
