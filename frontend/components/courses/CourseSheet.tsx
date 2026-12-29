"use client";

import { Field } from "@/components/ui/Field";
import { FormSheet } from "@/components/ui/FormSheet";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { useForm } from "@/hooks/useForm";
import { save } from "@/lib/save";
import type { Course, Department } from "@/lib/types";
import { required, shortCodeProblem, titleProblem, wholeNumber } from "@/lib/validate";

export function CourseSheet({
  open,
  course,
  departments,
  onClose,
  onSaved,
}: {
  open: boolean;
  // null adds a new course
  course: Course | null;
  departments: Department[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const form = useForm(
    {
      departmentId: String(course?.departmentId ?? (departments.length === 1 ? departments[0].id : "")),
      code: course?.code ?? "",
      name: course?.name ?? "",
      credits: String(course?.credits ?? 3),
      description: course?.description ?? "",
    },
    (v) => ({
      departmentId: required(v.departmentId, "Choose a department."),
      code: shortCodeProblem(v.code),
      name: titleProblem(v.name, "Enter a name."),
      credits: wholeNumber(v.credits, 1, 10),
    })
  );

  return (
    <FormSheet
      open={open}
      onClose={onClose}
      title={course ? `Edit ${course.code}` : "Add subject"}
      submitLabel={course ? "Save" : "Add subject"}
      saved={`${form.values.name.trim()} was ${course ? "saved" : "added"}`}
      check={form.check}
      changed={form.changed}
      save={async () => {
        const v = form.values;
        await save<Course>("/api/courses", course?.id, {
          departmentId: Number(v.departmentId),
          code: v.code.trim().toUpperCase(),
          name: v.name.trim(),
          credits: Number(v.credits),
          description: v.description.trim() || null,
        });
        onSaved();
      }}
    >
      <Field label="Department" error={form.errors.departmentId}>
        <Select {...form.text("departmentId")}>
          <option value="">Choose a department</option>
          {departments.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </Select>
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Code" error={form.errors.code}>
          <Input maxLength={20} placeholder="CS205" {...form.text("code")} />
        </Field>
        <Field label="Credits" error={form.errors.credits}>
          <Input inputMode="numeric" {...form.text("credits")} />
        </Field>
      </div>
      <Field label="Name" error={form.errors.name}>
        <Input maxLength={150} placeholder="Database Systems" {...form.text("name")} />
      </Field>
      <Field label="Description" optional hint="Students see this in the subject catalog.">
        <Textarea rows={5} maxLength={5000} {...form.text("description")} />
      </Field>
    </FormSheet>
  );
}
