"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cx } from "@/lib/cx";
import { isActive, navigation } from "@/lib/navigation";
import type { PhotoName } from "@/lib/photos";
import { PhotoBand } from "./PhotoBand";

// The top of every page. It reaches the edges of the content area, so the negative margins
// match the padding in AppShell.
export function PageHeader({
  title,
  count,
  badge,
  description,
  actions,
  photo,
}: {
  title: string;
  count?: number;
  badge?: ReactNode;
  description?: ReactNode;
  // One primary button at most
  actions?: ReactNode;
  // Without it, the photo of the page in lib/navigation.ts
  photo?: PhotoName;
}) {
  const pathname = usePathname();
  const item = navigation.flatMap((group) => group.items).find((entry) => isActive(entry, pathname));

  return (
    <PhotoBand
      photo={photo ?? item?.photo ?? "windows"}
      outside="-mx-6 -mt-6 mb-6 border-b border-line max-md:-mx-4 max-md:-mt-4 max-md:mb-4"
      className="px-6 py-6 max-md:px-4 max-md:py-5 @2xl:min-h-44"
    >
      <div className="animate-slide">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h1 className="text-3xl font-bold tracking-tight break-words text-[var(--logo-name)] max-md:text-2xl">{title}</h1>
          {count !== undefined && <span className="text-lg text-muted">{count}</span>}
          {badge}
        </div>
        <span aria-hidden className="mt-2.5 block h-1 w-12 origin-left animate-grow rounded-full bg-gold" />
        {description && <div className="mt-3 max-w-lg text-sm text-pretty text-muted">{description}</div>}
      </div>
      {actions && <div className="mt-4 flex flex-wrap gap-2">{actions}</div>}
    </PhotoBand>
  );
}

export function Panel({
  title,
  action,
  alert,
  children,
}: {
  title?: string;
  action?: ReactNode;
  // How many things in it wait for the user. More than 0 gives it a gold title with a red
  // exclamation mark, so use it only where somebody has to act.
  alert?: number;
  children: ReactNode;
}) {
  return (
    <section data-alert={alert ? "" : undefined} className={cx("rounded-panel border bg-surface", alert ? "border-gold" : "border-line")}>
      {title && (
        <div
          className={cx(
            "flex min-h-12 items-center justify-between gap-3 px-4 py-2",
            alert ? "min-h-14 rounded-t-[calc(var(--radius-panel)-1px)] bg-gold text-on-gold [&_a]:text-on-gold!" : "border-b border-line text-ink"
          )}
        >
          <h2 className={cx("flex items-center gap-3 font-semibold", alert ? "text-lg" : "text-base")}>
            {alert ? (
              <span
                aria-hidden
                className="flex size-8 shrink-0 animate-swing items-center justify-center rounded-full bg-[#b42318] text-xl leading-none font-bold text-white [animation-delay:900ms] [animation-iteration-count:3]"
              >
                !
              </span>
            ) : null}
            <span>
              {title}
              {alert ? ` (${alert})` : null}
            </span>
          </h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
