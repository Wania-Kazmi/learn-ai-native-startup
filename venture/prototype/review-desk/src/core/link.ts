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
  /** The papers the question was about when it was answered. */
  offered: string[];
}

/** What our reviewer did with papers by hand. */
export interface ManualLinks {
  /** Papers linked by hand, each to one payment or more. */
  links: Map<string, string[]>;
  /** Papers unlinked from every payment, in a list saved before 31 December 2026. After that, only a link by hand counts. */
  unlinked: Set<string>;
  /** Papers unlinked from one payment: paper, payment, and the number of the action. */
  cuts: Map<string, Map<string, number>>;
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
  /** For a payment and a paper of another amount linked to it (`pair`): the reason the builder gave. */
  differs: Map<string, string>;
}

/** One payment and one paper, as a key: what a person said of them says nothing of another payment. */
export const pair = (lineId: string, receiptId: string): string => `${lineId}|${receiptId}`;

/** A question whose answer decides a link: the payment, the kind, and the paper where there is one. */
export const LINK_QUESTION = /^Q-(L\d+)-(which_paper|confirm_paper|cash_for_bill)(?:-(R\d+))?$/;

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

export function linkReceipts(view: View, manual: ManualLinks, answers: LinkAnswer[]): LinkResult {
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
    // A reviewer's link outranks the builder's word, which outranks the desk's own link.
    if (by === "reviewer" || (by === "builder" && entry.by === "desk")) entry.by = by;
    result.linked.set(lineId, entry);
    // A paper that two of them put on the same payment backs it once.
    if (entry.receiptIds.includes(receiptId)) return;
    entry.receiptIds.push(receiptId);
    backed.set(receiptId, (backed.get(receiptId) ?? 0) + lineById.get(lineId)!.amountMinor);
  };

  // The builder's latest word on each payment and paper. "Which paper" is a yes to one, and a no to every other paper
  // it offered; "None of these" is a no to all of them.
  const said = new Map<string, { line: BankLine; receiptId: string; kind: string; answer: LinkAnswer; yes: boolean }>();
  for (const answer of answers) {
    const m = LINK_QUESTION.exec(answer.questionId);
    const line = m ? lineById.get(m[1]!) : undefined;
    if (!m || !line) continue;
    const kind = m[2]!;
    const chosen = kind === "which_paper" ? /^paper:(R\d+)$/.exec(answer.choiceId)?.[1] : m[3];
    for (const receiptId of kind === "which_paper" ? answer.offered : [m[3]!]) {
      const key = pair(line.id, receiptId);
      said.delete(key); // so that the list stays in the order the answers came
      said.set(key, { line, receiptId, kind, answer, yes: receiptId === chosen && (kind === "which_paper" || answer.choiceId.startsWith("yes")) });
    }
  }

  // What a person said no to: the desk never links such a paper to that payment by itself (8.3).
  const saidNo = new Map<string, number>(); // receipt id -> the row of the line it is not for
  const refused = new Set<string>();
  for (const [key, { line, receiptId, kind, yes }] of said) {
    if (yes || kind === "cash_for_bill") continue;
    saidNo.set(receiptId, line.row);
    refused.add(key);
  }
  // Our reviewer's no: a paper unlinked from this one payment.
  for (const [receiptId, lineIds] of manual.cuts) for (const lineId of lineIds.keys()) refused.add(pair(lineId, receiptId));

  // 3. The reviewer's own links and unlinks come first. A paper linked by hand can still back another
  // payment, as far as its total goes: a link on one payment never takes the paper from another.
  const byHand = new Set<string>();
  for (const [receiptId, lineIds] of manual.links) {
    const reading = paperById.get(receiptId) ?? view.receipts.get(receiptId);
    if (!reading || result.secondPhotos.has(receiptId)) continue;
    for (const lineId of lineIds) {
      const line = lineById.get(lineId);
      // The backing cap: a link that would make the paper back more money than it shows does not take hold.
      if (!line || !capHolds(reading, backed.get(receiptId) ?? 0, line.amountMinor)) continue;
      link(lineId, receiptId, "reviewer");
      byHand.add(receiptId);
      result.unused.delete(receiptId);
    }
  }
  for (const receiptId of manual.unlinked) {
    if (view.receipts.has(receiptId) && !result.secondPhotos.has(receiptId) && !byHand.has(receiptId)) result.unused.set(receiptId, "Unlinked by the reviewer.");
  }
  const free = papers.filter((p) => !manual.unlinked.has(p.id));
  const openLines = lines.filter((line) => takesPapers(line) && !result.linked.has(line.id));
  const canStillBack = (line: BankLine, p: ReceiptReading): boolean => !byHand.has(p.id) || capHolds(p, backed.get(p.id)!, line.amountMinor);

  // 4. Strong fits, over the whole week.
  const candidates = new Map<string, string[]>();
  const candidateOf = new Map<string, string[]>();
  for (const line of openLines) {
    let fits = free.filter((p) => strongFit(line, p) && canStillBack(line, p));
    const byNumber = fits.filter((p) => referencesAgree(line.reference, trusted(p.number)) === "agree");
    if (byNumber.length > 0) fits = byNumber;
    if (fits.length === 0) continue;
    candidates.set(
      line.id,
      fits.map((p) => p.id),
    );
    for (const p of fits) candidateOf.set(p.id, [...(candidateOf.get(p.id) ?? []), line.id]);
  }
  // A payment linked by hand still counts as one its paper fits. So a bill that fits two payments isn't given to the
  // second by the desk once a person has linked the first: that may be one bill paid twice.
  for (const receiptId of byHand) {
    const p = paperById.get(receiptId);
    const fitted = lines.filter((line) => p && takesPapers(line) && result.linked.get(line.id)?.receiptIds.includes(receiptId) && strongFit(line, p));
    if (fitted.length > 0) candidateOf.set(receiptId, [...(candidateOf.get(receiptId) ?? []), ...fitted.map((line) => line.id)]);
  }

  for (const [lineId, ids] of candidates) if (ids.length >= 2) result.whichPaper.set(lineId, ids);

  // 5. Near misses, for lines with no paper that fits.
  const nearOf = new Map<string, { receiptId: string; how: NearHow }[]>();
  const nearLinesOf = new Map<string, string[]>();
  for (const line of openLines) {
    if (candidates.has(line.id)) continue;
    for (const p of free) {
      if (candidateOf.has(p.id) || !canStillBack(line, p)) continue;
      const how = nearMissHow(line, p);
      if (!how) continue;
      nearOf.set(line.id, [...(nearOf.get(line.id) ?? []), { receiptId: p.id, how }]);
      nearLinesOf.set(p.id, [...(nearLinesOf.get(p.id) ?? []), line.id]);
    }
  }
  for (const [lineId, list] of nearOf) {
    if (list.length === 1 && nearLinesOf.get(list[0]!.receiptId)!.length === 1) result.nearMiss.set(lineId, list[0]!);
  }

  // 6. Cash and a bill: a bill that says it got the same sum in cash, within the window.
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

  // 7. The builder's yes to a paper, before anything the desk would link by itself. The desk asked because this paper was
  // the only one in question; the yes holds for as long as the two still fit, whatever else comes to fit either of them.
  // Only our reviewer's own link or unlink on the same payment outranks it.
  const latestYes = new Map<string, { receiptId: string; answer: LinkAnswer }>(); // one paper for a payment, by its id
  for (const { line, receiptId, kind, answer, yes } of said.values()) {
    const p = paperById.get(receiptId);
    if (!yes || !p || manual.unlinked.has(receiptId) || (manual.cuts.get(receiptId)?.get(line.id) ?? 0) > answer.seq) continue;
    const near = kind === "confirm_paper" && nearMissHow(line, p) !== undefined;
    if (kind === "cash_for_bill" ? !cashFits.get(line.id)?.includes(receiptId) : !takesPapers(line) || !(near || strongFit(line, p))) continue;
    latestYes.delete(line.id);
    latestYes.set(line.id, { receiptId, answer });
  }
  for (const [lineId, { receiptId, answer }] of latestYes) {
    const has = result.linked.get(lineId)?.receiptIds ?? [];
    if (!has.includes(receiptId)) {
      if (has.length > 0 || !capHolds(paperById.get(receiptId)!, backed.get(receiptId) ?? 0, lineById.get(lineId)!.amountMinor)) continue;
      link(lineId, receiptId, "builder");
    }
    if (/^yes_/.test(answer.choiceId)) result.differs.set(pair(lineId, receiptId), answer.choiceId);
  }

  // 8. The desk's own links: only when the fit is the only one on both sides, no person said it is not the paper, and
  // nobody has given the payment another paper or used this one up.
  for (const [lineId, [receiptId, another]] of candidates) {
    if (!receiptId || another || candidateOf.get(receiptId)!.length > 1 || refused.has(pair(lineId, receiptId)) || result.linked.has(lineId)) continue;
    if (backed.has(receiptId) && !capHolds(paperById.get(receiptId)!, backed.get(receiptId)!, lineById.get(lineId)!.amountMinor)) continue;
    link(lineId, receiptId, "desk");
  }

  // 9. Every paper ends in exactly one place.
  const linkedIds = new Set([...result.linked.values()].flatMap((entry) => entry.receiptIds));
  for (const p of papers) {
    if (linkedIds.has(p.id) || result.unused.has(p.id)) continue;
    const rows = (ids: string[]): string => ids.map((id) => lineById.get(id)!.row).join(" and ");
    let why = "No payment in this bank export fits it.";
    if (markedCash(p)) why = "Marked as paid in cash, so no bank line pays it.";
    else if (manual.cuts.has(p.id)) why = "Unlinked by the reviewer.";
    else if (saidNo.has(p.id)) why = `The builder said it is not the paper for line ${saidNo.get(p.id)}.`;
    else if ((candidateOf.get(p.id) ?? []).length >= 2) why = `It fits more than one payment (lines ${rows(candidateOf.get(p.id)!)}), so the desk linked it to none.`;
    else if (candidateOf.has(p.id) && result.linked.has(candidateOf.get(p.id)![0]!)) why = `It fits line ${rows(candidateOf.get(p.id)!)}, but that payment already has another paper.`;
    else if (candidateOf.has(p.id)) why = `It fits line ${rows(candidateOf.get(p.id)!)} and so does another paper. Waiting for the builder's answer.`;
    else if ((nearLinesOf.get(p.id) ?? []).length >= 1) why = `It is close to line ${rows(nearLinesOf.get(p.id)!)}, but not the same. The desk did not link it.`;
    result.unused.set(p.id, why);
  }

  // 10. For each line with no paper: papers that look close, with every check in words. A paper that backs another
  // payment is one of them while it has room for this one too: only from this list can our reviewer link it (8.8).
  for (const line of lines) {
    if (result.linked.has(line.id) || result.kinds.get(line.id) === "owner_transfer") continue;
    const near: NearPaper[] = [];
    for (const p of papers) {
      const others = lines.filter((other) => result.linked.get(other.id)?.receiptIds.includes(p.id));
      const room = capHolds(p, backed.get(p.id) ?? 0, line.amountMinor);
      const isCashBill = (cashFits.get(line.id) ?? []).includes(p.id);
      const close =
        takesPapers(line) && directionFits(line, p) && namesAgree(line.words, trusted(p.supplier)!) === "agree" && daysApart(trusted(p.date)!, line.date) <= FAR_DAYS;
      const asked = result.nearMiss.get(line.id)?.receiptId === p.id || (result.whichPaper.get(line.id) ?? []).includes(p.id) || result.cashBill.get(line.id) === p.id;
      const cut = manual.cuts.get(p.id)?.has(line.id) ?? false;
      if (!(isCashBill || close || asked || cut) || (others.length > 0 && !room && !asked)) continue;
      const checks: FitCheck[] = isCashBill
        ? [{ what: "cash", passed: true, words: `${paperName(p)} of ${longDay(trusted(p.date)!)} says ${formatMoney(trusted(p.paidBeforeMinor)!)} was paid before.` }]
        : fitChecks(line, p);
      if (others.length > 0) {
        checks.push({ what: "linked", passed: room, words: `It is linked to line ${others.map((other) => other.row).join(" and line ")}${room ? "" : ", and its total does not cover this payment as well"}.` });
      }
      near.push({ receiptId: p.id, checks });
    }
    if (near.length > 0) result.nearPapers.set(line.id, near);
  }

  return result;
}
