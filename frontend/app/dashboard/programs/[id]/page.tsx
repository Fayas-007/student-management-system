"use client";

import { Info, Pencil, Plus, Trash2 } from "lucide-react";
import { useParams } from "next/navigation";
import { useCallback, useState } from "react";
import { BatchSheet } from "@/components/admin/BatchSheet";
import { CurriculumSheet } from "@/components/admin/CurriculumSheet";
import { ProgramSheet } from "@/components/admin/ProgramSheet";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { CourseCell } from "@/components/ui/Cells";
import { DataTable } from "@/components/ui/DataTable";
import { DetailPage, WithSide } from "@/components/ui/DetailPage";
import { Details } from "@/components/ui/Details";
import { PageHeader, Panel } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/States";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Tabs } from "@/components/ui/Tabs";
import { useToast } from "@/components/ui/Toast";
import { useLoad } from "@/hooks/useLoad";
import { useSheet } from "@/hooks/useSheet";
import { read } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { formatDate } from "@/lib/format";
import { duration } from "@/lib/labels";
import { remove } from "@/lib/save";
import { toneOf } from "@/lib/tones";
import type { Batch, Course, Department, Program, ProgramCourse } from "@/lib/types";

export default function ProgramPage() {
  const { id } = useParams<{ id: string }>();
  const toast = useToast();
  const [tab, setTab] = useState<"courses" | "batches">("courses");

  const state = useLoad(
    useCallback(async () => {
      const [program, items, batches, courses, departments] = await Promise.all([
        read<Program>(`/api/programs/${id}`),
        read<ProgramCourse[]>(`/api/programs/${id}/courses`),
        read<Batch[]>(`/api/batches?programId=${id}`),
        read<Course[]>("/api/courses"),
        read<Department[]>("/api/departments"),
      ]);
      return { program, items, batches, courses, departments };
    }, [id])
  );
  const editor = useSheet<Program>();
  const courseEditor = useSheet<ProgramCourse>();
  const batchEditor = useSheet<Batch>();

  async function removeCourse(item: ProgramCourse) {
    try {
      await remove(`/api/programs/${id}/courses/${item.courseId}`);
      toast(`${item.courseCode} removed from this program`);
      void state.reload();
    } catch (e) {
      toast(errorMessage(e, "Could not remove the course."), "danger");
    }
  }

  return (
    <DetailPage what="program" state={state} name={(d) => d.program.name}>
      {({ program, items, batches, courses, departments }) => (
        <>
          <PageHeader
            tone={toneOf(program.departmentName ?? program.name)}
            title={program.name}
            badge={<StatusBadge status={program.status} />}
            description={program.description}
            actions={
              <Button onClick={() => editor.show(program)}>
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
                    ["Code", program.code],
                    ["Department", program.departmentName],
                    ["Level", program.level],
                    ["Length", duration(program.durationMonths)],
                    ["Credits", items.reduce((sum, i) => sum + (i.credits ?? 0), 0)],
                  ]}
                />
              </Panel>
            }
          >
            <Tabs
              label="Program"
              value={tab}
              onChange={setTab}
              tabs={[
                { key: "courses", label: "Courses", count: items.length },
                { key: "batches", label: "Batches", count: batches.length },
              ]}
            >
              {tab === "courses" ? (
                <>
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm text-muted">
                      New offerings for a batch can be made from this list, one semester at a time.
                    </p>
                    <Button variant="primary" onClick={() => courseEditor.show()}>
                      <Plus aria-hidden className="size-4" />
                      Add course
                    </Button>
                  </div>
                  <DataTable
                    label="Courses"
                    rows={items}
                    rowKey={(i) => i.courseId}
                    rowName={(i) => i.courseName}
                    pageSize={100}
                    columns={[
                      { key: "name", header: "Course", sort: (i) => i.courseCode, cell: (i) => <CourseCell code={i.courseCode} name={i.courseName} /> },
                      { key: "semester", header: "Semester", number: true, sort: (i) => i.semester, cell: (i) => i.semester },
                      { key: "type", header: "Type", sort: (i) => (i.core ? 0 : 1), cell: (i) => <Badge tone={i.core ? "teal" : "orange"}>{i.core ? "Core" : "Elective"}</Badge> },
                      { key: "credits", header: "Credits", number: true, sort: (i) => i.credits, cell: (i) => i.credits },
                    ]}
                    actions={(i) => [
                      { label: "Edit", icon: Pencil, onSelect: () => courseEditor.show(i) },
                      { label: "Remove from program", icon: Trash2, danger: true, onSelect: () => removeCourse(i) },
                    ]}
                    empty={
                      <EmptyState title="No courses in this program yet">
                        Add the courses that students take, with the semester of each.
                      </EmptyState>
                    }
                  />
                </>
              ) : (
                <>
                  <div className="mb-4 flex justify-end">
                    <Button
                      variant="primary"
                      disabled={program.status === "ARCHIVED"}
                      onClick={() => batchEditor.show()}
                    >
                      <Plus aria-hidden className="size-4" />
                      Add batch
                    </Button>
                  </div>
                  <DataTable
                    label="Batches"
                    rows={batches}
                    rowKey={(b) => b.id}
                    rowName={(b) => b.name}
                    columns={[
                      {
                        key: "name",
                        header: "Name",
                        sort: (b) => b.name,
                        cell: (b) => <CourseCell code={b.name} name={`Batch ${b.name}`} href={`/dashboard/batches/${b.id}`} />,
                      },
                      { key: "start", header: "Starts", sort: (b) => b.startDate, cell: (b) => (b.startDate ? formatDate(b.startDate) : "Not set") },
                      { key: "end", header: "Expected end", sort: (b) => b.expectedEndDate, cell: (b) => (b.expectedEndDate ? formatDate(b.expectedEndDate) : "Not set") },
                      { key: "students", header: "Students", number: true, sort: (b) => b.studentCount, cell: (b) => b.studentCount },
                      { key: "status", header: "Status", sort: (b) => b.status, cell: (b) => <StatusBadge status={b.status} /> },
                    ]}
                    empty={
                      <EmptyState title="No batches yet">
                        A batch is a group of students who start this program together.
                      </EmptyState>
                    }
                  />
                </>
              )}
            </Tabs>
          </WithSide>

          <ProgramSheet
            key={`program-${editor.id}`}
            open={editor.open}
            program={program}
            departments={departments}
            onClose={editor.close}
            onSaved={state.reload}
          />
          <CurriculumSheet
            key={`course-${courseEditor.id}`}
            open={courseEditor.open}
            program={program}
            item={courseEditor.item}
            courses={courses}
            taken={items}
            onClose={courseEditor.close}
            onSaved={state.reload}
          />
          <BatchSheet
            key={`batch-${batchEditor.id}`}
            open={batchEditor.open}
            batch={null}
            programs={[program]}
            onClose={batchEditor.close}
            onSaved={state.reload}
          />
        </>
      )}
    </DetailPage>
  );
}
