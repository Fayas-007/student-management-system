"use client";

import { Checkbox } from "@/components/ui/Checkbox";
import { DatePicker } from "@/components/ui/DatePicker";
import { Field } from "@/components/ui/Field";
import { FormSheet } from "@/components/ui/FormSheet";
import { Input, Select } from "@/components/ui/Input";
import { useForm } from "@/hooks/useForm";
import { api } from "@/lib/api";
import { examKinds } from "@/lib/labels";
import type { Assessment, AssessmentKind } from "@/lib/types";
import { decimal, titleProblem } from "@/lib/validate";
import { dayProblem } from "@/lib/validateDates";

export function ExamSheet({
  open,
  offeringId,
  exam,
  onClose,
  onSaved,
}: {
  open: boolean;
  offeringId: number;
  // null adds a new exam
  exam: Assessment | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const form = useForm(
    {
      title: exam?.title ?? "",
      kind: exam?.kind ?? ("EXAM" as AssessmentKind),
      heldOn: exam?.heldOn ?? "",
      maxMarks: String(exam?.maxMarks ?? 100),
      weightPercent: String(exam?.weightPercent ?? ""),
      published: exam?.published ?? false,
    },
    (v) => ({
      title: titleProblem(v.title, "Enter a title."),
      heldOn: v.heldOn ? dayProblem(v.heldOn) : undefined,
      maxMarks: decimal(v.maxMarks, 1, 9999),
      weightPercent: decimal(v.weightPercent, 0, 100),
    })
  );

  return (
    <FormSheet
      open={open}
      onClose={onClose}
      title={exam ? `Edit ${exam.title}` : "Add exam"}
      submitLabel={exam ? "Save" : "Add exam"}
      saved={`${form.values.title.trim()} was ${exam ? "saved" : "added"}`}
      check={form.check}
      changed={form.changed}
      save={async () => {
        const v = form.values;
        const details = {
          title: v.title.trim(),
          kind: v.kind,
          heldOn: v.heldOn || null,
          maxMarks: Number(v.maxMarks),
          weightPercent: Number(v.weightPercent),
          published: v.published,
        };

        await (exam
          ? api(`/api/assessments/${exam.id}`, { method: "PUT", body: JSON.stringify(details) })
          : api("/api/assessments", { method: "POST", body: JSON.stringify({ offeringId, details }) }));
        onSaved();
      }}
    >
      <Field label="Title" error={form.errors.title}>
        <Input maxLength={200} placeholder="Final exam" {...form.text("title")} />
      </Field>
      <Field label="Type">
        <Select {...form.text("kind")}>
          {Object.entries(examKinds).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Date" optional error={form.errors.heldOn}>
        <DatePicker
          value={form.values.heldOn}
          onChange={(day) => form.set("heldOn", day)}
          onBlur={() => form.visit("heldOn")}
        />
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Highest marks" error={form.errors.maxMarks}>
          <Input inputMode="decimal" {...form.text("maxMarks")} />
        </Field>
        <Field label="Weight, %" hint="Part of the final result." error={form.errors.weightPercent}>
          <Input inputMode="decimal" {...form.text("weightPercent")} />
        </Field>
      </div>
      <Checkbox checked={form.values.published} onChange={(on) => form.set("published", on)}>
        Show this exam to students, each with their own marks
      </Checkbox>
    </FormSheet>
  );
}
