"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { type KeyboardEvent, useMemo, useRef, useState } from "react";
import { Button, IconButton } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/States";
import type { CalendarEvent } from "@/lib/calendar";
import { cx } from "@/lib/cx";
import { addDays, addMonths, monthDays, MONTHS, parts, WEEKDAYS } from "@/lib/days";
import { formatDate, formatRelative, today } from "@/lib/format";
import { count } from "@/lib/labels";
import { groupBy } from "@/lib/stats";
import { dot } from "@/lib/tones";

// A month with the real dates of the user: deadlines, exams, terms. Under it is what happens
// on the chosen day, and what comes next.
export function HomeCalendar({ events, loading }: { events: CalendarEvent[]; loading: boolean }) {
  const now = today();
  const [chosen, setChosen] = useState(now);
  const grid = useRef<HTMLDivElement>(null);

  const byDay = useMemo(() => groupBy(events, (e) => e.day), [events]);
  const { year, month } = parts(chosen);
  const onDay = byDay.get(chosen) ?? [];
  const next = events
    .filter((e) => e.day > (chosen > now ? chosen : now))
    .sort((a, b) => a.day.localeCompare(b.day))
    .slice(0, 3);

  function onKeyDown(e: KeyboardEvent) {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    const target = step ? addDays(chosen, step) : { PageUp: addMonths(chosen, -1), PageDown: addMonths(chosen, 1) }[e.key];
    if (!target) return;

    e.preventDefault();
    setChosen(target);
    // The day may be in another month, so wait until it is drawn.
    requestAnimationFrame(() => grid.current?.querySelector<HTMLElement>("[tabindex='0']")?.focus());
  }

  return (
    <section aria-label="Calendar" className="overflow-hidden rounded-panel border border-line bg-surface">
      <div className="flex min-h-12 items-center gap-1 border-b border-line py-1 pr-2 pl-4">
        <h2 aria-live="polite" className="flex-1 text-sm font-semibold">
          {MONTHS[month]} {year}
        </h2>
        {chosen !== now && (
          <Button variant="quiet" className="px-2.5" onClick={() => setChosen(now)}>
            Today
          </Button>
        )}
        <IconButton label="Previous month" onClick={() => setChosen(addMonths(chosen, -1))}>
          <ChevronLeft />
        </IconButton>
        <IconButton label="Next month" onClick={() => setChosen(addMonths(chosen, 1))}>
          <ChevronRight />
        </IconButton>
      </div>

      <div className="p-3">
        <div aria-hidden className="grid grid-cols-7 text-center text-xs text-muted">
          {WEEKDAYS.map((day) => (
            <span key={day} className="py-1">
              {day.slice(0, 2)}
            </span>
          ))}
        </div>
        <div
          ref={grid}
          key={`${year}-${month}`}
          role="group"
          aria-label="Days. Use the arrow keys to move."
          onKeyDown={onKeyDown}
          className="grid animate-fade-in grid-cols-7 gap-y-0.5"
        >
          {monthDays(chosen).map((day) => {
            const found = byDay.get(day) ?? [];
            const isChosen = day === chosen;

            return (
              <button
                key={day}
                type="button"
                tabIndex={isChosen ? 0 : -1}
                aria-pressed={isChosen}
                aria-current={day === now ? "date" : undefined}
                aria-label={`${formatDate(day)}${found.length ? `, ${count(found.length, "event")}` : ""}`}
                onClick={() => setChosen(day)}
                className={cx(
                  "flex h-10 flex-col items-center justify-center rounded-control text-ui tabular-nums transition-[color,background-color,scale] duration-200 hover:scale-112",
                  isChosen
                    ? "bg-accent font-semibold text-on-accent"
                    : day === now
                      ? "bg-accent-soft font-semibold text-accent"
                      : cx("hover:bg-wash", parts(day).month === month ? "text-ink" : "text-muted")
                )}
              >
                {parts(day).date}
                <span aria-hidden className="flex h-1.5 items-end gap-0.5">
                  {[...new Set(found.map((e) => e.tone))].slice(0, 3).map((tone) => (
                    <span key={tone} className={cx("size-1.5 rounded-full", isChosen ? "bg-on-accent" : dot[tone])} />
                  ))}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="border-t border-line px-4 py-3">
        <h3 className="text-ui font-medium">{chosen === now ? "Today" : formatDate(chosen)}</h3>
        {onDay.length > 0 ? (
          <EventList events={onDay} />
        ) : loading ? (
          <Skeleton className="mt-2 h-4 w-40" />
        ) : (
          <p className="mt-1 text-ui text-muted">Nothing planned.</p>
        )}
        {next.length > 0 && (
          <>
            <h3 className="mt-4 text-ui font-medium">Next</h3>
            <EventList events={next} dated />
          </>
        )}
      </div>
    </section>
  );
}

function EventList({ events, dated = false }: { events: CalendarEvent[]; dated?: boolean }) {
  return (
    <ul className="mt-1.5 -mx-2">
      {events.map((e, i) => {
        const content = (
          <>
            <span aria-hidden className={cx("w-1 shrink-0 self-stretch rounded-full transition-[width] group-hover:w-2", dot[e.tone])} />
            <span className="min-w-0 flex-1">
              <span className="block text-sm break-words">{e.title}</span>
              {e.detail && <span className="block text-ui text-muted">{e.detail}</span>}
            </span>
            {dated && (
              <span className="shrink-0 text-right text-ui text-muted">
                <span className="block">{formatDate(e.day).replace(/ \d{4}$/, "")}</span>
                <span className="block">{formatRelative(`${e.day}T23:59:00+05:30`)}</span>
              </span>
            )}
          </>
        );
        const box = "flex min-h-10 items-center gap-3 rounded-control px-2 py-1.5";

        return (
          <li key={`${e.day}-${e.title}-${i}`}>
            {e.href ? (
              <Link href={e.href} className={cx(box, "group transition-colors hover:bg-wash")}>
                {content}
              </Link>
            ) : (
              <span className={box}>{content}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
