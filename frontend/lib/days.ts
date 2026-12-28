export const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];
export const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

// Days are "2026-01-09" strings, worked out in UTC so that no time zone can shift them.
export function iso(year: number, month: number, day: number) {
  return new Date(Date.UTC(year, month, day)).toISOString().slice(0, 10);
}

export function parts(day: string) {
  const [year, month, date] = day.split("-").map(Number);
  return { year, month: month - 1, date };
}

export function addDays(day: string, count: number) {
  const p = parts(day);
  return iso(p.year, p.month, p.date + count);
}

export function addMonths(day: string, count: number) {
  const p = parts(day);
  const lastDay = new Date(Date.UTC(p.year, p.month + count + 1, 0)).getUTCDate();
  return iso(p.year, p.month + count, Math.min(p.date, lastDay));
}

// The days of the weeks that a month touches, Monday first.
export function monthDays(day: string) {
  const { year, month } = parts(day);
  const offset = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7;
  const length = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const first = iso(year, month, 1 - offset);

  return Array.from({ length: Math.ceil((offset + length) / 7) * 7 }, (_, i) => addDays(first, i));
}

export function daysBetween(from: string, to: string) {
  return Math.round((Date.parse(to) - Date.parse(from)) / (24 * 60 * 60 * 1000));
}
