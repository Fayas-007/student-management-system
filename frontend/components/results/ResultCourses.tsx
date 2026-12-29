"use client";

import { useState } from "react";
import { matches } from "@/components/ui/Combobox";
import { CourseCell, PersonCell } from "@/components/ui/Cells";
import { DataTable } from "@/components/ui/DataTable";
import { FilterChip } from "@/components/ui/FilterChip";
import { SearchField } from "@/components/ui/Input";
import { PageHeader } from "@/components/ui/PageHeader";
import { EmptyState } from "@/components/ui/States";
import { Toolbar } from "@/components/ui/Toolbar";
import { useLoad } from "@/hooks/useLoad";
import { read } from "@/lib/api";
import { offeringLabel } from "@/lib/labels";
import type { Offering } from "@/lib/types";

const loadOfferings = () => read<Offering[]>("/api/offerings");

// Staff choose a course here. The API gives teachers only their own.
export function ResultCourses() {
  const { data, error, reload } = useLoad(loadOfferings);
  const [search, setSearch] = useState("");
  const [term, setTerm] = useState("");

  const terms = [...new Set((data ?? []).map((o) => o.termName))];
  const shown =
    data?.filter((o) => (!term || o.termName === term) && matches(`${offeringLabel(o)} ${o.teacherName ?? ""}`, search.trim())) ??
    null;

  return (
    <>
      <PageHeader
        title="Exams and results"
        description="Open a subject to add exams, enter marks and publish the final results."
      />
      <Toolbar>
        <SearchField label="Search subject or teacher" value={search} onChange={setSearch} />
        <FilterChip
          label="Term"
          options={terms.map((name) => ({ value: name, label: name }))}
          value={term}
          onChange={setTerm}
        />
      </Toolbar>
      <DataTable
        label="Subjects"
        rows={shown}
        error={error}
        onRetry={reload}
        rowKey={(o) => o.id}
        rowName={offeringLabel}
        defaultSort={{ key: "term", down: true }}
        columns={[
          {
            key: "course",
            header: "Subject",
            sort: offeringLabel,
            cell: (o) => <CourseCell code={o.courseCode} name={o.courseName} href={`/dashboard/results/${o.id}`} />,
          },
          { key: "term", header: "Term", sort: (o) => o.startDate, cell: (o) => o.termName },
          { key: "batch", header: "Batch", sort: (o) => o.batchName, cell: (o) => o.batchName ?? "All" },
          {
            key: "teacher",
            header: "Teacher",
            sort: (o) => o.teacherName,
            cell: (o) =>
              o.teacherName ? <PersonCell name={o.teacherName} /> : <span className="text-warn">No teacher</span>,
          },
          { key: "students", header: "Students", number: true, sort: (o) => o.enrolledCount, cell: (o) => o.enrolledCount },
        ]}
        empty={
          data?.length ? (
            <EmptyState title="No subjects match">Try another word, or clear the term filter.</EmptyState>
          ) : (
            <EmptyState title="No subjects yet">A subject shows up here when it is offered in a term.</EmptyState>
          )
        }
      />
    </>
  );
}
