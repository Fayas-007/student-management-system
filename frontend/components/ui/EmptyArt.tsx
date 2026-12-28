"use client";

import { Inbox, type LucideIcon } from "lucide-react";
import { usePathname } from "next/navigation";
import { cx } from "@/lib/cx";
import { isActive, navigation } from "@/lib/navigation";
import { type AreaTone, solid } from "@/lib/tones";

// The picture of an empty list: two blank cards with an icon in front of them.
export function EmptyArt({ icon, tone }: { icon?: LucideIcon; tone?: AreaTone }) {
  const pathname = usePathname();
  const item = navigation.flatMap((group) => group.items).find((entry) => isActive(entry, pathname));
  const Icon = icon ?? item?.icon ?? Inbox;
  const card = "absolute top-1 h-16 w-13 rounded-control border border-line-strong bg-surface";

  return (
    <span aria-hidden className="relative mb-4 flex h-20 w-28 animate-rise items-center justify-center">
      <span className={cx(card, "left-3 -rotate-12")} />
      <span className={cx(card, "right-3 rotate-12")} />
      <span className={cx("relative flex size-14 items-center justify-center rounded-panel", solid[tone ?? item?.tone ?? "teal"])}>
        <Icon className="size-7" />
      </span>
    </span>
  );
}
