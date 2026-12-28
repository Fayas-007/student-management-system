import type { ReactNode } from "react";

// The parts under the greeting: they come up one after the other. On wide screens the
// calendar and the news stay in a column on the right.
export function HomeLayout({ stats, main, side }: { stats: ReactNode; main: ReactNode; side: ReactNode }) {
  return (
    <>
      <div className="animate-rise" style={{ animationDelay: "60ms" }}>
        {stats}
      </div>
      <div className="grid items-start gap-6 @min-[60rem]:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="@container min-w-0 animate-rise space-y-6" style={{ animationDelay: "120ms" }}>
          {main}
        </div>
        <aside className="grid min-w-0 animate-rise items-start gap-6 @2xl:@max-[60rem]:grid-cols-2" style={{ animationDelay: "180ms" }}>
          {side}
        </aside>
      </div>
    </>
  );
}
