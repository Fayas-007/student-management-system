"use client";

import { ChevronDown, ChevronUp } from "lucide-react";
import { useState } from "react";
import { cx } from "@/lib/cx";
import { Button } from "./Button";

// Every list starts short. "Show more" adds rows, and at the end the button makes the list short again.
export const FIRST_ROWS = 10;
export const MORE_ROWS = 20;

// For a list that is loaded as a whole:
// const list = useShowMore(rows);  list.visible.map(...)  <ShowMore {...list.more} />
export function useShowMore<T>(rows: T[]) {
  const [limit, setLimit] = useState(FIRST_ROWS);

  return {
    visible: rows.slice(0, limit),
    more: { shown: Math.min(limit, rows.length), total: rows.length, onChange: setLimit },
  };
}

// Shows nothing when the whole list fits.
export function ShowMore({
  shown,
  total,
  loading,
  onChange,
  className,
}: {
  shown: number;
  total: number;
  loading?: boolean;
  // Gets the number of rows to show
  onChange: (limit: number) => void;
  className?: string;
}) {
  if (total <= FIRST_ROWS) return null;

  const all = shown >= total;
  const Icon = all ? ChevronUp : ChevronDown;

  return (
    <div className={cx("flex flex-wrap items-center justify-between gap-3", className)}>
      <span aria-live="polite" className="text-ui text-muted tabular-nums">
        {shown} of {total}
      </span>
      <Button loading={loading} onClick={() => onChange(all ? FIRST_ROWS : shown + MORE_ROWS)}>
        {all ? "Show less" : "Show more"}
        <Icon aria-hidden className="size-4" />
      </Button>
    </div>
  );
}
