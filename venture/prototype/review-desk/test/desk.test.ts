// The desk run on the whole sample week, compared with right answers that were
// written before the matching code (src/sample/expected.ts).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { weekdayName } from "../src/core/dates.ts";
import { runDesk } from "../src/core/desk.ts";
import { formatMoney } from "../src/core/money.ts";
import { trusted } from "../src/core/readings.ts";
import { recheck, sabotage, sabotageWorkbook, TRIPS, type Sabotage } from "../src/core/sabotage.ts";
import { scoreDesk, scoreLinks } from "../src/core/score.ts";
import { categoryKey, siteKey } from "../src/core/summary.ts";
import { quoteIsIn } from "../src/core/text.ts";
import { sameCategory, sameSite } from "../src/core/values.ts";
import { buildWorkbook, prepareSheet, proveWorkbook, readBack, TAB_PAYMENTS, TAB_QUESTIONS, toXlsx } from "../src/core/workbook.ts";
import {
  ANSWER_SCRIPT,
  EXPECTED_FINAL,
  EXPECTED_FIRST_RUN,
  EXPECTED_LINKS,
  GOLDEN_IDS,
  HAND_COUNT_FINAL,
  HAND_COUNT_FIRST_RUN,
} from "../src/sample/expected.ts";
import { SAMPLE_MESSAGE_READINGS } from "../src/sample/message-readings.ts";
import { SAMPLE_PROFILE } from "../src/sample/profile.ts";
import { SAMPLE_RECEIPTS } from "../src/sample/receipts.ts";
import { answer, loadSampleWeek, SAMPLE_BANK_CSV, SAMPLE_CHAT } from "../src/sample/week.ts";

const toolkit = (path: string): string => readFileSync(new URL(`../../../toolkit/tiny-worker/${path}`, import.meta.url), "utf8");

const scripted = (week = loadSampleWeek(), upTo = ANSWER_SCRIPT.length) =>
  ANSWER_SCRIPT.slice(0, upTo).map((a, i) => answer(week, i + 1, a.questionId, a.choiceId));

describe("the sample week's files", () => {
  const week = loadSampleWeek();

  it("uses the twenty bank lines of step 6's golden set, word for word", () => {
    const golden = new Map(
      toolkit("golden/cases.jsonl")
        .split("\n")
        .filter((line) => line.trim() !== "")
        .map((line) => JSON.parse(line) as { id: string; bank_line: string })
        .map((c) => [c.id, c.bank_line]),
    );
    expect(week.bank.lines).toHaveLength(20);
    for (const line of week.bank.lines) {
      const rebuilt = `${line.words} ${formatMoney(line.amountMinor)} ${line.direction === "out" ? "DR" : "CR"}`;
      expect(rebuilt).toBe(golden.get(GOLDEN_IDS[line.id]!));
    }
    expect(new Set(Object.values(GOLDEN_IDS)).size).toBe(20);
  });

  it("uses the same ten categories as the toolkit's list", () => {
    const source = toolkit("src/tool.ts");
    const found = [...source.matchAll(/\{ code: "(\d+)", name: "([^"]+)", use: "([^"]+)" \}/g)].map((m) => ({ code: m[1], name: m[2], use: m[3] }));
    expect(found).toEqual(SAMPLE_PROFILE.categories);
  });

  it("has receipts whose items add up to their totals", () => {
    for (const reading of SAMPLE_RECEIPTS) {
      const items = trusted(reading.items)!;
      const total = trusted(reading.totalMinor)!;
      if (items.every((item) => item.amountMinor !== undefined)) {
        expect(items.reduce((sum, item) => sum + item.amountMinor!, 0), reading.id).toBe(total);
      }
      const paidBefore = trusted(reading.paidBeforeMinor);
      const balance = trusted(reading.balanceMinor);
      if (paidBefore !== null && balance !== null) expect(total - paidBefore, reading.id).toBe(balance);
    }
  });

  it("quotes only words that are in the messages", () => {
    for (const reading of SAMPLE_MESSAGE_READINGS) {
      const message = week.messages.find((m) => m.id === reading.messageId)!;
      for (const fact of reading.facts) expect(quoteIsIn(fact.quote, message.text), `${reading.messageId}: ${fact.quote}`).toBe(true);
    }
    expect(week.messages).toHaveLength(12);
    expect(week.photoSends).toHaveLength(14);
  });

  it("holds no email address and no phone number", () => {
    const everything = SAMPLE_BANK_CSV + SAMPLE_CHAT + JSON.stringify(SAMPLE_RECEIPTS) + JSON.stringify(SAMPLE_PROFILE);
    expect(everything).not.toMatch(/@/);
    expect(everything).not.toMatch(/\+\d{6,}|\b0\d{9,}\b/);
  });

  it("starts on a Monday", () => {
    expect(weekdayName("2026-11-23")).toBe("Monday");
    expect(week.bank.lines[0]!.date).toBe("2026-11-23");
  });
});

describe("the first run, before any answer", () => {
  const week = loadSampleWeek();
  const result = runDesk(week, []);
  const score = scoreDesk(result, EXPECTED_FIRST_RUN);

  it("guesses nothing: no field is filled where the right answer is to ask", () => {
    expect(score.cells.filter((cell) => cell.box === "guessed")).toEqual([]);
  });

  it("gets no field wrong", () => {
    expect(score.cells.filter((cell) => cell.box === "wrong")).toEqual([]);
  });

  it("asks no question the evidence already answers", () => {
    expect(score.cells.filter((cell) => cell.box === "asked_more")).toEqual([]);
  });

  it("fills 38 of the 60 fields and asks about 22", () => {
    expect(score.right).toBe(38);
    expect(score.askedRight).toBe(22);
    expect(score.cells).toHaveLength(60);
  });

  it("matches the hand count made before the code ran", () => {
    expect(result.counts.checked).toBe(HAND_COUNT_FIRST_RUN.checked);
    expect(result.counts.waiting).toBe(HAND_COUNT_FIRST_RUN.waiting);
    expect(result.counts.fieldsSupported).toBe(HAND_COUNT_FIRST_RUN.fieldsSupported);
    expect(result.counts.questionsOpen).toBe(HAND_COUNT_FIRST_RUN.questionsOpen);
    expect(result.counts.paymentsWithQuestions).toBe(HAND_COUNT_FIRST_RUN.paymentsWithQuestions);
    const bySite = Object.fromEntries(result.siteSummary.groups.map((g) => [g.key, g.outMinor]));
    expect(bySite).toEqual(HAND_COUNT_FIRST_RUN.outBySite);
    const byBasis = Object.fromEntries(result.siteSummary.byBasis.map((g) => [g.key, g.outMinor]));
    expect(byBasis).toEqual(HAND_COUNT_FIRST_RUN.outByBasis);
  });

  it("links the papers it should, and no paper it should not", () => {
    expect(scoreLinks(result, EXPECTED_LINKS)).toEqual({ right: 9, wrong: 0, leftUnlinked: 11 });
  });

  it("passes every hard check", () => {
    expect(result.checks.filter((check) => !check.passed)).toEqual([]);
    expect(result.checks.map((check) => check.id)).toEqual(["K1", "K2", "K3", "K4", "K5", "K6", "K7", "K8", "K9", "K10"]);
  });

  it("keeps every bank line, in order, and both totals", () => {
    expect(result.payments.map((p) => p.line)).toEqual(week.bank.lines);
    expect(result.siteSummary.outMinor).toBe(57_065_000);
    expect(result.siteSummary.inMinor).toBe(65_500_000);
  });

  it("never offers a choice in advance, and always offers 'I am not sure' last", () => {
    for (const question of result.questions) {
      expect(question.state).toBe("open");
      expect(question.answer).toBeUndefined();
      expect(question.choices.at(-1)!.id).toBe("not_sure");
    }
  });
});

describe("after the scripted answers", () => {
  const week = loadSampleWeek();
  const result = runDesk(week, scripted(week));

  it("accepts every answer", () => {
    expect(result.rejectedActions).toEqual([]);
    expect(result.counts.answers).toBe(12);
  });

  it("ends with all twenty lines checked and no open question", () => {
    expect(result.counts.checked).toBe(HAND_COUNT_FINAL.checked);
    expect(result.counts.questionsOpen).toBe(0);
    expect(result.questions.every((q) => q.state === "answered")).toBe(true);
  });

  it("ends every line where the right answers say", () => {
    for (const want of EXPECTED_FINAL) {
      const payment = result.payments.find((p) => p.line.id === want.lineId)!;
      expect(payment.site.state, want.lineId).toBe("supported");
      expect(payment.category.state, want.lineId).toBe("supported");
      if (payment.site.state === "supported") expect(sameSite(payment.site.value, want.site), `${want.lineId} site`).toBe(true);
      if (payment.category.state === "supported") expect(sameCategory(payment.category.value, want.category), `${want.lineId} category`).toBe(true);
    }
  });

  it("matches the hand count of money by site and by category", () => {
    const bySite = Object.fromEntries(result.siteSummary.groups.map((g) => [g.key, g.outMinor]));
    expect(bySite).toEqual(HAND_COUNT_FINAL.outBySite);
    const byCategory: Record<string, number> = { unknown: 0 };
    for (const payment of result.payments) {
      if (payment.line.direction !== "out") continue;
      byCategory[categoryKey(payment)] = (byCategory[categoryKey(payment)] ?? 0) + payment.line.amountMinor;
    }
    expect(byCategory).toEqual(HAND_COUNT_FINAL.outByCategory);
    expect(result.payments.map(siteKey)).not.toContain("unknown");
  });

  it("agrees with step 6's golden answers wherever they name a category", () => {
    const golden = new Map(
      toolkit("golden/cases.jsonl")
        .split("\n")
        .filter((line) => line.trim() !== "")
        .map((line) => JSON.parse(line) as { id: string; expected: string })
        .map((c) => [c.id, c.expected]),
    );
    const first = runDesk(week, []);
    for (const payment of result.payments) {
      const want = golden.get(GOLDEN_IDS[payment.line.id]!)!;
      if (want === "NONE" || want === "ASK") {
        // Where the bank line alone cannot tell (or no category fits), the desk must ask first. It may not pick.
        expect(first.payments.find((p) => p.line.id === payment.line.id)!.category.state, payment.line.id).toBe("question");
      } else {
        expect(payment.category.state === "supported" && payment.category.value.kind === "code" ? payment.category.value.code : "", payment.line.id).toBe(want);
      }
    }
  });

  it("passes every hard check at every step of the script", () => {
    for (let n = 0; n <= ANSWER_SCRIPT.length; n += 1) {
      const step = runDesk(week, scripted(week, n));
      expect(step.checks.filter((check) => !check.passed), `after ${n} answers`).toEqual([]);
      expect(step.rejectedActions).toEqual([]);
    }
  });
});

describe("the spreadsheet", () => {
  const week = loadSampleWeek();
  const first = runDesk(week, []);

  it("has the two tabs the plan promises", () => {
    const workbook = buildWorkbook(week, first);
    expect(workbook.sheets.map((s) => s.name)).toEqual([TAB_PAYMENTS, TAB_QUESTIONS]);
    expect(workbook.paymentRows).toBe(20);
  });

  it("is proved against the bank export from its own rows", () => {
    const { proof, checks, bytes } = prepareSheet(week, first);
    expect(proof.bank).toEqual({ lines: 20, outMinor: 57_065_000, inMinor: 65_500_000 });
    expect(proof.sheet).toEqual(proof.bank);
    expect(checks.filter((check) => !check.passed)).toEqual([]);
    expect(checks).toHaveLength(12);
    expect(bytes).not.toBeNull();
  });

  it("reads back from the written file with the same lines and totals", () => {
    expect(readBack(toXlsx(week, first))).toEqual({ lines: 20, outMinor: 57_065_000, inMinor: 65_500_000 });
  });

  it("writes a waiting field as 'Asked: Qn', never as a blank and never as a value", () => {
    const workbook = buildWorkbook(week, first);
    const hardware = workbook.sheets[0].rows[7]!; // line 8, CITY HARDWARE MART
    expect(hardware[2]).toBe("CITY HARDWARE MART");
    expect(hardware[6]).toBe("Waiting");
    expect(String(hardware[7])).toMatch(/^Asked: Q\d+$/);
    expect(String(hardware[9])).toMatch(/^Asked: Q\d+$/);
    expect(String(hardware[11])).toMatch(/^Asked: Q\d+$/);
    expect(workbook.sheets[0].pinkCells).toContainEqual([7, 7]);
    for (const row of workbook.sheets[0].rows.slice(0, 20)) for (const col of [7, 9, 11]) expect(String(row[col] ?? "")).not.toBe("");
  });

  it("keeps answered questions on the second tab, with the answer", () => {
    const after = runDesk(week, scripted(week));
    const rows = buildWorkbook(week, after).sheets[1].rows.filter((row) => /^Q\d+$/.test(String(row[0])));
    expect(rows).toHaveLength(12);
    expect(rows.every((row) => row[14] === "Answered" && String(row[12]).length > 0)).toBe(true);
  });

  it("gives the same bytes for the same week and answers", () => {
    expect(toXlsx(week, first)).toEqual(toXlsx(loadSampleWeek(), runDesk(loadSampleWeek(), [])));
  });

  it("refuses to make a file when a bank line is missing from the result", () => {
    expect(() => toXlsx(week, sabotage(first, "remove_line"))).toThrow(/Stop/);
  });

  it.each(["remove_row", "change_amount", "drop_question_row"] as const)("catches a spreadsheet with damage: %s", (how) => {
    const proof = proveWorkbook(week, sabotageWorkbook(buildWorkbook(week, first), how));
    expect(proof.ok).toBe(false);
  });
});

describe("each hard check catches the damage it is there for", () => {
  const week = loadSampleWeek();
  const good = runDesk(week, []);

  it("passes an undamaged result", () => {
    expect(recheck(week, [], good).filter((check) => !check.passed)).toEqual([]);
  });

  it.each(Object.keys(TRIPS) as Sabotage[])("%s", (how) => {
    const failed = recheck(week, [], sabotage(good, how))
      .filter((check) => !check.passed)
      .map((check) => check.id);
    expect(failed).toContain(TRIPS[how]);
  });

  // My co-founder's, 31 December 2026: K3 and K8 had no damage of their own above, though SPEC.md says every check has.
  it.each([
    ["K3", "change_amount"],
    ["K8", "false_quote"],
  ] as const)("%s fails too, on %s", (id, how) => {
    expect(recheck(week, [], sabotage(good, how)).find((check) => check.id === id)!.passed).toBe(false);
  });

  it("K8 fails on a value that came from a model", () => {
    const damaged = structuredClone(good);
    const field = damaged.payments.find((p) => p.site.state === "supported")!.site as unknown as { by: string };
    field.by = "model";
    expect(recheck(week, [], damaged).filter((check) => !check.passed).map((check) => check.id)).toEqual(["K8"]);
  });

  it("never changes the real result when it makes a damaged copy", () => {
    const before = JSON.stringify(good);
    for (const how of Object.keys(TRIPS) as Sabotage[]) sabotage(good, how);
    expect(JSON.stringify(good)).toBe(before);
  });
});

// Found by a review of the step 14 prop (19 December 2026): two reasons said
// less, or other, than their papers. A reason must repeat what the papers show.
describe("the reasons say what the papers say", () => {
  const result = runDesk(loadSampleWeek(), []);
  const line = (row: number) => result.payments.find((p) => p.line.row === row)!;

  it("a shared site quotes every site each source names, not only the first", () => {
    const site = line(18).site;
    expect(site.state).toBe("supported");
    const why = site.state === "supported" ? site.why : "";
    expect(why).toContain('Labour sheet says "House 2" and "Plot 14".');
    expect(why).toContain('message says "House 2" and "Plot 14".');
  });

  it("a paper that gives money back lists what was returned, not what was bought", () => {
    const what = line(17).for;
    expect(what.state).toBe("supported");
    const why = what.state === "supported" ? what.why : "";
    expect(why).toContain("Credit note CN-118 lists what was returned.");
    expect(why).not.toContain("what was bought");
  });

  it("a paper for goods still lists what was bought", () => {
    const what = line(2).for;
    expect(what.state === "supported" ? what.why : "").toContain("Invoice 2231 lists what was bought.");
  });
});
