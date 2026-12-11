// The score: the desk compared with right answers written before it ran.
// SPEC.md section 12.
//
// It is stricter than "was the value right". A right value that rests on the
// wrong kind of evidence counts as a guess, and a question the desk did not
// need to ask is counted too, so a desk that asks about everything cannot win.
import { sameCategory, sameSite } from "./values.ts";
import type { CategoryValue, DeskResult, ExpectedField, ExpectedLine, Field, FieldName, Score, ScoreBox, ScoreCell, SiteValue } from "./types.ts";

function judge(name: FieldName, field: Field<unknown>, expected: ExpectedField): { box: ScoreBox; note: string } {
  if (expected.expect === "ask") {
    return field.state === "question"
      ? { box: "asked_right", note: "Asked, and right to ask." }
      : { box: "guessed", note: `Filled in "${field.text}" where the right answer is to ask.` };
  }
  if (field.state === "question") return { box: "asked_more", note: "Asked, but the evidence was there." };

  let same = true;
  if (name === "for") {
    const text = field.text.toLowerCase();
    same = (expected.mustMention ?? []).every((word) => text.includes(word.toLowerCase()));
  } else if (name === "site") {
    same = expected.value !== undefined && sameSite(field.value as SiteValue, expected.value as SiteValue);
  } else {
    same = expected.value !== undefined && sameCategory(field.value as CategoryValue, expected.value as CategoryValue);
  }
  if (!same) return { box: "wrong", note: `Filled in "${field.text}", which is not the right answer.` };

  const kinds = new Set(field.evidence.map((e) => e.kind));
  const missing = expected.rests.filter((kind) => !kinds.has(kind));
  if (missing.length > 0) return { box: "guessed", note: `Right value, but it does not rest on the expected evidence (${missing.join(", ")}).` };
  return { box: "right", note: "Filled in, and right." };
}

export function scoreDesk(result: DeskResult, expected: ExpectedLine[]): Score {
  const cells: ScoreCell[] = [];
  for (const line of expected) {
    const payment = result.payments.find((p) => p.line.id === line.lineId);
    for (const name of ["for", "site", "category"] as const) {
      if (!payment) {
        cells.push({ lineId: line.lineId, field: name, box: "wrong", note: "The line is missing from the result." });
        continue;
      }
      cells.push({ lineId: line.lineId, field: name, ...judge(name, payment[name], line[name]) });
    }
  }
  const count = (box: ScoreBox): number => cells.filter((cell) => cell.box === box).length;
  return {
    cells,
    right: count("right"),
    guessed: count("guessed"),
    wrong: count("wrong"),
    askedMore: count("asked_more"),
    askedRight: count("asked_right"),
    questions: result.counts.questionsOpen,
    paymentsWithQuestions: result.counts.paymentsWithQuestions,
  };
}

/** Papers linked as expected, linked where none was expected (must be 0), and rightly left unlinked. */
export function scoreLinks(result: DeskResult, expectedLinks: Record<string, string[]>): { right: number; wrong: number; leftUnlinked: number } {
  let right = 0;
  let wrong = 0;
  let leftUnlinked = 0;
  for (const payment of result.payments) {
    const want = expectedLinks[payment.line.id] ?? [];
    const got = payment.receiptIds;
    if (got.some((id) => !want.includes(id))) wrong += 1;
    else if (want.length === 0) leftUnlinked += 1;
    else if (want.every((id) => got.includes(id))) right += 1;
  }
  return { right, wrong, leftUnlinked };
}
