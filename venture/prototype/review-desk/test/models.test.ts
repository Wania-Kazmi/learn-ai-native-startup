// The screen models: what each screen shows, worked out from the core's result.
import { describe, expect, it } from "vitest";
import { runDesk } from "../src/core/desk.ts";
import { TRIPS, type Sabotage } from "../src/core/sabotage.ts";
import { builderCards, listedPayments, questionsAsMessage, scoreModel, sheetModel, sitesTable, startExample, stripCells } from "../src/screens/models.ts";
import { ANSWER_SCRIPT, EXPECTED_FIRST_RUN, EXPECTED_LINKS } from "../src/sample/expected.ts";
import { answer, loadSampleWeek } from "../src/sample/week.ts";

const week = loadSampleWeek();
const first = runDesk(week, []);

describe("the week strip", () => {
  it("has one cell for each bank line, in the bank's order", () => {
    const cells = stripCells(first, "L08");
    expect(cells.map((c) => c.row)).toEqual(week.bank.lines.map((l) => l.row));
    expect(cells.filter((c) => c.state === "waiting").map((c) => c.row)).toEqual([4, 6, 7, 8, 9, 10, 12, 13, 16, 19]);
    expect(cells.filter((c) => c.selected).map((c) => c.lineId)).toEqual(["L08"]);
  });

  it("marks the first line of each day", () => {
    expect(stripCells(first).filter((c) => c.dayStart).map((c) => c.row)).toEqual([3, 6, 11, 13, 18]);
  });
});

describe("the list of payments", () => {
  it("a filter hides rows and changes nothing else", () => {
    expect(listedPayments(first, "waiting")).toHaveLength(10);
    expect(listedPayments(first, "all")).toHaveLength(20);
    expect(stripCells(first)).toHaveLength(20);
    expect(sheetModel(week, [], first).workbook.paymentRows).toBe(20);
  });
});

describe("the builder's cards", () => {
  it("shows one card for each waiting payment, with at most two questions", () => {
    const cards = builderCards(first);
    expect(cards.map((c) => c.lineId)).toEqual(["L04", "L06", "L07", "L08", "L09", "L10", "L12", "L13", "L16", "L19"]);
    expect(Math.max(...cards.map((c) => c.questions.length))).toBe(2);
  });

  it("drops a card once its questions are answered", () => {
    const after = runDesk(week, [answer(week, 1, "Q-L06-which_site", "site:house-3")]);
    expect(builderCards(after).map((c) => c.lineId)).not.toContain("L06");
  });

  it("writes the open questions as a plain message, each ending with 'I am not sure'", () => {
    const text = questionsAsMessage(week, first);
    expect(text).toContain("CITY HARDWARE MART");
    expect(text.match(/I am not sure/g)!.length).toBe(13); // once in the first line, once for each of the 12 questions
  });
});

describe("money by site", () => {
  it("adds up to the bank export, with waiting money in its own column", () => {
    const table = sitesTable(week, first);
    expect(table.outMinor).toBe(57_065_000);
    expect(table.outSameAsBank).toBe(true);
    expect(table.inSameAsBank).toBe(true);
    const unknown = table.columns.find((c) => c.waiting)!;
    expect(unknown.outMinor).toBe(20_365_000);
    for (const [i, column] of table.columns.entries()) {
      expect(table.rows.reduce((sum, row) => sum + row.cells[i]!, 0)).toBe(column.outMinor);
    }
  });
});

describe("the score page", () => {
  const model = scoreModel(week, EXPECTED_FIRST_RUN, EXPECTED_LINKS, ANSWER_SCRIPT);

  it("runs the sample week again and finds no guess", () => {
    expect(model.score.guessed).toBe(0);
    expect(model.score.wrong).toBe(0);
    expect(model.score.right + model.score.askedRight + model.score.askedMore).toBe(60);
  });

  it("ends the scripted answers with every line checked", () => {
    expect(model.afterScript).toEqual({ checked: 20, lines: 20, answers: 12, rejected: 0 });
  });

  it("with every paper taken away, still passes every check", () => {
    expect(model.bankWordsOnly.checksFailed).toBe(0);
    expect(model.bankWordsOnly.checked).toBeLessThan(first.counts.checked);
    expect(model.bankWordsOnly.questions).toBeGreaterThan(first.counts.questionsOpen);
  });
});

describe("the send page", () => {
  it("offers the file when every check passes", () => {
    const model = sheetModel(week, [], first);
    expect(model.failed).toEqual([]);
    expect(model.bytes).not.toBeNull();
    expect(model.checks).toHaveLength(12);
  });

  it.each([...(Object.keys(TRIPS) as Sabotage[]), "remove_row", "change_amount", "drop_question_row"] as const)(
    "offers no file after this damage: %s",
    (how) => {
      const model = sheetModel(week, [], first, how);
      expect(model.failed.length).toBeGreaterThan(0);
      expect(model.bytes).toBeNull();
    },
  );

  it("leaves the real result untouched after showing a broken copy", () => {
    const before = JSON.stringify(first);
    sheetModel(week, [], first, "remove_line");
    expect(JSON.stringify(first)).toBe(before);
  });
});

describe("the one-payment example on Start", () => {
  it("shows a checked payment that turns into three questions when its paper is taken away", () => {
    const example = startExample(week, "L15")!;
    expect(example.receiptId).toBe("R11");
    expect(example.on.status).toBe("CHECKED");
    expect([example.off.for.state, example.off.site.state, example.off.category.state]).toEqual(["question", "question", "question"]);
    expect(example.offQuestions.length).toBeGreaterThan(0);
  });
});
