"use client";

import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import { KeyboardEvent, useEffect, useRef, useState } from "react";
import { cx } from "@/lib/cx";
import { addDays, addMonths, iso, MONTHS, parts, WEEKDAYS } from "@/lib/days";
import { formatDate, today } from "@/lib/format";
import { IconButton } from "./Button";
import { Input } from "./Input";
import { Popover } from "./Popover";

// Reads "2026-01-09", "9/1/2026" (day first) and "9 Jan 2026".
export function parseDay(text: string) {
  const t = text.trim();
  let year: number, month: number, date: number;
  let m: RegExpMatchArray | null;

  if ((m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/))) {
    [year, month, date] = [Number(m[1]), Number(m[2]) - 1, Number(m[3])];
  } else if ((m = t.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/))) {
    [year, month, date] = [Number(m[3]), Number(m[2]) - 1, Number(m[1])];
  } else if ((m = t.match(/^(\d{1,2})\s+([a-z]{3,})\.?,?\s+(\d{4})$/i))) {
    const name = m[2].toLowerCase();
    [year, month, date] = [Number(m[3]), MONTHS.findIndex((x) => x.toLowerCase().startsWith(name)), Number(m[1])];
  } else {
    return null;
  }

  if (month < 0 || month > 11 || year < 1900) return null;
  const day = iso(year, month, date);
  // 31 February would roll over into March.
  return parts(day).date === date ? day : null;
}

// Type a date or pick one. `value` is "2026-01-09" or "". When the text is not a date,
// onChange gets that text, so check the value with parseDay() when validating.
export function DatePicker({
  value,
  onChange,
  onBlur,
  min,
  max,
  disabled,
}: {
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  min?: string;
  max?: string;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  // The text while the user types. null = show the value.
  const [draft, setDraft] = useState<string | null>(null);
  const anchor = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const day = parseDay(value);

  function close() {
    setOpen(false);
    button.current?.focus();
  }

  return (
    <div ref={anchor} className="relative">
      <Input
        disabled={disabled}
        placeholder="9 Jan 2026"
        autoComplete="off"
        value={draft ?? (day ? formatDate(day) : value)}
        onChange={(e) => {
          setDraft(e.target.value);
          onChange(parseDay(e.target.value) ?? e.target.value);
        }}
        onBlur={() => {
          setDraft(null);
          onBlur?.();
        }}
        className="pr-11"
      />
      <IconButton
        ref={button}
        label="Choose a date"
        aria-haspopup="dialog"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen(!open)}
        className="absolute top-0 right-0"
      >
        <Calendar />
      </IconButton>
      {open && (
        <Popover
          anchor={anchor}
          align="end"
          onClose={close}
          role="dialog"
          aria-label="Choose a date"
          className="max-h-none p-3"
        >
          <CalendarGrid
            value={day}
            min={min}
            max={max}
            onPick={(picked) => {
              onChange(picked);
              close();
            }}
          />
        </Popover>
      )}
    </div>
  );
}

function CalendarGrid({
  value,
  min,
  max,
  onPick,
}: {
  value: string | null;
  min?: string;
  max?: string;
  onPick: (day: string) => void;
}) {
  const now = today();
  const [focused, setFocused] = useState(value ?? now);
  // True after a key press: only then should the focus move into the grid.
  const byKey = useRef(true);
  const grid = useRef<HTMLDivElement>(null);
  const { year, month } = parts(focused);

  useEffect(() => {
    if (byKey.current) grid.current?.querySelector<HTMLElement>("[tabindex='0']")?.focus();
    byKey.current = false;
  }, [focused]);

  // Monday first.
  const offset = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7;
  const first = iso(year, month, 1 - offset);
  const weeks = Array.from({ length: 6 }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => addDays(first, w * 7 + d))
  );
  const blocked = (day: string) => Boolean((min && day < min) || (max && day > max));

  const thisYear = parts(now).year;
  const firstYear = Math.min(year, min ? parts(min).year : thisYear - 80);
  const lastYear = Math.max(year, max ? parts(max).year : thisYear + 10);

  function onKeyDown(e: KeyboardEvent) {
    const weekday = (new Date(`${focused}T00:00:00Z`).getUTCDay() + 6) % 7;
    const next = {
      ArrowLeft: () => addDays(focused, -1),
      ArrowRight: () => addDays(focused, 1),
      ArrowUp: () => addDays(focused, -7),
      ArrowDown: () => addDays(focused, 7),
      Home: () => addDays(focused, -weekday),
      End: () => addDays(focused, 6 - weekday),
      PageUp: () => addMonths(focused, -1),
      PageDown: () => addMonths(focused, 1),
    }[e.key];

    if (!next) return;
    e.preventDefault();
    byKey.current = true;
    setFocused(next());
  }

  const selectClass =
    "h-8 rounded-control bg-surface px-1 text-sm font-medium text-ink hover:bg-wash max-md:h-10";

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <div className="flex">
          <select
            aria-label="Month"
            value={month}
            onChange={(e) => setFocused(addMonths(focused, Number(e.target.value) - month))}
            className={selectClass}
          >
            {MONTHS.map((name, i) => (
              <option key={name} value={i}>
                {name}
              </option>
            ))}
          </select>
          <select
            aria-label="Year"
            value={year}
            onChange={(e) => setFocused(addMonths(focused, (Number(e.target.value) - year) * 12))}
            className={selectClass}
          >
            {Array.from({ length: lastYear - firstYear + 1 }, (_, i) => lastYear - i).map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
        </div>
        <div className="flex">
          <IconButton label="Previous month" onClick={() => setFocused(addMonths(focused, -1))}>
            <ChevronLeft />
          </IconButton>
          <IconButton label="Next month" onClick={() => setFocused(addMonths(focused, 1))}>
            <ChevronRight />
          </IconButton>
        </div>
      </div>

      <div ref={grid} role="grid" aria-label={`${MONTHS[month]} ${year}`} onKeyDown={onKeyDown}>
        <div role="row" className="grid grid-cols-7">
          {WEEKDAYS.map((name) => (
            <span key={name} role="columnheader" className="flex size-9 items-center justify-center text-xs text-muted max-md:size-10">
              {name}
            </span>
          ))}
        </div>
        {weeks.map((week) => (
          <div key={week[0]} role="row" className="grid grid-cols-7">
            {week.map((day) => (
              <div key={day} role="gridcell" aria-selected={day === value}>
                <button
                  type="button"
                  aria-label={formatDate(day)}
                  aria-current={day === now ? "date" : undefined}
                  aria-disabled={blocked(day) || undefined}
                  tabIndex={day === focused ? 0 : -1}
                  onClick={() => !blocked(day) && onPick(day)}
                  className={cx(
                    "flex size-9 items-center justify-center rounded-control text-sm tabular-nums transition-colors max-md:size-10",
                    "aria-disabled:cursor-not-allowed aria-disabled:line-through",
                    day === value
                      ? "bg-accent font-medium text-on-accent"
                      : cx(
                          "hover:bg-wash",
                          day === now && "font-semibold text-accent",
                          day !== now && parts(day).month !== month && "text-muted"
                        )
                  )}
                >
                  {parts(day).date}
                </button>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
