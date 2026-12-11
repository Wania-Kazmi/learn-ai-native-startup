// The review desk's one decision maker. SPEC.md sections 8.6 to 8.8.
//
// runDesk(input, actions) is a pure function: the same week and the same
// actions always give the same result, whatever order the files came in. It
// never patches an earlier result. After every action it works the whole week
// out again from the start, so nothing can drift.
//
// The steps of one build:
//   1. the view: what may be looked at (view.ts)
//   2. papers linked to lines (link.ts)
//   3. messages tied to lines (ties.ts)
//   4. the desk's own rules fill fields or leave them open (fields.ts)
//   5. answers and the reviewer's marks are laid on top, in order
//   6. every open field gets exactly one question (questions.ts)
//   7. totals by site, and the hard checks (summary.ts, checks.ts)
import { daysBefore } from "./dates.ts";
import { formatMoney } from "./money.ts";
import { paperName, trusted } from "./readings.ts";
import {
  CASH_USE,
  CLIENT_MONEY,
  MIXED_USE_FUEL,
  MIXED_USE_PHONE,
  MIXED_USE_TRANSPORT,
  OWNER_TRANSFER,
  WHAT_FOR_IN,
  WHAT_FOR_OUT,
  type AnswerChoice,
  type AnswerEffect,
} from "./rules.ts";
import { runChecks } from "./checks.ts";
import { decideFields, type DeskLine, type OpenCause } from "./fields.ts";
import { linkReceipts, type LinkAnswer, type LinkResult } from "./link.ts";
import * as ask from "./questions.ts";
import { summarize } from "./summary.ts";
import { tieMessages } from "./ties.ts";
import { categoryText, sameCategory, sameSite, siteText, supported } from "./values.ts";
import { buildView, type View } from "./view.ts";
import type {
  Action,
  Asked,
  BasisClass,
  CategoryValue,
  DeskResult,
  Evidence,
  Field,
  FieldName,
  LineKind,
  Payment,
  Question,
  RejectedAction,
  SiteValue,
  Supported,
  WeekInput,
} from "./types.ts";

type AnswerAction = Action & { type: "answer" };
type Slots = { for: Supported<string> | null; site: Supported<SiteValue> | null; category: Supported<CategoryValue> | null };
type Built = Omit<DeskResult, "rejectedActions">;

const FIELDS: FieldName[] = ["for", "site", "category"];
const LINK_KINDS = /^Q-(L\d+)-(which_paper|confirm_paper|cash_for_bill)(?:-(R\d+))?$/;

/** What the answers and the reviewer have laid on top of one line. */
interface Overlay {
  value: Partial<Slots>;
  /** A note for the accountant that came with an answer. */
  notes: Partial<Record<FieldName, string>>;
  /** Fields a reviewer turned back into questions for the builder. */
  asked: Set<FieldName>;
  /** Fields a person must decide, with the reason. */
  toReviewer: Map<FieldName, string>;
  /** A refund the builder said belongs to a purchase line. */
  followsBy?: { lineId: string; evidence: Evidence };
  refundOlder: boolean;
  becameRefund: boolean;
  /** A reviewer changed a value the builder had given. */
  changedAnswer: boolean;
}

const newOverlay = (): Overlay => ({ value: {}, notes: {}, asked: new Set(), toReviewer: new Map(), refundOlder: false, becameRefund: false, changedAnswer: false });

function siteFromChoice(choiceId: string): SiteValue | undefined {
  if (choiceId === "office") return { kind: "office" };
  if (choiceId === "not_a_site_cost") return { kind: "not_a_site_cost" };
  if (choiceId === "shared") return { kind: "shared", siteIds: [] };
  const m = /^site:(.+)$/.exec(choiceId);
  return m ? { kind: "site", siteId: m[1]! } : undefined;
}

function categoryFromChoice(choiceId: string): CategoryValue | undefined {
  if (choiceId === "none") return { kind: "none" };
  const m = /^code:(.+)$/.exec(choiceId);
  return m ? { kind: "code", code: m[1]! } : undefined;
}

function tableFor(question: Question, direction: "out" | "in"): AnswerChoice[] | undefined {
  switch (question.kind) {
    case "what_for":
      return direction === "out" ? WHAT_FOR_OUT : WHAT_FOR_IN;
    case "cash_use":
      return CASH_USE;
    case "owner_transfer":
      return OWNER_TRANSFER;
    case "client_money":
      return CLIENT_MONEY;
    case "mixed_use":
      return question.topic === "phone" ? MIXED_USE_PHONE : question.topic === "transport" ? MIXED_USE_TRANSPORT : MIXED_USE_FUEL;
    default:
      return undefined;
  }
}

// ---------------------------------------------------------------- one build

function build(input: WeekInput, accepted: Action[], snapshots: Map<string, Question>): Built {
  const { profile } = input;
  const lines = input.bank.lines;
  const lineById = new Map(lines.map((line) => [line.id, line]));

  // The latest answer to a question is the one that counts.
  const latest = new Map<string, AnswerAction>();
  for (const action of accepted) if (action.type === "answer") latest.set(action.questionId, action);
  const effective = accepted.filter((action) => action.type !== "answer" || latest.get(action.questionId) === action);
  const answered = (questionId: string): boolean => {
    const a = latest.get(questionId);
    return a !== undefined && a.choiceId !== "not_sure";
  };

  // 1 to 4: the view, the links, the ties and the desk's own rules.
  const view: View = buildView(input, accepted);
  // A reviewer may link one paper to several lines, as long as their amounts stay within the paper's total.
  const manual = { links: new Map<string, string[]>(), unlinked: new Set<string>() };
  for (const action of accepted) {
    if (action.type === "link") {
      const lines = manual.links.get(action.receiptId) ?? [];
      if (!lines.includes(action.lineId)) lines.push(action.lineId);
      manual.links.set(action.receiptId, lines);
      manual.unlinked.delete(action.receiptId);
    } else if (action.type === "unlink") {
      manual.unlinked.add(action.receiptId);
      manual.links.delete(action.receiptId);
    }
  }
  const linkAnswers: LinkAnswer[] = effective
    .filter((a): a is AnswerAction => a.type === "answer" && LINK_KINDS.test(a.questionId) && a.choiceId !== "not_sure")
    .map((a) => ({ questionId: a.questionId, choiceId: a.choiceId, seq: a.seq }));
  const links: LinkResult = linkReceipts(view, manual, linkAnswers);
  const ties = tieMessages(view, links);
  const desk = new Map<string, DeskLine>(decideFields(view, links, ties).map((d) => [d.line.id, d]));

  // 5. Answers and the reviewer's marks, in the order they happened.
  const overlays = new Map<string, Overlay>(lines.map((line) => [line.id, newOverlay()]));
  const accepts = new Map<string, Action & { type: "accept" }>();
  const current = (lineId: string, field: FieldName): Supported<unknown> | null => {
    const over = overlays.get(lineId)!;
    return (over.value[field] as Supported<unknown> | undefined) ?? (over.asked.has(field) ? null : (desk.get(lineId)![field] as Supported<unknown> | null));
  };
  const setValue = <K extends FieldName>(lineId: string, field: K, value: NonNullable<Slots[K]>): void => {
    const over = overlays.get(lineId)!;
    over.value[field] = value;
    over.asked.delete(field);
    over.toReviewer.delete(field);
    delete over.notes[field];
  };
  const clearValue = (lineId: string, field: FieldName): void => {
    const over = overlays.get(lineId)!;
    delete over.value[field];
    delete over.notes[field];
  };

  const applyEffect = (action: AnswerAction, question: Question, label: string, effect: AnswerEffect): void => {
    const lineId = question.lineId;
    const over = overlays.get(lineId)!;
    const told = action.by === "reviewer" ? "The builder told our reviewer" : "You told us";
    const evidence: Evidence = { kind: "answer", seq: action.seq, questionId: action.questionId, quote: action.text ? `${label}: ${action.text}` : label };
    const why = `${told}: ${label}.`;
    // An answer fills the fields its question settles, and any other field that is still open.
    const settles = question.settles.filter((ref) => ref.lineId === lineId).map((ref) => ref.field);
    const may = (field: FieldName): boolean => settles.includes(field) || current(lineId, field) === null;

    if (effect.forText !== undefined && may("for")) {
      const text = effect.forText === "typed" ? (action.text ?? "").trim() : effect.forText;
      setValue(lineId, "for", supported(text, text, ["FOR-A"], [evidence], why, "builder"));
    }
    if (effect.site && may("site")) setValue(lineId, "site", supported(effect.site, siteText(effect.site, profile), ["SITE-A"], [evidence], why, "builder"));
    if (effect.category && may("category")) {
      setValue(lineId, "category", supported(effect.category, categoryText(effect.category, profile), ["CAT-A"], [evidence], why, "builder"));
      if (effect.note) over.notes.category = effect.note;
    }
    if (effect.toReviewer) {
      for (const field of effect.toReviewer.fields) {
        if (!may(field)) continue;
        clearValue(lineId, field);
        over.toReviewer.set(field, effect.toReviewer.reason);
      }
    }
    if (effect.becomesRefund) over.becameRefund = true;
  };

  for (const action of effective) {
    if (action.type === "answer") {
      const question = snapshots.get(action.questionId);
      if (!question || action.choiceId === "not_sure") continue;
      const line = lineById.get(question.lineId);
      if (!line) continue;
      const over = overlays.get(line.id)!;
      const label = question.choices.find((c) => c.id === action.choiceId)?.label ?? action.choiceId;
      const told = action.by === "reviewer" ? "The builder told our reviewer" : "You told us";
      const evidence: Evidence = { kind: "answer", seq: action.seq, questionId: action.questionId, quote: action.text ? `${label}: ${action.text}` : label };
      const table = tableFor(question, line.direction);
      if (table) {
        const choice = table.find((c) => c.id === action.choiceId);
        if (choice) applyEffect(action, question, label, choice.effect);
      } else if (question.kind === "which_site") {
        const value = siteFromChoice(action.choiceId);
        if (value) setValue(line.id, "site", supported(value, siteText(value, profile), ["SITE-A"], [evidence], `${told}: ${label}.`, "builder"));
      } else if (question.kind === "which_category") {
        const value = categoryFromChoice(action.choiceId);
        if (value) {
          setValue(line.id, "category", supported(value, categoryText(value, profile), ["CAT-A"], [evidence], `${told}: ${label}.`, "builder"));
          if (value.kind === "none") over.notes.category = "The builder said none of the categories fits.";
        }
      } else if (question.kind === "evidence_conflict") {
        const field = question.settles[0]?.field;
        const d = desk.get(line.id)!;
        if (field === "site") {
          const value = siteFromChoice(action.choiceId);
          if (value) {
            const field2 = supported(value, siteText(value, profile), ["SITE-A"], [evidence], `${told}: ${label}.`, "builder");
            field2.differsFrom = d.siteSources.flatMap((s) => s.evidence);
            setValue(line.id, "site", field2);
          }
        } else if (field === "category") {
          const value = categoryFromChoice(action.choiceId);
          if (value) setValue(line.id, "category", supported(value, categoryText(value, profile), ["CAT-A"], [evidence], `${told}: ${label}.`, "builder"));
        }
      } else if (question.kind === "refund_for") {
        const m = /^line:(.+)$/.exec(action.choiceId);
        if (m && lineById.has(m[1]!)) {
          over.followsBy = { lineId: m[1]!, evidence };
          over.refundOlder = false;
        } else if (action.choiceId === "older") {
          over.refundOlder = true;
          delete over.followsBy;
        }
      } else if (question.kind === "cash_for_bill" && action.choiceId === "yes") {
        const receiptId = question.receiptIds[0];
        const reading = receiptId ? view.receipts.get(receiptId) : undefined;
        if (reading && (links.linked.get(line.id)?.receiptIds ?? []).includes(reading.id)) {
          const text = `Cash paid on ${paperName(reading)} from ${trusted(reading.supplier) ?? "the supplier"}`;
          const paidBefore = trusted(reading.paidBeforeMinor);
          const shows: Evidence[] = paidBefore === null ? [] : [{ kind: "receipt", receiptId: reading.id, quote: formatMoney(paidBefore) }];
          setValue(line.id, "for", supported(text, text, ["FOR-A"], [evidence, ...shows], `${told} this cash paid that bill. The bill says ${paidBefore === null ? "an amount" : formatMoney(paidBefore)} was paid before.`, "builder"));
        }
      }
    } else if (action.type === "accept") {
      accepts.set(action.lineId, action);
    } else if (action.type === "correct") {
      const before = current(action.lineId, action.field);
      const over = overlays.get(action.lineId)!;
      const line = lineById.get(action.lineId)!;
      const evidence: Evidence[] = [];
      let why = "Corrected by our reviewer.";
      if ("toldByBuilder" in action.basis) {
        evidence.push({ kind: "reviewer", seq: action.seq, quote: "The builder told our reviewer" });
        why = "The builder told our reviewer.";
      } else {
        const id = action.basis.evidenceId;
        const reading = view.receipts.get(id);
        const message = view.messages.get(id);
        evidence.push({ kind: "reviewer", seq: action.seq, quote: "Corrected by our reviewer" });
        if (reading) {
          evidence.push({ kind: "receipt", receiptId: id, quote: paperName(reading) });
          why = `Corrected by our reviewer, from ${paperName(reading)}.`;
        } else if (message) {
          evidence.push({ kind: "message", messageId: id, quote: message.message.text });
          why = "Corrected by our reviewer, from a message.";
        } else {
          evidence.push({ kind: "bank", lineId: line.id, quote: line.words });
          why = "Corrected by our reviewer, from the bank's words.";
        }
      }
      let field: Supported<string> | Supported<SiteValue> | Supported<CategoryValue>;
      if (action.field === "for") field = supported(action.value as string, action.value as string, ["FOR-V"], evidence, why, "reviewer");
      else if (action.field === "site") field = supported(action.value as SiteValue, siteText(action.value as SiteValue, profile), ["SITE-V"], evidence, why, "reviewer");
      else field = supported(action.value as CategoryValue, categoryText(action.value as CategoryValue, profile), ["CAT-V"], evidence, why, "reviewer");
      if (before) {
        field.was = before.text;
        if (before.by === "builder") over.changedAnswer = true;
      }
      (setValue as (l: string, f: FieldName, v: unknown) => void)(action.lineId, action.field, field);
    } else if (action.type === "ask") {
      const over = overlays.get(action.lineId)!;
      clearValue(action.lineId, action.field);
      over.toReviewer.delete(action.field);
      over.asked.add(action.field);
    } else if (action.type === "reopen") {
      const over = overlays.get(action.lineId)!;
      clearValue(action.lineId, action.field);
      over.toReviewer.delete(action.field);
      over.asked.delete(action.field);
      if (action.field !== "for") {
        delete over.followsBy;
        over.refundOlder = false;
      }
    }
  }

  // The fields as they stand, before the refund rule and the questions.
  const kindOf = (lineId: string): LineKind => (overlays.get(lineId)!.becameRefund ? "refund" : desk.get(lineId)!.kind);
  const final = new Map<string, Slots>();
  const extraNotices = new Map<string, string[]>(lines.map((line) => [line.id, []]));
  for (const line of lines) {
    const d = desk.get(line.id)!;
    const over = overlays.get(line.id)!;
    const slots: Slots = { for: null, site: null, category: null };
    for (const field of FIELDS) {
      const laid = over.value[field] as Supported<unknown> | undefined;
      const own = d[field] as Supported<unknown> | null;
      let value = laid ?? (over.asked.has(field) || over.toReviewer.has(field) ? null : own);
      if (laid && own && !laid.differsFrom) {
        const differs =
          field === "site"
            ? !sameSite(laid.value as SiteValue, own.value as SiteValue)
            : field === "category"
              ? !sameCategory(laid.value as CategoryValue, own.value as CategoryValue)
              : false;
        if (differs) value = { ...laid, differsFrom: own.evidence };
      }
      if (value?.differsFrom && value.differsFrom.length > 0 && value.by === "builder" && !extraNotices.get(line.id)!.includes("An answer and the evidence differ. Both are shown.")) {
        extraNotices.get(line.id)!.push("An answer and the evidence differ. Both are shown.");
      }
      (slots as Record<FieldName, unknown>)[field] = value;
    }
    if (over.changedAnswer) extraNotices.get(line.id)!.push("Our reviewer changed an answer the builder gave.");
    final.set(line.id, slots);
  }

  // The refund rule: a refund follows its purchase, on every build.
  const waitsOn = new Map<string, { field: "site" | "category"; purchaseId: string }[]>();
  for (const line of lines) {
    if (kindOf(line.id) !== "refund") continue;
    const d = desk.get(line.id)!;
    const over = overlays.get(line.id)!;
    const purchaseId = over.refundOlder ? undefined : (over.followsBy?.lineId ?? d.follows);
    if (!purchaseId || !lineById.has(purchaseId)) continue;
    const purchase = final.get(purchaseId)!;
    const slots = final.get(line.id)!;
    for (const field of ["site", "category"] as const) {
      if (slots[field] || over.asked.has(field) || over.toReviewer.has(field)) continue;
      const source = purchase[field];
      if (!source) {
        waitsOn.set(line.id, [...(waitsOn.get(line.id) ?? []), { field, purchaseId }]);
        continue;
      }
      const evidence: Evidence[] = [{ kind: "follows", lineId: purchaseId, field }];
      if (over.followsBy) evidence.push(over.followsBy.evidence);
      const followed: Supported<unknown> = {
        state: "supported",
        value: source.value,
        text: source.text,
        ruleIds: [field === "site" ? "SITE-F" : "CAT-F"],
        draft: true,
        evidence,
        why: `It refunds the purchase on line ${lineById.get(purchaseId)!.row}, so it follows that line.`,
        by: over.followsBy ? "builder" : "desk",
        basis: over.followsBy ? "answer" : source.basis,
        accepted: false,
      };
      (slots as Record<FieldName, unknown>)[field] = followed;
    }
  }

  // 6. Every open field gets exactly one question.
  const fresh = new Map<string, Question>();
  const askedBy = new Map<string, Partial<Record<FieldName, string>>>(lines.map((line) => [line.id, {}]));
  const add = (question: Question, lineId: string, fields: FieldName[]): void => {
    const existing = fresh.get(question.id);
    if (existing) {
      for (const field of fields) if (!existing.settles.some((s) => s.lineId === lineId && s.field === field)) existing.settles.push({ lineId, field });
    } else {
      fresh.set(question.id, question);
    }
    for (const field of fields) askedBy.get(lineId)![field] = question.id;
  };

  for (const line of lines) {
    const d = desk.get(line.id)!;
    const over = overlays.get(line.id)!;
    const slots = final.get(line.id)!;
    const kind = kindOf(line.id);
    const waiting = new Set((waitsOn.get(line.id) ?? []).map((w) => w.field as FieldName));
    const open = FIELDS.filter((field) => slots[field] === null && !waiting.has(field));
    if (open.length === 0) continue;
    const hasPaper = d.receiptIds.length > 0;

    // A link question holds back every other question on the payment.
    const papers = (links.whichPaper.get(line.id) ?? []).map((id) => view.receipts.get(id)!);
    const near = links.nearMiss.get(line.id);
    const cashBill = links.cashBill.get(line.id);
    if (!hasPaper && papers.length >= 2 && !answered(`Q-${line.id}-which_paper`)) {
      add(ask.whichPaper(line, papers, open), line.id, open);
      continue;
    }
    if (!hasPaper && near && !answered(`Q-${line.id}-confirm_paper-${near.receiptId}`)) {
      const reading = view.receipts.get(near.receiptId)!;
      add(ask.confirmPaper(line, reading, near.how, daysBefore(trusted(reading.date)!, line.date), open), line.id, open);
      continue;
    }
    if (!hasPaper && kind === "cash_withdrawal" && cashBill && !answered(`Q-${line.id}-cash_for_bill-${cashBill}`)) {
      add(ask.cashForBill(line, view.receipts.get(cashBill)!), line.id, open);
      continue;
    }

    const reason = (field: FieldName): OpenCause => (over.asked.has(field) ? { type: "none" } : d.cause[field]);
    const rest = new Set(open);
    const take = (question: Question, fields: FieldName[]): void => {
      const mine = fields.filter((field) => rest.has(field));
      if (mine.length === 0) return;
      question.settles = mine.map((field) => ({ lineId: line.id, field }));
      add(question, line.id, mine);
      for (const field of mine) rest.delete(field);
    };

    // A task for the reviewer, where an answer could not be turned into a value.
    for (const field of open) if (over.toReviewer.has(field)) take(ask.reviewerDecides(line, field, over.toReviewer.get(field)!), [field]);

    // The line's own question, until it has been answered.
    const ofCause = (type: OpenCause["type"]): FieldName[] => [...rest].filter((field) => reason(field).type === type);
    if (kind === "cash_withdrawal" && !answered(`Q-${line.id}-cash_use`)) take(ask.cashUse(line, ofCause("cash")), ofCause("cash"));
    if (kind === "owner_transfer" && !answered(`Q-${line.id}-owner_transfer`)) take(ask.ownerTransfer(line, ofCause("owner")), ofCause("owner"));
    if (!answered(`Q-${line.id}-client_money`)) take(ask.clientMoney(line), ofCause("client_money"));
    if (kind === "refund" && !answered(`Q-${line.id}-refund_for`)) {
      const fields = over.becameRefund ? [...rest].filter((f) => f !== "for") : ofCause("refund_for");
      take(ask.refundFor(input, line, fields), fields);
    }

    // The evidence disagrees.
    for (const field of ["site", "category"] as const) {
      const cause = reason(field);
      if (rest.has(field) && cause.type === "conflict") take(ask.conflict(line, field, cause.choices), [field]);
    }

    // Something that can be personal: fuel, transport or a phone.
    const personal = reason("category");
    if (rest.has("category") && personal.type === "personal" && !answered(`Q-${line.id}-mixed_use`)) {
      const fields: FieldName[] = personal.topic === "phone" && rest.has("site") && reason("site").type === "none" ? ["site", "category"] : ["category"];
      take(ask.mixedUse(line, personal.topic, fields), fields);
    }

    // The plain questions.
    if (rest.has("for")) take(ask.whatFor(line, rest.has("category") ? ["for", "category"] : ["for"]), ["for", "category"]);
    if (rest.has("site")) take(ask.whichSite(profile, line, reason("site"), view.receipts), ["site"]);
    if (rest.has("category")) take(ask.whichCategory(profile, line, slots.for?.text), ["category"]);
  }

  // A refund whose purchase is still open waits on the purchase's own question.
  for (const [lineId, list] of waitsOn) {
    for (const { field, purchaseId } of list) {
      const questionId = askedBy.get(purchaseId)?.[field];
      const question = questionId ? fresh.get(questionId) : undefined;
      if (!question) continue;
      question.settles.push({ lineId, field });
      askedBy.get(lineId)![field] = question.id;
    }
  }

  // What the desk already has, for each question's card.
  for (const question of fresh.values()) {
    const d = desk.get(question.lineId)!;
    const slots = final.get(question.lineId)!;
    const known: string[] = [];
    const words: Record<FieldName, string> = { for: "What for", site: "Site", category: "Category" };
    for (const field of FIELDS) {
      const value = slots[field];
      if (value) known.push(`${words[field]}: ${value.text}.`);
    }
    for (const receiptId of d.receiptIds) {
      const reading = view.receipts.get(receiptId);
      if (reading) known.push(`${paperName(reading)} from ${trusted(reading.supplier) ?? "the supplier"} is linked to this payment.`);
    }
    for (const source of d.siteSources) {
      for (const e of source.evidence) if (e.kind !== "follows") known.push(`${source.label} ${source.label.endsWith("words") ? "say" : "says"}: "${e.quote}".`);
    }
    if (question.kind !== "which_paper" && question.kind !== "confirm_paper" && question.kind !== "cash_for_bill") {
      for (const nearPaper of links.nearPapers.get(question.lineId) ?? []) {
        const reading = view.receipts.get(nearPaper.receiptId);
        const failed = nearPaper.checks.filter((c) => !c.passed).map((c) => c.words);
        if (reading && failed.length > 0) known.push(`We did not use ${paperName(reading)} from ${trusted(reading.supplier) ?? "the supplier"}. ${failed.join(" ")}`);
      }
    }
    question.known = [...new Set(known)];
  }

  // Questions already answered stay on the list, with the answer.
  const questions: Question[] = [];
  for (const question of fresh.values()) {
    const a = latest.get(question.id);
    if (a && a.choiceId === "not_sure") {
      question.state = "not_sure";
      question.answer = { seq: a.seq, choiceId: a.choiceId, label: "I am not sure", by: a.by };
    }
    questions.push(question);
  }
  for (const [questionId, a] of latest) {
    if (fresh.has(questionId) || a.choiceId === "not_sure") continue;
    const snapshot = snapshots.get(questionId);
    if (!snapshot || !lineById.has(snapshot.lineId)) continue;
    const label = snapshot.choices.find((c) => c.id === a.choiceId)?.label ?? a.choiceId;
    const answer: NonNullable<Question["answer"]> = { seq: a.seq, choiceId: a.choiceId, label, by: a.by };
    if (a.text) answer.text = a.text;
    questions.push({ ...snapshot, state: "answered", answer });
  }
  questions.sort(
    (a, b) => lineById.get(a.lineId)!.row - lineById.get(b.lineId)!.row || ask.kindRank(a.kind) - ask.kindRank(b.kind) || a.id.localeCompare(b.id),
  );
  questions.forEach((question, i) => {
    question.number = i + 1;
  });

  // The payments, as the screens and the spreadsheet see them.
  const payments: Payment[] = lines.map((line) => {
    const d = desk.get(line.id)!;
    const over = overlays.get(line.id)!;
    const slots = final.get(line.id)!;
    const accept = accepts.get(line.id);
    const field = <V>(name: FieldName): Field<V> => {
      const value = slots[name] as Supported<V> | null;
      if (!value) return { state: "question", questionId: askedBy.get(line.id)![name] ?? "" } satisfies Asked;
      return { ...value, accepted: accept !== undefined && accept.seen[name] === value.text };
    };
    const fields = { for: field<string>("for"), site: field<SiteValue>("site"), category: field<CategoryValue>("category") };
    const all = [fields.for, fields.site, fields.category];
    const supportedFields = all.filter((f): f is Supported<string> | Supported<SiteValue> | Supported<CategoryValue> => f.state === "supported");
    const linked = links.linked.get(line.id);

    let basisClass: BasisClass = "nothing";
    if (d.receiptIds.length > 0) basisClass = "paper";
    else if (supportedFields.some((f) => f.by === "desk" && f.evidence.some((e) => e.kind === "message"))) basisClass = "message";
    else if (supportedFields.some((f) => f.by === "desk")) basisClass = "bank";
    else if (supportedFields.length > 0) basisClass = "answer";

    const notes = [...d.accountantNotes];
    for (const name of FIELDS) {
      const note = over.notes[name];
      if (note && slots[name] && !notes.includes(note)) notes.push(note);
    }
    if (fields.category.state === "supported" && fields.category.value.kind === "none" && notes.length === 0) {
      notes.push("None of your categories fits this payment.");
    }

    const payment: Payment = {
      line,
      kind: kindOf(line.id),
      receiptIds: [...d.receiptIds],
      messageIds: [...d.messageIds],
      nearPapers: links.nearPapers.get(line.id) ?? [],
      for: fields.for,
      site: fields.site,
      category: fields.category,
      status: supportedFields.length === 3 ? "CHECKED" : "WAITING",
      lookedAt: accept !== undefined && supportedFields.every((f) => f.accepted),
      basisClass,
      notices: [...d.notices, ...extraNotices.get(line.id)!],
      accountantNotes: notes,
    };
    if (linked) payment.linkedBy = linked.by;
    return payment;
  });

  const realAnswers = [...latest.values()].filter((a) => a.choiceId !== "not_sure");
  const open = questions.filter((q) => q.state !== "answered");
  const result: Built = {
    payments,
    questions,
    secondPhotos: [...links.secondPhotos].map(([receiptId, sameAs]) => ({ receiptId, sameAs })),
    unusedReceipts: [...links.unused].map(([receiptId, why]) => ({ receiptId, why })).sort((a, b) => a.receiptId.localeCompare(b.receiptId)),
    unusedMessages: [...ties.unused].map(([messageId, why]) => ({ messageId, why })).sort((a, b) => a.messageId.localeCompare(b.messageId)),
    setAside: [...view.setAside].sort(),
    siteSummary: summarize(input, payments),
    checks: [],
    counts: {
      lines: payments.length,
      checked: payments.filter((p) => p.status === "CHECKED").length,
      waiting: payments.filter((p) => p.status === "WAITING").length,
      lookedAt: payments.filter((p) => p.lookedAt).length,
      fieldsSupported: payments.reduce((n, p) => n + [p.for, p.site, p.category].filter((f) => f.state === "supported").length, 0),
      fieldsAsked: payments.reduce((n, p) => n + [p.for, p.site, p.category].filter((f) => f.state === "question").length, 0),
      questionsOpen: open.length,
      questionsAnswered: questions.length - open.length,
      paymentsWithQuestions: new Set(open.map((q) => q.lineId)).size,
      answers: realAnswers.length,
      reviewerActions: accepted.filter((a) => a.type !== "answer").length,
    },
  };
  result.checks = runChecks(input, view, result);
  return result;
}

// ---------------------------------------------------------------- replaying the actions

/** Why an action cannot be applied right now, or nothing when it can. */
function refuse(input: WeekInput, state: Built, action: Action): string | undefined {
  if (action.fingerprint !== input.bank.fingerprint) return "This action belongs to another week's bank export.";
  const lineIds = new Set(input.bank.lines.map((line) => line.id));
  const receiptIds = new Set(input.receipts.map((r) => r.id));
  const messageIds = new Set(input.messages.map((m) => m.id));
  const knownEvidence = (id: string): boolean => lineIds.has(id) || receiptIds.has(id) || messageIds.has(id);

  switch (action.type) {
    case "answer": {
      const question = state.questions.find((q) => q.id === action.questionId);
      if (!question) return "That question is not open now.";
      const choice = question.choices.find((c) => c.id === action.choiceId);
      if (!choice) return "That answer is not one of the choices.";
      if (choice.needsText && !(action.text ?? "").trim()) return "This answer needs a few words.";
      return undefined;
    }
    case "accept":
    case "ask":
    case "reopen":
      return lineIds.has(action.lineId) ? undefined : "There is no such bank line.";
    case "correct": {
      if (!lineIds.has(action.lineId)) return "There is no such bank line.";
      if ("evidenceId" in action.basis) {
        const id = action.basis.evidenceId;
        const shown = id === action.lineId || receiptIds.has(id) || messageIds.has(id);
        if (!shown || state.setAside.includes(id)) return "Choose what shows this. If nothing shows it, ask the builder.";
      }
      if (action.field === "for") {
        if (typeof action.value !== "string" || action.value.trim().length === 0) return "Say what the payment was for.";
      } else if (action.field === "site") {
        const value = action.value as SiteValue;
        const siteIds = new Set(input.profile.sites.map((s) => s.id));
        const ok =
          typeof value === "object" &&
          value !== null &&
          (value.kind === "office" ||
            value.kind === "not_a_site_cost" ||
            (value.kind === "site" && siteIds.has(value.siteId)) ||
            (value.kind === "shared" && Array.isArray(value.siteIds) && value.siteIds.every((id) => siteIds.has(id))));
        if (!ok) return "That is not one of the builder's sites.";
      } else {
        const value = action.value as CategoryValue;
        const ok = typeof value === "object" && value !== null && (value.kind === "none" || (value.kind === "code" && input.profile.categories.some((c) => c.code === value.code)));
        if (!ok) return "That is not one of the builder's categories.";
      }
      return undefined;
    }
    case "link":
      if (!lineIds.has(action.lineId)) return "There is no such bank line.";
      if (!receiptIds.has(action.receiptId) || state.setAside.includes(action.receiptId)) return "There is no such paper on the desk.";
      if (state.secondPhotos.some((s) => s.receiptId === action.receiptId)) return "That is a second photo of a paper. Link the first photo.";
      return undefined;
    case "unlink":
    case "fix_reading":
      return receiptIds.has(action.receiptId) ? undefined : "There is no such paper.";
    case "set_aside":
    case "put_back":
      return knownEvidence(action.evidenceId) ? undefined : "There is no such paper, message or bank line.";
  }
}

/** A link that did not take hold (the backing cap) is refused after the fact. */
function didNotHold(action: Action, next: Built): string | undefined {
  let lineId: string | undefined;
  let receiptId: string | undefined;
  if (action.type === "link") {
    lineId = action.lineId;
    receiptId = action.receiptId;
  } else if (action.type === "answer") {
    const m = LINK_KINDS.exec(action.questionId);
    if (!m) return undefined;
    lineId = m[1];
    if (m[2] === "which_paper") receiptId = /^paper:(R\d+)$/.exec(action.choiceId)?.[1];
    else if (action.choiceId.startsWith("yes")) receiptId = m[3];
  }
  if (!lineId || !receiptId) return undefined;
  const payment = next.payments.find((p) => p.line.id === lineId);
  if (payment?.receiptIds.includes(receiptId)) return undefined;
  return "That paper cannot back this payment: it is already used for as much money as it shows.";
}

export function runDesk(input: WeekInput, actions: Action[]): DeskResult {
  const ordered = [...actions].sort((a, b) => a.seq - b.seq);
  const accepted: Action[] = [];
  const rejected: RejectedAction[] = [];
  // Each answered question, exactly as it stood when it was answered.
  const snapshots = new Map<string, Question>();
  let state = build(input, accepted, snapshots);

  for (const action of ordered) {
    const why = refuse(input, state, action);
    if (why) {
      rejected.push({ seq: action.seq, why });
      continue;
    }
    const earlier = action.type === "answer" ? snapshots.get(action.questionId) : undefined;
    if (action.type === "answer") {
      const question = state.questions.find((q) => q.id === action.questionId)!;
      const asked: Question = { ...question, state: "open" };
      delete asked.answer;
      snapshots.set(action.questionId, asked);
    }
    const next = build(input, [...accepted, action], snapshots);
    const failed = didNotHold(action, next);
    if (failed) {
      rejected.push({ seq: action.seq, why: failed });
      if (action.type === "answer") {
        if (earlier) snapshots.set(action.questionId, earlier);
        else snapshots.delete(action.questionId);
      }
      continue;
    }
    accepted.push(action);
    state = next;
  }
  return { ...state, rejectedActions: rejected };
}
