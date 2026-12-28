"use client";

import type { ReactNode } from "react";
import { Depth } from "./Depth";
import { cx } from "@/lib/cx";
import type { PhotoName } from "@/lib/photos";
import { type MenuItem, RowMenu } from "./Menu";
import { Photo } from "./Photo";
import { ShowMore, useShowMore } from "./ShowMore";
import { ErrorState, Skeleton } from "./States";
import { RowLink } from "./TextLink";

const grids = {
  two: "grid grid-cols-1 gap-4 @4xl:grid-cols-2",
  three: "grid grid-cols-1 gap-4 @2xl:grid-cols-2 @6xl:grid-cols-3",
};

// For short lists of things that have a photo. Long lists use a DataTable.
export function Cards<T>({
  label,
  columns = "three",
  rows,
  rowKey,
  error,
  onRetry,
  empty,
  children,
}: {
  label: string;
  // At most, on a wide screen
  columns?: keyof typeof grids;
  // null while loading
  rows: T[] | null;
  rowKey: (row: T) => string | number;
  error?: string;
  onRetry?: () => void;
  // An <EmptyState>
  empty: ReactNode;
  // Draws one card
  children: (row: T) => ReactNode;
}) {
  const grid = grids[columns];
  const { visible, more } = useShowMore(rows ?? []);

  if (!rows && !error) {
    return (
      <div role="status" aria-label="Loading" className={grid}>
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-44 rounded-panel" />
        ))}
      </div>
    );
  }

  if (!rows || rows.length === 0) {
    return (
      <div className="rounded-panel border border-line bg-surface">
        {rows ? empty : <ErrorState title={`${label} could not be loaded`} message={error!} onRetry={onRetry} />}
      </div>
    );
  }

  return (
    <>
      <ul aria-label={label} className={grid}>
        {visible.map((row, i) => (
          <li key={rowKey(row)} className="animate-rise" style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}>{children(row)}</li>
        ))}
      </ul>
      <ShowMore {...more} className="mt-4" />
    </>
  );
}

// A real photo, a name and a few facts. The photo is above the text, or beside it for cards
// with only a little text.
export function PhotoCard({
  photo,
  beside = false,
  title,
  href,
  badge,
  detail,
  facts,
  menu,
  children,
}: {
  photo: PhotoName;
  beside?: boolean;
  title: string;
  href?: string;
  badge?: ReactNode;
  detail?: ReactNode;
  // One line at the bottom, for example "8 courses". Nothing while it loads.
  facts?: ReactNode[];
  menu: MenuItem[];
  children?: ReactNode;
}) {
  return (
    <Depth
      as="article"
      className={cx(
        "group lean flex h-full overflow-hidden rounded-panel border border-line bg-surface [--lean:1.2deg] hover:shadow-lift",
        !beside && "flex-col"
      )}
    >
      <div className={cx("relative shrink-0", beside ? "w-[34%] max-w-52 [--in:2.5rem] [--turn:56%]" : "h-36 [--turn:56%]")}>
        <div aria-hidden className={cx("absolute inset-0 bg-gold", beside ? "curve-right" : "curve-down")} />
        <div className={cx("absolute inset-0 overflow-hidden", beside ? "right-1 curve-right" : "bottom-1 curve-down")}>
          <Photo lazy name={photo} className="size-full transition-[scale] duration-500 group-hover:scale-105" />
        </div>
      </div>
      <div className="flex min-w-0 flex-1 flex-col p-5 max-md:p-4">
        <div className="flex items-start gap-2">
          <h2 className="min-w-0 flex-1 text-lg leading-snug font-semibold break-words">
            {href ? (
              <RowLink href={href} className="font-semibold">
                {title}
              </RowLink>
            ) : (
              title
            )}{" "}
            {badge}
          </h2>
          <div className="-mx-2 -mt-1.5">
            <RowMenu label={`Actions for ${title}`} items={menu} />
          </div>
        </div>
        {detail && <p className="mt-1 text-sm text-muted">{detail}</p>}
        {children}
        {facts ? (
          <ul className="mt-auto flex flex-wrap gap-x-5 gap-y-1 pt-4 text-sm font-medium">
            {facts.map((fact, i) => (
              <li key={i}>{fact}</li>
            ))}
          </ul>
        ) : (
          <Skeleton className="mt-5 h-4 w-40" />
        )}
      </div>
    </Depth>
  );
}
