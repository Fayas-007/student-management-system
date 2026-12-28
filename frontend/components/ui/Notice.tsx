import type { ReactNode } from "react";

// One line in gold above a list, when somebody has to do something. "action" is a button
// that shows the things it is about.
export function Notice({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-4 flex min-h-13 animate-rise flex-wrap items-center gap-x-4 gap-y-2 rounded-panel border-l-4 border-gold bg-gold-soft py-2 pr-2 pl-4 text-sm font-medium text-ink">
      <span className="mr-auto">{children}</span>
      {action}
    </div>
  );
}
