"use client";

import { type MenuItem, RowMenu } from "@/components/ui/Menu";
import { ShowMore, useShowMore } from "@/components/ui/ShowMore";
import { cx } from "@/lib/cx";
import { daysBetween } from "@/lib/days";
import { formatDate, formatRelative, today } from "@/lib/format";
import { count } from "@/lib/labels";
import { sum } from "@/lib/stats";
import type { Offering, Term } from "@/lib/types";

// The terms on one line through time, the newest first. The current one is large.
export function TermList({
  terms,
  offerings,
  menu,
}: {
  terms: Term[];
  // Nothing while they load, or when that failed
  offerings: Offering[] | null;
  menu: (term: Term) => MenuItem[];
}) {
  const { visible, more } = useShowMore([...terms].sort((a, b) => b.startDate.localeCompare(a.startDate)));

  return (
    <div>
      <ol className="relative space-y-3 before:absolute before:inset-y-6 before:left-[7px] before:w-0.5 before:bg-line-strong">
        {visible.map((t, i) => {
          const own = offerings?.filter((o) => o.termId === t.id);

          return (
            <li key={t.id} className="relative animate-rise pl-9" style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}>
              <span
                aria-hidden
                className={cx(
                  "absolute top-7 left-0 size-4 rounded-full border-3",
                  t.current ? "border-gold bg-deep" : t.startDate > today() ? "border-accent bg-paper" : "border-line-strong bg-paper"
                )}
              />
              <div
                className={cx(
                  "relative flex items-start gap-3 overflow-hidden rounded-panel transition-shadow hover:shadow-lift",
                  t.current ? "bg-deep p-6 text-on-deep max-md:p-4" : "border border-line bg-surface px-5 py-4 max-md:px-4"
                )}
              >
                <div className="relative min-w-0 flex-1">
                  <h2 className={cx("font-semibold break-words", t.current ? "text-3xl font-bold tracking-tight max-md:text-2xl" : "text-base")}>
                    {t.name}
                  </h2>
                  <p className={cx("mt-1 text-sm", t.current ? "text-on-deep-muted" : "text-muted")}>
                    {formatDate(t.startDate)} to {formatDate(t.endDate)}
                    {own && `, ${count(own.length, "subject")}, ${count(sum(own, (o) => o.enrolledCount), "enrollment")}`}
                  </p>
                  {t.current && <CurrentTime term={t} />}
                </div>
                {!t.current && (
                  <span className="mt-0.5 text-ui text-muted max-sm:hidden">
                    {t.startDate > today() ? `Starts ${formatRelative(t.startDate)}` : t.endDate < today() ? "Finished" : "Runs now"}
                  </span>
                )}
                <div className={cx("relative -mt-1.5 -mr-2", t.current && "[&_button]:text-on-deep [&_button:hover]:bg-white/10")}>
                  <RowMenu label={`Actions for ${t.name}`} items={menu(t)} />
                </div>
              </div>
            </li>
          );
        })}
      </ol>
      <ShowMore {...more} className="mt-4 pl-9" />
    </div>
  );
}

function CurrentTime({ term: t }: { term: Term }) {
  const length = Math.max(1, daysBetween(t.startDate, t.endDate));
  const passed = Math.min(length, Math.max(0, daysBetween(t.startDate, today())));
  const left = length - passed;

  return (
    <>
      <div
        role="progressbar"
        aria-label={`Time passed in ${t.name}`}
        aria-valuemin={0}
        aria-valuemax={length}
        aria-valuenow={passed}
        className="mt-5 h-2.5 overflow-hidden rounded-full bg-white/20"
      >
        <div className="h-full origin-left animate-grow rounded-full bg-gold" style={{ width: `${(passed / length) * 100}%` }} />
      </div>
      <p className="mt-2 text-sm font-medium">
        The current term. {t.startDate > today() ? `Starts ${formatRelative(t.startDate)}.` : left === 0 ? "It is over." : `${count(left, "day")} left.`}
      </p>
    </>
  );
}
