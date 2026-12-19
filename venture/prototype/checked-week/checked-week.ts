// Ledger Desk's step 14 prop: the checked week a small house builder gets back.
//
// It runs the review desk (../review-desk) on its made-up sample week, plays
// our reviewer, and writes the spreadsheet the builder would receive: two tabs,
// "Checked payments" and "Questions to answer". Everything in it is made up:
// the builder, the bank lines, the receipts and the messages.
//
//   node checked-week.ts          writes the spreadsheet next to this file
//   node --test checked-week.test.ts
import { readFileSync, writeFileSync } from "node:fs";
import { parseChatExport } from "../review-desk/src/core/chat.ts";
import { runDesk } from "../review-desk/src/core/desk.ts";
import { formatMoney } from "../review-desk/src/core/money.ts";
import { importBankCsv } from "../review-desk/src/core/import.ts";
import type { Action, DeskResult, FieldName, WeekInput } from "../review-desk/src/core/types.ts";
import { prepareSheet } from "../review-desk/src/core/workbook.ts";
import { SAMPLE_MESSAGE_READINGS } from "../review-desk/src/sample/message-readings.ts";
import { SAMPLE_PROFILE, SAMPLE_WEEK_LABEL } from "../review-desk/src/sample/profile.ts";
import { SAMPLE_RECEIPTS } from "../review-desk/src/sample/receipts.ts";

// Node tells a run from an import with import.meta.main, from version 24.2.
if (typeof import.meta.main !== "boolean") throw new Error("Use Node 24.2 or later: older versions can't run this script.");

const SAMPLE = new URL("../review-desk/src/sample/", import.meta.url);
const FIELDS: FieldName[] = ["for", "site", "category"];

/**
 * The review desk's sample week, read from its files. The desk's own loader
 * (src/sample/week.ts) uses an import that only its build tool understands, so
 * this does the same few steps with plain Node.
 */
export function loadWeek(): WeekInput {
  const profile = structuredClone(SAMPLE_PROFILE);
  const imported = importBankCsv(readFileSync(new URL("bank.csv", SAMPLE), "utf8"), { fileName: "demo-builder-bank-2026-11-23.csv" });
  if (!imported.ok) throw new Error(`The bank file was refused. ${imported.problems.map((p) => p.problem).join(" ")}`);
  const { messages, photoSends } = parseChatExport(readFileSync(new URL("chat.txt", SAMPLE), "utf8"), profile.senders);
  return {
    profile,
    weekLabel: SAMPLE_WEEK_LABEL,
    bank: imported.export,
    receipts: structuredClone(SAMPLE_RECEIPTS),
    messages,
    photoSends,
    messageReadings: structuredClone(SAMPLE_MESSAGE_READINGS),
  };
}

/**
 * The script plays our reviewer, the way the review desk's own screen lets a
 * person do it: on each line where the desk filled at least one field, accept
 * every filled field as it stands. That marks the line "Looked at" and fills
 * nothing. A line where every field is a question has nothing to accept, so it
 * stays "Not yet". No person looked at these made-up lines.
 */
export function playTheReviewer(week: WeekInput, firstRun: DeskResult): Action[] {
  const actions: Action[] = [];
  for (const payment of firstRun.payments) {
    const seen: Partial<Record<FieldName, string>> = {};
    for (const name of FIELDS) {
      const field = payment[name];
      if (field.state === "supported") seen[name] = field.text;
    }
    if (Object.keys(seen).length === 0) continue;
    actions.push({ seq: actions.length + 1, fingerprint: week.bank.fingerprint, by: "reviewer", type: "accept", lineId: payment.line.id, seen });
  }
  return actions;
}

/** The week as the builder gets it back: checked, looked at where there was something to look at, with the questions still open. */
export function makeCheckedWeek(): { week: WeekInput; result: DeskResult; bytes: Uint8Array; fileName: string } {
  const week = loadWeek();
  const result = runDesk(week, playTheReviewer(week, runDesk(week, [])));
  const { workbook, checks, bytes } = prepareSheet(week, result);
  if (!bytes) {
    const failed = checks.filter((check) => !check.passed).map((check) => `${check.id}: ${check.detail}`);
    throw new Error(`Stop. The spreadsheet is not ready. ${failed.join(" ")}`);
  }
  return { week, result, bytes, fileName: workbook.fileName };
}

if (import.meta.main) {
  const { week, result, bytes, fileName } = makeCheckedWeek();
  writeFileSync(new URL(fileName, import.meta.url), bytes);
  const c = result.counts;
  const control = week.bank.control;
  console.log(`Wrote ${fileName} (made-up data only).`);
  console.log(`${c.lines} bank lines: ${c.checked} checked, ${c.waiting} waiting on ${c.questionsOpen} questions for the builder. Looked at: ${c.lookedAt} of ${c.lines}.`);
  console.log(`Money out ${formatMoney(control.outMinor)}, money in ${formatMoney(control.inMinor)}: the same as the bank file.`);
}
