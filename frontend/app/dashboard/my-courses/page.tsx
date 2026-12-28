"use client";

import { CourseCard } from "@/components/courses/CourseCard";
import { PageHeader, Panel } from "@/components/ui/PageHeader";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/States";
import { useLoad } from "@/hooks/useLoad";
import { read } from "@/lib/api";
import { isCurrent } from "@/lib/courses";
import { count } from "@/lib/labels";
import type { Assignment, MyCourse } from "@/lib/types";

async function loadMine() {
  const [courses, assignments] = await Promise.all([
    read<MyCourse[]>("/api/offerings/mine"),
    read<Assignment[]>("/api/assignments"),
  ]);
  return { courses, assignments };
}

export default function MyCoursesPage() {
  const { data, error, reload } = useLoad(loadMine);

  // A repeated course has one entry for each time, but its credits count once.
  const credits = new Map(data?.courses.map((c) => [c.offering.courseId, c.offering.credits ?? 0]));
  const total = [...credits.values()].reduce((sum, n) => sum + n, 0);

  const groups = [
    { title: "Now", courses: data?.courses.filter(isCurrent) ?? [] },
    { title: "Finished", courses: data?.courses.filter((c) => !isCurrent(c)) ?? [] },
  ].filter((g) => g.courses.length > 0);

  return (
    <>
      <PageHeader
        title="My courses"
        count={data ? credits.size : undefined}
        description={data && credits.size > 0 ? `${count(total, "credit")} together` : undefined}
      />
      {!data && error && (
        <Panel>
          <ErrorState title="Your courses could not be loaded" message={error} onRetry={reload} />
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
          <EmptyState title="You are not in a course yet">
            The institute puts you in your batch and courses. You do not have to do anything.
          </EmptyState>
        </Panel>
      )}
      <div className="space-y-8">
        {groups.map((group, i) => (
          <section key={group.title}>
            <h2 className="mb-3 text-base font-semibold">{group.title}</h2>
            <div data-cascade className="grid grid-cols-1 gap-4 @lg:grid-cols-2 @4xl:grid-cols-3">
              {group.courses.map((c) => (
                <CourseCard key={c.offering.id} course={c} assignments={data?.assignments ?? []} first={i === 0} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}
