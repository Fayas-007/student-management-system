"use client";

import { Pencil, Send, Trash2 } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import { type ReactNode, useCallback, useState } from "react";
import { AssignmentFiles } from "@/components/assignments/AssignmentFiles";
import { AssignmentSheet } from "@/components/assignments/AssignmentSheet";
import { DeleteAssignment } from "@/components/assignments/DeleteAssignment";
import { FileList } from "@/components/assignments/FileList";
import { HandIn } from "@/components/assignments/HandIn";
import { Submissions } from "@/components/assignments/Submissions";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DetailPage, WithSide } from "@/components/ui/DetailPage";
import { Details } from "@/components/ui/Details";
import { RowMenu } from "@/components/ui/Menu";
import { ConfirmDialog } from "@/components/ui/Modal";
import { PageHeader, Panel } from "@/components/ui/PageHeader";
import { Ring } from "@/components/ui/Ring";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Tabs } from "@/components/ui/Tabs";
import { TextLink } from "@/components/ui/TextLink";
import { useToast } from "@/components/ui/Toast";
import { useLoad } from "@/hooks/useLoad";
import { useRole } from "@/hooks/useRole";
import { useSheet } from "@/hooks/useSheet";
import { api } from "@/lib/api";
import { changeStatus, workState } from "@/lib/assignments";
import { formatDateTime, formatRelative } from "@/lib/format";
import { subjectPhoto } from "@/lib/photos";
import type { Assignment, StudentSubmission, SubmissionInfo } from "@/lib/types";

export default function AssignmentPage() {
  const student = useRole() === "STUDENT";
  return student ? <StudentPage /> : <StaffPage />;
}

function Instructions({ assignment }: { assignment: Assignment }) {
  return assignment.description ? (
    <p className="max-w-3xl text-sm leading-6 whitespace-pre-wrap break-words">{assignment.description}</p>
  ) : (
    <p className="text-sm text-muted">There are no written instructions.</p>
  );
}

function AboutPanel({ assignment: a, course }: { assignment: Assignment; course?: ReactNode }) {
  return (
    <Panel title="Details">
      <Details
        items={[
          ["Subject", course ?? `${a.courseCode} ${a.courseName}`],
          ["Term", a.termName],
          [
            "Due",
            <>
              {formatDateTime(a.dueAt)}
              <span className="block text-muted">{formatRelative(a.dueAt)}</span>
            </>,
          ],
          ["Highest marks", a.maxMarks],
          ["Weight", `${a.weightPercent}% of the final result`],
          ["Late work", a.allowLate ? "Accepted, marked as late" : "Not accepted"],
        ]}
      />
    </Panel>
  );
}

function StudentPage() {
  const { id } = useParams<{ id: string }>();
  const state = useLoad(useCallback(() => api<Assignment>(`/api/assignments/${id}`), [id]));
  // Newer than what was loaded, after handing in
  const [saved, setSaved] = useState<Assignment | null>(null);

  return (
    <DetailPage what="assignment" state={state} name={(a) => a.title}>
      {(loaded) => {
        const a = saved?.id === loaded.id ? saved : loaded;
        const work = workState(a);
        const mine = a.mySubmission;

        return (
          <>
            <PageHeader
              photo={subjectPhoto(a.courseName)}
              title={a.title}
              badge={<Badge tone={work.tone}>{work.text}</Badge>}
              description={`${a.courseCode} ${a.courseName}`}
            />
            <WithSide side={<AboutPanel assignment={a} />}>
              <div className="space-y-6">
                {mine?.status === "GRADED" && (
                  <Panel title="Marks and feedback">
                    <div className="flex flex-wrap items-center gap-x-6 gap-y-3 p-4">
                      <Ring parts={[{ value: mine.marks ?? 0, tone: "teal" }]} max={a.maxMarks} size={104}>
                        <span className="text-xl font-semibold tabular-nums">{mine.marks}</span>
                        <span className="text-xs text-muted">out of {a.maxMarks}</span>
                      </Ring>
                      <p className="min-w-48 flex-1 text-sm leading-6 whitespace-pre-wrap break-words">
                        {mine.feedback || <span className="text-muted">Your teacher wrote no feedback.</span>}
                      </p>
                    </div>
                  </Panel>
                )}
                <Panel title="Instructions">
                  <div className="space-y-4 p-4">
                    <Instructions assignment={a} />
                    <FileList files={a.files} />
                  </div>
                </Panel>
                <HandIn assignment={a} onHandedIn={setSaved} />
              </div>
            </WithSide>
          </>
        );
      }}
    </DetailPage>
  );
}

function StaffPage() {
  const { id } = useParams<{ id: string }>();
  const state = useLoad(
    useCallback(async () => {
      const [assignment, rows] = await Promise.all([
        api<Assignment>(`/api/assignments/${id}`),
        api<StudentSubmission[]>(`/api/assignments/${id}/submissions`),
      ]);
      return { assignment, rows };
    }, [id])
  );

  return (
    <DetailPage what="assignment" state={state} name={(d) => d.assignment.title}>
      {(data) => <StaffDetail key={data.assignment.id} initial={data.assignment} initialRows={data.rows} />}
    </DetailPage>
  );
}

function StaffDetail({ initial, initialRows }: { initial: Assignment; initialRows: StudentSubmission[] }) {
  const router = useRouter();
  const toast = useToast();
  const [assignment, setAssignment] = useState(initial);
  const [rows, setRows] = useState(initialRows);
  // A draft has no work yet: start with what the teacher still prepares.
  const [tab, setTab] = useState<"work" | "about">(initial.status === "DRAFT" ? "about" : "work");
  const editor = useSheet<null>();
  const deleter = useSheet<null>();
  const publisher = useSheet<null>();

  function onGraded(studentId: number, submission: SubmissionInfo) {
    setRows((all) => all.map((r) => (r.studentId === studentId ? { ...r, submission } : r)));
  }

  const a = assignment;

  return (
    <>
      <PageHeader
        photo={subjectPhoto(a.courseName)}
        title={a.title}
        badge={<StatusBadge status={a.status} />}
        description={`${a.courseCode} ${a.courseName}`}
        actions={
          <>
            <RowMenu
              label="More actions"
              items={[{ label: "Delete", icon: Trash2, danger: true, onSelect: () => deleter.show() }]}
            />
            <Button onClick={() => editor.show()}>
              <Pencil aria-hidden className="size-4" />
              Edit
            </Button>
            {a.status === "DRAFT" && (
              <Button variant="primary" onClick={() => publisher.show()}>
                <Send aria-hidden className="size-4" />
                Publish
              </Button>
            )}
          </>
        }
      />
      <WithSide
        side={
          <AboutPanel
            assignment={a}
            course={
              <TextLink href={`/dashboard/offerings/${a.offeringId}`}>
                {a.courseCode} {a.courseName}
              </TextLink>
            }
          />
        }
      >
        <Tabs
          label="Assignment"
          value={tab}
          onChange={setTab}
          tabs={[
            { key: "work", label: "Handed-in work", count: rows.filter((r) => r.submission).length },
            { key: "about", label: "Instructions and files" },
          ]}
        >
          {tab === "work" ? (
            <Submissions rows={rows} maxMarks={a.maxMarks} onGraded={onGraded} />
          ) : (
            <Panel>
              <div className="space-y-6 p-4">
                <Instructions assignment={a} />
                <AssignmentFiles assignment={a} onChanged={setAssignment} />
              </div>
            </Panel>
          )}
        </Tabs>
      </WithSide>

      <AssignmentSheet
        key={editor.id}
        open={editor.open}
        assignment={a}
        onClose={editor.close}
        onSaved={setAssignment}
      />
      <DeleteAssignment
        open={deleter.open}
        assignment={a}
        onClose={deleter.close}
        onDeleted={() => router.push("/dashboard/assignments")}
      />
      <ConfirmDialog
        open={publisher.open}
        onClose={publisher.close}
        title={`Publish “${a.title}”?`}
        confirmLabel="Publish"
        variant="primary"
        onConfirm={async () => {
          setAssignment(await changeStatus(a, "PUBLISHED"));
          toast("Published. Students can see it now.");
        }}
      >
        The students of {a.courseCode} can see it and get a notification. It is due {formatDateTime(a.dueAt)}.
      </ConfirmDialog>
    </>
  );
}
