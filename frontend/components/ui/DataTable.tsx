"use client";

import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight } from "lucide-react";
import { ReactNode, useRef, useState } from "react";
import { useIsPhone } from "@/hooks/useMediaQuery";
import { useTooNarrow } from "@/hooks/useTooNarrow";
import { cx } from "@/lib/cx";
import { IconButton } from "./Button";
import { Checkbox } from "./Checkbox";
import { type MenuItem, RowMenu } from "./Menu";
import { ErrorState, Skeleton } from "./States";

export type Column<T> = {
  key: string;
  header: string;
  cell: (row: T) => ReactNode;
  // Makes the column sortable. With `server`, pass true: `key` is then the API's sort name.
  sort?: true | ((row: T) => string | number | null);
  // Right-aligned, with digits of equal width.
  number?: boolean;
};

type Key = string | number;
export type Sort = { key: string; down?: boolean };
// From usePagedList: the server sorts and cuts the list into pages.
export type ServerList = {
  page: number;
  pageSize: number;
  total: number;
  sort: Sort | undefined;
  onPage: (page: number) => void;
  onSort: (sort: Sort) => void;
};

// The first column names the row: on phones, and where the table does not fit, it becomes the heading of a stacked row,
// with the other columns under it as "label: value".
export function DataTable<T>({
  label,
  columns,
  rows,
  rowKey,
  rowName,
  error,
  onRetry,
  empty,
  actions,
  selection,
  pageSize = 25,
  defaultSort,
  server,
  wide,
}: {
  // Names the table for screen readers.
  label: string;
  columns: Column<T>[];
  // null while loading
  rows: T[] | null;
  rowKey: (row: T) => Key;
  // Used in labels such as "Actions for Nimal Perera".
  rowName: (row: T) => string;
  error?: string;
  onRetry?: () => void;
  // An <EmptyState>
  empty: ReactNode;
  actions?: (row: T) => MenuItem[];
  selection?: { selected: Set<Key>; onChange: (selected: Set<Key>) => void; actions: ReactNode };
  pageSize?: number;
  defaultSort?: Sort;
  server?: ServerList;
  // For many columns: scrolls sideways on every screen, and the header does not stick.
  wide?: boolean;
}) {
  const box = useRef<HTMLDivElement>(null);
  const tooNarrow = useTooNarrow(box, rows);
  const stacked = useIsPhone() || (tooNarrow && !wide);
  const [localSort, setLocalSort] = useState(defaultSort);
  const [localPage, setLocalPage] = useState(0);
  const sort = server ? server.sort : localSort;
  const setSort = server?.onSort ?? setLocalSort;

  if (error && !rows) {
    return (
      <Frame>
        <ErrorState title={`${label} could not be loaded`} message={error} onRetry={onRetry} />
      </Frame>
    );
  }

  if (rows?.length === 0) return <Frame>{empty}</Frame>;

  const sorter = columns.find((c) => c.key === sort?.key)?.sort;
  const sorted =
    rows && !server && typeof sorter === "function"
      ? [...rows].sort((a, b) => compare(sorter(a), sorter(b), sort?.down))
      : rows;
  const total = server?.total ?? sorted?.length ?? 0;
  const size = server?.pageSize ?? pageSize;
  // A filter can leave fewer pages than the one that was open.
  const page = server?.page ?? Math.min(localPage, Math.max(0, Math.ceil(total / size) - 1));
  const visible = (server ? sorted : sorted?.slice(page * size, (page + 1) * size)) ?? null;

  const picked = selection?.selected;
  const pickedHere = visible?.filter((row) => picked?.has(rowKey(row))).length ?? 0;
  const allPicked = Boolean(visible?.length) && pickedHere === visible?.length;

  function toggle(targets: T[], on: boolean) {
    const next = new Set(picked);
    for (const row of targets) {
      if (on) next.add(rowKey(row));
      else next.delete(rowKey(row));
    }
    selection?.onChange(next);
  }

  const selectAll = selection && (
    <Checkbox
      label="Select all rows on this page"
      checked={allPicked}
      mixed={pickedHere > 0 && !allPicked}
      onChange={(on) => toggle(visible ?? [], on)}
    />
  );

  return (
    <div ref={box} aria-busy={!rows}>
      {selection && picked && picked.size > 0 && (
        <div
          role="status"
          className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 rounded-panel bg-accent-soft py-2 pr-2 pl-4 text-sm"
        >
          <span className="mr-auto font-medium text-accent">{picked.size} selected</span>
          <button
            type="button"
            onClick={() => selection.onChange(new Set())}
            className="rounded-control font-medium text-accent hover:underline max-md:min-h-10"
          >
            Clear
          </button>
          {selection.actions}
        </div>
      )}

      {stacked ? (
        <StackedRows<T>
          label={label}
          columns={columns}
          rows={visible}
          rowKey={rowKey}
          rowName={rowName}
          actions={actions}
          picked={picked}
          onToggle={selection && ((row, on) => toggle([row], on))}
        />
      ) : (
        // Sideways scrolling and a sticky header can't work together.
        <div className={cx("rounded-panel border border-line bg-surface", wide && "overflow-x-auto")}>
          <table aria-label={label} className="w-full border-separate border-spacing-0 text-sm">
            <thead>
              {/* top-14 is the height of the top bar. */}
              <tr className={cx(!wide && "[&>th]:sticky [&>th]:top-14")}>
                {selection && <Head className="w-11 pl-2">{selectAll}</Head>}
                {columns.map((column) => {
                  const active = sort?.key === column.key;
                  const Arrow = sort?.down ? ArrowDown : ArrowUp;

                  return (
                    <Head
                      key={column.key}
                      sort={active ? (sort.down ? "descending" : "ascending") : undefined}
                      className={column.number ? "text-right" : "text-left"}
                    >
                      {column.sort ? (
                        <button
                          type="button"
                          onClick={() => setSort({ key: column.key, down: active && !sort.down })}
                          className={cx(
                            "group inline-flex items-center gap-1 rounded-control align-middle hover:text-ink",
                            active && "text-ink",
                            column.number && "flex-row-reverse"
                          )}
                        >
                          {column.header}
                          <Arrow
                            aria-hidden
                            className={cx("size-3.5", !active && "opacity-0 group-hover:opacity-60")}
                          />
                        </button>
                      ) : (
                        column.header
                      )}
                    </Head>
                  );
                })}
                {actions && (
                  <Head className="w-12">
                    <span className="sr-only">Actions</span>
                  </Head>
                )}
              </tr>
            </thead>
            <tbody>
              {visible
                ? visible.map((row) => {
                    const on = picked?.has(rowKey(row)) ?? false;
                    const cell = "h-11 border-b border-line py-1 group-last:border-b-0";

                    return (
                      <tr
                        key={rowKey(row)}
                        aria-selected={selection ? on : undefined}
                        className={cx("group", on ? "bg-accent-soft" : "hover:bg-paper")}
                      >
                        {selection && (
                          <td className={cx(cell, "pl-2")}>
                            <Checkbox
                              label={`Select ${rowName(row)}`}
                              checked={on}
                              onChange={(next) => toggle([row], next)}
                            />
                          </td>
                        )}
                        {columns.map((column, i) => (
                          <td
                            key={column.key}
                            className={cx(
                              cell,
                              "px-4",
                              i === 0 && "font-medium",
                              column.number && "text-right tabular-nums"
                            )}
                          >
                            {short(column.cell(row))}
                          </td>
                        ))}
                        {actions && (
                          <td className={cx(cell, "pr-2 text-right")}>
                            <RowMenu label={`Actions for ${rowName(row)}`} items={actions(row)} />
                          </td>
                        )}
                      </tr>
                    );
                  })
                : Array.from({ length: 6 }, (_, i) => (
                    <tr key={i}>
                      {selection && <td />}
                      {columns.map((column) => (
                        <td key={column.key} className="h-11 px-4">
                          <Skeleton className={cx("h-3.5", i % 2 ? "w-2/3" : "w-1/2")} />
                        </td>
                      ))}
                      {actions && <td />}
                    </tr>
                  ))}
            </tbody>
          </table>
        </div>
      )}

      {rows && total > size && (
        <Pagination page={page} pageSize={size} total={total} onChange={server?.onPage ?? setLocalPage} />
      )}
    </div>
  );
}

function Frame({ children }: { children: ReactNode }) {
  return <div className="rounded-panel border border-line bg-surface">{children}</div>;
}

function Head({
  children,
  className,
  sort,
}: {
  children: ReactNode;
  className?: string;
  sort?: "ascending" | "descending";
}) {
  return (
    <th
      scope="col"
      aria-sort={sort}
      className={cx(
        "z-10 h-9 border-b border-line bg-wash px-4 text-xs font-medium whitespace-nowrap text-muted first:rounded-tl-[9px] last:rounded-tr-[9px]",
        className
      )}
    >
      {children}
    </th>
  );
}

function StackedRows<T>({
  label,
  columns,
  rows,
  rowKey,
  rowName,
  actions,
  picked,
  onToggle,
}: {
  label: string;
  columns: Column<T>[];
  rows: T[] | null;
  rowKey: (row: T) => Key;
  rowName: (row: T) => string;
  actions?: (row: T) => MenuItem[];
  picked?: Set<Key>;
  onToggle?: (row: T, on: boolean) => void;
}) {
  const [title, ...rest] = columns;

  return (
    <ul aria-label={label} className="divide-y divide-line rounded-panel border border-line bg-surface">
      {rows
        ? rows.map((row) => {
            const on = picked?.has(rowKey(row)) ?? false;

            return (
              <li key={rowKey(row)} className={cx("flex items-start gap-1 px-4 py-2", on && "bg-accent-soft")}>
                {onToggle && (
                  <div className="-ml-3">
                    <Checkbox
                      label={`Select ${rowName(row)}`}
                      checked={on}
                      onChange={(next) => onToggle(row, next)}
                    />
                  </div>
                )}
                <div className="min-w-0 flex-1 py-2 text-sm">
                  <div className="font-medium break-words">{title.cell(row)}</div>
                  <dl className="mt-1.5 grid grid-cols-1 gap-x-6 gap-y-1 @xl:grid-cols-2">
                    {rest.map((column) => {
                      const content = column.cell(row);
                      // A label with nothing next to it only takes space.
                      if (content === null || content === false || content === "") return null;

                      return (
                        <div key={column.key} className="flex gap-3">
                          <dt className="w-20 shrink-0 text-muted">{column.header}</dt>
                          <dd className="min-w-0 break-words tabular-nums">{content}</dd>
                        </div>
                      );
                    })}
                  </dl>
                </div>
                {actions && (
                  <div className="-mr-2">
                    <RowMenu label={`Actions for ${rowName(row)}`} items={actions(row)} />
                  </div>
                )}
              </li>
            );
          })
        : Array.from({ length: 4 }, (_, i) => (
            <li key={i} className="space-y-2.5 px-4 py-4">
              <Skeleton className="h-3.5 w-1/2" />
              <Skeleton className="h-3 w-3/4" />
            </li>
          ))}
    </ul>
  );
}

// `page` counts from 0.
export function Pagination({
  page,
  pageSize,
  total,
  onChange,
}: {
  page: number;
  pageSize: number;
  total: number;
  onChange: (page: number) => void;
}) {
  const from = page * pageSize + 1;
  const to = Math.min(total, from + pageSize - 1);

  return (
    <nav aria-label="Pages" className="mt-3 flex items-center justify-between gap-3 text-ui text-muted">
      <span aria-live="polite" className="tabular-nums">
        {from} to {to} of {total}
      </span>
      <span className="flex">
        <IconButton label="Previous page" disabled={page === 0} onClick={() => onChange(page - 1)}>
          <ChevronLeft />
        </IconButton>
        <IconButton label="Next page" disabled={to >= total} onClick={() => onChange(page + 1)}>
          <ChevronRight />
        </IconButton>
      </span>
    </nav>
  );
}

// A term, a date or a short name stays on one line. A table that then has no room is stacked.
function short(content: ReactNode) {
  return typeof content === "string" && content.length <= 24 ? (
    <span className="whitespace-nowrap">{content}</span>
  ) : (
    content
  );
}

const collator = new Intl.Collator("en", { numeric: true, sensitivity: "base" });

// Empty values go last, in both directions.
function compare(a: string | number | null, b: string | number | null, down = false) {
  if (a === b) return 0;
  if (a === null || a === "") return 1;
  if (b === null || b === "") return -1;
  const order = typeof a === "number" && typeof b === "number" ? a - b : collator.compare(String(a), String(b));
  return down ? -order : order;
}
