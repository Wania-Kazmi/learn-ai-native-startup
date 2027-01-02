// Calendar days, written "2026-12-14", and ISO weeks, written "2026-W51" (spec.md, section 2). No
// times and no time zones: a bank line and a paper each belong to a day.

const ISO_WEEK = /^(\d{4})-W(\d{2})$/;
const DAY = 86_400_000;

export function isIsoDay(text: string): boolean {
	const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
	if (!match) return false;
	return dayOf(Number(match[1]), Number(match[2]), Number(match[3])) === text;
}

// The day, or undefined when there is no such day (30 February).
export function dayOf(year: number, month: number, day: number): string | undefined {
	const date = new Date(Date.UTC(year, month - 1, day));
	if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return undefined;
	return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

function utc(day: string): number {
	return Date.UTC(Number(day.slice(0, 4)), Number(day.slice(5, 7)) - 1, Number(day.slice(8, 10)));
}

function format(time: number): string {
	return new Date(time).toISOString().slice(0, 10);
}

// The Monday and the Sunday of an ISO week, or undefined when the week doesn't exist.
export function isoWeekDays(week: string): { first: string; last: string } | undefined {
	const match = ISO_WEEK.exec(week);
	if (!match) return undefined;
	const year = Number(match[1]);
	const number = Number(match[2]);
	if (number < 1) return undefined;
	// Week 1 is the week with the year's first Thursday in it, so the week holding 4 January.
	const fourth = Date.UTC(year, 0, 4);
	const weekday = (new Date(fourth).getUTCDay() + 6) % 7; // Monday 0 to Sunday 6
	const firstMonday = fourth - weekday * DAY;
	const monday = firstMonday + (number - 1) * 7 * DAY;
	// The week must still belong to this year: its Thursday is in it.
	if (new Date(monday + 3 * DAY).getUTCFullYear() !== year) return undefined;
	return { first: format(monday), last: format(monday + 6 * DAY) };
}

export function isIsoWeek(week: string): boolean {
	return isoWeekDays(week) !== undefined;
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

// A week's days as a person says them: "14 to 20 December", or "28 December to 3 January".
export function weekInWords(week: string): string | undefined {
	const days = isoWeekDays(week);
	if (days === undefined) return undefined;
	const [first, last] = [days.first, days.last].map((day) => ({ day: Number(day.slice(8, 10)), month: MONTHS[Number(day.slice(5, 7)) - 1] })) as [{ day: number; month: string }, { day: number; month: string }];
	return `${first.day}${first.month === last.month ? "" : ` ${first.month}`} to ${last.day} ${last.month}`;
}

export function inWeek(day: string, week: string): boolean {
	const days = isoWeekDays(week);
	if (!days || !isIsoDay(day)) return false;
	return utc(day) >= utc(days.first) && utc(day) <= utc(days.last);
}
