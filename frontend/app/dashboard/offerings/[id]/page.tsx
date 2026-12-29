"use client";

import { Award, FileText, Pencil, Plus, UserMinus, Users } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { type ReactNode, useCallback, useState } from "react";
import { AssignmentSheet } from "@/components/assignments/AssignmentSheet";
import { AssignmentTable } from "@/components/assignments/AssignmentTable";
import { EnrollSheet } from "@/components/enrollments/EnrollSheet";
import { RemoveEnrollment } from "@/components/enrollments/RemoveEnrollment";
import { EnrollBatchSheet } from "@/components/offerings/EnrollBatchSheet";
import { OfferingSheet } from "@/components/offerings/OfferingSheet";
import { StudentSheet } from "@/components/students/StudentSheet";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { PersonCell } from "@/components/ui/Cells";
import { DataTable } from "@/components/ui/DataTable";
import { DetailPage, WithSide } from "@/components/ui/DetailPage";
import { Details } from "@/components/ui/Details";
import { SearchField } from "@/components/ui/Input";
import { PageHeader, Panel } from "@/components/ui/PageHeader";
import { Progress } from "@/components/ui/Progress";
import { EmptyState } from "@/components/ui/States";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Tabs } from "@/components/ui/Tabs";
import { TextLink } from "@/components/ui/TextLink";
import { useLoad } from "@/hooks/useLoad";
import { usePagedList } from "@/hooks/usePagedList";
import { useRole } from "@/hooks/useRole";
import { useSheet } from "@/hooks/useSheet";
import { read } from "@/lib/api";
import { loadOfferingChoices } from "@/lib/choices";
import { formatDate } from "@/lib/format";
import { offeringLabel } from "@/lib/labels";
import { subjectPhoto } from "@/lib/photos";
import type { Assignment, Enrollment, Offering } from "@/lib/types";

export default function OfferingPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const admin = useRole() === "ADMIN";
  const [tab, setTab] = useState<"students" | "assignments">("students");

  const state = useLoad(
    useCallback(async () => {
      const [offerings, assignments] = await Promise.all([
        read<Offering[]>("/api/offerings"),
        read<Assignment[]>("/api/assignments"),
      ]);
      const offering = offerings.find((o) => o.id === Number(id));
      if (!offering) throw new Error("There is no such subject offering, or it is not one of yours.");

      return { offering, assignments: assignments.filter((a) => a.offeringId === offering.id) };
    }, [id])
  );
  const choices = useLoad(useCallback(() => loadOfferingChoices(admin), [admin]));
  const editor = useSheet<Offering>();
  const enroller = useSheet<null>();
  const batchEnroller = useSheet<null>();
  const writer = useSheet<null>();
  // The list of students loads itself. A new key loads it again.
  const [listKey, setListKey] = useState(0);

  function studentsChanged() {
    setListKey((k) => k + 1);
    void state.reload();
  }

  return (
    <DetailPage what="subject offering" state={state} name={(d) => d.offering.courseCode}>
      {({ offering: o, assignments }) => (
        <>
          <PageHeader
            photo={subjectPhoto(o.courseName)}
            title={offeringLabel(o)}
            badge={<StatusBadge status={o.status} />}
            description={[o.termName, o.batchName ? `batch ${o.batchName}` : "all batches"].join(", ")}
            actions={
              <>
                <ButtonLink href={`/dashboard/results/${o.id}`}>
                  <Award aria-hidden className="size-4" />
                  Exams and results
                </ButtonLink>
                {admin && (
                  <Button disabled={!choices.data} onClick={() => editor.show(o)}>
                    <Pencil aria-hidden className="size-4" />
                    Edit
                  </Button>
                )}
              </>
            }
          />

          <WithSide
            side={
              <Panel title="Details">
                <Details
                  items={[
                    [
                      "Teacher",
                      o.teacherName ? (
                        <PersonCell name={o.teacherName} />
                      ) : (
                        <span className="text-warn">No teacher yet</span>
                      ),
                    ],
                    [
                      "Batch",
                      o.batchId === null ? (
                        "All batches"
                      ) : admin ? (
                        <TextLink href={`/dashboard/batches/${o.batchId}`}>{o.batchName}</TextLink>
                      ) : (
                        o.batchName
                      ),
                    ],
                    ["Credits", o.credits],
                    ["Starts", o.startDate && formatDate(o.startDate)],
                    ["Ends", o.endDate && formatDate(o.endDate)],
                    [
                      "Places",
                      o.capacity ? (
                        <>
                          {o.enrolledCount} of {o.capacity} taken
                          <Progress value={o.enrolledCount} max={o.capacity} label="Places taken" className="mt-2" />
                        </>
                      ) : (
                        "No limit"
                      ),
                    ],
                  ]}
                />
              </Panel>
            }
          >
            <Tabs
              label="Subject offering"
              value={tab}
              onChange={setTab}
              tabs={[
                { key: "students", label: "Students", count: o.enrolledCount },
                { key: "assignments", label: "Assignments", count: assignments.length },
              ]}
            >
              {tab === "students" ? (
                <StudentList
                  key={listKey}
                  offering={o}
                  admin={admin}
                  onChanged={studentsChanged}
                  actions={
                    admin && (
                      <>
                        <Button onClick={() => enroller.show()}>
                          <Plus aria-hidden className="size-4" />
                          Enroll a student
                        </Button>
                        <Button variant="primary" disabled={!choices.data} onClick={() => batchEnroller.show()}>
                          <Users aria-hidden className="size-4" />
                          Enroll a batch
                        </Button>
                      </>
                    )
                  }
                />
              ) : (
                <>
                  <div className="mb-4 flex justify-end">
                    <Button variant="primary" onClick={() => writer.show()}>
                      <Plus aria-hidden className="size-4" />
                      New assignment
                    </Button>
                  </div>
                  <AssignmentTable
                    rows={assignments}
                    studentCount={() => o.enrolledCount}
                    showCourse={false}
                    onChanged={state.reload}
                    empty={
                      <EmptyState icon={FileText} tone="orange" title="No assignments yet">
                        Create the first one. Students see it when you publish it.
                      </EmptyState>
                    }
                  />
                </>
              )}
            </Tabs>
          </WithSide>

          {choices.data && (
            <>
              <OfferingSheet
                key={`edit-${editor.id}`}
                open={editor.open}
                offering={o}
                choices={choices.data}
                onClose={editor.close}
                onSaved={() => void state.reload()}
              />
              <EnrollBatchSheet
                key={`batch-${batchEnroller.id}`}
                open={batchEnroller.open}
                offering={o}
                batches={choices.data.batches}
                onClose={batchEnroller.close}
                onSaved={studentsChanged}
              />
            </>
          )}
          {enroller.id > 0 && (
            <EnrollSheet
              key={`student-${enroller.id}`}
              open={enroller.open}
              enrollment={null}
              offeringId={o.id}
              onClose={enroller.close}
              onSaved={studentsChanged}
            />
          )}
          <AssignmentSheet
            key={`assignment-${writer.id}`}
            open={writer.open}
            assignment={null}
            offeringId={o.id}
            onClose={writer.close}
            onSaved={(saved) => router.push(`/dashboard/assignments/${saved.id}`)}
          />
        </>
      )}
    </DetailPage>
  );
}

function StudentList({
  offering,
  admin,
  actions,
  onChanged,
}: {
  offering: Offering;
  admin: boolean;
  actions: ReactNode;
  onChanged: () => void;
}) {
  const [search, setSearch] = useState("");
  const list = usePagedList<Enrollment>("/api/enrollments", {
    search,
    filters: { offeringId: offering.id },
    defaultSort: { key: "student" },
  });
  const remover = useSheet<Enrollment>();
  const viewer = useSheet<number>();

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <SearchField label="Search students" value={search} onChange={setSearch} />
        <div className="ml-auto flex gap-2 max-sm:ml-0">{actions}</div>
      </div>
      <DataTable
        label="Students"
        {...list.table}
        rowKey={(e) => e.id}
        rowName={(e) => e.studentName}
        columns={[
          {
            key: "student",
            header: "Name",
            sort: true,
            cell: (e) => (
              <PersonCell name={e.studentName} detail={e.studentEmail} onOpen={() => viewer.show(e.studentId)} />
            ),
          },
          { key: "enrolledAt", header: "Enrolled", sort: true, cell: (e) => formatDate(e.enrolledAt) },
          { key: "grade", header: "Grade", cell: (e) => (e.grade ? <Badge tone="ok">{e.grade}</Badge> : <span className="text-muted">Not yet</span>) },
        ]}
        actions={
          admin
            ? (e) => [
                { label: "Remove from subject", icon: UserMinus, danger: true, onSelect: () => remover.show(e) },
              ]
            : undefined
        }
        empty={
          search ? (
            <EmptyState title="Nobody matches">Try another name or email.</EmptyState>
          ) : (
            <EmptyState title="No students yet">
              {admin ? "Enroll a whole batch, or students one by one." : "An administrator enrolls the students."}
            </EmptyState>
          )
        }
      />
      <RemoveEnrollment
        open={remover.open}
        enrollment={remover.item}
        onClose={remover.close}
        onRemoved={onChanged}
      />
      {viewer.item !== null && (
        <StudentSheet
          key={viewer.id}
          open={viewer.open}
          studentId={viewer.item}
          onClose={viewer.close}
        />
      )}
    </>
  );
}
