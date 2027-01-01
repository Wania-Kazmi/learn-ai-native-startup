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
  ruleById,
  type AnswerChoice,
  type AnswerEffect,
} from "./rules.ts";
import { runChecks } from "./checks.ts";
import { decideFields, type DeskLine, type OpenCause } from "./fields.ts";
import { LINK_QUESTION, linkReceipts, type LinkAnswer, type LinkResult, type ManualLinks } from "./link.ts";
import * as ask from "./questions.ts";
import { summarize } from "./summary.ts";
import { sitesNamed } from "./text.ts";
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
  QuestionKind,
  RejectedAction,
  SiteValue,
  Supported,
  WeekInput,
} from "./types.ts";

type AnswerAction = Action & { type: "answer" };
type Slots = { for: Supported<string> | null; site: Supported<SiteValue> | null; category: Supported<CategoryValue> | null };
type Result = Omit<DeskResult, "rejectedActions">;

const FIELDS: FieldName[] = ["for", "site", "category"];

/** An answer our reviewer took back, with its question as it stood when it was answered. */
interface TakenBack {
  question: Question;
  answer: AnswerAction;
}

/** Where the fields of one line come from, for the next action: which fields each answer gave, and which the desk has by itself. */
interface Origins {
  given: Map<string, Set<FieldName>>;
  own: Set<FieldName>;
}

/** The week after the actions that count. Nothing in it is ever changed: each action makes a new one. */
interface State {
  /** The actions that count, in order. An answer that was taken back is no longer among them. */
  accepted: Action[];
  /** Each answered question, exactly as it stood when it was answered. */
  snapshots: Map<string, Question>;
  /** The number of every question asked so far. A number never changes and is never used twice. */
  numbers: Map<string, number>;
  takenBack: Map<string, TakenBack>;
  result: Result;
  origins: Map<string, Origins>;
}

/** A field a person must decide: why, which answer left it to them, and what the field held before that answer. */
interface Task {
  reason: string;
  seq: number;
  had: Supported<unknown> | null;
}

/** What the answers and the reviewer have laid on top of one line. */
interface Overlay {
  value: Partial<Slots>;
  /** A note for the accountant that came with an answer. */
  notes: Partial<Record<FieldName, string>>;
  /** Fields a reviewer turned back into questions for the builder. */
  asked: Set<FieldName>;
  /** When our reviewer last asked about a field or reopened it: an "I am not sure" from before then no longer stands. */
  askedAt: Partial<Record<FieldName, number>>;
  toReviewer: Map<FieldName, Task>;
  /** A refund the builder said belongs to a purchase line. */
  followsBy?: { lineId: string; evidence: Evidence & { kind: "answer" } };
  refundOlder: boolean;
  /** Whose money the builder said came in: a supplier's refund, a client's payment, or something else. Nothing when they weren't asked. */
  cameIn?: "refund" | "client" | "other";
  /** Fields where a reviewer changed a value the builder had given. */
  changed: Set<FieldName>;
  /** Fields with a correction that does not count now: the paper, message or bank words it rests on are set aside. */
  held: Set<FieldName>;
  /** The fields each answer gave: a value, a task for our reviewer, or a purchase to follow. By question. */
  given: Map<string, Set<FieldName>>;
}

const newOverlay = (): Overlay => ({ value: {}, notes: {}, asked: new Set(), askedAt: {}, toReviewer: new Map(), refundOlder: false, changed: new Set(), held: new Set(), given: new Map() });

const DIFFER = "An answer and the evidence differ. Both are shown.";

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

/** What a value rested on, to show beside the one that takes its place. A correction's own words don't say what it said, so its value is named. */
const restedOn = (had: Supported<unknown>): Evidence[] => had.evidence.map((e) => (e.kind === "reviewer" ? { ...e, quote: `${e.quote}: ${had.text}` } : e));

// ---------------------------------------------------------------- one build

function build(input: WeekInput, from: Omit<State, "result" | "origins">): State {
  const { accepted, snapshots, takenBack } = from;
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
  const manual: ManualLinks = { links: new Map(), unlinked: new Set(), cuts: new Map() };
  for (const action of accepted) {
    if (action.type === "link") {
      const lines = manual.links.get(action.receiptId) ?? [];
      if (!lines.includes(action.lineId)) lines.push(action.lineId);
      manual.links.set(action.receiptId, lines);
      manual.cuts.get(action.receiptId)?.delete(action.lineId);
    } else if (action.type === "unlink" && action.lineId !== undefined) {
      // From this payment only. What the paper backs elsewhere stays.
      manual.links.set(action.receiptId, (manual.links.get(action.receiptId) ?? []).filter((id) => id !== action.lineId));
      manual.cuts.set(action.receiptId, (manual.cuts.get(action.receiptId) ?? new Map<string, number>()).set(action.lineId, action.seq));
    } else if (action.type === "unlink") {
      manual.unlinked.add(action.receiptId);
      manual.links.delete(action.receiptId);
    }
  }
  const linkAnswers: LinkAnswer[] = effective
    .filter((a): a is AnswerAction => a.type === "answer" && LINK_QUESTION.test(a.questionId) && a.choiceId !== "not_sure")
    .map((a) => ({ questionId: a.questionId, choiceId: a.choiceId, seq: a.seq, offered: snapshots.get(a.questionId)?.receiptIds ?? [] }));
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
    over.changed.delete(field);
    over.held.delete(field);
    delete over.notes[field];
  };
  const clearValue = (lineId: string, field: FieldName): void => {
    const over = overlays.get(lineId)!;
    delete over.value[field];
    over.toReviewer.delete(field);
    over.changed.delete(field);
    over.held.delete(field);
    delete over.notes[field];
  };
  /** True when the field stands as this answer left it: its value, its task for our reviewer, or the purchase it follows. */
  const cameFrom = (over: Overlay, field: FieldName, seq: number): boolean => {
    if (over.toReviewer.has(field)) return over.toReviewer.get(field)!.seq === seq;
    const value = over.value[field];
    if (value) return value.evidence.some((e) => e.kind === "answer" && e.seq === seq);
    return field !== "for" && over.followsBy?.evidence.seq === seq;
  };
  /** "More than one site", with no names: where a paper names them, the two agree. The names stay, with the paper's words that show them. */
  const withNames = (lineId: string, value: SiteValue, ruleId: "SITE-A" | "SITE-V"): { value: SiteValue; shows: Evidence[] } => {
    const own = desk.get(lineId)!.site;
    if (value.kind !== "shared" || value.siteIds.length > 0 || own?.value.kind !== "shared") return { value, shows: [] };
    const allowed = ruleById(ruleId)!.allows;
    return { value: own.value, shows: own.evidence.filter((e) => allowed.includes(e.kind)) };
  };
  /** What the line is: the bank's own words say it, unless the builder said otherwise about money that came in. */
  const kindOf = (lineId: string): LineKind => {
    const own = desk.get(lineId)!.kind;
    const said = overlays.get(lineId)!.cameIn;
    if (said === "refund") return "refund";
    const denied = said !== undefined && (own === "refund" || (own === "client_money" && said !== "client"));
    return denied ? "ordinary" : own;
  };

  const applyEffect = (action: AnswerAction, question: Question, label: string, effect: AnswerEffect): void => {
    const lineId = question.lineId;
    const over = overlays.get(lineId)!;
    const told = action.by === "reviewer" ? "The builder told our reviewer" : "You told us";
    const evidence: Evidence = { kind: "answer", seq: action.seq, questionId: action.questionId, quote: action.text ? `${label}: ${action.text}` : label };
    const why = `${told}: ${label}.`;
    // An answer counts in full (8.8). It fills the fields its question settles and any field that is still
    // open. It also speaks about a field that was filled before: a value the desk found that says the same stays
    // on its own evidence, and one that says something else gives way, with what it rested on shown beside the
    // answer. Left as it was, the line would read Checked while its own fields say two different things.
    const settles = question.settles.filter((ref) => ref.lineId === lineId).map((ref) => ref.field);
    const filled = (field: FieldName): Supported<unknown> | null => (settles.includes(field) ? null : current(lineId, field));

    if (effect.forText !== undefined) {
      const text = effect.forText === "typed" ? (action.text ?? "").trim() : effect.forText;
      setValue(lineId, "for", supported(text, text, ["FOR-A"], [evidence], why, "builder"));
    }
    if (effect.site) {
      const had = filled("site") as Supported<SiteValue> | null;
      const same = had !== null && sameSite(had.value, effect.site);
      if (!same || had.by !== "desk") {
        const site = supported(effect.site, siteText(effect.site, profile), ["SITE-A"], [evidence], why, "builder");
        if (had && !same) site.differsFrom = restedOn(had);
        setValue(lineId, "site", site);
      }
    }
    if (effect.category) {
      const had = filled("category") as Supported<CategoryValue> | null;
      const same = had !== null && sameCategory(had.value, effect.category);
      if (!same || had.by !== "desk") {
        const category = supported(effect.category, categoryText(effect.category, profile), ["CAT-A"], [evidence], why, "builder");
        if (had && !same) category.differsFrom = restedOn(had);
        setValue(lineId, "category", category);
        if (effect.note) over.notes.category = effect.note;
      }
    }
    if (effect.toReviewer) {
      for (const field of effect.toReviewer.fields) {
        const had = filled(field);
        clearValue(lineId, field);
        over.toReviewer.set(field, { reason: effect.toReviewer.reason, seq: action.seq, had });
      }
    }
    if (question.kind === "what_for" && lineById.get(lineId)!.direction === "in") {
      over.cameIn = effect.becomesRefund ? "refund" : effect.fromClient ? "client" : "other";
      if (over.cameIn === "refund" && desk.get(lineId)!.kind !== "refund") {
        // A refund takes its site and category from its purchase, so what the line had as other money goes.
        for (const field of ["site", "category"] as const) clearValue(lineId, field);
      }
    }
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
      const evidence: Evidence & { kind: "answer" } = { kind: "answer", seq: action.seq, questionId: action.questionId, quote: action.text ? `${label}: ${action.text}` : label };
      const table = tableFor(question, line.direction);
      if (table) {
        const choice = table.find((c) => c.id === action.choiceId);
        if (choice) applyEffect(action, question, label, choice.effect);
      } else if (question.kind === "which_site") {
        const said = siteFromChoice(action.choiceId);
        if (said) {
          const { value, shows } = withNames(line.id, said, "SITE-A");
          setValue(line.id, "site", supported(value, siteText(value, profile), ["SITE-A"], [evidence, ...shows], `${told}: ${label}.`, "builder"));
        }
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
            // Only the words that say something else: words that name the site the builder chose agree with them.
            const agrees = (e: Evidence): boolean => {
              const named = e.kind === "follows" ? [] : sitesNamed(e.quote, profile.sites).siteIds;
              return value.kind === "site" ? named.length === 1 && named[0] === value.siteId : value.kind === "office" && named.length === 0;
            };
            field2.differsFrom = d.siteSources.flatMap((s) => s.evidence).filter((e) => !agrees(e));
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
      // "An older purchase" fills nothing, but it decides both: only without it does a refund follow its purchase, or ask for it.
      const older = question.kind === "refund_for" && action.choiceId === "older";
      const decides = (field: FieldName): boolean => older && field !== "for" && !over.value[field] && !over.toReviewer.has(field);
      over.given.set(question.id, new Set(FIELDS.filter((field) => cameFrom(over, field, action.seq) || decides(field))));
    } else if (action.type === "accept") {
      accepts.set(action.lineId, action);
    } else if (action.type === "correct") {
      const over = overlays.get(action.lineId)!;
      // While what it rests on is set aside, a correction does not count: the field is as it was before it.
      if ("evidenceId" in action.basis && view.setAside.has(action.basis.evidenceId)) {
        over.held.add(action.field);
        continue;
      }
      const before = current(action.lineId, action.field);
      const overAnswer = before?.by === "builder" || over.changed.has(action.field);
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
      else if (action.field === "site") {
        const { value, shows } = withNames(action.lineId, action.value as SiteValue, "SITE-V");
        field = supported(value, siteText(value, profile), ["SITE-V"], [...evidence, ...shows], why, "reviewer");
      } else field = supported(action.value as CategoryValue, categoryText(action.value as CategoryValue, profile), ["CAT-V"], evidence, why, "reviewer");
      if (before) field.was = before.text;
      (setValue as (l: string, f: FieldName, v: unknown) => void)(action.lineId, action.field, field);
      if (overAnswer) over.changed.add(action.field);
    } else if (action.type === "ask" || action.type === "reopen") {
      // An answer the field came from is already gone from the actions that count (takeBack, below).
      clearValue(action.lineId, action.field);
      const over = overlays.get(action.lineId)!;
      over.askedAt[action.field] = action.seq;
      // Nobody has looked at what comes next, so the payment needs a new look, also when the same answer comes back.
      accepts.delete(action.lineId);
      if (action.type === "ask") over.asked.add(action.field);
      else over.asked.delete(action.field);
    }
  }

  // The fields as they stand, before the refund rule and the questions.
  const final = new Map<string, Slots>();
  /** What a field held before an answer left it to our reviewer. */
  const pushedAside = new Map<string, Supported<unknown>>();
  const extraNotices = new Map<string, string[]>(lines.map((line) => [line.id, []]));
  const notice = (lineId: string, words: string): void => {
    const list = extraNotices.get(lineId)!;
    if (!list.includes(words)) list.push(words);
  };
  for (const line of lines) {
    const d = desk.get(line.id)!;
    const over = overlays.get(line.id)!;
    const slots: Slots = { for: null, site: null, category: null };
    for (const field of FIELDS) {
      const laid = over.value[field] as Supported<unknown> | undefined;
      // Money the builder calls a refund follows its purchase: what the desk filled for other money doesn't count.
      const own = field !== "for" && kindOf(line.id) === "refund" && d.kind !== "refund" ? null : (d[field] as Supported<unknown> | null);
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
      if (value?.differsFrom && value.differsFrom.length > 0 && value.by === "builder") notice(line.id, DIFFER);
      const task = over.toReviewer.get(field);
      const had = task ? (task.had ?? own) : null;
      if (had) {
        pushedAside.set(`${line.id}|${field}`, had);
        notice(line.id, DIFFER);
      }
      (slots as Record<FieldName, unknown>)[field] = value;
    }
    if (over.changed.size > 0) notice(line.id, "Our reviewer changed an answer the builder gave.");
    if (over.held.size > 0) notice(line.id, "A correction by our reviewer rests on something that is set aside, so it does not count now.");
    final.set(line.id, slots);
  }

  // The refund rule: a refund follows its purchase, on every build.
  const waitsOn = new Map<string, { field: "site" | "category"; purchaseId: string }[]>();
  for (const line of lines) {
    const d = desk.get(line.id)!;
    const isRefund = kindOf(line.id) === "refund";
    if (!isRefund && d.kind !== "refund") continue;
    const over = overlays.get(line.id)!;
    // Money the builder says is no refund keeps their words, with the purchase its paper names shown beside them.
    const purchaseId = !isRefund ? d.follows : over.refundOlder ? undefined : (over.followsBy?.lineId ?? d.follows);
    if (!purchaseId || !lineById.has(purchaseId)) continue;
    const purchase = final.get(purchaseId)!;
    const slots = final.get(line.id)!;
    for (const field of ["site", "category"] as const) {
      const source = purchase[field];
      const laid = slots[field];
      if (laid && source && laid.by === "builder" && !laid.differsFrom) {
        // The builder's answer stays, and what the refunded purchase says is shown beside it.
        const same = field === "site" ? sameSite(laid.value as SiteValue, source.value as SiteValue) : sameCategory(laid.value as CategoryValue, source.value as CategoryValue);
        if (!same) {
          (slots as Record<FieldName, unknown>)[field] = { ...laid, differsFrom: [{ kind: "follows", lineId: purchaseId, field }] };
          notice(line.id, DIFFER);
        }
      }
      if (laid || !isRefund || over.asked.has(field) || over.toReviewer.has(field)) continue;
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

    // Cash and transfers to the owner keep their own question, whoever asks: no other question fits them.
    const reason = (field: FieldName): OpenCause => (over.asked.has(field) && d.cause[field].type !== "cash" && d.cause[field].type !== "owner" ? { type: "none" } : d.cause[field]);
    const rest = new Set(open);
    const take = (question: Question, fields: FieldName[]): void => {
      const mine = fields.filter((field) => rest.has(field));
      if (mine.length === 0) return;
      question.settles = mine.map((field) => ({ lineId: line.id, field }));
      add(question, line.id, mine);
      for (const field of mine) rest.delete(field);
    };

    // A task for the reviewer, where an answer could not be turned into a value.
    for (const field of open) if (over.toReviewer.has(field)) take(ask.reviewerDecides(line, field, over.toReviewer.get(field)!.reason), [field]);

    // The line's own question, until it has been answered.
    const ofCause = (type: OpenCause["type"]): FieldName[] => [...rest].filter((field) => reason(field).type === type);
    if (kind === "cash_withdrawal" && !answered(`Q-${line.id}-cash_use`)) take(ask.cashUse(line, ofCause("cash")), ofCause("cash"));
    if (kind === "owner_transfer" && !answered(`Q-${line.id}-owner_transfer`)) take(ask.ownerTransfer(line, ofCause("owner")), ofCause("owner"));
    if (kind === "client_money" && !answered(`Q-${line.id}-client_money`)) take(ask.clientMoney(line), ofCause("client_money"));
    if (kind === "refund" && !answered(`Q-${line.id}-refund_for`)) {
      const fields = d.kind === "refund" ? ofCause("refund_for") : [...rest].filter((f) => f !== "for");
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

    // The plain questions. A field our reviewer asked about has its own reason: the desk did have something for it.
    const because = (question: Question, field: FieldName): Question => (over.asked.has(field) ? { ...question, why: ask.REVIEWER_ASKS } : question);
    if (rest.has("for")) take(because(ask.whatFor(line, rest.has("category") ? ["for", "category"] : ["for"]), "for"), ["for", "category"]);
    if (rest.has("site")) take(because(ask.whichSite(profile, line, reason("site"), view.receipts), "site"), ["site"]);
    if (rest.has("category")) take(because(ask.whichCategory(profile, line, slots.for?.text), "category"), ["category"]);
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
    // A person who decides a field sees what it held before the answer that left it to them.
    for (const { lineId, field } of question.kind === "reviewer_decides" ? question.settles : []) {
      const had = pushedAside.get(`${lineId}|${field}`);
      if (had) known.push(`Before this answer, ${words[field]} was ${had.text}. ${had.why}`);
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
        const usedElsewhere = nearPaper.checks.some((c) => c.what === "linked");
        if (reading && failed.length > 0 && !usedElsewhere) known.push(`We did not use ${paperName(reading)} from ${trusted(reading.supplier) ?? "the supplier"}. ${failed.join(" ")}`);
      }
    }
    question.known = [...new Set(known)];
  }

  // Questions already answered stay on the list, with the answer.
  const questions: Question[] = [];
  for (const question of fresh.values()) {
    const a = latest.get(question.id);
    const askedAgain = question.settles.some((s) => (overlays.get(s.lineId)?.askedAt[s.field] ?? 0) > (a?.seq ?? 0));
    if (a && a.choiceId === "not_sure" && !askedAgain) {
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
  // An answer our reviewer took back stays on the list too, marked, unless its question is asked or answered again.
  for (const [questionId, { question, answer: a }] of takenBack) {
    if (fresh.has(questionId) || answered(questionId)) continue;
    const label = question.choices.find((c) => c.id === a.choiceId)?.label ?? a.choiceId;
    const answer: NonNullable<Question["answer"]> = { seq: a.seq, choiceId: a.choiceId, label, by: a.by, takenBack: true };
    if (a.text) answer.text = a.text;
    questions.push({ ...question, state: "answered", answer });
  }
  questions.sort(
    (a, b) => lineById.get(a.lineId)!.row - lineById.get(b.lineId)!.row || ask.kindRank(a.kind) - ask.kindRank(b.kind) || a.id.localeCompare(b.id),
  );
  // A question gets the next free number when it is first asked, and keeps it: a builder may answer by number.
  const numbers = new Map(from.numbers);
  for (const question of questions) {
    if (!numbers.has(question.id)) numbers.set(question.id, numbers.size + 1);
    question.number = numbers.get(question.id)!;
  }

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

    // A linked paper counts as what the money rests on, unless every filled field rests on a person's word instead.
    const byWordOnly = supportedFields.length > 0 && supportedFields.every((f) => f.evidence.every((e) => e.kind === "answer" || e.kind === "reviewer"));
    let basisClass: BasisClass = "nothing";
    if (d.receiptIds.length > 0 && !byWordOnly) basisClass = "paper";
    else if (supportedFields.some((f) => f.by === "desk" && f.evidence.some((e) => e.kind === "message"))) basisClass = "message";
    else if (supportedFields.some((f) => f.by === "desk")) basisClass = "bank";
    else if (supportedFields.length > 0) basisClass = "answer";

    // The desk's own notes hold only while the line is what the desk took it for.
    const notes = kindOf(line.id) === d.kind ? [...d.accountantNotes] : [];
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
      lookedAt: accept !== undefined && supportedFields.length > 0 && supportedFields.every((f) => f.accepted),
      basisClass,
      notices: [...d.notices, ...extraNotices.get(line.id)!],
      accountantNotes: notes,
    };
    if (linked) payment.linkedBy = linked.by;
    return payment;
  });

  const realAnswers = [...latest.values()].filter((a) => a.choiceId !== "not_sure");
  const open = questions.filter((q) => q.state !== "answered");
  const result: Result = {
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
      questionsAnswered: questions.filter((q) => q.state === "answered" && !q.answer?.takenBack).length,
      paymentsWithQuestions: new Set(open.map((q) => q.lineId)).size,
      answers: realAnswers.length,
      reviewerActions: accepted.filter((a) => a.type !== "answer").length,
    },
  };
  result.checks = runChecks(input, view, result);
  const origins = new Map<string, Origins>(
    lines.map((line) => {
      const d = desk.get(line.id)!;
      const own = FIELDS.filter((field) => d[field] !== null || (field !== "for" && d.follows !== undefined));
      return [line.id, { given: overlays.get(line.id)!.given, own: new Set(own) }];
    }),
  );
  return { ...from, numbers, result, origins };
}

// ---------------------------------------------------------------- replaying the actions

/** Why an action cannot be applied right now, or nothing when it can. */
function refuse(input: WeekInput, state: Result, action: Action): string | undefined {
  if (action.fingerprint !== input.bank.fingerprint) return "This action belongs to another week's bank export.";
  const lineIds = new Set(input.bank.lines.map((line) => line.id));
  const receiptIds = new Set(input.receipts.map((r) => r.id));
  const messageIds = new Set(input.messages.map((m) => m.id));
  const knownEvidence = (id: string): boolean => lineIds.has(id) || receiptIds.has(id) || messageIds.has(id);

  switch (action.type) {
    case "answer": {
      const question = state.questions.find((q) => q.id === action.questionId);
      if (!question || question.answer?.takenBack) return "That question is not open now.";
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
      if (!receiptIds.has(action.receiptId)) return "There is no such paper.";
      if (action.lineId === undefined) return undefined;
      if (!lineIds.has(action.lineId)) return "There is no such bank line.";
      return state.payments.find((p) => p.line.id === action.lineId)!.receiptIds.includes(action.receiptId) ? undefined : "That paper is not linked to this payment.";
    case "fix_reading":
      return receiptIds.has(action.receiptId) ? undefined : "There is no such paper.";
    case "set_aside":
    case "put_back":
      return knownEvidence(action.evidenceId) ? undefined : "There is no such paper, message or bank line.";
  }
}

/**
 * A link that did not take hold (the backing cap) is refused after the fact, with the reason that is true. So is a link
 * by hand that would take the paper from another payment: nobody would see that happen.
 */
function didNotHold(input: WeekInput, before: State, action: Action, next: Result): string | undefined {
  let lineId: string | undefined;
  let receiptId: string | undefined;
  if (action.type === "link") {
    lineId = action.lineId;
    receiptId = action.receiptId;
  } else if (action.type === "answer") {
    const m = LINK_QUESTION.exec(action.questionId);
    if (!m) return undefined;
    lineId = m[1];
    if (m[2] === "which_paper") receiptId = /^paper:(R\d+)$/.exec(action.choiceId)?.[1];
    else if (action.choiceId.startsWith("yes")) receiptId = m[3];
  }
  if (!lineId || !receiptId) return undefined;
  const payment = next.payments.find((p) => p.line.id === lineId);
  const reading = buildView(input, before.accepted).receipts.get(receiptId);
  const total = reading ? trusted(reading.totalMinor) : null;
  if (payment?.receiptIds.includes(receiptId)) {
    const backs = before.result.payments.filter((p) => p.line.id !== lineId && p.receiptIds.includes(receiptId));
    const kept = next.payments.filter((p) => p.line.id !== lineId && p.receiptIds.includes(receiptId));
    if (kept.length >= backs.length) return undefined;
    // Our reviewer can unlink it there first. A builder can't, so their answer gets the plain reason.
    if (action.type === "answer") return "That paper cannot back this payment: it is already used for as much money as it shows.";
    const covers = total !== null && backs.reduce((sum, p) => sum + p.line.amountMinor, payment.line.amountMinor) <= total;
    const where = `line ${backs.map((p) => p.line.row).join(" and line ")}`;
    return `That paper already backs ${where}${covers ? "" : ", and its total does not cover this payment as well"}. Unlink it there first.`;
  }
  if (total === null) return "That paper's total can't be read for sure yet. Check it against the photo first.";
  if (payment && payment.line.amountMinor > total) return "This payment is more than that paper shows, so the paper can't back all of it. A person must look at the rest.";
  return "That paper cannot back this payment: it is already used for as much money as it shows.";
}

/** One action laid on the week: the week after it, or the reason it can't be applied. */
function step(input: WeekInput, state: State, action: Action): State | string {
  const why = refuse(input, state.result, action);
  if (why) return why;
  const snapshots = new Map(state.snapshots);
  if (action.type === "answer") {
    const asked: Question = { ...state.result.questions.find((q) => q.id === action.questionId)!, state: "open" };
    delete asked.answer;
    snapshots.set(action.questionId, asked);
  }
  const next = build(input, { accepted: [...state.accepted, action], snapshots, numbers: state.numbers, takenBack: state.takenBack });
  return didNotHold(input, state, action, next.result) ?? next;
}

/**
 * Whether the question itself is asked again when this field is reopened. A category alone has a shorter question of its
 * own, and so has the site of a work phone. The site of something that was the owner's own does not: with "House 3"
 * beside "You told us it was for yourself", the payment would say two things at once.
 */
const comesBack = (kind: QuestionKind, choiceId: string, field: FieldName): boolean =>
  kind === "what_for" ? field !== "category" : kind === "mixed_use" ? field === "category" || choiceId !== "work" : true;

/**
 * The actions that stop counting when a field is reopened or asked about again: the answer the field came from, if the
 * same question comes back or the desk has a value of its own to go back to, and our reviewer's question that led to it.
 * A paper that was linked stays linked: unlinking it is an action of its own.
 */
function noLongerCount(state: State, action: Action & { type: "ask" | "reopen" }): Set<number> {
  const { lineId, field } = action;
  const { given, own } = state.origins.get(lineId)!;
  const answers = new Map<string, AnswerAction>();
  for (const earlier of state.accepted) if (earlier.type === "answer") answers.set(earlier.questionId, earlier);

  const dropped = [...answers.values()].filter(({ questionId, choiceId }) => {
    const question = state.snapshots.get(questionId)!;
    if (choiceId === "not_sure" || question.lineId !== lineId || question.settlesLink || !given.get(questionId)?.has(field)) return false;
    return comesBack(question.kind, choiceId, field) || (action.type === "reopen" && own.has(field));
  });
  const ledTo = (earlier: Action & { type: "ask" }): boolean =>
    dropped.some((a) => earlier.seq < a.seq && state.snapshots.get(a.questionId)!.settles.some((s) => s.lineId === earlier.lineId && s.field === earlier.field));
  return new Set(
    state.accepted
      .filter((earlier) => (earlier.type === "answer" ? dropped.some((a) => a.questionId === earlier.questionId) : earlier.type === "ask" && ledTo(earlier)))
      .map((earlier) => earlier.seq),
  );
}

/**
 * Takes back the answer a field came from (8.8). The week is worked out again as if that answer had never been given,
 * so everything it filled goes back together: to what the desk has, or to an earlier answer this one had replaced.
 * An answer to a question that only this one led to is taken back with it.
 */
function takeBack(input: WeekInput, state: State, action: Action & { type: "ask" | "reopen" }, rejected: RejectedAction[]): State {
  const gone = noLongerCount(state, action);
  if (gone.size === 0) return state;
  const takenBack = new Map(state.takenBack);
  let again = build(input, { accepted: [], snapshots: new Map(), numbers: state.numbers, takenBack });
  for (const earlier of state.accepted) {
    const next = gone.has(earlier.seq) ? "taken back" : step(input, again, earlier);
    if (typeof next !== "string") again = next;
    else if (earlier.type === "answer") {
      if (earlier.choiceId !== "not_sure") takenBack.set(earlier.questionId, { question: state.snapshots.get(earlier.questionId)!, answer: earlier });
    } else if (!gone.has(earlier.seq)) rejected.push({ seq: earlier.seq, why: next });
  }
  return { ...again, takenBack };
}

export function runDesk(input: WeekInput, actions: Action[]): DeskResult {
  const ordered = [...actions].sort((a, b) => a.seq - b.seq);
  const rejected: RejectedAction[] = [];
  let state = build(input, { accepted: [], snapshots: new Map(), numbers: new Map(), takenBack: new Map() });

  for (const action of ordered) {
    const again = (action.type === "ask" || action.type === "reopen") && !refuse(input, state.result, action);
    const next = step(input, again ? takeBack(input, state, action, rejected) : state, action);
    if (typeof next === "string") {
      rejected.push({ seq: action.seq, why: next });
      continue;
    }
    state = next;
  }
  // Every action our reviewer made counts, a question that a reopened field took back with it too.
  const reviewerActions = ordered.filter((action) => action.type !== "answer" && !rejected.some((r) => r.seq === action.seq)).length;
  return { ...state.result, counts: { ...state.result.counts, reviewerActions }, rejectedActions: rejected };
}
