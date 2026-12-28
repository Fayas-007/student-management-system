"use client";

import { Combobox } from "@/components/ui/Combobox";
import { DatePicker, parseDay } from "@/components/ui/DatePicker";
import { Field } from "@/components/ui/Field";
import { FormSheet } from "@/components/ui/FormSheet";
import { Input, Select } from "@/components/ui/Input";
import { useForm } from "@/hooks/useForm";
import { batchLabel, fullName } from "@/lib/labels";
import { save } from "@/lib/save";
import type { Batch, Course, Offering, Teacher, Term } from "@/lib/types";
import { required, wholeNumber } from "@/lib/validate";

export type OfferingChoices = { courses: Course[]; terms: Term[]; teachers: Teacher[]; batches: Batch[] };

const dateProblem = (value: string) => (value && !parseDay(value) ? "Enter a date like 9 Jan 2026." : undefined);

// Render it when the choices have loaded: the current term is chosen for a new offering.
export function OfferingSheet({
  open,
  offering,
  choices,
  onClose,
  onSaved,
}: {
  open: boolean;
  // null adds a new offering
  offering: Offering | null;
  choices: OfferingChoices;
  onClose: () => void;
  onSaved: (offering: Offering) => void;
}) {
  const { courses, terms, teachers, batches } = choices;
  const form = useForm(
    {
      courseId: String(offering?.courseId ?? ""),
      termId: String(offering?.termId ?? terms.find((t) => t.current)?.id ?? ""),
      teacherId: String(offering?.teacherId ?? ""),
      batchId: String(offering?.batchId ?? ""),
      capacity: String(offering?.capacity ?? ""),
      startDate: offering?.startDate ?? "",
      endDate: offering?.endDate ?? "",
      status: offering?.status ?? "OPEN",
    },
    (v) => ({
      courseId: required(v.courseId, "Choose a course."),
      termId: required(v.termId, "Choose a term."),
      capacity: v.capacity ? wholeNumber(v.capacity, 1, 10000) : undefined,
      startDate: dateProblem(v.startDate),
      endDate:
        dateProblem(v.endDate) ??
        (v.startDate && v.endDate && v.endDate < v.startDate ? "The end is before the start." : undefined),
    })
  );

  return (
    <FormSheet
      open={open}
      onClose={onClose}
      title={offering ? `Edit ${offering.courseCode}` : "Offer a course"}
      description={offering ? offering.courseName : "A course that runs in a term, with a teacher."}
      submitLabel={offering ? "Save" : "Add offering"}
      saved={offering ? "Changes saved" : "Offering added"}
      check={form.check}
      save={async () => {
        const v = form.values;
        onSaved(
          await save<Offering>("/api/offerings", offering?.id, {
            courseId: Number(v.courseId),
            termId: Number(v.termId),
            teacherId: v.teacherId ? Number(v.teacherId) : null,
            batchId: v.batchId ? Number(v.batchId) : null,
            capacity: v.capacity ? Number(v.capacity) : null,
            startDate: v.startDate || null,
            endDate: v.endDate || null,
            status: v.status,
          })
        );
      }}
    >
      <Field label="Course" error={form.errors.courseId}>
        <Combobox
          options={courses.map((c) => ({ value: String(c.id), label: `${c.code} ${c.name}` }))}
          value={form.values.courseId}
          onChange={(id) => form.set("courseId", id)}
          onBlur={() => form.visit("courseId")}
          placeholder="Search code or name"
        />
      </Field>
      <Field label="Term" error={form.errors.termId}>
        <Select {...form.text("termId")}>
          <option value="">Choose a term</option>
          {terms.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
              {t.current ? " (current)" : ""}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Teacher" optional>
        <Select {...form.text("teacherId")}>
          <option value="">No teacher yet</option>
          {teachers.map((t) => (
            <option key={t.id} value={t.id}>
              {fullName(t)}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Batch" hint="Only students of this batch can be enrolled.">
        <Select {...form.text("batchId")}>
          <option value="">All batches</option>
          {batches.map((b) => (
            <option key={b.id} value={b.id}>
              {batchLabel(b)}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Places" optional hint="Leave empty for no limit." error={form.errors.capacity}>
        <Input inputMode="numeric" {...form.text("capacity")} />
      </Field>
      <Field label="Starts" optional hint="Leave empty to use the dates of the term." error={form.errors.startDate}>
        <DatePicker
          value={form.values.startDate}
          onChange={(day) => form.set("startDate", day)}
          onBlur={() => form.visit("startDate")}
        />
      </Field>
      <Field label="Ends" optional error={form.errors.endDate}>
        <DatePicker
          value={form.values.endDate}
          onChange={(day) => form.set("endDate", day)}
          onBlur={() => form.visit("endDate")}
        />
      </Field>
      <Field label="Status">
        <Select {...form.text("status")}>
          <option value="OPEN">Open</option>
          <option value="CLOSED">Closed, no more students</option>
        </Select>
      </Field>
    </FormSheet>
  );
}
