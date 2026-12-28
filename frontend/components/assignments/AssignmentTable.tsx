"use client";

import { FileText, Pencil, Trash2 } from "lucide-react";
import type { ReactNode } from "react";
import { RowIcon } from "@/components/home/HomePanel";
import { CourseCode, PartCell } from "@/components/ui/Cells";
import { type Column, DataTable } from "@/components/ui/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { RowLink } from "@/components/ui/TextLink";
import { useSheet } from "@/hooks/useSheet";
import { isDueWithin, isPastDue } from "@/lib/assignments";
import { cx } from "@/lib/cx";
import { formatDateTime, formatRelative } from "@/lib/format";
import type { Assignment } from "@/lib/types";
import { AssignmentSheet } from "./AssignmentSheet";
import { DeleteAssignment } from "./DeleteAssignment";

// Assignments for teachers and administrators, with the menu to edit and delete them.
export function AssignmentTable({
  rows,
  error,
  onRetry,
  showCourse = true,
  studentCount = () => null,
  empty,
  onChanged,
}: {
  rows: Assignment[] | null;
  error?: string;
  onRetry?: () => void;
  showCourse?: boolean;
  // For "4 of 11 handed in"
  studentCount?: (assignment: Assignment) => number | null;
  empty: ReactNode;
  onChanged: () => void;
}) {
  const editor = useSheet<Assignment>();
  const deleter = useSheet<Assignment>();

  const course: Column<Assignment> = {
    key: "course",
    header: "Course",
    sort: (a) => a.courseCode,
    cell: (a) => (
      <span className="block py-1">
        {a.courseName}
        <span className="block text-ui text-muted">
          {a.termName}
          {a.batchName && `, batch ${a.batchName}`}
        </span>
      </span>
    ),
  };

  return (
    <>
      <DataTable
        label="Assignments"
        rows={rows}
        error={error}
        onRetry={onRetry}
        rowKey={(a) => a.id}
        rowName={(a) => a.title}
        defaultSort={{ key: "due", down: true }}
        columns={[
          {
            key: "title",
            header: "Title",
            sort: (a) => a.title,
            cell: (a) => (
              <span className="flex items-center gap-3 py-1">
                {showCourse ? <CourseCode code={a.courseCode} /> : <RowIcon icon={FileText} tone="orange" />}
                <span className="min-w-0">
                  <RowLink href={`/dashboard/assignments/${a.id}`}>{a.title}</RowLink>
                  <span className="block text-ui font-normal text-muted">
                    {a.weightPercent}% of the result, out of {a.maxMarks}
                  </span>
                </span>
              </span>
            ),
          },
          ...(showCourse ? [course] : []),
          { key: "due", header: "Due", sort: (a) => new Date(a.dueAt).getTime(), cell: (a) => <DueCell assignment={a} /> },
          {
            key: "handed",
            header: "Handed in",
            sort: (a) => a.submissionCount,
            cell: (a) =>
              a.status === "DRAFT" ? (
                <span className="text-muted">Not published</span>
              ) : (
                <PartCell value={a.submissionCount ?? 0} max={studentCount(a)} label={`Handed in for ${a.title}`} />
              ),
          },
          { key: "status", header: "Status", sort: (a) => a.status, cell: (a) => <StatusBadge status={a.status} /> },
        ]}
        actions={(a) => [
          { label: "Edit", icon: Pencil, onSelect: () => editor.show(a) },
          "separator",
          { label: "Delete", icon: Trash2, danger: true, onSelect: () => deleter.show(a) },
        ]}
        empty={empty}
      />
      <AssignmentSheet
        key={editor.id}
        open={editor.open && editor.item !== null}
        assignment={editor.item}
        onClose={editor.close}
        onSaved={onChanged}
      />
      <DeleteAssignment open={deleter.open} assignment={deleter.item} onClose={deleter.close} onDeleted={onChanged} />
    </>
  );
}

function DueCell({ assignment: a }: { assignment: Assignment }) {
  const open = a.status === "PUBLISHED" && !isPastDue(a);

  return (
    <span className="block in-[table]:whitespace-nowrap">
      {formatDateTime(a.dueAt)}
      {open && (
        <span className={cx("block text-ui", isDueWithin(a, 2) ? "text-warn" : "text-muted")}>
          {formatRelative(a.dueAt)}
        </span>
      )}
    </span>
  );
}
