"use client";

import { Award, CalendarClock, GraduationCap, Layers, Pencil, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { BatchSheet } from "@/components/admin/BatchSheet";
import { Button } from "@/components/ui/Button";
import { CourseCell } from "@/components/ui/Cells";
import { DataTable } from "@/components/ui/DataTable";
import { FilterChip } from "@/components/ui/FilterChip";
import { SearchField } from "@/components/ui/Input";
import { ConfirmDialog } from "@/components/ui/Modal";
import { PageHeader } from "@/components/ui/PageHeader";
import { Progress } from "@/components/ui/Progress";
import { EmptyState } from "@/components/ui/States";
import { Stats } from "@/components/ui/Stats";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useToast } from "@/components/ui/Toast";
import { Toolbar } from "@/components/ui/Toolbar";
import { useLoad } from "@/hooks/useLoad";
import { usePagedList } from "@/hooks/usePagedList";
import { useSheet } from "@/hooks/useSheet";
import { useUrlFilters } from "@/hooks/useUrlFilters";
import { read } from "@/lib/api";
import { formatDate, formatRelative, today } from "@/lib/format";
import { count } from "@/lib/labels";
import { remove } from "@/lib/save";
import { isSoon, sum } from "@/lib/stats";
import type { Batch, Program } from "@/lib/types";

const loadPrograms = () => read<Program[]>("/api/programs");
const ENDING_DAYS = 60;

async function loadNumbers() {
  const batches = await read<Batch[]>("/api/batches");
  const active = batches.filter((b) => b.status === "ACTIVE");

  return {
    active: active.length,
    students: sum(active, (b) => b.studentCount),
    ending: active.filter((b) => isSoon(b.expectedEndDate, ENDING_DAYS)).length,
    graduated: batches.length - active.length,
  };
}

const notSet = <span className="text-muted">Not set</span>;

export default function BatchesPage() {
  const router = useRouter();
  const toast = useToast();
  const [filters, setFilters] = useUrlFilters({ search: "", program: "", status: "" });
  const batches = usePagedList<Batch>("/api/batches", {
    search: filters.search,
    filters: { programId: filters.program, status: filters.status },
    defaultSort: { key: "startDate", down: true },
  });
  const programs = useLoad(loadPrograms);
  const { data: numbers, ...stats } = useLoad(loadNumbers);
  const editor = useSheet<Batch>();
  const deleter = useSheet<Batch>();

  function changed() {
    void batches.reload();
    void stats.reload();
  }

  return (
    <>
      <PageHeader
        title="Batches"
        count={batches.total}
        description="Groups of students who start a program together, and take their courses together."
        actions={
          <Button variant="primary" onClick={() => editor.show()}>
            <Plus aria-hidden className="size-4" />
            Add batch
          </Button>
        }
      />

      <Stats
        failed={Boolean(stats.error)}
        items={[
          { icon: Layers, tone: "violet", label: "Active batches", value: numbers?.active, href: "/dashboard/batches?status=ACTIVE" },
          { icon: GraduationCap, tone: "blue", label: "Students in them", value: numbers?.students, href: "/dashboard/students" },
          { icon: CalendarClock, tone: "rose", label: `End within ${ENDING_DAYS} days`, value: numbers?.ending, warn: true },
          { icon: Award, tone: "violet", label: "Graduated", value: numbers?.graduated, href: "/dashboard/batches?status=GRADUATED" },
        ]}
      />

      <Toolbar>
        <SearchField label="Search batches" value={filters.search} onChange={(search) => setFilters({ search })} />
        <FilterChip
          label="Program"
          options={(programs.data ?? []).map((p) => ({ value: String(p.id), label: p.name }))}
          value={filters.program}
          onChange={(program) => setFilters({ program })}
        />
        <FilterChip
          label="Status"
          options={[
            { value: "ACTIVE", label: "Active" },
            { value: "GRADUATED", label: "Graduated" },
          ]}
          value={filters.status}
          onChange={(status) => setFilters({ status })}
        />
      </Toolbar>

      <DataTable
        label="Batches"
        {...batches.table}
        rowKey={(b) => b.id}
        rowName={(b) => `batch ${b.name}`}
        columns={[
          {
            key: "name",
            header: "Name",
            sort: true,
            cell: (b) => (
              <CourseCell
                code={b.name}
                name={`Batch ${b.name}`}
                href={`/dashboard/batches/${b.id}`}
                detail={b.departmentName}
              />
            ),
          },
          { key: "program", header: "Program", sort: true, cell: (b) => b.programName ?? notSet },
          { key: "startDate", header: "Started", sort: true, cell: (b) => (b.startDate ? formatDate(b.startDate) : notSet) },
          { key: "end", header: "Progress", cell: (b) => <BatchTime batch={b} /> },
          { key: "students", header: "Students", number: true, cell: (b) => b.studentCount },
          { key: "status", header: "Status", sort: true, cell: (b) => <StatusBadge status={b.status} /> },
        ]}
        actions={(b) => [
          { label: "Edit", icon: Pencil, onSelect: () => editor.show(b) },
          "separator",
          { label: "Delete", icon: Trash2, danger: true, onSelect: () => deleter.show(b) },
        ]}
        empty={
          batches.filtered ? (
            <EmptyState title="No batches match">Try another name, or clear a filter.</EmptyState>
          ) : (
            <EmptyState title="No batches yet">
              A batch is a group of students who start a program together.
            </EmptyState>
          )
        }
      />

      <BatchSheet
        key={editor.id}
        open={editor.open}
        batch={editor.item}
        programs={programs.data ?? []}
        onClose={editor.close}
        onSaved={(saved) => {
          // A new batch needs its students next.
          if (editor.item) changed();
          else router.push(`/dashboard/batches/${saved.id}`);
        }}
      />

      <ConfirmDialog
        open={deleter.open}
        onClose={deleter.close}
        title={`Delete batch ${deleter.item?.name}?`}
        confirmLabel="Delete batch"
        onConfirm={async () => {
          await remove(`/api/batches/${deleter.item!.id}`);
          toast(`Batch ${deleter.item!.name} deleted`);
          changed();
        }}
      >
        {deleter.item?.studentCount
          ? `Its ${count(deleter.item.studentCount, "student")} will have no batch. `
          : "It has no students. "}
        This can&apos;t be undone.
      </ConfirmDialog>
    </>
  );
}

// How far the batch is between its first and its last day.
function BatchTime({ batch: b }: { batch: Batch }) {
  if (!b.startDate || !b.expectedEndDate) return notSet;

  const day = (date: string) => new Date(date).getTime() / (24 * 60 * 60 * 1000);
  const length = day(b.expectedEndDate) - day(b.startDate);
  const passed = Math.round(Math.min(length, Math.max(0, day(today()) - day(b.startDate))));

  return (
    <span className="block w-44 max-w-full py-1">
      <Progress value={passed} max={length} label={`Time passed for batch ${b.name}`} />
      <span className="mt-1 block text-ui text-muted">
        Ends {formatDate(b.expectedEndDate)}
        {b.status === "ACTIVE" && `, ${formatRelative(b.expectedEndDate)}`}
      </span>
    </span>
  );
}
