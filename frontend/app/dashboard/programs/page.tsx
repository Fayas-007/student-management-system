"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { ProgramSheet } from "@/components/admin/ProgramSheet";
import { Button } from "@/components/ui/Button";
import { Cards, PhotoCard } from "@/components/ui/Cards";
import { FilterChip } from "@/components/ui/FilterChip";
import { ConfirmDialog } from "@/components/ui/Modal";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/States";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useToast } from "@/components/ui/Toast";
import { Toolbar } from "@/components/ui/Toolbar";
import { useLoad } from "@/hooks/useLoad";
import { useSheet } from "@/hooks/useSheet";
import { useUrlFilters } from "@/hooks/useUrlFilters";
import { read } from "@/lib/api";
import { count, duration } from "@/lib/labels";
import { subjectPhoto } from "@/lib/photos";
import { remove } from "@/lib/save";
import { sum } from "@/lib/stats";
import { byTitle } from "@/lib/titles";
import type { Batch, Department, Program } from "@/lib/types";

const loadPrograms = () => read<Program[]>("/api/programs");
const loadDepartments = () => read<Department[]>("/api/departments");

const loadBatches = () => read<Batch[]>("/api/batches");

export default function ProgramsPage() {
  const router = useRouter();
  const toast = useToast();
  const [filters, setFilters] = useUrlFilters({ title: "", department: "", status: "" });
  const programs = useLoad(loadPrograms);
  const departments = useLoad(loadDepartments);
  const batches = useLoad(loadBatches);
  const editor = useSheet<Program>();
  const deleter = useSheet<Program>();

  const shown =
    programs.data?.filter(
      (p) =>
        (!filters.title || p.level === filters.title) &&
        (!filters.department || String(p.departmentId) === filters.department) &&
        (!filters.status || p.status === filters.status)
    ) ?? null;

  return (
    <>
      <PageHeader
        title="Programs"
        count={shown?.length}
        description="What students study for, from a certificate to a doctorate."
        actions={
          <Button variant="primary" onClick={() => editor.show()}>
            <Plus aria-hidden className="size-4" />
            Add program
          </Button>
        }
      />

      <Toolbar>
        <FilterChip
          label="Title"
          options={[...new Set(programs.data?.flatMap((p) => p.level ?? []))].sort(byTitle).map((t) => ({ value: t, label: t }))}
          value={filters.title}
          onChange={(title) => setFilters({ title })}
        />
        <FilterChip
          label="Department"
          options={(departments.data ?? []).map((d) => ({ value: String(d.id), label: d.name }))}
          value={filters.department}
          onChange={(department) => setFilters({ department })}
        />
        <FilterChip
          label="Status"
          options={[
            { value: "ACTIVE", label: "Active" },
            { value: "ARCHIVED", label: "Archived" },
          ]}
          value={filters.status}
          onChange={(status) => setFilters({ status })}
        />
      </Toolbar>

      <Cards
        label="Programs"
        rows={shown && [...shown].sort((a, b) => a.name.localeCompare(b.name))}
        error={programs.error}
        onRetry={programs.reload}
        rowKey={(p) => p.id}
        empty={
          programs.data?.length ? (
            <EmptyState title="No programs match">Change or clear a filter.</EmptyState>
          ) : (
            <EmptyState title="No programs yet">Add the first one, for example HND in Computing.</EmptyState>
          )
        }
      >
        {(p) => {
          const own = batches.data?.filter((b) => b.programId === p.id);

          return (
            <PhotoCard
              photo={subjectPhoto(p.name)}
              title={p.name}
              href={`/dashboard/programs/${p.id}`}
              badge={p.status !== "ACTIVE" && <StatusBadge status={p.status} />}
              detail={[p.code, p.level, p.departmentName].filter(Boolean).join(", ")}
              facts={
                own || batches.error
                  ? [
                      ...(p.durationMonths ? [duration(p.durationMonths)] : []),
                      ...(own ? [count(own.length, "batch", "batches"), count(sum(own, (b) => b.studentCount), "student")] : []),
                    ]
                  : undefined
              }
              menu={[
                { label: "Edit", icon: Pencil, onSelect: () => editor.show(p) },
                "separator",
                { label: "Delete", icon: Trash2, danger: true, onSelect: () => deleter.show(p) },
              ]}
            >
              {p.description && <p className="mt-2 line-clamp-2 text-sm">{p.description}</p>}
            </PhotoCard>
          );
        }}
      </Cards>

      <ProgramSheet
        key={editor.id}
        open={editor.open}
        program={editor.item}
        departments={departments.data ?? []}
        onClose={editor.close}
        onSaved={(saved) => {
          // A new program needs its courses next.
          if (editor.item) void programs.reload();
          else router.push(`/dashboard/programs/${saved.id}`);
        }}
      />

      <ConfirmDialog
        open={deleter.open}
        onClose={deleter.close}
        title={`Delete ${deleter.item?.name}?`}
        confirmLabel="Delete program"
        onConfirm={async () => {
          await remove(`/api/programs/${deleter.item!.id}`);
          toast(`${deleter.item!.name} deleted`);
          void programs.reload();
        }}
      >
        Its list of subjects is removed too. The subjects themselves stay. This can&apos;t be undone.
      </ConfirmDialog>
    </>
  );
}
