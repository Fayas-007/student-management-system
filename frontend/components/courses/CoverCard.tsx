import Link from "next/link";
import type { ReactNode } from "react";
import { StudyPattern } from "@/components/ui/StudyPattern";
import { cx } from "@/lib/cx";
import { toneOf, cover } from "@/lib/tones";

// A course as a card, with a cover in the colour of the course.
export function CoverCard({
  href,
  code,
  corner,
  title,
  detail,
  children,
}: {
  href: string;
  code: string;
  // The text on the right of the cover, usually the term
  corner: string;
  title: string;
  detail: string;
  // The line at the bottom
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className="group flex h-full flex-col overflow-hidden rounded-panel border border-line bg-surface transition-[transform,box-shadow] duration-200 hover:-translate-y-1 hover:shadow-lift"
    >
      <span
        className={cx(
          "relative flex h-20 items-end justify-between gap-3 overflow-hidden px-4 py-3 text-white",
          cover[toneOf(code)]
        )}
      >
        <StudyPattern className="left-1/4 text-white/12 dark:text-white/5 transition-transform duration-500 group-hover:scale-110" />
        <span className="relative text-base font-semibold">{code}</span>
        <span className="relative text-ui">{corner}</span>
      </span>
      <span className="flex-1 px-4 py-3">
        <span className="block font-medium break-words group-hover:text-accent">{title}</span>
        <span className="mt-0.5 block text-ui text-muted">{detail}</span>
      </span>
      <span className="flex min-h-11 items-center justify-between gap-3 border-t border-line px-4 py-2 text-ui">
        {children}
      </span>
    </Link>
  );
}
