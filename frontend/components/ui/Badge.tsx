import type { ReactNode } from "react";
import { cx } from "@/lib/cx";
import { type AreaTone, tile } from "@/lib/tones";

export type Tone = "neutral" | "accent" | "warn" | "ok" | "danger";

const tones: Record<Tone | AreaTone, string> = {
  ...tile,
  neutral: "bg-wash text-muted",
  accent: "bg-accent-soft text-accent dark:bg-line dark:text-ink",
  warn: "bg-warn-soft text-warn",
  ok: "bg-ok-soft text-ok",
  danger: "bg-danger-soft text-danger",
};

// Draft: neutral. Published: accent. Due soon, late: warn.
// Graded, passed: ok. Overdue, failed: danger. The colours of the areas are for kinds of
// things, such as the role of a person.
export function Badge({ tone = "neutral", children }: { tone?: Tone | AreaTone; children: ReactNode }) {
  return (
    <span
      className={cx(
        "inline-flex rounded-control px-1.5 py-0.5 text-xs font-medium whitespace-nowrap",
        tones[tone]
      )}
    >
      {children}
    </span>
  );
}
