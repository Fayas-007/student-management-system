"use client";

import type { ReactNode } from "react";
import { usePageCrumb } from "@/components/shell/Crumbs";
import { Panel } from "./PageHeader";
import { ErrorState, Skeleton } from "./States";

// The frame of a page about one thing: what to show while it loads and when it fails.
export function DetailPage<T>({
  what,
  state,
  name,
  children,
}: {
  // For the error, for example "batch"
  what: string;
  state: { data: T | null; error: string; reload: () => void };
  // Shown in the breadcrumbs
  name: (data: T) => string;
  children: (data: T) => ReactNode;
}) {
  const { data, error, reload } = state;
  usePageCrumb(data ? name(data) : undefined);

  if (data) return children(data);

  if (error) {
    return (
      <Panel>
        <ErrorState title={`This ${what} could not be opened`} message={error} onRetry={reload} />
      </Panel>
    );
  }

  return (
    <div role="status" aria-label="Loading">
      <Skeleton className="h-7 w-64" />
      <Skeleton className="mt-3 h-4 w-40" />
      <Skeleton className="mt-8 h-64 w-full rounded-panel" />
    </div>
  );
}

// The main content, with a narrow side panel. On phones the side comes first.
export function WithSide({ side, children }: { side: ReactNode; children: ReactNode }) {
  return (
    <div className="grid items-start gap-6 @min-[60rem]:grid-cols-[minmax(0,1fr)_20rem]">
      <aside className="space-y-6 @min-[60rem]:order-last">{side}</aside>
      <div className="@container min-w-0">{children}</div>
    </div>
  );
}
