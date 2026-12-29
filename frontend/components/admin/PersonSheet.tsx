"use client";

import { useCallback, useState } from "react";
import { Alert } from "@/components/ui/Alert";
import { PastStudyFields, pastBody, pastProblem, pastValues } from "./PastStudyFields";
import { ProgramFields, type ProgramValues, programBody, programProblems, programValues } from "./ProgramFields";
import { DatePicker } from "@/components/ui/DatePicker";
import { Field } from "@/components/ui/Field";
import { FormSheet } from "@/components/ui/FormSheet";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/States";
import { useForm } from "@/hooks/useForm";
import { useLoad } from "@/hooks/useLoad";
import { setStoredValue } from "@/hooks/useStoredValue";
import { api, read } from "@/lib/api";
import { today } from "@/lib/format";
import { fullName, roleLabels } from "@/lib/labels";
import { makePassword } from "@/lib/password";
import { save } from "@/lib/save";
import { currentPrograms } from "@/lib/studies";
import type { Batch, Department, Program, Student, User } from "@/lib/types";
import { emailProblem, nameProblem, newPasswordProblem, phoneProblem } from "@/lib/validate";
import { birthDateProblem, yearsLater } from "@/lib/validateDates";

type Props = {
  open: boolean;
  // null adds a new person
  person: User | null;
  departments: Department[];
  onClose: () => void;
  onSaved: () => void;
};

type Choices = { programs: Program[]; batches: Batch[]; student: Student | null };

// Adds or changes an account. A student also has programs and past studies, which are
// loaded when the form opens.
export function PersonSheet(props: Props) {
  const [opened] = useState(props.open);
  const studentId = props.person?.studentId;
  const choices = useLoad(
    useCallback(async (): Promise<Choices | null> => {
      if (!opened) return null;
      const [programs, batches, student] = await Promise.all([
        read<Program[]>("/api/programs"),
        read<Batch[]>("/api/batches"),
        studentId ? api<Student>(`/api/students/${studentId}`) : null,
      ]);
      return { programs, batches, student };
    }, [opened, studentId])
  );

  // A new form once the programs of the student are there.
  return <PersonForm key={choices.data ? "ready" : "loading"} {...props} choices={choices.data} error={choices.error} />;
}

function PersonForm({ open, person, departments, onClose, onSaved, choices, error }: Props & { choices: Choices | null; error: string }) {
  const student = choices?.student;
  const finished = student?.programs.filter((p) => p.finished) ?? [];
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
      ...programValues(student ? currentPrograms(student) : []),
      past: pastValues(student?.pastStudies ?? []),
    },
    (v) => ({
      firstName: v.role === "ADMIN" ? undefined : nameProblem(v.firstName, "Enter the first name."),
      lastName:
        v.role === "ADMIN" ? undefined : nameProblem(v.lastName, v.role === "STUDENT" ? "Enter the last name." : undefined),
      email: emailProblem(v.email),
      password: person && !v.password ? undefined : newPasswordProblem(v.password, v.email),
      phone: v.role === "ADMIN" ? undefined : phoneProblem(v.phone),
      dateOfBirth:
        v.role === "STUDENT" && v.dateOfBirth ? birthDateProblem(v.dateOfBirth) : undefined,
      ...(v.role === "STUDENT" && {
        ...programProblems(v, finished.length > 0),
        past: pastProblem(v.past),
      }),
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
      // Empty text clears a value.
      ...(role === "STUDENT" && {
        phone: v.phone.trim(),
        dateOfBirth: v.dateOfBirth || null,
        address: v.address.trim(),
        programs: programBody(v),
        pastStudies: pastBody(v.past),
      }),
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
      title={person ? `Edit ${fullName(person) || person.email}` : "Add user"}
      submitLabel={person ? "Save" : "Add user"}
      saved={`${fullName(form.values) || form.values.email.trim()} was ${person ? "saved" : "added"}`}
      check={(element) => choices !== null && form.check(element)}
      changed={form.changed}
      save={submit}
    >
      {error && <Alert>{error}</Alert>}
      {!choices && !error && <Skeleton className="h-80 w-full" />}
      {choices && fields(choices)}
    </FormSheet>
  );

  function fields({ programs, batches }: Choices) {
    return (
      <>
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
          Saving removes the {roleLabels[person.role].toLowerCase()} profile of this user and starts a new one.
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
        label={person ? "New password" : "First password"}
        optional={person !== null}
        hint={
          person
            ? "Leave empty to keep the current one."
            : "Note it now and give it to the user. They can change it after signing in."
        }
        action={
          <button
            type="button"
            onClick={() => form.set("password", makePassword())}
            className="rounded-control text-ui font-medium text-accent hover:underline"
          >
            Generate
          </button>
        }
        error={form.errors.password}
      >
        {/* Readable, because the administrator hands it over. */}
        <Input autoComplete="off" spellCheck={false} maxLength={72} {...form.text("password")} />
      </Field>

      {role !== "ADMIN" && (
        <Field label="Phone" optional error={form.errors.phone}>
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
              min={yearsLater(today(), -100)}
              max={yearsLater(today(), -14)}
              onChange={(day) => form.set("dateOfBirth", day)}
              onBlur={() => form.visit("dateOfBirth")}
            />
          </Field>
          <Field label="Address" optional>
            <Textarea rows={3} maxLength={1000} {...form.text("address")} />
          </Field>

          <h3 className="border-t border-line pt-5 text-base font-semibold">Studies now</h3>
          {finished.length > 0 && (
            <p className="text-sm text-muted">Completed here: {finished.map((p) => p.programName).join(", ")}.</p>
          )}
          <ProgramFields
            values={form.values}
            errors={form.errors}
            programs={programs}
            batches={batches}
            onChange={(changes) => {
              for (const [key, value] of Object.entries(changes)) form.set(key as keyof ProgramValues, value);
            }}
          />

          <h3 className="border-t border-line pt-5 text-base font-semibold">
            Past studies <span className="text-ui font-normal text-muted">(optional)</span>
          </h3>
          <PastStudyFields list={form.values.past} showErrors={Boolean(form.errors.past)} onChange={(past) => form.set("past", past)} />
        </>
      )}
      </>
    );
  }
}
