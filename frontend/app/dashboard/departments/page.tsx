"use client";

import { Pencil, Plus, Trash2 } from "lucide-react";
import { DepartmentSheet } from "@/components/admin/DepartmentSheet";
import { Button } from "@/components/ui/Button";
import { Cards, PhotoCard } from "@/components/ui/Cards";
import { ConfirmDialog } from "@/components/ui/Modal";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/States";
import { useToast } from "@/components/ui/Toast";
import { useLoad } from "@/hooks/useLoad";
import { useSheet } from "@/hooks/useSheet";
import { read } from "@/lib/api";
import { count } from "@/lib/labels";
import { subjectPhoto } from "@/lib/photos";
import { remove } from "@/lib/save";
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
      <PageHeader title="Departments" count={data?.length} description="Every program, subject and teacher belongs to one." actions={addButton} />

      <Cards
        label="Departments"
        columns="two"
        rows={data && [...data].sort((a, b) => a.name.localeCompare(b.name))}
        error={error}
        onRetry={reload}
        rowKey={(d) => d.id}
        empty={
          <EmptyState title="No departments yet">
            Add the first one. Programs, subjects and teachers belong to a department.
          </EmptyState>
        }
      >
        {(d) => {
          const number = (name: "programs" | "courses" | "teachers", one: string) =>
            count(use.data![name].filter((row) => row.departmentId === d.id).length, one);

          return (
            <PhotoCard
              beside
              photo={subjectPhoto(d.name)}
              title={d.name}
              detail={d.description}
              // Nothing instead of a wrong 0 when the numbers could not be loaded
              facts={use.data ? [number("programs", "program"), number("courses", "subject"), number("teachers", "teacher")] : use.error ? [] : undefined}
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
        This works only when no program, subject or batch uses it. This can&apos;t be undone.
      </ConfirmDialog>
    </>
  );
}
