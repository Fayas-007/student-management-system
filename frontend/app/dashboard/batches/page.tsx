"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { BatchCard } from "@/components/admin/BatchCard";
import { BatchSheet } from "@/components/admin/BatchSheet";
import { Button } from "@/components/ui/Button";
import { Cards } from "@/components/ui/Cards";
import { matches } from "@/components/ui/Combobox";
import { FilterChip } from "@/components/ui/FilterChip";
import { SearchField } from "@/components/ui/Input";
import { ConfirmDialog } from "@/components/ui/Modal";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/States";
import { useToast } from "@/components/ui/Toast";
import { Toolbar } from "@/components/ui/Toolbar";
import { useLoad } from "@/hooks/useLoad";
import { useSheet } from "@/hooks/useSheet";
import { useUrlFilters } from "@/hooks/useUrlFilters";
import { read } from "@/lib/api";
import { count } from "@/lib/labels";
import { remove } from "@/lib/save";
import type { Batch, Program } from "@/lib/types";

const loadPrograms = () => read<Program[]>("/api/programs");
const loadBatches = () => read<Batch[]>("/api/batches");

export default function BatchesPage() {
  const router = useRouter();
  const toast = useToast();
  const [filters, setFilters] = useUrlFilters({ search: "", program: "", status: "" });
  const batches = useLoad(loadBatches);
  const programs = useLoad(loadPrograms);
  const editor = useSheet<Batch>();
  const deleter = useSheet<Batch>();

  const shown =
    batches.data
      ?.filter(
        (b) =>
          (!filters.program || String(b.programId) === filters.program) &&
          (!filters.status || b.status === filters.status) &&
          matches(`${b.name} ${b.programName ?? ""} ${b.departmentName}`, filters.search.trim())
      )
      .sort((a, b) => (b.startDate ?? "").localeCompare(a.startDate ?? "")) ?? null;

  return (
    <>
      <PageHeader
        title="Batches"
        count={shown?.length}
        description="Students who start a program together."
        actions={
          <Button variant="primary" onClick={() => editor.show()}>
            <Plus aria-hidden className="size-4" />
            Add batch
          </Button>
        }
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

      <Cards
        label="Batches"
        rows={shown}
        error={batches.error}
        onRetry={batches.reload}
        rowKey={(b) => b.id}
        empty={
          batches.data?.length ? (
            <EmptyState title="No batches match">Try another name, or clear a filter.</EmptyState>
          ) : (
            <EmptyState title="No batches yet">A batch is a group of students who start a program together.</EmptyState>
          )
        }
      >
        {(b) => (
          <BatchCard
            batch={b}
            menu={[
              { label: "Edit", icon: Pencil, onSelect: () => editor.show(b) },
              "separator",
              { label: "Delete", icon: Trash2, danger: true, onSelect: () => deleter.show(b) },
            ]}
          />
        )}
      </Cards>

      <BatchSheet
        key={editor.id}
        open={editor.open}
        batch={editor.item}
        programs={programs.data ?? []}
        onClose={editor.close}
        onSaved={(saved) => {
          // A new batch needs its students next.
          if (editor.item) void batches.reload();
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
          void batches.reload();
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
