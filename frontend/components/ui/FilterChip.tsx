"use client";

import { Check, ChevronDown } from "lucide-react";
import { cx } from "@/lib/cx";
import { Menu } from "./Menu";

// One filter above a list: "Role", or "Role: Teacher" when it is on. "" means no filter.
export function FilterChip({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
}) {
  const selected = options.find((o) => o.value === value);

  return (
    <Menu
      label={label}
      align="start"
      items={[{ value: "", label: "All" }, ...options].map((option) => ({
        label: option.label,
        icon: option.value === value ? Check : undefined,
        onSelect: () => onChange(option.value),
      }))}
      trigger={(props) => (
        <button
          type="button"
          {...props}
          className={cx(
            "inline-flex h-9 items-center gap-1.5 rounded-control border px-3 text-sm transition-colors max-md:h-10",
            selected
              ? "border-accent bg-accent-soft font-medium text-accent"
              : "border-line-strong bg-surface text-ink hover:bg-wash"
          )}
        >
          {selected ? `${label}: ${selected.label}` : label}
          <ChevronDown aria-hidden className="size-4 transition-[translate] duration-200 [button:hover>&]:translate-y-0.5" />
        </button>
      )}
    />
  );
}
