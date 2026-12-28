"use client";

import { Button, ButtonLink } from "@/components/ui/Button";
import { Ring } from "@/components/ui/Ring";
import { setStoredValue, useStoredValue } from "@/hooks/useStoredValue";

export type Step = {
  title: string;
  detail: string;
  done: boolean;
  href?: string;
};

// First steps for a new institute, teacher or student. Every step looks at the real data, so
// it ticks itself. Only the next one shows. It goes away when all is done, or when the user
// hides it.
export function Steps({ title, steps, storageKey }: { title: string; steps: Step[]; storageKey: string }) {
  const hidden = useStoredValue(storageKey) === "hidden";
  const done = steps.filter((s) => s.done).length;
  if (hidden || done === steps.length) return null;

  const next = steps.find((s) => !s.done)!;

  return (
    <section
      aria-label={title}
      className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-panel border border-line bg-surface p-4"
    >
      <Ring size={56} max={steps.length} parts={[{ value: done, tone: "gold" }]}>
        <span className="text-ui font-semibold tabular-nums">
          {done}/{steps.length}
        </span>
      </Ring>
      <div className="min-w-0 flex-1 basis-40">
        <h2 className="text-ui text-muted">{title}, next:</h2>
        <p className="font-semibold">{next.title}</p>
        <p className="text-sm text-muted">{next.detail}</p>
      </div>
      <div className="flex gap-2">
        <Button variant="quiet" onClick={() => setStoredValue(storageKey, "hidden")}>
          Hide
        </Button>
        {next.href && <ButtonLink href={next.href}>Open</ButtonLink>}
      </div>
    </section>
  );
}
