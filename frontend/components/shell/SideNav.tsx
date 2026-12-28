"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef } from "react";
import type { MenuCounts } from "@/hooks/useMenuCounts";
import { cx } from "@/lib/cx";
import { isActive, navigationFor, type Role } from "@/lib/navigation";
import { active as activeTile, menuTile } from "@/lib/tones";

// The list of pages, used in the sidebar and in the phone menu.
export function SideNav({
  role,
  counts,
  rail = false,
  onNavigate,
}: {
  role: Role;
  counts: MenuCounts;
  // Icons only
  rail?: boolean;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const nav = useRef<HTMLElement>(null);
  const marker = useRef<HTMLSpanElement>(null);

  // The background of the open page slides from the old item to the new one.
  useLayoutEffect(() => {
    const link = nav.current?.querySelector<HTMLElement>("[aria-current=page]");
    const box = marker.current!;

    box.style.opacity = link ? "1" : "0";
    if (!link) return;
    box.style.transform = `translateY(${link.offsetTop}px)`;
    box.style.height = `${link.offsetHeight}px`;
    link.scrollIntoView({ block: "nearest" });
  }, [pathname, rail, role]);

  return (
    <nav ref={nav} aria-label="Main" className="relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-3 py-3">
      <span
        ref={marker}
        aria-hidden
        className="absolute inset-x-3 top-0 rounded-control bg-wash opacity-0 transition-transform duration-200 before:absolute before:inset-y-2 before:left-0 before:w-1 before:rounded-full before:bg-gold"
      />
      {navigationFor(role).map((group, i) => (
        <div key={group.label ?? i} className={i === 0 ? undefined : rail ? "mt-2 border-t border-line pt-2" : "mt-4"}>
          {group.label && !rail && <p className="mb-1 px-3 text-xs font-medium text-muted">{group.label}</p>}
          <ul className="space-y-0.5">
            {group.items.map((item) => {
              const active = isActive(item, pathname);
              const Icon = item.icon;
              const waiting = counts[item.href];
              const number = waiting?.value ? waiting : null;
              const shown = number && (number.value > 99 ? "99+" : number.value);
              // It begins with the text on the screen, for people who speak to click.
              const spoken = number ? `${item.label} ${shown} ${number.about}` : item.label;

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? "page" : undefined}
                    aria-label={rail || number ? spoken : undefined}
                    title={rail || number ? spoken : undefined}
                    className={cx(
                      "group relative flex h-10 items-center gap-3 rounded-control text-sm whitespace-nowrap text-ink transition-colors",
                      rail ? "justify-center" : "px-3",
                      active ? "font-semibold" : "hover:bg-wash"
                    )}
                  >
                    <span
                      className={cx(
                        "relative flex size-7 shrink-0 items-center justify-center rounded-control transition-[scale,rotate,background-color,color] duration-200 group-hover:scale-112 group-hover:-rotate-6",
                        active ? activeTile[item.tone] : menuTile[item.tone]
                      )}
                    >
                      <Icon aria-hidden className="size-4" />
                      {rail && number && (
                        <span className="absolute -top-1 -right-1 size-2.5 rounded-full border-2 border-rail bg-warn" />
                      )}
                    </span>
                    {!rail && <span className="min-w-0 flex-1 truncate transition-[translate] duration-200 group-hover:translate-x-1">{item.label}</span>}
                    {!rail && number && (
                      <span
                        aria-hidden
                        className="min-w-6 animate-fade-in rounded-control bg-warn-soft px-1.5 py-0.5 text-center text-xs font-semibold text-warn tabular-nums"
                      >
                        {shown}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}
