import type { ReactNode } from "react";

// Facts about one thing, as "label, value" rows. Empty values show "Not set".
export function Details({ items }: { items: [label: string, value: ReactNode][] }) {
  return (
    <dl className="divide-y divide-line px-4 text-sm">
      {items.map(([label, value]) => (
        <div key={label} className="flex gap-4 py-2.5">
          <dt className="w-28 shrink-0 text-muted">{label}</dt>
          <dd className="min-w-0 flex-1 break-words">{value || <span className="text-muted">Not set</span>}</dd>
        </div>
      ))}
    </dl>
  );
}
