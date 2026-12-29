"use client";

import { CompletedStudies } from "@/components/courses/CompletedStudies";
import { ProgramCourses } from "@/components/courses/ProgramCourses";
import { PageHeader, Panel } from "@/components/ui/PageHeader";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/States";
import { useLoad } from "@/hooks/useLoad";
import { read } from "@/lib/api";
import { cx } from "@/lib/cx";
import { withoutLeftovers } from "@/lib/courses";
import { groupByProgram, loadCurricula } from "@/lib/studies";
import type { Assignment, MyCourse, Student } from "@/lib/types";

async function loadMine() {
  const [courses, assignments, { student, curricula }] = await Promise.all([
    read<MyCourse[]>("/api/offerings/mine"),
    read<Assignment[]>("/api/assignments"),
    read<Student>("/api/students/me").then(async (student) => ({ student, curricula: await loadCurricula(student) })),
  ]);
  return { courses: withoutLeftovers(courses), assignments, curricula, past: student.pastStudies ?? [] };
}

export default function MyCoursesPage() {
  const { data, error, reload } = useLoad(loadMine);

  const programs = data
    ? groupByProgram(data.curricula, data.courses, (c) => ({ courseId: c.offering.courseId, batchId: c.offering.batchId }))
    : [];
  const isCompleted = (g: (typeof programs)[number]) => g.curriculum?.program.finished ?? false;
  const current = programs.filter((g) => !isCompleted(g));
  const following = current.filter((g) => g.curriculum).length;

  return (
    <>
      <PageHeader
        title="My subjects"
        description={following > 1 ? "Your programs, with the subjects that belong to each one." : "Your program, with all the subjects that belong to it."}
      />
      {!data && error && (
        <Panel>
          <ErrorState title="Your subjects could not be loaded" message={error} onRetry={reload} />
        </Panel>
      )}
      {!data && !error && (
        <div role="status" aria-label="Loading" className="grid grid-cols-1 gap-4 @lg:grid-cols-2 @4xl:grid-cols-3">
          <Skeleton className="h-72" />
          <Skeleton className="h-72" />
          <Skeleton className="h-72" />
        </div>
      )}
      {data?.courses.length === 0 && (
        <Panel>
          <EmptyState title="You are not in a subject yet">
            The institute puts you in your batch and subjects. You do not have to do anything.
          </EmptyState>
        </Panel>
      )}
      {data && (
        <div className={cx("space-y-8", data.courses.length === 0 && "pt-8")}>
          {data.courses.length > 0 && current.map(({ curriculum, items }, i) => (
            <ProgramCourses
              key={curriculum?.program.programId ?? "others"}
              curriculum={curriculum}
              courses={items}
              assignments={data.assignments}
              first={i === 0}
              only={current.length === 1}
            />
          ))}
          <CompletedStudies programs={programs.filter(isCompleted)} past={data.past} />
        </div>
      )}
    </>
  );
}
