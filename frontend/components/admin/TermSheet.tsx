"use client";

import { DatePicker } from "@/components/ui/DatePicker";
import { Field } from "@/components/ui/Field";
import { FormSheet } from "@/components/ui/FormSheet";
import { Input } from "@/components/ui/Input";
import { useForm } from "@/hooks/useForm";
import { save } from "@/lib/save";
import type { Term } from "@/lib/types";
import { titleProblem } from "@/lib/validate";
import { dayProblem, yearsLater } from "@/lib/validateDates";

function lengthProblem(start: string, end: string) {
  if (end <= start) return "The end must be after the start.";
  return end > yearsLater(start, 1) ? "A term can be at most one year long. Check the years." : undefined;
}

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
      name: titleProblem(v.name, "Enter a name."),
      startDate: dayProblem(v.startDate),
      endDate: dayProblem(v.endDate) ?? (dayProblem(v.startDate) ? undefined : lengthProblem(v.startDate, v.endDate)),
    })
  );

  return (
    <FormSheet
      open={open}
      onClose={onClose}
      title={term ? `Edit ${term.name}` : "Add term"}
      submitLabel={term ? "Save" : "Add term"}
      saved={`${form.values.name.trim()} was ${term ? "saved" : "added"}`}
      check={form.check}
      changed={form.changed}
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
          min={dayProblem(form.values.startDate) ? undefined : form.values.startDate}
          onChange={(day) => form.set("endDate", day)}
          onBlur={() => form.visit("endDate")}
        />
      </Field>
    </FormSheet>
  );
}
