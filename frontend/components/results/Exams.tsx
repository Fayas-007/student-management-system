"use client";

import { Award, FileText, Pencil, PencilLine, Plus, Scale, Trash2 } from "lucide-react";
import { RowIcon } from "@/components/home/HomePanel";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { PartCell } from "@/components/ui/Cells";
import { DataTable } from "@/components/ui/DataTable";
import { ConfirmDialog } from "@/components/ui/Modal";
import { EmptyState } from "@/components/ui/States";
import { Stats } from "@/components/ui/Stats";
import { useToast } from "@/components/ui/Toast";
import { useSheet } from "@/hooks/useSheet";
import { formatDate } from "@/lib/format";
import { count, examKinds } from "@/lib/labels";
import { remove } from "@/lib/save";
import { sum } from "@/lib/stats";
import type { Assessment, OfferingResults } from "@/lib/types";
import { ExamSheet } from "./ExamSheet";
import { MarksSheet } from "./MarksSheet";

export function Exams({
  results,
  exams,
  onChanged,
}: {
  results: OfferingResults;
  exams: Assessment[];
  onChanged: () => void;
}) {
  const toast = useToast();
  const editor = useSheet<Assessment>();
  const marker = useSheet<Assessment>();
  const deleter = useSheet<Assessment>();

  const missing = sum(exams, (e) => e.studentCount - e.markedCount);
  const published = results.rows.filter((r) => r.published).length;

  return (
    <>
      <Stats
        items={[
          {
            icon: Scale,
            tone: "teal",
            label: "Weights together",
            value: `${results.weightTotal}%`,
            part: { value: results.weightTotal, max: 100 },
            detail: results.weightTotal === 100 ? "Complete" : "Should be 100%",
            warn: results.weightTotal !== 100,
          },
          {
            icon: FileText,
            tone: "orange",
            label: "Assignments",
            value: results.items.filter((i) => i.kind === "ASSIGNMENT").length,
            detail: "count in the result",
          },
          { icon: PencilLine, tone: "violet", label: "Exam marks missing", value: missing, warn: true },
          {
            icon: Award,
            tone: "violet",
            label: "Results published",
            value: published,
            part: { value: published, max: results.rows.length },
            detail: `of ${count(results.rows.length, "student")}`,
          },
        ]}
      />
      <div className="mb-4 flex justify-end">
        <Button variant="primary" onClick={() => editor.show()}>
          <Plus aria-hidden className="size-4" />
          Add exam
        </Button>
      </div>
      <DataTable
        label="Exams and quizzes"
        rows={exams}
        rowKey={(e) => e.id}
        rowName={(e) => e.title}
        columns={[
          {
            key: "title",
            header: "Title",
            sort: (e) => e.title,
            cell: (e) => (
              <span className="flex items-center gap-3 py-1">
                <RowIcon icon={Award} tone="violet" />
                <span className="min-w-0">
                  {e.title}
                  <span className="block text-ui font-normal text-muted">{examKinds[e.kind]}</span>
                </span>
              </span>
            ),
          },
          {
            key: "date",
            header: "Date",
            sort: (e) => e.heldOn,
            cell: (e) => (e.heldOn ? formatDate(e.heldOn) : <span className="text-muted">Not set</span>),
          },
          { key: "max", header: "Out of", number: true, cell: (e) => e.maxMarks },
          { key: "weight", header: "Weight", number: true, cell: (e) => `${e.weightPercent}%` },
          {
            key: "marked",
            header: "Marked",
            cell: (e) => <PartCell value={e.markedCount} max={e.studentCount} label={`Marked in ${e.title}`} />,
          },
          {
            key: "shown",
            header: "Students",
            cell: (e) => (e.published ? <Badge tone="accent">See it</Badge> : <Badge>Hidden</Badge>),
          },
          {
            key: "marks",
            header: "",
            number: true,
            cell: (e) => (
              <Button onClick={() => marker.show(e)} aria-label={`Enter marks for ${e.title}`}>
                Enter marks
              </Button>
            ),
          },
        ]}
        actions={(e) => [
          { label: "Edit", icon: Pencil, onSelect: () => editor.show(e) },
          "separator",
          { label: "Delete", icon: Trash2, danger: true, onSelect: () => deleter.show(e) },
        ]}
        empty={
          <EmptyState title="No exams or quizzes yet">
            Add them with their weight. Together with the assignments, the weights should be 100%.
          </EmptyState>
        }
      />

      <ExamSheet
        key={`edit-${editor.id}`}
        open={editor.open}
        offeringId={results.offeringId}
        exam={editor.item}
        onClose={editor.close}
        onSaved={onChanged}
      />
      {marker.item && (
        <MarksSheet
          key={`marks-${marker.id}`}
          open={marker.open}
          exam={marker.item}
          onClose={marker.close}
          onSaved={onChanged}
        />
      )}
      <ConfirmDialog
        open={deleter.open}
        onClose={deleter.close}
        title={`Delete ${deleter.item?.title}?`}
        confirmLabel="Delete exam"
        onConfirm={async () => {
          await remove(`/api/assessments/${deleter.item!.id}`);
          toast(`${deleter.item!.title} deleted`);
          onChanged();
        }}
      >
        This can&apos;t be undone.
      </ConfirmDialog>
    </>
  );
}
