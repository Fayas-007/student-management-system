"use client";

import { DatePicker } from "@/components/ui/DatePicker";
import { Field } from "@/components/ui/Field";
import { FormSheet } from "@/components/ui/FormSheet";
import { Input, Select } from "@/components/ui/Input";
import { useForm } from "@/hooks/useForm";
import { save } from "@/lib/save";
import type { Batch, Program } from "@/lib/types";
import { required, titleProblem } from "@/lib/validate";
import { dayProblem } from "@/lib/validateDates";

export function BatchSheet({
  open,
  batch,
  programs,
  onClose,
  onSaved,
}: {
  open: boolean;
  batch: Batch | null;
  programs: Program[];
  onClose: () => void;
  onSaved: (batch: Batch) => void;
}) {
  // A new batch needs an active program. A batch may keep its archived one.
  const choices = programs.filter((p) => p.status === "ACTIVE" || p.id === batch?.programId);

  const form = useForm(
    {
      programId: String(batch?.programId ?? (choices.length === 1 ? choices[0].id : "")),
      name: batch?.name ?? "",
      startDate: batch?.startDate ?? "",
      status: batch?.status ?? "ACTIVE",
    },
    (v) => ({
      programId: required(v.programId, "Choose a program."),
      name: titleProblem(v.name, "Enter a name."),
      startDate: v.startDate ? dayProblem(v.startDate) : undefined,
    })
  );

  return (
    <FormSheet
      open={open}
      onClose={onClose}
      title={batch ? `Edit batch ${batch.name}` : "Add batch"}
      submitLabel={batch ? "Save" : "Add batch"}
      saved={`Batch ${form.values.name.trim()} was ${batch ? "saved" : "added"}`}
      check={form.check}
      changed={form.changed}
      save={async () => {
        const v = form.values;
        onSaved(
          await save<Batch>("/api/batches", batch?.id, {
            programId: Number(v.programId),
            name: v.name.trim(),
            startDate: v.startDate || null,
            status: v.status,
          })
        );
      }}
    >
      <Field
        label="Program"
        error={form.errors.programId}
        hint={choices.length ? undefined : "There is no active program yet. Add one on the Programs page first."}
      >
        <Select {...form.text("programId")}>
          <option value="">Choose a program</option>
          {choices.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Name" hint="Different from the other batches of the department." error={form.errors.name}>
        <Input maxLength={50} placeholder="25.1" {...form.text("name")} />
      </Field>
      <Field
        label="Start date"
        optional
        hint="The end date follows from the length of the program."
        error={form.errors.startDate}
      >
        <DatePicker
          value={form.values.startDate}
          onChange={(day) => form.set("startDate", day)}
          onBlur={() => form.visit("startDate")}
        />
      </Field>
      {batch && (
        <Field label="Status">
          <Select {...form.text("status")}>
            <option value="ACTIVE">Active</option>
            <option value="GRADUATED">Graduated</option>
          </Select>
        </Field>
      )}
    </FormSheet>
  );
}
