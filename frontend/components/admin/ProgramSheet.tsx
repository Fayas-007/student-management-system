"use client";

import { Field } from "@/components/ui/Field";
import { FormSheet } from "@/components/ui/FormSheet";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { useForm } from "@/hooks/useForm";
import { save } from "@/lib/save";
import { longTitle, programTitles } from "@/lib/titles";
import type { Department, Program } from "@/lib/types";
import { required, shortCodeProblem, titleProblem, wholeNumber } from "@/lib/validate";

export function ProgramSheet({
  open,
  program,
  departments,
  onClose,
  onSaved,
}: {
  open: boolean;
  program: Program | null;
  departments: Department[];
  onClose: () => void;
  onSaved: (program: Program) => void;
}) {
  // A program from before the list of titles keeps its own until somebody changes it.
  const own = program?.level;
  const titles = own && !programTitles.includes(own) ? [own, ...programTitles] : programTitles;

  const form = useForm(
    {
      name: program?.name ?? "",
      code: program?.code ?? "",
      departmentId: String(program?.departmentId ?? ""),
      level: program?.level ?? "",
      durationMonths: String(program?.durationMonths ?? ""),
      description: program?.description ?? "",
      status: program?.status ?? "ACTIVE",
    },
    (v) => ({
      name: titleProblem(v.name, "Enter a name."),
      code: shortCodeProblem(v.code),
      departmentId: required(v.departmentId, "Choose a department."),
      level: required(v.level, "Choose a title."),
      durationMonths: wholeNumber(v.durationMonths, 1, 120),
    })
  );

  return (
    <FormSheet
      open={open}
      onClose={onClose}
      title={program ? `Edit ${program.name}` : "Add program"}
      submitLabel={program ? "Save" : "Add program"}
      saved={`${form.values.name.trim()} was ${program ? "saved" : "added"}`}
      check={form.check}
      changed={form.changed}
      save={async () => {
        const v = form.values;
        onSaved(
          await save<Program>("/api/programs", program?.id, {
            ...v,
            departmentId: Number(v.departmentId),
            durationMonths: Number(v.durationMonths),
          })
        );
      }}
    >
      <Field label="Name" error={form.errors.name}>
        <Input maxLength={150} placeholder="HND in Computing" {...form.text("name")} />
      </Field>
      <div className="grid grid-cols-2 items-start gap-4">
        <Field label="Code" error={form.errors.code}>
          <Input maxLength={20} placeholder="HNDC" {...form.text("code")} />
        </Field>
        <Field label="Title" error={form.errors.level}>
          <Select {...form.text("level")}>
            <option value="">Choose a title</option>
            {titles.map((title) => (
              <option key={title} value={title}>
                {longTitle(title)}
              </option>
            ))}
          </Select>
        </Field>
      </div>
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
      <Field
        label="Length in months"
        hint="Gives each batch its expected end date."
        error={form.errors.durationMonths}
      >
        <Input inputMode="numeric" placeholder="24" {...form.text("durationMonths")} />
      </Field>
      <Field label="Description" optional>
        <Textarea maxLength={500} {...form.text("description")} />
      </Field>
      {program && (
        <Field label="Status" hint="An archived program can't get new batches.">
          <Select {...form.text("status")}>
            <option value="ACTIVE">Active</option>
            <option value="ARCHIVED">Archived</option>
          </Select>
        </Field>
      )}
    </FormSheet>
  );
}
