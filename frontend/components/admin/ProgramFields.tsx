"use client";

import { Plus, X } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Select } from "@/components/ui/Input";
import { groupBy } from "@/lib/stats";
import { byTitle } from "@/lib/titles";
import type { Batch, Program, StudentProgram } from "@/lib/types";

export type ProgramValues = {
  programId: string;
  batchId: string;
  // A student can follow a second program at the same time.
  second: boolean;
  secondProgramId: string;
  secondBatchId: string;
};

export function programValues(current: StudentProgram[]): ProgramValues {
  const [one, two] = current.filter((p) => p.programId !== null);

  return {
    programId: String(one?.programId ?? ""),
    batchId: String(one?.batchId ?? ""),
    second: two !== undefined,
    secondProgramId: String(two?.programId ?? ""),
    secondBatchId: String(two?.batchId ?? ""),
  };
}

// finished: a student who finished a program does not need another one.
export function programProblems(v: ProgramValues, finished: boolean) {
  return {
    programId: v.programId || (finished && !v.second) ? undefined : "Choose the program that the student follows.",
    secondProgramId: !v.second
      ? undefined
      : !v.secondProgramId
        ? "Choose a program, or remove it."
        : v.secondProgramId === v.programId
          ? "Choose a different program."
          : undefined,
  };
}

export function programBody(v: ProgramValues) {
  return [[v.programId, v.batchId], ...(v.second ? [[v.secondProgramId, v.secondBatchId]] : [])]
    .filter(([program]) => program)
    .map(([program, batch]) => ({ programId: Number(program), batchId: batch ? Number(batch) : null }));
}

// One or two programs, each with its batch.
export function ProgramFields({
  values,
  errors,
  programs,
  batches,
  onChange,
}: {
  values: ProgramValues;
  errors: Partial<Record<keyof ProgramValues, string>>;
  programs: Program[];
  batches: Batch[];
  onChange: (values: Partial<ProgramValues>) => void;
}) {
  const lists = { programs, batches };

  return (
    <>
      <ProgramChoice
        {...lists}
        label="Program"
        error={errors.programId}
        programId={values.programId}
        batchId={values.batchId}
        onChange={(programId, batchId) => onChange({ programId, batchId })}
      />
      {values.second ? (
        <>
          <ProgramChoice
            {...lists}
            label="Second program"
            error={errors.secondProgramId}
            programId={values.secondProgramId}
            batchId={values.secondBatchId}
            onChange={(secondProgramId, secondBatchId) => onChange({ secondProgramId, secondBatchId })}
          />
          <Button onClick={() => onChange({ second: false, secondProgramId: "", secondBatchId: "" })}>
            <X aria-hidden className="size-4" />
            Remove the second program
          </Button>
        </>
      ) : (
        values.programId && (
          <Button onClick={() => onChange({ second: true })}>
            <Plus aria-hidden className="size-4" />
            Add a second program
          </Button>
        )
      )}
    </>
  );
}

function ProgramChoice({
  label,
  error,
  programId,
  batchId,
  programs,
  batches,
  onChange,
}: {
  label: string;
  error?: string;
  programId: string;
  batchId: string;
  programs: Program[];
  batches: Batch[];
  onChange: (programId: string, batchId: string) => void;
}) {
  // What the student has now stays in the lists, also when it is archived.
  const [start] = useState({ programId, batchId });
  const active = programs.filter((p) => p.status === "ACTIVE" || String(p.id) === start.programId);
  const titles = [...groupBy(active, (p) => p.level ?? "Other")].sort(([a], [b]) => byTitle(a, b));
  const own = batches.filter(
    (b) => String(b.programId) === programId && (b.status === "ACTIVE" || String(b.id) === start.batchId)
  );

  return (
    <>
      <Field
        label={label}
        error={error}
        hint={active.length ? undefined : "There is no program yet. Add one on the Programs page first."}
      >
        <Select value={programId} onChange={(e) => onChange(e.target.value, "")}>
          <option value="">Choose a program</option>
          {titles.map(([title, group]) => (
            <optgroup key={title} label={title}>
              {group.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </optgroup>
          ))}
        </Select>
      </Field>
      {programId && (
        <Field label="Batch" optional hint={own.length ? undefined : "This program has no batch yet. You can choose one later."}>
          <Select value={batchId} disabled={own.length === 0} onChange={(e) => onChange(programId, e.target.value)}>
            <option value="">Not yet</option>
            {own.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </Select>
        </Field>
      )}
    </>
  );
}
