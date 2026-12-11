// Draws the fourteen made-up receipt pictures of the sample week.
//
// Run it from the review-desk folder:
//
//   node scripts/draw-receipts.ts
//
// It writes public/receipts/R01.svg to R14.svg, and makes the folder when it is missing.
//
// The rule of this file: a picture and its record cannot drift apart. Every fact on a
// picture (supplier, title, number, date, each item and its amount, total, paid before,
// balance, the cash mark, the refunded invoice number, each site phrase) is read from
// SAMPLE_RECEIPTS. No fact is typed here. The one table keyed by receipt id, LOOKS, is
// only about appearance: the kind of paper, its colour, how far the photo is turned, and
// the labels a form has printed on it. As a last check, the script reads each finished
// picture back and compares its words with the record. If a fact is missing, it says so
// and ends with an error code.
//
// Everything is made up. The pictures show no real person, company or place.
import { mkdirSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import type { Read, ReceiptReading } from "../src/core/types.ts";
import { SAMPLE_RECEIPTS } from "../src/sample/receipts.ts";

// ---------------------------------------------------------------- sizes and colours

// The whole picture, in drawing units. A phone shows it about 360 pixels wide, so text
// of size 20 is about 12 pixels tall there.
const WIDTH = 600;
const HEIGHT = 800;

// A picture shown through an img tag can only use fonts that are already on the viewer's
// device. Each list ends with a general kind of font, which every device has.
const PRINT_FACE = "Helvetica, Arial, sans-serif";
const HAND_FACE = "'Bradley Hand', 'Segoe Print', 'Comic Sans MS', cursive";
const MONO_FACE = "'Courier New', Courier, monospace";

const PRINT_INK = "#222326";
const PEN_BLUE = "#2340C8";
const BLOT_INK = "#141a33";
/** The ruled lines a pad has printed on it. */
const PAD_RULE = "#8d8a80";
/** The pale ruled lines of a bill page. */
const FAINT_RULE = "#b9c3cf";
/** A thermal slip: its usual grey, the parts that are still clear, and the parts that have faded. */
const THERMAL_INK = "#6b6862";
const THERMAL_CLEAR = "#3d3b37";
const THERMAL_FADED = "#a29e96";

/** The usual size of handwriting. */
const HAND_SIZE = 23;

// ---------------------------------------------------------------- the looks

type PaperStyle = "printed" | "printed-pad" | "plain-pad" | "letterhead" | "thermal" | "register";

/** How one paper looks. Nothing here is a fact about a payment. */
type Look = {
  style: PaperStyle;
  /** The colour of the paper. */
  tint: string;
  /** How far the paper is turned in the photo, in degrees. */
  turn: number;
  /** A photo taken by another phone: a darker ground, from a little further away. */
  secondPhoto?: boolean;
  /** A label the form prints and nobody filled in. */
  emptyLabel?: string;
  /** A dark ink blot follows the first site phrase. */
  blotAfterSite?: boolean;
  /** The pad prints a "Cash" box and a "Credit" box. */
  cashRow?: boolean;
  /** Labels on a thermal slip whose figures have faded away. */
  fadedLabels?: string[];
  /** The words this paper uses for the amount paid before. */
  paidBeforeLabel?: string;
  /** A line the supplier prints under the total. */
  printedNote?: string;
  /** On a register page: the days written under each site heading, in order. */
  dayHeadings?: string[];
};

// The only table keyed by receipt id. It holds appearance only: when a row has words in
// it, they are labels the paper prints or headings it uses, never an amount, a number, a
// date, a supplier, an item or a site.
// R01 and R02 are the same invoice: R02 is the second photo, turned, on a darker ground.
const LOOKS: Record<string, Look> = {
  R01: { style: "printed", tint: "#fbf9f2", turn: 0 },
  R02: { style: "printed", tint: "#fbf9f2", turn: 4, secondPhoto: true },
  R03: { style: "printed", tint: "#f9f7ee", turn: -0.8, emptyLabel: "Deliver to:" },
  R04: { style: "plain-pad", tint: "#f6f3e8", turn: 1.4, blotAfterSite: true },
  R05: { style: "printed-pad", tint: "#f7f0cf", turn: -1.2 },
  R06: { style: "printed-pad", tint: "#f7f0cf", turn: 0.9 },
  R07: { style: "printed-pad", tint: "#f8e4df", turn: 1.1, cashRow: true },
  R08: { style: "printed-pad", tint: "#e6f0df", turn: -0.7 },
  R09: { style: "thermal", tint: "#f1f0ec", turn: 0.6, fadedLabels: ["Litres", "Rate"] },
  R10: { style: "letterhead", tint: "#faf7ee", turn: -1, paidBeforeLabel: "Advance received (cash)" },
  R11: { style: "letterhead", tint: "#eef2f5", turn: 0.8 },
  R12: { style: "printed", tint: "#fbf9f2", turn: 0.5 },
  R13: { style: "printed", tint: "#fbf9f2", turn: -0.6, printedNote: "Refund by bank transfer" },
  R14: { style: "register", tint: "#f6f1dd", turn: -0.9, dayHeadings: ["Mon to Wed", "Thu to Sat"] },
};

/** A receipt with no row in LOOKS is drawn as a plain printed paper. */
const PLAIN_LOOK: Look = { style: "printed", tint: "#fbf9f2", turn: 0 };

/** Where a sheet of paper lies in the picture: its left and top, its width and height. */
type Box = { x: number; y: number; w: number; h: number };

const PAPER_BOXES: Record<PaperStyle, Box> = {
  printed: { x: 40, y: 30, w: 520, h: 720 },
  "printed-pad": { x: 58, y: 70, w: 484, h: 640 },
  "plain-pad": { x: 70, y: 110, w: 460, h: 560 },
  letterhead: { x: 44, y: 36, w: 512, h: 708 },
  // A thermal slip is narrower than the other papers.
  thermal: { x: 125, y: 130, w: 350, h: 520 },
  register: { x: 36, y: 30, w: 528, h: 724 },
};

// ---------------------------------------------------------------- small helpers

/** Makes a text safe to put inside the picture's file. */
function esc(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
}

/** Rounds a number to one decimal place, so the files stay small. */
function n(value: number): string {
  return String(Math.round(value * 10) / 10);
}

/**
 * Turns a piece of text into a number from -1 to 1. The same text always gives the same
 * number, so the same records always give the same files. (Math.random would give a
 * different picture on every run.)
 */
function wobble(key: string): number {
  let hash = 2166136261;
  for (let i = 0; i < key.length; i++) {
    hash = Math.imul(hash ^ key.charCodeAt(i), 16777619);
  }
  // One more mixing step, so that two keys that differ by one letter give very different numbers.
  hash ^= hash >>> 15;
  hash = Math.imul(hash, 2246822507);
  hash ^= hash >>> 13;
  return ((hash >>> 0) % 2001) / 1000 - 1;
}

/** 14_250_000 becomes "142,500.00": commas, two decimals and no currency sign. */
function formatAmount(minor: number): string {
  const whole = String(Math.floor(Math.abs(minor) / 100));
  const cents = String(Math.abs(minor) % 100).padStart(2, "0");
  let grouped = "";
  for (let i = 0; i < whole.length; i++) {
    if (i > 0 && (whole.length - i) % 3 === 0) grouped += ",";
    grouped += whole.charAt(i);
  }
  return `${minor < 0 ? "-" : ""}${grouped}.${cents}`;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-11-23" becomes "23 Nov 2026": day first, the way a person writes a date. */
function writtenDate(day: string): string {
  const [year, month, dayOfMonth] = day.split("-");
  const monthName = MONTHS[Number(month) - 1];
  if (year === undefined || monthName === undefined || dayOfMonth === undefined) {
    throw new Error(`"${day}" is not a day written like 2026-11-23.`);
  }
  return `${Number(dayOfMonth)} ${monthName} ${year}`;
}

type Face = "print" | "bold" | "hand" | "mono";

const NARROW_LETTERS = " .,:;'!iljtfrI/()-";
const WIDE_LETTERS = "mwMW";

/**
 * A careful estimate of how wide a text will be. This script cannot measure a font, and
 * the viewer's device chooses the font, so the estimate is a little too wide on purpose.
 * A line that fits here should also fit on the viewer's device.
 */
function textWidth(text: string, size: number, face: Face): number {
  if (face === "mono") return text.length * size * 0.6;
  let ems = 0;
  for (const letter of text) {
    if (NARROW_LETTERS.includes(letter)) ems += 0.3;
    else if (WIDE_LETTERS.includes(letter)) ems += 0.85;
    else if (letter >= "A" && letter <= "Z") ems += 0.7;
    else ems += 0.56;
  }
  // Handwriting fonts differ most from device to device, so they get the widest margin.
  const faceFactor = face === "hand" ? 1.15 : face === "bold" ? 1.08 : 1;
  return ems * size * faceFactor;
}

/**
 * Breaks a text into lines that each fit the width. When the text has a comma late in it,
 * and both parts fit, it breaks after that comma, as a person would. Otherwise it breaks
 * between words.
 */
function wrapText(text: string, maxWidth: number, size: number, face: Face): string[] {
  if (textWidth(text, size, face) <= maxWidth) return [text];
  const comma = text.lastIndexOf(", ");
  if (comma > 0) {
    const first = text.slice(0, comma + 1);
    const rest = text.slice(comma + 2);
    const bothFit = textWidth(first, size, face) <= maxWidth && textWidth(rest, size, face) <= maxWidth;
    // Only when the first part is the longer one. A first line of one short word would look odd.
    if (bothFit && first.length >= rest.length) return [first, rest];
  }
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const longer = line === "" ? word : `${line} ${word}`;
    if (line !== "" && textWidth(longer, size, face) > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = longer;
    }
  }
  if (line !== "") lines.push(line);
  return lines.length > 0 ? lines : [""];
}

/** The largest size, up to the wanted one, at which the text fits the width. */
function fitSize(text: string, maxWidth: number, wanted: number, face: Face): number {
  let size = wanted;
  while (size > 12 && textWidth(text, size, face) > maxWidth) size -= 1;
  return size;
}

// ---------------------------------------------------------------- reading the record

/** What one part of the record says is written on the paper, or null when the paper does not say it. */
function written<T>(part: Read<T>): T | null {
  return part.state === "absent" ? null : part.value;
}

/** Everything a picture shows, read from the record once and already written the way the paper writes it. */
type Facts = {
  /** Names the paper itself. Two photos of one paper share it, so they get the same drawing. */
  paperKey: string;
  supplier: string;
  title: string;
  number: string | null;
  date: string | null;
  items: { text: string; amount: string | null }[];
  total: string | null;
  paidBefore: string | null;
  balance: string | null;
  paidInCash: boolean;
  againstNumber: string | null;
  sites: string[];
};

/** The only place that reads a receipt's record. Every drawing function below works from its result. */
function readFacts(receipt: ReceiptReading): Facts {
  const supplier = written(receipt.supplier) ?? "";
  const number = written(receipt.number);
  const date = written(receipt.date);
  const total = written(receipt.totalMinor);
  const paidBefore = written(receipt.paidBeforeMinor);
  const balance = written(receipt.balanceMinor);
  return {
    paperKey: `${supplier}/${number ?? ""}/${date ?? ""}`,
    supplier,
    title: written(receipt.title) ?? "",
    number,
    date: date === null ? null : writtenDate(date),
    items: (written(receipt.items) ?? []).map((item) => ({
      text: item.text,
      amount: item.amountMinor === undefined ? null : formatAmount(item.amountMinor),
    })),
    total: total === null ? null : formatAmount(total),
    paidBefore: paidBefore === null ? null : formatAmount(paidBefore),
    balance: balance === null ? null : formatAmount(balance),
    paidInCash: written(receipt.paidInCash) === true,
    againstNumber: written(receipt.againstNumber),
    sites: written(receipt.sites) ?? [],
  };
}

/** "Invoice 2231", or just "Labour sheet" when the paper has no number. */
function paperName(facts: Facts): string {
  return facts.number === null ? facts.title : `${facts.title} ${facts.number}`;
}

// ---------------------------------------------------------------- words and lines

type Anchor = "start" | "middle" | "end";

/** One piece of text in the picture. Every word passes through here, so every word is made safe. */
function textTag(text: string, x: number, y: number, face: string, size: number, ink: string, anchor: Anchor, more = ""): string {
  return `<text x="${n(x)}" y="${n(y)}" font-family="${face}" font-size="${size}" text-anchor="${anchor}" fill="${ink}"${more}>${esc(text)}</text>`;
}

/** One line of printed text. */
function printed(text: string, x: number, y: number, size: number, options: { bold?: boolean; anchor?: Anchor } = {}): string {
  const more = options.bold === true ? ' font-weight="bold"' : "";
  return textTag(text, x, y, PRINT_FACE, size, PRINT_INK, options.anchor ?? "start", more);
}

/** One line from a thermal printer, in a face where every letter has the same width. */
function typed(text: string, x: number, y: number, size: number, ink: string, options: { bold?: boolean; anchor?: Anchor } = {}): string {
  const more = options.bold === true ? ' font-weight="bold"' : "";
  return textTag(text, x, y, MONO_FACE, size, ink, options.anchor ?? "start", more);
}

/**
 * One line of handwriting in ballpoint blue. The key is any text that names the line.
 * It decides a small tilt and a small rise or fall, so the line looks written by hand
 * and looks the same on every run.
 */
function handwritten(text: string, x: number, y: number, key: string, options: { size?: number; anchor?: Anchor } = {}): string {
  const tilt = wobble(`${key}/tilt`) * 1.6;
  const baseline = y + wobble(`${key}/lift`) * 2.5;
  const more = ` transform="rotate(${n(tilt)} ${n(x)} ${n(baseline)})"`;
  return textTag(text, x, baseline, HAND_FACE, options.size ?? HAND_SIZE, PEN_BLUE, options.anchor ?? "start", more);
}

/** A straight printed line. */
function rule(x1: number, y1: number, x2: number, y2: number, ink: string, width: number, dashes?: string): string {
  const dashed = dashes === undefined ? "" : ` stroke-dasharray="${dashes}"`;
  return `<line x1="${n(x1)}" y1="${n(y1)}" x2="${n(x2)}" y2="${n(y2)}" stroke="${ink}" stroke-width="${width}"${dashed}/>`;
}

/** A line drawn with the pen: nearly straight, never quite. */
function penStroke(x1: number, y: number, x2: number, key: string): string {
  const dip = wobble(`${key}/dip`) * 3;
  const end = y + wobble(`${key}/end`) * 2.5;
  const path = `M${n(x1)} ${n(y)} Q${n((x1 + x2) / 2)} ${n(y + dip)} ${n(x2)} ${n(end)}`;
  return `<path d="${path}" fill="none" stroke="${PEN_BLUE}" stroke-width="1.8" stroke-linecap="round"/>`;
}

// ---------------------------------------------------------------- the desk and the sheet

/** The desk the paper lies on, and the shared effects: a soft shadow, a smudge and a little shading. */
function ground(pictureId: string, darker: boolean): string {
  const middle = darker ? "#5a564f" : "#726d64";
  const edge = darker ? "#3f3c37" : "#56524a";
  return [
    "<defs>",
    `<radialGradient id="${pictureId}-desk" cx="45%" cy="40%" r="75%"><stop offset="0" stop-color="${middle}"/><stop offset="1" stop-color="${edge}"/></radialGradient>`,
    `<linearGradient id="${pictureId}-shade" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.25"/><stop offset="1" stop-color="#000" stop-opacity="0.07"/></linearGradient>`,
    `<filter id="${pictureId}-soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="8"/></filter>`,
    `<filter id="${pictureId}-smudge" x="-20%" y="-80%" width="140%" height="260%"><feGaussianBlur stdDeviation="2.4"/></filter>`,
    "</defs>",
    `<rect width="${WIDTH}" height="${HEIGHT}" fill="url(#${pictureId}-desk)"/>`,
  ].join("\n");
}

/**
 * The sheet of paper: a soft shadow under it, corners that are a little uneven, and a
 * little shading so that it looks photographed. A thermal slip is torn off a roll, which
 * leaves small teeth along its foot.
 */
function sheet(box: Box, tint: string, key: string, pictureId: string, tornFoot: boolean): string {
  const nudge = (corner: string): number => wobble(`${key}/edge-${corner}`) * 2;
  const leftX = box.x;
  const rightX = box.x + box.w;
  const topY = box.y;
  const footY = box.y + box.h;
  const points = [`${n(leftX + nudge("a"))},${n(topY + nudge("b"))}`, `${n(rightX + nudge("c"))},${n(topY + nudge("d"))}`];
  if (tornFoot) {
    const teeth = Math.round(box.w / 10);
    for (let i = 0; i <= teeth; i++) {
      points.push(`${n(rightX - (box.w * i) / teeth)},${n(footY - (i % 2) * 5)}`);
    }
  } else {
    points.push(`${n(rightX + nudge("e"))},${n(footY + nudge("f"))}`, `${n(leftX + nudge("g"))},${n(footY + nudge("h"))}`);
  }
  const shape = points.join(" ");
  return [
    `<polygon points="${shape}" transform="translate(5 8)" fill="#000" opacity="0.4" filter="url(#${pictureId}-soft)"/>`,
    `<polygon points="${shape}" fill="${tint}"/>`,
    `<polygon points="${shape}" fill="url(#${pictureId}-shade)"/>`,
  ].join("\n");
}

/** The small line at the foot of every picture. It says the data is made up. */
function footLine(): string {
  return textTag("Sample: made-up data", WIDTH / 2, HEIGHT - 15, PRINT_FACE, 16, "#f3efe6", "middle");
}

// ---------------------------------------------------------------- pieces more than one paper uses

/** A printed label with a dotted line after it, and the value written on the line by hand. */
function labelledBlank(label: string, value: string | null, x1: number, x2: number, y: number, key: string): string {
  const lineStart = x1 + textWidth(label, 18, "print") + 8;
  const parts = [printed(label, x1, y, 18), rule(lineStart, y + 6, x2, y + 6, PRINT_INK, 1, "2 4")];
  if (value !== null) parts.push(handwritten(value, lineStart + 6, y, key));
  return parts.join("");
}

/** One line a paper carries besides its items. */
type NoteLine = { text: string; key: string; firstSite: boolean };

/**
 * The lines a paper carries besides its items: the invoice a credit note refunds, then
 * each site phrase exactly as the record has it. No label is added to a site phrase,
 * because the record already holds the words as they were written.
 */
function noteLines(facts: Facts): NoteLine[] {
  const lines: NoteLine[] = [];
  if (facts.againstNumber !== null) {
    lines.push({ text: `Against invoice: ${facts.againstNumber}`, key: `${facts.paperKey}/against`, firstSite: false });
  }
  for (const [i, phrase] of facts.sites.entries()) {
    lines.push({ text: phrase, key: `${facts.paperKey}/site-${i}`, firstSite: i === 0 });
  }
  return lines;
}

/**
 * One note line in handwriting. When an ink blot follows it, the words are written so
 * that they end at a known place, and the blot sits where the next letter would be.
 * Nothing is drawn under the blot. The record does not know what the blot hides, so
 * this file cannot know it either.
 */
function handNote(text: string, x: number, y: number, key: string, size: number, blot: boolean): string {
  if (!blot) return handwritten(text, x, y, key, { size });
  const end = x + textWidth(text, size, "hand");
  return handwritten(text, end, y, key, { size, anchor: "end" }) + inkBlot(end + size * 0.72, y - size * 0.34, size * 0.58, key);
}

/** A dark ink blot with an uneven edge and a few small drops beside it. It is solid, so it hides whatever is under it. */
function inkBlot(cx: number, cy: number, radius: number, key: string): string {
  const points: string[] = [];
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * Math.PI * 2;
    const reach = radius * (0.97 + 0.15 * wobble(`${key}/blot-${i}`));
    points.push(`${n(cx + Math.cos(angle) * reach * 1.1)},${n(cy + Math.sin(angle) * reach)}`);
  }
  const parts = [`<polygon points="${points.join(" ")}" fill="${BLOT_INK}" stroke="${BLOT_INK}" stroke-width="5" stroke-linejoin="round"/>`];
  for (let i = 0; i < 3; i++) {
    const dropX = cx + radius * (1.7 + 0.4 * wobble(`${key}/drop-x-${i}`));
    const dropY = cy + radius * 0.9 * wobble(`${key}/drop-y-${i}`);
    parts.push(`<circle cx="${n(dropX)}" cy="${n(dropY)}" r="${n(1.6 + i * 0.5)}" fill="${BLOT_INK}"/>`);
  }
  return parts.join("");
}

/** Faded smudges where figures used to be. They are soft grey marks and never digits. */
function smudge(x: number, y: number, width: number, key: string, pictureId: string): string {
  const marks: string[] = [];
  for (let i = 0; i < 3; i++) {
    const cx = x + width * (0.2 + 0.3 * i) + wobble(`${key}/x-${i}`) * 6;
    const cy = y + wobble(`${key}/y-${i}`) * 2;
    const rx = width * (0.13 + 0.04 * wobble(`${key}/w-${i}`));
    const ry = 6 + 2 * wobble(`${key}/h-${i}`);
    marks.push(`<ellipse cx="${n(cx)}" cy="${n(cy)}" rx="${n(rx)}" ry="${n(ry)}"/>`);
  }
  return `<g fill="${THERMAL_FADED}" opacity="0.55" filter="url(#${pictureId}-smudge)">${marks.join("")}</g>`;
}

/**
 * The printed "Cash" and "Credit" boxes of a form. The Cash box gets a tick in pen only
 * when the record says the paper is marked as paid in cash.
 */
function cashRow(x: number, y: number, paidInCash: boolean, key: string): string {
  const emptyBox = (boxX: number): string =>
    `<rect x="${n(boxX)}" y="${n(y - 17)}" width="20" height="20" fill="none" stroke="${PRINT_INK}" stroke-width="1.5"/>`;
  const cashBox = x + 56;
  const creditX = x + 118;
  const creditBox = creditX + 64;
  const parts = [printed("Cash", x, y, 19), emptyBox(cashBox), printed("Credit", creditX, y, 19), emptyBox(creditBox)];
  if (paidInCash) {
    const lean = wobble(`${key}/tick`) * 2;
    const tick = `M${n(cashBox + 3)} ${n(y - 8)} l${n(6 + lean)} 9 l15 -24`;
    parts.push(`<path d="${tick}" fill="none" stroke="${PEN_BLUE}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`);
  }
  return parts.join("");
}

/** One row of handwriting in a list of items. */
type HandRow = { text: string; amount: string | null; key: string };

/** Breaks the items into the rows a person would write. A long item runs on to the next row. */
function handRows(facts: Facts, maxWidth: number, size: number): HandRow[] {
  const rows: HandRow[] = [];
  for (const [i, item] of facts.items.entries()) {
    for (const [part, line] of wrapText(item.text, maxWidth, size, "hand").entries()) {
      // The amount is written beside the first row of its item.
      rows.push({ text: line, amount: part === 0 ? item.amount : null, key: `${facts.paperKey}/item-${i}-${part}` });
    }
  }
  return rows;
}

type SummaryRow = { label: string; amount: string; strong: boolean };

/** The rows under the items: the total, then what was paid before and what is still to pay, when the paper says so. */
function summaryRows(facts: Facts, look: Look): SummaryRow[] {
  const rows: SummaryRow[] = [];
  if (facts.total !== null) rows.push({ label: "Total", amount: facts.total, strong: true });
  if (facts.paidBefore !== null) {
    rows.push({ label: look.paidBeforeLabel ?? "Paid before", amount: facts.paidBefore, strong: false });
  }
  if (facts.balance !== null) rows.push({ label: "Balance", amount: facts.balance, strong: false });
  return rows;
}

// ---------------------------------------------------------------- parts of a paper
//
// Each part below adds its drawing to the list called out. It returns how far down the
// page it reached, so that the next part knows where to start.

/**
 * The letterhead of a printed paper: the supplier's name over a thick line, then what the
 * paper calls itself, its number and its date. No address and no logo.
 */
function letterhead(out: string[], facts: Facts, left: number, right: number, top: number): number {
  let y = top;
  out.push(printed(facts.supplier, left, y, fitSize(facts.supplier, right - left, 30, "bold"), { bold: true }));
  y += 16;
  out.push(rule(left, y, right, y, PRINT_INK, 2.5));
  y += 44;
  out.push(printed(facts.title, left, y, 27, { bold: true }));
  if (facts.number !== null) out.push(printed(`No. ${facts.number}`, right, y, 22, { anchor: "end" }));
  if (facts.date !== null) {
    y += 36;
    out.push(printed(`Date: ${facts.date}`, left, y, 21));
  }
  return y;
}

/** The printed table of items: a grey heading row, then one ruled row for each item, with the amounts right-aligned. */
function printedTable(out: string[], facts: Facts, left: number, right: number, top: number): number {
  const textX = left + 8;
  const amountRight = right - 8;
  // The words of an item must stop before the column of amounts starts.
  const textRoom = right - 140 - textX;
  let y = top;
  out.push(`<rect x="${n(left)}" y="${n(y)}" width="${n(right - left)}" height="34" fill="#e2ded3"/>`);
  out.push(printed("Item", textX, y + 23, 19, { bold: true }));
  out.push(printed("Amount", amountRight, y + 23, 19, { bold: true, anchor: "end" }));
  y += 34;
  for (const item of facts.items) {
    const lines = wrapText(item.text, textRoom, 22, "print");
    for (const [i, line] of lines.entries()) out.push(printed(line, textX, y + 29 + i * 28, 22));
    if (item.amount !== null) out.push(printed(item.amount, amountRight, y + 29, 22, { anchor: "end" }));
    y += 16 + lines.length * 28;
    out.push(rule(left, y, right, y, "#b5b1a6", 1));
  }
  return y;
}

/** The printed total row, the rows a paper adds when part was paid before, and a thick line under them. */
function printedTotals(out: string[], facts: Facts, look: Look, right: number, top: number): number {
  let y = top;
  for (const row of summaryRows(facts, look)) {
    y += 42;
    const size = row.strong ? 23 : 21;
    out.push(printed(row.label, right - 152, y, size, { bold: row.strong, anchor: "end" }));
    out.push(printed(row.amount, right - 8, y, size, { bold: row.strong, anchor: "end" }));
  }
  y += 14;
  out.push(rule(right - 238, y, right, y, PRINT_INK, 2));
  return y;
}

/**
 * The printed heading of a pad or a bill: the supplier's name, what the paper calls
 * itself, a line, then "No." and "Date" with the values written in by hand.
 */
function printedHeading(out: string[], facts: Facts, left: number, right: number, top: number): number {
  const middle = (left + right) / 2;
  let y = top;
  const nameSize = fitSize(facts.supplier, right - left - 20, 27, "bold");
  out.push(printed(facts.supplier, middle, y, nameSize, { bold: true, anchor: "middle" }));
  y += 28;
  out.push(printed(facts.title, middle, y, 20, { anchor: "middle" }));
  y += 14;
  out.push(rule(left, y, right, y, PRINT_INK, 1.5));
  y += 42;
  out.push(labelledBlank("No.", facts.number, left, middle - 16, y, `${facts.paperKey}/number`));
  out.push(labelledBlank("Date", facts.date, middle, right, y, `${facts.paperKey}/date`));
  return y;
}

/**
 * The printed table of a pad, filled in by hand: a heading row, ruled rows with the items
 * written on them, the total rows, and a line down the side for the amounts.
 */
function padTable(out: string[], facts: Facts, look: Look, left: number, right: number, top: number): number {
  const textX = left + 8;
  const amountRight = right - 8;
  const amountLeft = right - 132;
  let y = top;
  out.push(`<rect x="${n(left)}" y="${n(y)}" width="${n(right - left)}" height="32" fill="${PRINT_INK}" opacity="0.12"/>`);
  out.push(printed("Item", textX, y + 22, 18, { bold: true }));
  out.push(printed("Amount", amountRight, y + 22, 18, { bold: true, anchor: "end" }));
  y += 32;
  out.push(rule(left, y, right, y, PRINT_INK, 1));

  // The items, written on the ruled rows. The pad always has more rows than the items need.
  const rows = handRows(facts, amountLeft - 10 - textX, HAND_SIZE);
  const ruledRows = Math.max(6, rows.length + 1);
  for (let i = 0; i < ruledRows; i++) {
    y += 42;
    const row = rows[i];
    if (row !== undefined) {
      out.push(handwritten(row.text, textX, y - 11, row.key));
      if (row.amount !== null) out.push(handwritten(row.amount, amountRight, y - 11, `${row.key}/amount`, { anchor: "end" }));
    }
    out.push(rule(left, y, right, y, PAD_RULE, 1));
  }

  // The printed labels of the total rows, with the amounts written in.
  for (const row of summaryRows(facts, look)) {
    y += 46;
    out.push(printed(row.label, amountLeft - 12, y - 15, 18, { bold: true, anchor: "end" }));
    out.push(handwritten(row.amount, amountRight, y - 14, `${facts.paperKey}/sum-${row.label}`, { anchor: "end" }));
    out.push(rule(left, y, right, y, PAD_RULE, 1));
  }

  // The line down the side, and a frame around the whole table.
  out.push(rule(amountLeft, top, amountLeft, y, PRINT_INK, 1));
  out.push(
    `<rect x="${n(left)}" y="${n(top)}" width="${n(right - left)}" height="${n(y - top)}" fill="none" stroke="${PRINT_INK}" stroke-width="1.5"/>`,
  );
  return y;
}

// ---------------------------------------------------------------- the six kinds of paper

/** A paper that came out of a printer: a plain letterhead, a ruled table of items and a total row. */
function printedPaper(facts: Facts, look: Look, box: Box): string {
  const left = box.x + 32;
  const right = box.x + box.w - 32;
  const out: string[] = [];

  let y = letterhead(out, facts, left, right, box.y + 68);
  for (const note of noteLines(facts)) {
    y += 34;
    out.push(printed(note.text, left, y, 21));
  }
  if (look.emptyLabel !== undefined) {
    // A label the form prints, with an empty line after it: nobody wrote anything there.
    y += 34;
    out.push(printed(look.emptyLabel, left, y, 21));
    out.push(rule(left + textWidth(look.emptyLabel, 21, "print") + 10, y + 3, right, y + 3, PRINT_INK, 1));
  }

  y = printedTable(out, facts, left, right, y + 28);
  y = printedTotals(out, facts, look, right, y);

  if (look.cashRow === true || facts.paidInCash) {
    y += 46;
    out.push(cashRow(left, y, facts.paidInCash, facts.paperKey));
  }
  if (look.printedNote !== undefined) {
    y += 52;
    out.push(printed(look.printedNote, left, y, 21));
  }
  return out.join("\n");
}

/** A slip from a printed pad: the shop printed the heading and the table, and a person filled it in by hand. */
function padSlip(facts: Facts, look: Look, box: Box): string {
  const left = box.x + 26;
  const right = box.x + box.w - 26;
  const out: string[] = [];

  let y = printedHeading(out, facts, left, right, box.y + 50);

  // The pad has a blank dotted line under the heading. A site phrase is written there when the paper has one.
  const notes = noteLines(facts);
  const blankLines = Math.max(1, notes.length);
  for (let i = 0; i < blankLines; i++) {
    y += 44;
    const note = notes[i];
    if (note !== undefined) {
      const blot = look.blotAfterSite === true && note.firstSite;
      out.push(handNote(note.text, left + 6, y, note.key, HAND_SIZE, blot));
    }
    out.push(rule(left, y + 6, right, y + 6, PRINT_INK, 1, "2 4"));
  }

  y = padTable(out, facts, look, left, right, y + 26);

  if (look.cashRow === true || facts.paidInCash) {
    y += 44;
    out.push(cashRow(left, y, facts.paidInCash, facts.paperKey));
  }
  return out.join("\n");
}

/** A slip written by hand on a plain pad. Nothing is printed, so every word is in pen. */
function plainSlip(facts: Facts, look: Look, box: Box): string {
  const left = box.x + 30;
  const right = box.x + box.w - 30;
  const out: string[] = [];

  // The supplier's name, written large and underlined with the pen.
  let y = box.y + 66;
  const nameSize = fitSize(facts.supplier, right - left, 30, "hand");
  out.push(handwritten(facts.supplier, left, y, `${facts.paperKey}/supplier`, { size: nameSize }));
  const nameEnd = left + textWidth(facts.supplier, nameSize, "hand") * 0.8;
  out.push(penStroke(left, y + 12, nameEnd, `${facts.paperKey}/under-name`));

  y += 58;
  out.push(handwritten(facts.title, left, y, `${facts.paperKey}/title`, { size: 24 }));
  if (facts.number !== null) {
    out.push(handwritten(`No. ${facts.number}`, right, y, `${facts.paperKey}/number`, { size: 24, anchor: "end" }));
  }
  if (facts.date !== null) {
    y += 48;
    out.push(handwritten(facts.date, left, y, `${facts.paperKey}/date`, { size: 24 }));
  }
  for (const note of noteLines(facts)) {
    y += 52;
    const blot = look.blotAfterSite === true && note.firstSite;
    out.push(handNote(note.text, left, y, note.key, 26, blot));
  }

  // The items, each with its amount at the right.
  y += 12;
  for (const row of handRows(facts, right - 150 - left, 24)) {
    y += 48;
    out.push(handwritten(row.text, left, y, row.key, { size: 24 }));
    if (row.amount !== null) out.push(handwritten(row.amount, right, y, `${row.key}/amount`, { size: 24, anchor: "end" }));
  }

  // A pen line, then the total under it.
  out.push(penStroke(right - 140, y + 20, right, `${facts.paperKey}/sum-line`));
  y += 10;
  for (const row of summaryRows(facts, look)) {
    y += 48;
    out.push(handwritten(row.label, right - 156, y, `${facts.paperKey}/label-${row.label}`, { size: 24, anchor: "end" }));
    out.push(handwritten(row.amount, right, y, `${facts.paperKey}/sum-${row.label}`, { size: 24, anchor: "end" }));
  }
  if (facts.paidInCash) {
    y += 52;
    out.push(handwritten("Paid in cash", left, y, `${facts.paperKey}/cash`, { size: 24 }));
  }
  return out.join("\n");
}

/** A bill with a printed heading and a body written by hand on faint ruled lines. */
function handBill(facts: Facts, look: Look, box: Box): string {
  const left = box.x + 30;
  const right = box.x + box.w - 30;
  const textX = left + 6;
  const amountRight = right - 6;
  const out: string[] = [];

  let y = printedHeading(out, facts, left, right, box.y + 56);

  // From here down, everything is written by hand.
  for (const note of noteLines(facts)) {
    y += 46;
    const blot = look.blotAfterSite === true && note.firstSite;
    out.push(handNote(note.text, textX, y, note.key, HAND_SIZE, blot));
  }
  y += 12;
  for (const row of handRows(facts, amountRight - 135 - textX, HAND_SIZE)) {
    y += 44;
    out.push(rule(left, y + 9, right, y + 9, FAINT_RULE, 1));
    out.push(handwritten(row.text, textX, y, row.key));
    if (row.amount !== null) out.push(handwritten(row.amount, amountRight, y, `${row.key}/amount`, { anchor: "end" }));
  }

  // A pen line under the amounts, then the total and what the bill says about earlier payments.
  out.push(penStroke(amountRight - 125, y + 19, amountRight, `${facts.paperKey}/sum-line`));
  for (const row of summaryRows(facts, look)) {
    y += 44;
    out.push(rule(left, y + 9, right, y + 9, FAINT_RULE, 1));
    out.push(handwritten(row.label, amountRight - 140, y, `${facts.paperKey}/label-${row.label}`, { anchor: "end" }));
    out.push(handwritten(row.amount, amountRight, y, `${facts.paperKey}/sum-${row.label}`, { anchor: "end" }));
  }
  if (facts.paidInCash) {
    y += 44;
    out.push(rule(left, y + 9, right, y + 9, FAINT_RULE, 1));
    out.push(handwritten("Paid in cash", textX, y, `${facts.paperKey}/cash`));
  }

  // The rest of the page is empty ruled lines.
  for (let lineY = y + 44; lineY < box.y + box.h - 30; lineY += 44) {
    out.push(rule(left, lineY + 9, right, lineY + 9, FAINT_RULE, 1));
  }
  return out.join("\n");
}

/** A narrow slip from a thermal printer: one typewriter-like face, in grey ink that has faded. */
function thermalSlip(facts: Facts, look: Look, box: Box, pictureId: string): string {
  const left = box.x + 25;
  const right = box.x + box.w - 25;
  const middle = box.x + box.w / 2;
  const out: string[] = [];

  // The heading: the supplier's name, then what the slip calls itself.
  let y = box.y + 70;
  const nameSize = fitSize(facts.supplier, right - left, 24, "mono");
  out.push(typed(facts.supplier, middle, y, nameSize, THERMAL_INK, { bold: true, anchor: "middle" }));
  y += 34;
  out.push(typed(paperName(facts), middle, y, 21, THERMAL_INK, { anchor: "middle" }));
  y += 24;
  out.push(rule(left, y, right, y, THERMAL_INK, 1.5, "6 5"));
  if (facts.date !== null) {
    y += 42;
    out.push(typed(facts.date, left, y, 21, THERMAL_INK));
  }
  for (const note of noteLines(facts)) {
    y += 34;
    out.push(typed(note.text, left, y, 21, THERMAL_INK));
  }

  // The items. They are still clear, so they are darker than the rest of the slip.
  y += 16;
  for (const item of facts.items) {
    y += 40;
    const size = fitSize(item.text, right - left - (item.amount === null ? 0 : 130), 24, "mono");
    out.push(typed(item.text, left, y, size, THERMAL_CLEAR, { bold: true }));
    if (item.amount !== null) out.push(typed(item.amount, right, y, 21, THERMAL_CLEAR, { anchor: "end" }));
  }

  // Labels whose figures have faded: a pale label, then smudges where the figures were.
  for (const [i, label] of (look.fadedLabels ?? []).entries()) {
    y += 40;
    out.push(typed(label, left + 14, y, 20, THERMAL_FADED));
    out.push(smudge(right - 120, y - 7, 110, `${facts.paperKey}/smudge-${i}`, pictureId));
  }

  // A dashed line, then the total, which is also still clear.
  y += 30;
  out.push(rule(left, y, right, y, THERMAL_INK, 1.5, "6 5"));
  for (const row of summaryRows(facts, look)) {
    y += row.strong ? 48 : 36;
    const size = row.strong ? 25 : 21;
    out.push(typed(row.label, left, y, size, THERMAL_CLEAR, { bold: row.strong }));
    out.push(typed(row.amount, right, y, size, THERMAL_CLEAR, { bold: row.strong, anchor: "end" }));
  }
  if (facts.paidInCash) {
    y += 40;
    out.push(typed("Paid in cash", left, y, 21, THERMAL_INK));
  }
  return out.join("\n");
}

/**
 * A page from a ruled register, written by hand: the site phrases as headings over the
 * days, the lines of the sheet, and a total at the foot.
 */
function registerPage(facts: Facts, look: Look, box: Box): string {
  const marginX = box.x + 48;
  const textX = marginX + 10;
  const amountLeft = box.x + box.w - 128;
  const amountRight = box.x + box.w - 10;
  const firstRule = box.y + 92;
  const gap = 38;
  const ruleCount = 16;
  const out: string[] = [];

  // The page itself: pale blue ruled lines, a red margin line and a red line beside the amounts.
  for (let i = 0; i < ruleCount; i++) {
    const ruleY = firstRule + i * gap;
    out.push(rule(box.x + 3, ruleY, box.x + box.w - 3, ruleY, "#9db7d5", 1));
  }
  out.push(rule(marginX, box.y + 3, marginX, box.y + box.h - 3, "#d98c8c", 1.2));
  out.push(rule(amountLeft, box.y + 3, amountLeft, box.y + box.h - 3, "#d98c8c", 1.2));

  // Handwriting sits a little above its ruled line. Row 0 is the first line of the page.
  const lineOf = (row: number): number => firstRule + row * gap - 9;

  // The heading: what the page calls itself, the date, and who it is from.
  out.push(handwritten(paperName(facts), textX, lineOf(0), `${facts.paperKey}/title`, { size: 29 }));
  if (facts.date !== null) out.push(handwritten(facts.date, amountRight, lineOf(0), `${facts.paperKey}/date`, { anchor: "end" }));
  out.push(handwritten(facts.supplier, textX, lineOf(1), `${facts.paperKey}/supplier`, { size: 24 }));
  if (facts.againstNumber !== null) {
    out.push(handwritten(`Against invoice: ${facts.againstNumber}`, textX, lineOf(2), `${facts.paperKey}/against`));
  }

  // Each site phrase is a heading, with the days it covers written under it.
  const columnWidth = 180;
  for (const [i, phrase] of facts.sites.entries()) {
    const x = textX + i * columnWidth;
    out.push(handwritten(phrase, x, lineOf(3), `${facts.paperKey}/site-${i}`, { size: 25 }));
    out.push(penStroke(x, lineOf(3) + 5, x + textWidth(phrase, 25, "hand") * 0.85, `${facts.paperKey}/under-site-${i}`));
    const days = look.dayHeadings?.[i];
    if (days !== undefined) out.push(handwritten(days, x, lineOf(4), `${facts.paperKey}/days-${i}`, { size: 21 }));
  }

  // The lines of the sheet, as the record has them. The sample names kinds of work and never a worker.
  let row = 6;
  for (const line of handRows(facts, amountLeft - 8 - textX, 22)) {
    out.push(handwritten(line.text, textX, lineOf(row), line.key, { size: 22 }));
    if (line.amount !== null) {
      out.push(handwritten(line.amount, amountRight, lineOf(row), `${line.key}/amount`, { size: 22, anchor: "end" }));
    }
    row += 1;
  }
  if (facts.paidInCash) {
    out.push(handwritten("Paid in cash", textX, lineOf(row), `${facts.paperKey}/cash`, { size: 22 }));
    row += 1;
  }

  // The total goes on the last ruled lines, at the foot of the page, under a pen line.
  const sums = summaryRows(facts, look);
  let sumRow = Math.max(row + 1, ruleCount - sums.length);
  out.push(penStroke(amountLeft + 6, lineOf(sumRow) - 24, amountRight, `${facts.paperKey}/sum-line`));
  for (const sum of sums) {
    out.push(handwritten(sum.label, amountLeft - 12, lineOf(sumRow), `${facts.paperKey}/label-${sum.label}`, { anchor: "end" }));
    out.push(handwritten(sum.amount, amountRight, lineOf(sumRow), `${facts.paperKey}/sum-${sum.label}`, { anchor: "end" }));
    sumRow += 1;
  }
  return out.join("\n");
}

// ---------------------------------------------------------------- one whole picture

/** Draws one whole picture: the desk, the sheet, what is on the sheet, and the foot line. */
function drawReceipt(receipt: ReceiptReading): string {
  const look = LOOKS[receipt.id] ?? PLAIN_LOOK;
  const facts = readFacts(receipt);
  const box = PAPER_BOXES[look.style];
  // Used to name the picture's own effects. Only letters, digits and dashes are kept.
  const pictureId = receipt.id.replace(/[^A-Za-z0-9-]/g, "");

  let onPaper: string;
  if (look.style === "printed") onPaper = printedPaper(facts, look, box);
  else if (look.style === "printed-pad") onPaper = padSlip(facts, look, box);
  else if (look.style === "plain-pad") onPaper = plainSlip(facts, look, box);
  else if (look.style === "letterhead") onPaper = handBill(facts, look, box);
  else if (look.style === "thermal") onPaper = thermalSlip(facts, look, box, pictureId);
  else onPaper = registerPage(facts, look, box);

  // The paper is turned about its own middle. A second photo is also taken from a little further away.
  const middleX = box.x + box.w / 2;
  const middleY = box.y + box.h / 2;
  const further = look.secondPhoto === true ? " scale(0.95)" : "";
  const turned = `translate(${n(middleX)} ${n(middleY)}) rotate(${look.turn})${further} translate(${n(-middleX)} ${n(-middleY)})`;

  // The xmlns value below is the name of the SVG format. A file needs it to be shown as a
  // picture. It is not a link, and nothing is fetched from it.
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDTH} ${HEIGHT}" width="${WIDTH}" height="${HEIGHT}" role="img">`,
    `<title>${esc(`${paperName(facts)} from ${facts.supplier} (made-up sample)`)}</title>`,
    ground(pictureId, look.secondPhoto === true),
    `<g transform="${turned}">`,
    sheet(box, look.tint, facts.paperKey, pictureId, look.style === "thermal"),
    onPaper,
    "</g>",
    footLine(),
    "</svg>",
    "",
  ].join("\n");
}

// ---------------------------------------------------------------- a last check

/** Every word a finished picture shows, taken back out of the file's text tags. */
function wordsOnPicture(picture: string): Set<string> {
  const words = new Set<string>();
  for (const match of picture.matchAll(/<text[^>]*>([^<]*)<\/text>/g)) {
    for (const word of (match[1] ?? "").split(" ")) words.add(word);
  }
  return words;
}

/**
 * Compares a finished picture with its record: every word of every fact must be on the
 * picture. It returns the facts that are missing, so an empty list means nothing drifted.
 * It checks words and amounts. It cannot check the tick in the Cash box, which is a pen
 * mark and not a word.
 */
function missingFacts(facts: Facts, picture: string): string[] {
  const shown = wordsOnPicture(picture);
  const wanted: (string | null)[] = [
    facts.supplier,
    facts.title,
    facts.number,
    facts.date,
    facts.total,
    facts.paidBefore,
    facts.balance,
    facts.againstNumber,
    ...facts.sites,
  ];
  for (const item of facts.items) wanted.push(item.text, item.amount);

  const missing: string[] = [];
  for (const fact of wanted) {
    if (fact === null) continue;
    const allShown = fact.split(" ").every((word) => shown.has(esc(word)));
    if (!allShown) missing.push(fact);
  }
  return missing;
}

// ---------------------------------------------------------------- write the files

// The folder is found from this file's own place, so the script works from any folder.
const folder = join(import.meta.dirname, "..", "public", "receipts");
mkdirSync(folder, { recursive: true });

let somethingDrifted = false;
for (const receipt of SAMPLE_RECEIPTS) {
  const picture = drawReceipt(receipt);
  // The record names its own picture file, such as "R01.svg".
  const fileName = basename(receipt.image);
  writeFileSync(join(folder, fileName), picture);
  console.log(`${fileName}: about ${Math.ceil(picture.length / 1024)} KB`);

  const missing = missingFacts(readFacts(receipt), picture);
  if (missing.length > 0) {
    somethingDrifted = true;
    console.error(`${fileName}: the record has these facts and the picture does not show them: ${missing.join(" | ")}`);
  }
}
console.log(`Wrote ${SAMPLE_RECEIPTS.length} receipt pictures to public/receipts.`);

// A picture that does not show its record is a failure, so the script ends with an error code.
if (somethingDrifted) process.exitCode = 1;
