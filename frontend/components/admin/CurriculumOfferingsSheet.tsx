"use client";

import { useEffect } from "react";
import { Field } from "@/components/ui/Field";
import { FormSheet } from "@/components/ui/FormSheet";
import { Input, Select } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { useForm } from "@/hooks/useForm";
import { useLoad } from "@/hooks/useLoad";
import { api, read } from "@/lib/api";
import { batchLabel, count } from "@/lib/labels";
import type { Batch, Offering, Term } from "@/lib/types";
import { required, wholeNumber } from "@/lib/validate";

const loadTerms = () => read<Term[]>("/api/terms");

// Makes one offering for each course that the batch's program has in a semester.
export function CurriculumOfferingsSheet({
  open,
  batches,
  batchId,
  onClose,
  onSaved,
}: {
  open: boolean;
  batches: Batch[];
  // Set on the page of one batch
  batchId?: number;
  onClose: () => void;
  onSaved: () => void;
}) {
  const toast = useToast();
  const terms = useLoad(loadTerms);
  const form = useForm({ batchId: String(batchId ?? ""), semester: "1", termId: "" }, (v) => ({
    batchId: required(v.batchId, "Choose a batch."),
    semester: wholeNumber(v.semester, 1, 20),
    termId: required(v.termId, "Choose a term."),
  }));

  const current = terms.data?.find((t) => t.current)?.id;
  const { termId } = form.values;
  const { set } = form;

  useEffect(() => {
    if (current && !termId) set("termId", String(current));
    // Only when the terms arrive.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current]);

  return (
    <FormSheet
      open={open}
      onClose={onClose}
      title="Offer a semester"
      description="Makes an offering for every subject that the program has in that semester."
      submitLabel="Create offerings"
      check={form.check}
      save={async () => {
        const result = await api<{ created: Offering[]; skipped: string[] }>("/api/offerings/from-curriculum", {
          method: "POST",
          body: JSON.stringify({
            batchId: Number(form.values.batchId),
            semester: Number(form.values.semester),
            termId: Number(termId),
          }),
        });

        const skipped = result.skipped.length ? ` Already there: ${result.skipped.join(", ")}.` : "";
        const next = result.created.length ? " Now choose a teacher for each." : "";
        toast(`${count(result.created.length, "offering")} created.${skipped}${next}`);
        onSaved();
      }}
    >
      {batchId === undefined && (
        <Field label="Batch" error={form.errors.batchId}>
          <Select {...form.text("batchId")}>
            <option value="">Choose a batch</option>
            {batches
              .filter((b) => b.status === "ACTIVE" && b.programId)
              .map((b) => (
                <option key={b.id} value={b.id}>
                  {batchLabel(b)}
                </option>
              ))}
          </Select>
        </Field>
      )}
      <Field label="Semester of the program" error={form.errors.semester}>
        <Input inputMode="numeric" {...form.text("semester")} />
      </Field>
      <Field label="Term" error={form.errors.termId}>
        <Select {...form.text("termId")}>
          <option value="">Choose a term</option>
          {terms.data?.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
              {t.current ? " (current)" : ""}
            </option>
          ))}
        </Select>
      </Field>
    </FormSheet>
  );
}
