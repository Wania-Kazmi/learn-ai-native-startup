// What was read from each of the twelve made-up messages, typed by hand.
// A reading says what kind of message it is and quotes the words that state a
// fact. Every quote must be found, letter for letter, in the message: the desk
// drops any that is not, and reads the value from the quote itself.
import type { MessageReading } from "../core/types.ts";

export const SAMPLE_MESSAGE_READINGS: MessageReading[] = [
  // A request is not a payment: it fills nothing.
  { messageId: "M01", readBy: "typed", kind: "request", facts: [{ kind: "amount", quote: "20,000" }, { kind: "site", quote: "House 2" }] },
  { messageId: "M02", readBy: "typed", kind: "promise", facts: [] },
  // The caption of the kiln slip. It names no site.
  { messageId: "M03", readBy: "typed", kind: "fact", facts: [{ kind: "what", quote: "bricks" }] },
  // The caption of the cement invoice: where the bags were unloaded.
  {
    messageId: "M04",
    readBy: "typed",
    kind: "fact",
    facts: [{ kind: "payee", quote: "Sunrise" }, { kind: "what", quote: "Cement" }, { kind: "site", quote: "Plot 14" }],
  },
  // Next week's plan. It must never touch this week's cement.
  { messageId: "M05", readBy: "typed", kind: "plan", facts: [{ kind: "what", quote: "cement" }, { kind: "site", quote: "House 2" }] },
  // The caption of the hardware cash memo.
  {
    messageId: "M06",
    readBy: "typed",
    kind: "fact",
    facts: [
      { kind: "what", quote: "polythene, nails and gloves" },
      { kind: "payee", quote: "City Hardware" },
      { kind: "site", quote: "House 2" },
      { kind: "amount", quote: "3,540" },
    ],
  },
  // The caption of the mixer's hire slip. It names two sites, one of them to say the slip is wrong.
  {
    messageId: "M07",
    readBy: "typed",
    kind: "fact",
    facts: [{ kind: "what", quote: "Mixer" }, { kind: "site", quote: "Plot 14" }, { kind: "site", quote: "House 2" }],
  },
  { messageId: "M08", readBy: "typed", kind: "noise", facts: [] },
  { messageId: "M09", readBy: "typed", kind: "request", facts: [{ kind: "site", quote: "House 2" }, { kind: "amount", quote: "15,000" }] },
  // From the supplier, so it is shown beside the payment and fills nothing.
  { messageId: "M10", readBy: "typed", kind: "fact", facts: [{ kind: "reference", quote: "invoice 4417" }, { kind: "amount", quote: "5,000" }] },
  { messageId: "M11", readBy: "typed", kind: "fact", facts: [{ kind: "amount", quote: "400,000" }, { kind: "site", quote: "House 1" }] },
  // The caption of the labour sheet.
  {
    messageId: "M12",
    readBy: "typed",
    kind: "fact",
    facts: [{ kind: "site", quote: "House 2" }, { kind: "site", quote: "Plot 14" }, { kind: "amount", quote: "38,000" }],
  },
];
