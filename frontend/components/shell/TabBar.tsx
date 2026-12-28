"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/lib/cx";
import { isActive, navigationFor } from "@/lib/navigation";
import { tabTile } from "@/lib/tones";

// The bar at the bottom of a student's phone.
export function TabBar() {
  const pathname = usePathname();
  const items = navigationFor("STUDENT").flatMap((group) => group.items.filter((item) => item.tab));

  return (
    <nav
      aria-label="Shortcuts"
      className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface dark:bg-paper pb-[env(safe-area-inset-bottom)] md:hidden"
    >
      <ul className="flex">
        {items.map((item) => {
          const active = isActive(item, pathname);
          const Icon = item.icon;

          return (
            <li key={item.href} className="flex-1">
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cx(
                  "flex h-14 flex-col items-center justify-center gap-0.5 text-xs focus-visible:-outline-offset-2",
                  active ? "font-semibold text-ink" : "text-muted"
                )}
              >
                <span
                  className={cx(
                    "flex h-7 w-12 items-center justify-center rounded-full transition-colors",
                    active && tabTile[item.tone]
                  )}
                >
                  <Icon aria-hidden className="size-5" />
                </span>
                {item.tab}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
