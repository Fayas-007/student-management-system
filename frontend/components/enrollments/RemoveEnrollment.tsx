"use client";

import { ConfirmDialog } from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { remove } from "@/lib/save";
import type { Enrollment } from "@/lib/types";

export function RemoveEnrollment({
  open,
  enrollment,
  onClose,
  onRemoved,
}: {
  open: boolean;
  enrollment: Enrollment | null;
  onClose: () => void;
  onRemoved: () => void;
}) {
  const toast = useToast();

  return (
    <ConfirmDialog
      open={open}
      onClose={onClose}
      title={`Remove ${enrollment?.studentName} from ${enrollment?.courseCode}?`}
      confirmLabel="Remove student"
      onConfirm={async () => {
        await remove(`/api/enrollments/${enrollment!.id}`);
        toast(`${enrollment!.studentName} removed from ${enrollment!.courseCode}`);
        onRemoved();
      }}
    >
      {enrollment?.grade
        ? `The grade ${enrollment.grade} for ${enrollment.termName} is deleted too. `
        : `This is for ${enrollment?.termName}. `}
      This can&apos;t be undone.
    </ConfirmDialog>
  );
}
