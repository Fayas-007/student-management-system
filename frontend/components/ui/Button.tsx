import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cx } from "@/lib/cx";
import { Spinner } from "./Spinner";

type Variant = "primary" | "secondary" | "quiet" | "danger";

const variants: Record<Variant, string> = {
  primary: "bg-accent text-on-accent hover:bg-accent-hover",
  secondary: "border border-line-strong bg-surface text-ink hover:bg-wash",
  quiet: "text-ink hover:bg-wash",
  danger: "bg-danger text-on-accent hover:bg-danger-hover",
};

function buttonClass(variant: Variant, className?: string) {
  return cx(
    "inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-control px-3.5 text-sm font-medium whitespace-nowrap transition-colors max-md:h-10",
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
        "disabled:cursor-not-allowed disabled:opacity-55 [&_svg]:size-4.5",
        className
      )}
    >
      {children}
    </button>
  );
}
