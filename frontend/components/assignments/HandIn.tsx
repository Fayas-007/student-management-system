"use client";

import { useEffect, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { FileDropzone } from "@/components/ui/FileDropzone";
import { Textarea } from "@/components/ui/Input";
import { Panel } from "@/components/ui/PageHeader";
import { useToast } from "@/components/ui/Toast";
import { api } from "@/lib/api";
import { canHandIn, FILE_TYPES, isPastDue, MAX_FILES } from "@/lib/assignments";
import { errorMessage } from "@/lib/errors";
import { formatDateTime } from "@/lib/format";
import type { Assignment } from "@/lib/types";
import { FileList } from "./FileList";
import { HandedInText } from "./HandedInText";

// The student's side of an assignment: hand in, change the work, or see the marks.
export function HandIn({
  assignment,
  onHandedIn,
}: {
  assignment: Assignment;
  onHandedIn: (assignment: Assignment) => void;
}) {
  const mine = assignment.mySubmission;
  const [changing, setChanging] = useState(false);

  return (
    <Panel
      title="Your work"
      action={
        mine && canHandIn(assignment) && !changing ? (
          <Button onClick={() => setChanging(true)}>Change my work</Button>
        ) : undefined
      }
    >
      <div className="space-y-4 p-4">
        {mine && (
          <p className="text-sm text-muted">
            Handed in {formatDateTime(mine.submittedAt)}
            {mine.late && ", late"}
          </p>
        )}

        {canHandIn(assignment) && (!mine || changing) ? (
          <HandInForm
            assignment={assignment}
            onCancel={mine ? () => setChanging(false) : undefined}
            onHandedIn={(saved) => {
              setChanging(false);
              onHandedIn(saved);
            }}
          />
        ) : mine ? (
          <>
            {mine.textAnswer && <HandedInText text={mine.textAnswer} />}
            <FileList files={mine.files} />
          </>
        ) : (
          <p className="text-sm">You did not hand in this assignment, and it is closed now.</p>
        )}
      </div>
    </Panel>
  );
}

function HandInForm({
  assignment,
  onCancel,
  onHandedIn,
}: {
  assignment: Assignment;
  onCancel?: () => void;
  onHandedIn: (assignment: Assignment) => void;
}) {
  const toast = useToast();
  const mine = assignment.mySubmission;
  const [answer, setAnswer] = useState(mine?.textAnswer ?? "");
  // Files of the last time that stay
  const [kept, setKept] = useState(mine?.files ?? []);
  const [added, setAdded] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const empty = !answer.trim() && kept.length + added.length === 0;
  const changed =
    answer !== (mine?.textAnswer ?? "") || added.length > 0 || kept.length !== (mine?.files.length ?? 0);

  // The browser asks before it closes a page with work that is not handed in.
  useEffect(() => {
    if (!changed) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [changed]);

  async function submit() {
    setBusy(true);
    setError("");

    const body = new FormData();
    body.append("textAnswer", answer);
    kept.forEach((file) => body.append("keepFileIds", String(file.id)));
    added.forEach((file) => body.append("files", file));

    try {
      const saved = await api<Assignment>(`/api/assignments/${assignment.id}/submission`, { method: "PUT", body });
      toast("Your work is handed in");
      onHandedIn(saved);
    } catch (e) {
      setError(errorMessage(e, "Your work was not handed in. Try again."));
      setBusy(false);
    }
  }

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!empty && !busy) void submit();
      }}
    >
      {isPastDue(assignment) ? (
        <Alert tone="warn">The due date has passed. You can still hand in, and it is marked as late.</Alert>
      ) : (
        <p className="text-sm text-muted">You can change your work until the due date, or until it is marked.</p>
      )}
      <Field label="Description and links" optional>
        <Textarea
          rows={8}
          maxLength={50000}
          placeholder="Describe your project or write your answer. You can also add links to a video, the project or its files, for example on GitHub or Google Drive."
          value={answer}
          onChange={(e) => setAnswer(e.target.value)}
        />
      </Field>
      <Field label="Files" optional hint={`At most ${MAX_FILES} files.`}>
        <FileDropzone
          files={added}
          onChange={setAdded}
          extensions={FILE_TYPES}
          maxFiles={MAX_FILES - kept.length}
          disabled={busy}
        />
      </Field>
      {kept.length > 0 && (
        <div>
          <p className="mb-1.5 text-ui font-medium">Files that you handed in before</p>
          <FileList files={kept} onRemove={(file) => setKept(kept.filter((f) => f.id !== file.id))} />
        </div>
      )}
      {error && <Alert>{error}</Alert>}
      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" variant="primary" loading={busy} disabled={empty}>
          Hand in
        </Button>
        {onCancel && (
          <Button onClick={onCancel} disabled={busy}>
            Cancel
          </Button>
        )}
        {empty && <span className="text-ui text-muted">Write a description or an answer, or add a file first.</span>}
      </div>
    </form>
  );
}
