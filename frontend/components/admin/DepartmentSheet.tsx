"use client";

import { Field } from "@/components/ui/Field";
import { FormSheet } from "@/components/ui/FormSheet";
import { Input, Textarea } from "@/components/ui/Input";
import { useForm } from "@/hooks/useForm";
import { save } from "@/lib/save";
import type { Department } from "@/lib/types";
import { titleProblem } from "@/lib/validate";

export function DepartmentSheet({
  open,
  department,
  onClose,
  onSaved,
}: {
  open: boolean;
  department: Department | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const form = useForm(
    { name: department?.name ?? "", description: department?.description ?? "" },
    (v) => ({ name: titleProblem(v.name, "Enter a name.") })
  );

  return (
    <FormSheet
      open={open}
      onClose={onClose}
      title={department ? `Edit ${department.name}` : "Add department"}
      submitLabel={department ? "Save" : "Add department"}
      saved={`${form.values.name.trim()} was ${department ? "saved" : "added"}`}
      check={form.check}
      changed={form.changed}
      save={async () => {
        await save("/api/departments", department?.id, {
          name: form.values.name.trim(),
          description: form.values.description.trim(),
        });
        onSaved();
      }}
    >
      <Field label="Name" error={form.errors.name}>
        <Input maxLength={100} {...form.text("name")} />
      </Field>
      <Field label="Description" optional>
        <Textarea maxLength={5000} {...form.text("description")} />
      </Field>
    </FormSheet>
  );
}
