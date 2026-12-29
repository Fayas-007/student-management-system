"use client";

import { GraduationCap } from "lucide-react";
import { useCallback, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { ConfirmDialog, Sheet } from "@/components/ui/Modal";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/States";
import { useToast } from "@/components/ui/Toast";
import { useLoad } from "@/hooks/useLoad";
import { api } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { count } from "@/lib/labels";
import type { Assessment, StudentMark } from "@/lib/types";
import { decimal } from "@/lib/validate";

type Line = { marks: string; remarks: string };

const lineOf = (row: StudentMark): Line => ({ marks: String(row.marks ?? ""), remarks: row.remarks ?? "" });

// The marks of one exam, for every student of the course.
export function MarksSheet({
  open,
  exam,
  onClose,
  onSaved,
}: {
  open: boolean;
  exam: Assessment;
  onClose: () => void;
  onSaved: () => void;
}) {
  const toast = useToast();
  const path = `/api/assessments/${exam.id}/marks`;
  const students = useLoad(useCallback(() => api<StudentMark[]>(path), [path]));
  // Only what was typed. The other lines show what the server sent.
  const [typed, setTyped] = useState<Record<number, Line>>({});
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [leaving, setLeaving] = useState(false);

  const line = (row: StudentMark) => typed[row.studentId] ?? lineOf(row);
  const problem = (row: StudentMark) => {
    const { marks, remarks } = line(row);
    if (marks.trim()) return decimal(marks, 0, exam.maxMarks);
    return remarks.trim() ? "Enter the marks too. Use 0 for an absent student." : undefined;
  };

  // Only changed lines are sent, so that two teachers do not overwrite each other.
  const changed = (students.data ?? []).filter((row) => {
    const before = lineOf(row);
    const now = line(row);
    return before.marks !== now.marks.trim() || before.remarks !== now.remarks.trim();
  });

  function edit(row: StudentMark, change: Partial<Line>) {
    setTyped((all) => ({ ...all, [row.studentId]: { ...(all[row.studentId] ?? lineOf(row)), ...change } }));
  }

  async function submit(form: HTMLFormElement) {
    setTried(true);
    if (busy) return;

    if (changed.some(problem)) {
      setTimeout(() => form.querySelector<HTMLElement>("[aria-invalid=true]")?.focus());
      return;
    }

    setBusy(true);
    setError("");

    try {
      await api(path, {
        method: "PUT",
        body: JSON.stringify({
          marks: changed.map((row) => ({
            studentId: row.studentId,
            marks: line(row).marks.trim() ? Number(line(row).marks) : null,
            remarks: line(row).remarks.trim(),
          })),
        }),
      });
      toast(`Marks of ${count(changed.length, "student")} saved`);
      onSaved();
      onClose();
    } catch (e) {
      setError(errorMessage(e, "The marks could not be saved. Try again."));
    } finally {
      setBusy(false);
    }
  }

  function close() {
    if (busy) return;
    if (changed.length > 0) setLeaving(true);
    else onClose();
  }

  return (
    <Sheet
      open={open}
      wide
      onClose={close}
      title={`Marks for ${exam.title}`}
      description={`Out of ${exam.maxMarks}. Enter 0 for a student who was absent. Empty means not marked yet.`}
      onSubmit={submit}
      footer={
        <>
          <Button onClick={close} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={busy} disabled={changed.length === 0}>
            Save marks
          </Button>
        </>
      }
    >
      {error && <Alert>{error}</Alert>}
      {!students.data && students.error && (
        <ErrorState title="The marks could not be loaded" message={students.error} onRetry={students.reload} />
      )}
      {!students.data && !students.error && <Skeleton className="h-64 w-full" />}
      {students.data?.length === 0 && (
        <EmptyState icon={GraduationCap} tone="blue" title="No students in this subject yet">Enroll them first. Then you can enter marks.</EmptyState>
      )}
      {students.data && students.data.length > 0 && (
        <ul className="-my-3 divide-y divide-line">
          {students.data.map((row) => {
            const wrong = tried ? problem(row) : undefined;

            return (
              <li key={row.studentId} className="grid gap-x-3 gap-y-2 py-3 sm:grid-cols-[1fr_6rem_14rem]">
                <div className="min-w-0 text-sm sm:py-2">
                  <p className="font-medium break-words">{row.studentName}</p>
                </div>
                <Input
                  aria-label={`Marks for ${row.studentName}`}
                  aria-invalid={wrong ? true : undefined}
                  inputMode="decimal"
                  placeholder="Marks"
                  value={line(row).marks}
                  onChange={(e) => edit(row, { marks: e.target.value })}
                  className="text-right tabular-nums"
                />
                <Input
                  aria-label={`Remarks for ${row.studentName}`}
                  maxLength={255}
                  placeholder="Remarks (optional)"
                  value={line(row).remarks}
                  onChange={(e) => edit(row, { remarks: e.target.value })}
                />
                {wrong && (
                  <p role="alert" className="text-ui text-danger sm:col-span-3">
                    {wrong}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmDialog
        open={leaving}
        onClose={() => setLeaving(false)}
        title="Close without saving?"
        confirmLabel="Close without saving"
        onConfirm={async () => onClose()}
      >
        You changed the marks of {count(changed.length, "student")}.
      </ConfirmDialog>
    </Sheet>
  );
}
