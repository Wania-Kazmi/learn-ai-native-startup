// An .xlsx file with plain tabs, written and read by Ledger Desk's own code (spec.md, section 12.3).
// Only what the checked week needs: text, amounts and blank cells, bold rows and column widths.
//
// - Text is written inline in each cell, never as a formula, so a bank description that starts
//   with "=" is shown as it is and never runs.
// - An amount is written as the number it is, from its exact two-decimal text, never through a
//   floating-point number, and shown with two decimals.
// - The reader reads only files written as this writer writes them. It is what check K12 uses to
//   read the file back.
import { unzip, zip } from "./zip";

export type Cell = string | { amount: string } | null;

export interface SheetRow {
	cells: readonly Cell[];
	bold?: boolean;
}

export interface Tab {
	name: string;
	widths: readonly number[];
	rows: readonly SheetRow[];
}

// A cell as the reader gives it back: its text, an amount's digits as written, or null.
export type ReadCell = string | null;

export interface ReadTab {
	name: string;
	rows: ReadCell[][];
}

const MAIN = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
const RELATIONSHIPS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
const PACKAGE_RELATIONSHIPS = "http://schemas.openxmlformats.org/package/2006/relationships";
const HEADER = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const AMOUNT = /^(?:0|[1-9]\d*)\.\d{2}$/;
const TAB_NAME = /^[^\\/?*[\]:]{1,31}$/;

// Styles: 0 plain text, 1 an amount, 2 bold text, 3 a bold amount.
const STYLES = `${HEADER}<styleSheet xmlns="${MAIN}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="2" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="2" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;

// Characters XML 1.0 can't hold are dropped, and the five it gives meaning to are escaped.
function escapeXml(text: string): string {
	return text
		.replace(/[^\t\n\r -퟿-�\u{10000}-\u{10FFFF}]/gu, "")
		.replaceAll("&", "&amp;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;")
		.replaceAll('"', "&quot;")
		.replaceAll("'", "&apos;");
}

function unescapeXml(text: string): string {
	return text.replace(/&(amp|lt|gt|quot|apos);/g, (_, name: string) => ({ amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" })[name]!);
}

// The column's letters: 0 is A, 25 is Z, 26 is AA.
export function columnName(index: number): string {
	let name = "";
	for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) name = String.fromCharCode(65 + ((n - 1) % 26)) + name;
	return name;
}

function columnIndex(name: string): number {
	let index = 0;
	for (const letter of name) index = index * 26 + (letter.charCodeAt(0) - 64);
	return index - 1;
}

function sheetXml(tab: Tab): string {
	const cols = tab.widths.map((width, index) => `<col min="${index + 1}" max="${index + 1}" width="${width}" customWidth="1"/>`).join("");
	const rows = tab.rows
		.map((row, rowIndex) => {
			const r = rowIndex + 1;
			const cells = row.cells
				.map((cell, index) => {
					if (cell === null || cell === "") return "";
					const ref = `${columnName(index)}${r}`;
					if (typeof cell === "string") return `<c r="${ref}" t="inlineStr"${row.bold ? ' s="2"' : ""}><is><t xml:space="preserve">${escapeXml(cell)}</t></is></c>`;
					if (!AMOUNT.test(cell.amount)) throw new Error(`An amount in a spreadsheet must have exactly two decimals: ${JSON.stringify(cell.amount)}`);
					return `<c r="${ref}" s="${row.bold ? 3 : 1}"><v>${cell.amount}</v></c>`;
				})
				.join("");
			return cells === "" ? `<row r="${r}"/>` : `<row r="${r}">${cells}</row>`;
		})
		.join("");
	return `${HEADER}<worksheet xmlns="${MAIN}" xmlns:r="${RELATIONSHIPS}">${cols === "" ? "" : `<cols>${cols}</cols>`}<sheetData>${rows}</sheetData></worksheet>`;
}

export function writeWorkbook(tabs: readonly Tab[]): Uint8Array {
	if (tabs.length === 0) throw new Error("A spreadsheet needs at least one tab.");
	const names = new Set<string>();
	for (const tab of tabs) {
		if (!TAB_NAME.test(tab.name) || names.has(tab.name)) throw new Error(`A tab's name must be 1 to 31 characters, without \\ / ? * [ ] :, and used once: ${JSON.stringify(tab.name)}`);
		names.add(tab.name);
	}
	const encoder = new TextEncoder();
	const file = (name: string, text: string) => ({ name, data: encoder.encode(text) });
	const sheetTypes = tabs
		.map((_, index) => `<Override PartName="/xl/worksheets/sheet${index + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`)
		.join("");
	return zip([
		file(
			"[Content_Types].xml",
			`${HEADER}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${sheetTypes}<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`,
		),
		file(
			"_rels/.rels",
			`${HEADER}<Relationships xmlns="${PACKAGE_RELATIONSHIPS}"><Relationship Id="rId1" Type="${RELATIONSHIPS}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
		),
		file(
			"xl/workbook.xml",
			`${HEADER}<workbook xmlns="${MAIN}" xmlns:r="${RELATIONSHIPS}"><sheets>${tabs
				.map((tab, index) => `<sheet name="${escapeXml(tab.name)}" sheetId="${index + 1}" r:id="rId${index + 1}"/>`)
				.join("")}</sheets></workbook>`,
		),
		file(
			"xl/_rels/workbook.xml.rels",
			`${HEADER}<Relationships xmlns="${PACKAGE_RELATIONSHIPS}">${tabs
				.map((_, index) => `<Relationship Id="rId${index + 1}" Type="${RELATIONSHIPS}/worksheet" Target="worksheets/sheet${index + 1}.xml"/>`)
				.join("")}<Relationship Id="rId${tabs.length + 1}" Type="${RELATIONSHIPS}/styles" Target="styles.xml"/></Relationships>`,
		),
		file("xl/styles.xml", STYLES),
		...tabs.map((tab, index) => file(`xl/worksheets/sheet${index + 1}.xml`, sheetXml(tab))),
	]);
}

// The tabs of a file this writer wrote, in order, each row's cells by column. Throws on a file it
// can't read as one.
export function readWorkbook(bytes: Uint8Array): ReadTab[] {
	const files = unzip(bytes);
	const decoder = new TextDecoder("utf-8", { fatal: true });
	const text = (name: string): string => {
		const data = files.get(name);
		if (data === undefined) throw new Error(`This spreadsheet has no ${name}.`);
		return decoder.decode(data);
	};
	const targets = new Map<string, string>();
	for (const match of text("xl/_rels/workbook.xml.rels").matchAll(/<Relationship Id="(rId\d+)" Type="[^"]*\/worksheet" Target="(worksheets\/sheet\d+\.xml)"\/>/g)) {
		targets.set(match[1]!, `xl/${match[2]!}`);
	}
	const tabs: ReadTab[] = [];
	for (const match of text("xl/workbook.xml").matchAll(/<sheet name="([^"]*)" sheetId="\d+" r:id="(rId\d+)"\/>/g)) {
		const target = targets.get(match[2]!);
		if (target === undefined) throw new Error(`The tab ${match[1]} has no sheet.`);
		tabs.push({ name: unescapeXml(match[1]!), rows: readRows(text(target)) });
	}
	if (tabs.length === 0) throw new Error("This spreadsheet has no tab.");
	return tabs;
}

function readRows(xml: string): ReadCell[][] {
	const rows: ReadCell[][] = [];
	for (const row of xml.matchAll(/<row r="(\d+)"(?:\/>|>(.*?)<\/row>)/gs)) {
		const index = Number(row[1]) - 1;
		if (index !== rows.length) throw new Error(`The sheet's row ${row[1]} is out of order.`);
		const cells: ReadCell[] = [];
		for (const cell of (row[2] ?? "").matchAll(/<c r="([A-Z]+)(\d+)"([^>]*)>(.*?)<\/c>/gs)) {
			if (Number(cell[2]) !== index + 1) throw new Error(`The cell ${cell[1]}${cell[2]} is in row ${index + 1}.`);
			const column = columnIndex(cell[1]!);
			while (cells.length < column) cells.push(null);
			const inline = /^<is><t[^>]*>(.*)<\/t><\/is>$/s.exec(cell[4]!);
			const value = /^<v>(.*)<\/v>$/s.exec(cell[4]!);
			if (cell[3]!.includes('t="inlineStr"') && inline) cells[column] = unescapeXml(inline[1]!);
			else if (!cell[3]!.includes("t=") && value) cells[column] = value[1]!;
			else throw new Error(`The cell ${cell[1]}${cell[2]} holds neither text nor a number.`);
		}
		rows.push(cells);
	}
	return rows;
}
