"use client";

import { Pencil, Plus, UserMinus } from "lucide-react";
import { Places } from "@/components/admin/Places";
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
import { Toolbar } from "@/components/ui/Toolbar";
import { useLoad } from "@/hooks/useLoad";
import { usePagedList } from "@/hooks/usePagedList";
import { useRole } from "@/hooks/useRole";
import { useSheet } from "@/hooks/useSheet";
import { useUrlFilters } from "@/hooks/useUrlFilters";
import { read } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { offeringNumbers } from "@/lib/stats";
import type { Enrollment, Offering, Term } from "@/lib/types";

const loadTerms = () => read<Term[]>("/api/terms");

const loadNumbers = async () => offeringNumbers(await read<Offering[]>("/api/offerings"));

export default function EnrollmentsPage() {
  const admin = useRole() === "ADMIN";
  const [filters, setFilters] = useUrlFilters({ search: "", term: "" });
  const enrollments = usePagedList<Enrollment>("/api/enrollments", {
    search: filters.search,
    filters: { termId: filters.term },
    defaultSort: { key: "enrolledAt", down: true },
  });
  const terms = useLoad(loadTerms);
  const { data: numbers, ...stats } = useLoad(loadNumbers);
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
            ? "Who takes which subject. To enroll a whole batch, open the subject offering."
            : "The students in the subjects that you teach."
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

      {numbers && <Places taken={numbers.taken} places={numbers.places} courses={numbers.open} />}

      <Toolbar>
        <SearchField
          label="Search student or subject"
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
            header: "Subject",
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
                { label: "Remove from subject", icon: UserMinus, danger: true, onSelect: () => remover.show(e) },
              ]
            : undefined
        }
        empty={
          enrollments.filtered ? (
            <EmptyState title="Nothing matches">Try another name or subject, or clear the term filter.</EmptyState>
          ) : (
            <EmptyState title="No enrollments yet">
              {admin
                ? "Enroll one student here, or a whole batch on the page of a subject offering."
                : "You see students here when an administrator enrolls them in your subjects."}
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
