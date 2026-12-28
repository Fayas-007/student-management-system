import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { cx } from "@/lib/cx";
import { CountUp } from "./CountUp";
import { Skeleton } from "./States";

export type Figure = {
  label: string;
  // Nothing while loading
  value?: number | string | null;
  // The list behind the number
  href: string;
};

// The numbers on a home page, in one band. The first one matters most, so it is in gold.
export function Figures({ label, items, failed }: { label: string; items: Figure[]; failed?: boolean }) {
  const [first, ...others] = items;

  return (
    <section
      aria-label={label}
      className="@container relative mb-6 overflow-hidden rounded-panel bg-deep text-on-deep max-md:mb-4"
    >
      <div className="relative grid @3xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <FigureLink
          item={first}
          failed={failed}
          className="bg-gold px-6 py-5 text-on-gold hover:bg-gold-hover @3xl:curve-right @3xl:[--in:3.5rem] @3xl:[--turn:62%]"
          size="text-5xl"
        />
        <div className="grid grid-cols-3 @3xl:pl-4">
          {others.map((item) => (
            <FigureLink key={item.label} item={item} failed={failed} className="px-3 py-5 hover:text-gold @lg:px-4 @3xl:px-6" size="text-3xl" />
          ))}
        </div>
      </div>
    </section>
  );
}

function FigureLink({
  item: { label, value, href },
  failed,
  className,
  size,
}: {
  item: Figure;
  failed?: boolean;
  className: string;
  size: string;
}) {
  let shown: ReactNode = value ?? "Unknown";
  if ((value === undefined || value === null) && !failed) shown = <Skeleton className="my-1 h-7 w-12 opacity-30" />;
  else if (typeof value === "number") shown = <CountUp value={value} />;

  return (
    <Link href={href} className={cx("group flex min-w-0 flex-col transition-colors @3xl:justify-center focus-visible:-outline-offset-4 focus-visible:outline-current", className)}>
      <span className={cx("origin-left leading-none font-bold tracking-tight tabular-nums transition-[scale] duration-200 group-hover:scale-112", size)}>{shown}</span>
      <span className="mt-2 flex items-center gap-1.5 text-ui font-medium @lg:text-sm">
        {label}
        <ArrowRight aria-hidden className="size-4 -translate-x-2 opacity-0 transition-[translate,opacity] duration-200 group-hover:translate-x-0 group-hover:opacity-100 @max-3xl:hidden" />
      </span>
    </Link>
  );
}
