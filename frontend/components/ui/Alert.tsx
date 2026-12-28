import type { ReactNode } from "react";
import { cx } from "@/lib/cx";

const tones = {
  danger: "bg-danger-soft text-danger",
  warn: "bg-warn-soft text-warn",
  ok: "bg-ok-soft text-ok",
  info: "bg-accent-soft text-accent",
};

// A message inside a form or page. Use a toast for "Saved" and similar.
export function Alert({
  tone = "danger",
  children,
}: {
  tone?: keyof typeof tones;
  children: ReactNode;
}) {
  return (
    <div
      role={tone === "danger" ? "alert" : "status"}
      className={cx("rounded-control px-3 py-2.5 text-ui", tones[tone])}
    >
      {children}
    </div>
  );
}
