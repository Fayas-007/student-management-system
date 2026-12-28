import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cx } from "@/lib/cx";
import { type AreaTone, soft, solid, text } from "@/lib/tones";
import { type MenuItem, RowMenu } from "./Menu";
import { ErrorState, Skeleton } from "./States";
import { StudyPattern } from "./StudyPattern";
import { RowLink } from "./TextLink";

const grid = "grid grid-cols-1 gap-4 @2xl:grid-cols-2 @6xl:grid-cols-3";

// For short lists where each thing has numbers of its own. Long lists use a DataTable.
export function Cards<T>({
  label,
  rows,
  rowKey,
  error,
  onRetry,
  empty,
  children,
}: {
  label: string;
  // null while loading
  rows: T[] | null;
  rowKey: (row: T) => string | number;
  error?: string;
  onRetry?: () => void;
  // An <EmptyState>
  empty: ReactNode;
  // Draws one <InfoCard>
  children: (row: T) => ReactNode;
}) {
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
    <ul aria-label={label} className={grid}>
      {rows.map((row, i) => (
        <li key={rowKey(row)} className="animate-rise" style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}>{children(row)}</li>
      ))}
    </ul>
  );
}

export function InfoCard({
  icon: Icon,
  tone = "teal",
  title,
  name = title,
  href,
  badge,
  detail,
  facts,
  menu,
  strong,
  children,
}: {
  icon: LucideIcon;
  tone?: AreaTone;
  title: string;
  // For the menu button: "Actions for ..."
  name?: string;
  href?: string;
  badge?: ReactNode;
  detail?: ReactNode;
  // Up to three numbers at the bottom. A missing value shows as a grey bar.
  facts: { label: string; value: ReactNode | undefined }[];
  menu?: MenuItem[];
  // Marks the most important card, such as the current term
  strong?: boolean;
  children?: ReactNode;
}) {
  return (
    <article
      className={cx(
        "group flex h-full flex-col overflow-hidden rounded-panel border bg-surface transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-lift",
        strong ? "border-accent" : "border-line"
      )}
    >
      <div className={cx("relative flex items-start gap-3 overflow-hidden border-b border-line py-3 pr-2 pl-4", soft[tone])}>
        <StudyPattern className={cx("left-1/3 opacity-15 dark:hidden transition-transform duration-500 group-hover:scale-110", text[tone])} />
        <span className={cx("relative flex size-10 shrink-0 items-center justify-center rounded-control", solid[tone])}>
          <Icon aria-hidden className="size-5" />
        </span>
        <div className="relative min-w-0 flex-1 self-center">
          <h2 className="flex flex-wrap items-center gap-x-2 text-sm font-semibold break-words">
            {href ? (
              <RowLink href={href} className="font-semibold hover:text-ink!">
                {title}
              </RowLink>
            ) : (
              title
            )}
            {badge}
          </h2>
        </div>
        {menu && (
          <div className="relative">
            <RowMenu label={`Actions for ${name}`} items={menu} />
          </div>
        )}
      </div>
      <div className="flex-1 px-4 py-3 text-sm">
        {detail && <p className="text-muted">{detail}</p>}
        {children}
      </div>
      <dl className="flex divide-x divide-line border-t border-line">
        {facts.map(({ label, value }) => (
          <div key={label} className="flex min-w-0 flex-1 flex-col-reverse px-4 py-2.5">
            <dt className="text-ui text-muted">{label}</dt>
            <dd className="text-base font-semibold tabular-nums">
              {value === undefined ? <Skeleton className="my-1 h-4 w-8" /> : value}
            </dd>
          </div>
        ))}
      </dl>
    </article>
  );
}
