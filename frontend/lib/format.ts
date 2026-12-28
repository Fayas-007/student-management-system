// Every date is shown in the institute's time zone, whatever the device is set to.
const TIME_ZONE = "Asia/Colombo";
// Sri Lanka has no daylight saving, so the offset is fixed.
const UTC_OFFSET = "+05:30";

type Parts = Record<Intl.DateTimeFormatPartTypes, string>;

function partsOf(date: Date, options: Intl.DateTimeFormatOptions, timeZone = TIME_ZONE) {
  const parts = {} as Parts;

  for (const part of new Intl.DateTimeFormat("en-GB", { ...options, timeZone }).formatToParts(date)) {
    parts[part.type] = part.value;
  }

  return parts;
}

const DAY = { weekday: "short", day: "numeric", month: "short", year: "numeric" } as const;

// "9 Jan 2026" from "2026-01-09". A plain date has no time zone, so none is applied.
export function formatDate(day: string) {
  const p = partsOf(new Date(`${day.slice(0, 10)}T00:00:00Z`), DAY, "UTC");
  return `${p.day} ${p.month} ${p.year}`;
}

// "Fri 9 Jan, 11:59 pm" from an API time. The year is added when it is not this year.
export function formatDateTime(time: string, now = new Date()) {
  const p = partsOf(new Date(time), {
    ...DAY,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  const thisYear = partsOf(now, DAY).year === p.year;

  return `${p.weekday} ${p.day} ${p.month}${thisYear ? "" : ` ${p.year}`}, ${p.hour}:${p.minute} ${p.dayPeriod.toLowerCase()}`;
}

// "in 2 days", "3 hours ago"
export function formatRelative(time: string, now = new Date()) {
  const seconds = (new Date(time).getTime() - now.getTime()) / 1000;
  const size = Math.abs(seconds);
  const format = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

  if (size < 60) return seconds < 0 ? "just now" : "in less than a minute";
  if (size < 3600) return format.format(Math.trunc(seconds / 60), "minute");
  if (size < 86400) return format.format(Math.trunc(seconds / 3600), "hour");
  if (size < 86400 * 30) return format.format(Math.trunc(seconds / 86400), "day");
  if (size < 86400 * 365) return format.format(Math.trunc(seconds / (86400 * 30)), "month");
  return format.format(Math.trunc(seconds / (86400 * 365)), "year");
}

// Today as "2026-01-09" at the institute.
export function today(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(now);
}

// API time -> the day and time fields of a form, and back.
export function splitDateTime(time: string) {
  const p = partsOf(new Date(time), { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
  return { day: today(new Date(time)), clock: `${p.hour}:${p.minute}` };
}

export function joinDateTime(day: string, clock: string) {
  return `${day}T${clock}:00${UTC_OFFSET}`;
}

export function formatSize(bytes: number) {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
