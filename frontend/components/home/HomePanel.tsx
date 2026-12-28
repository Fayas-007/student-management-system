import { BookOpen, ChevronRight, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Panel } from "@/components/ui/PageHeader";
import { StudyPattern } from "@/components/ui/StudyPattern";
import { MoreLink, TextLink } from "@/components/ui/TextLink";
import { cx } from "@/lib/cx";
import { ErrorState, Skeleton } from "@/components/ui/States";
import { type AreaTone, tile } from "@/lib/tones";

// A list on a home page: a title, a few rows, and what to show when there are none.
export function HomePanel<T>({
  title,
  icon,
  tone,
  action,
  state,
  limit = 6,
  empty,
  rowKey,
  children,
}: {
  title: string;
  icon?: LucideIcon;
  tone?: AreaTone;
  action?: ReactNode;
  state: { data: T[] | null; error: string; reload: () => void };
  limit?: number;
  empty: ReactNode;
  rowKey: (row: T) => string | number;
  // Draws one row, usually a HomeRow
  children: (row: T) => ReactNode;
}) {
  const { data, error, reload } = state;

  return (
    <Panel title={title} icon={icon} tone={tone} action={action}>
      {!data && error && <ErrorState title="This list could not be loaded" message={error} onRetry={reload} />}
      {!data && !error && (
        <div role="status" aria-label="Loading" className="space-y-4 p-4">
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-4 w-3/5" />
        </div>
      )}
      {data?.length === 0 && <div className="px-4 py-6 text-sm text-muted">{empty}</div>}
      {data && data.length > 0 && (
        <ul className="divide-y divide-line">
          {data.slice(0, limit).map((row) => (
            <li key={rowKey(row)}>{children(row)}</li>
          ))}
        </ul>
      )}
      {data && data.length > limit && (
        <p className="border-t border-line px-4 py-3 text-ui text-muted">and {data.length - limit} more</p>
      )}
    </Panel>
  );
}

// The whole row is a link.
export function HomeRow({
  href,
  start,
  title,
  detail,
  end,
}: {
  href: string;
  // For example an <Avatar>
  start?: ReactNode;
  title: string;
  detail?: ReactNode;
  end?: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="group flex min-h-15 items-center justify-between gap-3 px-4 py-2.5 text-sm -outline-offset-2 transition-colors hover:bg-paper"
    >
      {start}
      {/* A long end, such as a date with a time, goes under the title where there is no room. */}
      <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-0.5">
        <span className="min-w-0 flex-1 basis-32">
          <span className="block font-medium break-words group-hover:text-accent">{title}</span>
          {detail && <span className="block text-ui break-words text-muted">{detail}</span>}
        </span>
        {end && <span className="text-right text-ui max-sm:text-left">{end}</span>}
      </span>
      <ChevronRight
        aria-hidden
        className="size-4 shrink-0 -translate-x-1 text-muted opacity-0 transition-[transform,opacity] group-hover:translate-x-0 group-hover:opacity-100 max-md:hidden"
      />
    </Link>
  );
}

// The icon at the start of a row. Amber when somebody has to do something.
export function RowIcon({
  icon: Icon,
  warn = false,
  tone = "slate",
}: {
  icon: LucideIcon;
  warn?: boolean;
  tone?: AreaTone;
}) {
  return (
    <span
      className={cx(
        "flex size-9 shrink-0 items-center justify-center rounded-control",
        warn ? "bg-warn-soft text-warn" : tile[tone]
      )}
    >
      <Icon aria-hidden className="size-4.5" />
    </span>
  );
}

// Cards under a heading, for example the courses of the user.
export function HomeSection<T>({
  title,
  href,
  state: { data, error, reload },
  limit,
  rowKey,
  empty,
  children,
}: {
  title: string;
  // The page with the whole list
  href: string;
  state: { data: T[] | null; error: string; reload: () => void };
  limit: number;
  rowKey: (row: T) => string | number;
  empty: { title: string; text: string; icon?: LucideIcon; href?: string; link?: string };
  children: (row: T) => ReactNode;
}) {
  const Icon = empty.icon ?? BookOpen;

  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-base font-semibold">{title}</h2>
        <MoreLink href={href}>See all</MoreLink>
      </div>
      {!data && error && (
        <Panel>
          <ErrorState title={`${title} could not be loaded`} message={error} onRetry={reload} />
        </Panel>
      )}
      {!data && !error && (
        <div role="status" aria-label="Loading" className="grid grid-cols-1 gap-4 @lg:grid-cols-2">
          <Skeleton className="h-44 rounded-panel" />
          <Skeleton className="h-44 rounded-panel" />
        </div>
      )}
      {data?.length === 0 && (
        <div className="relative flex items-center gap-4 overflow-hidden rounded-panel border border-dashed border-line-strong bg-surface p-5">
          <StudyPattern className="left-1/2 text-accent/10 dark:hidden" />
          <span className="relative flex size-12 shrink-0 items-center justify-center rounded-panel bg-accent-soft text-accent dark:bg-wash dark:text-muted">
            <Icon aria-hidden className="size-6" />
          </span>
          <div className="relative min-w-0 text-sm">
            <p className="font-medium">{empty.title}</p>
            <p className="mt-0.5 max-w-md text-muted">{empty.text}</p>
            {empty.href && (
              <TextLink href={empty.href} className="mt-1 inline-flex items-center max-md:min-h-10">
                {empty.link}
              </TextLink>
            )}
          </div>
        </div>
      )}
      {data && data.length > 0 && (
        <ul className="grid grid-cols-1 gap-4 @lg:grid-cols-2">
          {data.slice(0, limit).map((row) => (
            <li key={rowKey(row)}>{children(row)}</li>
          ))}
        </ul>
      )}
    </section>
  );
}
