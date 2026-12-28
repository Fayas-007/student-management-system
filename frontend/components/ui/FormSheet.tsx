"use client";

import { ReactNode, useState } from "react";
import { errorMessage } from "@/lib/errors";
import { Alert } from "./Alert";
import { Button } from "./Button";
import { ConfirmDialog, Sheet } from "./Modal";
import { useToast } from "./Toast";

// A sheet with a form: checks the fields, saves, shows the error or a "saved" message.
// It asks before it closes with changes that are not saved.
export function FormSheet({
  open,
  onClose,
  title,
  description,
  submitLabel,
  check,
  changed = false,
  save,
  saved,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  submitLabel: string;
  // form.check from useForm
  check: (form: HTMLFormElement) => boolean;
  // form.changed from useForm
  changed?: boolean;
  save: () => Promise<unknown>;
  // Shown after saving, for example "Batch added". Leave out if `save` shows its own.
  saved?: string;
  children: ReactNode;
}) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [leaving, setLeaving] = useState(false);

  function close() {
    if (busy) return;
    if (changed) setLeaving(true);
    else onClose();
  }

  async function submit(form: HTMLFormElement) {
    if (busy || !check(form)) return;
    setBusy(true);
    setError("");

    try {
      await save();
      if (saved) toast(saved);
      onClose();
    } catch (e) {
      setError(errorMessage(e, "Could not save. Try again."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Sheet
      open={open}
      onClose={close}
      title={title}
      description={description}
      onSubmit={submit}
      footer={
        <>
          <Button onClick={close} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={busy}>
            {submitLabel}
          </Button>
        </>
      }
    >
      {children}
      {error && <Alert>{error}</Alert>}
      <ConfirmDialog
        open={leaving}
        onClose={() => setLeaving(false)}
        title="Close without saving?"
        confirmLabel="Close without saving"
        onConfirm={async () => onClose()}
      >
        What you typed is lost.
      </ConfirmDialog>
    </Sheet>
  );
}
