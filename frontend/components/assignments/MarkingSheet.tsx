"use client";

import { useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Input, Textarea } from "@/components/ui/Input";
import { ConfirmDialog, Sheet } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { api } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { formatDateTime } from "@/lib/format";
import type { StudentSubmission, SubmissionInfo } from "@/lib/types";
import { decimal } from "@/lib/validate";
import { FileList } from "./FileList";

type Handed = StudentSubmission & { submission: SubmissionInfo };

// One student's work, with the marks under it. After saving, it goes on to the next
// work without marks. Give it key={sheet.id}, so that it starts at the chosen student.
export function MarkingSheet({
  open,
  first,
  queue,
  maxMarks,
  onClose,
  onGraded,
}: {
  open: boolean;
  first: Handed;
  // Work without marks, in the order to mark it
  queue: Handed[];
  maxMarks: number;
  onClose: () => void;
  onGraded: (studentId: number, submission: SubmissionInfo) => void;
}) {
  const toast = useToast();
  const [current, setCurrent] = useState(first);
  const { submission } = current;
  const [marks, setMarks] = useState(String(submission.marks ?? ""));
  const [feedback, setFeedback] = useState(submission.feedback ?? "");
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [leaving, setLeaving] = useState(false);

  const problem = decimal(marks, 0, maxMarks);
  const next = queue.find((row) => row.studentId !== current.studentId);

  const changed = marks !== String(submission.marks ?? "") || feedback !== (submission.feedback ?? "");

  function close() {
    if (busy) return;
    if (changed) setLeaving(true);
    else onClose();
  }

  async function submit() {
    setTried(true);
    if (problem || busy) return;
    setBusy(true);
    setError("");

    try {
      const graded = await api<SubmissionInfo>(`/api/submissions/${submission.id}/grade`, {
        method: "PUT",
        // submittedAt lets the server refuse when the student has just changed the work.
        body: JSON.stringify({ marks: Number(marks), feedback: feedback.trim(), submittedAt: submission.submittedAt }),
      });
      onGraded(current.studentId, graded);
      toast(`Marks of ${current.studentName} saved`);

      if (next) {
        setCurrent(next);
        setMarks("");
        setFeedback("");
        setTried(false);
      } else {
        onClose();
      }
    } catch (e) {
      setError(errorMessage(e, "The marks could not be saved. Try again."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet
      open={open}
      wide
      onClose={close}
      title={current.studentName}
      description={`Handed in ${formatDateTime(submission.submittedAt)}`}
      onSubmit={submit}
      footer={
        <>
          <Button onClick={close} disabled={busy}>
            Close
          </Button>
          <Button type="submit" variant="primary" loading={busy}>
            {next ? "Save and open next" : "Save marks"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {submission.late && <Badge tone="warn">Handed in late</Badge>}
        {submission.textAnswer && (
          <div className="rounded-panel border border-line bg-paper px-4 py-3 text-sm whitespace-pre-wrap break-words">
            {submission.textAnswer}
          </div>
        )}
        <FileList files={submission.files} />
      </div>

      <Field label={`Marks, out of ${maxMarks}`} error={tried ? problem : undefined}>
        <Input
          data-autofocus
          inputMode="decimal"
          value={marks}
          onChange={(e) => setMarks(e.target.value)}
          className="w-32"
        />
      </Field>
      <Field label="Feedback" optional hint="The student sees this with the marks.">
        <Textarea rows={5} maxLength={10000} value={feedback} onChange={(e) => setFeedback(e.target.value)} />
      </Field>
      {error && <Alert>{error}</Alert>}
      <ConfirmDialog
        open={leaving}
        onClose={() => setLeaving(false)}
        title="Close without saving?"
        confirmLabel="Close without saving"
        onConfirm={async () => onClose()}
      >
        The marks and feedback of {current.studentName} are not saved yet.
      </ConfirmDialog>
    </Sheet>
  );
}
