import Link from "next/link";
import { cx } from "@/lib/cx";
import { formatDate, splitDateTime, today } from "@/lib/format";
import type { Assignment } from "@/lib/types";

const DAYS = 14;
// On one day, so that all days stay equally tall
const SHOWN = 2;

const weekday = new Intl.DateTimeFormat("en", { weekday: "short", timeZone: "UTC" });

// The deadlines of the next two weeks, day by day. The table under it has the same
// assignments with all details, so small screens only show how many there are.
export function NextDays({ assignments }: { assignments: Assignment[] }) {
  const start = new Date(`${today()}T00:00:00Z`).getTime();
  const days = Array.from({ length: DAYS }, (_, i) => {
    const date = new Date(start + i * 24 * 60 * 60 * 1000);
    const day = date.toISOString().slice(0, 10);

    return { day, date, due: assignments.filter((a) => splitDateTime(a.dueAt).day === day) };
  });

  // Nothing to show is good news, but not worth a panel.
  if (days.every((d) => d.due.length === 0)) return null;

  return (
    <section className="relative mb-6 overflow-hidden rounded-panel bg-deep text-on-deep max-md:mb-4">
      <h2 className="relative px-5 pt-4 text-base font-semibold max-md:px-4">The next two weeks</h2>
      <ol className="relative grid grid-cols-7 gap-1.5 p-4 max-md:p-3 @4xl:grid-cols-14">
        {days.map(({ day, date, due }, i) => (
          <li
            key={day}
            className={cx(
              "flex min-h-18 min-w-0 flex-col items-center gap-1 rounded-control border px-1 py-2 text-center transition-[translate] duration-200 @2xl:min-h-28",
              due.length > 0 ? "border-transparent bg-gold hover:-translate-y-0.5 text-on-gold" : i === 0 ? "border-on-deep-muted" : "border-transparent"
            )}
          >
            <span className={cx("text-xs", due.length === 0 && "text-on-deep-muted")}>{i === 0 ? "Today" : weekday.format(date)}</span>
            <span className={cx("text-base tabular-nums", due.length > 0 ? "font-bold" : "text-on-deep-muted")}>
              <span aria-hidden>{date.getUTCDate()}</span>
              <span className="sr-only">
                {formatDate(day)}, {due.length} due
              </span>
            </span>
            {due.length > 0 && (
              <span
                aria-hidden
                className="flex size-5 items-center justify-center rounded-full bg-on-gold text-xs font-semibold text-gold @2xl:hidden"
              >
                {due.length}
              </span>
            )}
            {due.slice(0, SHOWN).map((a) => (
              <Link
                key={a.id}
                href={`/dashboard/assignments/${a.id}`}
                title={a.title}
                className="w-full max-w-20 truncate rounded-control bg-on-gold px-1 py-0.5 text-xs font-semibold text-gold transition-transform hover:scale-105 @max-2xl:hidden"
              >
                {a.courseCode}
                <span className="sr-only">, {a.title}</span>
              </Link>
            ))}
            {due.length > SHOWN && <span className="text-xs font-semibold @max-2xl:hidden">+{due.length - SHOWN}</span>}
          </li>
        ))}
      </ol>
    </section>
  );
}
