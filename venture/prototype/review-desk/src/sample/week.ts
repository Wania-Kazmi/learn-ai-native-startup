// Puts the sample week together from its files: the bank export, the chat
// export, the typed readings and the builder's setup. Everything is made up.
import bankCsv from "./bank.csv?raw";
import chatText from "./chat.txt?raw";
import { parseChatExport } from "../core/chat.ts";
import { importBankCsv } from "../core/import.ts";
import type { Action, MessageReading, Profile, ReceiptReading, WeekInput } from "../core/types.ts";
import { SAMPLE_MESSAGE_READINGS } from "./message-readings.ts";
import { SAMPLE_PROFILE, SAMPLE_WEEK_LABEL } from "./profile.ts";
import { SAMPLE_RECEIPTS } from "./receipts.ts";

export const SAMPLE_BANK_CSV: string = bankCsv;
export const SAMPLE_CHAT: string = chatText;
export const SAMPLE_BANK_FILE_NAME = "demo-builder-bank-2026-11-23.csv";

/** Builds a week from its parts. Throws when the bank file is refused, with every problem in the message. */
export function buildWeek(parts: {
  bankCsv: string;
  chat: string;
  receipts: ReceiptReading[];
  messageReadings: MessageReading[];
  profile?: Profile;
  fileName?: string;
  weekLabel?: string;
}): WeekInput {
  const profile = parts.profile ?? SAMPLE_PROFILE;
  const imported = importBankCsv(parts.bankCsv, { fileName: parts.fileName ?? SAMPLE_BANK_FILE_NAME });
  if (!imported.ok) throw new Error(`The bank file was refused. ${imported.problems.map((p) => p.problem).join(" ")}`);
  const { messages, photoSends } = parseChatExport(parts.chat, profile.senders);
  return {
    profile,
    weekLabel: parts.weekLabel ?? SAMPLE_WEEK_LABEL,
    bank: imported.export,
    receipts: parts.receipts,
    messages,
    photoSends,
    messageReadings: parts.messageReadings,
  };
}

/** The sample week, as a fresh copy each call, so a test may change it freely. */
export function loadSampleWeek(): WeekInput {
  return buildWeek({
    bankCsv: SAMPLE_BANK_CSV,
    chat: SAMPLE_CHAT,
    receipts: structuredClone(SAMPLE_RECEIPTS),
    messageReadings: structuredClone(SAMPLE_MESSAGE_READINGS),
    profile: structuredClone(SAMPLE_PROFILE),
  });
}

/** One answer from the builder, tied to this week. */
export function answer(week: WeekInput, seq: number, questionId: string, choiceId: string, text?: string): Action {
  const action: Action = { type: "answer", seq, fingerprint: week.bank.fingerprint, by: "builder", questionId, choiceId };
  if (text !== undefined) action.text = text;
  return action;
}
