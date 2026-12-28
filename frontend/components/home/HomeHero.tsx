"use client";

import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Photo } from "@/components/ui/Photo";
import { cx } from "@/lib/cx";
import { formatDate, splitDateTime, today } from "@/lib/format";
import type { PhotoName } from "@/lib/photos";
import { type AreaTone, tile } from "@/lib/tones";

export type QuickAction = { href: string; label: string; icon: LucideIcon; tone: AreaTone };

const weekday = new Intl.DateTimeFormat("en", { weekday: "long", timeZone: "Asia/Colombo" });

// By the clock of the institute
function greeting() {
  const hour = Number(splitDateTime(new Date().toISOString()).clock.slice(0, 2));
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

// The top of the home pages: a greeting, what matters now, four things to do next, and a photo.
export function HomeHero({
  name,
  photo,
  actions,
  children,
}: {
  name?: string;
  photo: PhotoName;
  actions: QuickAction[];
  children: ReactNode;
}) {
  return (
    <section className="@container relative mb-6 animate-rise overflow-hidden rounded-panel bg-deep text-on-deep max-md:mb-4">
      <Photo name={photo} className="w-2/5 @xl:w-1/2 @4xl:w-3/5" />
      <div className="relative p-4 @xl:p-6">
        <div className="max-w-[62%] @xl:max-w-[55%] @4xl:max-w-[45%]">
          <p className="text-sm text-on-deep-muted">
            {weekday.format(new Date())}, {formatDate(today())}
          </p>
          <h1 className="mt-1 text-2xl font-semibold break-words">{name ? `${greeting()}, ${name}` : greeting()}</h1>
          <div className="mt-2 text-sm text-on-deep-muted">{children}</div>
        </div>
        <ul
          aria-label="Quick actions"
          className="mt-5 grid max-w-2xl grid-cols-2 gap-2 @md:grid-cols-4 @xl:mt-7 @xl:gap-3"
        >
          {actions.map(({ href, label, icon: Icon, tone }) => (
            <li key={href + label}>
              <Link
                href={href}
                className="group flex h-full items-center gap-2.5 rounded-panel bg-surface p-2 text-ui font-medium text-ink outline-offset-2 transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-lift focus-visible:outline-white @md:flex-col @md:gap-2 @md:px-1 @md:py-3 @md:text-center @3xl:flex-row @3xl:gap-3 @3xl:p-2.5 @3xl:text-left"
              >
                <span
                  className={cx(
                    "flex size-10 shrink-0 items-center justify-center rounded-control transition-transform duration-200 group-hover:scale-110",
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
