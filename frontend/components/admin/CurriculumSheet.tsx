"use client";

import { Combobox } from "@/components/ui/Combobox";
import { Field } from "@/components/ui/Field";
import { FormSheet } from "@/components/ui/FormSheet";
import { Input, Select } from "@/components/ui/Input";
import { useForm } from "@/hooks/useForm";
import { api } from "@/lib/api";
import type { Course, Program, ProgramCourse } from "@/lib/types";
import { required, wholeNumber } from "@/lib/validate";

// Adds a course to a program, or changes its semester and type.
export function CurriculumSheet({
  open,
  program,
  item,
  courses,
  taken,
  onClose,
  onSaved,
}: {
  open: boolean;
  program: Program;
  item: ProgramCourse | null;
  courses: Course[];
  // Courses that the program already has
  taken: ProgramCourse[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const last = Math.max(1, ...taken.map((t) => t.semester));
  const form = useForm(
    {
      courseId: String(item?.courseId ?? ""),
      semester: String(item?.semester ?? last),
      core: item?.core === false ? "elective" : "core",
    },
    (v) => ({
      courseId: required(v.courseId, "Choose a subject."),
      semester: wholeNumber(v.semester, 1, 20),
    })
  );

  const used = new Set(taken.map((t) => t.courseId));

  return (
    <FormSheet
      open={open}
      onClose={onClose}
      title={item ? `Edit ${item.courseCode}` : "Add subject"}
      description={program.name}
      submitLabel={item ? "Save" : "Add subject"}
      saved={`${item?.courseName ?? courses.find((c) => String(c.id) === form.values.courseId)?.name} was ${item ? "saved" : `added to ${program.name}`}`}
      check={form.check}
      changed={form.changed}
      save={async () => {
        const body = { semester: Number(form.values.semester), core: form.values.core === "core" };
        const path = `/api/programs/${program.id}/courses`;

        if (item) {
          await api(`${path}/${item.courseId}`, { method: "PUT", body: JSON.stringify(body) });
        } else {
          await api(path, {
            method: "POST",
            body: JSON.stringify({ ...body, courseId: Number(form.values.courseId) }),
          });
        }
        onSaved();
      }}
    >
      {!item && (
        <Field label="Subject" error={form.errors.courseId}>
          <Combobox
            placeholder="Search code or name"
            emptyText="No subject matches. Add it on the Subjects page first."
            options={courses
              .filter((c) => !used.has(c.id))
              .map((c) => ({ value: String(c.id), label: c.name, detail: c.code }))}
            value={form.values.courseId}
            onChange={(id) => form.set("courseId", id)}
            onBlur={() => form.visit("courseId")}
          />
        </Field>
      )}
      <Field label="Semester of the program" error={form.errors.semester}>
        <Input inputMode="numeric" {...form.text("semester")} />
      </Field>
      <Field label="Type">
        <Select {...form.text("core")}>
          <option value="core">Core</option>
          <option value="elective">Elective</option>
        </Select>
      </Field>
    </FormSheet>
  );
}
