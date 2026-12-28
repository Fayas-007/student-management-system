import Link from "next/link";
import { cx } from "@/lib/cx";
import { count } from "@/lib/labels";
import type { Batch } from "@/lib/types";

// More do not fit beside each other
const SHOWN = 8;

// How the students are spread over the active batches, with one column for each batch. A
// click filters the list under it. Students with no batch are in gold.
export function BatchColumns({
  batches,
  noBatch,
  chosen,
}: {
  batches: Batch[];
  noBatch: number;
  // The batch in the filter
  chosen: string;
}) {
  const active = batches
    .filter((b) => b.status === "ACTIVE" && b.studentCount > 0)
    .sort((a, b) => b.studentCount - a.studentCount)
    .slice(0, SHOWN)
    .sort((a, b) => a.name.localeCompare(b.name));
  const columns = [
    ...active.map((b) => ({ id: String(b.id), label: b.name, note: b.programCode, value: b.studentCount })),
    ...(noBatch > 0 ? [{ id: "none", label: "No batch", note: null, value: noBatch }] : []),
  ];
  if (columns.length < 2) return null;

  const highest = Math.max(...columns.map((c) => c.value));

  return (
    <section
      aria-label="Students by batch"
      className="relative mb-6 flex animate-rise flex-wrap items-end justify-between gap-x-10 gap-y-5 overflow-hidden rounded-panel bg-deep p-6 text-on-deep max-md:mb-4 max-md:p-4"
    >
      <div className="relative max-w-sm self-center">
        <h2 className="text-2xl font-bold tracking-tight text-balance">
          {noBatch > 0 ? `${count(noBatch, "student has", "students have")} no batch` : "Every student has a batch"}
        </h2>
        <p className="mt-1.5 text-sm text-on-deep-muted">
          {noBatch > 0 ? "Choose them in the list and move them together." : "Choose a column to see who is in it."}
        </p>
      </div>
      <ul className="relative flex flex-1 basis-72 justify-end gap-2 max-md:justify-start">
        {columns.map((c) => (
          <li key={c.id} className="min-w-0 max-w-20 flex-1">
            <Link
              href={chosen === c.id ? "/dashboard/students" : `/dashboard/students?batch=${c.id}`}
              aria-label={`${c.id === "none" ? "No batch" : `Batch ${c.label} ${c.note ?? ""}`}, ${count(c.value, "student")}`}
              aria-current={chosen === c.id ? "true" : undefined}
              className={cx(
                "group flex h-36 flex-col justify-end rounded-control p-1 text-center transition-[opacity,color] hover:text-gold focus-visible:outline-white",
                chosen && chosen !== c.id && "opacity-50"
              )}
            >
              <span className="text-sm font-semibold tabular-nums">{c.value}</span>
              <span
                className={cx("mx-auto mt-1 w-7 max-w-full origin-bottom animate-grow-up rounded-t-control transition-[scale] duration-200 group-hover:scale-x-120 group-hover:scale-y-112", c.id === "none" ? "bg-gold" : "bg-[#5fd4c4]")}
                style={{ height: `${Math.max(4, (c.value / highest) * 68)}px` }}
              />
              <span className="mt-1.5 truncate text-xs font-medium">{c.label}</span>
              <span className="min-h-4 truncate text-xs text-on-deep-muted">{c.note}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
