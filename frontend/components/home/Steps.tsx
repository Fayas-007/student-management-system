"use client";

import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Ring } from "@/components/ui/Ring";
import { setStoredValue, useStoredValue } from "@/hooks/useStoredValue";
import { cx } from "@/lib/cx";

export type Step = {
  title: string;
  // Shown until the step is done
  detail: string;
  done: boolean;
  href?: string;
};

// First steps for a new institute, teacher or student. Every step looks at the real data, so
// it ticks itself. The list goes away when all is done, or when the user hides it.
export function Steps({ title, steps, storageKey }: { title: string; steps: Step[]; storageKey: string }) {
  const hidden = useStoredValue(storageKey) === "hidden";
  const done = steps.filter((s) => s.done).length;
  if (hidden || done === steps.length) return null;

  const next = steps.findIndex((s) => !s.done);

  return (
    <section aria-label={title} className="overflow-hidden rounded-panel border border-line bg-surface">
      <div className="flex items-center gap-4 border-b border-line p-4">
        <Ring size={56} max={steps.length} parts={[{ value: done, tone: "teal" }]}>
          <span className="text-ui font-semibold tabular-nums">
            {done}/{steps.length}
          </span>
        </Ring>
        <div className="min-w-0 flex-1">
          <h2 className="text-base font-semibold">{title}</h2>
          <p className="text-sm text-muted">
            {done} of {steps.length} done. Next: {steps[next].title.toLowerCase()}.
          </p>
        </div>
        <Button variant="quiet" onClick={() => setStoredValue(storageKey, "hidden")}>
          Hide
        </Button>
      </div>
      <ol className="grid gap-x-4 p-2 @xl:grid-cols-2">
        {steps.map((step, i) => {
          const content = (
            <>
              <span
                aria-hidden
                className={cx(
                  "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums",
                  step.done
                    ? "bg-ok-soft text-ok"
                    : i === next
                      ? "bg-accent text-on-accent"
                      : "border border-line-strong text-muted"
                )}
              >
                {step.done ? <Check className="size-4" /> : i + 1}
              </span>
              <span className="min-w-0 flex-1">
                <span className={cx("block text-sm", step.done ? "text-muted" : "font-medium")}>
                  {step.title}
                  {step.done && <span className="sr-only">, done</span>}
                </span>
                {!step.done && <span className="block text-ui text-muted">{step.detail}</span>}
              </span>
              {step.href && !step.done && (
                <ArrowRight
                  aria-hidden
                  className="size-4 shrink-0 text-muted transition-transform group-hover:translate-x-1 group-hover:text-accent"
                />
              )}
            </>
          );
          const box = "group flex min-h-12 items-center gap-3 rounded-control px-2 py-2";

          return (
            <li key={step.title}>
              {step.href && !step.done ? (
                <Link href={step.href} className={cx(box, "transition-colors hover:bg-wash", i === next && "bg-accent-soft")}>
                  {content}
                </Link>
              ) : (
                <div className={cx(box, i === next && "bg-accent-soft")}>{content}</div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
