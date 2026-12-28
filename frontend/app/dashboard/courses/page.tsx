"use client";

import { BookOpen, Building2, CalendarOff, Pencil, Plus, Presentation, Trash2 } from "lucide-react";
import { useCallback } from "react";
import { CourseSheet } from "@/components/courses/CourseSheet";
import { Button } from "@/components/ui/Button";
import { CourseCell } from "@/components/ui/Cells";
import { DataTable } from "@/components/ui/DataTable";
import { FilterChip } from "@/components/ui/FilterChip";
import { SearchField } from "@/components/ui/Input";
import { ConfirmDialog } from "@/components/ui/Modal";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/States";
import { type Stat, Stats } from "@/components/ui/Stats";
import { TextLink } from "@/components/ui/TextLink";
import { useToast } from "@/components/ui/Toast";
import { Toolbar } from "@/components/ui/Toolbar";
import { useLoad } from "@/hooks/useLoad";
import { usePagedList } from "@/hooks/usePagedList";
import { useRole } from "@/hooks/useRole";
import { useSheet } from "@/hooks/useSheet";
import { useUrlFilters } from "@/hooks/useUrlFilters";
import { read } from "@/lib/api";
import { count } from "@/lib/labels";
import { remove } from "@/lib/save";
import { countOf, offeringNumbers } from "@/lib/stats";
import type { Course, Department, Offering } from "@/lib/types";

const loadDepartments = () => read<Department[]>("/api/departments");

// Teachers get only their own offerings, so "running" means "taught by you" for them.
async function loadNumbers() {
  const [all, offerings] = await Promise.all([countOf("/api/courses"), read<Offering[]>("/api/offerings")]);
  const running = new Map<number, number>();
  for (const o of offerings) {
    if (o.status === "OPEN") running.set(o.courseId, (running.get(o.courseId) ?? 0) + 1);
  }
  return { all, open: offeringNumbers(offerings).open, running };
}

export default function CoursesPage() {
  const toast = useToast();
  const admin = useRole() === "ADMIN";
  const [filters, setFilters] = useUrlFilters({ search: "", department: "" });
  const courses = usePagedList<Course>("/api/courses", {
    search: filters.search,
    filters: { departmentId: filters.department },
    defaultSort: { key: "code" },
  });
  const departments = useLoad(loadDepartments);
  const { data: numbers, ...stats } = useLoad(loadNumbers);
  const editor = useSheet<Course>();
  const deleter = useSheet<Course>();

  function changed() {
    void courses.reload();
    void stats.reload();
  }

  const items: Stat[] = [
    { icon: BookOpen, tone: "teal", label: "Courses", value: numbers?.all, href: "/dashboard/courses" },
    {
      icon: Presentation,
      tone: "teal",
      label: admin ? "Running now" : "You teach now",
      value: numbers?.running.size,
      part: numbers && admin ? { value: numbers.running.size, max: numbers.all } : undefined,
      href: "/dashboard/offerings?status=OPEN",
    },
    admin
      ? { icon: CalendarOff, tone: "orange", label: "Not running", value: numbers && numbers.all - numbers.running.size }
      : { icon: CalendarOff, tone: "orange", label: "Open offerings", value: numbers?.open },
    {
      icon: Building2,
      tone: "slate",
      label: "Departments",
      value: departments.data?.length,
      href: admin ? "/dashboard/departments" : undefined,
    },
  ];
  const departmentName = (id: number | null) => departments.data?.find((d) => d.id === id)?.name;

  return (
    <>
      <PageHeader
        title="Courses"
        count={courses.total}
        description="The subjects of the institute. A course runs when it is offered in a term."
        actions={
          admin && (
            <Button variant="primary" onClick={() => editor.show()}>
              <Plus aria-hidden className="size-4" />
              Add course
            </Button>
          )
        }
      />

      <Stats items={items} failed={Boolean(stats.error || departments.error)} />

      <Toolbar>
        <SearchField label="Search code or name" value={filters.search} onChange={(search) => setFilters({ search })} />
        <FilterChip
          label="Department"
          options={(departments.data ?? []).map((d) => ({ value: String(d.id), label: d.name }))}
          value={filters.department}
          onChange={(department) => setFilters({ department })}
        />
      </Toolbar>

      <DataTable
        label="Courses"
        {...courses.table}
        rowKey={(c) => c.id}
        rowName={(c) => `${c.code} ${c.name}`}
        columns={[
          {
            key: "code",
            header: "Course",
            sort: true,
            cell: (c) => (
              <CourseCell code={c.code} name={c.name} detail={c.description} />
            ),
          },
          {
            key: "running",
            header: admin ? "Running now" : "You teach",
            cell: (c) => {
              if (!numbers) return null;
              const open = numbers.running.get(c.id);
              if (!open) return <span className="text-muted">No</span>;
              return (
                <TextLink href={`/dashboard/offerings?status=OPEN&search=${encodeURIComponent(c.code)}`}>
                  {count(open, "offering")}
                </TextLink>
              );
            },
          },
          {
            key: "department",
            header: "Department",
            cell: (c) => departmentName(c.departmentId) ?? <span className="text-muted">Not set</span>,
          },
          { key: "credits", header: "Credits", sort: true, number: true, cell: (c) => c.credits },
        ]}
        actions={
          admin
            ? (c) => [
                { label: "Edit", icon: Pencil, onSelect: () => editor.show(c) },
                "separator",
                { label: "Delete", icon: Trash2, danger: true, onSelect: () => deleter.show(c) },
              ]
            : undefined
        }
        empty={
          courses.filtered ? (
            <EmptyState title="No courses match">Try another word, or clear the department filter.</EmptyState>
          ) : (
            <EmptyState title="No courses yet">
              {admin ? "Add the first one, then offer it in a term." : "An administrator adds the courses."}
            </EmptyState>
          )
        }
      />

      <CourseSheet
        key={editor.id}
        open={editor.open}
        course={editor.item}
        departments={departments.data ?? []}
        onClose={editor.close}
        onSaved={changed}
      />

      <ConfirmDialog
        open={deleter.open}
        onClose={deleter.close}
        title={`Delete ${deleter.item?.code} ${deleter.item?.name}?`}
        confirmLabel="Delete course"
        onConfirm={async () => {
          await remove(`/api/courses/${deleter.item!.id}`);
          toast(`${deleter.item!.code} deleted`);
          changed();
        }}
      >
        {deleter.item && <EnrollmentWarning key={deleter.id} courseId={deleter.item.id} />}
        This can&apos;t be undone.
      </ConfirmDialog>
    </>
  );
}

// Deleting a course also deletes its enrollments, so say how many there are.
function EnrollmentWarning({ courseId }: { courseId: number }) {
  const enrollments = useLoad(
    useCallback(() => read<number>(`/api/courses/${courseId}/enrollment-count`), [courseId])
  );

  if (enrollments.error) return <>Any enrollments in this course are deleted too. </>;
  if (!enrollments.data) return null;

  return (
    <strong className="font-medium text-danger">
      {count(enrollments.data, "enrollment")} in this course will be deleted too.{" "}
    </strong>
  );
}
