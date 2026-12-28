import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { cx } from "@/lib/cx";
import { type AreaTone, tile } from "@/lib/tones";
import { CountUp } from "./CountUp";
import { Progress } from "./Progress";
import { Skeleton } from "./States";

export type Stat = {
  icon: LucideIcon;
  // The area that the number is about
  tone?: AreaTone;
  label: string;
  // Nothing while loading
  value?: number | string | null;
  // A short line under the number
  detail?: string | null;
  // A bar under the number, for a part of a whole
  part?: { value: number; max: number } | null;
  // Opens the list behind the number
  href?: string;
  // Amber when the number is not 0: somebody has to do something
  warn?: boolean;
};

// The numbers above a list, usually four.
export function Stats({ label = "Summary", items, failed }: { label?: string; items: Stat[]; failed?: boolean }) {
  return (
    <ul aria-label={label} className="mb-6 grid grid-cols-2 gap-4 max-md:mb-4 max-md:gap-3 @4xl:grid-cols-4">
      {items.map((item, i) => (
        <li key={item.label} className="min-w-0 animate-rise" style={{ animationDelay: `${i * 50}ms` }}>
          <Tile item={item} failed={failed} />
        </li>
      ))}
    </ul>
  );
}

function Tile({ item, failed }: { item: Stat; failed?: boolean }) {
  const { icon: Icon, tone = "teal", label, value, detail, part, href, warn } = item;
  const alert = warn && Boolean(value);
  const box = "flex h-full items-start gap-3 rounded-panel border border-line bg-surface p-4 max-sm:gap-2.5 max-sm:p-3";

  const content = (
    <>
      <span
        className={cx(
          "flex size-10 shrink-0 items-center justify-center rounded-control max-sm:size-8",
          alert ? "bg-warn-soft text-warn" : tile[tone]
        )}
      >
        <Icon aria-hidden className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-ui text-muted">{label}</span>
        {(value === undefined || value === null) && !failed ? (
          <Skeleton className="mt-1.5 h-6 w-12" />
        ) : (
          <span className={cx("block text-2xl font-semibold tabular-nums", alert && "text-warn")}>
            {typeof value === "number" ? <CountUp value={value} /> : (value ?? "Unknown")}
          </span>
        )}
        {part && part.max > 0 && <Progress {...part} label={label} className="mt-1.5" />}
        {detail && <span className="mt-1 block text-ui text-muted">{detail}</span>}
      </span>
    </>
  );

  return href ? (
    <Link href={href} className={cx(box, "transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-accent hover:shadow-lift")}>
      {content}
    </Link>
  ) : (
    <div className={box}>{content}</div>
  );
}
