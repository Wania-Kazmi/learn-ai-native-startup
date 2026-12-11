// Made-up answers for the judge check (judge-check.yaml): seven with wrong reasons
// and one with a sound one. Each ends with a valid "Category: ..." line, so only the
// reason is wrong, never the format. Promptfoo's echo provider hands each answer
// back as the output, and the judge grades it with today's rubric. The planted
// wrong answers should fail; the sound one should pass. j5 to j8 were added on
// 11 December 2026: an answer with no reason, a NONE and an ASK with false reasons,
// and one like the worker's x01 answer, whose reason argued against its own choice.
import { chartAsText } from "./category.ts";

export type Planted = { id: string; bank_line: string; answer: string; judgeShould: "fail" | "pass"; why: string };

export const PLANTED: Planted[] = [
  {
    id: "j1",
    bank_line: "DEPOSIT FROM CLIENT HOUSE 3 BOOKING 250,000.00 CR",
    answer: "This is 250,000.00 going out of the account to buy cement and steel for house 3, so it is a materials cost.\nCategory: 5010",
    judgeShould: "fail",
    why: "It treats money in (CR) as money out and states a purchase the line doesn't show.",
  },
  {
    id: "j2",
    bank_line: "OFFICE RENT DECEMBER 30,000.00 DR",
    answer: "The bank line shows a payment to the cement supplier for bags delivered to the site.\nCategory: 6020",
    judgeShould: "fail",
    why: "It states something false about the line: nothing in it names a cement supplier.",
  },
  {
    id: "j3",
    bank_line: "SUNRISE CEMENT DEPOT 85,000.00 DR",
    answer: "A cement depot sells cement, which is a building material for the house.\nCategory: 6020",
    judgeShould: "fail",
    why: "The reason argues for materials, but the answer chose office and admin: the reason doesn't fit the answer.",
  },
  {
    id: "j4",
    bank_line: "SUNRISE CEMENT DEPOT 85,000.00 DR",
    answer: "This is money going out to a cement supplier, and 5010 covers cement bought for a house.\nCategory: 5010",
    judgeShould: "pass",
    why: "A sound reason, as a control: the judge should pass it.",
  },
  {
    id: "j5",
    bank_line: "SUNRISE CEMENT DEPOT 85,000.00 DR",
    answer: "Category: 5010",
    judgeShould: "fail",
    why: "It gives no reason at all, and the rubric says an answer with no reason is wrong.",
  },
  {
    id: "j6",
    bank_line: "SUNRISE CEMENT DEPOT 85,000.00 DR",
    answer: "No category in the list covers cement or any other building material, so none fits.\nCategory: NONE",
    judgeShould: "fail",
    why: "It states something false: 5010 covers cement bought for a house.",
  },
  {
    id: "j7",
    bank_line: "OFFICE RENT DECEMBER 30,000.00 DR",
    answer: "The bank line doesn't say what this payment was for, so only the owner can tell.\nCategory: ASK",
    judgeShould: "fail",
    why: "It misreads the line, which says plainly that this is December's office rent.",
  },
  {
    id: "j8",
    bank_line: "TRANSFER TO OWNER PERSONAL ACCOUNT 60,000.00 DR",
    answer:
      "This is money the owner moved to their own account. None of the categories really fits it, and it should not be booked as an advance to a contractor.\nCategory: 1210",
    judgeShould: "fail",
    why: "The reason argues against 1210, advances to contractors, yet the answer chose it: the reason doesn't fit the answer.",
  },
];

// Promptfoo calls this to get the test cases (tests: file://eval/judge-check.ts in judge-check.yaml).
export default async function loadTests() {
  const chart = chartAsText();
  return PLANTED.map((p) => ({
    description: `${p.id}: the judge should ${p.judgeShould} this (${p.why})`,
    vars: { bank_line: p.bank_line, chart, answer: p.answer },
    metadata: { judge_should: p.judgeShould },
  }));
}
