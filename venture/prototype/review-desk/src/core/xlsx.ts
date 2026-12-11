// Writes a real .xlsx file from rows of cells.
//
// An .xlsx file is a zip of small XML files. This writer makes the few parts a
// spreadsheet program needs and nothing else: text, numbers, a bold header that
// stays in view, a money format, bold rows and column widths. It has no browser
// or Node dependency, so it runs in a test, in a browser and later in a Worker.
import { strToU8, zipSync } from "fflate";

export type CellValue = string | number | null;

export type SheetSpec = {
  /** The tab's name: 1 to 31 characters, without / \ ? * : [ ]. */
  name: string;
  header: string[];
  rows: CellValue[][];
  /** Width of each column, in characters. */
  columnWidths?: number[];
  /** Zero-based columns shown as money: 85,000.00. */
  moneyColumns?: number[];
  /** Zero-based rows (not counting the header) written in bold, such as a totals row. */
  boldRows?: number[];
  /** Rows written above the header, such as a title and notes. The header stays in view below them. */
  preamble?: CellValue[][];
  /** Cells given a pink ground, as [row, column], both zero-based and not counting the header. */
  pinkCells?: [number, number][];
};

// The four looks a cell can have. The numbers are positions in styles.xml's cellXfs list.
const STYLE = { plain: 0, bold: 1, money: 2, boldMoney: 3, pink: 4 } as const;

const XML_HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const MAIN_NS = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const REL_NS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const PKG_REL_NS = "http://schemas.openxmlformats.org/package/2006/relationships";

// A zip stores a time for each file. A fixed one makes the same rows give the same bytes.
const FIXED_TIME = new Date("2026-01-01T00:00:00Z");

/** 0 is A, 25 is Z, 26 is AA. */
export function columnLetters(index: number): string {
  let n = index;
  let letters = "";
  do {
    letters = String.fromCharCode(65 + (n % 26)) + letters;
    n = Math.floor(n / 26) - 1;
  } while (n >= 0);
  return letters;
}

// XML reserves & < >, and forbids most control characters outright.
function escapeXml(text: string): string {
  return text
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F￾￿]/g, "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function escapeAttribute(text: string): string {
  return escapeXml(text).replace(/"/g, "&quot;");
}

function checkSheetNames(sheets: SheetSpec[]): void {
  if (sheets.length === 0) throw new Error("A spreadsheet needs at least one sheet");
  const seen = new Set<string>();
  for (const sheet of sheets) {
    const name = sheet.name;
    if (name.length < 1 || name.length > 31 || /[/\\?*:[\]]/.test(name) || name.startsWith("'") || name.endsWith("'")) {
      throw new Error(`"${name}" can't be a sheet name: use 1 to 31 characters, without / \\ ? * : [ ]`);
    }
    const key = name.toLowerCase();
    if (seen.has(key)) throw new Error(`The sheet name "${name}" is used twice`);
    seen.add(key);
  }
}

function cellXml(value: CellValue, ref: string, style: number, where: string): string {
  if (value === null || value === "") return "";
  const s = style === STYLE.plain ? "" : ` s="${style}"`;
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new Error(`${where} holds a number that isn't a real amount`);
    return `<c r="${ref}"${s}><v>${value}</v></c>`;
  }
  return `<c r="${ref}" t="inlineStr"${s}><is><t xml:space="preserve">${escapeXml(value)}</t></is></c>`;
}

function sheetXml(sheet: SheetSpec): string {
  const money = new Set(sheet.moneyColumns ?? []);
  const bold = new Set(sheet.boldRows ?? []);
  const pink = new Set((sheet.pinkCells ?? []).map(([r, c]) => `${r},${c}`));
  const preamble = sheet.preamble ?? [];
  const lines: string[] = [];

  // Rows above the header: a title and notes, the first one in bold.
  preamble.forEach((row, r) => {
    const cells = row.map((value, c) => cellXml(value, `${columnLetters(c)}${r + 1}`, r === 0 ? STYLE.bold : STYLE.plain, `${sheet.name}, heading row ${r + 1}`)).join("");
    lines.push(`<row r="${r + 1}">${cells}</row>`);
  });

  const headerRow = preamble.length + 1;
  const header = sheet.header.map((text, c) => cellXml(text, `${columnLetters(c)}${headerRow}`, STYLE.bold, `${sheet.name}, header`)).join("");
  lines.push(`<row r="${headerRow}">${header}</row>`);

  sheet.rows.forEach((row, r) => {
    const rowNumber = headerRow + 1 + r;
    const cells = row
      .map((value, c) => {
        const isBold = bold.has(r);
        const isMoney = money.has(c) && typeof value === "number";
        let style: number = isBold ? (isMoney ? STYLE.boldMoney : STYLE.bold) : isMoney ? STYLE.money : STYLE.plain;
        if (pink.has(`${r},${c}`)) style = STYLE.pink;
        return cellXml(value, `${columnLetters(c)}${rowNumber}`, style, `${sheet.name}, row ${r + 1}, column ${columnLetters(c)}`);
      })
      .join("");
    lines.push(`<row r="${rowNumber}">${cells}</row>`);
  });

  const cols =
    sheet.columnWidths && sheet.columnWidths.length > 0
      ? `<cols>${sheet.columnWidths.map((w, c) => `<col min="${c + 1}" max="${c + 1}" width="${w}" customWidth="1"/>`).join("")}</cols>`
      : "";

  return (
    `${XML_HEAD}<worksheet xmlns="${MAIN_NS}">` +
    `<sheetViews><sheetView workbookViewId="0"><pane ySplit="${headerRow}" topLeftCell="A${headerRow + 1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>` +
    cols +
    `<sheetData>${lines.join("")}</sheetData>` +
    "</worksheet>"
  );
}

const STYLES_XML =
  `${XML_HEAD}<styleSheet xmlns="${MAIN_NS}">` +
  '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>' +
  // The first two fills are fixed by the file format. The third is the pink ground of an asked cell.
  '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>' +
  '<fill><patternFill patternType="solid"><fgColor rgb="FFFF5A9D"/><bgColor indexed="64"/></patternFill></fill></fills>' +
  '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
  '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
  '<cellXfs count="5">' +
  '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
  '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
  '<xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>' +
  '<xf numFmtId="4" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/>' +
  '<xf numFmtId="0" fontId="0" fillId="2" borderId="0" xfId="0" applyFill="1"/>' +
  "</cellXfs>" +
  '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>' +
  "</styleSheet>";

/** Returns the bytes of an .xlsx file with one tab per sheet, in the order given. */
export function writeXlsx(sheets: SheetSpec[]): Uint8Array {
  checkSheetNames(sheets);

  const contentTypes =
    `${XML_HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
    '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
    '<Default Extension="xml" ContentType="application/xml"/>' +
    '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
    sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("") +
    '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
    "</Types>";

  const rootRels =
    `${XML_HEAD}<Relationships xmlns="${PKG_REL_NS}">` +
    `<Relationship Id="rId1" Type="${REL_NS}/officeDocument" Target="xl/workbook.xml"/>` +
    "</Relationships>";

  const workbook =
    `${XML_HEAD}<workbook xmlns="${MAIN_NS}" xmlns:r="${REL_NS}">` +
    "<bookViews><workbookView/></bookViews>" +
    `<sheets>${sheets.map((sheet, i) => `<sheet name="${escapeAttribute(sheet.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets>` +
    "</workbook>";

  const workbookRels =
    `${XML_HEAD}<Relationships xmlns="${PKG_REL_NS}">` +
    sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${REL_NS}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("") +
    `<Relationship Id="rId${sheets.length + 1}" Type="${REL_NS}/styles" Target="styles.xml"/>` +
    "</Relationships>";

  const files: Record<string, Uint8Array> = {
    "[Content_Types].xml": strToU8(contentTypes),
    "_rels/.rels": strToU8(rootRels),
    "xl/workbook.xml": strToU8(workbook),
    "xl/_rels/workbook.xml.rels": strToU8(workbookRels),
    "xl/styles.xml": strToU8(STYLES_XML),
  };
  sheets.forEach((sheet, i) => {
    files[`xl/worksheets/sheet${i + 1}.xml`] = strToU8(sheetXml(sheet));
  });

  return zipSync(files, { mtime: FIXED_TIME, level: 6 });
}
