"use client";

import { CourseCard } from "@/components/courses/CourseCard";
import { PageHeader, Panel } from "@/components/ui/PageHeader";
import { Progress } from "@/components/ui/Progress";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/States";
import { useLoad } from "@/hooks/useLoad";
import { read } from "@/lib/api";
import { isCurrent } from "@/lib/courses";
import { count } from "@/lib/labels";
import { type Curriculum, groupByProgram, loadCurricula, programDetail } from "@/lib/studies";
import type { Assignment, MyCourse, Student } from "@/lib/types";

async function loadMine() {
  const [courses, assignments, curricula] = await Promise.all([
    read<MyCourse[]>("/api/offerings/mine"),
    read<Assignment[]>("/api/assignments"),
    read<Student>("/api/students/me").then(loadCurricula),
  ]);
  return { courses, assignments, curricula };
}

export default function MyCoursesPage() {
  const { data, error, reload } = useLoad(loadMine);

  // A repeated course has one entry for each time, but its credits count once.
  const credits = new Map(data?.courses.map((c) => [c.offering.courseId, c.offering.credits ?? 0]));
  const total = [...credits.values()].reduce((sum, n) => sum + n, 0);

  const programs = data
    ? groupByProgram(data.curricula, data.courses, (c) => ({ courseId: c.offering.courseId, batchId: c.offering.batchId }))
    : [];

  return (
    <>
      <PageHeader
        title="My subjects"
        count={data ? credits.size : undefined}
        description={data && credits.size > 0 ? `${count(total, "credit")} together` : undefined}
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
      <div className="space-y-10">
        {data && data.courses.length > 0 && programs.map(({ curriculum, items }, i) => (
          <section key={curriculum?.program.programId ?? "others"}>
            {(curriculum || programs.length > 1) && <ProgramHeading curriculum={curriculum} courses={items} />}
            <Subjects title="Now" courses={items.filter(isCurrent)} assignments={data.assignments} first={i === 0} />
            <Subjects title="Finished" courses={items.filter((c) => !isCurrent(c))} assignments={data.assignments} />
          </section>
        ))}
      </div>
    </>
  );
}

// The name of the program, and how many of its subjects have a grade
function ProgramHeading({ curriculum, courses }: { curriculum: Curriculum | null; courses: MyCourse[] }) {
  if (!curriculum) return <h2 className="mb-5 text-2xl font-bold tracking-tight">Other subjects</h2>;

  const { program, courses: all } = curriculum;
  const graded = new Set(courses.filter((c) => c.grade).map((c) => c.offering.courseId));
  const done = all.filter((c) => graded.has(c.courseId)).length;

  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-x-8 gap-y-3 border-b border-line pb-4">
      <div className="min-w-0">
        <h2 className="text-2xl font-bold tracking-tight break-words">{program.programName}</h2>
        <p className="mt-0.5 text-sm text-muted">{programDetail(program)}</p>
      </div>
      {all.length > 0 && (
        <div className="w-64 max-w-full text-sm">
          <p>
            <span className="font-semibold">{done}</span> <span className="text-muted">of {count(all.length, "subject")} finished</span>
          </p>
          <Progress value={done} max={all.length} label={`Finished subjects of ${program.programName}`} className="mt-1.5" />
        </div>
      )}
    </div>
  );
}

function Subjects({ title, courses, assignments, first }: { title: string; courses: MyCourse[]; assignments: Assignment[]; first?: boolean }) {
  if (courses.length === 0) return null;

  return (
    <div className="mb-8 last:mb-0">
      <h3 className="mb-3 text-base font-semibold">{title}</h3>
      <div data-cascade className="grid grid-cols-1 gap-4 @lg:grid-cols-2 @4xl:grid-cols-3">
        {courses.map((c) => (
          <CourseCard key={c.offering.id} course={c} assignments={assignments} first={first} />
        ))}
      </div>
    </div>
  );
}
