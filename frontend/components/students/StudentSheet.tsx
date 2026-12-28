"use client";

import { Mail, MapPin, Phone, Cake, Layers, type LucideIcon } from "lucide-react";
import { type ReactNode, useCallback } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Modal";
import { CourseCell } from "@/components/ui/Cells";
import { ShowMore, useShowMore } from "@/components/ui/ShowMore";
import { ErrorState, Skeleton } from "@/components/ui/States";
import { TextLink } from "@/components/ui/TextLink";
import { useLoad } from "@/hooks/useLoad";
import { useRole } from "@/hooks/useRole";
import { read } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { fullName } from "@/lib/labels";
import type { Enrollment, Student } from "@/lib/types";

// Everything about one student, beside the list. Teachers see only the courses that they teach.
export function StudentSheet({
  studentId,
  open,
  onClose,
  onMove,
}: {
  studentId: number;
  open: boolean;
  onClose: () => void;
  // Shows a "Move to batch" button
  onMove?: () => void;
}) {
  const admin = useRole() === "ADMIN";
  const { data, error, reload } = useLoad(
    useCallback(async () => {
      const [student, enrollments] = await Promise.all([
        read<Student>(`/api/students/${studentId}`),
        read<{ items: Enrollment[] }>(`/api/enrollments?page=0&size=100&studentId=${studentId}`),
      ]);
      const courses = enrollments.items.sort((a, b) => b.termStartDate.localeCompare(a.termStartDate));
      return { student, courses };
    }, [studentId])
  );
  const courses = useShowMore(data?.courses ?? []);

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Student details"
      footer={
        onMove && (
          <Button onClick={onMove}>
            <Layers aria-hidden className="size-4" />
            Move to batch
          </Button>
        )
      }
    >
      {!data && error && <ErrorState title="This student could not be loaded" message={error} onRetry={reload} />}
      {!data && !error && (
        <div role="status" aria-label="Loading" className="space-y-4">
          <Skeleton className="h-14 w-2/3" />
          <Skeleton className="h-40 w-full rounded-panel" />
        </div>
      )}
      {data && (
        <>
          <div className="flex items-center gap-4">
            <Avatar name={fullName(data.student)} className="size-14 text-base" />
            <div className="min-w-0">
              <h3 className="text-base font-semibold break-words">{fullName(data.student)}</h3>
              <p className="text-sm text-muted">Added {formatDate(data.student.createdAt)}</p>
            </div>
          </div>

          <dl className="divide-y divide-line rounded-panel border border-line text-sm">
            <Fact icon={Mail} label="Email">
              <TextLink href={`mailto:${data.student.email}`}>{data.student.email}</TextLink>
            </Fact>
            <Fact icon={Phone} label="Phone">
              {data.student.phone}
            </Fact>
            <Fact icon={Layers} label="Batch" missing="No batch">
              {data.student.batchId &&
                (admin ? (
                  <TextLink href={`/dashboard/batches/${data.student.batchId}`}>{data.student.batchName}</TextLink>
                ) : (
                  data.student.batchName
                ))}
            </Fact>
            <Fact icon={Cake} label="Date of birth">
              {data.student.dateOfBirth && formatDate(data.student.dateOfBirth)}
            </Fact>
            <Fact icon={MapPin} label="Address">
              {data.student.address}
            </Fact>
          </dl>

          <section>
            <h3 className="mb-2 text-sm font-semibold">
              {admin ? "Courses" : "In your courses"}{" "}
              <span className="font-normal text-muted">{data.courses.length}</span>
            </h3>
            {data.courses.length === 0 ? (
              <p className="rounded-panel border border-line px-4 py-6 text-sm text-muted">
                Not enrolled in a course yet.
              </p>
            ) : (
              <ul className="divide-y divide-line rounded-panel border border-line text-sm">
                {courses.visible.map((e) => (
                  <li key={e.id} className="flex items-center justify-between gap-4 px-4 py-1.5">
                    <CourseCell
                      code={e.courseCode}
                      name={e.courseName}
                      detail={e.termName}
                      href={`/dashboard/offerings/${e.offeringId}`}
                    />
                    {e.grade ? <Badge tone="ok">{e.grade}</Badge> : <span className="text-ui text-muted">No grade yet</span>}
                  </li>
                ))}
              </ul>
            )}
            <ShowMore {...courses.more} className="mt-3" />
          </section>
        </>
      )}
    </Sheet>
  );
}

function Fact({
  icon: Icon,
  label,
  missing = "Not set",
  children,
}: {
  icon: LucideIcon;
  label: string;
  missing?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-start gap-3 px-4 py-2.5">
      <Icon aria-hidden className="mt-0.5 size-4 shrink-0 text-accent" />
      <dt className="w-24 shrink-0 text-muted">{label}</dt>
      <dd className="min-w-0 flex-1 break-words">{children || <span className="text-muted">{missing}</span>}</dd>
    </div>
  );
}
