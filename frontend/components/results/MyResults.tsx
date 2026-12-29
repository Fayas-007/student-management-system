"use client";

import { Badge } from "@/components/ui/Badge";
import { CourseCell, CourseCode } from "@/components/ui/Cells";
import { DataTable } from "@/components/ui/DataTable";
import { Depth } from "@/components/ui/Depth";
import { PageHeader, Panel } from "@/components/ui/PageHeader";
import { Ring } from "@/components/ui/Ring";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/States";
import { useLoad } from "@/hooks/useLoad";
import { read } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { count, examKinds } from "@/lib/labels";
import type { MyResults as Results } from "@/lib/types";

const loadResults = () => read<Results>("/api/results/mine");

export function MyResults() {
  const { data, error, reload } = useLoad(loadResults, "Your results could not be loaded.");

  return (
    <>
      <PageHeader title="Results" description="The final results of your subjects, and your marks in exams and quizzes." />

      {!data && error && (
        <Panel>
          <ErrorState title="Your results could not be loaded" message={error} onRetry={reload} />
        </Panel>
      )}
      {!data && !error && (
        <div role="status" aria-label="Loading" className="space-y-6">
          <Skeleton className="h-72 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      )}
      {data && (
        <div className="space-y-8">
          <div className="grid gap-6 @4xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
            <Depth
              as="section"
              aria-labelledby="gpa"
              className="@container relative flex overflow-hidden animate-rise items-center rounded-panel bg-deep p-8 text-on-deep max-sm:p-6"
            >
              <div className="relative flex items-center gap-10 max-sm:w-full max-sm:flex-col max-sm:gap-5 max-sm:text-center">
                <div className="tilt">
                  <Ring onCover size={224} max={4} parts={[{ value: data.gpa ?? 0, tone: "violet" }]}>
                    {data.gpa === null ? (
                      <span className="text-xl font-semibold">Not yet</span>
                    ) : (
                      <>
                        <span className="text-6xl leading-none font-bold tracking-tight tabular-nums">{data.gpa.toFixed(2)}</span>
                        <span className="mt-2 text-sm">out of 4.00</span>
                      </>
                    )}
                  </Ring>
                </div>
                <div className="min-w-0">
                  <h2 id="gpa" className="text-3xl font-semibold">
                    Your GPA
                  </h2>
                  <p className="mt-2 max-w-xs text-sm leading-6">
                    {data.gpa === null
                      ? "Your GPA appears when your first result is published."
                      : `From ${count(data.results.length, "result")} and ${count(data.gpaCredits, "credit")}.`}
                    {data.results.some((r) => !r.countsInGpa) && " A repeated subject counts once, with your best result."}
                  </p>
                </div>
              </div>
            </Depth>
            <Panel title="Your subjects compared">
              {data.results.length === 0 ? (
                <p className="p-5 text-sm text-muted">Each subject gets a bar here when its result is published.</p>
              ) : (
                <ul className="space-y-2 p-4 text-ui">
                  {data.results.map((r) => (
                    <li key={r.offeringId} className="flex items-center gap-3">
                      <CourseCode code={r.courseCode} />
                      <span aria-hidden className="h-2.5 flex-1 overflow-hidden rounded-control bg-wash">
                        <span
                          className="block h-full origin-left animate-grow rounded-control bg-accent"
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
            <h2 className="mb-3 text-base font-semibold">Final results of your subjects</h2>
            <DataTable
              label="Final results"
              rows={data.results}
              rowKey={(r) => r.offeringId}
              rowName={(r) => r.courseName}
              columns={[
                {
                  key: "course",
                  header: "Subject",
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
                  You get a notification when a teacher publishes the results of a subject.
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
                  { key: "course", header: "Subject", sort: (e) => e.courseCode, cell: (e) => e.courseName },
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
