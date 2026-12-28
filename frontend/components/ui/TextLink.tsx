import Link from "next/link";
import type { ComponentProps } from "react";
import { cx } from "@/lib/cx";

export function TextLink({ className, ...props }: ComponentProps<typeof Link>) {
  return (
    <Link {...props} className={cx("rounded-control font-medium text-accent hover:text-accent-hover hover:underline", className)} />
  );
}

// The name in a table row that opens its page.
export function RowLink({ className, ...props }: ComponentProps<typeof Link>) {
  return (
    <Link
      {...props}
      className={cx(
        "inline-flex items-center rounded-control font-medium text-ink underline-offset-2 hover:text-accent hover:underline max-md:min-h-10",
        className
      )}
    />
  );
}

// "See all", in the corner of a panel. As tall as a finger on phones.
export function MoreLink({ className, ...props }: ComponentProps<typeof Link>) {
  return <TextLink {...props} className={cx("inline-flex items-center text-sm whitespace-nowrap max-md:min-h-10", className)} />;
}
