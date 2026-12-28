"use client";

import { Info, Pencil, Plus, UserMinus } from "lucide-react";
import { useParams } from "next/navigation";
import { useCallback, useState } from "react";
import { AddStudentsSheet } from "@/components/admin/AddStudentsSheet";
import { BatchSheet } from "@/components/admin/BatchSheet";
import { CurriculumOfferingsSheet } from "@/components/admin/CurriculumOfferingsSheet";
import { StudentSheet } from "@/components/students/StudentSheet";
import { Button } from "@/components/ui/Button";
import { CourseCell, PartCell, PersonCell } from "@/components/ui/Cells";
import { DataTable } from "@/components/ui/DataTable";
import { DetailPage, WithSide } from "@/components/ui/DetailPage";
import { Details } from "@/components/ui/Details";
import { PageHeader, Panel } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/States";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Tabs } from "@/components/ui/Tabs";
import { TextLink } from "@/components/ui/TextLink";
import { useToast } from "@/components/ui/Toast";
import { useLoad } from "@/hooks/useLoad";
import { useSheet } from "@/hooks/useSheet";
import { read } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { formatDate, formatRelative } from "@/lib/format";
import { fullName, offeringLabel } from "@/lib/labels";
import { remove } from "@/lib/save";
import type { Batch, Offering, Program, Student } from "@/lib/types";

export default function BatchPage() {
  const { id } = useParams<{ id: string }>();
  const toast = useToast();
  const [tab, setTab] = useState<"students" | "offerings">("students");

  const state = useLoad(
    useCallback(async () => {
      const [batches, students, offerings, programs] = await Promise.all([
        read<Batch[]>("/api/batches"),
        read<Student[]>(`/api/batches/${id}/students`),
        read<Offering[]>("/api/offerings"),
        read<Program[]>("/api/programs"),
      ]);
      const batch = batches.find((b) => b.id === Number(id));
      if (!batch) throw new Error("There is no such batch. It may be deleted.");

      return { batch, batches, students, programs, offerings: offerings.filter((o) => o.batchId === batch.id) };
    }, [id])
  );
  const editor = useSheet<Batch>();
  const viewer = useSheet<number>();
  const adder = useSheet<null>();
  const creator = useSheet<null>();

  async function removeStudent(student: Student, batch: Batch) {
    try {
      await remove(`/api/batches/${batch.id}/students/${student.id}`);
      toast(`${fullName(student)} removed from batch ${batch.name}`);
      void state.reload();
    } catch (e) {
      toast(errorMessage(e, "Could not remove the student."), "danger");
    }
  }

  return (
    <DetailPage what="batch" state={state} name={(d) => d.batch.name}>
      {({ batch, students, offerings, programs, batches }) => (
        <>
          <PageHeader
            title={`Batch ${batch.name}`}
            badge={<StatusBadge status={batch.status} />}
            description={batch.programName ?? "This batch has no program yet. Edit it to choose one."}
            actions={
              <Button onClick={() => editor.show(batch)}>
                <Pencil aria-hidden className="size-4" />
                Edit
              </Button>
            }
          />

          <WithSide
            side={
              <Panel title="Details" icon={Info} tone="slate">
                <Details
                  items={[
                    [
                      "Program",
                      batch.programId && (
                        <TextLink href={`/dashboard/programs/${batch.programId}`}>{batch.programName}</TextLink>
                      ),
                    ],
                    ["Department", batch.departmentName],
                    ["Starts", batch.startDate && formatDate(batch.startDate)],
                    [
                      "Expected end",
                      batch.expectedEndDate && (
                        <>
                          {formatDate(batch.expectedEndDate)}
                          {batch.status === "ACTIVE" && (
                            <span className="block text-muted">{formatRelative(batch.expectedEndDate)}</span>
                          )}
                        </>
                      ),
                    ],
                  ]}
                />
              </Panel>
            }
          >
            <Tabs
              label="Batch"
              value={tab}
              onChange={setTab}
              tabs={[
                { key: "students", label: "Students", count: students.length },
                { key: "offerings", label: "Course offerings", count: offerings.length },
              ]}
            >
              {tab === "students" ? (
                <>
                  <div className="mb-4 flex justify-end">
                    <Button variant="primary" onClick={() => adder.show()}>
                      <Plus aria-hidden className="size-4" />
                      Add students
                    </Button>
                  </div>
                  <DataTable
                    label="Students"
                    rows={students}
                    rowKey={(s) => s.id}
                    rowName={fullName}
                    defaultSort={{ key: "name" }}
                    columns={[
                      {
                        key: "name",
                        header: "Name",
                        sort: fullName,
                        cell: (s) => (
                          <PersonCell name={fullName(s)} detail={s.email} onOpen={() => viewer.show(s.id)} />
                        ),
                      },
                      { key: "phone", header: "Phone", cell: (s) => s.phone || <span className="text-muted">Not set</span> },
                    ]}
                    actions={(s) => [
                      { label: "Remove from batch", icon: UserMinus, onSelect: () => removeStudent(s, batch) },
                    ]}
                    empty={
                      <EmptyState title="No students in this batch yet">
                        Add them here. You can then enroll the whole batch in a course at once.
                      </EmptyState>
                    }
                  />
                </>
              ) : (
                <>
                  <div className="mb-4 flex justify-end">
                    <Button variant="primary" disabled={!batch.programId} onClick={() => creator.show()}>
                      <Plus aria-hidden className="size-4" />
                      Offer a semester
                    </Button>
                  </div>
                  <DataTable
                    label="Course offerings"
                    rows={offerings}
                    rowKey={(o) => o.id}
                    rowName={offeringLabel}
                    columns={[
                      {
                        key: "course",
                        header: "Course",
                        sort: (o) => o.courseName,
                        cell: (o) => (
                          <CourseCell code={o.courseCode} name={o.courseName} href={`/dashboard/offerings/${o.id}`} />
                        ),
                      },
                      { key: "term", header: "Term", sort: (o) => o.startDate, cell: (o) => o.termName },
                      { key: "teacher", header: "Teacher", sort: (o) => o.teacherName, cell: (o) => (o.teacherName ? <PersonCell name={o.teacherName} /> : <span className="text-warn">No teacher</span>) },
                      {
                        key: "enrolled",
                        header: "Students",
                        sort: (o) => o.enrolledCount,
                        cell: (o) => (
                          <PartCell value={o.enrolledCount} max={o.capacity} label={`Places taken in ${o.courseCode}`} />
                        ),
                      },
                    ]}
                    empty={
                      <EmptyState title="No courses are offered to this batch yet">
                        Offer a semester to make all its courses at once, from the list in the program.
                      </EmptyState>
                    }
                  />
                </>
              )}
            </Tabs>
          </WithSide>

          <BatchSheet
            key={`batch-${editor.id}`}
            open={editor.open}
            batch={batch}
            programs={programs}
            onClose={editor.close}
            onSaved={state.reload}
          />
          {viewer.item !== null && (
            <StudentSheet
              key={`student-${viewer.id}`}
              open={viewer.open}
              studentId={viewer.item}
              onClose={viewer.close}
            />
          )}
          {adder.id > 0 && (
            <AddStudentsSheet
              key={`add-${adder.id}`}
              open={adder.open}
              batch={batch}
              onClose={adder.close}
              onSaved={state.reload}
            />
          )}
          {creator.id > 0 && (
            <CurriculumOfferingsSheet
              key={`offer-${creator.id}`}
              open={creator.open}
              batches={batches}
              batchId={batch.id}
              onClose={creator.close}
              onSaved={state.reload}
            />
          )}
        </>
      )}
    </DetailPage>
  );
}
