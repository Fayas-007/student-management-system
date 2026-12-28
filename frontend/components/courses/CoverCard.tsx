import Link from "next/link";
import type { ReactNode } from "react";
import { Photo } from "@/components/ui/Photo";
import { cx } from "@/lib/cx";
import { subjectPhoto } from "@/lib/photos";
import { toneOf, cover } from "@/lib/tones";

// A course as a card, with a cover in the colour of the course and a photo of its subject.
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
  // The second line on the cover, usually the term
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
          "relative flex h-28 flex-col justify-end overflow-hidden px-4 py-3 text-white",
          cover[toneOf(code)]
        )}
      >
        <Photo name={subjectPhoto(title)} className="transition-transform duration-500 group-hover:scale-105" />
        <span className="relative max-w-[42%] text-base font-semibold break-words">{code}</span>
        <span className="relative max-w-[42%] text-ui">{corner}</span>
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
