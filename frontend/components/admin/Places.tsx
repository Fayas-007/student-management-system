import { cx } from "@/lib/cx";
import { count } from "@/lib/labels";

const SEATS = 40;

// The places in all open courses, drawn as the seats of a lecture hall.
export function Places({ taken, places, courses }: { taken: number; places: number; courses: number }) {
  if (places === 0) return null;

  // A few students already show as one seat
  const filled = taken === 0 ? 0 : Math.max(1, Math.min(SEATS, Math.round((taken / places) * SEATS)));

  return (
    <section
      aria-label="Places in open subjects"
      className="mb-6 flex animate-rise flex-wrap items-center gap-x-12 gap-y-5 rounded-panel border border-line bg-surface p-6 max-md:mb-4 max-md:p-4"
    >
      <p>
        <span className="block text-5xl leading-none font-bold tracking-tight tabular-nums">{Math.max(0, places - taken)}</span>
        <span className="mt-2 block text-sm font-medium">free places in {count(courses, "open subject")}</span>
        <span className="block text-ui text-muted">
          {taken} of {places} are taken
        </span>
      </p>
      <div aria-hidden className="grid flex-1 basis-72 grid-cols-20 gap-x-1.5 gap-y-2.5">
        {Array.from({ length: SEATS }, (_, i) => (
          <span
            key={i}
            className={cx("h-7 max-w-10 origin-bottom animate-fade-in rounded-t-lg transition-[scale] duration-200 hover:scale-y-135 has-[+:hover]:scale-y-118 [:hover+&]:scale-y-118 rounded-b-xs border-b-4", i < filled ? "border-gold bg-accent" : "border-line-strong bg-wash")}
            style={{ animationDelay: `${i * 15}ms` }}
          />
        ))}
      </div>
    </section>
  );
}
