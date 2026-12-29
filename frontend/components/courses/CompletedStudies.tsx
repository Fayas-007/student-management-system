import { ChevronDown, GraduationCap } from "lucide-react";
import type { ReactNode } from "react";
import { count } from "@/lib/labels";
import type { ProgramGroup } from "@/lib/studies";
import type { MyCourse, PastStudy } from "@/lib/types";
import { newestFirst, PastRows } from "./ProgramCourses";

// Whole studies that are over: programs completed here, and degrees, diplomas and exams from
// other institutes. Large cards, so that they do not look like past subjects.
export function CompletedStudies({ programs, past }: { programs: ProgramGroup<MyCourse>[]; past: PastStudy[] }) {
  if (programs.length + past.length === 0) return null;

  // The newest first. Without a year last.
  const before = past.toSorted((a, b) => (b.finishedYear ?? 0) - (a.finishedYear ?? 0));

  return (
    <section>
      <div className="mb-3 flex flex-wrap items-baseline gap-x-3">
        <h2 className="text-2xl font-bold tracking-tight">Completed studies</h2>
        <p className="text-sm text-muted">Degrees, diplomas and exams that you completed before</p>
      </div>
      <ul className="grid grid-cols-1 items-start gap-4 @2xl:grid-cols-2 @5xl:grid-cols-3">
        {programs.map(({ curriculum, items }) => {
          const { program } = curriculum!;

          return (
            <Study key={`program-${program.programId}`} title={program.title} name={program.programName} detail={["At this institute", program.batchName && `batch ${program.batchName}`]}>
              {items.length > 0 && (
                <details className="group/subjects border-t border-line text-sm">
                  <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between px-5 font-medium text-accent -outline-offset-2 [&::-webkit-details-marker]:hidden">
                    Show its {count(items.length, "subject")}
                    <ChevronDown aria-hidden className="size-4 transition-transform group-open/subjects:rotate-180" />
                  </summary>
                  <ul className="divide-y divide-line border-t border-line">
                    <PastRows courses={items.toSorted(newestFirst)} />
                  </ul>
                </details>
              )}
            </Study>
          );
        })}
        {before.map((p) => (
          <Study key={p.id} title={p.title} name={p.name} detail={[p.institute, p.finishedYear && `completed in ${p.finishedYear}`]} />
        ))}
      </ul>
    </section>
  );
}

function Study({ title, name, detail, children }: { title: string | null; name: string | null; detail: (string | number | null)[]; children?: ReactNode }) {
  const line = detail.filter(Boolean).join(", ");

  return (
    <li className="overflow-hidden rounded-panel border border-line bg-surface">
      <div className="flex gap-4 p-5">
        <GraduationCap aria-hidden strokeWidth={1.5} className="size-9 shrink-0 text-accent" />
        <div className="min-w-0">
          {title && <p className="text-sm font-medium text-accent">{title}</p>}
          <h3 className="text-lg leading-snug font-semibold break-words">{name}</h3>
          {line && <p className="mt-1 text-sm break-words text-muted">{line.charAt(0).toUpperCase() + line.slice(1)}</p>}
        </div>
      </div>
      {children}
    </li>
  );
}
