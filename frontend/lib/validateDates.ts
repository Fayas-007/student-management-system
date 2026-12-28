import { parseDay } from "@/components/ui/DatePicker";
import { formatDate, today } from "./format";

// Checks for dates, with the same limits as the server.

// A year outside this range is a typing mistake.
export function dayProblem(value: string) {
  if (!parseDay(value)) return "Enter a date like 9 Jan 2026.";
  return value >= "2000-01-01" && value <= "2100-12-31" ? undefined : "Check the year of the date.";
}

// The day the given number of years after (or before) a day.
export function yearsLater(day: string, years: number) {
  return `${String(Number(day.slice(0, 4)) + years).padStart(4, "0")}${day.slice(4)}`;
}

export function birthDateProblem(value: string) {
  if (!parseDay(value)) return "Enter a date like 9 Jan 2004.";
  return value >= yearsLater(today(), -100) && value <= yearsLater(today(), -14)
    ? undefined
    : "Check the year. A student is 14 to 100 years old.";
}

export function insideTermProblem(value: string, term?: { startDate: string; endDate: string }) {
  return term && (value < term.startDate || value > term.endDate)
    ? `Choose a day inside the term, ${formatDate(term.startDate)} to ${formatDate(term.endDate)}.`
    : undefined;
}
