"use client";

import { ClipboardList, GraduationCap, Layers, Presentation, UserRound, UserX } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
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
import { type Stat, Stats } from "@/components/ui/Stats";
import { Toolbar } from "@/components/ui/Toolbar";
import { useLoad } from "@/hooks/useLoad";
import { usePagedList } from "@/hooks/usePagedList";
import { useRole } from "@/hooks/useRole";
import { useSheet } from "@/hooks/useSheet";
import { useUrlFilters } from "@/hooks/useUrlFilters";
import { read } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { batchLabel, fullName } from "@/lib/labels";
import { countOf, offeringNumbers } from "@/lib/stats";
import type { Batch, Offering, Student } from "@/lib/types";

const loadBatches = () => read<Batch[]>("/api/batches");

async function loadNumbers(admin: boolean) {
  const [all, noBatch, offerings] = await Promise.all([
    countOf("/api/students"),
    countOf("/api/students", "noBatch=true"),
    admin ? [] : read<Offering[]>("/api/offerings"),
  ]);
  return { all, noBatch, teaching: offeringNumbers(offerings) };
}

export default function StudentsPage() {
  const router = useRouter();
  const admin = useRole() === "ADMIN";
  const [filters, setFilters] = useUrlFilters({ search: "", batch: "" });
  const students = usePagedList<Student>("/api/students", {
    search: filters.search,
    filters: {
      batchId: filters.batch === "none" ? "" : filters.batch,
      noBatch: filters.batch === "none" ? "true" : "",
    },
    defaultSort: { key: "name" },
  });
  const batches = useLoad(loadBatches);
  const { data: numbers, ...stats } = useLoad(useCallback(() => loadNumbers(admin), [admin]));
  const [selected, setSelected] = useState<Set<string | number>>(new Set());
  const mover = useSheet<number[]>();
  const viewer = useSheet<number>();

  const items: Stat[] = [
    { icon: GraduationCap, tone: "blue", label: "Students", value: numbers?.all, href: "/dashboard/students" },
    {
      icon: UserRound,
      tone: "teal",
      label: "In a batch",
      value: numbers && numbers.all - numbers.noBatch,
      part: numbers ? { value: numbers.all - numbers.noBatch, max: numbers.all } : undefined,
    },
    { icon: UserX, tone: "rose", label: "No batch", value: numbers?.noBatch, href: "/dashboard/students?batch=none", warn: admin },
    admin
      ? {
          icon: Layers,
          tone: "violet",
          label: "Active batches",
          value: batches.data?.filter((b) => b.status === "ACTIVE").length,
          href: "/dashboard/batches?status=ACTIVE",
        }
      : {
          icon: Presentation,
          tone: "teal",
          label: "Your open courses",
          value: numbers?.teaching.open,
          href: "/dashboard/offerings?status=OPEN",
        },
  ];

  return (
    <>
      <PageHeader
        title="Students"
        count={students.total}
        description={admin ? "Open a student to see the courses and grades. Choose several to move them to a batch together."
            : "Open a student to see the contact details, and the grades in your courses."}
        actions={admin && <ButtonLink href="/dashboard/people?role=STUDENT">Add or edit accounts</ButtonLink>}
      />

      <Stats items={items} failed={Boolean(stats.error)} />

      <Toolbar>
        <SearchField label="Search name or email" value={filters.search} onChange={(search) => setFilters({ search })} />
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
            header: "Batch",
            sort: true,
            cell: (s) => (s.batchName ? <Badge tone="accent">{s.batchName}</Badge> : <Badge tone="warn">No batch</Badge>),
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
            label: "See courses",
            icon: ClipboardList,
            onSelect: () => router.push(`/dashboard/enrollments?search=${encodeURIComponent(s.email)}`),
          },
          ...(admin ? [{ label: "Move to batch", icon: Layers, onSelect: () => mover.show([s.id]) }] : []),
        ]}
        empty={
          students.filtered ? (
            <EmptyState title="No students match">Try another name, or clear the batch filter.</EmptyState>
          ) : (
            <EmptyState title="No students yet">
              {admin ? "Add them on the People page." : "An administrator adds the students."}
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
          void stats.reload();
        }}
      />
    </>
  );
}
