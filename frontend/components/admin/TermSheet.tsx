"use client";

import { DatePicker, parseDay } from "@/components/ui/DatePicker";
import { Field } from "@/components/ui/Field";
import { FormSheet } from "@/components/ui/FormSheet";
import { Input } from "@/components/ui/Input";
import { useForm } from "@/hooks/useForm";
import { save } from "@/lib/save";
import type { Term } from "@/lib/types";
import { required } from "@/lib/validate";

const dateProblem = "Enter a date like 9 Jan 2026.";

export function TermSheet({
  open,
  term,
  onClose,
  onSaved,
}: {
  open: boolean;
  term: Term | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const form = useForm(
    { name: term?.name ?? "", startDate: term?.startDate ?? "", endDate: term?.endDate ?? "" },
    (v) => ({
      name: required(v.name, "Enter a name."),
      startDate: parseDay(v.startDate) ? undefined : dateProblem,
      endDate: !parseDay(v.endDate)
        ? dateProblem
        : parseDay(v.startDate) && v.endDate <= v.startDate
          ? "The end must be after the start."
          : undefined,
    })
  );

  return (
    <FormSheet
      open={open}
      onClose={onClose}
      title={term ? `Edit ${term.name}` : "Add term"}
      submitLabel={term ? "Save" : "Add term"}
      saved={term ? "Changes saved" : "Term added"}
      check={form.check}
      save={async () => {
        await save("/api/terms", term?.id, { ...form.values, name: form.values.name.trim() });
        onSaved();
      }}
    >
      <Field label="Name" error={form.errors.name}>
        <Input maxLength={100} placeholder="2026 Semester 1" {...form.text("name")} />
      </Field>
      <Field label="Starts" error={form.errors.startDate}>
        <DatePicker
          value={form.values.startDate}
          onChange={(day) => form.set("startDate", day)}
          onBlur={() => form.visit("startDate")}
        />
      </Field>
      <Field label="Ends" error={form.errors.endDate}>
        <DatePicker
          value={form.values.endDate}
          min={parseDay(form.values.startDate) ?? undefined}
          onChange={(day) => form.set("endDate", day)}
          onBlur={() => form.visit("endDate")}
        />
      </Field>
    </FormSheet>
  );
}
