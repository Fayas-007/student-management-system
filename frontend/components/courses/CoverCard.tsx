import Link from "next/link";
import type { ReactNode } from "react";
import { CourseCode } from "@/components/ui/Cells";
import { Depth } from "@/components/ui/Depth";
import { Photo } from "@/components/ui/Photo";
import { subjectPhoto } from "@/lib/photos";

// A course as a card: a clear photo of its subject, and under it the code, term and name.
export function CoverCard({
  href,
  code,
  corner,
  title,
  detail,
  first,
  children,
}: {
  href: string;
  code: string;
  // Next to the code, usually the term
  corner: string;
  title: string;
  detail: string;
  // At the top of the page: the photo loads at once
  first?: boolean;
  // The line at the bottom
  children: ReactNode;
}) {
  return (
    <Depth className="h-full">
      <Link
        href={href}
        className="group lean flex h-full flex-col overflow-hidden rounded-panel border border-line bg-surface hover:-translate-y-1 hover:shadow-lift"
      >
        <span className="block h-36 overflow-hidden">
          <Photo lazy={!first} name={subjectPhoto(title)} className="size-full transition-[scale] duration-500 group-hover:scale-105" />
        </span>
        <span className="flex-1 px-4 pt-3 pb-4">
          <span className="flex items-center gap-3 text-ui text-muted">
            <CourseCode code={code} />
            <span className="min-w-0">{corner}</span>
          </span>
          <span className="mt-3 block text-base font-semibold break-words group-hover:text-accent">{title}</span>
          <span className="mt-0.5 block text-ui text-muted">{detail}</span>
        </span>
        <span className="flex min-h-11 items-center justify-between gap-3 border-t border-line px-4 py-2 text-ui">
          {children}
        </span>
      </Link>
    </Depth>
  );
}
