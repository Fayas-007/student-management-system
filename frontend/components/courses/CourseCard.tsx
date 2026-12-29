import { Badge } from "@/components/ui/Badge";
import { byDueDate, isToDo } from "@/lib/assignments";
import { formatRelative } from "@/lib/format";
import type { Assignment, MyCourse } from "@/lib/types";
import { CoverCard } from "./CoverCard";

// One course of a student, with the next thing to hand in.
export function CourseCard({
  course,
  assignments,
  first,
}: {
  course: MyCourse;
  assignments: Assignment[];
  first?: boolean;
}) {
  const { offering: o, grade } = course;
  const next = assignments.filter((a) => a.offeringId === o.id && isToDo(a)).sort(byDueDate)[0];

  return (
    <CoverCard
      href={`/dashboard/my-subjects/${o.id}`}
      code={o.courseCode}
      corner={o.termName}
      title={o.courseName}
      first={first}
      detail={o.teacherName ?? "No teacher yet"}
    >
      {grade ? (
        <>
          <span className="text-muted">Grade</span>
          <Badge tone="ok">{grade}</Badge>
        </>
      ) : next ? (
        <>
          <span className="min-w-0 truncate">{next.title}</span>
          <span className="shrink-0 text-muted">{formatRelative(next.dueAt)}</span>
        </>
      ) : (
        <span className="text-muted">Nothing to hand in</span>
      )}
    </CoverCard>
  );
}
