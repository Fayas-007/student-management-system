"use client";

import { Alert } from "@/components/ui/Alert";
import { Field } from "@/components/ui/Field";
import { FormSheet } from "@/components/ui/FormSheet";
import { Select } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { useForm } from "@/hooks/useForm";
import { api } from "@/lib/api";
import { batchLabel, count, offeringLabel } from "@/lib/labels";
import type { Batch, EnrollBatchResult, Offering } from "@/lib/types";
import { required } from "@/lib/validate";

export function EnrollBatchSheet({
  open,
  offering,
  batches,
  onClose,
  onSaved,
}: {
  open: boolean;
  offering: Offering;
  batches: Batch[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const toast = useToast();
  const form = useForm({ batchId: String(offering.batchId ?? "") }, (v) => ({
    batchId: required(v.batchId, "Choose a batch."),
  }));

  async function submit() {
    const result = await api<EnrollBatchResult>(`/api/offerings/${offering.id}/enroll-batch`, {
      method: "POST",
      body: JSON.stringify({ batchId: Number(form.values.batchId) }),
    });

    const already = result.alreadyEnrolled ? ` ${result.alreadyEnrolled} took this subject already.` : "";
    const full = result.skippedFull ? ` ${result.skippedFull} did not fit: the subject is full.` : "";
    toast(`${count(result.enrolled, "student")} enrolled.${already}${full}`, result.skippedFull ? "warn" : undefined);
    onSaved();
  }

  return (
    <FormSheet
      open={open}
      onClose={onClose}
      title="Enroll a batch"
      description={`In ${offeringLabel(offering)}, ${offering.termName}`}
      submitLabel="Enroll batch"
      check={form.check}
      save={submit}
    >
      <Field
        label="Batch"
        error={form.errors.batchId}
        hint={offering.batchId ? "This offering is for one batch." : undefined}
      >
        <Select {...form.text("batchId")} disabled={offering.batchId !== null}>
          <option value="">Choose a batch</option>
          {batches.map((b) => (
            <option key={b.id} value={b.id}>
              {batchLabel(b)}, {count(b.studentCount, "student")}
            </option>
          ))}
        </Select>
      </Field>
      <Alert tone="info">
        Students who took this subject before are left out. To let someone repeat it, enroll that student alone.
      </Alert>
    </FormSheet>
  );
}
