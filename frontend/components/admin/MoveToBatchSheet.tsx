"use client";

import { Field } from "@/components/ui/Field";
import { FormSheet } from "@/components/ui/FormSheet";
import { Select } from "@/components/ui/Input";
import { useForm } from "@/hooks/useForm";
import { api } from "@/lib/api";
import { batchLabel, count } from "@/lib/labels";
import type { Batch } from "@/lib/types";
import { required } from "@/lib/validate";

export function MoveToBatchSheet({
  open,
  studentIds,
  batches,
  onClose,
  onSaved,
}: {
  open: boolean;
  studentIds: number[];
  batches: Batch[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const form = useForm({ batchId: "" }, (v) => ({ batchId: required(v.batchId, "Choose a batch.") }));
  const students = count(studentIds.length, "student");

  return (
    <FormSheet
      open={open}
      onClose={onClose}
      title={`Move ${students} to a batch`}
      description="Students of another program change to the program of the batch. Their subjects and marks stay."
      submitLabel={`Move ${students}`}
      saved={`${students} moved`}
      check={form.check}
      changed={form.changed}
      save={async () => {
        await api(`/api/batches/${form.values.batchId}/students`, {
          method: "PUT",
          body: JSON.stringify({ studentIds }),
        });
        onSaved();
      }}
    >
      <Field label="Batch" error={form.errors.batchId}>
        <Select {...form.text("batchId")}>
          <option value="">Choose a batch</option>
          {batches
            .filter((b) => b.status === "ACTIVE")
            .map((b) => (
              <option key={b.id} value={b.id}>
                {batchLabel(b)}
              </option>
            ))}
        </Select>
      </Field>
    </FormSheet>
  );
}
