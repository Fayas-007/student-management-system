"use client";

import { StudyPattern } from "@/components/ui/StudyPattern";
import { useLoad } from "@/hooks/useLoad";
import { read } from "@/lib/api";
import { daysBetween } from "@/lib/days";
import { formatDate, today } from "@/lib/format";
import { count } from "@/lib/labels";
import type { Term } from "@/lib/types";

const loadTerms = () => read<Term[]>("/api/terms");

// The current term in the menu, and how far it is. Nothing when no term is set as current,
// or when it is over: an administrator then sees "Set the current term" on the home page.
export function TermCard() {
  const now = today();
  const term = useLoad(loadTerms).data?.find((t) => t.current && t.endDate >= now);
  if (!term) return null;

  const left = daysBetween(now, term.endDate);
  const length = Math.max(1, daysBetween(term.startDate, term.endDate));
  const passed = Math.min(length, Math.max(0, length - left));

  return (
    <div className="relative mx-3 mb-3 animate-fade-in overflow-hidden rounded-panel bg-accent-soft dark:bg-surface p-3">
      <StudyPattern className="text-accent/10 dark:hidden" />
      <p className="relative text-ui font-medium text-ink">{term.name}</p>
      <div
        role="progressbar"
        aria-label={`Time passed in ${term.name}`}
        aria-valuemin={0}
        aria-valuemax={length}
        aria-valuenow={passed}
        className="relative mt-2 h-1.5 overflow-hidden rounded-full bg-surface"
      >
        <div
          className="h-full origin-left animate-grow rounded-full bg-accent"
          style={{ width: `${(passed / length) * 100}%` }}
        />
      </div>
      <p className="relative mt-1.5 text-xs text-ink">
        {now < term.startDate
          ? `Starts ${formatDate(term.startDate)}`
          : left === 0
            ? "Last day today"
            : `${count(left, "day")} left`}
      </p>
    </div>
  );
}
