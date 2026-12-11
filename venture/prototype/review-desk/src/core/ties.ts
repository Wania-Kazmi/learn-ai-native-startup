// How a message is tied to a payment. SPEC.md section 8.4.
//
// Only two ways: the message is the caption of a linked paper's photo, or it
// states an amount or a number that fits exactly one line. A payee's name alone
// never ties a message, and a message that fits two lines is tied to neither.
import { daysApart } from "./dates.ts";
import { amountInQuote, trusted } from "./readings.ts";
import { DATE_WINDOW_DAYS } from "./rules.ts";
import { namesAgree, referencesAgree } from "./text.ts";
import type { BankLine, Role } from "./types.ts";
import type { LinkResult } from "./link.ts";
import type { MessageView, View } from "./view.ts";

export interface TieResult {
  /** Messages tied to each line, in message order. */
  tied: Map<string, string[]>;
  /** How each tied message was tied. */
  how: Map<string, "caption" | "keys">;
  /** Why each message that is tied to no line is tied to none. */
  unused: Map<string, string>;
}

const BUILDER_SIDE: Role[] = ["owner", "site_supervisor", "office"];

/** Only a statement of something that happened, from the builder's side, can support a field. */
export function canSupport(view: MessageView): boolean {
  return view.kind === "fact" && BUILDER_SIDE.includes(view.message.role);
}

export function tieMessages(view: View, links: LinkResult): TieResult {
  const lines = view.input.bank.lines;
  const result: TieResult = { tied: new Map(), how: new Map(), unused: new Map() };
  const lineOfReceipt = new Map<string, string[]>();
  for (const [lineId, entry] of links.linked) {
    for (const receiptId of entry.receiptIds) lineOfReceipt.set(receiptId, [...(lineOfReceipt.get(receiptId) ?? []), lineId]);
  }

  // The references a line can be known by: its own, and the numbers on its papers.
  const referencesOf = (line: BankLine): string[] => {
    const list: string[] = [];
    if (line.reference) list.push(line.reference);
    for (const receiptId of links.linked.get(line.id)?.receiptIds ?? []) {
      const reading = view.receipts.get(receiptId);
      if (!reading) continue;
      for (const part of [trusted(reading.number), trusted(reading.againstNumber)]) if (part) list.push(part);
    }
    return list;
  };
  const namesOf = (line: BankLine): string[] => {
    const list = [line.words];
    for (const receiptId of links.linked.get(line.id)?.receiptIds ?? []) {
      const supplier = trusted(view.receipts.get(receiptId)?.supplier ?? { value: null, state: "absent" });
      if (supplier) list.push(supplier);
    }
    return list;
  };

  const tie = (lineId: string, messageId: string, how: "caption" | "keys"): void => {
    result.tied.set(lineId, [...(result.tied.get(lineId) ?? []), messageId]);
    result.how.set(messageId, how);
  };

  for (const mv of view.messages.values()) {
    const { message } = mv;

    // 1. A caption goes with its photo's paper, when that paper backs exactly one line.
    let captionNote = "";
    if (message.captionOf) {
      const paper = links.secondPhotos.get(message.captionOf) ?? message.captionOf;
      const backs = lineOfReceipt.get(paper) ?? [];
      if (backs.length === 1) {
        tie(backs[0]!, message.id, "caption");
        continue;
      }
      captionNote = backs.length === 0 ? ` It is the caption of receipt ${message.captionOf}, which backs no bank line.` : "";
    }

    // 2. Keys: an amount or a number, with a payee to narrow it further.
    const amounts = mv.facts.filter((f) => f.kind === "amount").map((f) => amountInQuote(f.quote));
    const references = mv.facts.filter((f) => f.kind === "reference").map((f) => f.quote);
    const payees = mv.facts.filter((f) => f.kind === "payee").map((f) => f.quote);
    if (amounts.length === 0 && references.length === 0) {
      result.unused.set(message.id, `It states no amount and no number that could tie it to a payment.${captionNote}`);
      continue;
    }
    const fits = lines.filter(
      (line) =>
        daysApart(message.date, line.date) <= DATE_WINDOW_DAYS &&
        amounts.every((amount) => amount === line.amountMinor) &&
        references.every((quote) => referencesOf(line).some((own) => referencesAgree(quote, own) === "agree")) &&
        payees.every((quote) => namesOf(line).some((own) => namesAgree(quote, own) === "agree")),
    );
    if (fits.length === 1) tie(fits[0]!.id, message.id, "keys");
    else if (fits.length === 0) result.unused.set(message.id, `No payment in this week fits what it states.${captionNote}`);
    else result.unused.set(message.id, `It could be about lines ${fits.map((line) => line.row).join(" and ")}, so it is tied to neither.`);
  }
  return result;
}
