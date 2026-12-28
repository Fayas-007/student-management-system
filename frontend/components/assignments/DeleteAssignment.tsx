"use client";

import { ConfirmDialog } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { remove } from "@/lib/save";
import type { Assignment } from "@/lib/types";

export function DeleteAssignment({
  open,
  assignment,
  onClose,
  onDeleted,
}: {
  open: boolean;
  assignment: Assignment | null;
  onClose: () => void;
  onDeleted: () => void;
}) {
  const toast = useToast();

  return (
    <ConfirmDialog
      open={open}
      onClose={onClose}
      title={`Delete “${assignment?.title}”?`}
      confirmLabel="Delete assignment"
      onConfirm={async () => {
        await remove(`/api/assignments/${assignment!.id}`);
        toast("Assignment deleted");
        onDeleted();
      }}
    >
      Its files are deleted too. This can&apos;t be undone.
    </ConfirmDialog>
  );
}
