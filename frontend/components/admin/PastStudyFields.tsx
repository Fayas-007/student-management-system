"use client";

import { Plus, Trash2 } from "lucide-react";
import { Button, IconButton } from "@/components/ui/Button";
import { Field } from "@/components/ui/Field";
import { Input, Select } from "@/components/ui/Input";
import { today } from "@/lib/format";
import { longTitle, pastTitles } from "@/lib/titles";
import type { PastStudy } from "@/lib/types";
import { required, titleProblem, wholeNumber } from "@/lib/validate";

const MOST = 10;

// key: only for React, because a new one has no id yet.
export type PastValues = { key: number; title: string; name: string; institute: string; finishedYear: string };

export const pastValues = (list: PastStudy[]): PastValues[] =>
  list.map((p) => ({
    key: p.id,
    title: p.title,
    name: p.name,
    institute: p.institute ?? "",
    finishedYear: String(p.finishedYear ?? ""),
  }));

const problems = (p: PastValues) => ({
  title: required(p.title, "Choose a title."),
  name: titleProblem(p.name, "Enter what it was about."),
  institute: titleProblem(p.institute, ""),
  finishedYear: p.finishedYear.trim() ? wholeNumber(p.finishedYear, 1950, Number(today().slice(0, 4))) : undefined,
});

export const pastProblem = (list: PastValues[]) =>
  list.some((p) => Object.values(problems(p)).some(Boolean)) ? "Check the past studies." : undefined;

export const pastBody = (list: PastValues[]) =>
  list.map((p) => ({
    title: p.title,
    name: p.name.trim(),
    institute: p.institute.trim() || null,
    finishedYear: p.finishedYear.trim() ? Number(p.finishedYear) : null,
  }));

// Degrees, diplomas and exams from before, at any institute.
export function PastStudyFields({
  list,
  showErrors,
  onChange,
}: {
  list: PastValues[];
  showErrors: boolean;
  onChange: (list: PastValues[]) => void;
}) {
  const change = (key: number, patch: Partial<PastValues>) =>
    onChange(list.map((p) => (p.key === key ? { ...p, ...patch } : p)));

  return (
    <>
      {list.map((p, i) => {
        const errors: Partial<ReturnType<typeof problems>> = showErrors ? problems(p) : {};

        return (
          <div key={p.key} role="group" aria-label={`Past study ${i + 1}`} className="space-y-4 rounded-panel border border-line p-4">
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <Field label="Title" error={errors.title}>
                  <Select value={p.title} onChange={(e) => change(p.key, { title: e.target.value })}>
                    <option value="">Choose a title</option>
                    {pastTitles.map((title) => (
                      <option key={title} value={title}>
                        {longTitle(title)}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
              <IconButton label={`Remove past study ${i + 1}`} className="mt-6" onClick={() => onChange(list.filter((x) => x.key !== p.key))}>
                <Trash2 aria-hidden />
              </IconButton>
            </div>
            <Field label="In" error={errors.name}>
              <Input maxLength={150} placeholder="Information Technology" value={p.name} onChange={(e) => change(p.key, { name: e.target.value })} />
            </Field>
            <Field label="Institute" optional error={errors.institute}>
              <Input maxLength={150} value={p.institute} onChange={(e) => change(p.key, { institute: e.target.value })} />
            </Field>
            <Field label="Completed in" optional error={errors.finishedYear}>
              <Input inputMode="numeric" maxLength={4} placeholder="2022" className="w-24" value={p.finishedYear} onChange={(e) => change(p.key, { finishedYear: e.target.value })} />
            </Field>
          </div>
        );
      })}
      {list.length < MOST && (
        <Button
          onClick={() =>
            onChange([...list, { key: Math.min(0, ...list.map((p) => p.key)) - 1, title: "", name: "", institute: "", finishedYear: "" }])
          }
        >
          <Plus aria-hidden className="size-4" />
          {list.length ? "Add another past study" : "Add a past study"}
        </Button>
      )}
    </>
  );
}
