"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { matches } from "@/components/ui/Combobox";
import { SearchField } from "@/components/ui/Input";
import { Alert } from "@/components/ui/Alert";
import { Sheet } from "@/components/ui/Modal";
import { ErrorState, Skeleton } from "@/components/ui/States";
import { useToast } from "@/components/ui/Toast";
import { useLoad } from "@/hooks/useLoad";
import { api, read } from "@/lib/api";
import { errorMessage } from "@/lib/errors";
import { count, fullName } from "@/lib/labels";
import type { Batch, Student } from "@/lib/types";

const LIMIT = 100;
const loadStudents = () => read<Student[]>("/api/students");

// Puts several students in a batch at once. Render it only when it is needed:
// it loads all students.
export function AddStudentsSheet({
  open,
  batch,
  onClose,
  onSaved,
}: {
  open: boolean;
  batch: Batch;
  onClose: () => void;
  onSaved: () => void;
}) {
  const toast = useToast();
  const students = useLoad(loadStudents);
  const [search, setSearch] = useState("");
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Students without a batch first: they are the likely ones.
  const found = (students.data ?? [])
    .filter((s) => s.batchId !== batch.id && matches(`${fullName(s)} ${s.email}`, search.trim()))
    .sort((a, b) => Number(a.batchId !== null) - Number(b.batchId !== null) || fullName(a).localeCompare(fullName(b)));

  function toggle(id: number, on: boolean) {
    const next = new Set(picked);
    if (on) next.add(id);
    else next.delete(id);
    setPicked(next);
  }

  async function submit() {
    if (busy || picked.size === 0) return;
    setBusy(true);
    setError("");

    try {
      await api(`/api/batches/${batch.id}/students`, {
        method: "PUT",
        body: JSON.stringify({ studentIds: [...picked] }),
      });
      toast(`${count(picked.size, "student")} added to batch ${batch.name}`);
      onSaved();
      onClose();
    } catch (e) {
      setError(errorMessage(e, "Could not add the students. Try again."));
      setBusy(false);
    }
  }

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Add students"
      description={`To batch ${batch.name}`}
      onSubmit={submit}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" loading={busy} disabled={picked.size === 0}>
            {picked.size === 0 ? "Add students" : `Add ${count(picked.size, "student")}`}
          </Button>
        </>
      }
    >
      <SearchField label="Search name or email" value={search} onChange={setSearch} className="sm:w-full" />
      {error && <Alert>{error}</Alert>}
      {students.error && (
        <ErrorState title="Students could not be loaded" message={students.error} onRetry={students.reload} />
      )}
      {!students.data && !students.error && <Skeleton className="h-40 w-full" />}
      {students.data && found.length === 0 && (
        <p className="text-sm text-muted">
          {search ? "Nobody matches." : "Every student is already in this batch. Add new students on the Users page first."}
        </p>
      )}
      <ul className="divide-y divide-line">
        {found.slice(0, LIMIT).map((s) => (
          <li key={s.id} className="py-2">
            <Checkbox checked={picked.has(s.id)} onChange={(on) => toggle(s.id, on)}>
              <span className="min-w-0">
                <span className="block font-medium">{fullName(s)}</span>
                <span className="block text-ui break-words text-muted">
                  {s.batchName ? `Moves from batch ${s.batchName}` : s.email}
                </span>
              </span>
            </Checkbox>
          </li>
        ))}
      </ul>
      {found.length > LIMIT && (
        <p className="text-ui text-muted">
          Showing {LIMIT} of {found.length}. Search to find others.
        </p>
      )}
    </Sheet>
  );
}
