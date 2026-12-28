"use client";

import type { LucideIcon } from "lucide-react";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { cx } from "@/lib/cx";
import { isActive, navigation } from "@/lib/navigation";
import { type PhotoName, subjectPhoto } from "@/lib/photos";
import { type AreaTone, cover, soft, solid, text, tile, toneOf } from "@/lib/tones";
import { Photo } from "./Photo";
import { StudyPattern } from "./StudyPattern";

// The coloured band at the top of every page, in the colour of the area. It reaches the
// edges of the content area, so the negative margins match the padding in AppShell. The
// icon and the colour are the ones in the menu.
export function PageHeader({
  title,
  count,
  badge,
  description,
  actions,
  code,
  photo,
  tone,
  icon,
}: {
  title: string;
  count?: number;
  badge?: ReactNode;
  description?: ReactNode;
  // One primary button at most, and none together with "code".
  actions?: ReactNode;
  // For a page about one course: a strong cover in the colour of the course
  code?: string;
  // For a page to read, not to work in
  photo?: PhotoName;
  // For a page that is not in the menu, or that has a colour of its own
  tone?: AreaTone;
  icon?: LucideIcon;
}) {
  const pathname = usePathname();
  const item = navigation.flatMap((group) => group.items).find((entry) => isActive(entry, pathname));
  const Icon = icon ?? item?.icon;
  const area = code ? toneOf(code) : (tone ?? item?.tone ?? "teal");

  return (
    <div
      className={cx(
        "relative -mx-6 -mt-6 mb-6 overflow-hidden border-b border-line max-md:-mx-4 max-md:-mt-4 max-md:mb-4",
        code ? cx(cover[area], "text-white") : cx(soft[area], "text-ink")
      )}
    >
      {code || photo ? (
        <Photo name={photo ?? subjectPhoto(title)} className="w-1/2 max-xl:opacity-45" />
      ) : (
        <StudyPattern moving className={cx("opacity-15 dark:hidden", text[area])} />
      )}
      <div className="relative flex min-h-24 flex-wrap items-center justify-between gap-x-6 gap-y-3 px-6 py-5 max-md:px-4">
        <div className="flex min-w-0 items-center gap-4">
          {Icon && (
            <span
              className={cx(
                "flex size-12 shrink-0 animate-rise items-center justify-center rounded-panel max-md:hidden",
                code ? cx("bg-surface", text[area]) : solid[area]
              )}
            >
              <Icon aria-hidden className="size-6" />
            </span>
          )}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <h1 className="text-2xl font-semibold">{title}</h1>
              {count !== undefined && <span className="text-base">{count}</span>}
              {badge}
            </div>
            {description && <p className="mt-1 max-w-2xl text-sm">{description}</p>}
          </div>
        </div>
        {actions && <div className="flex shrink-0 gap-2 text-ink">{actions}</div>}
      </div>
    </div>
  );
}

export function Panel({
  title,
  icon: Icon,
  tone = "teal",
  action,
  children,
}: {
  title?: string;
  icon?: LucideIcon;
  // The area that the icon is about
  tone?: AreaTone;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="rounded-panel border border-line bg-surface">
      {title && (
        <div className="flex min-h-12 items-center justify-between gap-3 border-b border-line px-4 py-2">
          <h2 className="flex items-center gap-2.5 text-sm font-semibold text-ink">
            {Icon && (
              <span className={cx("flex size-7 shrink-0 items-center justify-center rounded-control", tile[tone])}>
                <Icon aria-hidden className="size-4" />
              </span>
            )}
            {title}
          </h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
