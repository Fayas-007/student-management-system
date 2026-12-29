"use client";

import { Combobox } from "@/components/ui/Combobox";
import { Field } from "@/components/ui/Field";
import { FormSheet } from "@/components/ui/FormSheet";
import { Input, Select } from "@/components/ui/Input";
import { Alert } from "@/components/ui/Alert";
import { TextLink } from "@/components/ui/TextLink";
import { Skeleton } from "@/components/ui/States";
import { useForm } from "@/hooks/useForm";
import { useLoad } from "@/hooks/useLoad";
import { read } from "@/lib/api";
import { fullName, offeringDetail, offeringLabel } from "@/lib/labels";
import { save } from "@/lib/save";
import type { Enrollment, Offering, Student } from "@/lib/types";
import { required } from "@/lib/validate";

async function loadChoices() {
  const [students, offerings, enrollments] = await Promise.all([
    read<Student[]>("/api/students"),
    read<Offering[]>("/api/offerings"),
    read<Enrollment[]>("/api/enrollments"),
  ]);
  return { students, offerings, enrollments };
}

type Choices = Awaited<ReturnType<typeof loadChoices>>;

type Props = {
  open: boolean;
  // null enrolls a student
  enrollment: Enrollment | null;
  // Set on the page of one offering
  offeringId?: number;
  onClose: () => void;
  onSaved: () => void;
};

// Enrolls one student, or changes the offering and the grade of an enrollment.
// Render it only when it is needed: it loads all students and offerings.
export function EnrollSheet(props: Props) {
  const choices = useLoad(loadChoices);

  // A new form once the lists are there.
  return <EnrollForm key={choices.data ? "ready" : "loading"} {...props} choices={choices.data} error={choices.error} />;
}

function EnrollForm({
  open,
  enrollment,
  offeringId,
  onClose,
  onSaved,
  choices,
  error,
}: Props & { choices: Choices | null; error: string }) {
  const fixed = choices?.offerings.find((o) => o.id === offeringId);
  const form = useForm(
    {
      studentId: String(enrollment?.studentId ?? ""),
      courseId: String(enrollment?.courseId ?? fixed?.courseId ?? ""),
      offeringId: String(enrollment?.offeringId ?? offeringId ?? ""),
      grade: enrollment?.grade ?? "",
    },
    (v) => ({
      studentId: required(v.studentId, "Choose a student."),
      courseId: required(v.courseId, "Choose a subject."),
      offeringId: required(v.offeringId, "Choose when the subject runs."),
    })
  );
  const { values } = form;

  const student = choices?.students.find((s) => String(s.id) === values.studentId);
  const courses = new Map(choices?.offerings.map((o) => [o.courseId, offeringLabel(o)]));
  const offerings = choices?.offerings.filter((o) => String(o.courseId) === values.courseId) ?? [];

  // Why this student can't join an offering. The server checks the same rules.
  function blocked(offering: Offering) {
    if (!choices || offering.id === enrollment?.offeringId) return undefined;

    const taken = choices.enrollments.some((e) => {
      if (e.id === enrollment?.id || e.studentId !== student?.id || e.courseId !== offering.courseId) return false;
      return choices.offerings.find((o) => o.id === e.offeringId)?.termId === offering.termId;
    });

    if (taken) return "already in this subject this term";
    if (student && offering.batchId !== null && !student.programs.some((p) => p.batchId === offering.batchId)) return "other batch";
    if (offering.status === "CLOSED") return "closed";
    if (offering.capacity !== null && offering.enrolledCount >= offering.capacity) return "full";
  }

  const reason = fixed && student && blocked(fixed);

  return (
    <FormSheet
      open={open}
      onClose={onClose}
      title={enrollment ? "Edit enrollment" : "Enroll a student"}
      description={
        enrollment
          ? `${enrollment.studentName} in ${enrollment.courseCode}`
          : fixed && `In ${offeringLabel(fixed)}, ${fixed.termName}`
      }
      submitLabel={enrollment ? "Save" : "Enroll student"}
      saved={enrollment ? "The enrollment was saved" : `${student ? fullName(student) : "The student"} was enrolled`}
      check={(element) => choices !== null && form.check(element)}
      changed={form.changed}
      save={async () => {
        await save("/api/enrollments", enrollment?.id, {
          studentId: Number(values.studentId),
          offeringId: Number(values.offeringId),
          grade: values.grade.trim() || null,
        });
        onSaved();
      }}
    >
      {error && <Alert>{error}</Alert>}
      {!choices && !error && <Skeleton className="h-40 w-full" />}

      {choices && (
        <>
          {!enrollment && (
            <Field label="Student" error={form.errors.studentId ?? (reason && `Not possible: ${reason}.`)}>
              <Combobox
                options={choices.students.map((s) => ({
                  value: String(s.id),
                  label: fullName(s),
                  detail: `${s.email}, ${s.programs.flatMap((p) => (p.batchName ? `batch ${p.batchName}` : [])).join(" and ") || "no batch"}`,
                }))}
                value={values.studentId}
                onChange={(id) => form.set("studentId", id)}
                onBlur={() => form.visit("studentId")}
                placeholder="Search name or email"
              />
            </Field>
          )}

          {!offeringId && (
            <>
              <Field label="Subject" error={form.errors.courseId}>
                <Combobox
                  options={[...courses].map(([id, label]) => ({ value: String(id), label }))}
                  value={values.courseId}
                  onChange={(id) => {
                    form.set("courseId", id);
                    // When the course runs only once, there is nothing to choose.
                    const open = choices.offerings.filter((o) => String(o.courseId) === id && !blocked(o));
                    form.set("offeringId", open.length === 1 ? String(open[0].id) : "");
                  }}
                  onBlur={() => form.visit("courseId")}
                  placeholder="Search code or name"
                  emptyText="No such subject is offered"
                />
              </Field>
              <Field label="Term, batch and teacher" error={form.errors.offeringId}>
                <Select {...form.text("offeringId")} disabled={!values.courseId}>
                  <option value="">{values.courseId ? "Choose one" : "Choose a subject first"}</option>
                  {offerings.map((o) => {
                    const why = blocked(o);
                    return (
                      <option key={o.id} value={o.id} disabled={why !== undefined}>
                        {offeringDetail(o)}
                        {why ? ` (${why})` : ""}
                      </option>
                    );
                  })}
                </Select>
              </Field>
              {!enrollment && (
                <p className="text-sm text-muted">
                  A subject that is not in the list has to be offered first, on{" "}
                  <TextLink href="/dashboard/offerings">Subject offerings</TextLink>.
                </p>
              )}
            </>
          )}

          {enrollment && (
            <Field label="Grade" optional hint="A grade of the grade scale, like A or B+. Publishing the results of the subject replaces it.">
              <Input maxLength={5} {...form.text("grade")} className="w-24" />
            </Field>
          )}
        </>
      )}
    </FormSheet>
  );
}
