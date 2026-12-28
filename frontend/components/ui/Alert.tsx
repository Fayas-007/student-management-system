"use client";

import { CircleAlert, CircleCheck, Info, type LucideIcon, TriangleAlert } from "lucide-react";
import { type ReactNode, useEffect, useRef } from "react";
import { cx } from "@/lib/cx";

const tones: Record<"danger" | "warn" | "ok" | "info", { icon: LucideIcon; box: string }> = {
  danger: { icon: CircleAlert, box: "border-danger/40 bg-danger-soft text-danger" },
  warn: { icon: TriangleAlert, box: "border-warn/40 bg-warn-soft text-warn" },
  ok: { icon: CircleCheck, box: "border-ok/40 bg-ok-soft text-ok" },
  info: { icon: Info, box: "border-accent/40 bg-accent-soft text-accent" },
};

// A message inside a form or page. Use a toast for "Saved" and similar.
export function Alert({
  tone = "danger",
  children,
}: {
  tone?: keyof typeof tones;
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const { icon: Icon, box: colours } = tones[tone];

  // In a long form the message can be below the part that is on screen.
  useEffect(() => {
    if (tone === "danger" && box.current?.closest("dialog")) box.current.scrollIntoView({ block: "nearest" });
  }, [tone]);

  return (
    <div
      ref={box}
      role={tone === "danger" ? "alert" : "status"}
      className={cx("flex items-start gap-2.5 rounded-control border px-3 py-2.5 text-sm font-medium", colours)}
    >
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0 flex-1 break-words">{children}</div>
    </div>
  );
}
