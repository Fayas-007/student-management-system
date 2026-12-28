"use client";

import { useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { Field } from "@/components/ui/Field";
import { FileDropzone } from "@/components/ui/FileDropzone";
import { useToast } from "@/components/ui/Toast";
import { api } from "@/lib/api";
import { FILE_TYPES, MAX_FILES } from "@/lib/assignments";
import { errorMessage } from "@/lib/errors";
import type { Assignment, FileInfo } from "@/lib/types";
import { FileList } from "./FileList";

// Teachers add and remove the files of an assignment. Each change is saved at once.
export function AssignmentFiles({
  assignment,
  onChanged,
}: {
  assignment: Assignment;
  onChanged: (assignment: Assignment) => void;
}) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const path = `/api/assignments/${assignment.id}/files`;

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError("");

    try {
      await action();
    } catch (e) {
      setError(errorMessage(e, "That did not work. Try again."));
    } finally {
      setBusy(false);
    }
  }

  const upload = (files: File[]) =>
    run(async () => {
      for (const file of files) {
        const body = new FormData();
        body.append("file", file);
        onChanged(await api<Assignment>(path, { method: "POST", body }));
      }
      toast(files.length === 1 ? "File added" : "Files added");
    });

  const removeFile = (file: FileInfo) =>
    run(async () => {
      onChanged(await api<Assignment>(`${path}/${file.id}`, { method: "DELETE" }));
      toast(`${file.name} removed`);
    });

  return (
    <div className="space-y-4">
      <FileList files={assignment.files} onRemove={busy ? undefined : removeFile} />
      {assignment.files.length < MAX_FILES && (
        <Field label="Add files" hint={busy ? "Uploading…" : `At most ${MAX_FILES} files. Students can download them.`}>
          <FileDropzone
            files={[]}
            onChange={upload}
            extensions={FILE_TYPES}
            maxFiles={MAX_FILES - assignment.files.length}
            disabled={busy}
          />
        </Field>
      )}
      {error && <Alert>{error}</Alert>}
    </div>
  );
}
