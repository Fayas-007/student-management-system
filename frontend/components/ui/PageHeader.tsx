"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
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

export function Panel({ title, action, children }: { title?: string; action?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-panel border border-line bg-surface">
      {title && (
        <div className="flex min-h-12 items-center justify-between gap-3 border-b border-line px-4 py-2">
          <h2 className="text-base font-semibold text-ink">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
