// Money as a whole number of the smallest unit: 85,000.00 is 8_500_000.
// Whole numbers add and compare exactly; decimals such as 0.1 + 0.2 don't.

/** Reads "85,000.00", "1,85,000.00", "3450" or "-20,000.00". Throws on anything it would have to guess at. */
export function parseMoney(text: string): number {
  const trimmed = text.trim();
  // Digits with no commas; or commas between groups of three (185,000); or the South
  // Asian style, where only the last group has three digits (1,85,000). Then at most
  // two decimals. The commas never change the value, so neither style is a guess.
  const match = /^(-)?(\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})*,\d{3}|\d+)(?:\.(\d{1,2}))?$/.exec(trimmed);
  if (!match) throw new Error(`"${text}" isn't an amount I can read: write it like 85,000.00`);
  const whole = match[2]!.replace(/,/g, "");
  const cents = (match[3] ?? "").padEnd(2, "0");
  const minor = Number(whole) * 100 + Number(cents);
  if (!Number.isSafeInteger(minor)) throw new Error(`"${text}" is too large to hold exactly`);
  return match[1] ? -minor : minor;
}

function checkWhole(minor: number): void {
  if (!Number.isSafeInteger(minor)) throw new Error(`An amount must be a whole number of the smallest unit, not ${minor}`);
}

/** 8_500_000 becomes "85,000.00". */
export function formatMoney(minor: number): string {
  checkWhole(minor);
  const abs = Math.abs(minor);
  const whole = Math.floor(abs / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const cents = (abs % 100).toString().padStart(2, "0");
  return `${minor < 0 ? "-" : ""}${whole}.${cents}`;
}

/** The number a spreadsheet cell holds: 8_500_000 becomes 85000. */
export function toDecimal(minor: number): number {
  checkWhole(minor);
  return minor / 100;
}
