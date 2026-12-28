"use client";

import { ReactNode, useEffect, useRef } from "react";
import { cx } from "@/lib/cx";

type Props = {
  checked: boolean;
  onChange: (checked: boolean) => void;
  // Some, but not all, of a group is ticked.
  mixed?: boolean;
  disabled?: boolean;
} & ({ children: ReactNode; label?: never } | { label: string; children?: never });

// Pass children for a visible label, or `label` when only the box should show.
export function Checkbox({ checked, onChange, mixed = false, disabled, label, children }: Props) {
  const ref = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (ref.current) ref.current.indeterminate = mixed;
  }, [mixed]);

  return (
    <label
      className={cx(
        "inline-flex items-center gap-2.5 text-sm max-md:min-h-10",
        !children && "size-9 justify-center max-md:size-10",
        disabled ? "cursor-not-allowed text-muted" : "cursor-pointer"
      )}
    >
      <input
        ref={ref}
        type="checkbox"
        checked={checked}
        disabled={disabled}
        aria-label={label}
        onChange={(e) => onChange(e.target.checked)}
        className="size-4 shrink-0 cursor-[inherit] accent-accent"
      />
      {children}
    </label>
  );
}
