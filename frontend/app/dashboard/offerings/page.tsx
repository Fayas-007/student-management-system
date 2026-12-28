"use client";

import { Armchair, Layers, Pencil, Plus, Presentation, Trash2, UserX, Users } from "lucide-react";
import { useCallback } from "react";
import { CurriculumOfferingsSheet } from "@/components/admin/CurriculumOfferingsSheet";
import { type OfferingChoices, OfferingSheet } from "@/components/offerings/OfferingSheet";
import { Button } from "@/components/ui/Button";
import { CourseCell, PartCell, PersonCell } from "@/components/ui/Cells";
import { DataTable } from "@/components/ui/DataTable";
import { FilterChip } from "@/components/ui/FilterChip";
import { SearchField } from "@/components/ui/Input";
import { ConfirmDialog } from "@/components/ui/Modal";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/States";
import { type Stat, Stats } from "@/components/ui/Stats";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useToast } from "@/components/ui/Toast";
import { Toolbar } from "@/components/ui/Toolbar";
import { useLoad } from "@/hooks/useLoad";
import { usePagedList } from "@/hooks/usePagedList";
import { useRole } from "@/hooks/useRole";
import { useSheet } from "@/hooks/useSheet";
import { useUrlFilters } from "@/hooks/useUrlFilters";
import { read } from "@/lib/api";
import { loadOfferingChoices } from "@/lib/choices";
import { batchLabel, count, fullName, offeringLabel } from "@/lib/labels";
import { remove } from "@/lib/save";
import { offeringNumbers } from "@/lib/stats";
import type { Offering } from "@/lib/types";

const loadNumbers = async () => offeringNumbers(await read<Offering[]>("/api/offerings"));
const noChoices: OfferingChoices = { courses: [], terms: [], teachers: [], batches: [] };

export default function OfferingsPage() {
  const toast = useToast();
  const role = useRole();
  const admin = role === "ADMIN";
  const [filters, setFilters] = useUrlFilters({ search: "", term: "", teacher: "", batch: "", status: "" });
  const offerings = usePagedList<Offering>("/api/offerings", {
    search: filters.search,
    filters: {
      termId: filters.term,
      batchId: filters.batch,
      teacherId: filters.teacher === "none" ? "" : filters.teacher,
      noTeacher: filters.teacher === "none" ? "true" : "",
      status: filters.status,
    },
    defaultSort: { key: "term", down: true },
  });
  const choices = useLoad(useCallback(() => loadOfferingChoices(admin), [admin]));
  const { terms, teachers, batches } = choices.data ?? noChoices;
  const { data: numbers, ...stats } = useLoad(loadNumbers);
  const editor = useSheet<Offering>();
  const creator = useSheet<null>();
  const deleter = useSheet<Offering>();

  function changed() {
    void offerings.reload();
    void stats.reload();
  }

  const open: Stat = {
    icon: Presentation,
    tone: "teal",
    label: "Open",
    value: numbers?.open,
    detail: numbers && `${numbers.closed} closed`,
    href: "/dashboard/offerings?status=OPEN",
  };
  const places: Stat = {
    icon: Armchair,
    tone: "violet",
    label: "Places taken",
    // No course has a highest number of students
    value: numbers?.places === 0 ? "No limit" : numbers?.taken,
    part: numbers && { value: numbers.taken, max: numbers.places },
    detail: numbers && (numbers.places === 0 ? "in open courses" : `of ${numbers.places} in open courses`),
  };
  const empty: Stat = { icon: Users, tone: "blue", label: "Open with no students", value: numbers?.noStudents, warn: true };

  return (
    <>
      <PageHeader
        title="Course offerings"
        count={offerings.total}
        description={admin ? "A course that runs in a term, with a teacher and its students." : "The courses that you teach."}
        actions={
          admin && (
            <>
              <Button onClick={() => creator.show()}>
                <Layers aria-hidden className="size-4" />
                Offer a semester
              </Button>
              <Button variant="primary" disabled={!choices.data} onClick={() => editor.show()}>
                <Plus aria-hidden className="size-4" />
                Offer a course
              </Button>
            </>
          )
        }
      />

      <Stats
        failed={Boolean(stats.error)}
        items={
          admin
            ? [
                open,
                places,
                empty,
                {
                  icon: UserX,
                  tone: "rose",
                  label: "Open with no teacher",
                  value: numbers?.noTeacher,
                  href: "/dashboard/offerings?teacher=none&status=OPEN",
                  warn: true,
                },
              ]
            : [open, places, empty, { icon: Layers, tone: "violet", label: "Batches you teach", value: numbers?.batches }]
        }
      />

      <Toolbar>
        <SearchField label="Search course" value={filters.search} onChange={(search) => setFilters({ search })} />
        <FilterChip
          label="Term"
          options={terms.map((t) => ({ value: String(t.id), label: t.name }))}
          value={filters.term}
          onChange={(term) => setFilters({ term })}
        />
        {admin && (
          <FilterChip
            label="Teacher"
            options={[
              { value: "none", label: "No teacher" },
              ...teachers.map((t) => ({ value: String(t.id), label: fullName(t) })),
            ]}
            value={filters.teacher}
            onChange={(teacher) => setFilters({ teacher })}
          />
        )}
        <FilterChip
          label="Batch"
          options={batches.map((b) => ({ value: String(b.id), label: batchLabel(b) }))}
          value={filters.batch}
          onChange={(batch) => setFilters({ batch })}
        />
        <FilterChip
          label="Status"
          options={[
            { value: "OPEN", label: "Open" },
            { value: "CLOSED", label: "Closed" },
          ]}
          value={filters.status}
          onChange={(status) => setFilters({ status })}
        />
      </Toolbar>

      <DataTable
        label="Course offerings"
        {...offerings.table}
        rowKey={(o) => o.id}
        rowName={(o) => `${offeringLabel(o)}, ${o.termName}`}
        columns={[
          {
            key: "course",
            header: "Course",
            sort: true,
            cell: (o) => (
              <CourseCell
                code={o.courseCode}
                name={o.courseName}
                href={`/dashboard/offerings/${o.id}`}
                detail={o.credits !== null && count(o.credits, "credit")}
              />
            ),
          },
          { key: "term", header: "Term", sort: true, cell: (o) => o.termName },
          ...(admin
            ? [
                {
                  key: "teacher",
                  header: "Teacher",
                  sort: true as const,
                  cell: (o: Offering) =>
                    o.teacherName ? <PersonCell name={o.teacherName} /> : <span className="text-warn">No teacher</span>,
                },
              ]
            : []),
          {
            key: "batch",
            header: "Batch",
            sort: true,
            cell: (o) => o.batchName ?? <span className="text-muted">All</span>,
          },
          {
            key: "enrolled",
            header: "Students",
            cell: (o) => <PartCell value={o.enrolledCount} max={o.capacity} label={`Places taken in ${o.courseCode}`} />,
          },
          { key: "status", header: "Status", sort: true, cell: (o) => <StatusBadge status={o.status} /> },
        ]}
        actions={
          admin
            ? (o) => [
                { label: "Edit", icon: Pencil, disabled: !choices.data, onSelect: () => editor.show(o) },
                "separator",
                { label: "Delete", icon: Trash2, danger: true, onSelect: () => deleter.show(o) },
              ]
            : undefined
        }
        empty={
          offerings.filtered ? (
            <EmptyState title="No offerings match">Try another course, or clear a filter.</EmptyState>
          ) : (
            <EmptyState title="No course offerings yet">
              {admin
                ? "Offer one course, or all the courses of a semester at once."
                : "An administrator chooses the courses that you teach."}
            </EmptyState>
          )
        }
      />

      {choices.data && (
        <OfferingSheet
          key={`edit-${editor.id}`}
          open={editor.open}
          offering={editor.item}
          choices={choices.data}
          onClose={editor.close}
          onSaved={changed}
        />
      )}
      {creator.id > 0 && (
        <CurriculumOfferingsSheet
          key={`semester-${creator.id}`}
          open={creator.open}
          batches={batches}
          onClose={creator.close}
          onSaved={changed}
        />
      )}
      <ConfirmDialog
        open={deleter.open}
        onClose={deleter.close}
        title={`Delete ${deleter.item?.courseCode} in ${deleter.item?.termName}?`}
        confirmLabel="Delete offering"
        onConfirm={async () => {
          await remove(`/api/offerings/${deleter.item!.id}`);
          toast(`${deleter.item!.courseCode} in ${deleter.item!.termName} deleted`);
          changed();
        }}
      >
        Its assignments and exams are deleted too. This can&apos;t be undone.
      </ConfirmDialog>
    </>
  );
}
