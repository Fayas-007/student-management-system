"use client";

import { ClipboardList, Layers, UserRound } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { BatchColumns } from "@/components/admin/BatchColumns";
import { MoveToBatchSheet } from "@/components/admin/MoveToBatchSheet";
import { StudentSheet } from "@/components/students/StudentSheet";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { PersonCell } from "@/components/ui/Cells";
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
import { batchLabel, fullName } from "@/lib/labels";
import { countOf } from "@/lib/stats";
import { currentPrograms, programDetail } from "@/lib/studies";
import type { Batch, Program, Student } from "@/lib/types";

const loadBatches = () => read<Batch[]>("/api/batches");

const loadPrograms = () => read<Program[]>("/api/programs");

const loadNoBatch = () => countOf("/api/students", "noBatch=true");

export default function StudentsPage() {
  const router = useRouter();
  const admin = useRole() === "ADMIN";
  const [filters, setFilters] = useUrlFilters({ search: "", program: "", batch: "" });
  const students = usePagedList<Student>("/api/students", {
    search: filters.search,
    filters: {
      batchId: filters.batch === "none" ? "" : filters.batch,
      noBatch: filters.batch === "none" ? "true" : "",
      programId: filters.program === "none" ? "" : filters.program,
      noProgram: filters.program === "none" ? "true" : "",
    },
    defaultSort: { key: "name" },
  });
  const batches = useLoad(loadBatches);
  const programs = useLoad(loadPrograms);
  const noBatch = useLoad(loadNoBatch);
  const [selected, setSelected] = useState<Set<string | number>>(new Set());
  const mover = useSheet<number[]>();
  const viewer = useSheet<number>();

  return (
    <>
      <PageHeader
        title="Students"
        count={students.total}
        description={admin ? "What each student studies now. Open one to see the past studies, subjects and grades."
            : "What each student studies now. Open one to see the past studies, and the grades in your subjects."}
        actions={admin && <ButtonLink href="/dashboard/people?role=STUDENT">Add or edit accounts</ButtonLink>}
      />

      {admin && batches.data && noBatch.data !== null && (
        <BatchColumns batches={batches.data} noBatch={noBatch.data} chosen={filters.batch} />
      )}

      <Toolbar>
        <SearchField label="Search name or email" value={filters.search} onChange={(search) => setFilters({ search })} />
        <FilterChip
          label="Program"
          options={[
            { value: "none", label: "No program" },
            ...(programs.data ?? []).map((p) => ({ value: String(p.id), label: p.name })),
          ]}
          value={filters.program}
          onChange={(program) => setFilters({ program })}
        />
        <FilterChip
          label="Batch"
          options={[
            { value: "none", label: "No batch" },
            ...(batches.data ?? []).map((b) => ({ value: String(b.id), label: batchLabel(b) })),
          ]}
          value={filters.batch}
          onChange={(batch) => setFilters({ batch })}
        />
      </Toolbar>

      <DataTable
        label="Students"
        {...students.table}
        rowKey={(s) => s.id}
        rowName={fullName}
        columns={[
          {
            key: "name",
            header: "Name",
            sort: true,
            cell: (s) => (
              <PersonCell name={fullName(s)} detail={s.email} onOpen={() => viewer.show(s.id)} />
            ),
          },
          { key: "phone", header: "Phone", cell: (s) => s.phone || <span className="text-muted">Not set</span> },
          {
            key: "batch",
            header: "Studies now",
            sort: true,
            cell: (s) => <StudiesCell student={s} />,
          },
          { key: "createdAt", header: "Added", sort: true, number: true, cell: (s) => formatDate(s.createdAt) },
        ]}
        selection={
          admin
            ? {
                selected,
                onChange: setSelected,
                actions: (
                  <Button onClick={() => mover.show([...selected].map(Number))}>
                    <Layers aria-hidden className="size-4" />
                    Move to batch
                  </Button>
                ),
              }
            : undefined
        }
        actions={(s) => [
          { label: "See details", icon: UserRound, onSelect: () => viewer.show(s.id) },
          {
            label: "See subjects",
            icon: ClipboardList,
            onSelect: () => router.push(`/dashboard/enrollments?search=${encodeURIComponent(s.email)}`),
          },
          ...(admin ? [{ label: "Move to batch", icon: Layers, onSelect: () => mover.show([s.id]) }] : []),
        ]}
        empty={
          students.filtered ? (
            <EmptyState title="No students match">Try another name, or clear the filters.</EmptyState>
          ) : (
            <EmptyState title="No students yet">
              {admin ? "Add them on the Users page." : "An administrator adds the students."}
            </EmptyState>
          )
        }
      />

      {viewer.item !== null && (
        <StudentSheet
          key={`student-${viewer.id}`}
          open={viewer.open}
          studentId={viewer.item}
          onClose={viewer.close}
          onMove={
            admin
              ? () => {
                  viewer.close();
                  mover.show([viewer.item!]);
                }
              : undefined
          }
        />
      )}
      <MoveToBatchSheet
        key={mover.id}
        open={mover.open}
        studentIds={mover.item ?? []}
        batches={batches.data ?? []}
        onClose={mover.close}
        onSaved={() => {
          setSelected(new Set());
          void students.reload();
          void noBatch.reload();
        }}
      />
    </>
  );
}

// One or two programs, each with its title and batch
function StudiesCell({ student }: { student: Student }) {
  const now = currentPrograms(student);

  if (now.length === 0) {
    return student.programs.length ? <span className="text-muted">Completed</span> : <Badge tone="warn">No program</Badge>;
  }

  return (
    <span className="block space-y-1.5 py-1">
      {now.map((p) => (
        <span key={`${p.programId}-${p.batchId}`} className="block">
          <span className="block">{p.programName ?? `Batch ${p.batchName}`}</span>
          <span className="block text-ui text-muted">
            {programDetail(p)}
            {!p.batchId && <span className="text-warn">{p.title ? ", no batch yet" : "No batch yet"}</span>}
          </span>
        </span>
      ))}
    </span>
  );
}
