// Step one of every run: decide what the desk may look at.
//
// A reviewer can set a piece of evidence aside (and put it back), and can
// confirm or retype parts of a reading while looking at the photo. This file
// applies those actions and runs the reading checks, so every later step works
// from one clean view of the week.
import { checkMessageFacts, checkReading } from "./readings.ts";
import type { Action, Message, MessageFact, MessageKind, Read, ReceiptReading, WeekInput } from "./types.ts";

export interface MessageView {
  message: Message;
  kind: MessageKind;
  /** Facts whose quote was found in the message. */
  facts: MessageFact[];
  /** Facts the desk dropped because the quote is not in the message. */
  dropped: MessageFact[];
}

export interface View {
  input: WeekInput;
  /** Receipts the desk may use, checked, by id. */
  receipts: Map<string, ReceiptReading>;
  /** Messages the desk may use, by id. */
  messages: Map<string, MessageView>;
  /** Ids set aside: receipts, messages, or a bank line (its own words are then not used as evidence). */
  setAside: Set<string>;
}

const confirmed = <T>(value: T): Read<T> => ({ value, state: "confirmed" });

export function buildView(input: WeekInput, actions: Action[]): View {
  const setAside = new Set<string>();
  const fixes = new Map<string, Action & { type: "fix_reading" }>();
  for (const action of actions) {
    if (action.type === "set_aside") setAside.add(action.evidenceId);
    else if (action.type === "put_back") setAside.delete(action.evidenceId);
    else if (action.type === "fix_reading") {
      const earlier = fixes.get(action.receiptId);
      // A later fix adds to an earlier one; where both change a part, the later wins.
      fixes.set(action.receiptId, earlier ? { ...action, changes: { ...earlier.changes, ...action.changes } } : action);
    }
  }

  const receipts = new Map<string, ReceiptReading>();
  for (const original of [...input.receipts].sort((a, b) => a.id.localeCompare(b.id))) {
    if (setAside.has(original.id)) continue;
    let reading: ReceiptReading = original;
    const fix = fixes.get(original.id);
    if (fix) {
      const c = fix.changes;
      reading = { ...reading };
      if (c.supplier !== undefined) reading.supplier = confirmed(c.supplier);
      if (c.number !== undefined) reading.number = confirmed(c.number);
      if (c.date !== undefined) reading.date = confirmed(c.date);
      if (c.totalMinor !== undefined) reading.totalMinor = confirmed(c.totalMinor);
      if (c.sites !== undefined) reading.sites = confirmed(c.sites);
    }
    receipts.set(original.id, checkReading(reading));
  }

  const readingOf = new Map(input.messageReadings.map((reading) => [reading.messageId, reading]));
  const messages = new Map<string, MessageView>();
  for (const message of [...input.messages].sort((a, b) => a.id.localeCompare(b.id))) {
    if (setAside.has(message.id)) continue;
    const reading = readingOf.get(message.id);
    if (!reading) {
      // A message nobody has read yet: shown, and it supports nothing.
      messages.set(message.id, { message, kind: "noise", facts: [], dropped: [] });
      continue;
    }
    const { kept, dropped } = checkMessageFacts(message, reading, input.profile.sites);
    messages.set(message.id, { message, kind: reading.kind, facts: kept, dropped });
  }

  return { input, receipts, messages, setAside };
}
