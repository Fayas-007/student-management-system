import { today } from "./format";
import type { AreaTone } from "./tones";
import type { Assignment, Batch, Term } from "./types";

export type CalendarEvent = {
  // "2026-01-09"
  day: string;
  title: string;
  detail?: string;
  href?: string;
  tone: AreaTone;
};

export function termEvents(terms: Term[], href?: string): CalendarEvent[] {
  return terms.flatMap((t) => [
    { day: t.startDate, title: `${t.name} starts`, tone: "slate" as const, href },
    { day: t.endDate, title: `${t.name} ends`, tone: "slate" as const, href },
  ]);
}

export function dueEvents(assignments: Assignment[]): CalendarEvent[] {
  return assignments
    .filter((a) => a.status === "PUBLISHED")
    .map((a) => ({
      // The day at the institute, not the day in UTC
      day: today(new Date(a.dueAt)),
      title: a.title,
      detail: `${a.courseCode}, due`,
      href: `/dashboard/assignments/${a.id}`,
      tone: "orange" as const,
    }));
}

export function batchEvents(batches: Batch[]): CalendarEvent[] {
  return batches.flatMap((b) =>
    b.expectedEndDate && b.status === "ACTIVE"
      ? [{ day: b.expectedEndDate, title: `Batch ${b.name} ends`, href: `/dashboard/batches/${b.id}`, tone: "blue" as const }]
      : []
  );
}
