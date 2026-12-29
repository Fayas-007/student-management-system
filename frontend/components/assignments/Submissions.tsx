"use client";

import { GraduationCap } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { PersonCell } from "@/components/ui/Cells";
import { DataTable } from "@/components/ui/DataTable";
import { Progress } from "@/components/ui/Progress";
import { EmptyState } from "@/components/ui/States";
import { useSheet } from "@/hooks/useSheet";
import { formatDateTime } from "@/lib/format";
import { count } from "@/lib/labels";
import { sum } from "@/lib/stats";
import type { StudentSubmission, SubmissionInfo } from "@/lib/types";
import { MarkingSheet } from "./MarkingSheet";

type Handed = StudentSubmission & { submission: SubmissionInfo };

const isHanded = (row: StudentSubmission): row is Handed => row.submission !== null;

export function Submissions({
  rows,
  maxMarks,
  onGraded,
}: {
  rows: StudentSubmission[];
  maxMarks: number;
  onGraded: (studentId: number, submission: SubmissionInfo) => void;
}) {
  const marker = useSheet<Handed>();

  const handed = rows.filter(isHanded);
  // Oldest first
  const queue = handed
    .filter((r) => r.submission.status !== "GRADED")
    .sort((a, b) => a.submission.submittedAt.localeCompare(b.submission.submittedAt));
  const marked = handed.length - queue.length;

  const graded = handed.filter((r) => r.submission.marks !== null);
  const late = handed.filter((r) => r.submission.late).length;
  const average = graded.length ? sum(graded, (r) => r.submission.marks!) / graded.length : null;

  return (
    <>
      {handed.length > 0 && (
        <div className="mb-4 flex flex-wrap items-center gap-x-6 gap-y-3 rounded-panel border border-line bg-surface px-4 py-3">
          <div className="min-w-48 flex-1">
            <p className="text-sm">
              {handed.length} of {count(rows.length, "student")} handed in
              {late > 0 && `, ${late} late`}. {marked} marked
              {average !== null && `, average ${Math.round(average * 10) / 10} out of ${maxMarks}`}.
            </p>
            <Progress value={marked} max={handed.length} label="Marked" className="mt-2" />
          </div>
          {queue.length > 0 && (
            <Button variant="primary" onClick={() => marker.show(queue[0])}>
              {marked ? "Continue marking" : "Start marking"}
            </Button>
          )}
        </div>
      )}

      <DataTable
        label="Handed-in work"
        rows={rows}
        rowKey={(r) => r.studentId}
        rowName={(r) => r.studentName}
        defaultSort={{ key: "student" }}
        columns={[
          {
            key: "student",
            header: "Student",
            sort: (r) => r.studentName,
            cell: (r) => (
              <PersonCell
                name={r.studentName}
                detail={r.enrolled ? r.studentEmail : "Not in the subject any more"}
              />
            ),
          },
          {
            key: "handed",
            header: "Handed in",
            sort: (r) => r.submission?.submittedAt ?? null,
            cell: (r) =>
              r.submission ? (
                <span className="inline-flex flex-wrap items-center gap-2">
                  {formatDateTime(r.submission.submittedAt)}
                  {r.submission.late && <Badge tone="warn">Late</Badge>}
                </span>
              ) : (
                <span className="text-muted">Not yet</span>
              ),
          },
          {
            key: "marks",
            header: "Marks",
            number: true,
            sort: (r) => r.submission?.marks ?? null,
            cell: (r) =>
              r.submission &&
              (r.submission.marks === null ? (
                <span className="text-muted">Not marked</span>
              ) : (
                `${r.submission.marks} / ${maxMarks}`
              )),
          },
          {
            key: "open",
            header: "",
            number: true,
            cell: (r) =>
              isHanded(r) && (
                <Button onClick={() => marker.show(r)} aria-label={`Open the work of ${r.studentName}`}>
                  {r.submission.status === "GRADED" ? "Open" : "Mark"}
                </Button>
              ),
          },
        ]}
        empty={<EmptyState icon={GraduationCap} tone="blue" title="No students in this subject yet">Their work shows up here.</EmptyState>}
      />

      {marker.item && (
        <MarkingSheet
          key={marker.id}
          open={marker.open}
          first={marker.item}
          queue={queue}
          maxMarks={maxMarks}
          onClose={marker.close}
          onGraded={onGraded}
        />
      )}
    </>
  );
}
