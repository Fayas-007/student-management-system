"use client";

import { Armchair, CalendarDays, ClipboardList, Pencil, Plus, UserMinus, Users } from "lucide-react";
import { useCallback } from "react";
import { EnrollSheet } from "@/components/enrollments/EnrollSheet";
import { RemoveEnrollment } from "@/components/enrollments/RemoveEnrollment";
import { StudentSheet } from "@/components/students/StudentSheet";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { CourseCell, PersonCell } from "@/components/ui/Cells";
import { DataTable } from "@/components/ui/DataTable";
import { FilterChip } from "@/components/ui/FilterChip";
import { SearchField } from "@/components/ui/Input";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/States";
import { Stats } from "@/components/ui/Stats";
import { Toolbar } from "@/components/ui/Toolbar";
import { useLoad } from "@/hooks/useLoad";
import { usePagedList } from "@/hooks/usePagedList";
import { useRole } from "@/hooks/useRole";
import { useSheet } from "@/hooks/useSheet";
import { useUrlFilters } from "@/hooks/useUrlFilters";
import { read } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { countOf, offeringNumbers } from "@/lib/stats";
import type { Enrollment, Offering, Term } from "@/lib/types";

const loadTerms = () => read<Term[]>("/api/terms");

async function loadNumbers(termId: number | undefined) {
  const [all, term, offerings] = await Promise.all([
    countOf("/api/enrollments"),
    termId ? countOf("/api/enrollments", `termId=${termId}`) : 0,
    read<Offering[]>("/api/offerings"),
  ]);
  return { all, term, ...offeringNumbers(offerings) };
}

export default function EnrollmentsPage() {
  const admin = useRole() === "ADMIN";
  const [filters, setFilters] = useUrlFilters({ search: "", term: "" });
  const enrollments = usePagedList<Enrollment>("/api/enrollments", {
    search: filters.search,
    filters: { termId: filters.term },
    defaultSort: { key: "enrolledAt", down: true },
  });
  const terms = useLoad(loadTerms);
  const current = terms.data?.find((t) => t.current);
  const { data: numbers, ...stats } = useLoad(useCallback(() => loadNumbers(current?.id), [current?.id]));
  const viewer = useSheet<number>();
  const editor = useSheet<Enrollment>();
  const remover = useSheet<Enrollment>();

  function changed() {
    void enrollments.reload();
    void stats.reload();
  }

  return (
    <>
      <PageHeader
        title="Enrollments"
        count={enrollments.total}
        description={
          admin
            ? "Who takes which course. To enroll a whole batch, open the course offering."
            : "The students in the courses that you teach."
        }
        actions={
          admin && (
            <Button variant="primary" onClick={() => editor.show()}>
              <Plus aria-hidden className="size-4" />
              Enroll a student
            </Button>
          )
        }
      />

      <Stats
        failed={Boolean(stats.error)}
        items={[
          { icon: ClipboardList, tone: "blue", label: "Enrollments", value: numbers?.all, href: "/dashboard/enrollments" },
          {
            icon: CalendarDays,
            tone: "slate",
            label: "In the current term",
            value: terms.data && !current ? "Not set" : current && numbers?.term,
            detail: current?.name,
            href: current && `/dashboard/enrollments?term=${current.id}`,
          },
          {
            icon: Armchair,
            tone: "violet",
            label: "Free places",
            value: numbers && (numbers.places === 0 ? "No limit" : Math.max(0, numbers.places - numbers.taken)),
            detail: "in open courses",
          },
          {
            icon: Users,
            tone: "blue",
            label: "Courses with no students",
            value: numbers?.noStudents,
            href: "/dashboard/offerings?status=OPEN",
            warn: true,
          },
        ]}
      />

      <Toolbar>
        <SearchField
          label="Search student or course"
          value={filters.search}
          onChange={(search) => setFilters({ search })}
        />
        <FilterChip
          label="Term"
          options={(terms.data ?? []).map((t) => ({ value: String(t.id), label: t.name }))}
          value={filters.term}
          onChange={(term) => setFilters({ term })}
        />
      </Toolbar>

      <DataTable
        label="Enrollments"
        {...enrollments.table}
        rowKey={(e) => e.id}
        rowName={(e) => `${e.studentName} in ${e.courseCode}`}
        columns={[
          {
            key: "student",
            header: "Student",
            sort: true,
            cell: (e) => (
              <PersonCell name={e.studentName} detail={e.studentEmail} onOpen={() => viewer.show(e.studentId)} />
            ),
          },
          {
            key: "course",
            header: "Course",
            sort: true,
            cell: (e) => (
              <CourseCell code={e.courseCode} name={e.courseName} href={`/dashboard/offerings/${e.offeringId}`} />
            ),
          },
          { key: "term", header: "Term", sort: true, cell: (e) => e.termName },
          { key: "grade", header: "Grade", cell: (e) => (e.grade ? <Badge tone="ok">{e.grade}</Badge> : <span className="text-muted">Not yet</span>) },
          { key: "enrolledAt", header: "Enrolled", sort: true, number: true, cell: (e) => formatDate(e.enrolledAt) },
        ]}
        actions={
          admin
            ? (e) => [
                { label: "Edit", icon: Pencil, onSelect: () => editor.show(e) },
                "separator",
                { label: "Remove from course", icon: UserMinus, danger: true, onSelect: () => remover.show(e) },
              ]
            : undefined
        }
        empty={
          enrollments.filtered ? (
            <EmptyState title="Nothing matches">Try another name or course, or clear the term filter.</EmptyState>
          ) : (
            <EmptyState title="No enrollments yet">
              {admin
                ? "Enroll one student here, or a whole batch on the page of a course offering."
                : "You see students here when an administrator enrolls them in your courses."}
            </EmptyState>
          )
        }
      />

      {editor.id > 0 && (
        <EnrollSheet
          key={editor.id}
          open={editor.open}
          enrollment={editor.item}
          onClose={editor.close}
          onSaved={changed}
        />
      )}
      <RemoveEnrollment
        open={remover.open}
        enrollment={remover.item}
        onClose={remover.close}
        onRemoved={changed}
      />
      {viewer.item !== null && (
        <StudentSheet
          key={`student-${viewer.id}`}
          open={viewer.open}
          studentId={viewer.item}
          onClose={viewer.close}
        />
      )}
    </>
  );
}
