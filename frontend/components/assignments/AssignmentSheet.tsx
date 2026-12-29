"use client";

import { Checkbox } from "@/components/ui/Checkbox";
import { Combobox } from "@/components/ui/Combobox";
import { DatePicker, parseDay } from "@/components/ui/DatePicker";
import { Field } from "@/components/ui/Field";
import { FormSheet } from "@/components/ui/FormSheet";
import { Input, Select, Textarea } from "@/components/ui/Input";
import { useForm } from "@/hooks/useForm";
import { assignmentBody } from "@/lib/assignments";
import { joinDateTime, splitDateTime, today } from "@/lib/format";
import { offeringDetail, offeringLabel } from "@/lib/labels";
import { save } from "@/lib/save";
import type { Assignment, Offering } from "@/lib/types";
import { decimal, required, titleProblem } from "@/lib/validate";
import { yearsLater } from "@/lib/validateDates";

function dueProblem(day: string, clock: string, isNew: boolean) {
  if (!parseDay(day)) return "Enter a date like 9 Jan 2026.";
  if (isNew && clock && new Date(joinDateTime(day, clock)) <= new Date()) return "This time has passed. Choose a later one.";
  return day > yearsLater(today(), 2) || day < yearsLater(today(), -2)
    ? "This is more than 2 years away. Check the year."
    : undefined;
}

export function AssignmentSheet({
  open,
  assignment,
  offerings = [],
  offeringId,
  onClose,
  onSaved,
}: {
  open: boolean;
  // null adds a new assignment
  assignment: Assignment | null;
  // Needed for a new assignment, unless offeringId is set
  offerings?: Offering[];
  offeringId?: number;
  onClose: () => void;
  onSaved: (assignment: Assignment) => void;
}) {
  const due = assignment && splitDateTime(assignment.dueAt);
  const form = useForm(
    {
      offeringId: String(assignment?.offeringId ?? offeringId ?? (offerings.length === 1 ? offerings[0].id : "")),
      title: assignment?.title ?? "",
      description: assignment?.description ?? "",
      day: due?.day ?? "",
      clock: due?.clock ?? "23:59",
      maxMarks: String(assignment?.maxMarks ?? 100),
      weightPercent: String(assignment?.weightPercent ?? 0),
      allowLate: assignment?.allowLate ?? false,
      status: assignment?.status ?? ("DRAFT" as Assignment["status"]),
    },
    (v) => ({
      offeringId: required(v.offeringId, "Choose a subject."),
      title: titleProblem(v.title, "Enter a title."),
      day: due && v.day === due.day && v.clock === due.clock ? undefined : dueProblem(v.day, v.clock, !assignment),
      clock: required(v.clock, "Enter a time."),
      maxMarks: decimal(v.maxMarks, 1, 9999),
      weightPercent: decimal(v.weightPercent, 0, 100),
    })
  );

  return (
    <FormSheet
      open={open}
      onClose={onClose}
      title={assignment ? "Edit assignment" : "New assignment"}
      description={assignment && `${assignment.courseCode} ${assignment.courseName}, ${assignment.termName}`}
      submitLabel={assignment ? "Save" : "Create assignment"}
      saved={`${form.values.title.trim()} was ${assignment ? "saved" : form.values.status === "DRAFT" ? "saved as a draft" : "published"}`}
      check={form.check}
      changed={form.changed}
      save={async () => {
        const body = assignmentBody(form.values);
        onSaved(
          await save<Assignment>(
            "/api/assignments",
            assignment?.id,
            assignment ? body : { ...body, offeringId: Number(form.values.offeringId) }
          )
        );
      }}
    >
      {!assignment && !offeringId && (
        <Field label="Subject" error={form.errors.offeringId}>
          <Combobox
            options={offerings.map((o) => ({ value: String(o.id), label: offeringLabel(o), detail: offeringDetail(o) }))}
            value={form.values.offeringId}
            onChange={(id) => form.set("offeringId", id)}
            onBlur={() => form.visit("offeringId")}
            placeholder="Search code or name"
            emptyText="No such subject is offered"
          />
        </Field>
      )}
      <Field label="Title" error={form.errors.title}>
        <Input maxLength={200} {...form.text("title")} />
      </Field>
      <Field label="Instructions" optional>
        <Textarea rows={6} maxLength={10000} {...form.text("description")} />
      </Field>
      <div className="grid grid-cols-[1fr_8rem] gap-4">
        <Field label="Due date" error={form.errors.day}>
          <DatePicker
            value={form.values.day}
            onChange={(day) => form.set("day", day)}
            onBlur={() => form.visit("day")}
          />
        </Field>
        <Field label="Time" error={form.errors.clock}>
          <Input type="time" {...form.text("clock")} />
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <Field label="Highest marks" error={form.errors.maxMarks}>
          <Input inputMode="decimal" {...form.text("maxMarks")} />
        </Field>
        <Field label="Weight, %" hint="Part of the final result." error={form.errors.weightPercent}>
          <Input inputMode="decimal" {...form.text("weightPercent")} />
        </Field>
      </div>
      <Checkbox checked={form.values.allowLate} onChange={(on) => form.set("allowLate", on)}>
        Accept late work, marked as late
      </Checkbox>
      <Field
        label="Status"
        hint={assignment ? undefined : "Keep it as a draft to add files on the next page before students see it."}
      >
        <Select {...form.text("status")}>
          <option value="DRAFT">Draft, hidden from students</option>
          <option value="PUBLISHED">Published</option>
          {assignment && <option value="CLOSED">Closed, no more work accepted</option>}
        </Select>
      </Field>
    </FormSheet>
  );
}
