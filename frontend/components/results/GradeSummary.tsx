import { ChartColumn } from "lucide-react";
import { Panel } from "@/components/ui/PageHeader";
import { count } from "@/lib/labels";
import { groupBy, sum } from "@/lib/stats";
import type { OfferingResults } from "@/lib/types";

// How the course did: the average, the best and the lowest total, and a bar for each grade.
export function GradeSummary({ results }: { results: OfferingResults }) {
  const graded = results.rows.filter((r) => r.totalPercent !== null && r.grade);
  if (graded.length === 0) return null;

  const totals = graded.map((r) => r.totalPercent!);
  const average = Math.round((sum(totals, (t) => t) / totals.length) * 10) / 10;
  const grades = [...groupBy(graded, (r) => r.grade!)].sort(
    ([, a], [, b]) => Math.max(...b.map((r) => r.totalPercent!)) - Math.max(...a.map((r) => r.totalPercent!))
  );
  const most = Math.max(...grades.map(([, rows]) => rows.length));

  return (
    <div className="mb-6">
      <Panel title="How the course did" icon={ChartColumn} tone="violet">
        <div className="grid gap-x-8 gap-y-5 p-4 @2xl:grid-cols-[14rem_minmax(0,1fr)]">
          <dl className="grid grid-cols-3 gap-3 @2xl:grid-cols-1">
            {[
              ["Average", `${average}%`],
              ["Highest", `${Math.max(...totals)}%`],
              ["Lowest", `${Math.min(...totals)}%`],
            ].map(([label, value]) => (
              <div key={label} className="flex flex-col-reverse @2xl:flex-row @2xl:items-baseline @2xl:justify-between">
                <dt className="text-sm text-muted">{label}</dt>
                <dd className="text-xl font-semibold tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          <ul aria-label="Students for each grade" className="space-y-2 text-sm">
            {grades.map(([grade, rows]) => (
              <li key={grade} className="flex items-center gap-3">
                <span className="w-7 shrink-0 font-semibold">{grade}</span>
                <span aria-hidden className="h-4 flex-1 overflow-hidden rounded-control bg-wash">
                  <span className="block h-full origin-left animate-grow rounded-control bg-violet" style={{ width: `${(rows.length / most) * 100}%` }} />
                </span>
                <span className="w-20 shrink-0 text-right text-muted tabular-nums">{count(rows.length, "student")}</span>
              </li>
            ))}
          </ul>
        </div>
      </Panel>
    </div>
  );
}
