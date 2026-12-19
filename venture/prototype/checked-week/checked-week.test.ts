// Tests for the step 14 prop: the checked week a builder gets back.
//
// Written before checked-week.ts, then tightened after a review on 19 December
// 2026. They read the spreadsheet the way a stranger would: they unzip the
// file's bytes with their own code (not the review desk's) and add up the bank
// file themselves, so neither side checks itself.
//
// Run: node --test checked-week.test.ts   (or npm test)
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { inflateRawSync } from "node:zlib";
import { runDesk } from "../review-desk/src/core/desk.ts";
import { ruleById } from "../review-desk/src/core/rules.ts";
import { loadWeek, makeCheckedWeek } from "./checked-week.ts";

// ---------------------------------------------------------------- reading the file, independently

/** The text files inside a zip, by name. An .xlsx file is a zip of XML files. */
function unzip(bytes: Uint8Array): Map<string, string> {
  const buf = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  let end = -1;
  for (let i = buf.length - 22; i >= 0; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      end = i;
      break;
    }
  }
  assert.ok(end >= 0, "The file is not a zip, so it is not an .xlsx file");
  const count = buf.readUInt16LE(end + 10);
  let p = buf.readUInt32LE(end + 16);
  const files = new Map<string, string>();
  for (let n = 0; n < count; n++) {
    assert.equal(buf.readUInt32LE(p), 0x02014b50, "A damaged zip directory");
    const method = buf.readUInt16LE(p + 10);
    const size = buf.readUInt32LE(p + 20);
    const nameLength = buf.readUInt16LE(p + 28);
    const extraLength = buf.readUInt16LE(p + 30);
    const commentLength = buf.readUInt16LE(p + 32);
    const local = buf.readUInt32LE(p + 42);
    const name = buf.toString("utf8", p + 46, p + 46 + nameLength);
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const data = buf.subarray(start, start + size);
    files.set(name, (method === 8 ? inflateRawSync(data) : data).toString("utf8"));
    p += 46 + nameLength + extraLength + commentLength;
  }
  return files;
}

const unescapeXml = (text: string): string =>
  text.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");

type Cell = string | number;

/** Every row of one tab, as cells keyed by column letter. */
function rowsOf(sheetXml: string): Map<string, Cell>[] {
  const rows: Map<string, Cell>[] = [];
  for (const row of sheetXml.matchAll(/<row [^>]*>(.*?)<\/row>/g)) {
    const cells = new Map<string, Cell>();
    for (const cell of row[1]!.matchAll(/<c r="([A-Z]+)\d+"[^>]*?(?:\/>|>(.*?)<\/c>)/g)) {
      const inner = cell[2] ?? "";
      const text = /<t[^>]*>(.*?)<\/t>/.exec(inner);
      const number = /<v>(.*?)<\/v>/.exec(inner);
      if (text) cells.set(cell[1]!, unescapeXml(text[1]!));
      else if (number) cells.set(cell[1]!, Number(number[1]));
    }
    rows.push(cells);
  }
  return rows;
}

/** A tab as a table: the rows under the header row whose first cell is `firstHeader`. */
function table(rows: Map<string, Cell>[], firstHeader: string): { header: string[]; column: (name: string) => string; body: Map<string, Cell>[] } {
  const at = rows.findIndex((row) => row.get("A") === firstHeader);
  assert.ok(at >= 0, `No header row starting "${firstHeader}"`);
  const letters = new Map<string, string>();
  const uses = new Map<string, number>();
  for (const [letter, value] of rows[at]!) {
    letters.set(String(value), letter);
    uses.set(String(value), (uses.get(String(value)) ?? 0) + 1);
  }
  return {
    header: [...rows[at]!.values()].map(String),
    column: (name) => {
      // Tab 2 has two columns called "Question", so a name must be unique to be looked up.
      assert.equal(uses.get(name), 1, `"${name}" names ${uses.get(name) ?? 0} columns, not exactly one`);
      return letters.get(name)!;
    },
    body: rows.slice(at + 1),
  };
}

const toMinor = (amount: Cell | undefined): number => (typeof amount === "number" ? Math.round(amount * 100) : 0);
const money = (minor: number): string => new Intl.NumberFormat("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(minor / 100);

// ---------------------------------------------------------------- the bank file, added up here

const BANK_CSV = readFileSync(new URL("../review-desk/src/sample/bank.csv", import.meta.url), "utf8");

/** Splits one CSV line, keeping commas inside quotes. */
function splitCsv(line: string): string[] {
  const out: string[] = [];
  let field = "";
  let quoted = false;
  for (const ch of line) {
    if (ch === '"') quoted = !quoted;
    else if (ch === "," && !quoted) {
      out.push(field);
      field = "";
    } else field += ch;
  }
  out.push(field);
  return out;
}

/** "142,500.00" as 14250000 hundredths, with no floating point on the way. */
function minorOf(text: string): number {
  if (text.trim() === "") return 0;
  const [whole, cents = "00"] = text.replace(/,/g, "").split(".");
  return Number(whole) * 100 + Number(cents.padEnd(2, "0"));
}

const CSV_LINES = BANK_CSV.split(/\r?\n/).filter((line) => line.trim() !== "");
const BANK_LINES = CSV_LINES.slice(CSV_LINES.findIndex((line) => line.startsWith("Date,")) + 1)
  .filter((line) => /^\d{2}\/\d{2}\/\d{4},/.test(line))
  .map((line) => {
    const [date, words, debit, credit] = splitCsv(line);
    const [d, m, y] = date!.split("/");
    return { date: `${y}-${m}-${d}`, words: words!, outMinor: minorOf(debit!), inMinor: minorOf(credit!) };
  });
const balanceOf = (label: string): number => minorOf(splitCsv(CSV_LINES.find((line) => line.startsWith(`${label},`)) ?? `${label},`)[1] ?? "");

// ---------------------------------------------------------------- the tests

const made = makeCheckedWeek();
const files = unzip(made.bytes);
const sheet1 = rowsOf(files.get("xl/worksheets/sheet1.xml") ?? "");
const tab1 = table(sheet1, "No.");
const tab2 = table(rowsOf(files.get("xl/worksheets/sheet2.xml") ?? ""), "Question");
const paymentRows = tab1.body.filter((row) => typeof row.get("A") === "number");
const questionRows = tab2.body.filter((row) => /^Q\d+$/.test(String(row.get("A") ?? "")));
const sheet1Text = sheet1.flatMap((row) => [...row.values()]).join("\n");

test("the file has the offer's two tabs, in order, 21 and 15 columns wide", () => {
  const names = [...(files.get("xl/workbook.xml") ?? "").matchAll(/<sheet name="([^"]*)"/g)].map((m) => unescapeXml(m[1]!));
  assert.deepEqual(names, ["Checked payments", "Questions to answer"]);
  assert.equal(tab1.header.length, 21);
  assert.equal(tab2.header.length, 15);
});

test("tab 1 has every bank line once, in the bank's order, with the bank's own date, words and amount", () => {
  assert.equal(BANK_LINES.length, 20, "the sample bank file should have 20 lines");
  assert.deepEqual(
    paymentRows.map((row) => row.get("A")),
    BANK_LINES.map((_, i) => i + 1),
  );
  paymentRows.forEach((row, i) => {
    const bank = BANK_LINES[i]!;
    assert.equal(row.get(tab1.column("Date")), bank.date, `line ${i + 1}: date`);
    assert.equal(row.get(tab1.column("Bank description")), bank.words, `line ${i + 1}: words`);
    assert.equal(toMinor(row.get(tab1.column("Money out"))), bank.outMinor, `line ${i + 1}: money out`);
    assert.equal(toMinor(row.get(tab1.column("Money in"))), bank.inMinor, `line ${i + 1}: money in`);
  });
});

test("tab 1's totals and balance line agree with the bank file, added up here", () => {
  const out = BANK_LINES.reduce((sum, line) => sum + line.outMinor, 0);
  const into = BANK_LINES.reduce((sum, line) => sum + line.inMinor, 0);
  assert.equal(out, 57065000);
  assert.equal(into, 65500000);
  const totals = tab1.body.find((row) => row.get("A") === "Totals");
  assert.ok(totals, "no totals row");
  assert.equal(toMinor(totals.get(tab1.column("Money out"))), out);
  assert.equal(toMinor(totals.get(tab1.column("Money in"))), into);
  assert.equal(paymentRows.reduce((sum, row) => sum + toMinor(row.get(tab1.column("Money out"))), 0), out);
  assert.equal(paymentRows.reduce((sum, row) => sum + toMinor(row.get(tab1.column("Money in"))), 0), into);
  const opening = balanceOf("Opening balance");
  const closing = balanceOf("Closing balance");
  assert.equal(opening + into - out, closing, "the bank file's own lines should take its opening balance to its closing one");
  assert.ok(sheet1Text.includes(`Opening balance ${money(opening)}, plus money in, less money out, gives ${money(closing)}.`), "the balance line");
  assert.ok(sheet1Text.includes(`The bank's closing balance is ${money(closing)}.`), "the bank's closing balance");
});

test("every payment the papers don't explain waits on a question for the builder, and every question is on tab 2", () => {
  const onTab2 = new Map(questionRows.map((row) => [String(row.get("A")), row]));
  assert.ok(questionRows.length > 0, "tab 2 has no questions");
  for (const row of paymentRows) {
    const asked = [...row.values()].filter((cell) => typeof cell === "string" && cell.startsWith("Asked: ")).map((cell) => String(cell).slice(7));
    const status = row.get(tab1.column("Status"));
    if (status === "Waiting") assert.ok(asked.length > 0, `line ${row.get("A")} waits but asks nothing`);
    else assert.equal(status, "Checked", `line ${row.get("A")}: status`);
    if (status === "Checked") assert.equal(asked.length, 0, `line ${row.get("A")} is checked but still asks`);
    for (const q of asked) {
      const question = onTab2.get(q);
      assert.ok(question, `line ${row.get("A")} asks ${q}, which is not on tab 2`);
      assert.equal(question.get(tab2.column("Payment no.")), row.get("A"), `${q} names another payment`);
    }
  }
  for (const row of questionRows) {
    assert.equal(row.get(tab2.column("Who answers")), "You", `${row.get("A")}: the builder answers`);
    assert.equal(row.get(tab2.column("Status")), "Open", `${row.get("A")}: still open`);
  }
});

// Pins today's sample week. The prop's README, NOTES.md and solution-concept.md
// quote these numbers, so a change to the sample must change them too.
test("today's sample: 10 checked, 10 waiting, 12 questions, 15 looked at, 14 lines naming a draft rule", () => {
  const status = (s: string) => paymentRows.filter((row) => row.get(tab1.column("Status")) === s).length;
  assert.equal(status("Checked"), 10);
  assert.equal(status("Waiting"), 10);
  assert.equal(questionRows.length, 12);
  assert.equal(paymentRows.filter((row) => row.get(tab1.column("Looked at")) === "Yes").length, 15);
  assert.deepEqual(
    paymentRows.filter((row) => row.get(tab1.column("Looked at")) === "Not yet").map((row) => row.get("A")),
    [4, 7, 8, 16, 19],
  );
  assert.ok(sheet1Text.includes("Looked at by a person: 15 of 20."), "the top line's count");
  assert.equal(paymentRows.filter((row) => String(row.get(tab1.column("Notes for your accountant")) ?? "").includes("Draft rules used:")).length, 14);
  // The rules the file rests on that carry no draft mark, so no line names them.
  const unmarked = new Set<string>();
  for (const payment of made.result.payments) {
    for (const name of ["for", "site", "category"] as const) {
      const field = payment[name];
      if (field.state === "supported") for (const id of field.ruleIds) if (ruleById(id)?.draft === false) unmarked.add(id);
    }
  }
  assert.deepEqual([...unmarked].sort(), ["FOR-M", "FOR-R", "SITE-B"]);
});

test("the script plays our reviewer as the desk's screen allows, and it fills nothing", () => {
  const fieldColumns = ["What for", "Site", "Category code"].map((name) => tab1.column(name));
  for (const row of paymentRows) {
    const nothingFilled = fieldColumns.every((col) => String(row.get(col) ?? "").startsWith("Asked: "));
    // The screen can't accept a line where every field is a question: there is nothing to accept.
    assert.equal(row.get(tab1.column("Looked at")), nothingFilled ? "Not yet" : "Yes", `line ${row.get("A")}`);
  }
  assert.equal(made.result.rejectedActions.length, 0);
  const before = runDesk(loadWeek(), []);
  const words = (field: { state: string; text?: string }) => (field.state === "supported" ? `supported: ${field.text}` : field.state);
  before.payments.forEach((payment, i) => {
    const after = made.result.payments[i]!;
    for (const name of ["for", "site", "category"] as const) {
      assert.equal(words(after[name]), words(payment[name]), `line ${payment.line.row}, ${name}`);
    }
  });
  assert.deepEqual(
    made.result.questions.map((q) => `${q.number}: ${q.text}`),
    before.questions.map((q) => `${q.number}: ${q.text}`),
  );
});

test("the file says it is made up, and says what it is not", () => {
  assert.match(sheet1Text, /made-up sample/);
  assert.match(sheet1Text, /Nothing here was posted to any books/);
  assert.match(sheet1Text, /It is not a tax filing and it is not signed off/);
  assert.match(sheet1Text, /Rules marked draft have not been checked by an accountant/);
  assert.match(BANK_CSV, /made-up sample/);
});

test("the script gives the same bytes every time it runs", () => {
  assert.equal(Buffer.compare(Buffer.from(makeCheckedWeek().bytes), Buffer.from(made.bytes)), 0);
});

// Compares what is inside the zip, not its bytes: a zip stores each part's time
// in the computer's own time zone, so the bytes differ from one zone to another.
test("the spreadsheet in this folder holds what the script makes now (run node checked-week.ts after any change)", () => {
  const path = new URL(made.fileName, import.meta.url);
  assert.ok(existsSync(path), `${made.fileName} is missing: run node checked-week.ts`);
  assert.deepEqual(unzip(readFileSync(path)), files, `${made.fileName} is out of date: run node checked-week.ts`);
});
