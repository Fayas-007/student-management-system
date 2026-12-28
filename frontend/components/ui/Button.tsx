import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cx } from "@/lib/cx";
import { Spinner } from "./Spinner";

type Variant = "primary" | "secondary" | "quiet" | "danger";

// The colour under the mouse, "before:", comes in from the left.
const variants: Record<Variant, string> = {
  primary: "bg-accent text-on-accent before:bg-accent-hover",
  secondary: "border border-line-strong bg-surface text-ink before:bg-wash hover:border-subtle",
  quiet: "text-ink before:bg-wash",
  danger: "bg-danger text-on-accent before:bg-danger-hover",
};

function buttonClass(variant: Variant, className?: string) {
  return cx(
    "inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-control px-3.5 text-sm font-medium whitespace-nowrap max-md:h-10",
    "relative isolate overflow-hidden transition-[scale,border-color] active:not-disabled:scale-97",
    "before:absolute before:inset-0 before:-z-10 before:origin-left before:scale-x-0 before:transition-[scale] before:duration-250 not-disabled:hover:before:scale-x-100",
    "[&_svg]:transition-[scale,rotate] [&_svg]:duration-250 not-disabled:hover:[&_svg]:scale-115 not-disabled:hover:[&_.lucide-plus]:rotate-90",
    "disabled:cursor-not-allowed disabled:opacity-55",
    variants[variant],
    className
  );
}

export function Button({
  variant = "secondary",
  loading = false,
  disabled,
  className,
  children,
  ...props
}: ComponentProps<"button"> & { variant?: Variant; loading?: boolean }) {
  return (
    <button
      type="button"
      {...props}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClass(variant, className)}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
}

export function ButtonLink({
  variant = "secondary",
  className,
  ...props
}: ComponentProps<typeof Link> & { variant?: Variant }) {
  return <Link {...props} className={buttonClass(variant, className)} />;
}

// A button that shows only an icon. The label is read out and shown as a tooltip.
export function IconButton({
  label,
  className,
  children,
  ...props
}: Omit<ComponentProps<"button">, "aria-label" | "title"> & { label: string; children: ReactNode }) {
  return (
    <button
      type="button"
      {...props}
      aria-label={label}
      title={label}
      className={cx(
        "inline-flex size-9 shrink-0 items-center justify-center rounded-control text-muted transition-colors hover:bg-wash hover:text-ink max-md:size-10",
        "[&_svg]:transition-[scale] [&_svg]:duration-200 not-disabled:hover:[&_svg]:scale-115 not-disabled:active:[&_svg]:scale-90",
        "disabled:cursor-not-allowed disabled:opacity-55 [&_svg]:size-4.5",
        className
      )}
    >
      {children}
    </button>
  );
}
