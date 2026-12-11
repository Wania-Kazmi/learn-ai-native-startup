// The spreadsheet writer: it turns rows into a real .xlsx file (a zip of XML parts).
// These tests open the zip again and read the parts, so they need no spreadsheet program.
import { strFromU8, unzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { columnLetters, writeXlsx, type SheetSpec } from "../src/core/xlsx.ts";

const checked: SheetSpec = {
  name: "Checked payments",
  header: ["Date", "Bank line", "Out"],
  rows: [
    ["2026-11-23", "SUNRISE CEMENT DEPOT", 85000],
    ["2026-11-24", "Tom & Sons <test> \"quoted\"", 1850.5],
    ["Total", null, 86850.5],
  ],
  moneyColumns: [2],
  boldRows: [2],
  columnWidths: [12, 40, 14],
};
const questions: SheetSpec = { name: "Questions to answer", header: ["Bank line", "Question"], rows: [["CITY HARDWARE MART", "What was bought?"]] };

function parts(bytes: Uint8Array): Record<string, string> {
  return Object.fromEntries(Object.entries(unzipSync(bytes)).map(([name, data]) => [name, strFromU8(data)]));
}

describe("writeXlsx", () => {
  it("writes every part a spreadsheet program needs", () => {
    const files = parts(writeXlsx([checked, questions]));
    expect(Object.keys(files).sort()).toEqual([
      "[Content_Types].xml",
      "_rels/.rels",
      "xl/_rels/workbook.xml.rels",
      "xl/styles.xml",
      "xl/workbook.xml",
      "xl/worksheets/sheet1.xml",
      "xl/worksheets/sheet2.xml",
    ]);
    for (const xml of Object.values(files)) expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>')).toBe(true);
  });

  it("names the two tabs in order", () => {
    const { "xl/workbook.xml": workbook } = parts(writeXlsx([checked, questions]));
    expect(workbook).toContain('<sheet name="Checked payments" sheetId="1" r:id="rId1"/><sheet name="Questions to answer" sheetId="2" r:id="rId2"/>');
  });

  it("writes the header in bold and keeps it in view", () => {
    const sheet = parts(writeXlsx([checked]))["xl/worksheets/sheet1.xml"]!;
    expect(sheet).toContain('<c r="A1" t="inlineStr" s="1"><is><t xml:space="preserve">Date</t></is></c>');
    expect(sheet).toContain('<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>');
  });

  it("writes numbers as numbers, with the money format on money columns", () => {
    const sheet = parts(writeXlsx([checked]))["xl/worksheets/sheet1.xml"]!;
    expect(sheet).toContain('<c r="C2" s="2"><v>85000</v></c>');
    expect(sheet).toContain('<c r="C3" s="2"><v>1850.5</v></c>');
  });

  it("writes a bold row in bold, money included, and leaves empty cells out", () => {
    const sheet = parts(writeXlsx([checked]))["xl/worksheets/sheet1.xml"]!;
    expect(sheet).toContain('<row r="4"><c r="A4" t="inlineStr" s="1"><is><t xml:space="preserve">Total</t></is></c><c r="C4" s="3"><v>86850.5</v></c></row>');
  });

  it("escapes the characters XML reserves and drops ones it forbids", () => {
    const sheet = parts(writeXlsx([{ name: "A", header: ["x"], rows: [["a & b < c > d \u0001 end"]] }]))["xl/worksheets/sheet1.xml"]!;
    expect(sheet).toContain("a &amp; b &lt; c &gt; d  end");
    const second = parts(writeXlsx([checked]))["xl/worksheets/sheet1.xml"]!;
    expect(second).toContain("Tom &amp; Sons &lt;test&gt; \"quoted\"");
  });

  it("sets the column widths it is given", () => {
    const sheet = parts(writeXlsx([checked]))["xl/worksheets/sheet1.xml"]!;
    expect(sheet).toContain('<cols><col min="1" max="1" width="12" customWidth="1"/><col min="2" max="2" width="40" customWidth="1"/><col min="3" max="3" width="14" customWidth="1"/></cols>');
  });

  it("gives the same bytes for the same rows", () => {
    expect(writeXlsx([checked, questions])).toEqual(writeXlsx([checked, questions]));
  });

  it("refuses tab names a spreadsheet program would reject", () => {
    expect(() => writeXlsx([])).toThrow(/at least one sheet/);
    expect(() => writeXlsx([{ ...checked, name: "" }])).toThrow(/sheet name/);
    expect(() => writeXlsx([{ ...checked, name: "x".repeat(32) }])).toThrow(/sheet name/);
    expect(() => writeXlsx([{ ...checked, name: "a/b" }])).toThrow(/sheet name/);
    expect(() => writeXlsx([checked, { ...questions, name: "checked PAYMENTS" }])).toThrow(/used twice/);
  });

  it("refuses a number that is not a real amount", () => {
    expect(() => writeXlsx([{ name: "A", header: ["x"], rows: [[Number.NaN]] }])).toThrow(/row 1, column A/);
    expect(() => writeXlsx([{ name: "A", header: ["x"], rows: [[Number.POSITIVE_INFINITY]] }])).toThrow(/row 1, column A/);
  });
});

describe("columnLetters", () => {
  it("counts past Z", () => {
    expect([0, 1, 25, 26, 27, 51, 52, 701, 702].map(columnLetters)).toEqual(["A", "B", "Z", "AA", "AB", "AZ", "BA", "ZZ", "AAA"]);
  });
});
