"use client";

import { Award, ChartColumn } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { CourseCell, CourseCode } from "@/components/ui/Cells";
import { DataTable } from "@/components/ui/DataTable";
import { PageHeader, Panel } from "@/components/ui/PageHeader";
import { Ring } from "@/components/ui/Ring";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/States";
import { useLoad } from "@/hooks/useLoad";
import { read } from "@/lib/api";
import { cx } from "@/lib/cx";
import { formatDate } from "@/lib/format";
import { count, examKinds } from "@/lib/labels";
import { active, toneOf } from "@/lib/tones";
import type { MyResults as Results } from "@/lib/types";

const loadResults = () => read<Results>("/api/results/mine");

export function MyResults() {
  const { data, error, reload } = useLoad(loadResults, "Your results could not be loaded.");

  return (
    <>
      <PageHeader title="Results" photo="cap" description="Your published results, and your marks in exams and quizzes." />

      {!data && error && (
        <Panel>
          <ErrorState title="Your results could not be loaded" message={error} onRetry={reload} />
        </Panel>
      )}
      {!data && !error && (
        <div role="status" aria-label="Loading" className="space-y-6">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      )}
      {data && (
        <div className="space-y-8">
          <div className="grid items-stretch gap-6 @3xl:grid-cols-2">
            <Panel title="GPA" icon={Award} tone="violet">
              <div className="flex items-center gap-6 p-5 max-sm:gap-4">
                <Ring size={136} max={4} parts={[{ value: data.gpa ?? 0, tone: "violet" }]}>
                  {data.gpa === null ? (
                    <span className="text-sm text-muted">Not yet</span>
                  ) : (
                    <>
                      <span className="text-2xl font-semibold tabular-nums">{data.gpa.toFixed(2)}</span>
                      <span className="text-xs text-muted">out of 4.00</span>
                    </>
                  )}
                </Ring>
                <p className="min-w-0 text-sm text-muted">
                  {data.gpa === null
                    ? "Your GPA appears when your first result is published."
                    : `From ${count(data.results.length, "result")} and ${count(data.gpaCredits, "credit")}.`}
                  {data.results.some((r) => !r.countsInGpa) && " A repeated course counts once, with your best result."}
                </p>
              </div>
            </Panel>
            <Panel title="Your courses compared" icon={ChartColumn} tone="blue">
              {data.results.length === 0 ? (
                <p className="p-5 text-sm text-muted">Each course gets a bar here when its result is published.</p>
              ) : (
                <ul className="space-y-3 p-5 text-sm">
                  {data.results.map((r) => (
                    <li key={r.offeringId} className="flex items-center gap-3">
                      <CourseCode code={r.courseCode} />
                      <span aria-hidden className="h-4 flex-1 overflow-hidden rounded-control bg-wash">
                        <span
                          className={cx("block h-full origin-left animate-grow rounded-control", active[toneOf(r.courseCode)])}
                          style={{ width: `${Math.min(100, r.totalPercent)}%` }}
                        />
                      </span>
                      <span className="w-14 shrink-0 text-right font-semibold tabular-nums">{r.totalPercent}%</span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          </div>

          <section>
            <h2 className="mb-3 text-base font-semibold">Final results</h2>
            <DataTable
              label="Final results"
              rows={data.results}
              rowKey={(r) => r.offeringId}
              rowName={(r) => r.courseName}
              columns={[
                {
                  key: "course",
                  header: "Course",
                  sort: (r) => r.courseCode,
                  cell: (r) => (
                    <CourseCell
                      code={r.courseCode}
                      name={r.courseName}
                      detail={!r.countsInGpa && "Not counted in the GPA"}
                    />
                  ),
                },
                { key: "term", header: "Term", sort: (r) => r.termName, cell: (r) => r.termName },
                { key: "credits", header: "Credits", number: true, cell: (r) => r.credits },
                { key: "total", header: "Total", number: true, sort: (r) => r.totalPercent, cell: (r) => `${r.totalPercent}%` },
                {
                  key: "grade",
                  header: "Grade",
                  sort: (r) => r.gradePoints,
                  cell: (r) => <Badge tone={r.gradePoints > 0 ? "ok" : "danger"}>{r.grade}</Badge>,
                },
                { key: "points", header: "Points", number: true, sort: (r) => r.gradePoints, cell: (r) => r.gradePoints.toFixed(2) },
              ]}
              empty={
                <EmptyState title="No results yet">
                  You get a notification when a teacher publishes the results of a course.
                </EmptyState>
              }
            />
          </section>

          {data.exams.length > 0 && (
            <section>
              <h2 className="mb-3 text-base font-semibold">Exams and quizzes</h2>
              <DataTable
                label="Exams and quizzes"
                rows={data.exams}
                rowKey={(e) => e.id}
                rowName={(e) => e.title}
                defaultSort={{ key: "date", down: true }}
                columns={[
                  {
                    key: "title",
                    header: "Exam",
                    sort: (e) => e.title,
                    cell: (e) => (
                      <CourseCell code={e.courseCode} name={e.title} detail={examKinds[e.kind]} />
                    ),
                  },
                  { key: "course", header: "Course", sort: (e) => e.courseCode, cell: (e) => e.courseName },
                  {
                    key: "date",
                    header: "Date",
                    sort: (e) => e.heldOn,
                    cell: (e) => (e.heldOn ? formatDate(e.heldOn) : <span className="text-muted">Not set</span>),
                  },
                  { key: "weight", header: "Weight", number: true, cell: (e) => `${e.weightPercent}%` },
                  {
                    key: "marks",
                    header: "Marks",
                    number: true,
                    cell: (e) => (e.marks === null ? <span className="text-muted">Not marked yet</span> : `${e.marks} / ${e.maxMarks}`),
                  },
                  { key: "remarks", header: "Remarks", cell: (e) => e.remarks ?? "" },
                ]}
                empty={null}
              />
            </section>
          )}
        </div>
      )}
    </>
  );
}
