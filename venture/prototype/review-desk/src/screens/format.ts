// Small helpers the screens share for writing ids, money and days.
// The numbers themselves always come from the core.
import { longDay, shortDay } from "../core/dates.ts";
import { formatMoney } from "../core/money.ts";
import type { BankLine, DeskResult, Evidence } from "../core/types.ts";

export { formatMoney, longDay, shortDay };

/** "R01" becomes "R-01", "M04" becomes "M-04". The same tag is used on the desk, the phone and the sheet. */
export const tag = (id: string): string => id.replace(/^([A-Z])(\d+)$/, "$1-$2");

/** The short tag of one piece of evidence: R-02, M-03, B for the bank's words, A-03 for the answer to question 3. */
export function evidenceTag(evidence: Evidence, result: DeskResult): string {
  switch (evidence.kind) {
    case "receipt":
      return tag(evidence.receiptId);
    case "message":
      return tag(evidence.messageId);
    case "bank":
      return "B";
    case "answer": {
      const question = result.questions.find((q) => q.id === evidence.questionId);
      return question ? `A-${String(question.number).padStart(2, "0")}` : "A";
    }
    case "reviewer":
      return "V";
    case "follows":
      return `Line ${Number(evidence.lineId.slice(1))}`;
  }
}

/** "3,450.00 out" or "400,000.00 in". Two words, never a minus sign. */
export const amountWords = (line: BankLine): string => `${formatMoney(line.amountMinor)} ${line.direction === "out" ? "out" : "in"}`;

/** The number of a bank line from its id: "L08" is 8. */
export const lineNumber = (lineId: string): number => Number(lineId.slice(1));
