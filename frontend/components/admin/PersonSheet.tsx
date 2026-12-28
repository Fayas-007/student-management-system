"use client";

import { Alert } from "@/components/ui/Alert";
import { DatePicker, parseDay } from "@/components/ui/DatePicker";
import { Field } from "@/components/ui/Field";
import { FormSheet } from "@/components/ui/FormSheet";
import { Input, PasswordInput, Select, Textarea } from "@/components/ui/Input";
import { useForm } from "@/hooks/useForm";
import { setStoredValue } from "@/hooks/useStoredValue";
import { today } from "@/lib/format";
import { fullName, roleLabels } from "@/lib/labels";
import { save } from "@/lib/save";
import type { Department, User } from "@/lib/types";
import { emailProblem, newPasswordProblem, required } from "@/lib/validate";

export function PersonSheet({
  open,
  person,
  departments,
  onClose,
  onSaved,
}: {
  open: boolean;
  // null adds a new person
  person: User | null;
  departments: Department[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const form = useForm(
    {
      role: person?.role ?? ("STUDENT" as User["role"]),
      firstName: person?.firstName ?? "",
      lastName: person?.lastName ?? "",
      email: person?.email ?? "",
      password: "",
      phone: person?.phone ?? "",
      dateOfBirth: person?.dateOfBirth ?? "",
      address: person?.address ?? "",
      departmentId: String(person?.departmentId ?? ""),
      jobTitle: person?.jobTitle ?? "",
    },
    (v) => ({
      firstName: v.role === "ADMIN" ? undefined : required(v.firstName, "Enter the first name."),
      lastName: v.role === "STUDENT" ? required(v.lastName, "Enter the last name.") : undefined,
      email: emailProblem(v.email),
      password: person && !v.password ? undefined : newPasswordProblem(v.password),
      dateOfBirth:
        v.role === "STUDENT" && v.dateOfBirth && (!parseDay(v.dateOfBirth) || v.dateOfBirth > today())
          ? "Enter a date in the past, like 9 Jan 2004."
          : undefined,
    })
  );
  const { role } = form.values;
  const roleChanged = person !== null && person.role !== role;

  async function submit() {
    const v = form.values;

    const result = await save<User>("/api/users", person?.id, {
      role,
      email: v.email.trim(),
      ...(v.password && { password: v.password }),
      firstName: v.firstName.trim(),
      lastName: v.lastName.trim(),
      ...(role === "STUDENT" && {
        phone: v.phone.trim() || null,
        dateOfBirth: v.dateOfBirth || null,
        address: v.address.trim() || null,
      }),
      // Empty text clears a value of a teacher.
      ...(role === "TEACHER" && {
        phone: v.phone.trim(),
        jobTitle: v.jobTitle.trim(),
        departmentId: v.departmentId ? Number(v.departmentId) : null,
      }),
    });

    // Administrators who change their own email get a new login token.
    if (result.token) {
      setStoredValue("token", result.token);
      setStoredValue("email", result.email);
    }

    onSaved();
  }

  return (
    <FormSheet
      open={open}
      onClose={onClose}
      title={person ? `Edit ${fullName(person) || person.email}` : "Add person"}
      submitLabel={person ? "Save" : "Add person"}
      saved={person ? "Changes saved" : "Person added"}
      check={form.check}
      save={submit}
    >
      <Field
        label="Role"
        hint={person?.role === "ADMIN" ? "The role of an administrator can't change." : undefined}
      >
        <Select {...form.text("role")} disabled={person?.role === "ADMIN"}>
          {Object.entries(roleLabels).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </Select>
      </Field>

      {roleChanged && (
        <Alert tone="warn">
          Saving removes the {roleLabels[person.role].toLowerCase()} profile of this person and starts a new one.
        </Alert>
      )}

      {role !== "ADMIN" && (
        <div className="grid grid-cols-2 gap-4">
          <Field label="First name" error={form.errors.firstName}>
            <Input maxLength={100} {...form.text("firstName")} />
          </Field>
          <Field label="Last name" optional={role === "TEACHER"} error={form.errors.lastName}>
            <Input maxLength={100} {...form.text("lastName")} />
          </Field>
        </div>
      )}

      <Field label="Email" error={form.errors.email}>
        <Input type="email" maxLength={150} autoComplete="off" {...form.text("email")} />
      </Field>

      <Field
        label={person ? "New password" : "Password"}
        optional={person !== null}
        hint={person ? "Leave empty to keep the current one." : "At least 8 characters."}
        error={form.errors.password}
      >
        <PasswordInput autoComplete="new-password" {...form.text("password")} />
      </Field>

      {role !== "ADMIN" && (
        <Field label="Phone" optional>
          <Input type="tel" maxLength={20} {...form.text("phone")} />
        </Field>
      )}

      {role === "TEACHER" && (
        <>
          <Field label="Department" optional>
            <Select {...form.text("departmentId")}>
              <option value="">None</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Job title" optional>
            <Input maxLength={100} placeholder="Senior lecturer" {...form.text("jobTitle")} />
          </Field>
        </>
      )}

      {role === "STUDENT" && (
        <>
          <Field label="Date of birth" optional error={form.errors.dateOfBirth}>
            <DatePicker
              value={form.values.dateOfBirth}
              max={today()}
              onChange={(day) => form.set("dateOfBirth", day)}
              onBlur={() => form.visit("dateOfBirth")}
            />
          </Field>
          <Field label="Address" optional>
            <Textarea rows={3} {...form.text("address")} />
          </Field>
        </>
      )}
    </FormSheet>
  );
}
