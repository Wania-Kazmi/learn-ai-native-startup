// Calendar days, written "2026-11-23". No times and no time zones: a bank line,
// a receipt and a message each belong to a day.

/** A day written year-month-day, such as "2026-11-23". */
export type Day = string;

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

function build(year: number, month: number, day: number, original: string): Day {
  const date = new Date(Date.UTC(year, month - 1, day));
  // A day that doesn't exist (30 February) rolls over into another month.
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    throw new Error(`"${original}" isn't a date I can read: there is no such day`);
  }
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/**
 * Reads "2026-11-23", "23/11/2026", "23-11-2026" or "23-Nov-2026".
 * With slashes or dashes the day always comes first: "11/23/2026" is refused, never swapped.
 */
export function parseDay(text: string): Day {
  const t = text.trim();
  let m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
  if (m) return build(Number(m[1]), Number(m[2]), Number(m[3]), text);
  m = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(t);
  if (m) return build(Number(m[3]), Number(m[2]), Number(m[1]), text);
  m = /^(\d{1,2})[ -]([A-Za-z]{3})[A-Za-z]*[ -](\d{4})$/.exec(t);
  if (m) {
    const month = MONTHS.indexOf(m[2]!.toLowerCase()) + 1;
    if (month > 0) return build(Number(m[3]), month, Number(m[1]), text);
  }
  throw new Error(`"${text}" isn't a date I can read: write it like 2026-11-23 or 23/11/2026`);
}

function toUtc(day: Day): number {
  const parsed = parseDay(day);
  return Date.UTC(Number(parsed.slice(0, 4)), Number(parsed.slice(5, 7)) - 1, Number(parsed.slice(8, 10)));
}

/** How many days lie between two days, whichever comes first. */
export function daysApart(a: Day, b: Day): number {
  return Math.abs(Math.round((toUtc(a) - toUtc(b)) / 86_400_000));
}

export function weekdayName(day: Day): string {
  return WEEKDAYS[new Date(toUtc(day)).getUTCDay()]!;
}

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-11-23" becomes "23 Nov 2026". */
export function longDay(day: Day): string {
  const parsed = parseDay(day);
  return `${Number(parsed.slice(8, 10))} ${MONTH_NAMES[Number(parsed.slice(5, 7)) - 1]} ${parsed.slice(0, 4)}`;
}

/** "2026-11-23" becomes "Mon 23 Nov". */
export function shortDay(day: Day): string {
  const parsed = parseDay(day);
  return `${weekdayName(parsed).slice(0, 3)} ${Number(parsed.slice(8, 10))} ${MONTH_NAMES[Number(parsed.slice(5, 7)) - 1]}`;
}

/** How many days `a` lies before `b`. Negative when it lies after. */
export function daysBefore(a: Day, b: Day): number {
  return Math.round((toUtc(b) - toUtc(a)) / 86_400_000);
}
