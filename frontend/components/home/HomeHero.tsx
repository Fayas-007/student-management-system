"use client";

import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { StudyPattern } from "@/components/ui/StudyPattern";
import { cx } from "@/lib/cx";
import { formatDate, splitDateTime, today } from "@/lib/format";
import { type AreaTone, tile } from "@/lib/tones";

export type QuickAction = { href: string; label: string; icon: LucideIcon; tone: AreaTone };

const weekday = new Intl.DateTimeFormat("en", { weekday: "long", timeZone: "Asia/Colombo" });

// By the clock of the institute
function greeting() {
  const hour = Number(splitDateTime(new Date().toISOString()).clock.slice(0, 2));
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

// The top of the home pages: a greeting, what matters now, and four things to do next.
export function HomeHero({
  name,
  actions,
  children,
}: {
  name?: string;
  actions: QuickAction[];
  children: ReactNode;
}) {
  return (
    <section className="relative mb-6 animate-rise overflow-hidden rounded-panel bg-deep text-on-deep max-md:mb-4">
      <StudyPattern moving className="text-white/10 dark:text-white/6" />
      <div className="relative grid items-center gap-x-8 gap-y-5 p-6 max-md:p-4 lg:grid-cols-[minmax(0,1fr)_auto]">
        <div className="min-w-0">
          <p className="text-sm text-on-deep-muted">
            {weekday.format(new Date())}, {formatDate(today())}
          </p>
          <h1 className="mt-1 text-2xl font-semibold break-words">{name ? `${greeting()}, ${name}` : greeting()}</h1>
          <div className="mt-2 max-w-lg text-sm text-on-deep-muted">{children}</div>
        </div>
        <ul aria-label="Quick actions" className="grid grid-cols-4 gap-3 max-md:gap-2">
          {actions.map(({ href, label, icon: Icon, tone }) => (
            <li key={href + label}>
              <Link
                href={href}
                className="group flex h-full w-28 flex-col items-center gap-2 rounded-panel bg-surface px-2 py-3 text-center text-ui font-medium text-ink outline-offset-2 transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-lift focus-visible:outline-white max-md:w-auto max-md:px-1 max-md:text-xs"
              >
                <span
                  className={cx(
                    "flex size-10 items-center justify-center rounded-control transition-transform duration-200 group-hover:scale-110",
                    tile[tone]
                  )}
                >
                  <Icon aria-hidden className="size-5" />
                </span>
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
