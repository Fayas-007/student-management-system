"use client";

import { GraduationCap } from "lucide-react";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { PersonCell } from "@/components/ui/Cells";
import { DataTable } from "@/components/ui/DataTable";
import { ConfirmDialog } from "@/components/ui/Modal";
import { EmptyState } from "@/components/ui/States";
import { useToast } from "@/components/ui/Toast";
import { useSheet } from "@/hooks/useSheet";
import { api } from "@/lib/api";
import { count } from "@/lib/labels";
import { GradeSummary } from "./GradeSummary";
import type { ItemMark, OfferingResults } from "@/lib/types";

function Mark({ mark }: { mark: ItemMark }) {
  if (mark.state === "MARKED") return mark.marks;

  return (
    <span className="text-muted">
      {{ NOT_SUBMITTED: "0, not handed in", CAN_SUBMIT: "Not handed in yet", NOT_MARKED: "Not marked" }[mark.state]}
    </span>
  );
}

export function FinalResults({
  results,
  onChanged,
}: {
  results: OfferingResults;
  onChanged: () => void;
}) {
  const toast = useToast();
  const publisher = useSheet<null>();
  const withdrawer = useSheet<null>();

  const { items, rows, problems } = results;
  const published = rows.filter((r) => r.published).length;
  const waiting = rows.filter((r) => !r.published || r.outOfDate).length;
  const path = `/api/results/offerings/${results.offeringId}`;

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-panel border border-line bg-surface px-4 py-3">
        <p className="text-sm">
          Published for {published} of {count(rows.length, "student")}
          <span className="text-muted">, the weights add up to {results.weightTotal}%</span>
        </p>
        <div className="flex flex-wrap gap-2">
          {published > 0 && <Button onClick={() => withdrawer.show()}>Withdraw results</Button>}
          <Button
            variant="primary"
            disabled={problems.length > 0 || waiting === 0}
            onClick={() => publisher.show()}
          >
            {published > 0 ? "Publish changes" : "Publish results"}
          </Button>
        </div>
      </div>

      {problems.length > 0 && (
        <div className="mb-4">
          <Alert tone="warn">
            <p className="font-medium">Before you can publish:</p>
            <ul className="mt-1 list-disc space-y-0.5 pl-5">
              {problems.map((problem) => (
                <li key={problem}>{problem}</li>
              ))}
            </ul>
          </Alert>
        </div>
      )}

      <GradeSummary results={results} />

      <DataTable
        wide
        label="Final results"
        rows={rows}
        rowKey={(r) => r.studentId}
        rowName={(r) => r.studentName}
        defaultSort={{ key: "student" }}
        columns={[
          { key: "student", header: "Student", sort: (r) => r.studentName, cell: (r) => <PersonCell name={r.studentName} detail={r.studentEmail} /> },
          ...items.map((item, i) => ({
            key: `${item.kind}-${item.id}`,
            header: `${item.title} (${item.maxMarks}, ${item.weightPercent}%)`,
            number: true,
            cell: (r: (typeof rows)[number]) => <Mark mark={r.marks[i]} />,
          })),
          {
            key: "total",
            header: "Total",
            number: true,
            sort: (r) => r.totalPercent,
            cell: (r) =>
              r.totalPercent === null ? (
                <span className="text-muted">Not yet</span>
              ) : (
                <span className="font-medium">{r.totalPercent}%</span>
              ),
          },
          { key: "grade", header: "Grade", sort: (r) => r.gradePoints, cell: (r) => r.grade && <Badge tone={r.gradePoints ? "ok" : "danger"}>{r.grade}</Badge> },
          {
            key: "published",
            header: "Published",
            cell: (r) =>
              !r.published ? (
                <Badge>Not published</Badge>
              ) : r.outOfDate ? (
                <Badge tone="warn">{`Was ${r.published.totalPercent}%, ${r.published.grade}`}</Badge>
              ) : (
                <Badge tone="accent">Published</Badge>
              ),
          },
        ]}
        empty={<EmptyState icon={GraduationCap} tone="blue" title="No students in this subject yet">Their results show up here.</EmptyState>}
      />

      <ConfirmDialog
        open={publisher.open}
        onClose={publisher.close}
        title={`Publish the results of ${count(waiting, "student")}?`}
        confirmLabel="Publish"
        variant="primary"
        onConfirm={async () => {
          await api(`${path}/publish`, { method: "POST" });
          onChanged();
          toast("Results published");
        }}
      >
        Each student sees their own total and grade in {results.courseCode}, and gets a notification.
      </ConfirmDialog>
      <ConfirmDialog
        open={withdrawer.open}
        onClose={withdrawer.close}
        title={`Withdraw the results of ${results.courseCode}?`}
        confirmLabel="Withdraw results"
        onConfirm={async () => {
          await api(path, { method: "DELETE" });
          onChanged();
          toast("Results withdrawn");
        }}
      >
        Students do not see them any more, and they do not count in the GPA. The marks stay, so you can publish again.
      </ConfirmDialog>
    </>
  );
}
