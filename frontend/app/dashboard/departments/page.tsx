"use client";

import { Building2, Pencil, Plus, Trash2 } from "lucide-react";
import { DepartmentSheet } from "@/components/admin/DepartmentSheet";
import { Button } from "@/components/ui/Button";
import { Cards, InfoCard } from "@/components/ui/Cards";
import { ConfirmDialog } from "@/components/ui/Modal";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/States";
import { useToast } from "@/components/ui/Toast";
import { useLoad } from "@/hooks/useLoad";
import { useSheet } from "@/hooks/useSheet";
import { read } from "@/lib/api";
import { remove } from "@/lib/save";
import { toneOf } from "@/lib/tones";
import type { Course, Department, Program, Teacher } from "@/lib/types";

const load = () => read<Department[]>("/api/departments");

async function loadUse() {
  const [programs, courses, teachers] = await Promise.all([
    read<Program[]>("/api/programs"),
    read<Course[]>("/api/courses"),
    read<Teacher[]>("/api/teachers"),
  ]);
  return { programs, courses, teachers };
}

const inDepartment = (id: number) => (row: { departmentId: number | null }) => row.departmentId === id;

export default function DepartmentsPage() {
  const toast = useToast();
  const { data, error, reload } = useLoad(load);
  const use = useLoad(loadUse);
  const editor = useSheet<Department>();
  const deleter = useSheet<Department>();

  const addButton = (
    <Button variant="primary" onClick={() => editor.show()}>
      <Plus aria-hidden className="size-4" />
      Add department
    </Button>
  );

  return (
    <>
      <PageHeader title="Departments" count={data?.length} description="The parts of the institute. Programs, courses and teachers belong to a department." actions={addButton} />

      <Cards
        label="Departments"
        rows={data && [...data].sort((a, b) => a.name.localeCompare(b.name))}
        error={error}
        onRetry={reload}
        rowKey={(d) => d.id}
        empty={
          <EmptyState title="No departments yet">
            Add the first one. Programs, courses and teachers belong to a department.
          </EmptyState>
        }
      >
        {(d) => {
          const facts = (["programs", "courses", "teachers"] as const).map((name) => ({
            label: name.charAt(0).toUpperCase() + name.slice(1),
            // Nothing instead of a wrong 0 when the numbers could not be loaded
            value: use.data ? use.data[name].filter(inDepartment(d.id)).length : use.error ? "?" : undefined,
          }));

          return (
            <InfoCard
              icon={Building2}
              tone={toneOf(d.name)}
              title={d.name}
              detail={d.description || "No description"}
              facts={facts}
              menu={[
                { label: "Edit", icon: Pencil, onSelect: () => editor.show(d) },
                "separator",
                { label: "Delete", icon: Trash2, danger: true, onSelect: () => deleter.show(d) },
              ]}
            />
          );
        }}
      </Cards>

      <DepartmentSheet
        key={editor.id}
        open={editor.open}
        department={editor.item}
        onClose={editor.close}
        onSaved={reload}
      />

      <ConfirmDialog
        open={deleter.open}
        onClose={deleter.close}
        title={`Delete ${deleter.item?.name}?`}
        confirmLabel="Delete department"
        onConfirm={async () => {
          await remove(`/api/departments/${deleter.item!.id}`);
          toast(`${deleter.item!.name} deleted`);
          void reload();
        }}
      >
        This works only when no program, course or batch uses it. This can&apos;t be undone.
      </ConfirmDialog>
    </>
  );
}
