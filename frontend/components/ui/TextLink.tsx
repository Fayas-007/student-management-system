import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { ComponentProps } from "react";
import { cx } from "@/lib/cx";

export function TextLink({ className, ...props }: ComponentProps<typeof Link>) {
  return (
    <Link {...props} className={cx("draw-line font-medium text-accent hover:text-accent-hover", className)} />
  );
}

// The name in a table row that opens its page.
export function RowLink({ className, children, ...props }: ComponentProps<typeof Link>) {
  return (
    <Link {...props} className={cx("group/link inline-flex items-center font-medium text-ink max-md:min-h-10", className)}>
      <span className="draw-line min-w-0 group-hover/link:text-accent">{children}</span>
    </Link>
  );
}

// "See all", in the corner of a panel. As tall as a finger on phones.
export function MoreLink({ className, children, ...props }: ComponentProps<typeof Link>) {
  return (
    <TextLink {...props} className={cx("group inline-flex items-center gap-1.5 text-sm whitespace-nowrap max-md:min-h-10", className)}>
      {children}
      <ArrowRight aria-hidden className="size-4 transition-[translate] duration-200 group-hover:translate-x-1" />
    </TextLink>
  );
}
