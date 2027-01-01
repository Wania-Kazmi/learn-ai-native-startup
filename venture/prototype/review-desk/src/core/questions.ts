// The questions the desk asks, in plain words. SPEC.md sections 8.6 and 8.7.
//
// Three promises every question keeps:
//   1. It always offers "I am not sure" as its last choice.
//   2. Its choices come in a fixed order. None is chosen in advance, ranked or
//      marked as likely: a ranking would be a soft guess.
//   3. It asks the builder for a fact only the builder knows, never to read a
//      paper for us.
import { longDay, shortDay } from "./dates.ts";
import { formatMoney } from "./money.ts";
import { amountToPay, paperName, trusted } from "./readings.ts";
import {
  AMOUNT_DIFFERS,
  CASH_USE,
  CLIENT_MONEY,
  MIXED_USE_FUEL,
  MIXED_USE_PHONE,
  MIXED_USE_TRANSPORT,
  NOT_SURE,
  OWNER_TRANSFER,
  WHAT_FOR_IN,
  WHAT_FOR_OUT,
  type AnswerChoice,
} from "./rules.ts";
import { namesAgree } from "./text.ts";
import { categoryText, siteLabel } from "./values.ts";
import type { BankLine, Choice, FieldName, FieldRef, Profile, Question, QuestionKind, ReceiptReading, WeekInput } from "./types.ts";
import type { NearHow } from "./link.ts";
import type { OpenCause } from "./fields.ts";

const plain = (choices: AnswerChoice[]): Choice[] =>
  choices.map((c) => (c.needsText ? { id: c.id, label: c.label, needsText: true } : { id: c.id, label: c.label }));

const withNotSure = (choices: Choice[]): Choice[] => [...choices, NOT_SURE];

/** Why we ask, when our reviewer turned a filled field back into a question: the desk did have something for it. */
export const REVIEWER_ASKS = "Our reviewer wants to hear this from you.";

/** The order questions of one payment are shown in. */
const KIND_ORDER: QuestionKind[] = [
  "which_paper",
  "confirm_paper",
  "cash_for_bill",
  "cash_use",
  "owner_transfer",
  "client_money",
  "refund_for",
  "evidence_conflict",
  "mixed_use",
  "what_for",
  "which_site",
  "which_category",
  "reviewer_decides",
];
export const kindRank = (kind: QuestionKind): number => KIND_ORDER.indexOf(kind);

function make(
  id: string,
  kind: QuestionKind,
  line: BankLine,
  settles: FieldName[],
  text: string,
  why: string,
  choices: Choice[],
  extra: Partial<Question> = {},
): Question {
  return {
    id,
    number: 0,
    kind,
    askWho: "builder",
    lineId: line.id,
    receiptIds: [],
    settles: settles.map((field): FieldRef => ({ lineId: line.id, field })),
    settlesLink: false,
    text,
    why,
    known: [],
    choices: withNotSure(choices),
    state: "open",
    ...extra,
  };
}

const paid = (line: BankLine): string => `${line.direction === "out" ? "paid" : "received"} ${formatMoney(line.amountMinor)}`;

export function siteChoices(profile: Profile): Choice[] {
  return [
    ...profile.sites.map((site) => ({ id: `site:${site.id}`, label: siteLabel(site.id, profile) })),
    { id: "office", label: "Office" },
    { id: "not_a_site_cost", label: "Not a site cost" },
    { id: "shared", label: "More than one site" },
  ];
}

export function categoryChoices(profile: Profile): Choice[] {
  return [
    ...profile.categories.map((c) => ({ id: `code:${c.code}`, label: categoryText({ kind: "code", code: c.code }, profile) })),
    { id: "none", label: "None of these" },
  ];
}

export function whatFor(line: BankLine, settles: FieldName[]): Question {
  const out = line.direction === "out";
  return make(
    `Q-${line.id}-what_for`,
    "what_for",
    line,
    settles,
    out
      ? `On ${shortDay(line.date)} you paid ${formatMoney(line.amountMinor)}. The bank line says "${line.words}". What did this payment buy?`
      : `On ${shortDay(line.date)} you received ${formatMoney(line.amountMinor)}. The bank line says "${line.words}". What was this money?`,
    out ? "Nothing we have shows what this payment bought. A name alone does not tell us." : "Nothing we have shows what this money was.",
    plain(out ? WHAT_FOR_OUT : WHAT_FOR_IN),
  );
}

export function whichSite(profile: Profile, line: BankLine, cause: OpenCause, receipts: Map<string, ReceiptReading>): Question {
  const thing = line.direction === "out" ? "payment" : "money";
  let text = `Which site was this ${thing} for?`;
  let why = "Nothing we have names the site.";
  const extra: Partial<Question> = {};
  if (cause.type === "unknown_site") {
    text = `We do not know the site "${cause.word}". Which site was this ${thing} for?`;
    why = "A paper, a message or the bank line names a site that is not on your list.";
  } else if (cause.type === "unsure_site") {
    const reading = receipts.get(cause.receiptId);
    text = `${reading ? paperName(reading) : "The paper"} names a site, but part of it cannot be read: "${cause.seen}" and then a mark. Which site was this ${thing} for?`;
    why = "Part of the site on the paper cannot be read. The desk did not finish it.";
    extra.receiptIds = [cause.receiptId];
  } else if (cause.type === "many_sites") {
    why = "A message names more than one site, and no paper settles it.";
  }
  return make(`Q-${line.id}-which_site`, "which_site", line, ["site"], text, why, siteChoices(profile), extra);
}

export function whichCategory(profile: Profile, line: BankLine, forText: string | undefined): Question {
  return make(
    `Q-${line.id}-which_category`,
    "which_category",
    line,
    ["category"],
    forText ? `This payment was for: ${forText}. Which of your categories is it?` : "Which of your categories is this payment?",
    "We know what it was for. Nothing we have settles where it goes in your list.",
    categoryChoices(profile),
  );
}

/** One line that tells two papers apart: "Delivery slip 3312, 23 Nov 2026, Plot 19". */
function paperLine(reading: ReceiptReading): string {
  const parts = [paperName(reading), longDay(trusted(reading.date)!)];
  const sites = trusted(reading.sites) ?? [];
  if (sites.length > 0) parts.push(sites.join(" and "));
  return parts.join(", ");
}

export function whichPaper(line: BankLine, papers: ReceiptReading[], settles: FieldName[]): Question {
  const supplier = trusted(papers[0]!.supplier) ?? "the supplier";
  return make(
    `Q-${line.id}-which_paper`,
    "which_paper",
    line,
    settles,
    `${papers.length} papers from ${supplier} fit this payment of ${formatMoney(line.amountMinor)} on ${shortDay(line.date)}. Which one did this payment pay?`,
    "More than one paper fits this payment. The desk does not pick one.",
    [...papers.map((p) => ({ id: `paper:${p.id}`, label: paperLine(p) })), { id: "none", label: "None of these" }],
    { receiptIds: papers.map((p) => p.id), settlesLink: true },
  );
}

export function confirmPaper(line: BankLine, reading: ReceiptReading, how: NearHow, daysBeforeLine: number, settles: FieldName[]): Question {
  const name = paperName(reading);
  const supplier = trusted(reading.supplier)!;
  const amount = formatMoney(amountToPay(reading)!);
  let text: string;
  let choices: Choice[] = [
    { id: "yes", label: "Yes" },
    { id: "no", label: "No" },
  ];
  if (how === "date") {
    text = `We have ${name} from ${supplier} for ${amount}, dated ${longDay(trusted(reading.date)!)}. That is ${daysBeforeLine} days before this payment. Is it the paper for this payment?`;
  } else if (how === "amount") {
    text = `${name} from ${supplier} is for ${amount}. The bank paid ${formatMoney(line.amountMinor)}. Is it the paper for this payment?`;
    choices = [...AMOUNT_DIFFERS.map((r) => ({ id: r.id, label: r.label })), { id: "no", label: "No" }];
  } else if (how === "name") {
    text = `${name} for ${amount} is from ${supplier}. The bank line says "${line.words}". Is it the paper for this payment?`;
  } else {
    text = `${name} from ${supplier} has the number ${trusted(reading.number) ?? ""}. The bank line says ${line.reference ?? ""}. Is it the paper for this payment?`;
  }
  return make(
    `Q-${line.id}-confirm_paper-${reading.id}`,
    "confirm_paper",
    line,
    settles,
    text,
    "This paper is close to the payment but not the same, so the desk did not link it.",
    choices,
    { receiptIds: [reading.id], settlesLink: true },
  );
}

export function cashForBill(line: BankLine, reading: ReceiptReading): Question {
  const amount = formatMoney(line.amountMinor);
  return make(
    `Q-${line.id}-cash_for_bill-${reading.id}`,
    "cash_for_bill",
    line,
    ["for", "site", "category"],
    `On ${shortDay(line.date)} you took out ${amount} in cash. ${paperName(reading)} from ${trusted(reading.supplier)!} says ${amount} was paid before. Is this the same money?`,
    "Cash can pay for anything. The bill only tells us what to ask: nothing is filled in before you say yes.",
    [
      { id: "yes", label: "Yes, this cash paid that bill" },
      { id: "no", label: "No, the cash was for something else" },
    ],
    { receiptIds: [reading.id], settlesLink: true },
  );
}

export function cashUse(line: BankLine, settles: FieldName[]): Question {
  return make(
    `Q-${line.id}-cash_use`,
    "cash_use",
    line,
    settles,
    `On ${shortDay(line.date)} you took out ${formatMoney(line.amountMinor)} in cash. What was the cash used for?`,
    "A cash withdrawal shows how money left the account, not what it paid for.",
    plain(CASH_USE),
  );
}

export function ownerTransfer(line: BankLine, settles: FieldName[]): Question {
  return make(
    `Q-${line.id}-owner_transfer`,
    "owner_transfer",
    line,
    settles,
    `On ${shortDay(line.date)}, ${formatMoney(line.amountMinor)} went to the owner's own account. What was it for?`,
    "Only the owner knows what this transfer was for.",
    plain(OWNER_TRANSFER),
  );
}

export function mixedUse(line: BankLine, topic: "fuel" | "transport" | "phone", settles: FieldName[]): Question {
  const text =
    topic === "phone"
      ? "This payment is a phone bill. Whose phone is it?"
      : topic === "fuel"
        ? "This payment bought fuel. What was the fuel for?"
        : "This payment was for transport. What was the transport for?";
  const choices = topic === "phone" ? MIXED_USE_PHONE : topic === "fuel" ? MIXED_USE_FUEL : MIXED_USE_TRANSPORT;
  return make(
    `Q-${line.id}-mixed_use`,
    "mixed_use",
    line,
    settles,
    text,
    "This can be a work cost or the owner's own. The desk does not choose.",
    plain(choices),
    { topic },
  );
}

export function clientMoney(line: BankLine): Question {
  return make(
    `Q-${line.id}-client_money`,
    "client_money",
    line,
    ["category"],
    `On ${shortDay(line.date)} a client paid ${formatMoney(line.amountMinor)}. Was the work it pays for finished before the money came in?`,
    "Money paid before the work and money paid for finished work go in different places.",
    plain(CLIENT_MONEY),
  );
}

export function refundFor(input: WeekInput, line: BankLine, settles: FieldName[]): Question {
  const purchases = input.bank.lines.filter((p) => p.direction === "out" && p.date <= line.date && namesAgree(p.words, line.words) === "agree");
  return make(
    `Q-${line.id}-refund_for`,
    "refund_for",
    line,
    settles,
    `On ${shortDay(line.date)}, ${formatMoney(line.amountMinor)} came back. The bank line says "${line.words}". Which purchase was it for?`,
    "A refund takes the site and the category of the purchase it refunds.",
    [
      ...purchases.map((p) => ({ id: `line:${p.id}`, label: `Line ${p.row}: ${shortDay(p.date)}, ${p.words}, ${formatMoney(p.amountMinor)}` })),
      { id: "older", label: "An older purchase, not in this week" },
    ],
  );
}

export function conflict(line: BankLine, field: "site" | "category", choices: Choice[]): Question {
  const site = field === "site";
  return make(
    `Q-${line.id}-conflict-${field}`,
    "evidence_conflict",
    line,
    [field],
    site
      ? `The papers and messages for this payment name different sites. You ${paid(line)} on ${shortDay(line.date)}. Which site was it for?`
      : "A paper and the bank's words point to different categories. Which one is right?",
    "Two pieces of evidence disagree. The desk does not pick one.",
    site ? [...choices, { id: "shared", label: "More than one site" }] : choices,
  );
}

const FIELD_WORDS: Record<FieldName, string> = { for: "what this payment was for", site: "the site", category: "the category" };

/** A task for the reviewer: an answer the desk could not turn into a value. It has no choices. */
export function reviewerDecides(line: BankLine, field: FieldName, reason: string): Question {
  return {
    ...make(`Q-${line.id}-reviewer-${field}`, "reviewer_decides", line, [field], `A person must decide ${FIELD_WORDS[field]}. ${reason}`, reason, []),
    askWho: "reviewer",
    choices: [],
  };
}
